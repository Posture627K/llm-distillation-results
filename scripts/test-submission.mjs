import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { filename } from './build.mjs';
import { validateChanges } from './check-submission.mjs';
import { ownerApproved, review } from './review-submission.mjs';
import { prepare, submit } from './submit-results.mjs';

const login = 'ant-Zhang';
const template = JSON.parse(readFileSync(new URL('../templates/paired.json',import.meta.url),'utf8'));
const original = {...template,author:login,note:''};
const addition = {...original,name:'千问医学选择题短答蒸馏复测'};
const correction = {...original,note:'补充评测环境说明'};
const other = {...original,author:'Posture627K'};
const file = record => 'results/'+record.author+'/'+filename(record);
const change = record => [file(record),JSON.stringify(record)];

test('批量命名保留规范文件名，拒绝重复和冒名结果',t=>{
  const dir = mkdtempSync(join(tmpdir(),'upload-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const custom = filename(original).replace('千问','复测千问');
  writeFileSync(join(dir,custom),JSON.stringify(original));
  writeFileSync(join(dir,'result.json'),JSON.stringify(addition));
  const paths=prepare([dir]).map(f=>f.path).sort();
  assert.deepEqual(paths,['results/ant-Zhang/'+custom,file(addition)].sort());
  writeFileSync(join(dir,'copy.json'),JSON.stringify(addition));
  assert.throws(()=>prepare([dir]),/重复/);
  writeFileSync(join(dir,'copy.json'),JSON.stringify(other));
  assert.throws(()=>prepare([dir]),/署名/);
});

test('使用投稿人自己的授权整批提交，重复推送复用 PR，覆盖前须指定 --update',()=>{
  const user={id:178395963,login};
  const files=[original,addition].map((r,i)=>({path:file(r),oid:String(i).repeat(40),contents:Buffer.from(JSON.stringify(r)).toString('base64')}));
  const base='a'.repeat(40);
  let tree=[], target=base, commits=0, prs=0, open=[];
  const api=(route,body)=>{
    if(route==='user')return user;
    if(route.endsWith('/git/ref/heads/ant-Zhang-results'))return {object:{sha:target}};
    if(route.includes('/compare/main...'))return {ahead_by:commits,behind_by:0};
    if(route.includes('/git/trees/'))return {tree};
    if(route.includes('/pulls?'))return open;
    if(route==='graphql'){
      const input=body.variables.input;
      assert.equal(input.expectedHeadOid,target);
      assert.equal(input.branch.branchName,'ant-Zhang-results');
      assert.equal(input.fileChanges.additions.length,commits?1:2);
      tree=files.map(f=>({path:f.path,sha:f.oid,mode:'100644'}));
      target=String(++commits).repeat(40);
      return {data:{createCommitOnBranch:{commit:{oid:target}}}};
    }
    assert.ok(route.endsWith('/pulls'));
    assert.equal(body.head,'ant-Zhang-results');
    assert.equal(body.base,'main');
    prs++;
    open=[{user,html_url:'https://example.invalid/review'}];
    return open[0];
  };
  assert.throws(()=>submit(files,false,()=>({id:123,login})),/登录/);
  assert.match(submit(files,false,api),/等待/);
  assert.match(submit(files,false,api),/等待/);
  assert.equal(commits,1);
  tree[0].sha='a'.repeat(40);
  assert.throws(()=>submit(files,false,api),/--update/);
  assert.match(submit(files,true,api),/等待/);
  assert.equal(commits,2);
  assert.equal(prs,1);
});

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

function reviewFixture() {
  const owner={id:170881228}, repo={id:1514723657,owner}, author={id:178395963,login};
  const head='a'.repeat(40), previous='b'.repeat(40);
  const pr={number:1,state:'open',draft:false,user:author,
    base:{repo,ref:'main',sha:previous},head:{repo,ref:'ant-Zhang-results',sha:head}};
  const event={repository:repo,number:1,action:'synchronize',sender:author,pull_request:pr};
  const approval={user:owner,state:'APPROVED',commit_id:head};
  const approved={event:'pull_request_review',path:'.github/workflows/review-notification.yml',
    actor:owner,display_title:'Review #1',conclusion:'success'};
  const checked={...approved,event:'pull_request',path:'.github/workflows/check-results.yml',
    actor:author,head_sha:head};
  return {repo,author,head,previous,pr,event,approval,approved,checked};
}

test('普通 PR 只检查提交内容，不调用 GitHub 接口或发出合并指令',()=>{
  const {pr,event}=reviewFixture();
  const seen=[];
  const deps={get:()=>assert.fail('意外的 GitHub 请求'),inspect:p=>seen.push(p)};
  assert.equal(review(event,deps),undefined);
  assert.deepEqual(seen,[pr]);
  assert.throws(()=>review({...event,sender:{id:123}},deps));
  assert.throws(()=>review({...event,action:'opened',pull_request:{...pr,user:{id:123,login}}},deps));
  assert.throws(()=>review({...event,number:2},deps));
  assert.throws(()=>review({...event,pull_request:{...pr,base:{...pr.base,ref:'other'}}},deps));
  assert.throws(()=>review(event,{...deps,inspect:()=>{throw Error('越权路径')}}),/越权路径/);
});

test('审批和检查无论谁先完成，都要重新核对当前提交及所有者批准',()=>{
  const {repo,author,head,previous,pr,approval,approved,checked}=reviewFixture();
  const seen=[];
  function run(signal,reviews=[approval],current=pr,inspect=p=>seen.push(p)) {
    function get(route) {
      if (route==='/pulls/1') return current;
      assert.equal(route,'/pulls/1/reviews?per_page=100');
      return reviews;
    }
    return review({repository:repo,action:'completed',workflow_run:signal},{get,inspect});
  }
  for (const signal of [approved,checked]) {
    seen.length=0;
    assert.deepEqual(run(signal),{number:1,head,method:'merge'});
    assert.deepEqual(seen,[pr]);
    assert.equal(run(signal,[]),undefined);
    assert.equal(run(signal,[{...approval,commit_id:previous}]),undefined);
    assert.equal(run(signal,[{...approval,user:author}]),undefined);
    assert.equal(run(signal,[approval],{...pr,draft:true}),undefined);
    assert.throws(()=>run(signal,[approval],pr,()=>{throw Error('越权路径')}),/越权路径/);
  }
  assert.equal(run({...approved,actor:author}),undefined);
  assert.equal(run({...approved,path:'.github/workflows/unrelated.yml'}),undefined);
  assert.equal(run({...checked,head_sha:previous}),undefined);
  assert.equal(run({...checked,conclusion:'failure'}),undefined);
  const fork={...pr,head:{...pr.head,repo:{id:123}}};
  assert.deepEqual(run(approved,[approval],fork),{number:1,head,method:'squash'});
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
