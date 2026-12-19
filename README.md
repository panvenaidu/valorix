# Valorix

Valorix is a VALORANT companion for looking up game details between rounds and tracking your results after a match. You can use it without signing in or linking a Riot account.

[Open Valorix](https://playvalorix.vercel.app/) · [Browse the catalog](https://playvalorix.vercel.app/catalog) · [Log a match](https://playvalorix.vercel.app/performance)

## Features

- **Quick search** — Press `Ctrl+K` or `⌘K` to find an agent, map or weapon by name.
- **Game catalog** — Explore agent abilities, weapon skins, maps and competitive ranks.
- **Match log** — Enter your agent, map, final score, kills, deaths and assists. You can delete individual entries from your history.
- **Performance trends** — See your overall kill/death ratio, win rate excluding draws and a chart of kills across your last ten matches.

Match history stays in the current browser’s `localStorage`. Clearing site data erases it, and entries don’t sync between devices.

## Screenshots

| Dashboard | My performance |
| --- | --- |
| [![Jett in the agent spotlight above featured maps and player tools](docs/screenshots/dashboard.png)](docs/screenshots/dashboard.png) | [![Five example matches with win rate, K/D, a kills chart and match history](docs/screenshots/performance.png)](docs/screenshots/performance.png) |

The tracker shows five sample matches. Select either screenshot to view it at full size.

## Stack

Valorix uses Next.js 15 (App Router), React 19 and TypeScript, with Tailwind CSS 4 and CSS Modules for styling. The server fetches game data from [Valorant-API](https://valorant-api.com/).

## Run locally

Install Git and Node.js 22 or newer with npm. No API key, database or environment file is required. The catalog needs internet access, and Next.js downloads the Inter font during setup or build.

```sh
git clone https://github.com/panvenaidu/valorix.git
cd valorix
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To try the tracker, open **My performance**, enter a result and select **Save match**. Reload the page to see your saved entry.

To check the code and run a production build, stop the development server and run the following commands.

```sh
npm run lint
npm run build
npm start
```

---

Valorix is an independent fan project unaffiliated with Riot Games. VALORANT and its artwork belong to Riot Games.
