import { readFileSync, writeFileSync, readdirSync, mkdirSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';
import { createFormat } from './format.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(root,file), 'utf8');
export const history = JSON.parse(read('archive.json'));
const categories = history.categories;
const panels = {...history.panels, '其他题集':'其他题集'};
export const { validate, filename, parseJSON } = createFormat(categories, panels);
const formCode = [
  'const categories = ' + JSON.stringify(categories) + ';',
  'const panels = ' + JSON.stringify(panels) + ';',
  'const {validate,filename,parseJSON} = (' + createFormat.toString() + ')(categories, panels);'
].join('\n');

export function parseSubmission(text, file) {
  const r = parseJSON(text);
  const errors = validate(r);
  if (Object.keys(errors).length)
    throw Error(Object.entries(errors).map(([k,v])=>k+' — '+v).join('\n'));
  if (file && (!file.startsWith(r.author+'_') || !file.endsWith('_'+r.date+'.json') ||
      !/^[\p{L}\p{N}.-]+_[\p{L}\p{N}._-]+_\d{4}-\d\d-\d\d\.json$/u.test(file)))
    throw Error('文件名须包含署名、实验名称和评测日期，建议使用 '+filename(r));
  return r;
}

export function collect(dir) {
  const result = [], seen = new Map(), failures = [];
  for (const file of readdirSync(dir, {withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)) {
    const name = file.name;
    if (name==='README.md' && file.isFile()) continue;
    try {
      if (!file.isFile() || !name.endsWith('.json')) throw Error('只接受当前目录下的普通 .json 文件，一条记录一个文件。');
      const path = join(dir,name);
      if (statSync(path).size>65536) throw Error('文件超过 64 KiB，请只提交汇总指标。');
      const r = parseSubmission(new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(path)),name);
      const identity = JSON.stringify([r.author,r.date,r.study,r.name,r.model,r.panel,r.scope,r.ref]).normalize('NFKC').toLowerCase();
      if (seen.has(identity)) throw Error('与 '+seen.get(identity)+' 重复。更正请修改原文件，多次运行请在方案名写明区别。');
      seen.set(identity,name);
      result.push({...r, timingMode:r.timing, timing:r.timing==='整答'?'':r.timing,
        code:'', alt:'', other:null, extra:[], source:'results/'+name});
    } catch (error) {
      failures.push(name+' — '+error.message);
    }
  }
  if (failures.length) throw Error(failures.join('\n'));
  return result;
}

export function aggregate(submissions, now=new Date()) {
  const items = history.items.map(r=>({...r,author:'Posture627K'})).concat(submissions);
  const beijing = new Date(now.getTime()+8*3600000).toISOString().slice(0,16).replace('T',' ');
  const updated = submissions.length ? beijing : history.updated;
  return {items,categories,panels,updated,historyUpdated:history.updated};
}

// Escape JSON before embedding it in a script element.
const inline = obj => JSON.stringify(obj).replaceAll('<','\\u003c');
export function render(data) {
  const methods = data.items.map(r=>r.description);
  const archive = {...data, items:data.items.map(({description,...rest})=>rest)};
  const translations = Object.assign({}, ...['records','methods','details','help','ui'].map(name=>JSON.parse(read('locales/'+name+'.en.json'))));
  const page = read('pages/index.html').replace(/\{\{(archive|methodNotes|translations)\}\}/g,
    (_,key)=>inline(key==='archive'?archive:key==='methodNotes'?methods:translations));
  const form = read('pages/submit.html').replace('{{validation}}',()=>formCode);
  for (const html of [page,form])
    for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(match[1]);
  return {'index.html':page, 'submit.html':form, '提交结果.html':form, '实验数据.json':JSON.stringify(data,null,2)+'\n'};
}

function main(args) {
  if (args[0]==='--检查') args[0]='--check';
  if (args[0]==='--check' && args.length>1) {
    for (const f of args.slice(1)) {
      const record = parseSubmission(readFileSync(f,'utf8').replace(/^\uFEFF/,''),basename(f));
      console.log('格式通过', f, record.author, record.name);
    }
    return;
  }
  if (args.length && (args[0]!=='--check' || args.length>1))
    throw Error('使用 node scripts/build.mjs [--check [文件.json ...]]');
  const submissions = collect(join(root,'results'));
  const data = aggregate(submissions);
  console.log('历史记录',history.items.length,'投稿',submissions.length,'实验组',new Set(data.items.map(r=>r.study)).size,
    '记录',data.items.length,'同题对照',data.items.filter(r=>r.value && r.base).length);
  if (args[0]==='--check') return;
  const files = render(data);
  const out = join(root,'dist');
  mkdirSync(out,{recursive:true});
  for (const [file,content] of Object.entries(files)) writeFileSync(join(out,file),content);
  console.log('网页已生成，可用浏览器直接打开 dist/index.html');
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); }
  catch (error) {
    // Emit errors as plain text, including in CI.
    for (const line of error.message.split(/[\r\n]+/)) console.error('检查未通过 | '+line);
    process.exitCode=1;
  }
}
