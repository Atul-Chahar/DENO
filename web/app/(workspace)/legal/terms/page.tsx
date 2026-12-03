import { SimpleShell } from '@/components/pages/SimpleShell';

export const metadata = { title: 'Terms' };

export default function Terms() {
  return (
    <SimpleShell>
      <div className="section-title">
        <h2>Terms</h2>
        <p>The short version. Last updated December 2026.</p>
      </div>
      <div className="card prose">
        <h3>What this is</h3>
        <p>A video studio for your own AI: playbooks, recipes, styles, licensed media search, research tools and a review loop. Your AI writes the video and the studio kit renders it on your computer. You are responsible for what you make and publish.</p>
        <h3>Your content and other people&apos;s</h3>
        <p>Use footage, music and images you have the rights to. Media the studio finds carries its licence; non-commercial and unknown licences are kept out of final videos. The research tools study other creators&apos; videos for style only: don&apos;t re-upload, re-cut or copy their footage, music or scripts.</p>
        <h3>Nothing is posted for you</h3>
        <p>The studio never posts, likes, comments or messages on your behalf.</p>
        <h3>Fair use</h3>
        <p>Don&apos;t use the studio to harass people, to scrape at scale, or to publish content that pretends to be someone else. We may suspend accounts that do.</p>
        <h3>Plans</h3>
        <p>A lifetime licence is one payment for the product as it is sold, with updates. Monthly plans renew until you cancel. If a payment fails, your account moves to the Free plan and your data stays.</p>
        <h3>Contact</h3>
        <p>Questions or content removal: use the <a href="/takedown">takedown page</a>.</p>
      </div>
    </SimpleShell>
  );
}
