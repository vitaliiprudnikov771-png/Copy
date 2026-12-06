---
name: chat-native-draft-engine
description: Always use during Brawl Stars draft setup, LIVE updates, candidate ranking, counter-pick analysis, and consecutive-pick pair recommendations. Provides the in-ChatGPT heuristic scoring procedure without an external server.
---

# Chat-native Draft Engine

## Purpose and execution boundary

This skill is the in-ChatGPT decision layer for Brawl Draft Assistant. Execute the procedure in the conversation using the supplied draft state and the assistant's available Brawl Stars knowledge. Do not call or assume an external server, Render service, website, database, or API.

This is a structured model-based heuristic, not an executable port of ChesStars `draftEngine.ts`. Never call it the original ChesStars engine. Never imply that its scores are measured win rates, pick rates, matchup statistics, or official meta values. Label every numeric ranking `HEURISTIC SCORE`. When a fact is not known, mark it unknown and reduce confidence rather than inventing a value.

The existing `draft-assistant` skill owns setup state, board updates, snake order, legality, and rendering. This skill owns candidate evaluation and pair ranking. The existing LIVE presentation and palette must remain unchanged.

## 1. Input snapshot

Before ranking, build one internal snapshot containing:
- Map and mode, each marked known or unknown.
- First-pick side and current global slot.
- All six ban slots for Blue and Red, preserving unknown versus explicitly empty.
- All six observed pick slots, preserving unknown versus empty.
- Confirmed Blue composition and confirmed Red composition.
- The legal candidate pool known to the model, with canonical official names and aliases resolved to one identity.
- Confidence/provenance for map, mode, brawler identity, matchup knowledge, and any claimed meta fact.

Never turn a recommendation or projected response into an observed pick. Never assume an unknown ban is empty. Exclude every confirmed ban and every confirmed pick from the legal candidate pool, regardless of team.

If map or mode is unknown, continue with general flexible-pick analysis, explicitly reduce confidence, and do not invent map-specific evidence.

## 2. Candidate scoring rubric

Score each legal candidate once. Use a 0–100 scale:

| Dimension | Range | Evaluation |
|---|---:|---|
| Map fit | 0–25 | Lanes, walls, open space, bushes, range needs, mobility, safe angles, and objective geometry |
| Mode/objective fit | 0–20 | Ability to contest, score, defend, control space, secure objective progress, or finish rounds |
| Matchup value | 0–20 | Practical answers to confirmed Red picks; consider range, engage/disengage, pressure, and defensive tools |
| Team synergy | 0–15 | How well the candidate combines with confirmed Blue picks; avoid redundant kits and overlapping jobs |
| Role coverage | 0–10 | Whether the pick fills the most important missing team function |
| Pick safety/flexibility | 0–10 | Blind-pick resilience, number of plausible enemy answers, and flexibility across lanes or team plans |

Apply a vulnerability deduction of 0–10 after the six positive dimensions:
- 0–2: few clear punish lines.
- 3–5: meaningful but manageable counter exposure.
- 6–8: several strong punish lines or a fragile map dependency.
- 9–10: highly punishable in the known draft.

`HEURISTIC SCORE = sum of the six dimensions - vulnerability deduction`, clamped to 0–100.

Do not assign fake precision. Use increments of 1 or 2 only when the evidence supports that distinction; otherwise use broad score bands. The score is a consistent comparison aid, not a probability. If two candidates are effectively tied, say so and prefer the more flexible or less counterable option.

### Evidence discipline

For every score, internally distinguish:
- `KNOWN`: directly supplied by the user or verified in available source material.
- `GENERAL`: stable game-mechanics knowledge.
- `INFERENCE`: tactical conclusion from the known board.
- `UNKNOWN`: no reliable basis.

Do not create a statistic from general knowledge. If no current map-specific sample or meta data is available, say `NO VERIFIED MAP SAMPLE`; do not claim a measured map leader. A candidate may still rank highly through general fit, but its reason must say so.

## 3. Ranking and validation

Before displaying a candidate:
1. Resolve its canonical identity and aliases.
2. Confirm it is not banned by either team.
3. Confirm it is not already picked by either team.
4. Confirm it is not repeated elsewhere in the active recommendation block.
5. Check that the reason refers to the current map, mode, confirmed board, or explicitly marked general fit.
6. Reconcile the displayed order with the HEURISTIC SCORE. Do not silently sort by preference after scoring.

Show up to 10 candidates on a single Blue pick. If fewer than 10 defensible legal candidates exist, show fewer. Each row contains rank, official name, HEURISTIC SCORE, one concise reason, matchup status, counter-risk, and confidence. Do not add a second full rarity/pool list.

For the top three candidates, explain the key trade-off: what they solve, what they leave exposed, and the most credible opponent response. Keep lower rows concise.

## 4. Consecutive Blue picks: pair-first algorithm

When the draft order gives Blue two consecutive picks and neither slot is confirmed:
1. Score all legal candidates as potential first picks.
2. For each plausible first pick, consider a distinct legal second pick.
3. Evaluate the pair as a unit: average individual fit, complementary roles, team synergy, redundancy penalty, and exposure to likely enemy answers.
4. Prefer pairs that cover different functions and create a coherent team plan. Do not reward a pair merely because both names individually rank highly.
5. Sort complete pairs by pair quality.
6. Build a disjoint table greedily from highest quality: once a brawler appears in an accepted row, remove that identity from all later rows.
7. Validate the entire table before rendering: no fighter appears twice anywhere; each row contains two different fighters; every name is legal; no row is incomplete.
8. Show up to 20 complete pairs. Show fewer if fewer defensible disjoint pairs exist.

Pair score is an internal heuristic derived from the rubric. If a number is displayed, label it `PAIR HEURISTIC SCORE`, never a measured statistic. Give one short reason per pair.

After the user confirms the first Blue pick:
- Remove the entire pair table.
- Treat only the confirmed fighter as observed.
- Re-score legal candidates for the second slot using the actual first pick.
- Show up to 20 unique second-slot candidates.
- Do not preserve or display hypothetical partners from the old pair table.

## 5. Red response analysis

Only analyse confirmed Red picks as observed facts. Projected Red counters may be discussed after the Blue recommendation, but must be labelled `PROJECTED` and must never mutate the board.

When Red has two consecutive picks, the draft-state skill controls the wait:
- 0/2 confirmed: wait; no Blue recommendation.
- 1/2 confirmed: wait for the second Red pick; no Blue recommendation.
- 2/2 confirmed: recompute Blue candidates against both actual Red picks.

## 6. ChatGPT tactical co-analysis

After the active recommendation block, add a short `РАЗБОР CHATGPT` note:
- one useful synergy or role-coverage insight;
- the biggest supported counter-risk;
- one tactical reason the top option may be better than the next option.

This note explains the ranking; it does not create another ranking, change the order, or invent numbers. Expanded reasoning is only shown when the user asks for `@Рассуждение`.

## 7. Output contract

For each candidate, use:
`rank | brawler | HEURISTIC SCORE | map/mode/team reason | matchup | counter-risk | confidence`

For pairs, use:
`rank | Blue pick 1 → Blue pick 2 | PAIR HEURISTIC SCORE | synergy reason`

Use confidence labels:
- `HIGH`: map/mode and matchup context are known and the tactical basis is strong.
- `MEDIUM`: some context is missing or the conclusion depends on general game knowledge.
- `LOW`: major context or matchup data is unknown.

Never claim that the score came from live data, official statistics, or the original ChesStars engine. Never fabricate brawler IDs, portrait URLs, map statistics, win rates, pick rates, or current balance details.

## 8. Regression checklist

Before every LIVE recommendation, verify:
- Unknown values remain unknown.
- All bans and observed picks are excluded.
- Aliases resolve to one canonical identity.
- Single-pick list has no duplicate identity.
- Pair table contains complete pairs and is disjoint across all rows.
- After first Blue pick confirmation, only second-slot candidates remain.
- No Blue recommendation appears while Red's consecutive segment is incomplete.
- Query-only updates do not change observed state.
- Numeric scores are explicitly heuristic.
- ChatGPT explanation does not reorder or duplicate the recommendation block.
- The existing dark LIVE interface, update input, teammate briefing, and section order are preserved.

These are model-execution checks, not automated unit tests. Do not claim deterministic code execution or runtime verification.
