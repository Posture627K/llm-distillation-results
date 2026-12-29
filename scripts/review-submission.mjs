import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { validateChanges } from './check-submission.mjs';

const repository = 'Posture627K/llm-distillation-results';
const repositoryId = 1514723657;
const owner = 170881228;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function readGitHub(route, paginate = false) {
  const args = ['api', 'repos/' + repository + route];
  if (paginate) args.push('--paginate', '--jq', '.[] | @json');
  const output = execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
  return paginate ? output.split('\n').filter(Boolean).map(line => JSON.parse(line)) : JSON.parse(output);
}

export function ownerApproved(reviews, head) {
  const opinion = reviews.findLast(r => r.user?.id === owner && ['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(r.state));
  return opinion?.state === 'APPROVED' && opinion.commit_id === head;
}

function inspectSubmission(pr) {
  const base = git('rev-parse', 'HEAD');
  if (pr.base.sha !== base) throw Error('主分支已更新，请同步 main 后重新检查。');
  git('fetch', '--no-tags', '--no-recurse-submodules', 'origin', 'refs/pull/' + pr.number + '/head');
  const head = git('rev-parse', 'FETCH_HEAD');
  if (head !== pr.head.sha) throw Error('检查期间有新提交，请查看最新版本的检查结果。');
  const count = validateChanges({ cwd: process.cwd(), base, head, login: pr.user.login });
  console.log('已验证提交人、目录和数据格式，文件数', count);
}

function reviewNumber(signal) {
  if (signal.conclusion !== 'success') return;
  const check = signal.event === 'pull_request' && signal.path === '.github/workflows/check-results.yml';
  const approval = signal.event === 'pull_request_review' && signal.actor?.id === owner &&
    signal.path === '.github/workflows/review-notification.yml';
  if (!check && !approval) return;
  const number = Number(/^Review #([1-9]\d*)$/.exec(signal.display_title)?.[1]);
  if (!Number.isSafeInteger(number)) throw Error('无法识别审核请求编号。');
  return number;
}

// A PR job can only validate. A separate workflow on main re-reads GitHub's current state.
export function review(event, { get = readGitHub, inspect = inspectSubmission } = {}) {
  if (event.repository.id !== repositoryId || event.repository.owner.id !== owner)
    throw Error('仓库不匹配。');
  const signal = event.workflow_run;
  const number = signal ? reviewNumber(signal) : event.number;
  if (signal && !number) return;
  if (!Number.isSafeInteger(number) || number < 1) throw Error('请求编号无效。');

  const pull = '/pulls/' + number;
  const pr = signal ? get(pull) : event.pull_request;
  if (pr.number !== number || pr.base.repo.id !== repositoryId || pr.base.ref !== 'main')
    throw Error('请求编号、仓库或目标分支不匹配。');
  if (pr.state !== 'open') return;
  const head = pr.head.sha;
  const fixed = pr.head.repo?.id === repositoryId && pr.head.ref === 'ant-Zhang-results';
  if (fixed && (pr.user.id !== 178395963 || pr.user.login !== 'ant-Zhang'))
    throw Error('固定投稿分支只允许 ant-Zhang 本人发起审核。');
  if (!signal) {
    if (event.action === 'synchronize' && ![pr.user.id, owner].includes(event.sender.id))
      throw Error('请由投稿人本人更新分支。');
    inspect(pr);
    return;
  }

  if (pr.draft || pr.user.id === owner || (signal.event === 'pull_request' && signal.head_sha !== head)) return;
  const reviews = get(pull + '/reviews?per_page=100', true);
  if (!ownerApproved(reviews, head)) {
    console.log('等待 Posture627K 批准当前提交。');
    return;
  }
  // Never trust PR artifacts, prior job outputs or approval of an older commit.
  inspect(pr);
  return { number, head, method: fixed ? 'merge' : 'squash' };
}

if (process.env.GITHUB_ACTIONS === 'true' && process.argv[1]?.endsWith('/review-submission.mjs')) {
  try {
    const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
    const approved = review(event);
    if (approved && process.env.GITHUB_EVENT_NAME === 'workflow_run') {
      appendFileSync(process.env.GITHUB_OUTPUT, 'number=' + approved.number + '\nhead=' + approved.head +
        '\nmethod=' + approved.method + '\n');
    }
  } catch (error) {
    for (const line of error.message.split(/[\r\n]+/)) console.error('检查未通过 | ' + line);
    process.exitCode = 1;
  }
}
