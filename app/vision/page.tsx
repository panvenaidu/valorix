import type { Metadata } from 'next';
import { VisionPreview } from '@/components/preview/VisionPreview';
import { BackgroundGeometry } from '@/components/ui/BackgroundGeometry';

export const metadata: Metadata = {
  title: 'Product Preview',
  description:
    'A preview of the Valorix interface — player profile, match history, performance analytics, insights and progress tracking. Riot API production access is pending, so the data shown is placeholder.',
  openGraph: {
    title: 'Product Preview | Valorix',
    description:
      'A preview of the Valorix interface, ahead of Riot API production approval. The screens are real; the data is placeholder.',
  },
};

export default function VisionPage() {
  return (
    <>
      {/*
       * Sits outside <main> on purpose: `overflow-x-clip` there would clip a
       * fixed-position child. Out of flow, so it costs the layout nothing.
       */}
      <BackgroundGeometry />

      <main className="relative z-10 flex flex-1 flex-col overflow-x-clip">
        <VisionPreview />
      </main>
    </>
  );
}
