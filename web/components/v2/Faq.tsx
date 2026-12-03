import { FAQ } from '@/lib/v2/content';
import { PLUGIN_REPO } from '@/lib/site';
import { Kino } from './Doodle';
import { Icon } from './icons';

/** FAQ (after OrionEdits): title and mascot on the left, stays put while the answers scroll on the right. */
export function Faq() {
  return (
    <section id="faq" className="v-section" aria-labelledby="faq-title">
      <div className="v-wrap v-wrap--wide v-faq2">
        <div className="v-faq2__side">
          <span className="v-faq2__label"><Kino size={56} />FAQ</span>
          <h2 id="faq-title" className="v-h2">Questions,<br />answered.</h2>
          <p className="v-faq2__help">
            Can&apos;t find what you&apos;re looking for?{' '}
            <a href={`https://github.com/${PLUGIN_REPO}/issues`} target="_blank" rel="noreferrer">Ask us on GitHub</a>{' '}
            and we will answer there.
          </p>
        </div>
        <div className="v-faq2__list">
          {FAQ.map((f, i) => (
            <details key={f.q} className="v-faq2__item" open={i === 0}>
              <summary>
                <span>{f.q}</span>
                <span className="v-faq2__btn" aria-hidden="true"><Icon name="plus" size={14} stroke={2.2} /></span>
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
