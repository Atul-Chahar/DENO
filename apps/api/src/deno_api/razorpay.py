"""Razorpay: the few REST calls checkout needs, and signature checks (docs/10, decided 2026-11-16).

No SDK: two POSTs and HMAC-SHA256 checks are all we use, and the official SDK is synchronous.
Card data never reaches us; the browser talks to Razorpay's own checkout.
"""

from __future__ import annotations

import hashlib
import hmac
from dataclasses import dataclass
from typing import Any

import httpx

API = "https://api.razorpay.com/v1"


class RazorpayError(Exception):
    """Razorpay refused or could not be reached. The message is safe to log, never shown with secrets."""


def _hmac(secret: str, message: bytes) -> str:
    return hmac.new(secret.encode(), message, hashlib.sha256).hexdigest()


def checkout_signature_ok(secret: str, *, order_id: str, payment_id: str, signature: str) -> bool:
    """The `razorpay_signature` Checkout returns for an order: HMAC(order_id|payment_id, key secret)."""
    return bool(secret and signature) and hmac.compare_digest(
        _hmac(secret, f"{order_id}|{payment_id}".encode()), signature
    )


def subscription_signature_ok(secret: str, *, subscription_id: str, payment_id: str, signature: str) -> bool:
    """For a subscription the order is reversed: HMAC(payment_id|subscription_id, key secret)."""
    return bool(secret and signature) and hmac.compare_digest(
        _hmac(secret, f"{payment_id}|{subscription_id}".encode()), signature
    )


def webhook_signature_ok(secret: str, body: bytes, signature: str | None) -> bool:
    """`X-Razorpay-Signature`: HMAC of the raw body with the webhook secret set in the dashboard."""
    return bool(secret and signature) and hmac.compare_digest(_hmac(secret, body), signature or "")


@dataclass(frozen=True)
class WebhookAction:
    """What a webhook event means for us, reduced to the fields we use."""

    kind: str  # "lifetime_paid" | "monthly_active" | "monthly_ended" | "payment_failed" | "ignore"
    order_id: str | None = None
    subscription_id: str | None = None
    payment_id: str | None = None


def classify(event: dict[str, Any]) -> WebhookAction:
    name = str(event.get("event") or "")
    payload = event.get("payload") or {}
    payment = (payload.get("payment") or {}).get("entity") or {}
    order = (payload.get("order") or {}).get("entity") or {}
    sub = (payload.get("subscription") or {}).get("entity") or {}
    if name in {"order.paid", "payment.captured"}:
        order_id = order.get("id") or payment.get("order_id")
        if not order_id:
            return WebhookAction("ignore")
        return WebhookAction("lifetime_paid", order_id=str(order_id), payment_id=payment.get("id"))
    if name in {"subscription.activated", "subscription.charged", "subscription.resumed"} and sub.get("id"):
        return WebhookAction("monthly_active", subscription_id=str(sub["id"]), payment_id=payment.get("id"))
    ended = {"subscription.cancelled", "subscription.halted", "subscription.completed", "subscription.paused"}
    if name in ended and sub.get("id"):
        return WebhookAction("monthly_ended", subscription_id=str(sub["id"]))
    if name == "payment.failed" and payment.get("order_id"):
        return WebhookAction("payment_failed", order_id=str(payment["order_id"]), payment_id=payment.get("id"))
    return WebhookAction("ignore")


class RazorpayClient:
    def __init__(self, key_id: str, key_secret: str, *, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self._auth = (key_id, key_secret)
        self._transport = transport

    async def _post(self, path: str, body: dict[str, Any]) -> dict[str, Any]:
        try:
            async with httpx.AsyncClient(auth=self._auth, timeout=15, transport=self._transport) as client:
                res = await client.post(f"{API}{path}", json=body)
        except httpx.HTTPError as exc:
            raise RazorpayError(f"razorpay unreachable: {type(exc).__name__}") from exc
        if res.status_code >= 400:
            try:
                desc = str(res.json().get("error", {}).get("description", ""))[:200]
            except ValueError:
                desc = ""
            raise RazorpayError(f"razorpay {path} {res.status_code}: {desc}")
        data: dict[str, Any] = res.json()
        return data

    async def create_order(self, *, amount: int, currency: str, receipt: str, notes: dict[str, str]) -> dict[str, Any]:
        return await self._post("/orders", {"amount": amount, "currency": currency, "receipt": receipt, "notes": notes})

    async def cancel_subscription(self, subscription_id: str) -> dict[str, Any]:
        """Stop renewing at the end of the period already paid for (Razorpay then sends subscription.cancelled)."""
        return await self._post(f"/subscriptions/{subscription_id}/cancel", {"cancel_at_cycle_end": 1})

    async def create_subscription(self, *, plan_id: str, notes: dict[str, str]) -> dict[str, Any]:
        # 120 monthly charges = 10 years; the person cancels whenever they like.
        return await self._post(
            "/subscriptions", {"plan_id": plan_id, "total_count": 120, "customer_notify": 1, "notes": notes}
        )
