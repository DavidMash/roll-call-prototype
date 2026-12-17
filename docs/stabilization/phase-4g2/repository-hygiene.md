# Repository hygiene

The one pre-cleanup candidate above 5 MB was the **untracked** Phase 4F Chapter recording at `docs/audits/phase-4f/media/chapter-one.webm` (16,322,494 bytes). The initial index had no staged changes. No tracked or proposed file exceeded 25, 50 or 100 MB. Numerous smaller recordings, screenshots and build outputs accounted for most of the proposed tree. The original warning text was unavailable, so its emitting client and threshold could not be confirmed. No active repository hook, file-size configuration, repository attributes file or LFS-managed game asset was found. Git can separately warn about LF/CRLF conversion in this checkout.

## Size measurements

Logical sizes below count bytes in files. The projected tree includes tracked working copies and non-ignored untracked candidates. Its size differs from the incremental compressed pack a remote might request.

| Scope at inspection | Size |
|---|---:|
| Local working directory before changes, excluding Git | 3,360.67 MB |
| HEAD file tree | 43.31 MB |
| Projected tree before cleanup | 61.93 MB |
| Index after untracking, before staging code or reports | 7.34 MB |
| Projected tree including source edits and reports after cleanup | approximately 7.77 MB |
| Previously tracked output removed from index | 35.97 MB |
| Previously untracked output newly excluded | 18.24 MB |

**54.21 MB of generated content** was removed from the candidate tree. Actual working disk usage still includes all the original files. Already-committed blobs remain in history and are normally already present on the remote.

| Largest local directories, including ignored material | MB | Candidate categories before cleanup | MB |
|---|---:|---|---:|
| node_modules | 2,249.48 | Documentation media | 40.72 |
| .wrangler | 765.23 | Generated Worker bundle and source map | 7.06 |
| playwright-report | 274.48 | Application source and assets | 4.36 |
| docs | 44.58 | Documentation scripts and data | 2.96 |
| dist | 8.02 | artifacts | 2.70 |
| dist-worker | 7.06 | work previews | 1.63 |
| src | 4.36 | Application browser tests | 0.94 |
| artifacts | 2.70 | Written documentation | 0.89 |

Within documentation, the largest candidate directories were `docs/audits` (18.18 MB), `docs/kingdoms` (3.33 MB), `docs/flame-ux-audit` (3.24 MB) and `docs/new-player-experience` (2.96 MB). Ten groups of byte-identical review images were identified, including three Merchant captures copied into the 4F audit.

## What stays local

The index contains 347 removals (302 under `docs`, 38 under `artifacts`, four under `work`, three under `dist-worker`). All 347 local files were checked for presence. The previously untracked audit recording and review materials remain in their original locations. The three Worker files were Wrangler-generated dry-run output, including its generated README. The [path manifest](untracked-outputs.txt) lists every removal.

The new **AGENTS.md** directs future review captures and raw simulations into ignored `artifacts/<feature>/` directories and requests disclosure of large new binaries. The ignore rules for historical documentation target known output directories and extensions. Six browser specs now write review captures beneath `artifacts/`. Historical documentation can still open the media in this checkout. A new clone can use the documented generators, seeds and lab instructions.

Production Rive and WebP artwork, test input fixtures, source, Markdown reports, authored prototypes, audit generators and compact CSV evidence stay in Git. The largest remaining production binary is `src/assets/roll_call_dice.riv` (300,669 bytes), followed by `src/assets/encounters/inferno-tier-6.webp` (135,216 bytes). The largest retained audit dataset is `docs/kingdoms/audit/matched.csv` (289,914 bytes). There are no candidate binaries above 5 MB. Relevant test fixtures include the historical pending offer, both Time Machine identities and the Chapter-opening Hunter state.

A candidate filename and common private-key/token signature scan found only environment templates and no matching secret signatures. Cloud runtime state, local databases, dependency caches, traces and test reports stay outside the candidate tree. This bounded check does not establish the provenance of arbitrary data in every historical object.

## Git history and follow-up

Across all local refs, reachable unique blobs totaled **239.16 MB logical** and **65.78 MB stored** by Git's per-object accounting. The object database reported **62.93 MiB loose plus 22.61 MiB packed** including other object types and objects outside that reachable-blob sum. The only historical blob above 5 MB was the same 16.32 MB recording (`fef1ef59378cabf01a0d728f9a6026d12d5c1f58`). It is reachable through local Codex checkpoint history. It was absent from local branches, tags and remote-tracking branches at inspection.

No LFS configuration or history rewrite is warranted by these measurements. No manual cleanup is required. If future branch history gains a materially larger binary, identify the introducing refs and coordinate any storage migration or history rewrite separately. The read-only command `python scripts/repo-size.py` reports working-tree categories, staged large blobs, proposed paths, duplicate binary content and all-ref blob sizes.
