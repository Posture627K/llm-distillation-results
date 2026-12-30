[中文](README.md) · **English**

# Language model distillation and inference efficiency

[Explore experiments](https://posture627k.github.io/llm-distillation-results/?lang=en) · **[Submit JSON in one command](CONTRIBUTING.en.md#submit-json-in-batches)** · [Optional form](https://posture627k.github.io/llm-distillation-results/submit.html?lang=en) · [Contribution guide](CONTRIBUTING.en.md) · [Download the dataset](https://posture627k.github.io/llm-distillation-results/实验数据.json)

Compare accuracy, response length and latency across experiments with Huatuo, Qwen and Fin-R1. Tasks include medical multiple-choice questions, cross-domain benchmarks and short-answer financial questions.

## Submit experiment results

Export JSON using the templates below, with one file per method, dataset and run. You can also use the [optional form](https://posture627k.github.io/llm-distillation-results/submit.html?lang=en) to enter, preview or check results. The platform calculates accuracy and other derived metrics.

**After accepting the invitation and completing [initial setup](CONTRIBUTING.en.md#submit-json-in-batches), `ant-Zhang`** can run this command from the repository root. Replace the sample path with the actual one.

```sh
node scripts/submit-results.mjs /path/to/results/*.json
```

The script uses your own GitHub login to submit files to `results/ant-Zhang/` on `ant-Zhang-results` and open or reuse a pull request. Pass file paths or a directory. Use `--check` for local validation only and `--update` to confirm corrections to existing filenames.

**For web uploads**, use the [dedicated upload page](https://github.com/Posture627K/llm-distillation-results/upload/ant-Zhang-results/results/ant-Zhang) and commit directly to `ant-Zhang-results`. For the first batch and after each merge, sign in as `ant-Zhang`, open the [branch comparison](https://github.com/Posture627K/llm-distillation-results/compare/main...ant-Zhang-results?expand=1) and click **Create pull request**. An existing open pull request updates automatically.

Other contributors can create a branch or [fork the repository](https://github.com/Posture627K/llm-distillation-results/fork) and open a pull request against `main`. Only add or correct your own JSON in `results/your-username/`. The folder name, filename prefix and `author` must match the pull request author's username exactly, including case.

Once checks pass, conflicts are resolved and [Posture627K](https://github.com/Posture627K) approves, the results merge into `main` automatically and the site and dataset update.

**Files on public branches, in forks and in pull requests are visible to everyone before review.** Check permissions and remove sensitive content before uploading.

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

**[Full Fin-R1 finance evaluation](https://posture627k.github.io/llm-distillation-results/?lang=en&study=Fin-R1%20金融短答四种自蒸馏同题对照)** was scored on December 30, 2026. Each of four self-distilled models is paired with the original model on identical inputs. The original and online models reuse responses completed on December 28.

| Fin-R1 version | Originals correct / 3,585 | Accuracy on originals | Mean seconds per original | Single-table rewrites correct / 999 |
| --- | ---: | ---: | ---: | ---: |
| Original | 582 | 16.23% | 22.988 | 2 |
| Online self-distillation | 1,533 | 42.76% | 12.766 | 4 |
| Long-to-short self-distillation | 1,465 | 40.86% | 12.343 | 43 |
| Independent retry self-distillation | 1,649 | 46.00% | 0.840 | 6 |
| Answer-guided self-distillation | 1,652 | 46.08% | 0.843 | 7 |

The original set contains 158 multiple-choice questions, 999 multi-table calculations and 2,428 short-answer questions on financial texts. Each single-table rewrite corresponds to one multi-table original and is scored separately. The full results include the interim sample. Select a method to see task scores, timing and format review details.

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
