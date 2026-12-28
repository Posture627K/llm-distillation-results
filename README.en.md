[中文](README.md) · **English**

# Language model distillation and inference efficiency

[Explore experiments](https://posture627k.github.io/llm-distillation-results/?lang=en) · **[Submit results](https://posture627k.github.io/llm-distillation-results/submit.html?lang=en)** · [Contribution guide](CONTRIBUTING.en.md) · [Download the dataset](https://posture627k.github.io/llm-distillation-results/实验数据.json)

Compare accuracy, response length and latency across experiments with Huatuo, Qwen and Fin-R1. Tasks include medical multiple-choice questions, cross-domain benchmarks and short-answer financial questions.

## Contribute results

1. Open the [submission form](https://posture627k.github.io/llm-distillation-results/submit.html?lang=en). Enter your GitHub username, model version and measurements. The form calculates accuracy and other derived metrics.
2. Choose a paired comparison if you have a comparable baseline on the same questions. Otherwise, submit a single run. Check the preview and download the JSON. You can import it later to make corrections.
3. After accepting an invitation, create a branch in this repository. Others can [fork the repository](https://github.com/Posture627K/llm-distillation-results/fork) first. Only add or correct your own JSON files under `results/your-username/`. For example, `ant-Zhang` uses [results/ant-Zhang/](results/ant-Zhang/). The folder, filename prefix and `author` must match the pull request author’s GitHub username exactly, including case.
4. Open a pull request against this repository’s `main` branch. Once checks pass, any conflicts are resolved and [Posture627K](https://github.com/Posture627K) approves, the results merge automatically and the site and dataset update.

Use one file per method and dataset. You can do everything in the browser. **Files on public branches, in forks and in pull requests are visible to everyone before review.** Check permissions and remove sensitive content before uploading.

| Evaluation | What to include | Example |
| --- | --- | --- |
| Paired comparison | Counts for both runs on the same questions, comparable timings, and average output tokens when available | [paired.json](templates/paired.json) |
| Single run | Measurements for one run. Use `null` for missing optional values. | [single.json](templates/single.json) |

The examples contain fictional data. The [contribution guide](CONTRIBUTING.en.md) covers fields, units, filenames and corrections.

## Find and compare experiments

- Press `/` to search for a model, dataset, method or `@username`. Filter by author, record type or status.
- Open a record for methodology, attribution and limitations. New submissions also link to the original file and list the environment and scoring rules. Click a username to open the contributor’s GitHub profile.
- Group results by dataset and filter by accuracy, mean latency, P95 latency or output tokens. CSV export follows the active filters and language. Save the [standalone page](https://posture627k.github.io/llm-distillation-results/index.html?lang=en) for offline use.
- The historical comparison view covers the original matched experiments. Each new record has its own baseline when provided. Before comparing authors, check the questions, scores, hardware and timing conventions. Equal sample counts alone cannot establish a match.

## Data coverage

The [original archive](archive.json) contains 56 studies, 226 records and 194 paired comparisons as of December 28, 2026 at 09:15 Beijing time. Fin-R1 scores reflect the 09:04 checkpoint, with 2,256 matched original questions and 583 single-table rewrites reported separately. Medical benchmark results are for model research and system evaluation only.

The [live dataset](https://posture627k.github.io/llm-distillation-results/实验数据.json) combines the archive and accepted submissions. The top-level fields are `items`, `categories`, `panels`, `updated` and `historyUpdated`. Both timestamps use Beijing time. Each record has an `author` and `description`. New records link back to their files through `source`. The JSON retains the original field values and identifiers in both languages.

## Build locally

Run these commands with Node.js 24 and Git from the repository root. No third-party packages are required.

```sh
node scripts/test.mjs
node scripts/test-submission.mjs
node scripts/build.mjs
```

Open `dist/index.html` to browse results and `dist/submit.html` to enter measurements. See [pages](pages/) for the HTML templates, [scripts](scripts/) for validation and build logic, and [locales](locales/) for UI strings and archive translations. New submissions retain the contributor’s own wording. Git ignores the build output.

[GitHub Actions](.github/workflows/) checks file ownership and data format, then deploys the site and dataset after a successful build of the upstream `main` branch. Check [workflow runs](https://github.com/Posture627K/llm-distillation-results/actions) for the filename and field behind a validation error.
