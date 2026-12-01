First of all, why am I posting this here instead of in a GitHub issue or something similar? I don’t know. Let’s just say it’s temporary.

# Current

TODO: Add files parsed and size telemetry

TODO: Add memory consumption telemetry

# Next

Prioritize stuff here

# Backlog

TODO: Frontmatter tags parsing / filtering: for example to exclude `draft` and `archived` documents

TODO: Size guardrails: Report per-folder word counts and warn if the snapshot approaches Gemini Notebook's
      500,000-word per-source limit. This could be configurable by arg option.

TODO: Add ability to make snapshot of only one section (top level directory or directories) in separate file/files

TODO: Add runtime validation library (Zod or TypeBox)

TODO: Let the default output file contain date, time and commit SHA

TODO: Configure hard stop when words count and/or size exceeds limits

TODO: Idea: How about some configuration next to or inside Wiki so that the tool can group docs into multiple files

TODO: Sorting could work in two modes: lexicographical or numeric-aware (where file-10 actually sorts after file-2)

TODO: FIX: When recursive file discovery encounters unreachable path it says that the path does not exist. Maybe it should just skip and report such problematic paths

the further into the forest, the more trees, it seems...

# Done

DONE: Add execution time telemetry

DONE: Add recursive Wiki Markdown file discovery and deterministic sorting

DONE: Script should output date, time and commit SHA

DONE: Composing final output