# Brawl Draft Engine MCP service

A stateless MCP service for the Brawl Draft Assistant. The existing ChatGPT
plugin remains the conversation and presentation layer; this service supplies
validated, data-backed draft calculations.

## Responsibilities

- Validate map, mode, bans, picks and the 1-2-2-1 snake-pick prefix.
- Return the next Blue-pick Top 10 using the original ChesStars scoring engine.
- When Red must pick before Blue's turn, evaluate up to three leading Red meta
  threats per Red slot and recalculate Blue options across those response lines.
  Those entries are projections, never observed enemy picks.
- For a Blue double-pick turn, score the first and second slot with the source
  engine, then select globally disjoint two-brawler pairs.
- Expose Blue ban recommendations while Blue still has ban slots to fill.

## Data

Default source:
`https://raw.githubusercontent.com/Dhik0/ChesStars-Web/main/public/data/brawl_meta.json`

The service validates schema v5 and refreshes the in-memory snapshot every
15 minutes. A last-known-good snapshot is used if a later refresh fails.
No fabricated fallback ranking is returned if initial data loading fails.

## Run

Node.js 20+.

```bash
npm install
npm run typecheck
npm test
npm start
```

MCP endpoint: `POST /mcp`; health endpoint: `GET /health`.

## Render deployment

Build command:
`cd services/draft-engine && npm install && npm run build`

Start command:
`cd services/draft-engine && npm start`

The service allows Render's `*.onrender.com` host or an explicit comma-separated
`ALLOWED_HOSTS` list. MCP requests are accepted only at `/mcp`. The service
rejects oversized declared request bodies and applies a coarse per-instance
request limit.

## Tool contract

`get_draft_recommendations` accepts a map, mode, first-pick side, and current
Blue/Red bans and picks. Send only observed bans and picks. The model should
convert visible names to canonical English names or numeric IDs before calling.

The `score` and component breakdown come from the upstream engine.
`availabilityAcrossProjectedLines` means the brawler remained available in
that share of the simulated Red response lines; it is not a win probability.
Pair scores are a derived two-slot summary of two sequential source-engine
scores, not a metric exported by ChesStars.
