"""What the person makes (picked on the dashboard: "What do you make?"), and how Claude should tailor its help.

The same four choices and first prompts as ``web/lib/v2/dashboard.ts``; keep them in step. The MCP tool
``get_my_profile`` returns the matching entry so Claude suggests the right recipes and looks first.
"""

from __future__ import annotations

from typing import Literal, TypedDict, get_args

PersonaId = Literal["youtube", "marketing", "founders", "personal"]
PERSONA_IDS: tuple[str, ...] = get_args(PersonaId)


class Persona(TypedDict):
    id: str
    title: str
    makes: str
    start_with: list[str]  # skills and playbooks to reach for first
    formats: list[str]  # ratios and lengths that fit
    first_prompts: list[str]


PERSONAS: dict[str, Persona] = {
    "youtube": {
        "id": "youtube",
        "title": "Makes YouTube videos",
        "makes": "Story videos, Shorts, hooks and scripts.",
        "start_with": [
            "research skill: `studio viral <niche> --shorts` before writing a hook",
            "video skill with the Story or Essay film recipes; strong hook in the first 2 seconds",
            "captions skill for word-by-word captions on Shorts",
        ],
        "formats": ["9:16 Shorts, 30-60 s", "16:9 story videos, 3-10 min"],
        "first_prompts": [
            "Find what is going viral in my niche on YouTube Shorts and write me three hooks in the same pattern.",
            "Make a 60-second story video for Shorts about a topic, with a strong hook, captions and calm music.",
            "Study this creator's last five videos and tell me how they edit.",
        ],
    },
    "marketing": {
        "id": "marketing",
        "title": "Markets a product or brand",
        "makes": "Ads, explainers and social cuts on brand.",
        "start_with": [
            "set_brand_kit first, so every video uses the brand's colours, fonts and logo",
            "video skill with the Explainer and Vertical feature recipes; deliver 9:16, 1:1 and 16:9",
            "research skill to see which short videos in the niche get the most views",
        ],
        "formats": ["9:16, 1:1 and 16:9 cuts of the same 15-30 s ad", "30 s captioned explainers for LinkedIn"],
        "first_prompts": [
            "Turn this product update into a 20-second ad in 9:16, 1:1 and 16:9, on our brand.",
            "Find the most-watched short videos in our niche and tell me why they work.",
            "Make a 30-second captioned explainer of this feature for LinkedIn.",
        ],
    },
    "founders": {
        "id": "founders",
        "title": "Building a startup",
        "makes": "Launch films, feature reels and changelogs.",
        "start_with": [
            "video skill with the SaaS launch, Repo promo and Changelog recipes",
            "read the product's site or repo for real screens and claims; invent no numbers",
            "research skill for hooks that work in the market before launch day",
        ],
        "formats": ["16:9 launch film, 20-40 s", "9:16 feature reel, 15 s"],
        "first_prompts": [
            "Make a 30-second launch film for my product from this website or repo.",
            "Make a changelog video of what we shipped this week.",
            "Find viral videos in my market and write three hooks for my launch.",
        ],
    },
    "personal": {
        "id": "personal",
        "title": "Growing a personal brand",
        "makes": "Reels from their own clips, carousels, daily posts.",
        "start_with": [
            "`studio trim` on the raw clip, then the looks playbook (Punch, Billboard, Sideline, Serif, Spotlight, Collage)",
            "clone skill: `studio study --creator` to copy a creator's editing style, never their footage",
            "stills skill for carousels from the same notes",
        ],
        "formats": ["9:16 Reels, 15-45 s", "4:5 carousels, 6-10 pages"],
        "first_prompts": [
            "Cut the pauses out of my clip and make it a Punch-style Reel with captions.",
            "Edit my clip in this creator's style.",
            "Turn my notes on this topic into a Reel and an 8-page carousel.",
        ],
    },
}


def persona(value: object) -> Persona | None:
    """The persona for a stored or claimed value, or None if it isn't one of the four."""
    return PERSONAS.get(str(value)) if value in PERSONA_IDS else None
