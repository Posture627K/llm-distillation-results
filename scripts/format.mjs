// The build embeds this function directly into the form. Keep it self-contained and offline.
export function createFormat(categories, panels) {
  const labels = {
    author: 'GitHub 用户名', date: '评测日期', study: '实验组', name: '实验方案',
    cat: '实验分类', panel: '评测范围', scope: '题集和样本范围', model: '模型版本',
    description: '方法说明', hardware: '硬件与推理环境', scoring: '评分规则',
    timing: '计时方式', status: '完成状态', limit: '条件与限制', note: '补充说明', ref: '对照名称'
  };
  const fields = [...Object.keys(labels), 'paired', 'value', 'base'];
  const measures = ['n', 'correct', 'mean', 'p95', 'tokens', 'truncated', 'invalid'];
  const isObject = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const account = /^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/;
  const textLimits = { author:39, study:100, name:100, model:120, scope:200, ref:120, description:2000, note:1000 };
  const unsafe = /(?:file:\/\/|(?:^|[\s"'(（])(?:\/(?:home|Users|root|tmp|mnt|data)\/|[a-z]:[\\/])|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:gh[pousr]_|github_pat_|sk-)[\w-]{12,}|-----BEGIN [^-]*PRIVATE KEY-----|(?:api[_ -]?key|password|access_token)\s*[:=])/i;

  // Detect duplicate keys in each object before accepting the last value chosen by JSON.parse.
  function parseJSON(text, lang = 'zh') {
    const data = JSON.parse(text);
    const stack = [];
    for (const [token] of text.matchAll(/"(?:\\.|[^"\\])*"\s*:?|[{}]/gu)) {
      if (token==='{') stack.push(new Set());
      else if (token==='}') stack.pop();
      else if (token.endsWith(':')) {
        const key = JSON.parse(token.slice(0,-1));
        if (stack.at(-1).has(key)) {
          const error = Error((lang==='en'?'Duplicate field — ':'字段重复：')+key);
          error.duplicateField = key;
          throw error;
        }
        stack.at(-1).add(key);
      }
    }
    return data;
  }

  function validate(record, lang = 'zh') {
    const msg = (zh,en) => lang==='en' ? en : zh;
    if (!isObject(record)) return {record:msg('请用一个 JSON 对象保存一条结果。','Submit one JSON object per result.')};
    const errors = {};
    function shape(obj, keys, field) {
      const extra = Object.keys(obj).filter(k => !keys.includes(k));
      if (extra.length) errors[field] = msg('请删除未定义的字段 ' + extra.join('、'),'Remove unrecognized fields — ' + extra.join(', '));
      for (const key of keys) {
        if (!Object.hasOwn(obj,key)) errors[(field==='record'?'':field+'.')+key] = msg('缺少这个字段，未测的可选指标填 null。','This field is missing. Use null for an unmeasured optional metric.');
      }
    }
    shape(record, fields, 'record');
    for (const [key,label] of Object.entries(labels)) {
      const text = record[key];
      const max = textLimits[key] || 500;
      if (typeof text !== 'string' || (!text.trim() && key!=='note' && !(key==='ref' && !record.paired))) {
        errors[key] = msg('请填写' + label + '。','This field is required.');
      } else if (text.length > max) {
        errors[key] = msg(label + '最多 ' + max + ' 个字符。','Use at most ' + max + ' characters.');
      } else if (text.includes('\n') && !['description','scoring','note'].includes(key)) {
        errors[key] = msg('请写在同一行。','Use a single line.');
      } else if (text.trim() !== text || /[\x00-\x09\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(text)) {
        errors[key] = msg('请移除两端空白、制表符和控制字符。','Remove leading and trailing spaces, tabs and control characters.');
      } else if (unsafe.test(text)) {
        errors[key] = msg('疑似含本机路径、邮箱或凭据，请去除后再提交。','Remove local paths, email addresses and credentials before submitting.');
      }
    }
    if (!account.test(record.author) || record.author?.length > 39)
      errors.author = msg('填写不带 @ 的 GitHub 用户名，只用字母、数字和中间的单个连字符。','Use your GitHub username without @. Use letters and digits, with single hyphens between them.');
    if (typeof record.author==='string' && record.author.toLowerCase()==='replace-with-your-id')
      errors.author = msg('请把模板署名改为实际的 GitHub 用户名。','Replace the example username with your GitHub username.');
    if (typeof record.note==='string' && record.note.includes('演示数据，请替换全部内容后提交。'))
      errors.note = msg('请把示例中的所有演示内容换成实测结果，再删除本条提示。','Replace all example data with your measurements, then remove this note.');
    const date = record.date;
    const stamp = Date.parse(String(date)+'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0,10)!==date)
      errors.date = msg('填写真实的日历日期，格式为 YYYY-MM-DD。','Enter a valid date in YYYY-MM-DD format.');
    for (const [key,values] of Object.entries({
      cat: categories, panel: Object.keys(panels), status: ['已完成','阶段结果'], timing:['整答','仅计生成','未计时']
    })) {
      if (!values.includes(record[key])) errors[key] = msg('可选值为 ' + values.join('、') + '。','Choose a valid option from the list.');
    }
    for (const key of ['study','name']) {
      if (/^[a-z]{1,3}\d*$/i.test(record[key])) errors[key] = msg('用研究对象和方法说明实验，避免只写内部编号。','Describe the research topic and method instead of using an internal code.');
    }
    if (typeof record.paired!=='boolean') errors.paired = msg('请确认是否使用同一批题目和相同评测条件。','Specify whether both runs used the same questions and evaluation conditions.');
    if (record.paired===false && record.ref!=='') errors.ref = msg('单组评测的对照名称填空字符串。','Set ref to an empty string for a single run.');
    if (record.paired===false && record.base!==null) errors.base = msg('单组评测的 base 必须是 null。','Set base to null for a single run.');

    function metrics(key) {
      const m = record[key];
      if (!isObject(m)) { errors[key] = msg('请填写这一组的指标对象。','Provide a metrics object for this run.'); return; }
      shape(m, measures, key);
      if (!Number.isSafeInteger(m.n) || m.n<=0) errors[key+'.n'] = msg('题数必须为正整数。','Enter a positive whole number of questions.');
      for (const k of ['correct','truncated','invalid']) {
        if (k!=='correct' && m[k]===null) continue;
        if (!Number.isSafeInteger(m[k]) || m[k]<0 || m[k]>m.n) errors[key+'.'+k] = msg('请填 0 到总题数之间的整数。','Enter a whole number from 0 to the total question count.');
      }
      for (const k of ['mean','p95']) {
        if (record.timing==='未计时') {
          if (m[k]!==null) errors[key+'.'+k] = msg('未计时请填 null。','Use null when timing was not measured.');
        } else if (!(k==='p95' && m[k]===null) && (!Number.isFinite(m[k]) || m[k]<=0)) {
          errors[key+'.'+k] = msg('用时以秒为单位，须为正数。未计时请修改计时方式。','Enter a positive time in seconds or change the timing mode.');
        }
      }
      if (m.tokens!==null && (!Number.isFinite(m.tokens) || m.tokens<0)) errors[key+'.tokens'] = msg('输出词元数填非负数或 null。','Enter a nonnegative output token count or null.');
    }
    metrics('value');
    if (record.paired===true) {
      metrics('base');
      if (isObject(record.base) && isObject(record.value) && record.base.n!==record.value.n)
        errors['base.n'] = msg('两组题数不同。请取共同样本重新统计，或提交单组评测。','The question counts differ. Recalculate both runs on the same questions or submit a single run.');
    }
    return errors;
  }

  function filename(r) {
    const label = (r.name+'_'+r.panel).normalize('NFC').replace(/[^\p{L}\p{N}.-]+/gu,'_');
    return r.author+'_'+Array.from(label).slice(0,45).join('')+'_'+r.date+'.json';
  }
  return {validate,filename,parseJSON};
}
