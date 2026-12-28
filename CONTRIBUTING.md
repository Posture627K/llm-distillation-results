**中文** · [English](CONTRIBUTING.en.md)

# 实验结果提交指南

[批量提交 JSON](#批量提交-json) · [网页上传](#网页上传) · [可选表单与检查工具](https://posture627k.github.io/llm-distillation-results/submit.html?lang=zh) · [同题对照模板](templates/paired.json) · [单组评测模板](templates/single.json) · [查看实验平台](https://posture627k.github.io/llm-distillation-results/?lang=zh)

## 准备数据

1. **先确认数据可以公开。** 只提交汇总数值和必要的方法说明。去掉个人信息、患者材料、原题、逐题答卷、内部路径、凭据和未获授权的内容。公开仓库的分支、Fork 和 Pull Request 在审核前就对所有人可见。
2. **准备文件。** 用实验程序按[同题对照](templates/paired.json)或[单组评测](templates/single.json)模板导出 JSON，每条记录一个文件，替换全部示例值。已有合规 JSON 可直接上传。也可用[可选表单](https://posture627k.github.io/llm-distillation-results/submit.html?lang=zh)在本机填写、导入、预览、检查和下载。

## 批量提交 JSON

`ant-Zhang` 接受邀请后，在自己的电脑安装 Node.js 24、Git 和 GitHub CLI（`gh`）。首次使用时以 `ant-Zhang` 登录，克隆仓库并进入根目录。已有对应登录或本地仓库时可跳过相应步骤。

```sh
gh auth login --hostname github.com
git clone https://github.com/Posture627K/llm-distillation-results.git
cd llm-distillation-results
```

在本地保持 `main` 分支即可，无需切换分支、暂存文件或填写表单。将示例路径替换为实际位置，每批运行一次。

```sh
node scripts/submit-results.mjs /path/to/results/*.json
```

脚本使用本人在 `gh` 中登录的 GitHub 账号，将结果提交到固定分支 `ant-Zhang-results` 的 `results/ant-Zhang/`，并自动创建或复用发往 `main` 的 Pull Request。请将 JSON 的 `author` 填为 `ant-Zhang`。脚本保留符合规范的文件名，其他文件按 `author`、`name`、`panel`、`date` 自动命名。

| 用途 | 命令 |
| --- | --- |
| 仅在本地检查，不上传 | `node scripts/submit-results.mjs --check /path/to/results` |
| 提交一个目录的 JSON | `node scripts/submit-results.mjs /path/to/results` |
| 提交指定文件 | `node scripts/submit-results.mjs /path/to/paired.json /path/to/single.json` |
| 确认更正同名文件 | `node scripts/submit-results.mjs --update /path/to/corrected.json` |

更正时先检查目标文件名，只对确实需要更正的文件使用 `--update`。另一次独立评测应使用不同的方案名和文件名。

## 网页上传

1. 以 `ant-Zhang` 身份接受邀请。确认每个 JSON 都已按下方规则命名。网页上传时请自行检查文件名和署名。
2. 打开[专属上传页](https://github.com/Posture627K/llm-distillation-results/upload/ant-Zhang-results/results/ant-Zhang)，将一个或多个 JSON 拖到 `results/ant-Zhang/`，选择直接提交到 `ant-Zhang-results` 分支，点击「Commit changes」。
3. **首次上传或上一批合并后**，以本人身份打开[分支比较页](https://github.com/Posture627K/llm-distillation-results/compare/main...ant-Zhang-results?expand=1)，确认目标为 `main`，点击「Create pull request」并提交。若该分支已有待审请求，新提交会自动更新它。每次都可复用同一分支。

## 没有登记固定分支时

从本仓库的 `main` 新建分支。没有协作权限时先[创建 Fork](https://github.com/Posture627K/llm-distillation-results/fork)，已有 Fork 时先用「Sync fork」同步。进入自己的 `results/your-username/`，选择「Add file → Upload files」。若目录尚未创建，在 `results/` 选择「Add file → Create new file」，输入 `your-username/filename.json` 并粘贴 JSON。

选择「Compare & pull request」，Fork 用户也可选「Contribute → Open pull request」。目标为 `Posture627K/llm-distillation-results` 的 `main`。标题写清模型、方法和题集，例如「补充千问医学短答蒸馏的开发集评测」。说明覆盖范围和主要限制。

## 跟进审核

发布工作流会自动同步没有待审改动的固定分支。若已有待审 PR 且分支落后于 `main`，在 PR 页面选择「Update branch」后重新运行提交命令。有冲突时先解决冲突。网络中断也可直接重试，脚本会跳过内容完全相同的文件。

检查失败时查看 [Actions](https://github.com/Posture627K/llm-distillation-results/actions)，在同一分支修正后重新提交。检查通过、没有冲突且 [Posture627K](https://github.com/Posture627K) 批准后，结果自动合并并发布。在平台搜索 `@ant-Zhang` 可复核该账号的署名和数据。

## 记录如何拆分

- 每个 UTF-8 JSON 文件保存一个对象，最多 64 KiB。不同题集、模型版本、推理配置或独立重复实验分别保存。
- 目录名、文件名前缀和 `author` 须与发起 Pull Request 的 GitHub 用户名完全一致，包括大小写。固定分支 `ant-Zhang-results` 只供 `ant-Zhang` 本人投稿。文件名格式为 `GitHub用户名_方案名称_题集_YYYY-MM-DD.json`。末尾日期与 `date` 一致。中间可加中文说明，限文字、数字、点、短横线和下划线。例如 `results/ant-Zhang/ant-Zhang_千问医学短答蒸馏_官方验证_2026-12-28.json`。
- 投稿只能在自己的目录下新增或修改普通 JSON 文件。不要删除或移动文件、创建更深层的目录、修改他人的数据、历史快照、网页或工作流。GitHub 的协作者权限覆盖整个仓库，投稿范围在合并到 `main` 前检查。
- 实验组写研究问题，方案名写模型和方法。例如「医学选择题的短答蒸馏」与「千问独立重答错题蒸馏」。避免只有内部编号。不同随机种子可在方案名中写明「随机种子 42」等实际条件。
- **更正已有结果**时修改自己的原文件，在提交说明或 Pull Request 中注明旧值、新值和原因。需要更正日期或署名而涉及重命名时，请联系维护者。相同作者、日期、实验组、方案、模型、题集、评测范围和对照名称的记录会被视为重复。

## 选择评测类型

| 字段 | 同题对照 | 单组评测 |
| --- | --- | --- |
| `paired` | `true` | `false` |
| `value` | 本方案的指标对象 | 本方案的指标对象 |
| `base` | 同批样本的对照指标对象 | `null` |
| `ref` | 对照方案的名称与版本 | 空字符串 `""` |
| 页面显示 | 实测指标和可计算的相对变化 | 实测指标，相对项显示「—」 |

同题对照须使用相同样本、同一判断规则与可比的运行条件。部分重叠时先按题目匹配，只对交集重新计算两组指标，并写明原始规模及交集大小。题量相同但无法确认样本一致时，请选单组。不要使用零值虚构基线。

## 文件字段

下列键都须保留。文本使用普通字符串，去掉两端空格。只有 `note` 和单组的 `ref` 可留空。不要增加自定义字段或重复键，补充信息可写入 `note`。

| 字段 | 填写说明 |
| --- | --- |
| `author` | 填写发起 Pull Request 的 GitHub 用户名，例如 `ant-Zhang`。不带 `@`、链接或真实姓名。 |
| `date` | 这次评测的日期，按北京时间写成 `YYYY-MM-DD`。 |
| `study`、`name` | 实验组、方案名称，各最多 100 个字符。 |
| `model` | 模型名称、规模、版本或检查点，最多 120 个字符。 |
| `cat` | 基线与选型、短答与协同、医学自蒸馏、跨领域评测、金融短答、单教师蒸馏、软标签与纠错、双教师蒸馏、高阶优化、剪枝与恢复、框架与校验。 |
| `panel` | 全量测试、MedQA、跨领域、Fin-R1、官方验证、留出评测、小样本、分析与自测、其他题集。CMB-Exam 各划分分别使用「全量测试」「官方验证」「留出评测」。未列出的数据集选「其他题集」。 |
| `scope` | 明确题集、版本、切分、去重、抽样和覆盖范围，最多 200 个字符。 |
| `status` | `已完成` 或 `阶段结果`。阶段结果注明已评测数、计划总数和截止时间。 |
| `description` | 方法说明，最多 2,000 个字符。说明修改了什么、训练或推理的关键参数以及如何复测。 |
| `hardware` | 设备型号与数量、推理框架、精度、并发数和解码配置等。 |
| `scoring` | 如何提取和判定答案，如何处理截断、无效回答及数值容差。 |
| `timing` | `整答` 为单请求从开始到回答完成，`仅计生成` 只统计生成阶段，`未计时` 时两项用时均填 `null`。排除训练、加载、排队、预热。 |
| `limit`、`note` | 适用条件与限制、补充说明。后者最多 1,000 个字符，无内容填 `""`。 |

### `value` 与 `base` 内的指标

使用 JSON 数字，单位见表。未采集的选填项用 `null`，实测为零才写 `0`。所有计数为整数。不要添加百分号、千位分隔符或单位。

| 字段 | 单位和约束 |
| --- | --- |
| `n` | 参与评分的题目总数，正整数。同题对照两组必须相同。 |
| `correct` | 答对数，范围为 0 到 `n`。 |
| `mean` | 每题平均用时，单位秒。计时时必填正数。毫秒需除以 1,000。 |
| `p95` | 每题用时的第 95 百分位，单位秒。将每题用时从小到大排列，取第 ⌈0.95 × n⌉ 项。正数或 `null`。 |
| `tokens` | 每题平均输出词元数，可含小数，不含输入。非负数或 `null`。 |
| `truncated`、`invalid` | 截断数、无效回答数。分别为 0 到 `n` 的整数或 `null`。 |

以同题模板中的虚构数值为例，100 题中答对 85 题，对照答对 80 题。准确率为 85%，差值为 **+5 个百分点**，相对变化为 **+6.25%**。用时从 3.6 秒降到 1.2 秒，平均加速比为 **3 倍**。以上指标由网页计算，对照准确率为零时不计算准确率相对变化。

## 可选的本地检查

安装 Node.js 24 后在仓库根目录运行。第一条命令检查目录内全部结果，第二条生成本地预览。无需安装依赖。

```sh
node scripts/build.mjs --check
node scripts/build.mjs
```

如要单独检查一个文件，可把路径追加到 `--check` 后。整目录检查还会检查重复记录。请勿将生成的 `dist/` 加入版本库。

## 维护者审核

核对提交者与署名、数据公开权限、题目范围、计算单位、评分规则和计时条件。确认提交只改动预期文件。自动检查可以比对账号、路径、格式和部分数值关系，无法验证实验真实性、样本是否逐题对齐或所有隐私问题。

先确认分支已同步最新的 `main`，所有讨论均已解决，且 `results/ownership-and-format` 检查通过。由 Posture627K 在「Files changed → Review changes → Approve → Submit review」批准投稿。系统会重新核验批准的版本、自动合并并启动发布。批准后追加提交须重新审核。可在 [Actions](https://github.com/Posture627K/llm-distillation-results/actions) 确认发布成功。合并前的 Pull Request 不会更新正式网站。
