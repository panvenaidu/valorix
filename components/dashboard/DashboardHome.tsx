'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { NavGlyph } from '@/components/ui/NavGlyph';
import styles from './dashboard.module.css';

const agents = [
  {
    name: 'Jett',
    role: 'Duelist',
    origin: 'South Korea',
    id: 'add6443a-41bd-e414-f6ad-e58d267f4e95',
    description:
      'Jett rides the wind to reach high ground, dash through danger and strike with a storm of throwing knives.',
  },
  {
    name: 'Phoenix',
    role: 'Duelist',
    origin: 'United Kingdom',
    id: 'eb93336a-449b-9c1b-0a54-a891f7921d69',
    description:
      'Phoenix bends fire around corners and turns it into a wall of cover. His own flames can restore his health.',
  },
  {
    name: 'Viper',
    role: 'Controller',
    origin: 'United States',
    id: '707eab51-4836-f488-046a-cda6bf494859',
    description:
      'Viper splits a site with a toxic screen and controls sightlines with a poison cloud. Both draw from the same fuel supply.',
  },
  {
    name: 'Omen',
    role: 'Controller',
    origin: 'Unknown',
    id: '8e253930-4c05-31dd-1b6c-968525494517',
    description:
      'Omen casts shadows across the map, limits enemy vision and slips into unexpected positions with short teleports.',
  },
  {
    name: 'Reyna',
    role: 'Duelist',
    origin: 'Mexico',
    id: 'a3bfb853-43b2-7238-a4f1-ad90e9e46bcc',
    description:
      'Reyna draws power from fallen opponents. Each soul orb gives her a choice between healing and briefly becoming intangible.',
  },
];

const maps = [
  { name: 'Ascent', place: 'Italy', sites: 2, id: '7eaecc1b-4337-bbf6-6ab9-04b8f06b3319' },
  { name: 'Haven', place: 'Bhutan', sites: 3, id: '2bee0dc9-4ffe-519b-1cbd-7fbe763a6047' },
  { name: 'Lotus', place: 'India', sites: 3, id: '2fe4ed3a-450a-948b-6d6b-e89a78e680a9' },
  { name: 'Sunset', place: 'United States', sites: 2, id: '92584fbe-486a-b1b2-9faa-39b0f486b498' },
];

function Arrow() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M3 12h17m-7-7 7 7-7 7" />
    </svg>
  );
}

function Spotlight() {
  const [agent, setAgent] = useState(agents[0]!);
  return (
    <section className={styles.hero} aria-label="Agent spotlight">
      <div className={styles.art} key={agent.id}>
        <Image
          src={`/spotlight/${agent.name.toLowerCase()}.webp`}
          alt=""
          fill
          priority
          unoptimized
        />
      </div>
      <div className={styles.heroContent}>
        <div aria-live="polite" className={styles.copy}>
          <div className={styles.eyebrow}>Agent spotlight</div>
          <h1>{agent.name}</h1>
          <div className={styles.meta}>
            <Image
              src={`/spotlight/${agent.role.toLowerCase()}-icon.webp`}
              width={18}
              height={18}
              alt=""
              unoptimized
            />
            {agent.role}
            <span />
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              aria-hidden="true"
            >
              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.8" />
            </svg>
            {agent.origin}
          </div>
          <p>{agent.description}</p>
          <Link className={styles.cta} href={`/catalog/agents/${agent.id}`}>
            View agent <Arrow />
          </Link>
        </div>
        <div className={styles.choices} role="group" aria-label="Choose featured agent">
          {agents.map((item) => (
            <button
              key={item.id}
              aria-label={item.name}
              title={item.name}
              aria-pressed={agent.id === item.id}
              onClick={() => setAgent(item)}
            >
              <Image
                src={`/spotlight/${item.name.toLowerCase()}-icon.webp`}
                width={80}
                height={80}
                alt=""
                unoptimized
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function DashboardHome() {
  return (
    <>
      <Spotlight />
      <div className={styles.sections}>
        <section aria-labelledby="maps-title">
          <div className={styles.heading}>
            <h2 id="maps-title">Featured maps</h2>
            <Link href="/catalog/maps">
              All maps <Arrow />
            </Link>
          </div>
          <div className={styles.maps}>
            {maps.map((map) => (
              <Link key={map.id} href={`/catalog/maps/${map.id}`} className={styles.map}>
                <Image
                  src={`/dashboard/${map.name.toLowerCase()}.webp`}
                  alt=""
                  fill
                  sizes="(max-width:760px) 50vw, 24vw"
                />
                <div>
                  <h3>{map.name}</h3>
                  <p>
                    {map.place} <span /> {map.sites} sites
                  </p>
                </div>
                <Arrow />
              </Link>
            ))}
          </div>
        </section>
        <section aria-labelledby="tools-title">
          <div className={styles.heading}>
            <h2 id="tools-title">Player tools</h2>
          </div>
          <div className={styles.tools}>
            <Link href="/performance">
              <NavGlyph name="analytics" />
              <div>
                <h3>Match log</h3>
                <p>Log scores and follow your win rate and K/D over time.</p>
              </div>
              <Arrow />
            </Link>
            <Link href="/catalog/weapons?endpoint=weapon-skins">
              <NavGlyph name="weapon" />
              <div>
                <h3>Skin browser</h3>
                <p>Browse weapon finishes, color variants and upgrade levels.</p>
              </div>
              <Arrow />
            </Link>
            <Link href="/catalog/competitive-tiers">
              <NavGlyph name="progress" />
              <div>
                <h3>Competitive ranks</h3>
                <p>Explore rank tiers and badges from Iron to Radiant.</p>
              </div>
              <Arrow />
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
