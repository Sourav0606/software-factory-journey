# Scenarios

1. Happy path — Given active and done tasks, when I choose
   Active, then I see only active tasks. [machine-checkable]
2. No match — Given no done tasks, when I choose Done, then I
   see a helpful empty state, not a blank screen. [both]
3. Reload — Given the filter is in the URL, when I reload,
   then the same filter stays selected. [machine-checkable]
4. Invalid URL — Given an invalid filter value in the URL,
   then it falls back to All without crashing. [machine-checkable]
5. Keyboard — Given no mouse, then I can change filters with
   Tab/Enter/Space and always see focus. [both]
6. Long titles — Given a very long title, then it wraps without
   breaking layout or hiding controls. [both]
