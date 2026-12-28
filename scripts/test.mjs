import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, mkdtempSync, symlinkSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { history, aggregate, render, parseSubmission, collect, checkFile, validate, filename } from './build.mjs';

function sample(type='paired') {
  const r = JSON.parse(readFileSync(new URL('../templates/'+type+'.json', import.meta.url),'utf8'));
  return {...r,author:'test-researcher',note:''};
}
function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(),'experiment-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}
function save(dir,record,login=record.author,name=filename(record)) {
  const folder=join(dir,login);
  mkdirSync(folder,{recursive:true});
  const path=join(folder,name);
  writeFileSync(path,JSON.stringify(record));
  return path;
}

test('原始快照完整，保留分组、评分与作者',()=>{
  const original = readFileSync(new URL('../archive.json',import.meta.url));
  assert.equal(createHash('sha256').update(original).digest('hex'),'356b6acf463538a0077ee652e48ac08f675040ae6688e791ad47f949688cd3bb');
  const {items,updated} = aggregate([]);
  assert.equal(items.length,226);
  assert.equal(new Set(items.map(r=>r.study)).size,56);
  assert.equal(items.filter(r=>r.base && r.value).length,194);
  assert.equal(updated,history.updated);
  assert.ok(items.every(r=>r.author==='Posture627K'));
  assert.deepEqual(items.map(({author,...rest})=>rest),history.items);
});

test('模板必须先替换，单组与同题文件可共存，未测和实测零分不混淆',t=>{
  const dir = scratch(t);
  for (const type of ['single','paired']) {
    const text = readFileSync(new URL('../templates/'+type+'.json',import.meta.url),'utf8');
    assert.throws(()=>parseSubmission(text),/模板署名/);
    const r = sample(type);
    r.value.correct = 0;
    assert.deepEqual(validate(r),{});
    save(dir,r);
  }
  const records = collect(dir);
  assert.equal(records.length,2);
  assert.ok(records.every(r=>r.value.correct===0 && r.source==='results/test-researcher/'+filename(r)));
  assert.equal(records.find(r=>!r.base).value.mean,null);
  assert.equal(records.find(r=>r.base).value.invalid,0);
  const data = aggregate(records,new Date('2026-12-28T22:10:00Z'));
  assert.equal(data.updated,'2026-12-29 06:10');
  assert.equal(data.historyUpdated,history.updated);
  assert.equal(data.items.length,228);
});

test('拒绝计数越界、时间单位错误、未配对、无效日期和多余字段',()=>{
  for (const [key,x] of [
    ['value.n',0],['value.correct',101],['value.correct',null],['value.invalid',0.5],
    ['value.truncated',-1],['value.mean','2'],['value.p95',0],['base.mean',null],
    ['value.tokens',-1],['base.n',99],['value.accuracy',0.9],['value',null],
    ['ref',''],['author','@test'],['author','with--hyphens'],['date','2026-02-30'],
    ['paired',false],['paired','true'],['base',null],['panel',''],['cat','分类未定义'],
    ['timing','未计时'],['name','A1'],['status','草稿'],['note','请联系 name@example.org'],
    ['description','/home/example/data'],['rawAnswers',[]]
  ]) {
    const r=sample(), [outer,inner]=key.split('.');
    if (inner) r[outer][inner]=x;
    else r[outer]=x;
    assert.throws(()=>parseSubmission(JSON.stringify(r)),undefined,key);
  }
  const r=sample('single');
  delete r.value.tokens;
  assert.ok(validate(r)['value.tokens']);
  assert.throws(()=>parseSubmission('{"name":"初次","name":"重复"}'),/字段重复/);
  assert.throws(()=>parseSubmission('[]'),/JSON 对象/);
  assert.throws(()=>parseSubmission(JSON.stringify(sample()),'另一人_方案_2026-12-01.json'),/文件名/);
});

test('避免重复收录，允许不同作者对同一方法分别复测',t=>{
  const dir=scratch(t), r=sample();
  save(dir,r);
  const other={...r,author:'another-researcher'};
  save(dir,other);
  assert.equal(collect(dir).length,2);
  save(dir,r,r.author,filename(r).replace('千问','复本'));
  assert.throws(()=>collect(dir),/重复/);
});

test('仅忽略根目录说明文件和个人目录中的空占位文件',t=>{
  const dir=scratch(t), r={...sample(),author:'Mixed-Case'};
  mkdirSync(join(dir,r.author));
  writeFileSync(join(dir,'README.md'),'说明');
  const marker=join(dir,r.author,'.gitkeep');
  writeFileSync(marker,'');
  assert.deepEqual(collect(dir),[]);
  const file=save(dir,r);
  assert.deepEqual(checkFile(file,dir),r);
  assert.equal(collect(dir)[0].source,'results/Mixed-Case/'+filename(r));
  writeFileSync(marker,'\n');
  assert.throws(()=>collect(dir),/空的普通文件/);
  writeFileSync(marker,'');
  writeFileSync(join(dir,r.author,'README.md'),'');
  assert.throws(()=>collect(dir),/普通 .json/);
});

test('整库和单文件检查均拒绝放错目录、冒用作者、嵌套目录和非标准文件名',t=>{
  const r=sample();
  for (const [login,name,error] of [
    ['',filename(r),/results/],
    [join(r.author,'nested'),filename(r),/子目录|直接保存在/],
    ['another-researcher',filename(r),/完全一致/],
    [r.author.toUpperCase(),filename(r),/完全一致/],
    [r.author,filename(r).replace(r.author,'another-researcher'),/文件名/],
    [r.author,filename(r).replace(r.author,r.author.toUpperCase()),/文件名/],
    [r.author,'notes.md',/普通 .json/]
  ]) {
    const dir=scratch(t), file=save(dir,r,login,name);
    assert.throws(()=>collect(dir),error);
    assert.throws(()=>checkFile(file,dir),error);
  }
  const standalone=save(scratch(t),r,'');
  assert.deepEqual(checkFile(standalone),r);
});

test('拒绝无效的 GitHub 用户名和仅大小写不同的目录或文件',t=>{
  for (const login of ['-leading','trailing-','two--hyphens','with_dot','中文','z'.repeat(40),'replace-with-your-id']) {
    const dir=scratch(t);
    mkdirSync(join(dir,login));
    writeFileSync(join(dir,login,'.gitkeep'),'');
    assert.throws(()=>collect(dir),/GitHub/);
  }
  const r=sample(), dir=scratch(t);
  save(dir,r);
  save(dir,{...r,author:r.author.toUpperCase()});
  assert.throws(()=>collect(dir),/重名/);
  const other=scratch(t);
  save(other,r,r.author,r.author+'_Trial_'+r.date+'.json');
  save(other,{...r,model:'另一版本'},r.author,r.author+'_trial_'+r.date+'.json');
  assert.throws(()=>collect(other),/重名/);
});

test('禁止结果目录、个人目录和提交文件中的符号链接',t=>{
  const base=scratch(t), r=sample(), original=save(base,r);
  const alias=join(scratch(t),'results');
  symlinkSync(base,alias,'dir');
  const folder=scratch(t);
  symlinkSync(join(base,r.author),join(folder,r.author),'dir');
  const file=scratch(t);
  mkdirSync(join(file,r.author));
  symlinkSync(original,join(file,r.author,filename(r)));
  for (const dir of [alias,folder,file]) {
    assert.throws(()=>collect(dir),/符号链接/);
    assert.throws(()=>checkFile(join(dir,r.author,filename(r)),dir),/符号链接/);
  }
});

test('单文件和整库检查使用相同的字节数和 UTF-8 限制',t=>{
  const dir=scratch(t), file=save(dir,sample());
  for (const [bytes,error] of [[Buffer.alloc(65537),/64 KiB/],[Buffer.from([255]),/utf-8/i]]) {
    writeFileSync(file,bytes);
    assert.throws(()=>collect(dir),error);
    assert.throws(()=>checkFile(file,dir),error);
  }
});

test('页面和下载内容一致，方法说明中的标记不能改变 HTML 结构',()=>{
  const r=sample();
  r.description='文本含 </script>、<选项>、$& 和 "引号"';
  const data=aggregate([r]);
  const files=render(data);
  const html=files['index.html'];
  assert.ok(!html.includes('{{archive}}') && !html.includes('{{methodNotes}}'));
  const [archive,notes]=[...html.matchAll(/<script id="\w+" type="application\/json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
  assert.equal(notes.length,archive.items.length);
  archive.items.forEach((item,i)=>item.description=notes[i]);
  assert.deepEqual(archive,data);
  assert.deepEqual(JSON.parse(files['实验数据.json']),data);
  assert.ok(html.includes('submit.html'));
});

test('表单使用相同的校验逻辑，在线导出的文件名可以直接提交',()=>{
  const html=render(aggregate([]))['submit.html'];
  const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const r=sample();
  const run=()=>runInNewContext(code+'\nJSON.stringify([filename(record),validate(record)])',{record:r},{timeout:2000});
  const [name,errors]=JSON.parse(run());
  assert.deepEqual(errors,{});
  assert.deepEqual(parseSubmission(JSON.stringify(r),name),r);
  r.base.n++;
  assert.deepEqual(JSON.parse(run())[1],validate(r));
});

test('Both pages offer language switching and retain the original public URLs',()=>{
  const files=render(aggregate([]));
  for(const file of ['index.html','submit.html']) {
    const html=files[file];
    assert.match(html,/id="language"/);
    assert.match(html,/experiment-language/);
    assert.match(html,/searchParams.get\('lang'\)/);
    assert.doesNotMatch(html,/\{\{(validation|archive|translations|methodNotes)\}\}/);
  }
  assert.equal(files['提交结果.html'],files['submit.html']);
  assert.deepEqual(JSON.parse(files['实验数据.json']).items,aggregate([]).items);
});

test('Every archived Chinese string has an English counterpart',()=>{
  const files=render(aggregate([]));
  const dictionary=JSON.parse(files['index.html'].match(/<script id="translations" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  function check(value){
    if (value && typeof value==='object') Object.values(value).forEach(check);
    if (typeof value==='string' && /\p{Script=Han}/u.test(value)) {
      assert.ok(Object.hasOwn(dictionary,value),value);
      assert.ok(dictionary[value].trim().length>0);
      assert.doesNotMatch(dictionary[value],/\p{Script=Han}/u);
    }
  }
  check(history);
  assert.equal(dictionary['实验总览'],'Experiments');
  assert.equal(dictionary['准确率'],'Accuracy');
});

test('English validation keeps the same JSON contract and field names',()=>{
  const record=sample();
  const original=structuredClone(record);
  assert.deepEqual(validate(record,'en'),{});
  assert.deepEqual(record,original);
  record.base.n++;
  const errors=validate(record,'en');
  assert.deepEqual(Object.keys(errors),Object.keys(validate(record,'zh')));
  assert.match(errors['base.n'],/counts differ/);
  assert.doesNotMatch(JSON.stringify(errors),/\p{Script=Han}/u);
});
