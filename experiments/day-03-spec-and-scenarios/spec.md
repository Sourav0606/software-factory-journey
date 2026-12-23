# Task tracker — status filter spec

## Goal

Let one user filter tasks by status so a long list stays usable.

## Behaviour

- Filter options: All / Active / Done
- Switching filters never loses or duplicates a task
- Duplicate titles are allowed
- Overdue active tasks are highlighted
- Delete offers an undo option instead of a confirm dialog

## Constraints

- Reuse design-system components and tokens
- No new dependencies
- Fully usable with keyboard only

## Non-goals

- No accounts, teams, sharing, or notifications
- No sorting or search in this version
