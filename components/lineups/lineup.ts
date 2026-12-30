import type { AgentLook } from '@/lib/game';

export type LineupAgent = { uuid: string; name: string; color: string; look?: AgentLook };

export type Lineup = {
  id: string;
  agent: string;
  map: string;
  title: string;
  folder: string | null;
  note: string | null;
  kind: 'video' | 'photos';
  media: string[];
  poster: string | null;
  is_public: boolean;
  author: string | null;
  starred: boolean;
  position: number;
  created_at: string;
};

export type LineupPicture = Pick<Lineup, 'kind' | 'media' | 'poster'>;

export const mediaLabel = ({ kind, media }: LineupPicture) => (kind === 'video' ? 'Clip' : media.length === 1 ? '1 photo' : `${media.length} steps`);

/** Every file a lineup needs a link for. */
export const filesOf = ({ media, poster }: LineupPicture) => [...media, ...(poster ? [poster] : [])];

export function uid() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
