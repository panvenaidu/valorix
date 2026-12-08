import type { Metadata } from 'next';
import { VisionPreview } from '@/components/preview/VisionPreview';
import { BackgroundGeometry } from '@/components/ui/BackgroundGeometry';
import { listValorantCatalog } from '@/services/valorant';
import { AGENT_POOL } from '@/lib/preview-data';

export const dynamic = 'force-dynamic';

interface ApiAgent {
  displayName?: string;
  displayIcon?: string | null;
  fullPortrait?: string | null;
  role?: { displayName?: string } | null;
}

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

export default async function VisionPage() {
  let agents: Record<string, { image: string; role: string }> = {};
  try {
    const response = await listValorantCatalog<ApiAgent>('agents', {
      filters: { isPlayableCharacter: true },
      language: 'en-US',
      timeoutMs: 2500,
    });
    const previewAgentNames = new Set(AGENT_POOL.map(({ name }) => name.toLowerCase()));
    agents = Object.fromEntries(
      response.data.flatMap((agent) => agent.displayName && previewAgentNames.has(agent.displayName.toLowerCase())
        ? [[agent.displayName.toLowerCase(), {
            image: agent.displayIcon || agent.fullPortrait || '',
            role: agent.role?.displayName || '',
          }]]
        : []),
    );
  } catch {
    // Preview artwork is optional; keep the local tile fallback available.
  }
  return (
    <>

      <BackgroundGeometry />

      <main className="relative z-10 flex flex-1 flex-col overflow-x-clip">
        <VisionPreview agentMetadata={agents} />
      </main>
    </>
  );
}
