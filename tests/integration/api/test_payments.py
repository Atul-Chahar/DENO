"""Razorpay checkout against Postgres: server price, signature check, Pro on payment, webhook idempotency."""

from __future__ import annotations

import hashlib
import hmac
import json
import uuid
from collections.abc import AsyncIterator
from typing import Any

import httpx
import pytest
from redis.asyncio import Redis
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncConnection, AsyncSession, async_sessionmaker

from deno_api import auth
from deno_api.app import create_app
from deno_api.v1 import payments as payments_module
from deno_core import pricing
from deno_core.db import models as m
from deno_core.db.enums import Plan
from deno_core.settings import Settings
from tests.helpers.tokens import make_verifier, user_token

VALKEY_URL = "redis://127.0.0.1:6379/15"
KEY_SECRET = "rzp_test_secret"
HOOK_SECRET = "rzp_hook_secret"


def _sig(message: bytes, secret: str) -> str:
    return hmac.new(secret.encode(), message, hashlib.sha256).hexdigest()


class FakeRazorpay:
    """Stands in for RazorpayClient: hands out order ids and remembers what was asked."""

    orders: list[dict[str, Any]]

    def __init__(self, *_: Any, **__: Any) -> None:
        pass

    async def create_order(self, *, amount: int, currency: str, receipt: str, notes: dict[str, str]) -> dict[str, Any]:
        order = {"id": f"order_{uuid.uuid4().hex[:14]}", "amount": amount, "currency": currency, "notes": notes}
        FakeRazorpay.orders.append(order)
        return order

    async def cancel_subscription(self, subscription_id: str) -> dict[str, Any]:
        return {"id": subscription_id, "status": "active"}

    async def create_subscription(self, *, plan_id: str, notes: dict[str, str]) -> dict[str, Any]:
        return {"id": f"sub_{uuid.uuid4().hex[:14]}", "plan_id": plan_id}


@pytest.fixture
def maker(connection: AsyncConnection) -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(bind=connection, expire_on_commit=False, join_transaction_mode="create_savepoint")


@pytest.fixture
async def client(
    maker: async_sessionmaker[AsyncSession], monkeypatch: pytest.MonkeyPatch
) -> AsyncIterator[httpx.AsyncClient]:
    redis = Redis.from_url(VALKEY_URL)
    try:
        await redis.ping()
    except Exception:
        pytest.skip("Valkey not reachable on 127.0.0.1:6379")
    FakeRazorpay.orders = []
    monkeypatch.setattr(payments_module, "RazorpayClient", FakeRazorpay)
    settings = Settings(
        environment="test",
        database_url="",
        valkey_url=VALKEY_URL,
        api_rate_limit_per_minute=1000,
        razorpay_key_id="rzp_test_key",
        razorpay_key_secret=KEY_SECRET,  # type: ignore[arg-type]
        razorpay_webhook_secret=HOOK_SECRET,  # type: ignore[arg-type]
        razorpay_plan_monthly="plan_test",
    )
    app = create_app(settings)
    app.state.sessionmaker, app.state.redis = maker, redis
    verifier = make_verifier()
    app.dependency_overrides[auth.get_verifier] = lambda: verifier
    async with (
        app.router.lifespan_context(app),
        httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as c,
    ):
        yield c
    await redis.flushdb()
    await redis.aclose()


async def _buy(client: httpx.AsyncClient, headers: dict[str, str], country: str | None = None) -> dict[str, Any]:
    res = await client.post(
        "/api/v1/billing/razorpay/checkout", json={"plan": "lifetime", "country": country}, headers=headers
    )
    assert res.status_code == 200, res.text
    out: dict[str, Any] = res.json()
    return out


async def _plan(maker: async_sessionmaker[AsyncSession], user_id: uuid.UUID) -> Plan | None:
    async with maker() as session:
        profile = await session.get(m.Profile, user_id)
        return profile.plan if profile else None


async def test_lifetime_checkout_charges_the_server_price_and_verify_turns_pro_on(
    client: httpx.AsyncClient, maker: async_sessionmaker[AsyncSession]
) -> None:
    user_id, headers = user_token()
    before = (await client.get("/api/v1/billing/offer")).json()
    assert before["checkout_enabled"] is True

    order = await _buy(client, headers)
    assert order["amount"] == pricing.lifetime_offer(before["sold"], None).amount_minor
    assert order["currency"] == "USD" and order["key_id"] == "rzp_test_key"

    bad = {"razorpay_order_id": order["order_id"], "razorpay_payment_id": "pay_x", "razorpay_signature": "0" * 64}
    assert (await client.post("/api/v1/billing/razorpay/verify", json=bad, headers=headers)).status_code == 400
    assert await _plan(maker, user_id) == Plan.FREE

    good = {
        "razorpay_order_id": order["order_id"],
        "razorpay_payment_id": "pay_1",
        "razorpay_signature": _sig(f"{order['order_id']}|pay_1".encode(), KEY_SECRET),
    }
    res = await client.post("/api/v1/billing/razorpay/verify", json=good, headers=headers)
    assert res.status_code == 200, res.text
    assert res.json()["plan"] == "pro"
    assert await _plan(maker, user_id) == Plan.PRO
    after = (await client.get("/api/v1/billing/offer")).json()
    assert after["sold"] == before["sold"] + 1

    # Owning Lifetime already: no second order.
    res = await client.post("/api/v1/billing/razorpay/checkout", json={"plan": "lifetime"}, headers=headers)
    assert res.status_code == 409


async def test_india_pays_in_rupees(client: httpx.AsyncClient) -> None:
    _, headers = user_token()
    order = await _buy(client, headers, country="IN")
    assert (order["currency"], order["amount"]) == ("INR", pricing.INDIA_INR * 100)


async def test_someone_else_cannot_claim_your_order(
    client: httpx.AsyncClient, maker: async_sessionmaker[AsyncSession]
) -> None:
    _, alice = user_token()
    bob_id, bob = user_token()
    order = await _buy(client, alice)
    claim = {
        "razorpay_order_id": order["order_id"],
        "razorpay_payment_id": "pay_2",
        "razorpay_signature": _sig(f"{order['order_id']}|pay_2".encode(), KEY_SECRET),
    }
    assert (await client.post("/api/v1/billing/razorpay/verify", json=claim, headers=bob)).status_code == 400
    assert await _plan(maker, bob_id) in (None, Plan.FREE)


def _hook(event: dict[str, Any], event_id: str) -> tuple[bytes, dict[str, str]]:
    raw = json.dumps(event).encode()
    return raw, {
        "X-Razorpay-Signature": _sig(raw, HOOK_SECRET),
        "X-Razorpay-Event-Id": event_id,
        "Content-Type": "application/json",
    }


async def test_webhook_pays_once_and_ignores_replays_and_bad_signatures(
    client: httpx.AsyncClient, maker: async_sessionmaker[AsyncSession]
) -> None:
    user_id, headers = user_token()
    order = await _buy(client, headers)
    event = {
        "event": "order.paid",
        "payload": {"order": {"entity": {"id": order["order_id"]}}, "payment": {"entity": {"id": "pay_3"}}},
    }
    raw, hook_headers = _hook(event, "evt_1")
    forged = {**hook_headers, "X-Razorpay-Signature": "0" * 64}
    assert (await client.post("/api/v1/billing/razorpay/webhook", content=raw, headers=forged)).status_code == 400

    res = await client.post("/api/v1/billing/razorpay/webhook", content=raw, headers=hook_headers)
    assert res.json() == {"status": "ok"}
    assert await _plan(maker, user_id) == Plan.PRO
    res = await client.post("/api/v1/billing/razorpay/webhook", content=raw, headers=hook_headers)
    assert res.json() == {"status": "duplicate"}
    async with maker() as session:
        row = await session.scalar(select(m.Payment).where(m.Payment.order_id == order["order_id"]))
        assert row is not None and row.status == "paid" and row.payment_id == "pay_3"


async def test_monthly_ends_back_to_free_unless_lifetime_is_owned(
    client: httpx.AsyncClient, maker: async_sessionmaker[AsyncSession]
) -> None:
    user_id, headers = user_token()
    res = await client.post("/api/v1/billing/razorpay/checkout", json={"plan": "monthly"}, headers=headers)
    assert res.status_code == 200, res.text
    sub_id = res.json()["subscription_id"]
    sub = {"subscription": {"entity": {"id": sub_id}}}

    raw, h = _hook({"event": "subscription.activated", "payload": sub}, "evt_a")
    await client.post("/api/v1/billing/razorpay/webhook", content=raw, headers=h)
    assert await _plan(maker, user_id) == Plan.PRO

    mine = (await client.get("/api/v1/billing/razorpay/mine", headers=headers)).json()
    assert (mine["plan"], mine["monthly"], mine["lifetime"]) == ("pro", "active", False)
    res = await client.post("/api/v1/billing/razorpay/cancel", headers=headers)
    assert res.status_code == 200, res.text
    assert res.json()["monthly"] == "cancelling"
    assert await _plan(maker, user_id) == Plan.PRO  # stays on until the paid period ends
    assert (await client.post("/api/v1/billing/razorpay/cancel", headers=headers)).status_code == 409

    raw, h = _hook({"event": "subscription.cancelled", "payload": sub}, "evt_b")
    await client.post("/api/v1/billing/razorpay/webhook", content=raw, headers=h)
    assert await _plan(maker, user_id) == Plan.FREE


async def test_checkout_is_closed_until_the_keys_are_set(maker: async_sessionmaker[AsyncSession]) -> None:
    redis = Redis.from_url(VALKEY_URL)
    try:
        await redis.ping()
    except Exception:
        pytest.skip("Valkey not reachable on 127.0.0.1:6379")
    app = create_app(
        Settings(environment="test", database_url="", valkey_url=VALKEY_URL, api_rate_limit_per_minute=1000)
    )
    app.state.sessionmaker, app.state.redis = maker, redis
    verifier = make_verifier()
    app.dependency_overrides[auth.get_verifier] = lambda: verifier
    _, headers = user_token()
    async with (
        app.router.lifespan_context(app),
        httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as c,
    ):
        offer = (await c.get("/api/v1/billing/offer")).json()
        assert offer["checkout_enabled"] is False
        res = await c.post("/api/v1/billing/razorpay/checkout", json={"plan": "lifetime"}, headers=headers)
        assert res.status_code == 503
    await redis.aclose()
