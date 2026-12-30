**中文** · [English](README.en.md)

# 大模型蒸馏与推理效率实验总览

[打开实验平台](https://posture627k.github.io/llm-distillation-results/?lang=zh) · **[一条命令提交 JSON](CONTRIBUTING.md#批量提交-json)** · [可选表单](https://posture627k.github.io/llm-distillation-results/submit.html?lang=zh) · [提交规范](CONTRIBUTING.md) · [下载汇总数据](https://posture627k.github.io/llm-distillation-results/实验数据.json)

这里记录大模型蒸馏、推理加速和评测方法的实验结果。可查看华佗、千问和 Fin-R1 在医学选择题、跨领域评测与金融短答上的表现，比较准确率、回答长度和请求耗时。

## 提交实验结果

按下方模板导出 JSON，每个方案在每个题集上的一次评测保存为一个文件。也可使用[可选表单](https://posture627k.github.io/llm-distillation-results/submit.html?lang=zh)录入、预览和检查。平台会自动计算准确率等派生指标。

**`ant-Zhang` 接受邀请并完成[首次设置](CONTRIBUTING.md#批量提交-json)后**，在仓库根目录运行以下命令，将示例路径换成实际路径。

```sh
node scripts/submit-results.mjs /path/to/results/*.json
```

脚本使用本人已登录的 GitHub 账号，将文件提交到 `ant-Zhang-results` 分支的 `results/ant-Zhang/`，自动创建或复用 Pull Request。可传文件或目录。加 `--check` 仅在本地检查，更正同名文件需加 `--update`。

**通过网页上传时**，打开[专属上传页](https://github.com/Posture627K/llm-distillation-results/upload/ant-Zhang-results/results/ant-Zhang)，选择直接提交到 `ant-Zhang-results`。首次上传或上一批合并后，需以 `ant-Zhang` 身份打开[分支比较页](https://github.com/Posture627K/llm-distillation-results/compare/main...ant-Zhang-results?expand=1)，点击「Create pull request」。若已有待审请求，上传后会自动更新。

其他贡献者可新建分支或 [Fork 仓库](https://github.com/Posture627K/llm-distillation-results/fork)，向 `main` 手动发起 Pull Request。只在 `results/your-username/` 下新增或更正自己的 JSON。目录名、文件名前缀和 `author` 必须与发起请求的 GitHub 用户名完全一致，包括大小写。

检查通过、没有冲突且 [Posture627K](https://github.com/Posture627K) 批准后，实验结果自动合并到 `main`，网站和汇总数据随之更新。

**公开分支、Fork 和 Pull Request 中的文件在审核前就对所有人可见。** 上传前请检查发布权限和隐私。

| 评测方式 | 提交哪些数据 | 示例文件 |
| --- | --- | --- |
| 同题对照 | 本方案和对照的原始计数、相同计时口径的用时、每题平均输出词元数等 | [同题对照模板](templates/paired.json) |
| 单组评测 | 本方案的计数和已有指标，未测项填 `null` | [单组评测模板](templates/single.json) |

模板中的数字均为虚构示例。详细字段、单位、命名规则和更正方式见[实验结果提交指南](CONTRIBUTING.md)。

## 查找和比较结果

- 按 `/` 搜索模型、题集、方法或 `@GitHub用户名`。打开「其他筛选」可指定作者、记录类型和完成状态。
- 点击方案名称查看方法、署名和限制。新增记录还显示运行环境、评分规则及原始提交文件。点击用户名可访问 GitHub 主页。
- 可按题集分组，筛选准确率、平均用时、P95 用时和输出词元数。导出 CSV 只包含当前筛选结果。需要离线使用时，保存[完整单页](https://posture627k.github.io/llm-distillation-results/index.html?lang=zh)即可。
- 新增对照在各自记录中展示。「历史同题对照」只收录已经逐题核对的原始系列。题数相同不能证明样本相同。跨作者比较前，请核实题集、评分规则、设备和计时方式。

## 数据范围

**[Fin-R1 金融短答完整评测](https://posture627k.github.io/llm-distillation-results/?lang=zh&study=Fin-R1%20金融短答四种自蒸馏同题对照)** 于 2026 年 12 月 30 日完成统一评分。四种自蒸馏方法分别与原版同题比较，原版与在线自蒸馏沿用 12 月 28 日完成的答卷。

| Fin-R1 版本 | 原题答对数 / 3,585 | 原题准确率 | 原题平均秒数 | 单表改写答对数 / 999 |
| --- | ---: | ---: | ---: | ---: |
| 原版 | 582 | 16.23% | 22.988 | 2 |
| 在线自蒸馏 | 1,533 | 42.76% | 12.766 | 4 |
| 长推理转短答自蒸馏 | 1,465 | 40.86% | 12.343 | 43 |
| 独立重答自蒸馏 | 1,649 | 46.00% | 0.840 | 6 |
| 标准答案引导自蒸馏 | 1,652 | 46.08% | 0.843 | 7 |

原题包含 158 道金融单选、999 道多表计算和 2,428 道金融文本短答。单表改写与多表计算题一一对应，另行计分。历史阶段样本已计入完整评测。点击方案名称可查看题型得分、计时和格式复核说明。

[archive.json](archive.json) 保存首次发布时的 56 组实验、226 条记录和 194 条同题对照，快照时间为 2026 年 12 月 28 日 09:15（北京时间）。其中 Fin-R1 采用 09:04 阶段评分，覆盖 2,256 道共同原题和 583 道单表改写题，分开统计。医学选择题成绩仅用于模型研究和系统验证。

[线上实验数据.json](https://posture627k.github.io/llm-distillation-results/实验数据.json) 汇总历史快照与通过审核的新增记录。顶层 `items` 为记录，`categories` 和 `panels` 为分类，`updated` 为汇总时间，`historyUpdated` 为历史快照时间，均采用北京时间。每条记录含 `author` 和方法说明 `description`。新增结果的 `source` 可追溯到提交文件。历史条目保留原有字段和标识。

## 本地维护

使用 Node.js 24 和 Git，无需安装第三方依赖。在仓库根目录运行以下命令。

```sh
node scripts/test.mjs
node scripts/test-submission.mjs
node scripts/build.mjs
```

打开生成的 `dist/index.html` 查看汇总，`dist/submit.html` 用于填写结果。页面源码在 [页面](pages/)，校验与生成逻辑在 [工具](scripts/)。历史实验译文与界面词条在 [locales](locales/)。新增记录按提交者的原文展示。生成目录已被 Git 忽略。

[GitHub Actions 工作流](.github/workflows/) 检查投稿范围和数据格式。在原仓库的 `main` 分支更新且校验通过后，发布首页、填写页与汇总 JSON。若检查失败，先在 [Actions](https://github.com/Posture627K/llm-distillation-results/actions) 查看文件名和字段提示。
