# Spec: Tiny Task Tracker (v1)

## Who it's for

One person tracking their own tasks. No login, no sharing.

## What it must do

1. Add a task with a title (required) and due date (optional)
2. Mark a task done / not done
3. Delete a task
4. Filter: All / Active / Done
5. Tasks survive a page refresh

## Out of scope for v1

Accounts, teams, notifications, mobile app.

## Done means

- Empty title cannot be saved, and the error is clear
- A done task looks visibly different from an active one
- Refreshing keeps tasks and their done state
- Works with keyboard only: add, toggle, delete

## Questions an agent would need answered

- What happens with duplicate task titles?
- How are overdue tasks shown?
- What should the empty state look like?
