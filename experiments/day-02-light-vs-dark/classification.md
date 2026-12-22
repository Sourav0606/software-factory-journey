# Day 2 — Light vs dark factory classification

| Task                             | Decision                         | Why                                                      |
| -------------------------------- | -------------------------------- | -------------------------------------------------------- |
| Fixing lint/type errors          | Dark-safe                        | Machine can verify, low risk, easy to undo               |
| Copy/text change                 | Dark-safe if meaning is approved | Low risk, but new copy needs human tone check            |
| Adding a filter to a list screen | Light-only                       | Agent can build it, human should review behaviour and UI |
| Changing an auth/KYC form flow   | Human-led                        | High security risk; "it works" is not enough             |
| New design-system component      | Light-only                       | Taste and consistency matter; AI UI can look generic     |

## What would earn a light task the dark?

A list filter could run dark if strong tests covered filtering,
empty states, URL state, and keyboard access — so a machine could
verify it cheaply and honestly.
