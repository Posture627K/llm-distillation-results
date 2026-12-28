import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { filename, parseSubmission, recordIdentity } from './build.mjs';

const repository = 'Posture627K/llm-distillation-results';
const repo = 'repos/' + repository;
const login = 'ant-Zhang';
const branch = 'ant-Zhang-results';
const authorID = 178395963;
const usage = 'node scripts/submit-results.mjs [--check] [--update] <文件或目录 ...>';

// Use the contributor's existing GitHub CLI session. Do not store credentials in the repository.
function github(route, payload) {
  const args = ['api', '--hostname', 'github.com', route];
  if (payload) args.push('--input', '-');
  try {
    return JSON.parse(execFileSync('gh', args, {
      input: payload ? JSON.stringify(payload) : undefined, encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024, stdio:['pipe','pipe','pipe']
    }));
  } catch (error) {
    throw Error(error.code === 'ENOENT' ? '请安装 GitHub CLI 并执行 gh auth login --hostname github.com。'
      : error.stderr?.trim() || 'GitHub 请求未成功，请检查登录和网络连接。');
  }
}

export function prepare(paths) {
  const files = paths.flatMap(path => lstatSync(path).isDirectory()
    ? readdirSync(path).filter(x => x.endsWith('.json')).sort().map(x => join(path,x)) : [path]);
  if (!files.length) throw Error('没有找到待提交的 JSON 文件。');
  const names = new Set(), records = new Set();
  return files.map(file => {
    const stat = lstatSync(file);
    if (!file.endsWith('.json') || !stat.isFile() || stat.size > 65536)
      throw Error('只接受不超过 64 KiB 的普通 .json 文件。');
    const bytes = readFileSync(file);
    const text = new TextDecoder('utf-8',{fatal:true}).decode(bytes);
    const r = parseSubmission(text);
    if (r.author !== login) throw Error('固定分支只接受 ant-Zhang 署名的结果。');
    let name = basename(file);
    try { parseSubmission(text, name); }
    catch { name = filename(r); parseSubmission(text, name); }
    const path = 'results/' + login + '/' + name;
    const key = path.normalize('NFKC').toLowerCase();
    const record = recordIdentity(r);
    if (names.has(key) || records.has(record)) throw Error('本批次有重名文件或重复记录，已停止提交。');
    names.add(key);
    records.add(record);
    // Compare the exact Git blob ID to avoid duplicate commits on a retry.
    const oid = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    return {path, oid, contents:bytes.toString('base64')};
  });
}

export function submit(files, update = false, api = github) {
  const user = api('user');
  if (user.id !== authorID || user.login !== login) throw Error('请先用 ant-Zhang 本人账号登录 GitHub CLI。');
  const target = api(repo + '/git/ref/heads/' + branch).object.sha;
  const status = api(repo + '/compare/main...' + target + '?per_page=1');
  if (status.behind_by) throw Error('分支落后于 main，请先同步最新的 main，参考 CONTRIBUTING.md。');
  const tree = api(repo + '/git/trees/' + target + '?recursive=1');
  if (tree.truncated) throw Error('无法核对全部远程文件，未上传。');
  const existing = new Map(tree.tree.map(f => [f.path.normalize('NFKC').toLowerCase(),f]));
  const additions = [];
  for (const {path,oid,contents} of files) {
    const prior = existing.get(path.normalize('NFKC').toLowerCase());
    if (prior && (prior.path !== path || prior.mode !== '100644')) throw Error('远程文件类型或大小写不一致 ' + path);
    if (prior?.sha === oid) continue;
    if (prior && !update) throw Error('同名文件已存在，更正原记录时请添加 --update 参数。' + path);
    additions.push({path,contents});
  }
  const find = () => api(repo + '/pulls?state=open&base=main&head=Posture627K:' + branch)[0];
  const open = find();
  if (open && open.user.id !== authorID) throw Error('该分支已存在其他账号创建的审核请求，未上传。');
  let head = target;
  if (additions.length) {
    // Write the whole batch atomically, and refuse to replace a concurrent push.
    const result = api('graphql', {
      query: 'mutation Submit($input:CreateCommitOnBranchInput!) { createCommitOnBranch(input:$input) { commit { oid } } }',
      variables: { input: {
        branch: {repositoryNameWithOwner:repository,branchName:branch}, expectedHeadOid:target,
        message: {headline:'Submit experiment results for ' + login}, fileChanges:{additions}
      }}
    });
    head = result.data?.createCommitOnBranch?.commit?.oid;
    if (!head) throw Error('未能确认提交，请检查分支后重试。');
  } else if (!status.ahead_by) {
    return '全部文件已收录，无需再次提交。';
  }
  if (api(repo + '/git/ref/heads/' + branch).object.sha !== head)
    throw Error('分支已更新，请核对后重新运行。');
  const pr = find() || api(repo + '/pulls', {
    head:branch, base:'main', title:'提交 ant-Zhang 的实验结果',
    body:'请核对本批 JSON 的方法、评测范围、计量单位与公开权限。仅在 Posture627K 批准后发布。'
  });
  if (pr.user.id !== authorID) throw Error('请检查该分支上的审核请求。');
  return '等待 Posture627K 审核 ' + pr.html_url;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    if (args.includes('--help')) console.log(usage);
    else {
      if (args.some(a => a.startsWith('-') && !['--check','--update'].includes(a))) throw Error(usage);
      const files = prepare(args.filter(a => !a.startsWith('--')));
      for (const file of files) console.log('提交路径',file.path);
      if (args.includes('--check')) console.log('本地检查通过，未上传。');
      else console.log(submit(files, args.includes('--update')));
    }
  } catch (error) {
    console.error('提交未完成 | ' + error.message);
    process.exitCode = 1;
  }
}
