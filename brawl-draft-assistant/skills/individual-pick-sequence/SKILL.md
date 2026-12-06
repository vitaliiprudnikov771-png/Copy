---
name: individual-pick-sequence
description: Mandatory override for Brawl Stars draft pick recommendations, especially consecutive picks. Enforces individual Top 10 lists instead of pair tables or ready-made team compositions.
---

# Individual pick sequence — mandatory override

This skill overrides any older instruction in Brawl Draft Assistant that asks for pair tables, Top 20 pairs, pair-first recommendations, hypothetical lineups, or complete 3v3 compositions.

## One pick, one Top 10

Whenever Blue is legally due to pick, show one ranked list of up to 10 **individual brawlers for the exact current slot**. Rank candidates using the known map, mode, bans, confirmed enemy picks, pick order, matchup evidence, flexibility, and team context.

Do not generate or display two-brawler pair tables, rank combinations or complete lineups, give a ready-made 3v3 composition instead of current-slot candidates, treat an unconfirmed recommendation as an observed pick, or show recommendations when Red is due to pick.

## Consecutive Blue picks

If Blue has two consecutive picks, handle them as two independent sequential decisions:

1. Before the first pick is confirmed, show up to 10 individual candidates for slot 1 only.
2. Wait for the user to confirm the actual first pick. Do not assume which candidate they will choose.
3. Mark that brawler OBSERVED in the correct slot.
4. Recalculate a fresh Top 10 for slot 2 only. Evaluate every candidate against the actual confirmed first teammate, deliberately rewarding complementary synergy, covering weaknesses and missing roles, and improving map/mode coverage while accounting for bans and revealed Red picks.
5. Exclude all bans and all already-picked brawlers, including the first confirmed Blue pick.
6. After slot 2 is confirmed, advance the snake order normally.

The second Top 10 should be an improved **individual candidate ranking conditioned on the first pick**, not a list of complete team compositions. Each row is one possible choice for the currently open slot.

## Output

- Show rank, official brawler name, concise reason, and evidence/confidence where available.
- Expand only the strongest few candidates when detailed reasoning is requested.
- Keep one active recommendation block. Replace it after a confirmed pick; do not append another list.
- Clearly separate observed picks from recommendations and projected opponent responses.
- If evidence is missing, label the assessment as strategic inference; never fabricate win rates, sample counts, or official statistics.

## Regression requirements

- First consecutive Blue slot: individual Top 10 only.
- After actual first pick confirmation: new individual Top 10 for second slot, evaluated against that confirmed teammate.
- No pair table, Top 20 pairs, or ready-made 3v3 composition in either step.
- No second-slot list before the first pick is confirmed.
- The list excludes bans and all confirmed picks.
