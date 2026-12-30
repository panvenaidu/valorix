/* The moving half of liquid glass: light that follows the pointer, presses that give like gel, a drop
   that slides between choices, and edges that bend what is behind them. Loaded once a page is ready.
   Everything here is our own code. Styles are in app/glass.css. */

const SVG = 'http://www.w3.org/2000/svg';
const LIT = '.glass, .btn, .chip';
const GEL = '.btn, .chip, .gel';
const PICKED = '[aria-current="page"], [aria-pressed="true"]';

type Filter = { node: SVGFilterElement; users: number };
type Box = { l: number; r: number; t: number; h: number };

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** Draws how each point near the edge of a rounded shape bends: red and green say which way and how far,
    blue says how much of the clear rim shows over the frosted middle. */
function bendMap(w: number, h: number, radius: number, bezel: number) {
  const zoom = w * h > 50_000 ? 0.5 : 1;
  const cw = Math.max(2, Math.round(w * zoom));
  const ch = Math.max(2, Math.round(h * zoom));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const c = canvas.getContext('2d');
  if (!c) return null;
  const image = c.createImageData(cw, ch);
  const d = image.data;
  const hw = w / 2 - radius;
  const hh = h / 2 - radius;
  for (let j = 0; j < ch; j++) {
    const y = (j + 0.5) / zoom - h / 2;
    for (let i = 0; i < cw; i++) {
      const x = (i + 0.5) / zoom - w / 2;
      const qx = Math.abs(x) - hw;
      const qy = Math.abs(y) - hh;
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const out = Math.hypot(ox, oy);
      const depth = radius - out - Math.min(Math.max(qx, qy), 0);
      let r = 128;
      let g = 128;
      let rim = 0;
      if (depth < bezel) {
        const k = clamp(1 - depth / bezel, 0, 1);
        // How steep a round bevel is at this point.
        const push = 1 - Math.sqrt(1 - k * k);
        const nx = out > 0 ? ox / out : qx > qy ? 1 : 0;
        const ny = out > 0 ? oy / out : qx > qy ? 0 : 1;
        r = 128 - Math.sign(x) * nx * push * 127;
        g = 128 - Math.sign(y) * ny * push * 127;
        rim = Math.min(1, k * 1.7) * 255;
      }
      const at = (j * cw + i) * 4;
      d[at] = r;
      d[at + 1] = g;
      d[at + 2] = rim;
      d[at + 3] = 255;
    }
  }
  c.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

function make(name: string, attributes: Record<string, string | number>) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

/** Bends the page behind glass. Only Chrome-family browsers can do this behind a live element. */
function refraction(fine: boolean) {
  const svg = make('svg', { width: 0, height: 0, 'aria-hidden': 'true' }) as SVGSVGElement;
  svg.style.cssText = 'position:absolute;pointer-events:none';
  document.body.append(svg);
  const filters = new Map<string, Filter>();
  const using = new Map<HTMLElement, string>();

  const release = (element: HTMLElement) => {
    const key = using.get(element);
    using.delete(element);
    const filter = key && filters.get(key);
    if (!filter || --filter.users > 0) return;
    filter.node.remove();
    filters.delete(key);
  };
  const build = (key: string, w: number, h: number, radius: number, blur: number) => {
    const small = Math.min(w, h);
    const bezel = clamp(small * 0.36, 10, 30);
    const map = bendMap(w, h, radius, bezel);
    if (!map) return null;
    const scale = bezel * 3.4;
    const node = make('filter', { id: key, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }) as SVGFilterElement;
    node.append(make('feImage', { href: map, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' }));
    node.append(make('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: blur, result: 'frost' }));
    const bend = (amount: number, result: string) => make('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: amount, xChannelSelector: 'R', yChannelSelector: 'G', result });
    if (fine) {
      // Red, green and blue bend by slightly different amounts, which leaves a faint rainbow on the edge.
      const only = (channel: number, from: string, result: string) =>
        make('feColorMatrix', { in: from, values: [0, 1, 2].map((row) => [0, 1, 2].map((col) => (row === channel && col === channel ? 1 : 0)).join(' ') + ' 0 0').join(' ') + ' 0 0 0 1 0', result });
      node.append(bend(scale * 1.12, 'r0'), only(0, 'r0', 'r1'), bend(scale, 'g0'), only(1, 'g0', 'g1'), bend(scale * 0.88, 'b0'), only(2, 'b0', 'b1'));
      node.append(make('feBlend', { in: 'r1', in2: 'g1', mode: 'screen', result: 'rg' }), make('feBlend', { in: 'rg', in2: 'b1', mode: 'screen', result: 'bent' }));
    } else node.append(bend(scale, 'bent'));
    node.append(make('feColorMatrix', { in: 'map', values: '0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0', result: 'rim' }));
    node.append(make('feGaussianBlur', { in: 'bent', stdDeviation: 0.4, result: 'clear' }), make('feComposite', { in: 'clear', in2: 'rim', operator: 'in', result: 'edge' }));
    node.append(make('feComposite', { in: 'edge', in2: 'frost', operator: 'over' }));
    svg.append(node);
    return node;
  };
  const apply = (element: HTMLElement) => {
    const w = element.offsetWidth;
    const h = element.offsetHeight;
    if (w < 24 || h < 24 || !element.isConnected) return release(element);
    const style = getComputedStyle(element);
    const radius = Math.min(parseFloat(style.borderTopLeftRadius) || 0, w / 2, h / 2);
    const blur = parseFloat(style.getPropertyValue('--g-blur')) || (element.classList.contains('btn') ? 5 : 7);
    const key = `glass-${w}-${h}-${Math.round(radius)}-${blur}`;
    if (using.get(element) === key) return;
    release(element);
    let filter = filters.get(key);
    if (!filter) {
      const node = build(key, w, h, radius, blur);
      if (!node) return;
      filter = { node, users: 0 };
      filters.set(key, filter);
    }
    filter.users += 1;
    using.set(element, key);
    element.style.setProperty('--g-bend', `url(#${key})`);
  };

  let queue = new Set<HTMLElement>();
  let timer = 0;
  const sizes = new ResizeObserver((entries) => {
    entries.forEach((entry) => queue.add(entry.target as HTMLElement));
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const ready = queue;
      queue = new Set();
      ready.forEach(apply);
    }, 60);
  });
  const known = new WeakSet<HTMLElement>();
  return {
    add(element: HTMLElement) {
      if (known.has(element)) return;
      known.add(element);
      sizes.observe(element);
    },
    tidy() {
      using.forEach((_, element) => {
        if (element.isConnected) return;
        sizes.unobserve(element);
        known.delete(element);
        release(element);
      });
    },
    stop() {
      window.clearTimeout(timer);
      sizes.disconnect();
      using.forEach((_, element) => element.style.removeProperty('--g-bend'));
      svg.remove();
    },
  };
}

/** Where each group's drop last sat, so the menu's one glides on from the page you came from. */
const rested = new Map<string, Box>();

/** The drop behind the chosen item of a group. Its ends move on separate springs, so it stretches. */
function lens(group: HTMLElement, still: boolean, hovers: boolean) {
  const name = group.dataset.lens || '';
  const drop = document.createElement('span');
  drop.className = 'lens';
  drop.setAttribute('aria-hidden', 'true');
  drop.style.opacity = '0';
  group.append(drop);
  group.dataset.lensed = '';
  let now: Box | null = (name && rested.get(name)) || null;
  let goal: Box | null = null;
  let vl = 0;
  let vr = 0;
  let raf = 0;
  let last = 0;

  const paint = () => {
    if (!now) return;
    const squash = clamp(Math.abs(vl + vr) / 9000, 0, 0.16);
    drop.style.width = `${Math.max(8, now.r - now.l)}px`;
    drop.style.height = `${now.h}px`;
    drop.style.transform = `translate3d(${now.l}px, ${now.t}px, 0) scaleY(${1 - squash})`;
  };
  const step = (time: number) => {
    raf = 0;
    if (!now || !goal) return;
    const dt = Math.min(0.032, last ? (time - last) / 1000 : 0.016);
    last = time;
    const right = goal.l + goal.r > now.l + now.r;
    // Two half steps keep the spring steady on slow frames.
    for (let i = 0; i < 2; i++) {
      vl += ((goal.l - now.l) * (right ? 190 : 430) - vl * (right ? 21 : 27)) * (dt / 2);
      vr += ((goal.r - now.r) * (right ? 430 : 190) - vr * (right ? 27 : 21)) * (dt / 2);
      now.l += vl * (dt / 2);
      now.r += vr * (dt / 2);
    }
    now.t += (goal.t - now.t) * Math.min(1, dt * 16);
    now.h += (goal.h - now.h) * Math.min(1, dt * 16);
    if (Math.abs(goal.l - now.l) + Math.abs(goal.r - now.r) + Math.abs(goal.t - now.t) < 0.4 && Math.abs(vl) + Math.abs(vr) < 6) {
      now = { ...goal };
      vl = vr = last = 0;
      return paint();
    }
    paint();
    raf = requestAnimationFrame(step);
  };
  const go = (item: HTMLElement | null) => {
    if (!item || !item.offsetWidth) {
      drop.style.opacity = '0';
      goal = null;
      return;
    }
    goal = { l: item.offsetLeft, r: item.offsetLeft + item.offsetWidth, t: item.offsetTop, h: item.offsetHeight };
    const picked = item.matches(PICKED);
    drop.style.setProperty('--lens', picked ? getComputedStyle(item).getPropertyValue('--chip') || '#ff4655' : '#fff');
    drop.style.setProperty('--lens-mix', picked ? '' : '12%');
    drop.style.opacity = '1';
    if (picked && name) rested.set(name, { ...goal });
    if (!now || still) {
      now = { ...goal };
      paint();
    } else if (!raf) raf = requestAnimationFrame(step);
  };
  const home = () => go(group.querySelector<HTMLElement>(`:scope > :is(${PICKED})`));
  const over = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const item = (event.target as Element).closest<HTMLElement>('a, button');
    if (item?.parentElement === group) go(item);
  };
  if (hovers) {
    group.addEventListener('pointerover', over);
    group.addEventListener('pointerleave', home);
  }
  const sizes = new ResizeObserver(home);
  sizes.observe(group);
  if (now) paint();
  home();
  return {
    home,
    stop() {
      cancelAnimationFrame(raf);
      sizes.disconnect();
      group.removeEventListener('pointerover', over);
      group.removeEventListener('pointerleave', home);
      delete group.dataset.lensed;
      drop.remove();
    },
  };
}

/** Adding anything to a part of the page React hasn't taken over yet makes it throw that part away and redraw. */
const awake = (element: Element) => Object.keys(element).some((key) => key.startsWith('__reactFiber$'));

export function startGlass(still: boolean) {
  const root = document.documentElement;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clear = !window.matchMedia('(prefers-reduced-transparency: reduce)').matches;
  // Only Chrome-family browsers have this, and only they can run a filter on what is behind an element.
  const bends = 'userAgentData' in navigator;
  const bend = clear && bends ? refraction(fine) : null;
  const drops = new Map<HTMLElement, ReturnType<typeof lens>>();
  if (!still) root.dataset.gel = '';

  /* New pages and menus bring new glass. */
  let scanning = 0;
  let again = 0;
  const scan = () => {
    scanning = 0;
    let early = false;
    document.querySelectorAll<HTMLElement>('[data-lens]').forEach((group) => {
      if (drops.has(group)) return;
      if (awake(group)) drops.set(group, lens(group, still, fine));
      else early = true;
    });
    drops.forEach((drop, group) => {
      if (group.isConnected) return;
      drop.stop();
      drops.delete(group);
    });
    if (bend) {
      bend.tidy();
      document.querySelectorAll<HTMLElement>(fine ? '.glass, .btn-ghost' : '.glass').forEach((element) => bend.add(element));
    } else if (clear && !bends) {
      document.querySelectorAll<HTMLElement>('.glass:not(:has(> .glass-edge))').forEach((element) => {
        if (!awake(element)) return void (early = true);
        const edge = document.createElement('i');
        edge.className = 'glass-edge';
        edge.setAttribute('aria-hidden', 'true');
        element.append(edge);
      });
    }
    window.clearTimeout(again);
    if (early) again = window.setTimeout(scan, 250);
  };
  const changes = new MutationObserver((list) => {
    for (const change of list) {
      if (change.type !== 'attributes') continue;
      const group = (change.target as HTMLElement).parentElement;
      if (group) drops.get(group)?.home();
    }
    if (!scanning && list.some((change) => change.type === 'childList' && change.addedNodes.length + change.removedNodes.length)) scanning = requestAnimationFrame(scan);
  });
  scan();
  changes.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-current', 'aria-pressed'] });

  /* Light. */
  const shine = (element: HTMLElement, x: number, y: number) => {
    const box = element.getBoundingClientRect();
    element.style.setProperty('--mx', `${Math.round(x - box.left)}px`);
    element.style.setProperty('--my', `${Math.round(y - box.top)}px`);
    if (element.classList.contains('glass')) {
      element.style.setProperty('--la', `${Math.round((Math.atan2(y - box.top - box.height / 2, x - box.left - box.width / 2) * 180) / Math.PI + 90)}deg`);
    }
  };
  let moving = 0;
  let turning = 0;
  const onScroll = () => {
    if (turning) return;
    turning = requestAnimationFrame(() => {
      turning = 0;
      document.querySelectorAll<HTMLElement>('.glass-bar').forEach((bar) => bar.style.setProperty('--la', `${Math.round(-50 + window.scrollY * 0.14)}deg`));
    });
  };

  /* Touch. */
  let held: { element: HTMLElement; x: number; y: number; id: number; pose: string[]; run?: Animation } | null = null;
  const pose = (element: HTMLElement, dx: number, dy: number) => {
    const w = element.offsetWidth;
    const h = element.offsetHeight;
    const pullX = 9 * Math.tanh(dx / 90);
    const pullY = 7 * Math.tanh(dy / 70);
    const growX = clamp(1 + 7 / w, 1, 1.07) + (Math.abs(pullX) * 0.9 - Math.abs(pullY) * 0.4) / w;
    const growY = clamp(1 + 4 / h, 1, 1.09) + (Math.abs(pullY) * 0.9 - Math.abs(pullX) * 0.25) / h;
    return [`${pullX.toFixed(1)}px ${pullY.toFixed(1)}px`, `${growX.toFixed(3)} ${growY.toFixed(3)}`];
  };
  const letGo = () => {
    if (!held) return;
    const { element, pose: from, run } = held;
    held = null;
    delete element.dataset.press;
    run?.cancel();
    const [x, y] = from[0]!.split(' ').map(parseFloat) as [number, number];
    const [sx, sy] = from[1]!.split(' ').map(Number) as [number, number];
    const frames = Array.from({ length: 25 }, (_, i) => {
      const t = i / 24;
      // Width and height wobble against each other, like something soft.
      const a = i === 24 ? 0 : Math.exp(-5.2 * t) * Math.cos(t * 17);
      const b = i === 24 ? 0 : Math.exp(-5.2 * t) * Math.cos(t * 17 + 0.9);
      return { translate: `${(x * a).toFixed(2)}px ${(y * a).toFixed(2)}px`, scale: `${(1 + (sx - 1) * a).toFixed(4)} ${(1 + (sy - 1) * b).toFixed(4)}` };
    });
    element.animate(frames, { duration: 620, easing: 'linear' });
  };
  const hold = (dx: number, dy: number) => {
    if (!held) return;
    const next = pose(held.element, dx, dy);
    const run = held.element.animate({ translate: [held.pose[0]!, next[0]!], scale: [held.pose[1]!, next[1]!] }, { duration: 110, easing: 'ease-out', fill: 'forwards' });
    held.run?.cancel();
    held.run = run;
    held.pose = next;
  };
  const onDown = (event: PointerEvent) => {
    if (event.button) return;
    const target = event.target as Element;
    const lit = target.closest<HTMLElement>(LIT);
    if (lit) shine(lit, event.clientX, event.clientY);
    const element = target.closest<HTMLElement>(GEL);
    if (!element || (element as HTMLButtonElement).disabled) return;
    letGo();
    held = { element, x: event.clientX, y: event.clientY, id: event.pointerId, pose: ['0px 0px', '1 1'] };
    element.dataset.press = '';
    hold(0, 0);
  };
  const onMove = (event: PointerEvent) => {
    if (moving) return;
    moving = requestAnimationFrame(() => {
      moving = 0;
      if (held && held.id === event.pointerId) {
        shine(held.element, event.clientX, event.clientY);
        return hold(event.clientX - held.x, event.clientY - held.y);
      }
      if (event.pointerType !== 'mouse') return;
      let lit = (event.target as Element | null)?.closest?.<HTMLElement>(LIT);
      while (lit) {
        shine(lit, event.clientX, event.clientY);
        lit = lit.parentElement?.closest<HTMLElement>(LIT);
      }
    });
  };
  if (!still) {
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerup', letGo, { passive: true });
    document.addEventListener('pointercancel', letGo, { passive: true });
  }

  return () => {
    changes.disconnect();
    cancelAnimationFrame(scanning);
    window.clearTimeout(again);
    cancelAnimationFrame(moving);
    cancelAnimationFrame(turning);
    letGo();
    drops.forEach((drop) => drop.stop());
    bend?.stop();
    delete root.dataset.gel;
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('pointerdown', onDown);
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerup', letGo);
    document.removeEventListener('pointercancel', letGo);
  };
}
