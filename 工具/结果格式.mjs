// 这个函数同时用于浏览器表单和 GitHub 上的校验。保持自包含，不访问文件或网络。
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

  // 标准 JSON.parse 遇到重复字段会静默使用最后一个值。逐个对象检查键名。
  function parseJSON(text) {
    const data = JSON.parse(text);
    const stack = [];
    for (const [token] of text.matchAll(/"(?:\\.|[^"\\])*"\s*:?|[{}]/gu)) {
      if (token==='{') stack.push(new Set());
      else if (token==='}') stack.pop();
      else if (token.endsWith(':')) {
        const key = JSON.parse(token.slice(0,-1));
        if (stack.at(-1).has(key)) throw Error('字段重复：'+key);
        stack.at(-1).add(key);
      }
    }
    return data;
  }

  function validate(record) {
    if (!isObject(record)) return {record:'请用一个 JSON 对象保存一条结果。'};
    const errors = {};
    function shape(obj, keys, field) {
      const extra = Object.keys(obj).filter(k => !keys.includes(k));
      if (extra.length) errors[field] = '请删除未定义的字段 ' + extra.join('、');
      for (const key of keys) {
        if (!Object.hasOwn(obj,key)) errors[(field==='record'?'':field+'.')+key] = '缺少这个字段，未测的可选指标填 null。';
      }
    }
    shape(record, fields, 'record');
    for (const [key,label] of Object.entries(labels)) {
      const text = record[key];
      const max = textLimits[key] || 500;
      if (typeof text !== 'string' || (!text.trim() && key!=='note' && !(key==='ref' && !record.paired))) {
        errors[key] = '请填写' + label + '。';
      } else if (text.length > max) {
        errors[key] = label + '最多 ' + max + ' 个字符。';
      } else if (text.includes('\n') && !['description','scoring','note'].includes(key)) {
        errors[key] = '请写在同一行。';
      } else if (text.trim() !== text || /[\x00-\x09\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(text)) {
        errors[key] = '请移除两端空白、制表符和控制字符。';
      } else if (unsafe.test(text)) {
        errors[key] = '疑似含本机路径、邮箱或凭据，请去除后再提交。';
      }
    }
    if (!account.test(record.author) || record.author?.length > 39)
      errors.author = '填写不带 @ 的 GitHub 用户名，只用字母、数字和中间的单个连字符。';
    if (typeof record.author==='string' && record.author.toLowerCase()==='replace-with-your-id')
      errors.author = '请把模板署名改为实际的 GitHub 用户名。';
    if (typeof record.note==='string' && record.note.includes('演示数据，请替换全部内容后提交。'))
      errors.note = '请把示例中的所有演示内容换成实测结果，再删除本条提示。';
    const date = record.date;
    const stamp = Date.parse(String(date)+'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0,10)!==date)
      errors.date = '填写真实的日历日期，格式为 YYYY-MM-DD。';
    for (const [key,values] of Object.entries({
      cat: categories, panel: Object.keys(panels), status: ['已完成','阶段结果'], timing:['整答','仅计生成','未计时']
    })) {
      if (!values.includes(record[key])) errors[key] = '可选值为 ' + values.join('、') + '。';
    }
    for (const key of ['study','name']) {
      if (/^[a-z]{1,3}\d*$/i.test(record[key])) errors[key] = '用研究对象和方法说明实验，避免只写内部编号。';
    }
    if (typeof record.paired!=='boolean') errors.paired = '请确认是否使用同一批题目和相同评测条件。';
    if (record.paired===false && record.ref!=='') errors.ref = '单组评测的对照名称填空字符串。';
    if (record.paired===false && record.base!==null) errors.base = '单组评测的 base 必须是 null。';

    function metrics(key) {
      const m = record[key];
      if (!isObject(m)) { errors[key] = '请填写这一组的指标对象。'; return; }
      shape(m, measures, key);
      if (!Number.isSafeInteger(m.n) || m.n<=0) errors[key+'.n'] = '题数必须为正整数。';
      for (const k of ['correct','truncated','invalid']) {
        if (k!=='correct' && m[k]===null) continue;
        if (!Number.isSafeInteger(m[k]) || m[k]<0 || m[k]>m.n) errors[key+'.'+k] = '请填 0 到总题数之间的整数。';
      }
      for (const k of ['mean','p95']) {
        if (record.timing==='未计时') {
          if (m[k]!==null) errors[key+'.'+k] = '未计时请填 null。';
        } else if (!(k==='p95' && m[k]===null) && (!Number.isFinite(m[k]) || m[k]<=0)) {
          errors[key+'.'+k] = '用时以秒为单位，须为正数。未计时请修改计时方式。';
        }
      }
      if (m.tokens!==null && (!Number.isFinite(m.tokens) || m.tokens<0)) errors[key+'.tokens'] = '输出词元数填非负数或 null。';
    }
    metrics('value');
    if (record.paired===true) {
      metrics('base');
      if (isObject(record.base) && isObject(record.value) && record.base.n!==record.value.n)
        errors['base.n'] = '两组题数不同。请取共同样本重新统计，或提交单组评测。';
    }
    return errors;
  }

  function filename(r) {
    const label = (r.name+'_'+r.panel).normalize('NFC').replace(/[^\p{L}\p{N}.-]+/gu,'_');
    return r.author+'_'+Array.from(label).slice(0,45).join('')+'_'+r.date+'.json';
  }
  return {validate,filename,parseJSON};
}
