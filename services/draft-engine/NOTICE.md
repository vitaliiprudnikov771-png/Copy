# ChesStars engine attribution

This service reuses the draft scoring engine, metadata index, schema validator,
brawler class profile, and localization modules from:

- Project: ChesStars Web
- Upstream: https://github.com/Dhik0/ChesStars-Web
- Copyright: original project contributors
- License: GNU General Public License v3.0 (GPL-3.0-only)

The upstream source files are retained in their original relative source form
where practical. This service adds an MCP adapter, validated draft-state
mapping, projected response scenarios, and pair aggregation. See LICENSE for
the full GPL-3.0 license text.

Live metadata is loaded from the upstream public dataset at runtime and is not
vendored into this repository.
