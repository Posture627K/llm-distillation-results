[中文](CONTRIBUTING.md) · **English**

# Submit an experiment

[Batch submission](#submit-json-in-batches) · [Web upload](#web-upload) · [Optional form and validator](https://posture627k.github.io/llm-distillation-results/submit.html?lang=en) · [Paired template](templates/paired.json) · [Single-run template](templates/single.json) · [Explore results](https://posture627k.github.io/llm-distillation-results/?lang=en)

## Prepare your data

1. **Check what you can share.** Only submit aggregate measurements and public methodological details. Remove personal information, patient material, original questions, individual answers, internal paths, credentials and restricted content. Public branches, forks and pull requests expose files before review.
2. **Prepare the files.** Export one JSON file per record following the [paired](templates/paired.json) or [single-run](templates/single.json) template. Replace all fictional values. Upload existing compliant files directly or use the [optional form](https://posture627k.github.io/llm-distillation-results/submit.html?lang=en) to enter, import, check, preview and download results locally.

## Submit JSON in batches

After accepting the invitation, install Node.js 24, Git and the GitHub CLI (`gh`) on your computer. Sign in as `ant-Zhang`, clone the repository and enter its root directory. Skip login or cloning if you have already completed those steps.

```sh
gh auth login --hostname github.com
git clone https://github.com/Posture627K/llm-distillation-results.git
cd llm-distillation-results
```

Stay on your local `main` branch. You can submit without switching branches, staging files or filling out a form. Replace the sample path with the actual one and run this command once per batch.

```sh
node scripts/submit-results.mjs /path/to/results/*.json
```

The script uses your own `gh` login to submit to `results/ant-Zhang/` on the dedicated `ant-Zhang-results` branch and open or reuse a pull request against `main` in your name. Set `author` to `ant-Zhang`. The script preserves compliant filenames and generates other names from `author`, `name`, `panel` and `date`.

| Task | Command |
| --- | --- |
| Validate locally without uploading | `node scripts/submit-results.mjs --check /path/to/results` |
| Submit JSON files from a directory | `node scripts/submit-results.mjs /path/to/results` |
| Submit specific files | `node scripts/submit-results.mjs /path/to/paired.json /path/to/single.json` |
| Confirm a correction to an existing filename | `node scripts/submit-results.mjs --update /path/to/corrected.json` |

Check the target filename before using `--update` and apply it only to intentional corrections. Give a separate run a distinct method name and filename.

## Web upload

1. Accept the invitation as `ant-Zhang`. Check attribution and name each JSON file according to the rules below before uploading in the browser.
2. Open the [dedicated upload page](https://github.com/Posture627K/llm-distillation-results/upload/ant-Zhang-results/results/ant-Zhang). Drag one or more JSON files into `results/ant-Zhang/`, choose to commit directly to `ant-Zhang-results` and click **Commit changes**.
3. **For the first batch and after each merge**, open the [branch comparison](https://github.com/Posture627K/llm-distillation-results/compare/main...ant-Zhang-results?expand=1) as `ant-Zhang`, confirm that the base is `main`, click **Create pull request** and submit it. If a pull request is already open for the branch, the upload updates it automatically. Reuse the same branch for future batches.

## Without a registered branch

Create a branch from `main`. Without write access, [fork the repository](https://github.com/Posture627K/llm-distillation-results/fork) and work in your fork. Use **Sync fork** first if you already have one. In `results/your-username/`, select **Add file → Upload files**. To create your folder, open `results/`, select **Add file → Create new file**, enter `your-username/filename.json` and paste the JSON.

Select **Compare & pull request**, or **Contribute → Open pull request** from your fork. Target the `main` branch of `Posture627K/llm-distillation-results`. Name the model, method and dataset. Explain the sample coverage and limitations.

## Follow the review

The publishing workflow automatically syncs the fixed branch when it has no pending changes. If an open PR falls behind `main`, choose **Update branch** on the PR and rerun the command. Resolve conflicts first. You can retry after a network interruption. The script skips identical files.

If a check fails, see [Actions](https://github.com/Posture627K/llm-distillation-results/actions) and correct the files on the same branch. Once checks pass, conflicts are resolved and [Posture627K](https://github.com/Posture627K) approves, the results merge and publish automatically. Search the site for `@ant-Zhang` to verify this account's attribution and data.

## Files and corrections

Save one UTF-8 JSON object per run, up to 64 KiB. Separate datasets, model versions, inference settings and independent repetitions into different files. Use a descriptive research question for the study and identify the model and method in the experiment name. Include the seed or run condition to distinguish repeats.

Use `GitHubUsername_method_dataset_YYYY-MM-DD.json`. The folder name, filename prefix and `author` must match the pull request author's GitHub username exactly, including case. Only `ant-Zhang` may submit on `ant-Zhang-results`. Match the date in `date`. The middle part can contain letters, numbers, dots, underscores and hyphens. An example path is `results/ant-Zhang/ant-Zhang_Qwen-medical-short-answer-distillation_MedQA_2026-12-28.json`.

Only add or edit regular JSON files directly in your folder. Do not delete or move files, nest folders, or change anyone else's data, the archive, site or workflows. GitHub grants collaborators repository-wide write access. Submission checks enforce these limits before merging into `main`.

To correct a result, edit your original file and describe the previous value, new value and reason in the commit message or pull request. Contact the maintainer if a date or username correction requires a rename. The validator detects duplicates by author, date, study, name, model, panel, scope and reference.

## Evaluation types

| Field | Paired comparison | Single run |
| --- | --- | --- |
| `paired` | `true` | `false` |
| `value` | Experimental measurements | Experimental measurements |
| `base` | Baseline measurements on the same questions | `null` |
| `ref` | Baseline name and version | Empty string `""` |
| Display | Measurements and available relative changes | Measurements only, with a dash for unavailable comparisons |

A paired comparison requires the same questions, scoring rules and comparable conditions. If samples partially overlap, recompute both sets of metrics on the intersection. Report the original sizes and overlap. If you cannot confirm alignment, submit a single run.

## Field reference

Keep all keys. Use plain text with no leading or trailing spaces. Only `note` and the single-run `ref` can be empty. Do not add custom or duplicate keys. **The English form writes the same canonical category, status and timing values as the Chinese form.** You may write your own descriptions in English or Chinese.

| Field | What to provide |
| --- | --- |
| `author` | Use the pull request author's GitHub username, such as `ant-Zhang`. Omit `@`, links and full names. |
| `date` | Evaluation date in Beijing time, formatted as `YYYY-MM-DD`. |
| `study`, `name` | Research question and method name, up to 100 characters each. |
| `model` | Model, size and version or checkpoint, up to 120 characters. |
| `cat` | Select the research category in the form. The full list is in `categories` in [archive.json](archive.json). |
| `panel` | Select the evaluation split. The form uses the keys in `panels`, plus `其他题集` for other datasets. |
| `scope` | Dataset version, split, sampling, deduplication and coverage, up to 200 characters. |
| `status` | Completed (`已完成`) or interim (`阶段结果`). For interim results, report how many questions were scored, the target size and cutoff time. |
| `description` | Method, key training or inference parameters and steps to reproduce the evaluation, up to 2,000 characters. |
| `hardware` | Device type and count, runtime, precision, concurrency and decoding settings. |
| `scoring` | Answer extraction, correctness criteria, numeric tolerances and handling of truncated or invalid responses. |
| `timing` | End-to-end request (`整答`), generation only (`仅计生成`) or untimed (`未计时`). Exclude training, loading, queuing and warm-up. Untimed records must have null mean and P95. |
| `limit`, `note` | Limitations and additional context. Use `""` for an empty note, up to 1,000 characters otherwise. |

### Measurements in `value` and `base`

Use JSON numbers without units, grouping separators or percent signs. Enter `null` for optional metrics you did not measure. Reserve `0` for a measured zero.

| Field | Unit and constraints |
| --- | --- |
| `n` | Positive integer number of scored questions. Both paired runs must have equal counts. |
| `correct` | Integer from 0 through `n`. |
| `mean` | Mean seconds per question. Required and positive for timed records. Divide milliseconds by 1,000. |
| `p95` | Positive seconds or `null`. Sort latencies and take the item at one-based position ⌈0.95 × n⌉. |
| `tokens` | Mean generated tokens per question, excluding input. Nonnegative number or `null`. |
| `truncated`, `invalid` | Truncated and invalid response counts, each an integer from 0 through `n` or `null`. |

In the fictional paired example, 85 correct answers out of 100 versus 80 yield a gain of **5 percentage points**, or **6.25% relative**. Mean latency falls from 3.6 to 1.2 seconds, a **3× speedup**. A zero baseline accuracy makes the relative change undefined.

## Optional checks and review

From the repository root, use Node.js 24 without additional packages.

```sh
node scripts/build.mjs --check
node scripts/build.mjs
```

Append a file path to `--check` to check one submission. The full directory check also detects duplicates. Leave generated files in `dist/` out of version control.

Maintainers should check authorship, permission to publish, sample alignment, metrics, units and scoring conditions. Review all changed files. Automated checks can compare accounts, paths, formats and some measurements. They cannot establish data provenance, confirm sample alignment or identify every privacy issue.

Sync the branch with the latest `main`, resolve all conversations and wait for `results/ownership-and-format` to pass. Posture627K can then select **Files changed → Review changes → Approve → Submit review**. The workflow rechecks the approved commit, merges it and starts deployment. New commits require a fresh approval. Verify [deployment](https://github.com/Posture627K/llm-distillation-results/actions). Open pull requests do not update the live site.
