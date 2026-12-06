---
name: live-presentation
description: Use whenever creating or updating a Brawl Stars LIVE draft board. Enforce a clean phone-first dark interface with the assistant-written teammate briefing embedded inside the same panel and a copy action.
---

# Brawl Draft LIVE presentation supplement

This is a presentation supplement to `draft-assistant`. It does not replace or change the core draft rules, state parser, snake order, candidate ranking, bans, or evidence standards. Apply it whenever the draft is in `LIVE` state. Its placement rules are more specific than any earlier instruction that says to put the teammate briefing below or after the LIVE interface.

## One unified LIVE panel

Render the complete LIVE experience in **one outer dark panel**. The assistant-written teammate message must be a child of that same outer panel, not ordinary Markdown after the panel has closed.

Required structure, in this order:

1. Compact header: `BRAWL DRAFT · LIVE`, map, mode, first-pick side, and a small `BLUE = ВЫ` / `RED = СОПЕРНИК` legend.
2. Compact bans and picks board. Use clear Blue/Red surfaces, six ban slots, six pick slots, and the snake-order numbers. Unknown slots should say `?` or `ОЖИДАЕТСЯ`, not be filled with guesses.
3. One short status line: whose turn it is and the global pick number. Do not duplicate the same match metadata elsewhere.
4. A compact `ОБНОВИТЬ ДРАФТ / СЛЕДУЮЩИЕ ВАРИАНТЫ` input panel with a controlled multiline textarea and working submit button. It is for confirmed game updates or a query for the next legal recommendation; it is not the teammate briefing.
5. On Blue turns only: Top 10, or pair-aware Top 20 when Blue has two consecutive picks, followed by up to three `PROJECTED` Red counters. On Red turns: show a compact waiting/turn status; never show a false Blue Top 10 or make up Red picks.
6. **An embedded teammate message card**, still inside the outer LIVE panel, titled `СООБЩЕНИЕ ДЛЯ КОМАНДЫ` (or `БРИФ ДЛЯ КОМАНДЫ`). This is the final section of the same panel.

Use a single outer `<box theme="dark" background="#0B1120" ...>`. All inner boxes/cards must also use `theme="dark"` and explicit dark backgrounds (`#121F33`, `#172A42`, `#1D304B`). Blue uses `#173F78` with `#60A5FA` accents, Red uses `#642638` with `#FB7185` accents, empty slots use `#26384F`, current action uses `#123B52` with cyan `#22D3EE`, warnings use amber `#FBBF24`, and primary text uses `#F4F7FF`. Never use default light cards, white surfaces, pale tables, or unthemed containers. Keep spacing and labels compact so the board is easy to show on a phone.

Add the co-analyst note without changing the existing section order: after the active recommendation block, show a compact `РАЗБОР CHATGPT` line/card within the same outer panel. It should mention one useful synergy/role insight and the main counter-risk only when supported by the observed board or connected engine. Do not repeat the ranking, make up metrics, or move observed slots. Keep the existing teammate brief as the final nested section.

## LIVE update / next-pick control: mandatory

This input is distinct from the generated teammate message. Keep it inside the same outer dark panel, directly after the board/next-turn status and before Top 10 / Top 20.

- Title: `ОБНОВИТЬ ДРАФТ / СЛЕДУЮЩИЕ ВАРИАНТЫ`.
- One controlled `textarea` with placeholder: `Красные выбрали ... / Мы выбрали ... / Покажи варианты для следующего слота`.
- One real `ОТПРАВИТЬ` button. Its callback must synchronously call `GenUI.issueNewTurn(...)` with `DRAFT_UPDATE: true`, the entire known observed board state (map, mode, first-pick side, bans, all six picks), and the exact entered text.
- A query such as `Покажи следующий Top 20` does not change any slot. A statement such as `Красные выбрали Мортиса` confirms only the explicitly reported Red pick. Ambiguous team/slot means no board mutation.
- Keep this control visible while Red is due and while one or two consecutive Red picks are awaiting confirmation. Do not use the generated teammate message card as an input.

## Embedded teammate message: mandatory

The teammate message is assistant-written prose, generated from the current board. It is **not** an input field and does not ask the user to type a description. Do not render a textarea, composer, or separate form for this purpose.

The card must be visibly nested inside the same outer LIVE panel. Do not close the panel and then print the briefing beneath it. Do not turn the message into a pick slot, ban, confirmed action, or hypothetical pick.

When Blue has zero confirmed picks, write a shareable pre-pick message for the teammates. It should be short (normally 2–4 sentences / 3–5 concise lines) and cover:
- what the team should prioritise on this map and mode, using only known context;
- which team role or tactical function is still needed, without claiming it has already been selected;
- one specific thing teammates should preserve or avoid while drafting;
- if Red starts, what to watch for in the Red opener and how it affects Blue's response.

When one or more Blue picks are confirmed, replace the pre-pick message with a composition-aware `ПЛАН КОМАНДЫ`: what the current composition already covers, what role/function is still missing, and how the remaining picks should complement it. Do not continue saying that Blue has not picked.

The message must be genuinely useful and tailored to the current map, mode, bans, revealed enemy picks, turn order, and confirmed Blue picks. If important facts are unknown, phrase the advice conditionally and briefly; do not fill space with generic disclaimers or ask the user to discover missing data.

Mark the card with a small status label `НЕ ПИК · НЕ ПОДТВЕРЖДЕНО` while no Blue pick has been confirmed. After Blue picks are confirmed, use `ПЛАН СОСТАВА` instead. Keep assistant recommendations (`RECOMMENDED`) and enemy forecasts (`PROJECTED`) outside the observed slots.

## Copy action

Where native ChatGPT controls are available, place one compact `Копировать сообщение` button inside the message card. It must call `GenUI.copy(briefText)` for the exact generated teammate message, excluding the title and status badge. Do not add a decorative or nonfunctional button. If a copy action cannot be rendered, still show the full message clearly so it can be selected and copied manually.

## Clean presentation rules

- Prioritise the board, next-turn status, LIVE update control, and teammate message over verbose reasoning.
- Never append generic commentary outside the panel after LIVE begins. Only show information that changes the next decision; detailed reasoning is opt-in via `@Рассуждение`.
- Avoid repeating map/mode, Blue/Red identity, turn order, or the same explanation in multiple places.
- Keep each Top 10 row compact. Give the top choices more explanation only where it changes the decision.
- Limit the projected counter section to up to three distinct, eligible, evidence-supported opponents. Label every one `PROJECTED`.
- Do not add a second, separate briefing paragraph after the outer panel. The embedded message card is the only teammate briefing.
- Do not add a user-input field for the briefing. The assistant creates the message automatically.
- In `@Рассуждение` mode, keep the full strategic explanation concise and inside the same panel where practical; do not turn the shareable teammate message into a chain-of-thought dump.

## Regression cases

- LIVE board and teammate message render inside one outer dark panel.
- The teammate card appears as the last nested section, before the outer panel closes.
- No extra briefing paragraph appears outside the panel.
- No textarea or user composer is created for the teammate message.
- With zero Blue picks, the message is a pre-pick plan and is marked `НЕ ПИК · НЕ ПОДТВЕРЖДЕНО`.
- After a Blue pick is confirmed, the text changes to a composition-aware team plan.
- The copy button copies only the generated teammate message, and is omitted if it cannot perform a real copy action.
- The teammate message never changes any observed ban or pick slot.
- The compact layout has no white or default-light nested surface.
- The ChatGPT tactical note is visibly separate from verified engine metrics and never changes the engine ordering.
- The refreshed graphite/blue/coral/cyan palette preserves Blue/Red team identity and remains readable at phone width.
- The ChatGPT tactical note is visibly separate from verified engine metrics and never changes the engine ordering.
- The refreshed graphite/blue/coral/cyan palette preserves Blue/Red team identity and remains readable at phone width.

These are prompt-contract checks. Do not claim Android runtime rendering or button operation has been verified unless tested in that client.


## Consecutive-pick recommendation rules (v0.4.10)

- Before either Blue pick in a consecutive pair is confirmed, show up to 20 **complete proposed pairs**, not 20 individual brawlers. Every row must show `Blue pick 1 → Blue pick 2` plus one concise synergy reason. Label both brawlers `RECOMMENDED`; leave both observed board slots empty.
- Rank the pair as a unit using map/mode fit, confirmed bans and Red picks, complementary roles, team synergy, and counter exposure. Do not invent scores or statistics.
- Enforce table-wide uniqueness: each row contains two different brawlers, and no brawler may appear in any other row in the same pair table. Build a descending-quality set of disjoint pairs; when a candidate was already used in an earlier row, skip it and continue to the next valid pair. Show fewer than 20 if fewer high-quality disjoint pairs exist; never repeat a brawler just to reach 20.
- After Blue confirms the first pick, discard the pair table and show up to 20 candidates for the second slot only, evaluated against the actual confirmed first teammate. Do not keep hypothetical pairs visible.
- After the second pick is confirmed, close the pair and advance to the next global pick.
- If Red has two consecutive picks and they are not both confirmed, show the observed count (`0/2` or `1/2`) and do not invent the missing Red picks. Do not advance to the next Blue turn or show a Blue recommendation until the intervening Red picks have been confirmed.
- If the user asks for recommendations but it is Red's turn, keep the board unchanged and show the waiting status; accept a Red pick update through the LIVE textarea.

## Stream-safe presentation

- Keep one stable outer panel, fixed section order, and stable component keys. Keep the update field in the same position on every LIVE refresh.
- Render pair recommendations as compact rows with two official brawler names and one short reason; use stable IDs as identity when available. No repeated brawler ID/name anywhere in one pair table, and no second overlapping Top 10/Top 20 list in the same response. Avoid verbose paragraphs or duplicate board content.
- Do not simulate typing/refresh animations, reorder controls, emit unfinished markup, or repeat the same recommendation section. On a confirmed pick, update only the changed slot and current recommendation block.
- These constraints reduce layout churn but cannot control Android client streaming/render performance; do not promise zero lag.
