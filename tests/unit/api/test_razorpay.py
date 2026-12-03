"""Razorpay checkout pieces that need no database: prices, signatures, webhook events, the REST calls."""

from __future__ import annotations

import asyncio
import hashlib
import hmac
import json

import httpx
import pytest

from deno_api.razorpay import (
    RazorpayClient,
    RazorpayError,
    checkout_signature_ok,
    classify,
    subscription_signature_ok,
    webhook_signature_ok,
)
from deno_core import pricing

SECRET = "test_secret"


def _sig(message: str | bytes, secret: str = SECRET) -> str:
    raw = message.encode() if isinstance(message, str) else message
    return hmac.new(secret.encode(), raw, hashlib.sha256).hexdigest()


# ---- prices ------------------------------------------------------------------------------


def test_ladder_moves_up_only_when_a_tier_is_sold_out() -> None:
    first = pricing.LADDER[0]
    assert pricing.lifetime_offer(0, None).price == first.price
    assert pricing.lifetime_offer(first.seats - 1, None).left == 1
    after = pricing.lifetime_offer(first.seats, None)
    assert after.price == pricing.LADDER[1].price
    assert (after.sold, after.left) == (0, pricing.LADDER[1].seats)


def test_last_tier_has_no_seat_limit() -> None:
    o = pricing.lifetime_offer(10_000, "US")
    assert o.price == pricing.LADDER[-1].price
    assert o.seats == 0 and o.left is None


def test_india_is_charged_in_rupees_and_still_counts_the_seats() -> None:
    o = pricing.lifetime_offer(3, "in")
    assert (o.india, o.currency, o.symbol, o.price) == (True, "INR", "₹", pricing.INDIA_INR)
    assert o.amount_minor == pricing.INDIA_INR * 100
    assert o.left == pricing.LADDER[0].seats - 3


def test_the_server_price_is_in_minor_units() -> None:
    assert pricing.lifetime_offer(0, None).amount_minor == pricing.LADDER[0].price * 100


# ---- signatures --------------------------------------------------------------------------


def test_checkout_signature() -> None:
    good = _sig("order_1|pay_1")
    assert checkout_signature_ok(SECRET, order_id="order_1", payment_id="pay_1", signature=good)
    assert not checkout_signature_ok(SECRET, order_id="order_2", payment_id="pay_1", signature=good)
    assert not checkout_signature_ok("", order_id="order_1", payment_id="pay_1", signature=good)
    assert not checkout_signature_ok(SECRET, order_id="order_1", payment_id="pay_1", signature="")


def test_subscription_signature_has_the_ids_the_other_way_round() -> None:
    good = _sig("pay_1|sub_1")
    assert subscription_signature_ok(SECRET, subscription_id="sub_1", payment_id="pay_1", signature=good)
    assert not subscription_signature_ok(
        SECRET, subscription_id="sub_1", payment_id="pay_1", signature=_sig("sub_1|pay_1")
    )


def test_webhook_signature_covers_the_raw_body() -> None:
    body = b'{"event":"order.paid"}'
    assert webhook_signature_ok(SECRET, body, _sig(body))
    assert not webhook_signature_ok(SECRET, body + b" ", _sig(body))
    assert not webhook_signature_ok(SECRET, body, None)


# ---- webhook events ----------------------------------------------------------------------


def test_order_paid_and_payment_captured_both_mean_lifetime_paid() -> None:
    a = classify(
        {
            "event": "order.paid",
            "payload": {"order": {"entity": {"id": "order_1"}}, "payment": {"entity": {"id": "pay_1"}}},
        }
    )
    b = classify(
        {"event": "payment.captured", "payload": {"payment": {"entity": {"id": "pay_1", "order_id": "order_1"}}}}
    )
    assert a.kind == b.kind == "lifetime_paid"
    assert a.order_id == b.order_id == "order_1"
    assert a.payment_id == "pay_1"


def test_subscription_events() -> None:
    sub = {"subscription": {"entity": {"id": "sub_1"}}}
    assert classify({"event": "subscription.charged", "payload": sub}).kind == "monthly_active"
    for name in ("subscription.cancelled", "subscription.halted", "subscription.completed"):
        assert classify({"event": name, "payload": sub}).kind == "monthly_ended"


def test_unknown_or_incomplete_events_are_ignored() -> None:
    assert classify({"event": "refund.created", "payload": {}}).kind == "ignore"
    assert classify({"event": "payment.captured", "payload": {"payment": {"entity": {"id": "pay_1"}}}}).kind == "ignore"
    assert classify({}).kind == "ignore"


# ---- REST calls ---------------------------------------------------------------------------


def test_create_order_sends_the_amount_with_basic_auth() -> None:
    seen: dict[str, object] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["auth"] = request.headers["authorization"]
        seen["body"] = json.loads(request.content)
        return httpx.Response(200, json={"id": "order_9", "status": "created"})

    client = RazorpayClient("rzp_test_key", "s3cret", transport=httpx.MockTransport(handler))
    order = asyncio.run(client.create_order(amount=4900, currency="USD", receipt="kn_1", notes={"user_id": "u"}))
    assert order["id"] == "order_9"
    assert seen["url"] == "https://api.razorpay.com/v1/orders"
    assert str(seen["auth"]).startswith("Basic ")
    assert seen["body"] == {"amount": 4900, "currency": "USD", "receipt": "kn_1", "notes": {"user_id": "u"}}


def test_razorpay_errors_are_raised_without_the_secret() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(400, json={"error": {"description": "Currency is not supported"}})

    client = RazorpayClient("rzp_test_key", "s3cret", transport=httpx.MockTransport(handler))
    with pytest.raises(RazorpayError) as err:
        asyncio.run(client.create_order(amount=4900, currency="USD", receipt="kn_1", notes={}))
    assert "Currency is not supported" in str(err.value)
    assert "s3cret" not in str(err.value)
