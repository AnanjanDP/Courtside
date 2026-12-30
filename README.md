# Courtside

Courtside is an NBA analytics workspace for scores, statistics, odds calculations, and AI application integrations through MCP.

## Phase 2 — NBA dashboard

The game center and scores page use a fixed, simulated December 2026 slate. Browse dates, filter the full scoreboard, and open individual game pages for period scores. All times are displayed in Eastern Time. No live data provider is connected.

Team logo assets are served locally from `public/teams` and originate from the NBA CDN. Team names and logos belong to their respective owners.

Phase 1 established the frontend shell and visual system. Statistics, odds calculations, and the MCP server remain planned.

## Getting started

Use Node.js 20.9 or newer and npm.

~~~bash
npm install
npm run dev
~~~

Open [http://localhost:3000](http://localhost:3000). The design system is available at [http://localhost:3000/design-system](http://localhost:3000/design-system).

## Project checks

~~~bash
npm run lint
npm run build
~~~

## Project structure

~~~text
src/
  app/                 Next.js routes, root layout, and global styles
    [section]/         Planned product area previews
    games/[id]/        Individual game details
    scores/            Filterable daily scoreboard
    design-system/     Visual tokens and component examples
  components/          Shared application components
    nba/               Scoreboard, game cards, and fixture components
    ui/                Customized shadcn/ui primitives
  lib/                 Shared configuration and utilities
    nba/               Typed mock games and score helpers
~~~

## Conventions

- Keep routes and layouts in `src/app`. Prefer Server Components for static content and introduce Client Components where interaction requires them.
- Put reusable application components in `src/components` and reusable UI primitives in `src/components/ui`.
- Use Lucide for interface icons and semantic CSS variables for colours. Global tokens live in `src/app/globals.css`.
- Use TypeScript, the `@/` import alias, and descriptive kebab-case filenames.
- Keep product area definitions in `src/lib/workspace.ts` until those areas need their own domain modules.

## Product sequence

1. **Foundation** — shared layouts, responsive navigation, design tokens, and UI primitives.
2. **Dashboard** — build the schedule and game views with mock data.
3. **Statistics** — add team and player metrics with comparable views.
4. **Odds** — add tested format conversions and probability calculations.
5. **MCP** — expose shared data capabilities to AI applications.

Each later phase should define its data contracts, acceptance criteria, and verification before implementation.
