import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { aggregate, collect, parseSubmission, render } from './build.mjs';

// Only trusted main is checked out. The proposed commit stays in the Git object database.
export function validateChanges({ cwd, base, head, login }) {
  if (![base, head].every(sha => /^[0-9a-f]{40}$/.test(sha)) ||
      !/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(login) || login.length > 39)
    throw Error('无法确认 GitHub 用户名或提交版本。');

  const git = (...args) => execFileSync('git', args, { cwd, maxBuffer: 8 * 1024 * 1024 });
  if (git('rev-parse', 'HEAD').toString().trim() !== base) throw Error('请使用可信的 main 版本检查。');
  try { git('merge-base', '--is-ancestor', base, head); }
  catch { throw Error('请先将最新 main 合入提交分支，再重新检查。'); }

  const decode = bytes => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  // Report both sides of a move. A deletion, mode change or link must never pass as an edit.
  const diff = git('diff', '--no-ext-diff', '--no-textconv', '--ignore-submodules=none',
    '--no-renames', '--raw', '--no-abbrev', '-z', base, head, '--');
  const fields = decode(diff).split('\0');
  if (fields.pop() !== '' || !fields.length || fields.length % 2) throw Error('没有可核验的实验变更。');

  const temporary = mkdtempSync(join(tmpdir(), 'review-results-'));
  try {
    const results = join(temporary, 'results');
    cpSync(join(cwd, 'results'), results, { recursive: true });
    mkdirSync(join(results, login), { recursive: true });
    for (let i = 0; i < fields.length; i += 2) {
      const info = /^:(000000|100644) 100644 [0-9a-f]{40} ([0-9a-f]{40}) ([AM])$/.exec(fields[i]);
      const parts = fields[i + 1].split('/');
      if (!info || parts.length !== 3 || parts[0] !== 'results' || parts[1] !== login || !parts[2].endsWith('.json'))
        throw Error('只可新增或修改 results/' + login + '/ 下的普通 JSON 文件，不可删除、移动或更改其他文件。');

      const oid = info[2];
      if (Number(git('cat-file', '-s', oid)) > 65536) throw Error('文件超过 64 KiB。');
      const bytes = git('cat-file', 'blob', oid);
      if (parseSubmission(decode(bytes), parts[2]).author !== login)
        throw Error('JSON 作者、文件名前缀和目录必须与 PR 发起人的 GitHub 用户名一致。');
      writeFileSync(join(results, login, parts[2]), bytes);
    }
    // Validate duplicates against all earlier submissions and build in memory without running any PR code.
    render(aggregate(collect(results)));
    return fields.length / 2;
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}
