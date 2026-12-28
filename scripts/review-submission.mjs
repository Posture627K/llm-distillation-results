import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { validateChanges } from './check-submission.mjs';

const repository = 'Posture627K/llm-distillation-results';
const owner = 170881228;
const api = (route, ...args) => execFileSync('gh', ['api', 'repos/' + repository + route, ...args],
  { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

export function ownerApproved(reviews, head) {
  const opinion = reviews.findLast(r => r.user?.id === owner && ['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(r.state));
  return opinion?.state === 'APPROVED' && opinion.commit_id === head;
}

// This runs exclusively from main. The review signal cannot authorize any operation by itself.
export function review(event) {
  const signal = event.workflow_run;
  const number = signal ? Number(/^Review #([1-9]\d*)$/.exec(signal.display_title)?.[1]) : event.number;
  if (event.repository.id !== 1514723657 || event.repository.owner.id !== owner ||
      !Number.isSafeInteger(number) || number < 1) throw Error('仓库或请求编号无效。');
  if (signal && (signal.event !== 'pull_request_review' || signal.actor.id !== owner ||
      signal.conclusion !== 'success' || signal.path !== '.github/workflows/review-notification.yml')) return;

  const pull = '/pulls/' + number;
  const pr = JSON.parse(api(pull));
  if (pr.state !== 'open' || pr.base.repo.id !== event.repository.id || pr.base.ref !== 'main') return;
  const head = pr.head.sha;
  const fixed = pr.head.repo?.id === event.repository.id && pr.head.ref === 'ant-Zhang-results';
  const base = git('rev-parse', 'HEAD');
  if (pr.base.sha !== base || (!signal && event.pull_request.head.sha !== head))
    throw Error('请求已更新，请检查最新版本。');

  // Report a check on the exact PR head, since pull_request_target runs on the base branch.
  const run = process.env.GITHUB_SERVER_URL + '/' + repository + '/actions/runs/' + process.env.GITHUB_RUN_ID;
  const check = signal ? null : JSON.parse(api('/check-runs', '--method', 'POST',
    '-f', 'name=results/ownership-and-format', '-f', 'head_sha=' + head,
    '-f', 'status=in_progress', '-f', 'details_url=' + run)).id;
  const complete = conclusion => {
    if (check) api('/check-runs/' + check, '--method', 'PATCH', '-f', 'status=completed', '-f', 'conclusion=' + conclusion);
  };
  try {
    if (fixed && (pr.user.id !== 178395963 || pr.user.login !== 'ant-Zhang'))
      throw Error('固定投稿分支只允许 ant-Zhang 本人发起审核。');
    if (event.action === 'synchronize' && ![pr.user.id, owner].includes(event.sender.id))
      throw Error('请由投稿人本人更新分支。');
    git('fetch', '--no-tags', '--no-recurse-submodules', 'origin', 'refs/pull/' + number + '/head');
    if (git('rev-parse', 'FETCH_HEAD') !== head) throw Error('请求检查期间有新提交。');
    const count = validateChanges({ cwd: process.cwd(), base, head, login: pr.user.login });
    console.log('已验证提交人、目录和数据格式，文件数', count);
  } catch (error) {
    complete('failure');
    throw error;
  }
  complete('success');

  if (pr.draft || pr.user.id === owner) return;
  const reviews = JSON.parse(api(pull + '/reviews?per_page=100', '--paginate', '--slurp')).flat();
  if (!ownerApproved(reviews, head)) {
    console.log('等待 Posture627K 批准当前提交。');
    return;
  }
  // Preserve the fixed branch's ancestry so it can fast-forward after a merge.
  appendFileSync(process.env.GITHUB_OUTPUT, 'number=' + number + '\nhead=' + head +
    '\nmethod=' + (fixed ? 'merge' : 'squash') + '\n');
}

if (process.env.GITHUB_ACTIONS === 'true' && process.argv[1]?.endsWith('/review-submission.mjs')) {
  try { review(JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'))); }
  catch (error) {
    for (const line of error.message.split(/[\r\n]+/)) console.error('检查未通过 | ' + line);
    process.exitCode = 1;
  }
}
