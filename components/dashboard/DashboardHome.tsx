import Image from 'next/image';
import Link from 'next/link';
import styles from './dashboard.module.css';

const maps = [
  { name: 'Ascent', site: 'VENICE, ITALY', art: '/dashboard/ascent.webp', id: '7eaecc1b-4337-bbf6-6ab9-04b8f06b3319' },
  { name: 'Haven', site: 'THIMPHU, BHUTAN', art: '/dashboard/haven.webp', id: '2bee0dc9-4ffe-519b-1cbd-7fbe763a6047' },
  { name: 'Sunset', site: 'LOS ANGELES, USA', art: '/dashboard/sunset.webp', id: '92584fbe-486a-b1b2-9faa-39b0f486b498' },
  { name: 'Lotus', site: 'WESTERN GHATS, INDIA', art: '/dashboard/lotus.webp', id: '2fe4ed3a-450a-948b-6d6b-e89a78e680a9' },
];

const agents = [
  { name: 'Jett', role: 'DUELIST', art: '/dashboard/jett.webp', id: 'add6443a-41bd-e414-f6ad-e58d267f4e95' },
  { name: 'Phoenix', role: 'DUELIST', art: '/dashboard/phoenix.webp', id: 'eb93336a-449b-9c1b-0a54-a891f7921d69' },
  { name: 'Omen', role: 'CONTROLLER', art: '/dashboard/omen.webp', id: '8e253930-4c05-31dd-1b6c-968525494517' },
  { name: 'Sage', role: 'SENTINEL', art: '/dashboard/sage.webp', id: '569fdd95-4d10-43ab-ca70-79becc718b46' },
  { name: 'Clove', role: 'CONTROLLER', art: '/dashboard/clove.webp', id: '1dbf2edd-4729-0984-3115-daa5eed44993' },
];

export function DashboardHome() {
  return (
    <div className={styles.home}>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroBackdrop} />
        <div className={styles.heroGrid} />
        <div className={styles.heroCopy}>
          <span className={styles.kicker}><i /> AGENT SPOTLIGHT <b> / </b> DUELIST</span>
          <h1 id="hero-title">JETT<br /><em>THE DUELIST.</em></h1>
          <p>Take space with Tailwind and Updraft, then turn an opening into a site hit with Blade Storm.</p>
          <div className={styles.heroLinks}>
            <Link href="/catalog/agents/add6443a-41bd-e414-f6ad-e58d267f4e95" className={styles.primaryLink}>VIEW JETT PROFILE <span aria-hidden="true">↗</span></Link>
            <Link href="/catalog/maps" className={styles.secondaryLink}>BROWSE MAPS <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
        <Image className={styles.heroAgent} src="/dashboard/jett.webp" alt="Jett, VALORANT duelist" width={850} height={772} priority />
      </section>

      <section className={styles.section} aria-labelledby="maps-title">
        <div className={styles.sectionHead}>
          <div><h2 id="maps-title">MAP <em>INTEL</em></h2></div>
          <Link href="/catalog/maps" className={styles.textLink}>ALL MAPS <span aria-hidden="true">↗</span></Link>
        </div>
        <div className={styles.mapGrid}>
          {maps.map((map) => (
            <Link href={`/catalog/maps/${map.id}`} className={styles.mapCard} key={map.id}>
              <Image src={map.art} alt={`${map.name} map environment`} fill sizes="(max-width: 700px) 50vw, 25vw" className={styles.mapArt} />
              <span className={styles.mapShade} />
              <span className={styles.mapInfo}><span>{map.site}</span><b>{map.name}</b></span>
              <span className={styles.cardArrow} aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section className={`${styles.section} ${styles.rosterSection}`} aria-labelledby="agents-title">
        <div className={styles.sectionHead}>
          <div><h2 id="agents-title">AGENT <em>ROSTER</em></h2></div>
          <Link href="/catalog/agents" className={styles.textLink}>MEET THE ROSTER <span aria-hidden="true">↗</span></Link>
        </div>
        <div className={styles.roster}>
          {agents.map((agent) => (
            <Link href={`/catalog/agents/${agent.id}`} className={styles.agentCard} key={agent.id}>
              <div className={styles.agentPortrait}><Image src={agent.art} alt={agent.name} fill sizes="(max-width: 700px) 35vw, 16vw" /></div>
              <div className={styles.agentMeta}><span>{agent.role}</span><b>{agent.name}</b></div>
              <span className={styles.agentArrow} aria-hidden="true">↗</span>
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.bottomPanel} aria-label="More VALORANT resources">
        <div className={styles.panelRule} />
        <div><h2>MATCH<br /><em>PERFORMANCE.</em></h2></div>
        <div className={styles.panelAction}><p>Keep a personal match log and review your own performance over time.</p><Link href="/performance" className={styles.primaryLink}>OPEN MATCH LOG <span aria-hidden="true">↗</span></Link></div>
      </section>
    </div>
  );
}
