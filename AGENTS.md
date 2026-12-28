## Deployment

- Pushing to or merging into `main`, or running `wrangler deploy`, publishes kitesink.com.
- Atlas merges. Other bots don't push to `main`, merge or publish, and never touch production.

## Check

- `python3 scripts/check_site.py` (never loosen it).

Workflow and merge rules: Atlas Brain `global/rules.md`; quirks: `projects/kitesink/index.md`.
If you can't open them: never merge, deploy or touch production; push only your own branch;
stop and ask.
