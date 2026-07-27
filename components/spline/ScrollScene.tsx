'use client';

import { useEffect, useRef, useState } from 'react';
import Spline from '@splinetool/react-spline';
import type { Application } from '@splinetool/runtime';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface ScrollSceneProps {
  sceneUrl: string;
  targetObjectName: string;
}

export function ScrollScene({ sceneUrl, targetObjectName }: ScrollSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [splineApp, setSplineApp] = useState<Application | null>(null);

  function onLoad(app: Application) {
    setSplineApp(app);
  }

  useEffect(() => {
    if (!splineApp || !containerRef.current) return;

    const targetObject = splineApp.findObjectByName(targetObjectName);
    if (!targetObject) {
      console.warn(`Object ${targetObjectName} not found in Spline scene.`);
      return;
    }

    // Initial State
    gsap.set(targetObject.scale, { x: 1, y: 1, z: 1 });
    gsap.set(targetObject.position, { x: 110, y: 50 });

    // Idle Rotation
    const idleRotation = gsap.to(targetObject.rotation, {
      y: Math.PI * 2 + targetObject.rotation.y,
      x: 0,
      z: 0,
      duration: 10,
      repeat: -1,
      ease: 'none',
    });

    let interval: NodeJS.Timeout;

    // Timeline 1: Section 1
    gsap
      .timeline({
        scrollTrigger: {
          trigger: '#scroll-section-1',
          start: 'top 60%',
          end: 'bottom bottom',
          scrub: true,
          onEnter: () => {
            interval = setInterval(() => {
              splineApp.emitEvent('keyDown', targetObjectName);
            }, 1500);

            idleRotation.pause();
            gsap.to(targetObject.rotation, {
              y: Math.PI / 12,
              duration: 1,
            });
          },
          onLeaveBack: () => {
            const newProgress = targetObject.rotation.y / (Math.PI * 2);
            idleRotation.progress(newProgress).resume();
            clearInterval(interval);
          },
        },
      })
      .to(targetObject.rotation, { x: -Math.PI / 14, z: Math.PI / 36 }, 0)
      .to(targetObject.position, { x: -500, y: -200 }, 0)
      .to(targetObject.scale, { x: 3, y: 3, z: 3 }, 0);

    // Timeline 2: Section 2
    gsap
      .timeline({
        onComplete: () => {
          clearInterval(interval);
          splineApp.emitEvent('mouseDown', targetObjectName);
        },
        scrollTrigger: {
          trigger: '#scroll-section-2',
          start: 'top bottom',
          end: 'center bottom',
          scrub: true,
        },
      })
      .to(targetObject.rotation, { x: Math.PI / 36, y: -Math.PI / 10 }, 0)
      .to(targetObject.position, { x: 150, y: 50 }, 0)
      .to(targetObject.scale, { x: 0.8, y: 0.8, z: 0.8 }, 0);

    // Timeline 3: Section 3
    gsap
      .timeline({
        scrollTrigger: {
          trigger: '#scroll-section-3',
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: true,
        },
      })
      .to(targetObject.position, { x: 0, y: 0 }, 0);

    return () => {
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      if (interval) clearInterval(interval);
      idleRotation.kill();
    };
  }, [splineApp, targetObjectName]);

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Fixed Spline Canvas & WASD Overlay */}
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        
        {/* The 3D Scene */}
        <Spline scene={sceneUrl} onLoad={onLoad} />

        {/* Floating W A S D Keys UI Overlay */}
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          {/* We position this slightly offset to look like it's floating near the 3D keyboard */}
          <div className="flex translate-x-12 translate-y-32 flex-col items-center gap-2 opacity-80 mix-blend-screen">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand/30 bg-brand/10 text-lg font-bold text-brand shadow-[0_0_15px_rgba(220,20,60,0.2)] backdrop-blur-md transition-all">
              W
            </div>
            <div className="flex gap-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand/30 bg-brand/10 text-lg font-bold text-brand shadow-[0_0_15px_rgba(220,20,60,0.2)] backdrop-blur-md transition-all">
                A
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand/30 bg-brand/10 text-lg font-bold text-brand shadow-[0_0_15px_rgba(220,20,60,0.2)] backdrop-blur-md transition-all">
                S
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand/30 bg-brand/10 text-lg font-bold text-brand shadow-[0_0_15px_rgba(220,20,60,0.2)] backdrop-blur-md transition-all">
                D
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Invisible GSAP Scroll Triggers */}
      <div className="relative z-10">
        <section id="scroll-section-1" className="h-screen w-full" />
        <section id="scroll-section-2" className="h-screen w-full" />
        <section id="scroll-section-3" className="h-[50vh] w-full" />
      </div>
    </div>
  );
}
