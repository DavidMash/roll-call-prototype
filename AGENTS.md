# Local review artifacts

Keep production assets, source, hand-authored game data and required test fixtures in Git. Prefer a shared production asset for development previews.

Keep implementation reports lightweight. Put new generated screenshots, recordings, traces and raw simulations under `artifacts/<feature>/`, with subdirectories such as `screenshots/`, `recordings/` and `simulations/`. Keep the generator, command, seed and a small results summary in version control. Link locally retained media as optional review evidence. Existing reports may link to historical outputs kept at their original local paths.

Before adding a binary, verify that gameplay or a meaningful regression test requires it. Identify large new binaries in the completion report. Run `python scripts/repo-size.py` from the checkout for a read-only size and duplicate inventory. Preserve local files when removing generated material from the Git index.

# Verification and local resource safety

This policy supersedes earlier instructions requiring comprehensive verification after every subphase. Choose focused regressions for the affected systems. For Phase 5B.7A, prioritize Flame, scoring, competitive battle, persistence and browser regressions alongside TypeScript typechecking and production client and server builds.

Defer the complete application Playwright and Worker suites until a major integration milestone unless a specific regression warrants broader immediate coverage. Preserve all existing tests and assertions. In each completion report, distinguish checks run and their results from checks deferred, why they were deferred and when to revisit them.

Reuse one compatible review server. Record its owner, port and start time. Close temporary servers, Workers, pages and contexts in teardown. Never kill processes by name or port alone. Keep automated Vite servers watch-free where possible.

Run verification workloads sequentially through `python docs/audits/memory-performance/monitor.py <unique-label> <command> [args...]` on Windows. Start with one browser worker and one Vitest worker. Try two Vitest workers only with measured headroom. Stream simulations and logs to ignored files. Capture traces and video selectively. Clean up only resources created by the current workload.

On the audited Windows machine, stop heavy workloads below 8 GiB available RAM or 16 GiB commit headroom, at or above 80% commit or 8,192 distinct high local TCP ports, or above 4 GiB private memory for the monitored process tree. Reassess thresholds on different machines.

During ordinary work, take lightweight snapshots where practical with `python docs/audits/memory-performance/monitor.py <unique-label>` before and after a session and periodically during longer runs. Compare Vite private memory and handles for the same PID and start time, including reused servers outside the workload tree. Check TCP states by owning PID and system-wide TIME_WAIT. Keep evidence local under `artifacts/memory-performance/`. Collect it alongside gameplay work without adding routine stress runs or delaying development. See [the memory audit](docs/audits/memory-performance/README.md) for incident checks.

# Development phase commits

After each successfully completed implementation phase, review the diff and create a descriptive local Git commit for that phase. Stage only intended files. Preserve unrelated changes. Keep separate phases in separate commits. Pushing, merging and deployment require explicit authorization.
