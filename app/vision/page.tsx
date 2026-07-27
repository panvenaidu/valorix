import Link from 'next/link';
import { ScrollScene } from '@/components/spline/ScrollScene';

export const metadata = {
  title: 'Vision - Valorix',
  description: 'The complete vision of Valorix.',
};

export default function VisionPage() {
  return (
    <main className="flex min-h-screen flex-col bg-background">
      {/* Intro section */}
      <div className="flex h-screen flex-col items-center justify-center p-6 text-center">
        <div className="max-w-2xl space-y-6">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl text-text-primary">
            What We&apos;re Building
          </h1>
          <p className="text-text-secondary text-lg leading-relaxed">
            Experience the future of Valorix interactions. Scroll down.
          </p>
          <div className="pt-8">
            <Link 
              href="/" 
              className="inline-flex items-center gap-2 text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              &larr; Back to home
            </Link>
          </div>
        </div>
      </div>

      {/* Reusable GSAP + Spline component */}
      <ScrollScene 
        sceneUrl="https://prod.spline.design/ZZOWNi4tS7p8xxOs/scene.splinecode" 
        targetObjectName="keyboard" 
      />
    </main>
  );
}
