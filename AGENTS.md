# Local review artifacts

Keep production assets, source, hand-authored game data and required test fixtures in Git. Prefer a shared production asset for development previews.

Keep implementation reports lightweight. Put new generated screenshots, recordings, traces and raw simulations under `artifacts/<feature>/`, with subdirectories such as `screenshots/`, `recordings/` and `simulations/`. Keep the generator, command, seed and a small results summary in version control. Link locally retained media as optional review evidence. Existing reports may link to historical outputs kept at their original local paths.

Before adding a binary, verify that gameplay or a meaningful regression test requires it. Identify large new binaries in the completion report. Run `python scripts/repo-size.py` from the checkout for a read-only size and duplicate inventory. Preserve local files when removing generated material from the Git index.
