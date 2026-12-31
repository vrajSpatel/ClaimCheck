# User stories

The scenarios below are also the automated acceptance tests. `server/tests/acceptance.test.js` reads this file and runs every one of them.

## US-01 Create a claim (BR-01)

As an employee, I want to list my expenses on one claim so that I can be paid back for all of them together.

```gherkin
Scenario: Claim total adds up its expenses
  Given an employee in Halifax has a draft claim
  When the claim has a $45.10 "Meals" expense
  And the claim has a $30.25 "Taxi" expense
  Then the claim total is $75.35
```

## US-02 Attach a receipt (BR-01)

As an employee, I want to attach a photo or PDF of my receipt so that I don't have to keep the paper.

```gherkin
Scenario: PDF receipt is accepted
  Given an employee in Halifax has a draft claim
  And the claim has a $20.00 "Taxi" expense without a receipt
  When the employee attaches "taxi.pdf"
  Then the expense has a receipt

Scenario: Other file types are refused
  Given an employee in Halifax has a draft claim
  And the claim has a $20.00 "Taxi" expense without a receipt
  When the employee attaches "taxi.exe"
  Then the request is refused with "Receipts must be a PDF, PNG or JPG file"
```

## US-03 See meal limit problems early (BR-02)

As an employee, I want to know when my meals are over the daily limit so that I can explain or fix it before my manager sees it.

```gherkin
Scenario: Two meals on one day go over the limit together
  Given an employee in Halifax has a draft claim
  And the claim has a $35.00 "Meals" expense
  And the claim has a $30.00 "Meals" expense
  When the employee checks the claim
  Then the "Daily meal limit" result is "warn"

Scenario: Meals exactly on the limit pass
  Given an employee in Halifax has a draft claim
  And the claim has a $60.00 "Meals" expense
  When the employee checks the claim
  Then the "Daily meal limit" result is "pass"
```

## US-04 Hotel limit depends on the city (BR-02)

As an employee, I want the hotel limit to match the city I stayed in so that Toronto prices are not flagged unfairly.

```gherkin
Scenario Outline: The same price is checked against each city's limit
  Given an employee in Halifax has a draft claim
  And the claim has a 2 night hotel stay in <city> for <amount>
  When the employee checks the claim
  Then the "Hotel nightly limit" result is "<result>"

  Examples:
    | city    | amount  | result |
    | Toronto | $480.00 | pass   |
    | Halifax | $480.00 | warn   |
    | Toronto | $500.02 | warn   |
```

## US-05 Receipts for larger expenses (BR-02, BR-03)

As a finance reviewer, I want receipts on anything over $25 so that the claim can be audited.

```gherkin
Scenario Outline: Receipt is needed only above the limit
  Given an employee in Halifax has a draft claim
  And the claim has a <amount> "Taxi" expense without a receipt
  When the employee checks the claim
  Then the "Receipt required" result is "<result>"

  Examples:
    | amount | result |
    | $25.00 | pass   |
    | $25.01 | block  |
```

## US-06 Alcohol is not covered (BR-02, BR-03)

As a finance reviewer, I want alcohol blocked so that it never reaches an approver.

```gherkin
Scenario: Alcohol cannot be submitted
  Given an employee in Halifax has a draft claim
  And the claim has a $18.00 "Alcohol" expense
  When the employee submits the claim
  Then the request is refused with "Fix the blocked items before submitting"
  And the claim status is "Draft"
```

## US-07 Weekend expenses need a reason (BR-02, BR-03)

As a manager, I want to know why someone spent money on a weekend so that I don't have to ask.

```gherkin
Scenario: Weekend expense without a reason is blocked
  Given an employee in Halifax has a draft claim
  And the claim has a $20.00 "Taxi" expense dated last Saturday
  When the employee checks the claim
  Then the "Weekend reason" result is "block"

Scenario: Weekend expense with a reason passes
  Given an employee in Halifax has a draft claim
  And the claim has a $20.00 "Taxi" expense dated last Saturday because "Trade show"
  When the employee checks the claim
  Then the "Weekend reason" result is "pass"
```

## US-08 Mileage is paid at a set rate (BR-02, BR-03)

As a finance reviewer, I want mileage checked against the rate so that nobody has to use a calculator.

```gherkin
Scenario Outline: Amount is checked against distance
  Given an employee in Halifax has a draft claim
  And the claim has a 100 km drive for <amount>
  When the employee checks the claim
  Then the "Mileage rate" result is "<result>"

  Examples:
    | amount | result |
    | $70.00 | pass   |
    | $70.01 | block  |
```

## US-09 Old expenses are not accepted (BR-02, BR-03)

As a finance reviewer, I want claims within 60 days so that costs land in the right period.

```gherkin
Scenario Outline: Expense age is checked
  Given an employee in Halifax has a draft claim
  And the claim has a $20.00 "Taxi" expense dated <days> days ago
  When the employee checks the claim
  Then the "Submission window" result is "<result>"

  Examples:
    | days | result |
    | 60   | pass   |
    | 61   | block  |
```

## US-10 Spot possible duplicates (BR-02)

As a manager, I want repeated expenses flagged so that we don't pay twice.

```gherkin
Scenario: Same expense on a second claim is flagged
  Given an employee in Halifax has already submitted a $42.00 "Taxi" expense
  And the employee starts another claim
  And the claim has a $42.00 "Taxi" expense
  When the employee checks the claim
  Then the "Possible duplicate" result is "warn"
```

## US-11 Submit a claim (BR-03)

As an employee, I want to submit a claim that only has warnings so that my manager can decide on it.

```gherkin
Scenario: Warnings do not stop a claim
  Given an employee in Halifax has a draft claim
  And the claim has a $75.00 "Meals" expense
  When the employee submits the claim
  Then the claim status is "Submitted"
```

## US-12 Manager approval (BR-04)

As a manager, I want to approve my team's claims so that finance only sees claims I agree with.

```gherkin
Scenario: Manager approval passes the claim to finance
  Given a $120.00 claim is in manager review
  When the manager approves the claim
  Then the claim status is "Finance review"
```

## US-13 Return a claim (BR-06)

As a reviewer, I want to send a claim back with a comment so that the employee can fix it.

```gherkin
Scenario: Returned claim can be fixed and sent again
  Given a $120.00 claim is in manager review
  When the manager returns the claim with "Wrong date on the taxi"
  Then the claim status is "Returned"
  When the employee submits the claim
  Then the claim status is "Submitted"

Scenario: A comment is required
  Given a $120.00 claim is in manager review
  When the manager returns the claim with ""
  Then the request is refused with "Add a comment so the employee knows why"
```

## US-14 Reject a claim (BR-06)

As a reviewer, I want to reject a claim for good so that it cannot come back.

```gherkin
Scenario: Rejected claim is final
  Given a $120.00 claim is in finance review
  When finance rejects the claim with "Personal purchase"
  Then the claim status is "Rejected"
  When the employee submits the claim
  Then the request is refused with "A rejected claim cannot be submitted"
```

## US-15 Second approval for large claims (BR-05)

As a finance lead, I want two people to approve large claims so that one person cannot release a big payment alone.

```gherkin
Scenario Outline: Only claims over the limit need a second approver
  Given a <amount> claim is in finance review
  When finance approves the claim
  Then the claim status is "<status>"

  Examples:
    | amount    | status        |
    | $2,000.00 | Approved      |
    | $2,000.01 | Second review |

Scenario: The same person cannot approve twice
  Given a $2,500.00 claim is in finance review
  When finance approves the claim
  And finance approves the claim
  Then the request is refused with "You can't do this on this claim"
  When a second finance reviewer approves the claim
  Then the claim status is "Approved"
```

## US-16 Keep duties separate (BR-07)

As an auditor, I want access limited by role so that nobody can approve their own money.

```gherkin
Scenario: Finance cannot approve their own claim
  Given a finance reviewer has their own $80.00 claim in finance review
  When finance approves the claim
  Then the request is refused with "You can't do this on this claim"

Scenario: Employees cannot see each other's claims
  Given a $120.00 claim is in manager review
  When another employee opens the claim
  Then the request is refused with "Claim not found"
```

## US-17 See the history (BR-08)

As an auditor, I want every status change recorded so that I can see who did what.

```gherkin
Scenario: Each change is in the audit log
  Given a $120.00 claim is in manager review
  When the manager returns the claim with "Missing hotel bill"
  Then the last audit entry is from "Manager review" to "Returned" by the manager with "Missing hotel bill"
```

## US-18 Edit policy rules (BR-09)

As an admin, I want to change a limit myself so that policy updates don't wait for a developer.

```gherkin
Scenario: New limit applies straight away
  Given an employee in Halifax has a draft claim
  And the claim has a $75.00 "Meals" expense
  When the admin sets the daily meal limit to $80
  And the employee checks the claim
  Then the "Daily meal limit" result is "pass"

Scenario: Only admin can change rules
  When the manager sets the daily meal limit to $500
  Then the request is refused with "You don't have access to this"
```

## US-19 Export to accounting (BR-10, BR-11)

As a finance reviewer, I want approved claims as journal lines so that I don't have to retype them.

```gherkin
Scenario: Export balances and marks claims as exported
  Given a $120.00 claim has been approved
  When finance runs the export
  Then the journal debits equal the credits
  And the claim status is "Exported"

Scenario: A claim is exported only once
  Given a $120.00 claim has been approved
  When finance runs the export
  And finance runs the export
  Then the request is refused with "There are no approved claims to export"
```

## US-20 Reports (BR-12)

As a finance lead, I want to see slow claims and common problems so that I know what to fix.

```gherkin
Scenario: Claims waiting too long are listed
  Given a $120.00 claim is in finance review
  And the claim has been waiting for 6 days
  When finance opens the reports
  Then the claim is listed as waiting too long
```
