I'm learning about agentic software factories — 1 hour a day, documenting what I learn as I go.
This week, I wrote a spec for a small task tracker app: filter tasks by status (All / Active / Done), duplicate titles allowed, overdue tasks highlighted, delete with undo, fully keyboard usable. Then I let an AI agent build it from that spec alone.
It finished in 1 minute 58 seconds, in one run, without asking me a single question.
Most of my checks passed. The UI it created was very basic — clean, but plain and standard-looking, nothing distinctive. The one failure was small: a delete toast stayed on screen longer than 3 seconds.
Not because the agent disobeyed my spec — because I never specified the fade time. So it chose a default for me.
That was my Week 1 lesson:
An unspecified detail is a decision the agent makes for you.
The hard part is not getting AI to build it. It is trusting the result when AI also verifies it. "It works" is not the same as "it is secure."
I am documenting this journey on GitHub as I go.
