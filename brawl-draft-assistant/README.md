# Brawl Draft Assistant

**Version:** 0.4.12  
**Maintainer:** INK  
**Package:** ChatGPT-native Brawl Stars Ranked draft assistant

This directory contains a distributable copy of the Brawl Draft Assistant plugin package: manifests, draft skills, ranking/evidence rules, and LIVE presentation instructions.

## Create your own ChatGPT copy

1. Open the [ChatGPT creation chat](https://chatgpt.com/?q=Create%20my%20own%20private%20copy%20of%20the%20INK%20Brawl%20Draft%20Assistant%20plugin.%20Use%20the%20official%20Plugin%20Creator%20tool.%20Download%20the%20exact%20plugin%20archive%20from%20https%3A%2F%2Fgithub.com%2Fvitaliiprudnikov771-png%2FCopy%2Freleases%2Fdownload%2Fbrawl-draft-assistant-v0.4.12%2Fbrawl-draft-assistant-v0.4.12.zip.%20Do%20not%20rewrite%20or%20simplify%20the%20project.%20Inspect%20the%20archive%2C%20validate%20the%20manifests%20and%20skills%2C%20then%20create%20a%20separate%20private%20plugin%20in%20my%20account.%20If%20Plugin%20Creator%20is%20not%20available%2C%20explain%20the%20exact%20manual%20steps%20without%20claiming%20it%20was%20created.).
2. Send the prefilled message.
3. ChatGPT will use Plugin Creator if the tool is available to that account. The resulting plugin belongs to that user and is private by default.

The release ZIP will be attached by the repository's GitHub Actions workflow after it runs.

## Included features

- Blue/Red bans and picks with snake draft order.
- Up to 10 candidates for a single Blue pick.
- Up to 20 disjoint recommended pairs for consecutive Blue picks.
- Recalculation after each confirmed pick.
- Waiting for both consecutive Red picks; no invented opponent picks.
- Map/mode fit, counter matchups, team synergy, role coverage, and pick safety.
- Compact dark LIVE board, update input, and teammate briefing.

## Accuracy boundary

The Chat-native Draft Engine is a heuristic reasoning procedure. Scores are labelled HEURISTIC SCORE; they are not measured win rates, official pick rates, or live statistics. This package does not execute the original ChesStars TypeScript ranking engine or its live metadata feed.

## Attribution

Unofficial fan-made companion inspired by [Dhik0/ChesStars-Web](https://github.com/Dhik0/ChesStars-Web). See LICENSE and THIRD_PARTY_NOTICES.md. No affiliation with Supercell or ChesStars maintainers.
