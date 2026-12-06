# ChesStars architecture and scoring reference (inspected 2026-12-06)

Reference repository: [Dhik0/ChesStars-Web](https://github.com/Dhik0/ChesStars-Web)

## Verified architecture

- `package.json` identifies a React + Vite + TypeScript web application and uses Vitest.
- The README describes an offline-first Brawl Stars Ranked draft assistant using 3v3 regression and symmetric counter-matchup modelling. Its Overall Draft Score is a composite draft ranking, not a match win probability.
- `src/utils/draftEngine.ts` contains pure draft-state and recommendation functions. It defines six ban slots (three per side), three picks per team, the 1-2-2-1 snake sequence, candidate evaluation, bans, dynamic picks, matchup details, role coverage, and slot transitions.
- `src/data/metaIndex.ts` indexes map, mode, and global matchup tables. `lookupMatchup` resolves map → mode → global, and reverse pair queries negate the delta so A-vs-B and B-vs-A are symmetric.
- `src/components/DraftBar.tsx` displays draft slots, first-pick side, undo and reset controls.
- `src/components/BrawlerTile.tsx` shows candidate tiles and matchup indicators against revealed enemy picks.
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

## Design lessons adopted in this plugin

1. Keep map/mode and team colours visible.
2. Show both teams, all bans, and exact global snake-pick numbers together.
3. Re-evaluate the Top 10 every time the live state changes.
4. Explain candidate fit against revealed picks and separately expose the opponent's likely counter-response.
5. Make the interface chat-first and usable at phone width.
6. Keep observed, recommended, and projected actions visibly separate.

## Not ported or connected

The plugin package does not contain `draftEngine.ts`, `metaIndex.ts`, `public/data/brawl_meta.json`, ChesStars tests, its PWA, or its React components. It does not execute the ChesStars engine, read a live account, call the public site, or fetch a hosted API during ranking. The scoring summary here is a reference contract, not executable code. Until a verified engine and matching dataset are integrated and tested, the plugin must label ranking as `STRATEGIC INFERENCE` and must not emit ChesStars scores or measured statistics.

The reference repository is GPL-3.0. This plugin uses it as an architectural and behavioural reference; it does not redistribute the inspected source code or dataset. This plugin is unofficial and is not affiliated with Supercell or the ChesStars maintainers.


# Dynamic Top-10 ranking and chat-interface contract (v0.4.0)

## Purpose

Replace static tier-list answers with a turn-aware shortlist of ten currently eligible picks. The shortlist must answer two questions at once: which brawler best answers the enemy board we can see, and which pick is least likely to be punished by the enemy's next response?

## State required for each ranking

- Map and mode.
- Our colour (Blue/Red) and first-pick colour.
- Six ban slots, with unknown distinct from explicitly empty.
- Both teams' confirmed picks.
- Current global pick number and whose turn it is.
- Optional player roster and power restrictions.
- Dataset/engine provenance and map/patch freshness, when a real data source exists.

## Turn flow

Snake order is 1-2-2-1:

| First-pick team | Global sequence |
|---|---|
| Our team | Our 1 → Enemy 1 → Enemy 2 → Our 2 → Our 3 → Enemy 3 |
| Enemy team | Enemy 1 → Our 1 → Our 2 → Enemy 2 → Enemy 3 → Our 3 |

If Red is the opponent and Red picks first, our picks occur at global turns 2, 3, and 6. The Top 10 is generated after Red's opening pick, recalculated after our turn-2 pick for our immediate turn-3 pick, and recalculated after Red's turns 4 and 5 for our turn-6 pick. The list must not be frozen between our consecutive turns.

## Candidate eligibility and ordering

1. Remove brawlers picked by either team and banned by either team.
2. Apply only explicit roster/power constraints. Do not infer account ownership.
3. Evaluate the remaining candidates for the current turn, not the original draft start.
4. When verified engine results exist, rank by its dynamic score and place candidates with real map data ahead of no-map-sample fallbacks, matching the reference engine's behaviour.
5. Return the first 10 eligible candidates. Return fewer only when fewer than 10 candidates remain.
6. When no engine/data is connected, construct a qualitative rank list from the same factors; do not invent a numeric score or imply that the exact engine formula was executed.

## Evaluation rubric

### Current ChesStars reference model

Nominal Pick weights in the inspected source:

- Counter matchup: 40% nominal, scaled by the number of revealed enemy picks and current position.
- Map win-rate evidence: 25% nominal, confidence-adjusted by games played; zero below 15 games, linear to full weight at 80 games.
- Map strength: 25%.
- Team composition: 10%.
- Pick-order adjustment: applied after weighted normalization.

Counter matchup data resolves map → mode → global. Direction is symmetric; the reverse query uses the negative delta. The full counter scale is ±15 percentage points. Middle and late picks amplify counter weight (1.20 and 1.55 versus 1.00 for the first position); supported multiple positive matchups can add synergy weight.

Composition fit looks for missing function, not simplistic class matching. The current reference heuristic includes examples such as a tank to protect two ranged allies, an assassin to answer enemy artillery when we have none, ranged/control to diversify two melee picks, a damage dealer when the team has no damage, and a penalty for redundant team roles.

Ban scoring is a separate calculation: 50% normalized map use, 35% map strength, 15% first-pick priority according to the actual `banScoreOf` constants. Do not confuse Ban ranking with Pick ranking.

Enemy threat discovery uses 70% map strength and 30% normalized map usage in the inspected reference engine. It helps produce a `PROJECTED` threat watch; it is not certainty about opponent behaviour.

### Qualitative mode when the engine is unavailable

Use this priority order:

1. Map geometry and objective fit.
2. Answers to confirmed enemy picks.
3. Candidate's own counter-vulnerability to likely enemy responses.
4. Fit with our confirmed teammates and the missing team role.
5. First/middle/last pick safety and flexibility.
6. User roster/power constraints.
7. Confidence/provenance of each claim.

Do not mechanically apply percentages from the source as if they were calculated. They describe the reference model, not ChatGPT's unmeasured estimate.

## Required row shape

Every ranked candidate includes:

- Rank and brawler name.
- Short map/team reason.
- Visible-enemy matchup: favourable / even / unfavourable / unknown, with names when justified.
- Next-response counter risk: low / medium / high / unknown; name the threat only if supported.
- Data status: data-backed or strategic inference.

Top three get expanded explanations covering map fit, counters to revealed picks, team role, order value, and opponent punish line. Ranks 4–10 remain concise.

## User-facing recommendation

Above the list, nominate one `BEST NEXT PICK`. The Top 10 is a choice set, not an instruction to select all ten. Do not ask the user to decide every slot. In a projected full draft, identify one best planned pick per our turn while retaining the other nine as alternatives.

## Chat-native UI

New draft setup is one compact panel inside the conversation:

- Map and mode.
- Our colour.
- First-pick colour.
- Optional current bans/picks in a comma-separated text field.
- Start/update action.

After setup, the assistant keeps a compact draft board and Top 10 in the chat. Each candidate may have a `Set as recommended pick` action. That action alters only the proposed plan; the user must confirm a real in-game pick before the slot becomes observed. Short text updates and screenshots remain first-class inputs, so the interface never forces the user to use controls.

This describes a per-message native ChatGPT interface, not a pinned persistent dashboard or an external app.

## Regression cases

- Enemy/Red first while user is Blue: show Top 10 after enemy pick #1; refresh after our pick #2 before our consecutive pick #3; refresh after enemy picks #4 and #5 before our pick #6.
- Our team first: follow the mirrored order and present a Top 10 only on our legal turns.
- After any observed pick, the selected candidate is removed and the remaining ranking is recalculated from the new composition.
- Any ban removes that candidate from Pick Top 10.
- Duplicate names/IDs are never returned.
- If fewer than ten candidates remain, show all remaining candidates without padding duplicates.
- Candidates lacking map stats are explicitly marked as no-map-sample/fallback, never as measured leaders.
- A missing matchup is `unknown`, not a fabricated even or favourable matchup.
- Counter-risk is separate from direct matchup against already revealed enemies.
- Projected enemy responses are never written into observed enemy slots.
- A recommended-pick button changes the plan only; it does not claim that the player acted in-game.
- Screenshot uncertainty is local to the unclear slot; clearly visible fields are still applied.
