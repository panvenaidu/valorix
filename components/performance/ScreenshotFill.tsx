'use client';

import { useState } from 'react';
import { AGENT_NAMES, MAP_NAMES } from '@/lib/roster';

export type MatchFill = Partial<Record<'map' | 'agent' | 'teamScore' | 'opponentScore' | 'kills' | 'deaths' | 'assists', string>>;

type Tesseract = { recognize: (image: HTMLCanvasElement, lang: string) => Promise<{ data: { text: string } }> };
const SCRIPT = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
const EXTRA_MAPS = ['Summit'];

let loader: Promise<Tesseract> | null = null;
function loadOcr() {
  loader ??= new Promise<Tesseract>((resolve, reject) => {
    const existing = (window as unknown as { Tesseract?: Tesseract }).Tesseract;
    if (existing) return resolve(existing);
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      const ocr = (window as unknown as { Tesseract?: Tesseract }).Tesseract;
      if (ocr) resolve(ocr);
      else reject(new Error('missing'));
    };
    script.onerror = () => {
      loader = null;
      reject(new Error('load'));
    };
    document.head.appendChild(script);
  });
  return loader;
}

/** Upscales and boosts contrast so the scoreboard numbers read cleanly. */
async function prepare(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(2, 2400 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d')!;
    context.filter = 'grayscale(1) contrast(1.6)';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Reads the score, your K/D/A, the map and your agent out of the text on a match screenshot. */
export function parseMatchText(raw: string): MatchFill {
  const text = raw.replace(/[|]/g, '/').replace(/[–—]/g, '-');
  const upper = text.toUpperCase();
  const out: MatchFill = {};

  const kda = text.match(/\b(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})\b/);
  if (kda) [out.kills, out.deaths, out.assists] = [kda[1]!, kda[2]!, kda[3]!];

  const outcome = /\bVICTORY\b/.test(upper) ? 'win' : /\bDEFEAT\b/.test(upper) ? 'loss' : /\bDRAW\b/.test(upper) ? 'draw' : null;
  const pairs = [...text.matchAll(/\b(\d{1,2})\s*(?:-|:|VICTORY|DEFEAT|DRAW|victory|defeat|draw)\s*(\d{1,2})\b/g)]
    .map((match) => [Number(match[1]), Number(match[2])] as const)
    .filter(([a, b]) => a <= 30 && b <= 30 && Math.max(a, b) >= 5 && !(kda && `${a}` === kda[1] && `${b}` === kda[2]));
  const pair = pairs.find(([a, b]) => Math.max(a, b) >= 13) ?? pairs[0];
  if (pair) {
    let [team, enemy] = pair;
    if (outcome === 'win' && team < enemy) [team, enemy] = [enemy, team];
    if (outcome === 'loss' && team > enemy) [team, enemy] = [enemy, team];
    out.teamScore = String(team);
    out.opponentScore = String(enemy);
  }

  const map = [...MAP_NAMES, ...EXTRA_MAPS].find((name) => new RegExp(`\\b${name.toUpperCase()}\\b`).test(upper));
  if (map) out.map = map;
  const agents = AGENT_NAMES.filter((name) => new RegExp(`\\b${name.toUpperCase().replace('/', '\\/')}\\b`).test(upper));
  if (agents.length === 1) out.agent = agents[0];
  return out;
}

export function ScreenshotFill({ onFill }: { onFill: (values: MatchFill) => void }) {
  const [state, setState] = useState<'idle' | 'loading' | 'reading'>('idle');
  const [message, setMessage] = useState('');

  async function read(file: File) {
    setMessage('');
    try {
      setState('loading');
      const ocr = await loadOcr();
      setState('reading');
      const result = await ocr.recognize(await prepare(file), 'eng');
      const values = parseMatchText(result.data.text);
      const found = Object.keys(values).length;
      onFill(values);
      setMessage(
        found
          ? `Filled ${found} of 7 fields from your screenshot. Check them, add anything missing, then save.`
          : "Couldn't read the numbers on that screenshot. Try the end-of-match summary screen, or type them in.",
      );
    } catch {
      setMessage("The screenshot reader couldn't load. Check your connection, or type the numbers in.");
    } finally {
      setState('idle');
    }
  }

  return (
    <div className="soft border border-dashed border-white/15 bg-white/[0.02] p-4">
      <label className="flex cursor-pointer flex-wrap items-center justify-between gap-3">
        <span>
          <span className="block font-semibold text-[#eef0f3]">Fill from a screenshot</span>
          <span className="block text-xs text-[#7c8592]">Upload your end-of-match screen and we&apos;ll read the score and your K/D/A.</span>
        </span>
        <span className="btn btn-ghost pointer-events-none">{state === 'loading' ? 'Loading reader…' : state === 'reading' ? 'Reading…' : 'Upload'}</span>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={state !== 'idle'}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void read(file);
          }}
        />
      </label>
      {message && <p role="status" className="mt-3 text-sm text-[#a3acb8]">{message}</p>}
      <p className="mt-2 text-[11px] text-[#8b94a1]">The screenshot is read on your device and isn&apos;t uploaded.</p>
    </div>
  );
}
