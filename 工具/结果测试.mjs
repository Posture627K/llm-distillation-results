import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { history, aggregate, render, parseSubmission, collect, validate, filename } from './生成网站.mjs';

function sample(type='同题对照') {
  const r = JSON.parse(readFileSync(new URL('../模板/'+type+'.json', import.meta.url),'utf8'));
  return {...r,author:'test-researcher',note:''};
}
function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(),'实验结果测试-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}

test('原始快照完整，保留分组、评分与作者',()=>{
  const original = readFileSync(new URL('../历史实验.json',import.meta.url));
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
  for (const type of ['单组评测','同题对照']) {
    const text = readFileSync(new URL('../模板/'+type+'.json',import.meta.url),'utf8');
    assert.throws(()=>parseSubmission(text),/模板署名/);
    const r = sample(type);
    r.value.correct = 0;
    assert.deepEqual(validate(r),{});
    writeFileSync(join(dir,filename(r)),JSON.stringify(r));
  }
  const records = collect(dir);
  assert.equal(records.length,2);
  assert.ok(records.every(r=>r.value.correct===0 && r.source.startsWith('实验结果/')));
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
  const r=sample('单组评测');
  delete r.value.tokens;
  assert.ok(validate(r)['value.tokens']);
  assert.throws(()=>parseSubmission('{"name":"初次","name":"重复"}'),/字段重复/);
  assert.throws(()=>parseSubmission('[]'),/JSON 对象/);
  assert.throws(()=>parseSubmission(JSON.stringify(sample()),'另一人_方案_2026-12-01.json'),/文件名/);
});

test('避免重复收录，允许不同作者对同一方法分别复测',t=>{
  const dir=scratch(t), r=sample();
  writeFileSync(join(dir,filename(r)),JSON.stringify(r));
  const other={...r,author:'another-researcher'};
  writeFileSync(join(dir,filename(other)),JSON.stringify(other));
  assert.equal(collect(dir).length,2);
  writeFileSync(join(dir,filename(r).replace('千问','复本')),JSON.stringify(r));
  assert.throws(()=>collect(dir),/重复/);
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
  assert.ok(html.includes('提交结果.html'));
});

test('表单使用相同的校验逻辑，在线导出的文件名可以直接提交',()=>{
  const html=render(aggregate([]))['提交结果.html'];
  const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const r=sample();
  const run=()=>runInNewContext(code+'\nJSON.stringify([filename(record),validate(record)])',{record:r},{timeout:2000});
  const [name,errors]=JSON.parse(run());
  assert.deepEqual(errors,{});
  assert.deepEqual(parseSubmission(JSON.stringify(r),name),r);
  r.base.n++;
  assert.deepEqual(JSON.parse(run())[1],validate(r));
});
