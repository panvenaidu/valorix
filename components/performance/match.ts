export interface PersonalMatch {
  id: string;
  map: string;
  agent: string;
  teamScore: number;
  opponentScore: number;
  kills: number;
  deaths: number;
  assists: number;
  playedAt: string;
}

export type Outcome = 'Win' | 'Loss' | 'Draw';

export function outcomeOf(match: Pick<PersonalMatch, 'teamScore' | 'opponentScore'>): Outcome {
  return match.teamScore > match.opponentScore ? 'Win' : match.teamScore < match.opponentScore ? 'Loss' : 'Draw';
}

export function summarize(matches: PersonalMatch[]) {
  const wins = matches.filter((match) => match.teamScore > match.opponentScore).length;
  const losses = matches.filter((match) => match.teamScore < match.opponentScore).length;
  const kills = matches.reduce((total, match) => total + match.kills, 0);
  const deaths = matches.reduce((total, match) => total + match.deaths, 0);
  const tally = (key: 'map' | 'agent') => {
    const counts = new Map<string, { games: number; wins: number }>();
    for (const match of matches) {
      const entry = counts.get(match[key]) ?? { games: 0, wins: 0 };
      entry.games += 1;
      if (match.teamScore > match.opponentScore) entry.wins += 1;
      counts.set(match[key], entry);
    }
    return [...counts.entries()].sort((a, b) => b[1].games - a[1].games || b[1].wins - a[1].wins)[0]?.[0];
  };
  return {
    wins,
    losses,
    draws: matches.length - wins - losses,
    topMap: tally('map'),
    topAgent: tally('agent'),
    avgKills: matches.length ? (kills / matches.length).toFixed(1) : null,
    form: matches.slice(0, 10).map(outcomeOf),
    played: matches.length,
    winRate: wins + losses === 0 ? null : Math.round((wins / (wins + losses)) * 100),
    kd: deaths === 0 ? (kills > 0 ? '∞' : '0.00') : (kills / deaths).toFixed(2),
  };
}

export type Summary = ReturnType<typeof summarize>;
