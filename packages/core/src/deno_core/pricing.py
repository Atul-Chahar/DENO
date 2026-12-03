"""Prices the API charges and the site shows (docs/21 §5). PLACEHOLDER values until Atul decides them.

One place for both: the homepage reads ``GET /api/v1/billing/offer`` and checkout charges what this module says,
so the price on the page is the price charged. Seat counts come from paid Lifetime orders, never invented.
``web/lib/v2/content.ts`` keeps the same numbers only as the fallback when the API can't be reached.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

Currency = Literal["USD", "INR"]


@dataclass(frozen=True)
class Tier:
    seats: int  # 0 = no limit (the last tier)
    price: int  # USD, whole dollars
    label: str


# PLACEHOLDER: the public price ladder. The price goes up as licences sell; real counts, no timers.
LADDER: tuple[Tier, ...] = (
    Tier(25, 49, "Founding"),
    Tier(50, 79, "Early"),
    Tier(100, 119, "Launch"),
    Tier(0, 149, "Standard"),
)
# PLACEHOLDER: monthly plan, USD. Charged through a Razorpay Subscription plan (settings.razorpay_plan_monthly).
MONTHLY_USD = 19
# PLACEHOLDER: India gets its own Lifetime price, charged in rupees ("was" is the standard price in rupees).
INDIA_INR = 1599
INDIA_WAS_INR = 3999

SYMBOL: dict[str, str] = {"USD": "$", "INR": "₹"}


@dataclass(frozen=True)
class Offer:
    india: bool
    label: str
    price: int  # whole units of `currency`
    was: int
    currency: Currency
    symbol: str
    seats: int  # seats in the current tier, 0 = unlimited
    sold: int  # sold in the current tier
    left: int | None

    @property
    def amount_minor(self) -> int:
        """What Razorpay is asked to charge: cents or paise."""
        return self.price * 100


def tier_index(sold_total: int) -> int:
    """The ladder step that the next Lifetime licence is sold at."""
    before = 0
    for i, tier in enumerate(LADDER):
        if not tier.seats or sold_total - before < tier.seats:
            return i
        before += tier.seats
    return len(LADDER) - 1


def lifetime_offer(sold_total: int, country: str | None) -> Offer:
    """The Lifetime offer for a visitor, given how many Lifetime licences are paid for so far."""
    i = tier_index(max(0, sold_total))
    tier = LADDER[i]
    before = sum(t.seats for t in LADDER[:i])
    sold = max(0, sold_total - before) if tier.seats else 0
    left = tier.seats - sold if tier.seats else None
    if (country or "").upper() == "IN":
        return Offer(True, "India price", INDIA_INR, INDIA_WAS_INR, "INR", SYMBOL["INR"], tier.seats, sold, left)
    return Offer(
        False, f"{tier.label} price", tier.price, LADDER[-1].price, "USD", SYMBOL["USD"], tier.seats, sold, left
    )
