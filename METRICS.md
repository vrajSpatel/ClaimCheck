# Metrics

Measured on Windows 11 with Node 22.17. Run `npm run setup` first so the database is up.

| What | Number | Command | Date |
|---|---|---|---|
| Automated tests passing | 406 of 406 | `npm test` | 2026-12-31 |
| Workflow combinations of state, action and role | 324 | `npm test` (`workflow.test.js`) | 2026-12-31 |
| Tests other than those combinations | 82 | `npm test` | 2026-12-31 |
| User stories | 20 | `grep -c "^## US-" docs/user-stories.md` | 2026-12-31 |
| Gherkin scenarios, all passing | 28 (34 with examples) | `npm test` (`acceptance.test.js`) | 2026-12-31 |
| Policy rule types, all tested | 8 | `npm test` (`rules.test.js`) | 2026-12-31 |
| Seeded claims exported and reconciled to the cent | 24 | `cd server && npx jest seed` | 2026-12-31 |
| Journal lines in that export | 88 | `cd server && npx jest seed` | 2026-12-31 |
| Value of that export | $9,827.88 | `cd server && npx jest seed` | 2026-12-31 |

Most of the 406 tests come from one table that tries every action, by every role, in every state. The 82 others are the better measure of how much was written by hand.
