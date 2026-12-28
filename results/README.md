**中文** · [English](#english)

# 实验结果

每份 UTF-8 JSON 文件只记录一个方案在一个题集上的一次评测。只在 `results/你的GitHub用户名/` 下新增或修改自己的 JSON，例如 [results/ant-Zhang/](ant-Zhang/)。目录名、文件名前缀和 `author` 必须与发起 Pull Request 的用户名完全一致，包括大小写。禁止删除文件或改动其他目录。

1. [打开表单](https://posture627k.github.io/llm-distillation-results/submit.html?lang=zh)，填写实测值并下载 JSON。也可以从[同题对照](../templates/paired.json)或[单组评测](../templates/single.json)复制格式。
2. 检查文件名、可公开范围和计量单位。示例中的数值是虚构的，请全部替换。
3. 接受邀请后，在本仓库新建分支并上传，也可在自己的 Fork 操作。向原仓库的 `main` 发起 Pull Request。解决检查错误和合并冲突后，由 Posture627K 审核批准，结果自动合并并发布。

详见[填写规则及审核流程](../CONTRIBUTING.md)。**公开分支和 Pull Request 在审核前就对所有人可见。** 请不要上传原始试题、患者信息、逐条作答、模型权重、内部路径或密钥。

## English

[中文](#实验结果) · **English**

Save one UTF-8 JSON file per method, dataset and evaluation run. Only add or edit your own JSON files under `results/your-username/`, for example [results/ant-Zhang/](ant-Zhang/). The folder, filename prefix and `author` must match the pull request author's GitHub username exactly, including case. Do not delete files or change other folders.

1. [Fill out the form](https://posture627k.github.io/llm-distillation-results/submit.html?lang=en) and download the JSON. You can also start from the [paired](../templates/paired.json) or [single-run](../templates/single.json) template.
2. Verify the filename, units and permission to publish. Replace all fictional example values.
3. After accepting an invitation, upload on a new branch in this repository. You can also use a fork. Open a pull request against the upstream `main` branch. Once checks pass, any conflicts are resolved and Posture627K approves, the results merge and publish automatically.

Read the [contribution guide](../CONTRIBUTING.en.md). **Public branches and pull requests expose files before review.** Exclude original questions, patient information, individual answers, model weights, internal paths and credentials.
