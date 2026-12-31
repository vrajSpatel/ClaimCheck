# Process map

## Current process (email and paper)

```mermaid
flowchart LR
  subgraph Employee
    A[Fill in spreadsheet] --> B[Staple receipts]
    B --> C[Email to manager]
    J[Fix and resend]
  end
  subgraph Manager
    D{Looks fine?}
  end
  subgraph Finance
    E[Check against policy document] --> F{Problem?}
    G[Retype into accounting system]
    H[File paper copy]
  end
  C --> D
  D -- No --> J
  D -- Yes --> E
  F -- Yes, email back --> J
  F -- No --> G --> H
  J --> C
```

Where it goes wrong:

1. Policy is first checked at step E, after the manager has approved. A mistake sends the claim back to the start.
2. The status lives in email threads.
3. Retyping (step G) causes errors and takes finance time.

## Future process (ClaimCheck)

```mermaid
flowchart LR
  subgraph Employee
    A[Add expenses and receipts] --> B{Policy check}
    B -- Block --> A
    B -- Pass or warn --> C[Submit]
  end
  subgraph Manager
    D[Start review] --> E{Decision}
  end
  subgraph Finance
    F{Decision}
    G{Over $2,000?}
    H{Second approver}
    I[Approved]
    J[Export journal]
  end
  subgraph Admin
    K[Edit policy rules]
  end
  C --> D
  E -- Approve --> F
  F -- Approve --> G
  G -- Yes --> H
  G -- No --> I
  H -- Approve --> I
  I --> J
  E -- Return --> A
  F -- Return --> A
  H -- Return --> A
  E -- Reject --> X[Rejected]
  F -- Reject --> X
  H -- Reject --> X
  K -.-> B
```

## What changes

| Step | Before | After |
|---|---|---|
| Policy check | Finance, after approval | Automatic, before submission |
| Status | Search email | One status on the claim |
| Large claims | No extra control | Second finance approver |
| Accounting entry | Retyped by hand | CSV export that must balance |
| History | Email and paper | Audit log on every claim |
