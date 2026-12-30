import type { ReactNode } from 'react';
import { PORTRAIT_WIDTHS, artSet } from '@/lib/art';
import styles from './auth.module.css';

const ART = {
  jett: 'https://media.valorant-api.com/agents/add6443a-41bd-e414-f6ad-e58d267f4e95/fullportrait.png',
  reyna: 'https://media.valorant-api.com/agents/a3bfb853-43b2-7238-a4f1-ad90e9e46bcc/fullportrait.png',
  cypher: 'https://media.valorant-api.com/agents/117ed9e3-49f3-6512-3ccf-0cada7e3823b/fullportrait.png',
};

/** The two halves of every sign-in screen: an agent on a dark stage, and the form. Phones and tablets get the form alone. */
export function AuthStage({ agent, children }: { agent: keyof typeof ART; children: ReactNode }) {
  return (
    <div className={styles.stage}>
      <aside className={`tone-dark ${styles.art}`}>
        <p className="t-head">Your game, saved.</p>
        <p className={`t-body ${styles.sub}`}>Match log, lineups and profile on every device you sign in on.</p>
        {/* Lazy on purpose: the art is hidden on small screens, so they never download it. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- sized game art */}
        <img {...artSet(ART[agent], PORTRAIT_WIDTHS, '720px')} alt="" loading="lazy" decoding="async" />
      </aside>
      <section className={styles.side}>{children}</section>
    </div>
  );
}
