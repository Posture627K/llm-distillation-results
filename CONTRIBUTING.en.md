[中文](CONTRIBUTING.md) · **English**

# Submit an experiment

[Open the form](https://posture627k.github.io/llm-distillation-results/submit.html?lang=en) · [Paired template](templates/paired.json) · [Single-run template](templates/single.json) · [Explore results](https://posture627k.github.io/llm-distillation-results/?lang=en)

## Your first submission

1. **Check what you can share.** Only submit aggregate measurements and public methodological details. Remove personal information, patient material, original questions, individual answers, internal paths, credentials and restricted content. Public branches, forks and pull requests expose files before review.
2. **Enter the raw counts.** The form previews and validates data locally. Download the JSON and review it before uploading. You can also edit a template and import it for validation. Replace every fictional value with a real measurement.
3. **Create a branch.** After accepting your invitation, create and switch to a branch from `main` in this repository. Without write access, [fork the repository](https://github.com/Posture627K/llm-distillation-results/fork) and work in your fork. Use **Sync fork** first if you already have one.
4. **Upload to your folder.** For example, on the new branch, `ant-Zhang` opens `results/ant-Zhang/`, selects **Add file → Upload files** and commits the downloaded JSON. If your folder does not exist yet, open `results/`, select **Add file → Create new file**, enter `your-username/filename.json` and paste the JSON from the form.
5. **Propose the change.** Select **Compare & pull request**, or **Contribute → Open pull request** from your fork. Target the `main` branch of `Posture627K/llm-distillation-results`. Name the model, method and dataset. Explain the sample coverage and limitations.
6. **Check the outcome.** Check your pull request for errors and fix them on the same branch. If changes conflict, sync with the latest `main` and resolve the conflicts. Once checks pass and [Posture627K](https://github.com/Posture627K) approves, the results merge and publish automatically. Search the site for `@your-username` to confirm attribution and results.

## Files and corrections

Save one UTF-8 JSON object per run, up to 64 KiB. Separate datasets, model versions, inference settings and independent repetitions into different files. Use a descriptive research question for the study and identify the model and method in the experiment name. Include the seed or run condition to distinguish repeats.

The form suggests `GitHubUsername_method_dataset_YYYY-MM-DD.json`. The folder name, filename prefix and `author` must match the pull request author's GitHub username exactly, including case. Match the date in `date`. The middle part can contain letters, numbers, dots, underscores and hyphens. An example path is `results/ant-Zhang/ant-Zhang_Qwen-medical-short-answer-distillation_MedQA_2026-12-28.json`.

Only add or edit regular JSON files directly in your folder. Do not delete or move files, nest folders, or change anyone else's data, the archive, site or workflows. GitHub grants collaborators repository-wide write access. Submission checks enforce these limits before merging into `main`.

To correct a result, edit your original file and describe the previous value, new value and reason in the pull request. Contact the maintainer if a date or username correction requires a rename. The validator detects duplicates by author, date, study, name, model, panel, scope and reference.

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
| `author` | The GitHub username of the person opening the pull request, without `@`, links or full names. Submit from your own account. |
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
