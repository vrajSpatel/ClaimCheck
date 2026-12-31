# ClaimCheck

An expense claim system that checks company policy before a claim reaches a manager, then turns approved claims into accounting entries.

![A claim with policy warnings and blocks](docs/screenshots/claim.png)

## What it does, in plain words

When you travel for work, you often pay for the taxi, hotel and meals yourself, then ask your company for the money back. That request is an expense claim.

In many companies this runs on spreadsheets, paper receipts and email. Mistakes are found late, claims get lost in inboxes, and someone in finance types everything again into the accounting system.

ClaimCheck replaces that:

1. **An employee** lists what they paid for and attaches receipts. The app says right away if something breaks the rules, such as a missing receipt.
2. **Their manager** approves the claim, sends it back or rejects it.
3. **Finance** checks it again. Claims over $2,000 need a second person.
4. **The accounting system** gets a file with every approved claim, so nobody types it twice.

Every step is recorded with a name and a time. The company, Northlane Supply, is made up, and so is all the data.

## How a claim moves

```mermaid
flowchart LR
  Draft --> Submitted --> M[Manager review] --> F[Finance review]
  F -- up to $2,000 --> Approved
  F -- over $2,000 --> S[Second review] --> Approved
  Approved --> Exported
  M & F & S -. send back .-> Returned -.-> Submitted
  M & F & S -. refuse .-> Rejected
```

The full before and after process is in [docs/process-map.md](docs/process-map.md).

## Features

- **Policy rules** for meals, hotels, receipts, alcohol, weekends, mileage, late claims and duplicates. Each one passes, warns or blocks. Admin can edit them in the app.
- **Role-based access** for employees, managers, finance and admin. Nobody can approve their own claim.
- **Audit log** of who moved each claim, when and why.
- **Accounting export** as journal lines. Each expense is a debit to a GL code (the account number for that type of spending) and a cost centre (the team that pays). The amount owed to the employee is the matching credit. If the two sides differ by a cent, the export stops.
- **Reports** on spending, approval times, common policy problems and claims stuck for more than 5 days.

| Export | Reports |
|---|---|
| ![Journal lines ready to export](docs/screenshots/export.png) | ![Reports page](docs/screenshots/reports.png) |

## Run it

You need Node.js 22.12+ and Docker Desktop. Both are free.

On Windows, double-click `run.bat`. On any system:

```
git clone https://github.com/vrajSpatel/ClaimCheck.git
cd ClaimCheck
npm install
npm run setup
npm start
```

Open http://localhost:4100 and pick a demo account. [HOW_TO_RUN.md](HOW_TO_RUN.md) has more detail and fixes for common problems.

Run the tests with `npm test` and the linter with `npm run lint`.

## Results

- All 28 acceptance scenarios from the user stories pass as automated tests
- 8 types of policy rule, each with its own tests
- 324 combinations of status, action and role checked in the approval workflow
- 24 sample claims exported as 88 journal lines, matching the database to the cent

The commands behind these numbers are in [METRICS.md](METRICS.md).

## Built with

React, Vite and Tailwind CSS for the pages. Node.js, Express and Prisma for the server. PostgreSQL in Docker for the data. Jest and Supertest for tests, run by GitHub Actions.

```
client/src        pages
server/src        API, workflow.js (approval steps), journal.js (export)
server/src/rules  one file per policy rule
server/prisma     database tables and sample data
server/tests      automated tests
docs              analyst documents
```

## Analyst documents

| Document | What it covers |
|---|---|
| [BRD](docs/BRD.md) | Why the system is needed and what it must do |
| [Process map](docs/process-map.md) | How claims work today and how they will work |
| [User stories](docs/user-stories.md) | 20 stories with acceptance criteria, which also run as tests |
| [UAT plan](docs/uat-plan.md) | What users check before launch |
| [Traceability](docs/traceability.md) | Which tests cover which requirement |

## What I would build next

- Email a reviewer when a claim is waiting
- Keep a history of policy rule changes
- Split HST out of each expense
- Company single sign-on
