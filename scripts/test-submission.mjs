import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { filename } from './build.mjs';
import { validateChanges } from './check-submission.mjs';
import { ownerApproved } from './review-submission.mjs';

const login = 'ant-Zhang';
const template = JSON.parse(readFileSync(new URL('../templates/paired.json',import.meta.url),'utf8'));
const original = {...template,author:login,note:''};
const addition = {...original,name:'千问医学选择题短答蒸馏复测'};
const correction = {...original,note:'补充评测环境说明'};
const other = {...original,author:'Posture627K'};
const file = record => 'results/'+record.author+'/'+filename(record);
const change = record => [file(record),JSON.stringify(record)];

test('只有仓库所有者对当前提交的有效批准才允许合并',()=>{
  const head = 'a'.repeat(40);
  const approval = {user:{id:170881228},state:'APPROVED',commit_id:head};
  assert.equal(ownerApproved([],head),false);
  assert.equal(ownerApproved([{...approval,user:{id:178395963}}],head),false);
  assert.equal(ownerApproved([approval],'b'.repeat(40)),false);
  for (const state of ['DISMISSED','CHANGES_REQUESTED']) {
    assert.equal(ownerApproved([approval,{...approval,state}],head),false);
  }
  assert.equal(ownerApproved([approval,{...approval,state:'COMMENTED'}],head),true);
});

function repository(t) {
  const cwd = mkdtempSync(join(tmpdir(),'submission-test-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  const env = {PATH:process.env.PATH,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null'};
  const git = (args,input) => execFileSync('git',args,{cwd,env,input,encoding:'utf8'}).trim();
  git(['init','-q','-b','main']);
  git(['config','--local','user.name','Submission tests']);
  git(['config','--local','user.email','tests@example.invalid']);

  // Create exact Git objects without checking out pull request files.
  function commit(parent,changes) {
    git(['read-tree',parent || '--empty']);
    for (const [path,content,mode='100644'] of changes) {
      if (content===null) git(['update-index','--force-remove','--',path]);
      else {
        const blob = git(['hash-object','-w','--stdin'],content);
        git(['update-index','--add','--cacheinfo',mode,blob,path]);
      }
    }
    const tree = git(['write-tree']);
    return git(['commit-tree',tree,...(parent ? ['-p',parent] : []),'-m','Fixture']);
  }
  const previous = commit(null,[change(original),change(other),['results/README.md','Results']]);
  // Keep the trees equal so stale submissions fail on ancestry alone.
  const base = commit(previous,[]);
  git(['read-tree','--empty']);
  git(['checkout','--quiet','--detach',base]);
  return (changes,author=login,parent=base) => {
    const head = commit(parent,changes);
    git(['read-tree',base]);
    return () => validateChanges({cwd,base,head,login:author});
  };
}

test('允许个人新增和更正，首次投稿可以创建自己的目录',t=>{
  const proposal = repository(t);
  assert.equal(proposal([change(addition)])(),1);
  assert.equal(proposal([change(correction)])(),1);
  assert.equal(proposal([change(addition),change(correction)])(),2);
  const first = {...original,author:'new-researcher'};
  assert.equal(proposal([change(first)],first.author)(),1);
});

test('拒绝越权、冒名、删除、改名和不合规的投稿',t=>{
  const proposal = repository(t);
  const workflow = ['.github/workflows/publish.yml','name: changed'];
  const renamed = file(original).replace('千问','更名后的千问');
  for (const [reason,changes,author,parent] of [
    ['没有变更',[]],
    ['修改他人记录',[change({...other,note:'更正'})]],
    ['冒用其他账号',[change(addition)],'another-researcher'],
    ['账号大小写不符',[change(addition)],login.toLowerCase()],
    ['署名不符',[[file(addition),JSON.stringify({...addition,author:other.author})]]],
    ['符号链接',[[...change(addition),'120000']]],
    ['可执行文件',[[...change(addition),'100755']]],
    ['嵌套目录',[[file(addition).replace('/'+login+'/', '/'+login+'/nested/'),JSON.stringify(addition)]]],
    ['文件过大',[[file(addition),JSON.stringify(addition)+' '.repeat(65536)]]],
    ['删除',[[file(original),null]]],
    ['改名',[[file(original),null],[renamed,JSON.stringify(original)]]],
    ['修改工作流',[workflow]],
    ['混入其他文件',[change(addition),workflow]],
    ['重复记录',[[renamed,JSON.stringify(original)]]],
    ['无效指标',[change({...addition,value:{...addition.value,n:0}})]],
    ['未同步最新主分支',[change(addition)],login,'HEAD^']
  ]) assert.throws(proposal(changes,author,parent),undefined,reason);
});
