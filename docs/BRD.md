# Business Requirements Document: ClaimCheck

Author: Vraj Patel | Version 1.0

## 1. Background

Northlane Supply is a fictional company with three departments (Sales, Operations, Finance) and two offices (Halifax and Toronto). Employees pay for travel and small purchases themselves and claim the money back.

Today they fill in a spreadsheet, staple receipts to a printout and email it to their manager. The company has four problems with this:

- Policy breaches are found late, usually by finance, after a manager has already approved.
- Nobody can say where a claim is without searching email.
- Finance retypes every approved claim into the accounting system.
- There is no reliable record of who approved what.

## 2. Objectives

1. Tell employees about policy problems before they submit.
2. Give every claim one visible status and a full history.
3. Remove the retyping by exporting approved claims in a format accounting can import.

## 3. Scope

**In scope:** claim entry, receipt upload, policy checks, manager and finance approval, second approval for large claims, audit log, rule editing, journal export, reports.

**Out of scope:** paying employees, corporate cards, foreign currency, splitting HST out of the expense, reading receipts automatically, single sign-on, email notifications.

## 4. Stakeholders

| Stakeholder | Interest |
|---|---|
| Employees | Get paid back quickly, know the rules up front |
| Managers | Approve in minutes, see policy flags without checking the policy document |
| Finance | Fewer bad claims, no retyping, books that balance |
| Admin | Change a limit without asking a developer |
| Auditors | See who approved each claim and when |

## 5. Business requirements

| ID | Requirement | Priority |
|---|---|---|
| BR-01 | Employees can create a claim with one or more expense lines and attach receipts | Must |
| BR-02 | Each expense is checked against company policy and the employee sees the result before submitting | Must |
| BR-03 | A claim with a blocking policy problem cannot be submitted. A claim with only warnings can | Must |
| BR-04 | A claim is approved by the employee's manager and then by finance | Must |
| BR-05 | A claim over $2,000 needs a second finance approver who is a different person | Must |
| BR-06 | A reviewer can return or reject a claim and must say why | Must |
| BR-07 | Nobody can approve their own claim, and people only see claims relevant to their role | Must |
| BR-08 | Every status change records who, when, the old status, the new status and the comment | Must |
| BR-09 | Admin can change policy rules without a code change | Must |
| BR-10 | Approved claims export as a balanced journal with GL codes and cost centres | Must |
| BR-11 | A claim can be exported only once | Must |
| BR-12 | Finance can report on spend, approval time, common policy flags and claims waiting too long | Should |

## 6. Policy rules at launch

| Rule | Limit | Result when broken |
|---|---|---|
| Daily meal limit | $60 per day | Warn |
| Hotel nightly limit | $250 in Toronto, $200 in Halifax | Warn |
| Receipt required | Any expense over $25, except mileage | Block |
| No alcohol | Alcohol category | Block |
| Weekend reason | Saturday and Sunday expenses need a reason | Block |
| Mileage rate | $0.70 per km | Block |
| Submission window | 60 days from the expense date | Block |
| Possible duplicate | Same date, category and amount on another claim | Warn |

Limits that a manager might reasonably allow (a client dinner, a sold-out hotel) are warnings. Rules with no good exception are blocks.

## 7. Assumptions

- Every employee has one manager and one cost centre.
- All amounts are in Canadian dollars and include tax.
- The accounting system can import a CSV of journal lines.
- Weekends are Saturday and Sunday. Public holidays are treated as normal days.

## 8. Finance terms

- **GL code (general ledger code):** the number of an account in the company's books. Meals and hotels each have their own, so spending can be added up by type.
- **Cost centre:** a code for the team that pays for something. It answers "whose budget is this?"
- **Journal entry:** a record in the books. Each one has debits and credits, and the two sides must be equal.
- **Employee payable:** the account that holds what the company owes its employees.
