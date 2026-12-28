# Day 4 — StrongDM and "no human code review"

## What I learnt

Holdout scenarios would catch status-filter behaviour failures.
But generic UI and security holes are separate issues, and
neither is fixed by the other passing. A generic-looking filter
can pass all three checks because the agent has no taste rule
to check against, and a security hole can pass because the
checks do not include security rules.

To catch them I need specific rules in the spec:

- Do not use sparkle icons on every card (agents overuse
  purple and sparkle icons)
- Reject script/code in task-title input; alphanumeric only
- Empty-input blocking is validation, not security

## Judge model = moved problem

If the judge is another AI, I have just moved my Day 1 problem,
not escaped it. The judge also does not know what is correct.
What makes it honest is a definite expected result judged
outside the AI pair: human-written test cases that pass/fail.

Tests should be owned by the developer, not the agent. If the
same agent writes code and tests, it writes tests that pass.
Owning them means I control what should pass/fail; if it passes
but is wrong, that is human error in my definition of correct.
The cost: I must add/update tests on every feature change,
e.g. a new "blocked" status needs a new test or it will only
show under All. UI libraries (e.g. Playwright + screenshots)
can run checks, but I still own the assertions.

Filter checks: a specific status shows only that status;
All shows every status, hiding nothing.

## Cost

Spending heavily and still needing five to ten tries for one
task is gambling. I would pay for human-led/light work like
changing an auth flow, never for dark-safe small tasks.
"It works in one go" is not enough — the bar is human-written
tests passing, e.g. no unknown/unauthorised user can log in.

## One line worth posting

AI judging AI just moves the trust problem. Human-owned tests
are what make it honest.
