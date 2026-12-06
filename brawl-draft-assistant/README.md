# Brawl Draft Assistant (v0.4.12)

Private, chat-native Brawl Stars Ranked draft assistant. Blue is always the user; Red is the opponent. The entire workflow is designed to run in ChatGPT. No separate website, Render service, or external backend is part of this version.

## What changed in v0.4.12

Added a ChatGPT-native heuristic draft engine. It evaluates legal candidates and double-pick pairs using a consistent rubric for map fit, mode/objective fit, matchups against confirmed enemies, team synergy, role coverage, and pick safety. ChatGPT then explains the recommendation and its trade-offs.

The engine is an in-chat reasoning procedure, not an executable copy of ChesStars' TypeScript engine. Its scores are labelled `HEURISTIC SCORE`; they are not win rates, measured pick rates, or live statistics. No external server is required.

## Setup and LIVE flow

The setup form includes map, mode, first-pick side, three bans for each team, plus optional fields for picks that have already happened (Blue 1–3 and Red 1–3). The form does not show recommendations before Start.

After Start, the LIVE panel shows the observed board, next legal turn, update input, active recommendations, ChatGPT analysis, and teammate brief. Query-only requests never update observed slots. Unknown picks remain unknown.

## Draft order

| First-pick side | Global order | Blue turns |
|---|---|---|
| Blue | Blue 1 → Red 1 → Red 2 → Blue 2 → Blue 3 → Red 3 | 1, 4, 5 |
| Red | Red 1 → Blue 1 → Blue 2 → Red 2 → Red 3 → Blue 3 | 2, 3, 6 |

The assistant waits for both consecutive Red picks to be confirmed before advancing. It never invents opponent picks.

## Recommendations

- Single Blue pick: up to 10 legal candidates.
- Two consecutive Blue picks: up to 20 complete pairs, not 20 unrelated names.
- Pair rows are disjoint across the whole table; a brawler appears at most once.
- After the first Blue pick is confirmed, the pair table disappears and the second slot is recalculated.
- All bans and confirmed picks are excluded.
- If evidence is weak or data is missing, show fewer candidates and lower confidence rather than fabricate facts.

## Evidence boundary

The package does not execute the original ChesStars `draftEngine.ts` and does not include its live metadata/statistics feed. The in-chat engine uses an explicit heuristic rubric and must never present its estimates as measured game statistics. Current meta or roster claims that require fresh data should be verified separately.

Reference project: https://github.com/Dhik0/ChesStars-Web. Unofficial fan-made companion; not affiliated with Supercell or ChesStars maintainers.
