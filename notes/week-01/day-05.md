# Day 5 — My first tiny agent workflow

## What I tried

Antigravity built the task tracker from my Day 3 spec in one
run: 1 minute 58 seconds, no questions asked. I checked it
against private pass/fail checks I wrote before the build.

## What passed

- Filters: All shows everything, Active only active,
  Done only done
- Duplicate titles: both kept, neither overwritten
- Delete + undo, create/status-change toasts
- Overdue highlight and keyboard-only use
- Script-like title: accepted as plain text, nothing executed

## What failed / surprised me

The delete toast stayed longer than my 3-second check. That
was not the agent disobeying the spec — the fade time was
never specified, so the agent chose a default for me.
Script handling was also never mentioned in the spec; it
rendered safely, but it did not meet my stricter Day 4 rule
of rejecting script in titles.

The UI is clean but plain and standard-looking — functional,
not distinctive. No sparkle-icon generic markers.

## What I learnt

An unspecified detail is a decision the agent makes for you.
A basic-looking detail can become a major issue, so I cannot
simply rely on any agent. It should ask questions during
planning, before implementing, where a human choice applies
— for example, how long before a toast closes. But the
answer still has to go into the spec and my own checks, or
it will be forgotten like a prompt.

## One line worth posting

The agent built it in under two minutes. The gaps were not
in the code — they were in what I never specified.
