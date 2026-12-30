'use client';

import Link from 'next/link';
import { useState, type ComponentProps } from 'react';

/** A link for long grids: it gets the next page ready when a finger or pointer lands on it, not for every card on screen. */
export function QuickLink(props: Omit<ComponentProps<typeof Link>, 'prefetch' | 'onPointerEnter' | 'onFocus'>) {
  const [near, setNear] = useState(false);
  return <Link {...props} prefetch={near ? null : false} onPointerEnter={() => setNear(true)} onFocus={() => setNear(true)} />;
}
