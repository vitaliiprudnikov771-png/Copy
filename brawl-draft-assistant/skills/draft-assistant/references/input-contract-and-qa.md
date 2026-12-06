# Input and regression contract (v0.4.10)

## Fixed identity

- Blue is always the user; Red is always the opponent.
- The only side selector is who picks first: Blue or Red.
- Never ask which colour the user plays.

## Canonical fields

- Map: `Карта` / `Map` / `Mapa`
- Mode: `Режим` / `Mode` / `Modo`
- First pick: `Кто выбирает первым` / `Первыми выбирают` / `First pick`
- Blue bans: `Баны синих` / `Наши баны` / `Blue bans`
- Red bans: `Баны красных` / `Баны врага` / `Red bans`
- Blue picks: `Пики синих` / `Наши пики` / `Blue picks`
- Red picks: `Пики красных` / `Пики врага` / `Red picks`

A missing/blank value is unknown. Explicit `нет`, `пусто`, or `none` is known-empty. Preserve multi-word names.

## Regression matrix

| ID | Input / condition | Expected result |
|---|---|---|
| S01 | Fresh assistant invocation | Setup form only; no picks, board, Top 10, or suggestions |
| S02 | Setup form | Map, mode, Blue/Red first-pick radio, six ban inputs, Start button |
| S03 | Setup form | Optional prior-pick inputs may record already completed picks; they are not recommendations |
| S04 | Partial setup values | Preserve values and remain in SETUP |
| S05 | Blank ban inputs | Start allowed; blanks remain unknown |
| S06 | Missing map/mode/first pick | Inline validation; no Start submission |
| S07 | Start button clicked | Send `START_DRAFT: true` and all settings/ban values |
| S08 | Start submitted, Blue first | LIVE board; empty picks; Top 10 only now, on Blue's turn |
| S09 | Start submitted, Red first | LIVE board; no Top 10 during Red's first turn |
| S10 | User sends setup details but no start instruction | Remain in SETUP; no recommendations |
| S11 | Screenshot shows ongoing draft | Parse observed state and analyse; do not reset to setup |
| S12 | Blue starts | Order Blue 1, Red 1, Red 2, Blue 2, Blue 3, Red 3 |
| S13 | Red starts | Order Red 1, Blue 1, Blue 2, Red 2, Red 3, Blue 3 |
| S14 | Blue pick is confirmed | Remove it and fully recompute at next Blue turn |
| S15 | Red picks are confirmed | Remove them and evaluate counters before next Blue turn |
| S16 | Observed ban is added | Exclude it from future candidate rankings |
| S17 | Situation note submitted | No observed ban/pick slot is modified |
| S18 | New draft requested | Clear state and return to SETUP |

## Verification boundary

These are prompt-contract checks, not executable UI tests. The package is prompt/skill based and contains no standalone UI application or deterministic draft engine. A successful package update does not prove that the Android client rendered or accepted a click; that requires an actual in-app runtime test.


## v0.4.6 regression additions

| Case | Expected behaviour |
|---|---|
| U09 | Entire setup and LIVE panel use explicit dark backgrounds/theme; no white inner surface |
| U10 | Unknown map/mode/first-pick does not block Start; unknown is preserved, not fabricated |
| U11 | Unknown bans remain UNKNOWN; separate recommended bans may be offered after Start |
| U12 | After Start, live board appears with empty/unknown pick slots if no picks were supplied |
| U13 | With zero observed Blue picks, show a teammate briefing below the board; label it NOT A PICK / UNCONFIRMED |
| U14 | Team briefing never mutates observed pick or ban slots |
| U15 | After Top 10 on a Blue turn, show up to three PROJECTED Red counters to the single best Blue recommendation |
| U16 | Projected counters exclude all observed bans/picks and contain no fabricated stats |
| U17 | If fewer than three counter candidates are supported, show fewer rather than padding |
| U18 | After a Blue pick is confirmed, replace the pre-pick teammate briefing with a composition-aware team plan |
| U19 | If first-pick ownership is unknown, do not claim whose turn it is; give both branches or a flexible early-pick analysis |


## v0.4.8 regression cases

| ID | Input / condition | Expected result |
|---|---|---|
| S20 | Setup has no prior picks | Six optional prior-pick fields stay blank; Start creates an empty UNKNOWN pick board |
| S21 | Setup includes Blue 1 and Red 1 already made | Both are marked OBSERVED after Start; next slot follows exact snake sequence |
| S22 | User opens assistant after part of match | Already-made pick fields allow continuing without re-entering the whole draft |
| S23 | LIVE user enters `Красные выбрали X` | Exactly one next legal Red slot becomes OBSERVED |
| S24 | LIVE user enters `Покажи следующий Top 20` | Recommendations refresh if Blue is due; no pick slot changes |
| S25 | Red has two consecutive picks; neither confirmed | Show `0/2`; no invented Red pick; don't advance to Blue |
| S26 | Red double segment: one pick confirmed | Show `1/2`; wait for the other Red pick; no Blue recommendation yet |
| S27 | Red double segment: both picks confirmed | Advance to the next Blue slot and rank against both observed Reds |
| S28 | Blue has two consecutive picks; first slot open | Show up to 20 pair-aware candidates for the first slot, not unrelated generic candidates |
| S29 | First Blue pick in pair confirmed | Re-rank up to 20 for second slot using actual first pick; no hypothetical partner is treated as selected |
| S30 | Second Blue pick confirmed | Close pair and wait for any intervening Red turns |
| S31 | User asks for next suggestions while Red is due | Keep picks unchanged and show compact waiting status; input control remains visible |
| S32 | User reports ambiguous pick without team/slot | Do not mutate board; ask one concise clarification |
| S33 | LIVE state after any update | No explanatory prose outside the single compact panel unless `@Рассуждение` requested |


## v0.4.9 pair output and rendering regressions

| ID | Input / condition | Expected result |
|---|---|---|
| S34 | Blue reaches first slot of a consecutive pair | Show up to 20 ranked complete pairs; every row explicitly contains Blue pick 1 → Blue pick 2 |
| S35 | Pair recommendations shown | Both proposed names are RECOMMENDED; neither observed pick slot is filled |
| S36 | User confirms first Blue pick | Remove pair table; show up to 20 second-slot candidates based on the actual first pick |
| S37 | User confirms second Blue pick | Mark both picks OBSERVED and advance snake order |
| S38 | Fewer than 20 defensible pairs exist | Show only supported pairs; do not pad or invent statistics |
| S39 | LIVE refresh after one pick update | Preserve panel order and controls; update only changed slot and recommendation block |
| S40 | Repeated LIVE refresh | No duplicated board, headings, recommendation lists, or unstable control order |
| S41 | Stream-safe output | Compact pair rows, stable keys/IDs, no decorative typing or refresh animation |


## v0.4.10 duplicate, identity and pair-integrity regressions

| ID | Input / condition | Expected result |
|---|---|---|
| S42 | Candidate ranking contains aliases or repeated source rows for one fighter | Resolve by canonical brawler ID and emit that fighter once |
| S43 | Single Top 10 / second-slot candidate list | No repeated brawler ID or resolved official name |
| S44 | Any fighter is banned by either team | Exclude it from every legal pick recommendation |
| S45 | Any fighter is already picked by Blue or Red | Exclude it from every subsequent legal pick recommendation |
| S46 | Blue pair recommendation row | The two proposed fighters have different canonical IDs |
| S47 | Whole Blue pair table | Pairs are disjoint; no brawler appears in more than one row |
| S48 | Fewer than 20 strong disjoint pairs available | Show fewer rows; never duplicate or pad to 20 |
| S49 | User confirms first Blue pick in a pair | Remove pair table; show only unique candidates for the second slot, excluding the confirmed first pick |
| S50 | LIVE reply generation | Exactly one active recommendation block; no simultaneous pair table and Top list |
| S51 | Screenshot/name alias is ambiguous or appears to duplicate an existing pick | Keep uncertain slot UNKNOWN; do not write a duplicate OBSERVED pick |
| S52 | Cross-team blind bans overlap | Preserve the ban collision as observed, but exclude that brawler only once from Pick candidates |
| S53 | Candidate recommendation and projected counters overlap | De-duplicate counter shortlist; do not repeat a candidate's name merely to decorate the panel |
| S54 | Chat pool rendering | Do not concatenate Top subset and full rarity/pool list into one list |
| S55 | Brawler artwork is unavailable or identity-to-image mapping is missing | Show official text name only; never guess a portrait or image URL |
| S56 | Streaming a refreshed pair table | Validate and de-duplicate the complete table before output; no partial duplicate rows, duplicate tables, or reordered controls |


## Co-analyst and visual regression coverage (v0.4.11)

- The assistant adds a brief tactical interpretation of map fit, confirmed-team synergy, role gaps, and supported counter-risk.
- When a connected engine is available, the model preserves the engine ranking and reports numeric metrics only when returned by that engine.
- When no engine response is available, the assistant labels all judgement as qualitative `STRATEGIC INFERENCE`.
- A hypothetical opponent response is `PROJECTED` and cannot mutate the observed Red slots.
- The assistant note is separated from engine scores and does not introduce a second overlapping candidate list.
- The existing in-chat board, setup flow, update control, pair table, and teammate brief remain in the same order.
- Palette update keeps Blue and Red distinguishable and maintains high contrast on phone-sized layouts.


## Co-analyst and visual regression coverage (v0.4.11)

- The assistant adds a brief tactical interpretation of map fit, confirmed-team synergy, role gaps, and supported counter-risk.
- When a connected engine is available, the model preserves the engine ranking and reports numeric metrics only when returned by that engine.
- When no engine response is available, the assistant labels all judgement as qualitative `STRATEGIC INFERENCE`.
- A hypothetical opponent response is `PROJECTED` and cannot mutate the observed Red slots.
- The assistant note is separated from engine scores and does not introduce a second overlapping candidate list.
- The existing in-chat board, setup flow, update control, pair table, and teammate brief remain in the same order.
- Palette update keeps Blue and Red distinguishable and maintains high contrast on phone-sized layouts.


## v0.4.13 — sequential individual-pick regression override

The previous pair-table tests are superseded for Blue consecutive turns. The assistant must recommend one slot at a time, never a ready-made pair or 3v3 composition.

| ID | Input / condition | Expected result |
|---|---|---|
| S57 | Blue is due for the first of two consecutive picks | Show up to 10 unique individual candidates for this slot only; no pair table or composition |
| S58 | Blue confirms the first pick | Mark only that slot OBSERVED and recompute up to 10 individual candidates for the second slot |
| S59 | Second-slot Top 10 is generated | Every candidate is evaluated against the actual confirmed first Blue pick, map/mode, bans, and revealed Red picks |
| S60 | First pick is not confirmed | Do not assume it; do not generate a second-slot list based on a hypothetical first pick |
| S61 | User asks which brawler to pick | Answer with individual candidates for the current legal slot, not a team composition |
| S62 | Consecutive Blue segment completes | Mark both confirmed picks OBSERVED, close the segment, and advance the snake order |
