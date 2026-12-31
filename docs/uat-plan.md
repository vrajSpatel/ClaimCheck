# User acceptance test plan

UAT (user acceptance testing) is the last check before launch, done by the people who will use the system.

## Setup

1. Start the app with fresh seed data (see [HOW_TO_RUN.md](../HOW_TO_RUN.md)).
2. All accounts use the password `password123`.

| Person | Role | Sign in as |
|---|---|---|
| Aisha Bello | Employee, Halifax, Sales | aisha@northlane.example |
| Nadia Karim | Aisha's manager | nadia@northlane.example |
| Grace Liu | Finance, first approver | grace@northlane.example |
| Daniel Osei | Finance, second approver | daniel@northlane.example |
| Tom Becker | Admin | tom@northlane.example |

Any PDF, PNG or JPG under 5 MB works as a receipt. `server/prisma/sample-receipt.pdf` is there if you need one.

## Scenarios

Run them in order. UAT-02 to UAT-07 follow one claim from start to finish.

| ID | Who | Steps | Expected result | Pass / fail |
|---|---|---|---|---|
| UAT-01 | Aisha | Open My claims | Only Aisha's claims are listed | |
| UAT-02 | Aisha | Create "Toronto visit". Add Meals $74.50, Hotel in Toronto 2 nights $560.00 and Flight $1,480.00, all dated on a recent weekday | Total is $2,114.50. Meals and hotel show a warning. All three show a missing receipt block | |
| UAT-03 | Aisha | Click Submit claim | Refused with "Fix the blocked items before submitting" | |
| UAT-04 | Aisha | Attach a receipt to each expense and submit | Status is Submitted and the claim can no longer be edited | |
| UAT-05 | Nadia | Open the claim, start the review, click Reject with no comment, then approve | Reject asks for a comment. After approval the status is Finance review | |
| UAT-06 | Grace | Approve the claim | Status is Second review, because it is over $2,000. Grace has no more buttons | |
| UAT-07 | Daniel | Approve the claim | Status is Approved. History shows every step with names and times | |
| UAT-08 | Nadia | Return another waiting claim with a comment | Status is Returned and the comment is in the history | |
| UAT-09 | Daniel | Open Export and click Export CSV | Debit and credit totals match. The file downloads and the claims become Exported | |
| UAT-10 | Daniel | Open Export again | No claims are ready, and the last export is listed | |
| UAT-11 | Tom | Change the daily meal limit to 80 and save | The new limit is in the list | |
| UAT-12 | Aisha | Add a $75.00 meal to a new claim | No meal warning | |
| UAT-13 | Aisha | Add a taxi dated on a Saturday with no reason, then add a reason | Blocked at first, then passes | |
| UAT-14 | Grace | Open Reports | Spend, stage times, flags and slow claims all show data | |

## Entry and exit

- Start when all automated tests pass.
- Finish when every Must scenario passes. Only UAT-14 covers a Should requirement.
- A failure that loses money, shows private data or stops a claim moving must be fixed before launch.

## Sign-off

| Name | Role | Decision | Date |
|---|---|---|---|
| | Finance lead | | |
| | Department manager | | |
| | Employee representative | | |
| | System admin | | |
