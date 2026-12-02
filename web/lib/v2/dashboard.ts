import type { PersonaId } from './content';

/** What the dashboard asks a new account, and what each kind of maker should say to their AI first. */
export const PERSONA_CHOICES: { id: PersonaId; title: string; line: string; icon: 'footage' | 'sparkles' | 'grid' | 'voice' }[] = [
  { id: 'youtube', title: 'I make YouTube videos', line: 'Story videos, Shorts, hooks and scripts.', icon: 'footage' },
  { id: 'marketing', title: 'I market a product or brand', line: 'Ads, explainers and social cuts on brand.', icon: 'sparkles' },
  { id: 'founders', title: 'I am building a startup', line: 'Launch films, feature reels and changelogs.', icon: 'grid' },
  { id: 'personal', title: 'I am growing a personal brand', line: 'Reels from my clips, carousels, daily posts.', icon: 'voice' },
];

export const PERSONA_PROMPTS: Record<PersonaId, { tag: string; text: string }[]> = {
  youtube: [
    { tag: 'Research', text: 'Find what is going viral in my niche on YouTube Shorts and write me three hooks in the same pattern. My niche is: ' },
    { tag: 'Video', text: 'Make a 60-second story video for Shorts about this topic, with a strong hook, captions and calm music: ' },
    { tag: 'Study', text: "Study this creator's last five videos and tell me how they edit: " },
  ],
  marketing: [
    { tag: 'Ad', text: 'Turn this product update into a 20-second ad in 9:16, 1:1 and 16:9, on our brand: ' },
    { tag: 'Research', text: 'Find the most-watched short videos in our niche and tell me why they work. Our niche is: ' },
    { tag: 'Explainer', text: 'Make a 30-second captioned explainer of this feature for LinkedIn: ' },
  ],
  founders: [
    { tag: 'Launch', text: 'Make a 30-second launch film for my product from this website or repo: ' },
    { tag: 'Changelog', text: 'Make a changelog video of what we shipped this week: ' },
    { tag: 'Hooks', text: 'Find viral videos in my market and write three hooks for my launch. My market is: ' },
  ],
  personal: [
    { tag: 'Clip', text: 'Cut the pauses out of my clip and make it a Punch-style Reel with captions. The file is: ' },
    { tag: 'Clone', text: "Edit my clip in this creator's style: " },
    { tag: 'Carousel', text: 'Turn my notes on this topic into a Reel and an 8-page carousel: ' },
  ],
};
