"""Checkout with Razorpay: the public offer, starting a checkout, confirming it, and the webhook.

- ``GET /billing/offer`` is public: the price the homepage shows, with the real count of Lifetime licences sold.
- ``POST /billing/razorpay/checkout`` creates a Razorpay order (Lifetime) or subscription (Monthly) for the
  signed-in person at the server's price, never a price from the browser.
- ``POST /billing/razorpay/verify`` checks the signature Checkout returns and turns the plan on at once.
- ``POST /billing/razorpay/webhook`` is the backstop (the tab closed before verify, renewals, cancellations).
  Every event id is recorded first, so a replayed event is a no-op.
Checkout endpoints return 503 until ``RAZORPAY_KEY_ID`` and ``RAZORPAY_KEY_SECRET`` are set.
"""

from __future__ import annotations

import hashlib
import json
import uuid
from datetime import UTC, datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from deno_api.auth import AuthUser, current_user
from deno_api.deps import Scope, get_session
from deno_api.razorpay import (
    RazorpayClient,
    RazorpayError,
    checkout_signature_ok,
    classify,
    subscription_signature_ok,
    webhook_signature_ok,
)
from deno_api.v1.billing import settings_of
from deno_core import pricing
from deno_core.db import models as m
from deno_core.db.enums import Plan
from deno_core.logging import get_logger
from deno_core.settings import Settings

router = APIRouter(prefix="/billing", tags=["billing"])
log = get_logger(__name__)

LIFETIME = "lifetime"
MONTHLY = "monthly"


class OfferOut(BaseModel):
    india: bool
    label: str
    price: int
    was: int
    currency: str
    symbol: str
    seats: int
    sold: int
    left: int | None
    tier: int  # index into the public ladder (deno_core.pricing.LADDER)
    sold_total: int  # Lifetime licences paid for so far, all tiers
    monthly: int
    checkout_enabled: bool


class CheckoutIn(BaseModel):
    plan: Literal["lifetime", "monthly"] = "lifetime"
    # Two-letter country from the site's own edge header (x-vercel-ip-country); only "IN" changes the price.
    country: str | None = Field(default=None, max_length=2)


class CheckoutOut(BaseModel):
    key_id: str
    plan: str
    order_id: str | None = None
    subscription_id: str | None = None
    amount: int
    currency: str
    email: str | None


class VerifyIn(BaseModel):
    razorpay_payment_id: str = Field(max_length=64)
    razorpay_signature: str = Field(max_length=256)
    razorpay_order_id: str | None = Field(default=None, max_length=64)
    razorpay_subscription_id: str | None = Field(default=None, max_length=64)


class VerifyOut(BaseModel):
    plan: Plan


class PaymentLine(BaseModel):
    kind: str
    status: str
    amount: int  # minor units
    currency: str
    paid_at: datetime | None
    created_at: datetime


class MineOut(BaseModel):
    plan: Plan
    lifetime: bool
    # Monthly's state: active | cancelling (stops at the end of the paid period) | cancelled; None = never had it.
    monthly: str | None
    payments: list[PaymentLine]


def _client(settings: Settings) -> RazorpayClient:
    if not settings.razorpay_enabled:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Checkout opens soon.")
    return RazorpayClient(settings.razorpay_key_id, settings.razorpay_key_secret.get_secret_value())


async def lifetime_sold(session: AsyncSession) -> int:
    n = await session.scalar(
        select(func.count()).select_from(m.Payment).where(m.Payment.kind == LIFETIME, m.Payment.status == "paid")
    )
    return int(n or 0)


async def _has_lifetime(session: AsyncSession, user_id: uuid.UUID) -> bool:
    row = await session.scalar(
        select(m.Payment.id).where(m.Payment.user_id == user_id, m.Payment.kind == LIFETIME, m.Payment.status == "paid")
    )
    return row is not None


async def grant_pro(session: AsyncSession, user_id: uuid.UUID) -> None:
    await session.execute(insert(m.Profile).values(id=user_id).on_conflict_do_nothing())
    profile = await session.get(m.Profile, user_id)
    if profile is not None and profile.plan != Plan.INTERNAL:
        profile.plan = Plan.PRO
    log.info("plan_granted", user_id=str(user_id))


async def end_monthly(session: AsyncSession, user_id: uuid.UUID) -> None:
    """Monthly stopped: back to Free, unless they also own Lifetime."""
    if await _has_lifetime(session, user_id):
        return
    profile = await session.get(m.Profile, user_id)
    if profile is not None and profile.plan == Plan.PRO:
        profile.plan = Plan.FREE
    log.info("plan_ended", user_id=str(user_id))


async def mark_lifetime_paid(session: AsyncSession, order_id: str, payment_id: str | None) -> uuid.UUID | None:
    """Mark a Lifetime order paid (once) and turn Pro on. Returns the owner, or None if already done/unknown."""
    user_id = await session.scalar(
        update(m.Payment)
        .where(m.Payment.order_id == order_id, m.Payment.status != "paid")
        .values(status="paid", payment_id=payment_id, paid_at=datetime.now(UTC))
        .returning(m.Payment.user_id)
    )
    if user_id is not None:
        await grant_pro(session, user_id)
    return user_id


async def mark_monthly_active(session: AsyncSession, subscription_id: str, payment_id: str | None) -> uuid.UUID | None:
    values: dict[str, Any] = {"status": "active"}
    if payment_id:
        values["payment_id"] = payment_id
    user_id = await session.scalar(
        update(m.Payment)
        .where(m.Payment.subscription_id == subscription_id)
        .values(**values, paid_at=func.coalesce(m.Payment.paid_at, func.now()))
        .returning(m.Payment.user_id)
    )
    if user_id is not None:
        await grant_pro(session, user_id)
    return user_id


@router.get("/offer")
async def offer(
    request: Request, session: Annotated[AsyncSession, Depends(get_session)], country: str | None = None
) -> OfferOut:
    sold_total = await lifetime_sold(session)
    o = pricing.lifetime_offer(sold_total, country)
    return OfferOut(
        india=o.india,
        label=o.label,
        price=o.price,
        was=o.was,
        currency=o.currency,
        symbol=o.symbol,
        seats=o.seats,
        sold=o.sold,
        left=o.left,
        tier=pricing.tier_index(sold_total),
        sold_total=sold_total,
        monthly=pricing.MONTHLY_USD,
        checkout_enabled=settings_of(request).razorpay_enabled,
    )


@router.post("/razorpay/checkout")
async def checkout(
    body: CheckoutIn, scope: Scope, request: Request, user: Annotated[AuthUser, Depends(current_user)]
) -> CheckoutOut:
    settings = settings_of(request)
    client = _client(settings)
    await scope.ensure_profile()
    session = scope.session
    if await _has_lifetime(session, scope.user_id):
        raise HTTPException(status.HTTP_409_CONFLICT, "You already own Lifetime.")
    notes = {"user_id": str(scope.user_id), "plan": body.plan}
    try:
        if body.plan == MONTHLY:
            if not settings.razorpay_plan_monthly:
                raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Monthly opens soon. Lifetime is open.")
            sub = await client.create_subscription(plan_id=settings.razorpay_plan_monthly, notes=notes)
            amount, currency = pricing.MONTHLY_USD * 100, "USD"
            session.add(
                m.Payment(
                    user_id=scope.user_id,
                    kind=MONTHLY,
                    amount=amount,
                    currency=currency,
                    subscription_id=str(sub["id"]),
                )
            )
            return CheckoutOut(
                key_id=settings.razorpay_key_id,
                plan=MONTHLY,
                subscription_id=str(sub["id"]),
                amount=amount,
                currency=currency,
                email=user.email,
            )
        o = pricing.lifetime_offer(await lifetime_sold(session), body.country)
        receipt = f"kn_{uuid.uuid4().hex[:24]}"
        order = await client.create_order(amount=o.amount_minor, currency=o.currency, receipt=receipt, notes=notes)
    except RazorpayError as exc:
        log.warning("razorpay_checkout_failed", error=str(exc))
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Checkout could not start. Try again in a minute.") from None
    session.add(
        m.Payment(
            user_id=scope.user_id, kind=LIFETIME, amount=o.amount_minor, currency=o.currency, order_id=order["id"]
        )
    )
    log.info("razorpay_order_created", user_id=str(scope.user_id), amount=o.amount_minor, currency=o.currency)
    return CheckoutOut(
        key_id=settings.razorpay_key_id,
        plan=LIFETIME,
        order_id=str(order["id"]),
        amount=o.amount_minor,
        currency=o.currency,
        email=user.email,
    )


@router.post("/razorpay/verify")
async def verify(body: VerifyIn, scope: Scope, request: Request) -> VerifyOut:
    settings = settings_of(request)
    secret = settings.razorpay_key_secret.get_secret_value()
    if not settings.razorpay_enabled:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Checkout opens soon.")
    session = scope.session
    if body.razorpay_order_id:
        ok = checkout_signature_ok(
            secret,
            order_id=body.razorpay_order_id,
            payment_id=body.razorpay_payment_id,
            signature=body.razorpay_signature,
        )
        row = await session.scalar(select(m.Payment).where(m.Payment.order_id == body.razorpay_order_id))
    elif body.razorpay_subscription_id:
        ok = subscription_signature_ok(
            secret,
            subscription_id=body.razorpay_subscription_id,
            payment_id=body.razorpay_payment_id,
            signature=body.razorpay_signature,
        )
        row = await session.scalar(select(m.Payment).where(m.Payment.subscription_id == body.razorpay_subscription_id))
    else:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "An order or subscription id is needed.")
    if not ok or row is None or row.user_id != scope.user_id:
        log.warning("razorpay_verify_rejected", user_id=str(scope.user_id), signature_ok=ok, known=row is not None)
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "We could not confirm that payment.")
    if body.razorpay_order_id:
        await mark_lifetime_paid(session, body.razorpay_order_id, body.razorpay_payment_id)
    else:
        await mark_monthly_active(session, str(body.razorpay_subscription_id), body.razorpay_payment_id)
    profile = await session.get(m.Profile, scope.user_id)
    return VerifyOut(plan=profile.plan if profile else Plan.PRO)


async def _mine(session: AsyncSession, user_id: uuid.UUID) -> MineOut:
    rows = (
        (
            await session.execute(
                select(m.Payment)
                .where(m.Payment.user_id == user_id, m.Payment.status != "created")
                .order_by(m.Payment.created_at.desc())
                .limit(50)
            )
        )
        .scalars()
        .all()
    )
    profile = await session.get(m.Profile, user_id)
    monthly = next((r.status for r in rows if r.kind == MONTHLY), None)
    return MineOut(
        plan=profile.plan if profile else Plan.FREE,
        lifetime=any(r.kind == LIFETIME and r.status == "paid" for r in rows),
        monthly=monthly,
        payments=[
            PaymentLine(
                kind=r.kind,
                status=r.status,
                amount=r.amount,
                currency=r.currency,
                paid_at=r.paid_at,
                created_at=r.created_at,
            )
            for r in rows
        ],
    )


@router.get("/razorpay/mine")
async def mine(scope: Scope) -> MineOut:
    """Your plan and payments (newest first), for the account page. Orders never paid are left out."""
    await scope.ensure_profile()
    return await _mine(scope.session, scope.user_id)


@router.post("/razorpay/cancel")
async def cancel_monthly(scope: Scope, request: Request) -> MineOut:
    """Stop Monthly at the end of the period already paid for. Pro stays on until then."""
    client = _client(settings_of(request))
    row = await scope.session.scalar(
        select(m.Payment)
        .where(m.Payment.user_id == scope.user_id, m.Payment.kind == MONTHLY, m.Payment.status == "active")
        .order_by(m.Payment.created_at.desc())
    )
    if row is None or not row.subscription_id:
        raise HTTPException(status.HTTP_409_CONFLICT, "You have no active Monthly plan.")
    try:
        await client.cancel_subscription(row.subscription_id)
    except RazorpayError as exc:
        log.warning("razorpay_cancel_failed", error=str(exc))
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Could not cancel right now. Try again in a minute.") from None
    row.status = "cancelling"
    log.info("monthly_cancel_requested", user_id=str(scope.user_id))
    return await _mine(scope.session, scope.user_id)


@router.post("/razorpay/webhook", include_in_schema=False)
async def webhook(
    request: Request,
    session: Annotated[AsyncSession, Depends(get_session)],
    signature: Annotated[str | None, Header(alias="X-Razorpay-Signature")] = None,
    event_id: Annotated[str | None, Header(alias="X-Razorpay-Event-Id")] = None,
) -> dict[str, str]:
    secret = settings_of(request).razorpay_webhook_secret.get_secret_value()
    if not secret:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Checkout opens soon.")
    raw = await request.body()
    if not webhook_signature_ok(secret, raw, signature):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid signature.")
    try:
        event: dict[str, Any] = json.loads(raw)
    except ValueError:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid body.") from None
    # Same idempotency ledger as Stripe's events (a private table keyed by event id), prefixed by provider.
    key = f"rzp:{event_id or hashlib.sha256(raw).hexdigest()}"
    inserted = await session.execute(
        insert(m.StripeEvent)
        .values(id=key[:255], type=str(event.get("event") or "")[:128])
        .on_conflict_do_nothing()
        .returning(m.StripeEvent.id)
    )
    if inserted.scalar_one_or_none() is None:
        return {"status": "duplicate"}
    action = classify(event)
    if action.kind == "lifetime_paid" and action.order_id:
        await mark_lifetime_paid(session, action.order_id, action.payment_id)
    elif action.kind == "monthly_active" and action.subscription_id:
        await mark_monthly_active(session, action.subscription_id, action.payment_id)
    elif action.kind == "monthly_ended" and action.subscription_id:
        user_id = await session.scalar(
            update(m.Payment)
            .where(m.Payment.subscription_id == action.subscription_id)
            .values(status="cancelled")
            .returning(m.Payment.user_id)
        )
        if user_id is not None:
            await end_monthly(session, user_id)
    elif action.kind == "payment_failed" and action.order_id:
        await session.execute(
            update(m.Payment)
            .where(m.Payment.order_id == action.order_id, m.Payment.status == "created")
            .values(status="failed")
        )
    row = await session.get(m.StripeEvent, key[:255])
    if row is not None:
        row.processed_at = datetime.now(UTC)
    log.info("razorpay_webhook", event=str(event.get("event")), action=action.kind)
    return {"status": "ok"}
