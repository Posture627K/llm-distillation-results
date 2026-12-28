import { readFileSync, writeFileSync, readdirSync, mkdirSync, lstatSync } from 'node:fs';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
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

function entries(dir) {
  if (!lstatSync(dir).isDirectory()) throw Error(basename(dir)+' 须为普通目录，不能是符号链接。');
  const names = readdirSync(dir).sort();
  const seen = new Map();
  for (const name of names) {
    const key = name.normalize('NFKC').toLowerCase();
    if (seen.has(key)) throw Error(name+' 与 '+seen.get(key)+' 重名，请统一大小写和字符形式。');
    seen.set(key,name);
  }
  return names;
}

function checkLogin(login) {
  if (login.length>39 || !/^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/.test(login) ||
      login.toLowerCase()==='replace-with-your-id')
    throw Error('请使用 results/<GitHub 用户名>/<文件名>.json 目录结构。');
}

function readSubmission(path, login) {
  const info = lstatSync(path);
  if (!info.isFile() || !path.endsWith('.json')) throw Error('只接受普通 .json 文件，不允许子目录或符号链接。');
  if (info.size>65536) throw Error('文件超过 64 KiB，请只提交汇总指标。');
  const r = parseSubmission(new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(path)),basename(path));
  if (login && r.author!==login) throw Error('作者、文件名前缀和 GitHub 用户名目录必须完全一致，包括大小写。');
  return r;
}

// Standalone downloads can be checked before they are moved into results/.
export function checkFile(file, dir=join(root,'results')) {
  const path = resolve(file);
  const local = relative(dir,path);
  if (isAbsolute(local) || local==='..' || local.startsWith('..'+sep)) return readSubmission(path);
  const parts = local.split(sep);
  if (parts.length!==2) throw Error('文件应直接保存在 results/<GitHub 用户名>/ 下。');
  const [login,name] = parts;
  checkLogin(login);
  if (!entries(dir).includes(login) || !entries(join(dir,login)).includes(name))
    throw Error('请核对目录名和文件名，包括大小写。');
  return readSubmission(path,login);
}

export function recordIdentity(r) {
  return JSON.stringify([r.author,r.date,r.study,r.name,r.model,r.panel,r.scope,r.ref]).normalize('NFKC').toLowerCase();
}

export function collect(dir) {
  const result = [], seen = new Map(), failures = [];
  for (const login of entries(dir)) {
    const folder = join(dir,login);
    if (login==='README.md' && lstatSync(folder).isFile()) continue;
    try {
      checkLogin(login);
      for (const name of entries(folder)) {
        const path = join(folder,name);
        const source = 'results/'+login+'/'+name;
        try {
          if (name==='.gitkeep') {
            const info = lstatSync(path);
            if (!info.isFile() || info.size) throw Error('.gitkeep 必须是空的普通文件。');
            continue;
          }
          const r = readSubmission(path,login);
          const identity = recordIdentity(r);
          if (seen.has(identity)) throw Error('与 '+seen.get(identity)+' 重复。更正请修改原文件，多次运行请在方案名写明区别。');
          seen.set(identity,source);
          result.push({...r, timingMode:r.timing, timing:r.timing==='整答'?'':r.timing,
            code:'', alt:'', other:null, extra:[], source});
        } catch (error) {
          failures.push(source+' — '+error.message);
        }
      }
    } catch (error) {
      failures.push('results/'+login+' — '+error.message);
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
      const record = checkFile(f);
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
