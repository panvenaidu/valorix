import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Valorix',
    short_name: 'Valorix',
    description: 'Your VALORANT companion: agents, maps, weapons, lineups and your own match log.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0c1016',
    theme_color: '#0c1016',
    categories: ['games', 'entertainment', 'utilities'],
    icons: [
      { src: '/app-icon/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/app-icon/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/app-icon/maskable', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Lineups', url: '/lineups', icons: [{ src: '/app-icon/192', sizes: '192x192' }] },
      { name: 'Match log', url: '/performance', icons: [{ src: '/app-icon/192', sizes: '192x192' }] },
      { name: 'Team builder', url: '/tools/team-builder', icons: [{ src: '/app-icon/192', sizes: '192x192' }] },
    ],
  };
}
