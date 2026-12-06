# ChesStars architecture and scoring reference (inspected 2026-12-06)

Reference repository: [Dhik0/ChesStars-Web](https://github.com/Dhik0/ChesStars-Web)

## Verified architecture

- `package.json` identifies a React + Vite + TypeScript web application and uses Vitest.
- The README describes an offline-first Brawl Stars Ranked draft assistant using 3v3 regression and symmetric counter-matchup modelling. Its Overall Draft Score is a composite draft ranking, not a match win probability.
- `src/utils/draftEngine.ts` contains pure draft-state and recommendation functions. It defines six ban slots (three per side), three picks per team, the 1-2-2-1 snake sequence, candidate evaluation, bans, dynamic picks, matchup details, role coverage, and slot transitions.
- `src/data/metaIndex.ts` indexes map, mode, and global matchup tables. `lookupMatchup` resolves map → mode → global, and reverse pair queries negate the delta so A-vs-B and B-vs-A are symmetric.
- `src/components/DraftBar.tsx` displays draft slots, first-pick side, undo and reset controls.
- `src/components/BrawlerTile.tsx` shows candidate tiles and matchup indicators against revealed enemy picks; the tile passes the candidate's stable numeric ID and official name to the avatar component.
- `src/utils/pool.ts` builds a Top recommendation subset and rarity-grouped full pool as two separate views. Their IDs intentionally overlap between those views, but each view is internally unique. A chat answer must not concatenate both views into one recommendation list, or the same brawler will appear twice.
- `isTaken(state, id)` in `src/utils/draftEngine.ts` excludes a candidate if it is banned or already picked by either team. Candidate identity is the numeric brawler ID, not a display alias. The source tests assert that all six final picks are unique and none conflicts with a ban.
- `src/components/MapPicker.tsx` groups map choices by mode and shows map thumbnails.

## Pick-engine details verified in source

- `pickRecommendations(idx, state, limit)` evaluates every eligible brawler and returns the first `limit` after sorting; the default is 60. A Top 10 view therefore corresponds to requesting/displaying the first ten candidates for the current state, not selecting ten fixed favourites.
- Pick candidate score uses map strength (0.25), map win-rate evidence (nominal 0.25), counter-matchup evidence (nominal 0.40), and composition fit (0.10), with dynamic normalization and order adjustment.
- Counter weight scales with revealed enemy picks, is amplified for middle/late positions, and can receive a synergy multiplier for multiple supported positive matchups.
- Win-rate weight is confidence-adjusted: below 15 map games it is zero; it increases linearly toward full weight at 80 games.
- Counter scaling uses ±15 percentage points as the full 0–100 range. The lookup is symmetric and includes effective sample metadata.
- Team-composition scoring rewards filling an important gap (such as a tank for two ranged allies, or an assassin against enemy artillery when the team lacks one) and can penalize redundant roles.
- Candidates with real map data are sorted before candidates without a map sample; missing-sample candidates remain fallback options rather than being silently presented as measured leaders.
- Enemy candidate discovery uses map strength (0.70) and normalized map usage (0.30) to help identify plausible threats. This does not prove what the opponent will pick.
- Ban scoring is distinct from Pick scoring. The executable `banScoreOf` calculation uses normalized map use 0.50, map score 0.35, and first-pick priority 0.15. An inline comment elsewhere in the function says 60/25/15; that comment conflicts with the constants and actual calculation and should be treated as stale.

## Candidate identity and rendering invariants

The source uses stable brawler IDs for pick eligibility, de-duplication, metadata lookups, and avatar selection. Display names and aliases are labels, not separate identities. The same invariant should be followed here: normalise/resolve a name to one official brawler identity before updating a slot or building a recommendation. If a name is ambiguous or cannot be mapped confidently, keep that slot unknown and ask for clarification rather than treating an alias as another brawler.

For one active recommendation block, candidate IDs and their resolved official names must be unique. For a Blue double-pick table, each proposed pair must contain two different IDs, and rows must be disjoint so a brawler appears at most once in the whole table. A pair table is one view; do not append another overlapping Top list or full pool beneath it.

The web app's Top subset and rarity sections are intentionally separate UI surfaces and overlap by design. That is not permission to repeat the same fighter within one chat list. The original `BrawlerTile` uses source IDs to obtain the corresponding portrait; this plugin has no ID-matched portrait assets or image renderer. It must not guess image URLs or substitute unrelated images.

## Design lessons adopted in this plugin

1. Keep map/mode and team colours visible.
2. Show both teams, all bans, and exact global snake-pick numbers together.
3. Re-evaluate the Top 10 every time the live state changes.
4. Explain candidate fit against revealed picks and separately expose the opponent's likely counter-response.
5. Make the interface chat-first and usable at phone width.
6. Keep observed, recommended, and projected actions visibly separate.

## Not ported or connected

The plugin package does not contain `draftEngine.ts`, `metaIndex.ts`, `public/data/brawl_meta.json`, ChesStars tests, its PWA, or its React components. It does not execute the ChesStars engine, read a live account, call the public site, or fetch a hosted API during ranking. The scoring summary here is a reference contract, not executable code. Until a verified engine and matching dataset are integrated and tested, the plugin must label ranking as `STRATEGIC INFERENCE` and must not emit ChesStars scores or measured statistics.

The inspected web repository's current engine and tests are the architecture reference; this plugin has not imported its engine or test suite. Its pair-ranking overlay is qualitative and does not exist as an executable pair optimizer in the source draft engine. The reference repository is GPL-3.0. This plugin uses it as an architectural and behavioural reference; it does not redistribute the inspected source code or dataset. This plugin is unofficial and is not affiliated with Supercell or the ChesStars maintainers.
