/**
 * Real results from the kit's own search: `studio viral "<niche>" --shorts --limit 24`, run 2026-12-03
 * (YouTube, under 4 minutes, ranked by views). Generated from research/viral-<niche>.json; re-run before launch.
 * Thumbnails come from YouTube (i.ytimg.com, allowed by the CSP); every card links to the video.
 */
export const VIRAL_DATE = '3 Dec 2026';

export interface ViralVideo { id: string; title: string; channel: string; views: number; duration: number }
export interface ViralNiche {
  niche: string;
  label: string;
  videos: ViralVideo[];
  patterns: { medianWords: number; withNumber: number; you: number; howOrWhy: number; openers: string[] };
}

export const VIRAL: ViralNiche[] = [
  {
    "niche": "home workout",
    "label": "Home workouts",
    "videos": [
      {
        "id": "4hwIT6Bi50U",
        "title": "Immersive Interactive Warm Up | Full Body  | No Equipment | Easy Daily Routine",
        "channel": "Immersive Warm-Up",
        "views": 12915205,
        "duration": 175
      },
      {
        "id": "XKOFvn2AXeQ",
        "title": "29 MINUTES DANCE WORKOUT BEST CARDIO EVER FOR BEGINNERS",
        "channel": "Bullet Fitness",
        "views": 1528730,
        "duration": 181
      },
      {
        "id": "LsgM2n3cP0M",
        "title": "5 Killer Dumbbell Exercises to Grow bigger and Rounder Shoulders Fast",
        "channel": "Home Workout",
        "views": 1350575,
        "duration": 187
      },
      {
        "id": "LB9_9aN8Wxk",
        "title": "6 Easy but Perfect Standing Only Exercises to Burn Belly fat and Lose Overal Body Fat",
        "channel": "Home Workout",
        "views": 1084799,
        "duration": 188
      }
    ],
    "patterns": {
      "medianWords": 14,
      "withNumber": 75,
      "you": 0,
      "howOrWhy": 0,
      "openers": [
        "5",
        "6",
        "29"
      ]
    }
  },
  {
    "niche": "productivity hacks",
    "label": "Productivity",
    "videos": [
      {
        "id": "bWLizOvhZXY",
        "title": "HOW TO MAKE TIME FOR EVERYTHING (seriously): staying productive, time management, planning tips",
        "channel": "Carlino Denver",
        "views": 1800733,
        "duration": 216
      },
      {
        "id": "IralM-TQOU4",
        "title": "The easiest Mac productivity guide you’ll ever see",
        "channel": "Bog",
        "views": 336090,
        "duration": 238
      },
      {
        "id": "UhdowFCwuGo",
        "title": "Sam Altman's Productivity System: Start Using It Today (Fast & Simple)",
        "channel": "Bill Rice Strategy",
        "views": 304425,
        "duration": 178
      },
      {
        "id": "AgyTABx3Jc8",
        "title": "My Favorite Productivity Hacks",
        "channel": "Amy Landino",
        "views": 18461,
        "duration": 216
      }
    ],
    "patterns": {
      "medianWords": 9,
      "withNumber": 47,
      "you": 60,
      "howOrWhy": 7,
      "openers": [
        "productivity",
        "unlock",
        "3"
      ]
    }
  },
  {
    "niche": "easy recipes",
    "label": "Easy recipes",
    "videos": [
      {
        "id": "hhhqb2r0aC8",
        "title": "10 Minutes Instant Dinner Recipe| Easy Dinner Recipe| Quick Dinner Recipe| Veg Dinner Recipes Indian",
        "channel": "She Cooks",
        "views": 3950968,
        "duration": 184
      },
      {
        "id": "grnj0xoPmjQ",
        "title": "5 Minutes Recipe | Healthy and Quick Tiffin Recipes | Kids Lunchbox Recipe | Easy Recipes | Snacks",
        "channel": "YamYam Foods5",
        "views": 502358,
        "duration": 215
      },
      {
        "id": "Ew2aCSJV5tk",
        "title": "Healthy Dinner Bowl My Family Loves! | Quick & Easy Winter Soup Recipe | Veg Minestrone Soup",
        "channel": "Homemade Happiness With Manisha",
        "views": 30867,
        "duration": 218
      },
      {
        "id": "YnHCH0yw6lo",
        "title": "Lasagna Soup Easy Recipe!",
        "channel": "Love Kari Cooking",
        "views": 15548,
        "duration": 157
      }
    ],
    "patterns": {
      "medianWords": 15,
      "withNumber": 40,
      "you": 0,
      "howOrWhy": 0,
      "openers": [
        "5",
        "10",
        "healthy"
      ]
    }
  },
  {
    "niche": "saas marketing",
    "label": "SaaS marketing",
    "videos": [
      {
        "id": "ZK-rNEhJIDs",
        "title": "Product Demo Video | SaaS Explainer Video | Infinity",
        "channel": "What a Story - The Video Partner for SaaS & AI",
        "views": 527675,
        "duration": 20
      },
      {
        "id": "SgmuplXU2iY",
        "title": "Best SaaS Product Launch Ad Video | LangEase",
        "channel": "Zelios - Animated Video Production",
        "views": 459047,
        "duration": 34
      },
      {
        "id": "aAvDI1qae-U",
        "title": "Best SaaS Marketing Video | Promotional Brand Video | Supahub",
        "channel": "Zelios - Animated Video Production",
        "views": 449723,
        "duration": 57
      },
      {
        "id": "aSte18D2_YE",
        "title": "Top SaaS Marketing Video Example | NeuraFlow",
        "channel": "Zelios - Animated Video Production",
        "views": 428796,
        "duration": 21
      }
    ],
    "patterns": {
      "medianWords": 9,
      "withNumber": 13,
      "you": 13,
      "howOrWhy": 0,
      "openers": [
        "saas",
        "best",
        "product"
      ]
    }
  }
];
