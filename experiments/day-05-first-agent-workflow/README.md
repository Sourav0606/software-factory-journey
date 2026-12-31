# Day 05 — First Agent Workflow (Task Tracker)

Zero-dependency task tracker web app built from
[`../day-03-spec-and-scenarios/spec.md`](../day-03-spec-and-scenarios/spec.md)
and [`../day-03-spec-and-scenarios/scenarios.md`](../day-03-spec-and-scenarios/scenarios.md).

## What's included

- `index.html` — Semantic page shell
- `tokens.css` — Design-system tokens (color, typography, spacing, radii, shadows)
- `components.css` — Reusable component classes (`.ds-card`, `.ds-btn`, `.ds-badge`, `.ds-input`, `.ds-filter-group`, `.ds-task-row`, `.ds-empty-state`, `.ds-toast`)
- `store.js` — Pure state, filtering, URL-sync, overdue, undo, and storage logic
- `app.js` — Keyboard-first UI controller using reusable component builders
- `store.test.js` — Unit tests using Node's built-in `node:test` runner (no dependencies)

## Run locally

ES modules require serving over HTTP (not `file://`):

```bash
python3 -m http.server 8000 --directory experiments/day-05-first-agent-workflow
```

Then open `http://localhost:8000`.

## Run tests

```bash
node --test experiments/day-05-first-agent-workflow/store.test.js
```

# Day 5 — First agent workflow result

Builder: Antigravity (local), from the Day 3 spec only.
Run: 1 minute 58 seconds, one run, no questions asked.

Checked against private pass/fail checks written before the
build (kept out of this public repo). Filters, duplicate
titles, delete + undo, toasts, overdue highlight,
keyboard-only use, and script-like title rendering passed.
Delete-toast timing failed my 3-second check because the
fade time was never specified — the agent chose a default.
UI: clean but plain/standard, no sparkle markers.

Lesson: unspecified details become agent decisions. Ask
during planning, then write the answer into the spec.
Commit message: Day 5: first agent workflow — build checked against the spec
