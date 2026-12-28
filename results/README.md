**中文** · [English](#english)

# 实验结果

每条评测结果保存为一份 UTF-8 JSON 文件，可批量上传。只在 `results/your-username/` 下新增或更正自己的 JSON。禁止删除文件或改动其他目录。

1. 按[同题对照](../templates/paired.json)或[单组评测](../templates/single.json)模板准备 JSON。替换全部示例值并核对单位。也可使用[可选表单](https://posture627k.github.io/llm-distillation-results/submit.html?lang=zh)生成或检查文件。
2. **命令行提交。** `ant-Zhang` 接受邀请并完成[首次设置](../CONTRIBUTING.md#批量提交-json)，然后在仓库根目录运行 `node scripts/submit-results.mjs /path/to/results/*.json`。脚本使用本人已登录的 GitHub 账号，把文件提交到 `ant-Zhang-results` 分支的 `results/ant-Zhang/`，自动创建或复用 Pull Request。传入文件或目录均可。加 `--check` 仅在本机检查，更正同名文件需加 `--update`。
3. **网页上传。** 用[专属上传页](https://github.com/Posture627K/llm-distillation-results/upload/ant-Zhang-results/results/ant-Zhang)直接提交到 `ant-Zhang-results`。首次上传或上一批合并后，需以 `ant-Zhang` 身份打开[分支比较页](https://github.com/Posture627K/llm-distillation-results/compare/main...ant-Zhang-results?expand=1)并点击「Create pull request」。已有待审请求会自动更新。
4. 其他人可新建分支或 Fork，向 `main` 手动发起 Pull Request。目录名、文件名前缀和 `author` 必须与请求作者的用户名完全一致，包括大小写。检查通过、没有冲突且 Posture627K 批准后，结果自动合并并发布。

详见[填写规则及审核流程](../CONTRIBUTING.md)。**公开分支和 Pull Request 在审核前就对所有人可见。** 请不要上传原始试题、患者信息、逐条作答、模型权重、内部路径或密钥。

## English

[中文](#实验结果) · **English**

Use one UTF-8 JSON file per run. You can upload several files at once. Only add or edit your own JSON files under `results/your-username/`. Do not delete files or change other folders.

1. Prepare JSON using the [paired](../templates/paired.json) or [single-run](../templates/single.json) template. Verify units and replace all fictional values. The [optional form](https://posture627k.github.io/llm-distillation-results/submit.html?lang=en) can also generate or check files.
2. **Command line.** After accepting the invitation and completing [initial setup](../CONTRIBUTING.en.md#submit-json-in-batches), `ant-Zhang` can run `node scripts/submit-results.mjs /path/to/results/*.json` from the repository root. The script uses your own GitHub login to submit files to `results/ant-Zhang/` on `ant-Zhang-results` and open or reuse a pull request. Pass file paths or a directory. Use `--check` for local validation only and `--update` to confirm corrections to existing filenames.
3. **Web upload.** Use the [upload page](https://github.com/Posture627K/llm-distillation-results/upload/ant-Zhang-results/results/ant-Zhang) to commit directly to `ant-Zhang-results`. For the first batch and after each merge, open the [branch comparison](https://github.com/Posture627K/llm-distillation-results/compare/main...ant-Zhang-results?expand=1) as `ant-Zhang` and click **Create pull request**. An existing open pull request updates automatically.
4. Others can create a branch or fork and open a pull request against `main` manually. The folder, filename prefix and `author` must match the pull request author's username exactly, including case. Once checks pass, conflicts are resolved and Posture627K approves, the results merge and publish automatically.

Read the [contribution guide](../CONTRIBUTING.en.md). **Public branches and pull requests expose files before review.** Exclude original questions, patient information, individual answers, model weights, internal paths and credentials.
