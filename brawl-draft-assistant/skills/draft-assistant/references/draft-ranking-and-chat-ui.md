# Draft ranking and chat UI contract (v0.4.10)

## Two phases are mandatory

### SETUP, before Start

The initial in-chat form contains only:
- map text input;
- mode selector;
- `Кто выбирает первым?` selector with exactly Blue and Red;
- three Blue ban inputs and three Red ban inputs;
- `Начать драфт` button.

It contains NO pick inputs, pick slots, draft board, candidate recommendations, `NEXT PICK`, or Top 10. The start event is an absolute gate. Partial setup data does not start the draft.

### LIVE, after Start

Show the board with all confirmed bans and any observed picks. Unprovided picks remain empty/unknown. Show Top 10 only when Blue is legally picking. If Red starts, do not show Top 10 before Blue's first turn. Candidate suggestions remain recommendations until the user confirms the in-game pick.

## Pick sequence

| First-pick team | Global order | Blue turns |
|---|---|---|
| Blue | Blue 1 → Red 1 → Red 2 → Blue 2 → Blue 3 → Red 3 | 1, 4, 5 |
| Red | Red 1 → Blue 1 → Blue 2 → Red 2 → Red 3 → Blue 3 | 2, 3, 6 |

## Candidate ranking

Remove all observed bans and picks. Consider map geometry/objective, direct counters to revealed Red picks, risk of Red's next response, composition/role coverage, draft position, and explicit roster/power limits. Fully recalculate after each observed state change. If no verified scoring engine and dataset is connected, label the ranking `STRATEGIC INFERENCE`; do not invent scores or statistics. Missing matchup data is `unknown`.

## UI interaction requirements

Use actual DIL controls in one assistant message: controlled text input for map, select for mode, radio/segmented selector for first pick, six controlled inputs for bans, and a real button. Use top-level state hooks. Button validates required map/mode/first pick, then synchronously calls `GenUI.issueNewTurn(...)` with `START_DRAFT: true` and every field. Empty ban inputs are optional and remain unknown. Do not include any pick-related controls on the setup form.

The live situation note is a separate optional panel and never edits observed slots. Do not claim controls were tested in the native Android client unless they were actually clicked there.


## v0.4.6 output additions

### Dark interface
Every setup and LIVE component must be inside an explicitly dark themed surface. Outer background `#080D18`; inner surfaces `#101A2B` / `#142238`; text `#F3F6FC`; Blue `#123B70`; Red `#5A202A`; unknown `#263449`. Apply `theme="dark"` and explicit backgrounds to all supported layout/cards. Do not leave a white table, list, nested card, or default surface below the board. The ChatGPT app chrome itself cannot be controlled by the plugin.

### Team briefing
Below the LIVE board and recommendation sections, generate `БРИФ ДЛЯ КОМАНДЫ` while Blue has zero observed picks. It explains map/mode priorities, missing team role, teammate coordination and (when Red starts) what to watch for in Red's opener. Explicitly label it `НЕ ПИК · НЕ ПОДТВЕРЖДЕНО`. It is prose for teammates, not a pick slot or match-state mutation. After a Blue pick is confirmed, replace it with a composition-aware `ПЛАН КОМАНДЫ`.

### Enemy counter shortlist
After the Blue Top 10, give up to three distinct `PROJECTED` Red counter-picks against the single best Blue recommendation. State the targeted weakness and a Blue-side mitigation. Exclude all banned/picked brawlers and do not fabricate statistics. If evidence supports fewer than three, show fewer.

### Unknowns
Missing fields never block Start. Keep actual state as `UNKNOWN`; infer only from screenshots/context. Continue with flexible, mode-agnostic/map-agnostic fallback, explicit assumptions, or both first-pick branches as appropriate. Suggestions for bans remain `RECOMMENDED`, never observed.


## v0.4.8: draft updates and pair-aware recommendations

### Setup with existing picks

The setup form still shows no recommendations, but now includes optional fields for already-made picks: Blue 1–3 and Red 1–3. These fields are strictly for actions already taken before the assistant was opened. Blank is UNKNOWN. On Start, supplied values become OBSERVED; all other pick slots remain UNKNOWN/WAITING.

### Live update field

Every LIVE board has a controlled textarea `ОБНОВИТЬ ДРАФТ / СЛЕДУЮЩИЕ ВАРИАНТЫ` and a working `ОТПРАВИТЬ` button. Submit `DRAFT_UPDATE: true`, the current state and the exact user text via `GenUI.issueNewTurn`. Explicit phrases such as `Красные выбрали X` or `Мы взяли Y` update only the named confirmed slot. `Покажи следующий Top 20` is query-only and must not mutate the board.

### Strict turn cursor

Always use the first unconfirmed global slot in the snake order. Never skip a gap. For a Red double-pick segment, show 0/2 or 1/2 confirmed and wait until both Red picks are known before advancing to Blue. No fictional enemy picks and no Blue recommendation based on an assumed Red opener.

### Blue double-pick segments (v0.4.9)

- Blue starts: Blue's consecutive slots are global #4 and #5.
- Red starts: Blue's consecutive slots are global #2 and #3.
- Before either Blue pick is confirmed, show up to 20 **ranked two-brawler pairs**. Each row explicitly displays the proposed first Blue pick and the proposed second Blue pick (`Pick 1 → Pick 2`) plus a concise explanation of why the pair works together.
- Rank the complete pair, not two independent candidate lists. Both names are recommendations only; both observed slots remain UNKNOWN until confirmed.
- After the user confirms the first Blue pick, remove the pair list and rank up to 20 candidates for the second slot using the actual confirmed first pick, remaining role coverage, map/mode and revealed Red picks.
- After the second Blue pick is confirmed, close the pair and continue the snake order.
- On Blue single-pick turns, continue using Top 10.

### Clean output

After LIVE starts, keep normal responses inside one concise dark interface. It contains the board, turn status, update field, only the recommendation legal for the current turn, useful counters, and the embedded team message. No generic paragraphs outside the panel. `@Рассуждение` may expand the reasons.


### Stream-safe rendering (v0.4.9)

Keep one stable LIVE panel with fixed section order and stable control IDs/keys. Keep the update field in the same position. Render each pair in one compact row with both names and one short reason. Avoid duplicate sections, long repeated prose, decorative animations, simulated typing, and control reordering. On a confirmed pick, update only the affected board slot and recommendation block. This can reduce layout churn but cannot guarantee client-side streaming performance.


## v0.4.10 identity and duplicate-proof output

- Use stable brawler ID as canonical identity whenever a verified source provides one; display name/alias is not identity. Without IDs, resolve an exact official name or verified alias before mutation. Ambiguous names remain unresolved.
- Candidate pool is de-duplicated before ranking. Exclude every candidate banned by either team or already picked by either team. No single-slot recommendation list may contain the same fighter ID or resolved official name more than once.
- Before either Blue consecutive pick is confirmed, show one pair table only. Each row has two distinct brawlers and the full table is made of disjoint pairs: no fighter appears in two rows. Rank valid pairs by quality; skip a pair if it would reuse a fighter. Return fewer than 20 rather than repeating or padding.
- After Blue confirms the first pick, remove the pair table and show one unique list for the second slot only. The actual first pick, all other observed picks, and all bans are excluded.
- Never merge the Top subset with the full rarity/pool view into one chat list. The reference app has these as separate surfaces, so their overlap is intentional only when displayed separately.
- A single reply shows one legal recommendation block for the active turn, not both a pair table and a Top 10/Top 20 list. Projected counters should also be distinct and should not repeat a candidate already displayed.
- The plugin has no real brawler portraits/ID-to-image renderer. Do not generate or guess portrait URLs; use official names in compact, stable tiles until ID-matched assets are actually integrated.
