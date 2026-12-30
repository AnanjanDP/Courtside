# NBA data providers

Research and live endpoint checks were performed on 30 December 2026.

| Provider | Cost and access | Coverage and limitations |
| --- | --- | --- |
| ESPN public site feeds | No key or payment required for the endpoints tested | Scores, schedules, standings, team statistics, rosters, and player overviews returned JSON. These are unofficial, undocumented site endpoints without an SLA or published quota. |
| [BALLDONTLIE](https://docs.balldontlie.io/) | Free account and key, 5 requests per minute | Free tier includes teams, players, and games. Player game statistics and standings require paid tiers. |
| NBA CDN | No key on the public URLs tested | The scoreboard and schedule URLs returned HTTP 403 in this environment. Availability is not guaranteed. |

Courtside uses the ESPN feeds for the zero-cost development integration. The service is isolated in `src/lib/nba/service.ts` and normalizes responses in `espn-adapter.ts`. No credentials were created or stored.

The public endpoints may change or stop working. Public access does not establish permission to redistribute data. Review the provider’s terms and obtain appropriate rights before a public or commercial deployment. [Unofficial endpoint notes](https://github.com/LeSingh1/espn-api) describe the same stability limitation.
