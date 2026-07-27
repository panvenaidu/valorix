import { ScrollScene } from '@/components/spline/ScrollScene';

export const metadata = {
  title: 'Vision - Valorix',
  description: 'The complete vision of Valorix.',
};

export default function VisionPage() {
  return (
    <main className="relative flex min-h-[300vh] flex-col bg-[#08080A] selection:bg-brand/30">
      {/* Subtle Crimson Ambient Lighting */}
      <div 
        className="pointer-events-none fixed left-1/2 top-1/2 z-0 h-[800px] w-[800px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgba(220,20,60,0.08)] blur-[150px]" 
        aria-hidden="true" 
      />

      {/* Massive Background Typography */}
      <div className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center opacity-5">
        <h1 className="text-[18vw] font-black tracking-tighter text-white">
          VALORIX
        </h1>
      </div>

      {/* Reusable GSAP + Spline component */}
      <ScrollScene 
        sceneUrl="https://prod.spline.design/ZZOWNi4tS7p8xxOs/scene.splinecode" 
        targetObjectName="keyboard" 
      />
    </main>
  );
}
