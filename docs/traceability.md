# Traceability

Shows that every requirement has a story, an automated test and a UAT scenario. Story scenarios run in `acceptance.test.js`. The other files are in the same folder, `server/tests`.

| Requirement | Stories | Other automated tests | UAT |
|---|---|---|---|
| BR-01 Create claims with receipts | US-01, US-02 | `api.test.js`: refused expenses, receipt access | UAT-02, UAT-04 |
| BR-02 Policy check before submitting | US-03 to US-10 | `rules.test.js` | UAT-02, UAT-13 |
| BR-03 Blocks stop a claim, warnings don't | US-05 to US-09, US-11 | `rules.test.js`: severity. `api.test.js`: fixed problems | UAT-03, UAT-04 |
| BR-04 Manager then finance | US-12 | `workflow.test.js`: every state, action and role | UAT-05, UAT-06 |
| BR-05 Second approver over $2,000 | US-15 | `workflow.test.js`: one cent above the limit | UAT-06, UAT-07 |
| BR-06 Return or reject with a comment | US-13, US-14 | `workflow.test.js`: comment needed | UAT-05, UAT-08 |
| BR-07 Separate duties and access | US-16 | `workflow.test.js`: own claims. `api.test.js`: roles, private drafts | UAT-01, UAT-06 |
| BR-08 Audit log | US-17 | `api.test.js`: two reviewers at once | UAT-07, UAT-08 |
| BR-09 Editable rules | US-18 | `api.test.js`: adding a rule | UAT-11, UAT-12 |
| BR-10 Balanced journal | US-19 | `journal.test.js`, `seed.test.js`. `api.test.js`: unbalanced claim | UAT-09 |
| BR-11 Export once | US-19 | `workflow.test.js`: exported is final | UAT-10 |
| BR-12 Reports | US-20 | `api.test.js`: flag counts | UAT-14 |
