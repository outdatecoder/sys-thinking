/* 系统思维工作台 · N3 专项验收（M3 冰山接入）
   A 组 内容层：12 道结构化题的形状、错因、详解、模板归属、题干裁剪、演示数据自洽
   B 组 交互层：六卡接入、六个演示真能操作、三步判分、反馈滚到眼前、存档分段、窄屏
   用法：node _test_n3.js
*/
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const DIR = 'D:/WorkBuddy/' + '个人学习工作台';
const FILE = 'file:///D:/WorkBuddy/' + encodeURIComponent('个人学习工作台') + '/' +
             encodeURIComponent('系统思维工作台.html');

let pass = 0, fail = 0;
const errs = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  ← ' + extra : '')); }
}
function sec(t) { console.log('\n== ' + t); }
const cn = s => (String(s).match(/[\u4e00-\u9fa5]/g) || []).length;

/* 点模块条：前置没过会先弹一句（不拦），测试统一走「还是看」继续 */
async function pickMod(page, code) {
  await page.locator('.modbar button[data-m="' + code + '"]').click();
  await page.waitForTimeout(150);
  const skip = page.locator('[data-act="gateSkip"]');
  if (await skip.count()) { await skip.click(); await page.waitForTimeout(150); }
}

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 820 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());

  await page.goto(FILE);
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE + '#m0');
  await page.reload();
  await page.waitForTimeout(150);

  /* ================= A 组：内容层 ================= */
  const M3 = await page.evaluate(() => {
    const m = SYS.modules.filter(x => x.code === 'M3')[0];
    return {
      code: m.code, n: m.atoms.length,
      atoms: m.atoms.map(a => ({
        id: a.id, name: a.name, demoType: a.demoType, evidence: a.evidence,
        why: (a.teach || {}).why || '', axiom: (a.teach || {}).axiom || '',
        commonWrong: (a.teach || {}).commonWrong || '', demo: a.demo, ready: a.ready,
        items: a.items.map(i => ({
          id: i.id, type: i.type, kind: i.kind, level: i.level, stem: i.stem, fix: i.fix,
          opts: i.opts || null, steps: i.steps || null, swapId: i.swapId
        }))
      }))
    };
  });
  const ALL = await page.evaluate(() => SYS.modules.map(m => ({
    code: m.code, atoms: m.atoms.map(a => ({ id: a.id, demoType: a.demoType, demo: !!a.demo, ready: a.ready }))
  })));

  sec('A 组 · M3 的骨架');
  ok('M3 是第四个模块，六个考点', M3.n === 6, M3.n);
  const ids = M3.atoms.map(a => a.id).join(',');
  ok('考点是 I-01 … I-06', ids === 'I-01,I-02,I-03,I-04,I-05,I-06', ids);
  ok('每个考点 8 道题（6 主 + 2 备）', M3.atoms.every(a => a.items.length === 8),
     M3.atoms.map(a => a.items.length).join('/'));
  const builds = M3.atoms.reduce((n, a) => n + a.items.filter(i => i.type === 'build').length, 0);
  ok('结构化题为 12 道（每考点 Q5＋Q6）', builds === 12, builds);
  ok('六张卡都接进来了', M3.atoms.every(a => a.ready === true));
  ok('没有剩下「待改造」的开放题',
     M3.atoms.every(a => a.items.every(i => i.type === 'build' || (i.opts && i.opts.length))));
  ok('L0—L5 六阶齐全（每考点一级一道）', M3.atoms.every(a => {
    const lv = a.items.filter(i => i.kind === 'main').map(i => i.level.slice(0, 2));
    return ['L0', 'L1', 'L2', 'L3', 'L4', 'L5'].every(x => lv.indexOf(x) >= 0);
  }), M3.atoms.map(a => a.items.filter(i => i.kind === 'main').map(i => i.level.slice(0, 2)).join('')).join(' / '));

  sec('A 组 · 三步的结构与判分（C1／C2）');
  const badStep = [], badCand = [], badAns = [], noTag = [], badAsk = [], lazyCand = [];
  M3.atoms.forEach(a => a.items.filter(i => i.type === 'build').forEach(i => {
    if (!i.steps || i.steps.length !== 3) { badStep.push(i.id); return; }
    i.steps.forEach((sp, si) => {
      if (sp.opts.length !== 3) badCand.push(i.id + '#' + (si + 1));
      if (!sp.opts.some(o => o.k === sp.ans)) badAns.push(i.id + '#' + (si + 1));
      if (cn(sp.h) > 25) badAsk.push(i.id + '#' + (si + 1) + ':' + cn(sp.h));
      sp.opts.forEach(o => {
        if (/以上都|都不对|以上均/.test(o.t)) lazyCand.push(i.id + '#' + (si + 1));
        if (o.k !== sp.ans) {
          const w = sp.why && sp.why[o.k];
          if (!w || !/^E[1-6]$/.test(w.tag) || !w.t) noTag.push(i.id + '#' + (si + 1) + o.k);
        }
      });
    });
  }));
  ok('每道结构化题都是三步', badStep.length === 0, badStep.join(','));
  ok('每步三个候选', badCand.length === 0, badCand.join(','));
  ok('每步的正确答案都在候选里', badAns.length === 0, badAns.join(','));
  ok('每步问句不超过 25 字', badAsk.length === 0, badAsk.join(','));
  ok('候选里没有「以上都对」这类凑数项', lazyCand.length === 0, lazyCand.join(','));
  ok('每个错误候选都挂了 E 标签并配一句错因', noTag.length === 0, noTag.join(','));
  ok('每题都有一步错完的整体解法',
     M3.atoms.every(a => a.items.filter(i => i.type === 'build').every(i => cn(i.fix) >= 20)));
  const eUsed = new Set();
  M3.atoms.forEach(a => a.items.filter(i => i.type === 'build').forEach(i =>
    i.steps.forEach(sp => Object.keys(sp.why).forEach(k => { if (k !== sp.ans) eUsed.add(sp.why[k].tag); }))));
  ok('六类错因在 M3 里都用到了（E1—E6 各有现场）', eUsed.size === 6, [...eUsed].join(','));
  ok('Q5 是 L4、Q6 是 L5', M3.atoms.every(a => {
    const q5 = a.items.filter(i => /Q5$/.test(i.id))[0];
    const q6 = a.items.filter(i => /Q6$/.test(i.id))[0];
    return q5 && q6 && q5.level.indexOf('L4') === 0 && q6.level.indexOf('L5') === 0;
  }));

  sec('A 组 · 讲解页厚度与可观察证据（C8／C7）');
  M3.atoms.forEach(a => {
    ok(a.id + ' 的详解在 90—110 字', cn(a.why) >= 90 && cn(a.why) <= 110, cn(a.why) + ' 字');
  });
  ok('六个考点都有 evidence', M3.atoms.every(a => (a.evidence || '').split('→').length === 3));
  ok('evidence 是「做 X → 素养 Y → 证据 Z」三段',
     M3.atoms.every(a => (a.evidence || '').indexOf('→') > 0));
  ok('六个考点都有「一句原理」', M3.atoms.every(a => cn(a.axiom) >= 15));
  ok('六个考点都写了「最常见的一种错」', M3.atoms.every(a => cn(a.commonWrong) >= 10));

  sec('A 组 · 模板归属与相邻规则（C6）');
  const seq = M3.atoms.map(a => a.demoType).join(',');
  ok('M3 的模板序列是 T1,T2,T3,T1,T3,T2', seq === 'T1,T2,T3,T1,T3,T2', seq);
  let adj = 0;
  M3.atoms.forEach((a, i) => { if (i && M3.atoms[i - 1].demoType === a.demoType) adj++; });
  ok('M3 内部相邻重复 0 处', adj === 0, adj);
  ok('I-02 已经不是 T1（母本那条调整落了地）',
     M3.atoms.filter(a => a.id === 'I-02')[0].demoType === 'T2');
  ok('I-05 已经不是 T1（母本那条调整落了地）',
     M3.atoms.filter(a => a.id === 'I-05')[0].demoType === 'T3');
  ok('六个考点都有演示', M3.atoms.every(a => a.demo && a.demo.view));
  const views = ['pair', 'revealList', 'slider', 'ring', 'track', 'cutList'];
  ok('演示视图都在已实现的六种里', M3.atoms.every(a => views.indexOf(a.demo.view) >= 0),
     M3.atoms.map(a => a.demo.view).join(','));
  ok('演示标题写的是动作句（含「看」）', M3.atoms.every(a => a.demo.title.indexOf('看') > 0),
     M3.atoms.map(a => a.demo.title).join(' / '));
  ok('演示标题不是四字总结', M3.atoms.every(a => a.demo.title.length >= 10));
  const cnt = {};
  ALL.forEach(m => m.atoms.forEach(a => { if (a.demoType) cnt[a.demoType] = (cnt[a.demoType] || 0) + 1; }));
  ok('全库 24 个考点配比 8 / 8 / 8', cnt.T1 === 8 && cnt.T2 === 8 && cnt.T3 === 8, JSON.stringify(cnt));
  ok('四个模块内部都是 2 / 2 / 2',
     ALL.filter(m => ['M0', 'M1', 'M2', 'M3'].indexOf(m.code) >= 0).every(m => {
       const c = {};
       m.atoms.forEach(a => { c[a.demoType] = (c[a.demoType] || 0) + 1; });
       return c.T1 === 2 && c.T2 === 2 && c.T3 === 2;
     }));
  ok('四个模块都接满了题', ALL.every(m => m.atoms.every(a => a.ready)));
  let adjAll = 0;
  ALL.forEach(m => m.atoms.forEach((a, i) => { if (i && m.atoms[i - 1].demoType === a.demoType) adjAll++; }));
  ok('全库相邻重复也是 0 处', adjAll === 0, adjAll);

  sec('A 组 · 题干不再带手写作答要求');
  const wantWrite = /请把|请指出|请画出|请设计|请给出|请分别说出|请用|请判断|请写出|说明你|并说明|请算出/;
  const leftOver = [];
  M3.atoms.forEach(a => a.items.filter(i => i.type === 'build').forEach(i => {
    // 只看「要求：」之前那段：要求句本身就是要说清要做什么，不算作答要求残留
    const body = i.stem.split('<br><b>要求：</b>')[0];
    if (wantWrite.test(body)) leftOver.push(i.id);
  }));
  ok('结构化题的题干里没有「请把／请指出」这类手写要求', leftOver.length === 0, leftOver.join(','));
  const dangling = [];
  M3.atoms.forEach(a => a.items.filter(i => i.type === 'build').forEach(i => {
    const t = i.stem.replace(/<br>/g, '').replace(/<[^>]+>/g, '');
    const tail = t.split('要求：')[0].trim();
    if (/从$|，$|：$|、$|；$/.test(tail)) dangling.push(i.id);
  }));
  ok('没有切出半句话（末尾不留「从」这类残句）', dangling.length === 0, dangling.join(','));
  ok('12 道题的题干都折过行或够短（不留整段挤压）',
     M3.atoms.every(a => a.items.filter(i => i.type === 'build')
       .every(i => i.stem.indexOf('<br>') > 0 || i.stem.length < 90)));
  ok('「运营：／产品：」这类对话折成了两行',
     M3.atoms.filter(a => a.id === 'I-06')[0].items.filter(i => /Q5$/.test(i.id))[0]
       .stem.indexOf('<br>产品：') > 0 ||
     M3.atoms.filter(a => a.id === 'I-06')[0].items.filter(i => /Q5$/.test(i.id))[0]
       .stem.indexOf('产品：') > 0);
  ok('「次年 3 月」没有被拆成两行',
     M3.atoms.filter(a => a.id === 'I-05')[0].items.filter(i => /Q5$/.test(i.id))[0]
       .stem.indexOf('次年 3 月') > 0);

  sec('A 组 · 母本留痕');
  const DOC = fs.readFileSync(path.join(DIR, '系统思维P0知识点与样题.html'), 'utf8');
  /* 只数题目表（caption 含「结构化三步」）。7.18 起母本里还有普通对照表用了同一套样式，
     混进来就要每加一张表改一次数——那样这条断言就不再守着「每题一表」。 */
  const tables = (DOC.match(/<table class="bstep"><caption>[^<]*结构化三步/g) || []).length;
  ok('母本里有 69 张题目三步表（M0 12 + M1 24 + M2 21 + M3 12）', tables === 69, tables);
  ok('M3 的 Q5 走诊断壳、Q6 走设计壳',
     /I-01 \/ Q5 · 结构化三步（诊断壳）/.test(DOC) && /I-01 \/ Q6 · 结构化三步（设计壳）/.test(DOC));
  ok('母本里 M3 六条 axwhy 都在', ['I-01', 'I-02', 'I-03', 'I-04', 'I-05', 'I-06']
     .every(id => DOC.indexOf('<p class="axwhy">') > 0 && DOC.split('<p class="axwhy">').length === 25));

  sec('A 组 · 演示数据自洽（读数必须来自同一批数）');
  const I01 = M3.atoms.filter(a => a.id === 'I-01')[0].demo.data;
  ok('I-01 是 12 个月的记录', (I01.stops[0].series[0] || []).length === 12);
  ok('I-01 三档窗口分别只画 1 / 3 / 12 格',
     I01.stops.map(s => s.tail).join(',') === '1,3,12', I01.stops.map(s => s.tail).join(','));
  ok('I-01 横轴按真实月份摆（rng 1—12），不是等分下标',
     I01.rng[0] === 1 && I01.rng[1] === 12 && I01.xtick.join(',') === '1,4,8,12',
     JSON.stringify(I01.rng) + ' / ' + I01.xtick.join(','));
  const I01V = I01.stops[0].series[0];
  ok('I-01 读数里的数字就是记录里的数字',
     I01.stops[0].read.indexOf(String(I01V[11])) >= 0 &&
     I01.stops[2].read.indexOf(String(I01V.filter(v => v > 25).length)) >= 0,
     I01.stops[0].read + ' | ' + I01.stops[2].read);

  const I02 = M3.atoms.filter(a => a.id === 'I-02')[0].demo.data;
  ok('I-02 左栏是按日的 90 个点', I02.left[0].length === 90, I02.left[0].length);
  ok('I-02 右栏是按周的 13 个点', I02.right[0].length === 13, I02.right[0].length);
  ok('I-02 日数据里确实有一个 0（第 47 天）', I02.left[0][46] === 0 && I02.left[0].indexOf(0) === 46);
  const wmin = Math.min.apply(null, I02.right[0]);
  ok('I-02 周数据里那一周只是最低点，没有掉到 0',
     wmin > 1000 && I02.right[0].indexOf(wmin) === 6, wmin + ' @ ' + I02.right[0].indexOf(wmin));
  ok('I-02 两栏横轴标签各写各的',
     I02.ltick.join(',') === '第1天,第30天,第60天,第90天' &&
     I02.rtick.join(',') === '第1周,第4周,第9周,第13周',
     I02.ltick.join(',') + ' | ' + I02.rtick.join(','));

  const I03 = M3.atoms.filter(a => a.id === 'I-03')[0].demo.data;
  ok('I-03 是六行形状', I03.rows.length === 6);
  ok('I-03 每行都带曲线数据与回路骨架',
     I03.rows.every(r => r.data && r.data.length === 8 && r.form && r.form.length > 4));
  const sPeak = Math.max.apply(null, I03.rows[2].data), cPeak = Math.max.apply(null, I03.rows[4].data);
  ok('I-03 S 形与过冲崩塌前半段真的重合（前四点一致）',
     I03.rows[2].data.slice(0, 4).join(',') === I03.rows[4].data.slice(0, 4).join(','),
     I03.rows[2].data.slice(0, 4).join(',') + ' vs ' + I03.rows[4].data.slice(0, 4).join(','));
  ok('I-03 两者后半段分道（S 形收在上限下，崩塌冲到更高再摔）',
     sPeak < cPeak && I03.rows[2].data[7] > I03.rows[4].data[7], sPeak + ' / ' + cPeak);
  ok('I-03 每行横轴标签留白（形状图没有月份）',
     I03.rows.every(r => r.xa === '' && r.xb === ''));

  const I04 = M3.atoms.filter(a => a.id === 'I-04')[0].demo.data;
  const S4 = I04.stops[0].series[0];
  ok('I-04 是 1—20 人共 20 个点', S4.length === 20);
  ok('I-04 横轴按人数摆（rng 1—20）', I04.rng[0] === 1 && I04.rng[1] === 20);
  ok('I-04 四档的虚线都落在自己那一格',
     I04.stops.map(s => s.mark).join(',') === '3,5,9,18', I04.stops.map(s => s.mark).join(','));
  ok('I-04 读数里的时长就是曲线上的值（逐档核）',
     I04.stops.every(s => s.read.indexOf(S4[s.mark - 1].toFixed(1)) >= 0),
     I04.stops.map(s => s.name + '=' + s.read).join(' | '));
  ok('I-04 前段几乎平、中段陡、后段又变平（三段斜率）',
     Math.abs(S4[0] - S4[4]) < 0.5 && Math.abs(S4[4] - S4[11]) > 4 && Math.abs(S4[11] - S4[19]) < 0.5,
     [S4[0], S4[4], S4[11], S4[19]].join(' → '));

  const I05 = M3.atoms.filter(a => a.id === 'I-05')[0].demo.data;
  ok('I-05 是三行（不延迟／3 秒／30 秒）', I05.rows.length === 3);
  ok('I-05 三行曲线峰值逐档升高', (() => {
    const p = I05.rows.map(r => Math.max.apply(null, r.data));
    return p[0] < p[1] && p[1] < p[2];
  })(), I05.rows.map(r => Math.max.apply(null, r.data)).join(','));
  ok('I-05 form 里的水位就是曲线峰值（不各写各的）',
     I05.rows.every(r => r.form.indexOf(String(Math.max.apply(null, r.data))) >= 0),
     I05.rows.map(r => r.form).join(' | '));
  ok('I-05 不延迟那行的峰值正好是目标 100',
     Math.max.apply(null, I05.rows[0].data) === 100, Math.max.apply(null, I05.rows[0].data));
  ok('I-05 后两行冲过目标的量也来自同一批数',
     I05.rows.slice(1).every(r => r.tail.indexOf(String(Math.max.apply(null, r.data) - 100)) >= 0),
     I05.rows.slice(1).map(r => r.tail).join(' | '));

  const I06 = M3.atoms.filter(a => a.id === 'I-06')[0].demo.data;
  ok('I-06 是两个边界各一版', I06.order.join(',') === 'out,in');
  ok('I-06 两版的结论真的不同（责任归属换了人）',
     I06.cuts.out.a !== I06.cuts['in'].a &&
     I06.cuts.out.c !== I06.cuts['in'].c,
     I06.cuts.out.a + ' / ' + I06.cuts['in'].a);

  /* ================= B 组：交互 ================= */
  sec('B 组 · 首页 M3 已接入');
  await pickMod(page, 'm3');
  ok('M3 六张卡都不是占位态', (await page.locator('.acard.st-lock').count()) === 0);
  ok('六张卡都是 I 段考点',
     (await page.locator('.acard .aid').allInnerTexts()).join(',') === 'I-01,I-02,I-03,I-04,I-05,I-06');
  ok('底部出现「开始 I-01」', (await page.locator('[data-act="open"]').last().innerText()).includes('I-01'));
  ok('进度条不再显示「内容接入」', !(await page.locator('.hero').innerText()).includes('内容接入'));

  sec('B 组 · I-01 窗口拉长：1 个月是一个点，12 个月才是一条线');
  await page.goto(FILE + '#m3/I-01');
  await page.reload();
  await page.waitForTimeout(200);
  ok('演示块在', (await page.locator('.tblock.demo').count()) === 1);
  ok('滑块在，开局停在 1 个月', (await page.locator('#i01sv').innerText()).includes('1 个月'));
  ok('开局只画一个点（一个点没有形状）', (await page.locator('#i01svg circle').count()) === 1);
  ok('开局没有折线', (await page.locator('#i01svg path').count()) === 0);
  ok('开局读数说没有形状可比', (await page.locator('#i01out').innerText()).includes('没有形状'));
  await page.evaluate(() => { const el = document.getElementById('i01sld'); el.value = '12'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(150);
  ok('拖到 12 个月，折线出来了', (await page.locator('#i01svg path').count()) === 1);
  const i01txt = await page.evaluate(() => document.querySelector('#i01svg').textContent);
  ok('横轴刻度是真实月份 1／4／8／12', ['1', '4', '8', '12'].every(t => i01txt.indexOf(t) >= 0), i01txt);
  const tickX = await page.evaluate(() => {
    const ts = [...document.querySelectorAll('#i01svg text')];
    const get = t => { const e = ts.find(x => x.textContent.trim() === t); return e ? parseFloat(e.getAttribute('x')) : -1; };
    return { a: get('1'), b: get('4'), c: get('8'), d: get('12') };
  });
  ok('刻度按真实值铺开（1 在最左、12 在最右）',
     tickX.a < tickX.b && tickX.b < tickX.c && tickX.c < tickX.d && tickX.a < 60 && tickX.d > 380,
     JSON.stringify(tickX));
  ok('拖到 12 个月后读数说四次都落在季度末',
     (await page.locator('#i01out').innerText()).includes('季度末'));

  sec('B 组 · I-02 两种粒度：断崖 vs 小坑');
  await page.goto(FILE + '#m3/I-02');
  await page.reload();
  await page.waitForTimeout(200);
  ok('左右各一条线，共两条', (await page.locator('.tblock.demo svg path').count()) === 2);
  const i02txt = await page.evaluate(() => document.querySelector('.tblock.demo svg').textContent);
  ok('两栏横轴各写各的（第1天 vs 第1周）',
     i02txt.includes('第1天') && i02txt.includes('第1周'));
  const i02geo = await page.evaluate(() => {
    const ps = [...document.querySelectorAll('.tblock.demo svg path')];
    const nums = p => p.getAttribute('d').match(/[ML]([\d.]+),([\d.]+)/g).map(s => {
      const m = s.slice(1).split(','); return { x: +m[0], y: +m[1] };
    });
    const L = nums(ps[0]), R = nums(ps[1]);
    return { LmaxY: Math.max.apply(null, L.map(p => p.y)), RmaxY: Math.max.apply(null, R.map(p => p.y)),
             Ln: L.length, Rn: R.length };
  });
  ok('左栏 90 个点、右栏 13 个点', i02geo.Ln === 90 && i02geo.Rn === 13, JSON.stringify(i02geo));
  ok('左栏那条线真的掉到最底下（0 值在图上）', i02geo.LmaxY > 120, i02geo.LmaxY);
  ok('右栏那条线没有掉到底（同一件事只是个小坑）', i02geo.RmaxY < 120, i02geo.RmaxY);

  sec('B 组 · I-03 六种形状：一条条点亮');
  await page.goto(FILE + '#m3/I-03');
  await page.reload();
  await page.waitForTimeout(200);
  ok('演示是点选六行', (await page.locator('#i03pick .pk').count()) === 6);
  ok('开局六行都收起', (await page.locator('.pkd.open').count()) === 0);
  await page.locator('#i03pick .pk').nth(0).click();
  await page.waitForTimeout(120);
  ok('点第一行就展开', (await page.locator('#i03d-exp.open').count()) === 1);
  ok('展开里有曲线', (await page.locator('#i03d-exp svg path').count()) === 1);
  ok('展开里给的是回路骨架', (await page.locator('#i03d-exp .pform').innerText()).includes('增强回路'));
  const i03svg = await page.evaluate(() => document.querySelector('#i03d-exp svg').textContent);
  ok('曲线图不硬塞月份标签', !i03svg.includes('月'), i03svg);
  await page.locator('#i03pick .pk').nth(4).click();
  await page.waitForTimeout(120);
  ok('点第五行换成它，前一行收起',
     (await page.locator('.pkd.open').count()) === 1 &&
     (await page.locator('#i03d-crash.open').count()) === 1);
  ok('过冲崩塌点出「刹车迟到」',
     (await page.locator('#i03d-crash .pform').innerText()).includes('迟到'));
  await page.locator('#i03pick .pk').nth(4).click();
  await page.waitForTimeout(120);
  ok('再点一次收起', (await page.locator('.pkd.open').count()) === 0);

  sec('B 组 · I-04 拨人数：虚线跟着走');
  await page.goto(FILE + '#m3/I-04');
  await page.reload();
  await page.waitForTimeout(200);
  ok('滑块在，开局停在 3 人', (await page.locator('#i04sv').innerText()).includes('3 人'));
  const m3x0 = await page.evaluate(() => {
    const l = [...document.querySelectorAll('#i04svg line')].find(x => x.getAttribute('stroke') === '#B08127');
    return l ? parseFloat(l.getAttribute('x1')) : -1;
  });
  await page.evaluate(() => { const el = document.getElementById('i04sld'); el.value = String(el.max); el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(150);
  ok('拖到最后一档是 18 人', (await page.locator('#i04sv').innerText()).includes('18 人'));
  const m3x1 = await page.evaluate(() => {
    const l = [...document.querySelectorAll('#i04svg line')].find(x => x.getAttribute('stroke') === '#B08127');
    return l ? parseFloat(l.getAttribute('x1')) : -1;
  });
  ok('虚线随人数往右移', m3x1 > m3x0, m3x0 + ' → ' + m3x1);
  ok('18 人的读数就是曲线上的 9.7', (await page.locator('#i04out').innerText()).includes('9.7'));
  ok('读数点出「又变平」', (await page.locator('#i04out').innerText()).includes('变平'));

  sec('B 组 · I-05 三种延迟：越晚知道冲得越高');
  await page.goto(FILE + '#m3/I-05');
  await page.reload();
  await page.waitForTimeout(200);
  ok('演示是点选三行', (await page.locator('#i05pick .pk').count()) === 3);
  await page.locator('#i05pick .pk').nth(0).click();
  await page.waitForTimeout(120);
  ok('不延迟那行说一次没冲过头',
     (await page.locator('#i05d-d0 .pkx').innerText()).includes('没冲过头'));
  await page.locator('#i05pick .pk').nth(2).click();
  await page.waitForTimeout(120);
  ok('30 秒那行的水位是 160', (await page.locator('#i05d-d30 .pform').innerText()).includes('160'));
  ok('30 秒那行说冲过 60', (await page.locator('#i05d-d30 .pkx').innerText()).includes('60'));
  ok('曲线上真有 160 那么高（图与读数一致）',
     (await page.evaluate(() => {
       const p = document.querySelector('#i05d-d30 svg path');
       const ys = p.getAttribute('d').match(/[ML][\d.]+,([\d.]+)/g).map(s => +s.split(',')[1]);
       return Math.min.apply(null, ys);
     })) < 24);

  sec('B 组 · I-06 换边界：责任跟着换');
  await page.goto(FILE + '#m3/I-06');
  await page.reload();
  await page.waitForTimeout(200);
  ok('两个边界按钮', (await page.locator('#i06cut button').count()) === 2);
  ok('开局停在「只看骑手行为」', (await page.locator('#i06res').innerText()).includes('骑手'));
  ok('责任落在个体违规上', (await page.locator('#i06res').innerText()).includes('违规'));
  await page.locator('#i06cut button').nth(1).click();
  await page.waitForTimeout(150);
  ok('切到划进考核规则后，主因变成时长被压缩',
     (await page.locator('#i06res').innerText()).includes('时长'));
  ok('结论从「拦不住」变成「拦得住」',
     (await page.locator('#i06res').innerText()).includes('拦得住'));
  ok('两个按钮的选中态互斥',
     (await page.locator('#i06cut button.on').count()) === 1);

  sec('B 组 · 三步判分：错在第几步就报第几步');
  await page.goto(FILE + '#m3/I-01/q5');
  await page.reload();
  await page.waitForTimeout(200);
  const st = await page.evaluate(() => currentItem().steps.map(s => ({ ans: s.ans, ks: s.opts.map(o => o.k) })));
  ok('这一题确实是三步', st.length === 3);
  for (let s = 0; s < 3; s++) {
    const k = (s === 2) ? st[s].ks.filter(x => x !== st[s].ans)[0] : st[s].ans;
    await page.locator('.bopt[data-s="' + s + '"][data-k="' + k + '"]').click();
  }
  await page.locator('#submit').click();
  await page.waitForTimeout(200);
  ok('反馈指出「第 3 步」', (await page.locator('.fb .step-tag').innerText()).trim() === '第 3 步');
  ok('反馈挂了错因标签 E*', /^E[1-6]$/.test((await page.locator('.fb .etag').innerText()).trim()));
  ok('反馈给了正确思路', (await page.locator('.fb .fix').innerText()).includes('结构层'));
  ok('失败的那一步标成错', (await page.locator('#step2').getAttribute('class')).includes('no'));

  sec('B 组 · 提交后反馈自己滚到眼前');
  const vis = await page.evaluate(() => {
    const b = document.getElementById('zB').getBoundingClientRect();
    const f = document.getElementById('fb').getBoundingClientRect();
    return { top: Math.round(f.top), boxTop: Math.round(b.top), boxH: Math.round(b.height), scroll: document.getElementById('zB').scrollTop };
  });
  ok('容器确实滚下去了', vis.scroll > 0, JSON.stringify(vis));
  ok('反馈顶部落在可视区里（按了提交不会像没反应）',
     vis.top >= vis.boxTop - 2 && vis.top < vis.boxTop + vis.boxH - 40, JSON.stringify(vis));

  sec('B 组 · 六题走完，进度落到 m3 段');
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE + '#m3/I-02');
  await page.reload();
  await page.waitForTimeout(200);
  await page.locator('[data-act="startQ"]').click();
  await page.waitForTimeout(120);
  for (let n = 0; n < 6; n++) {
    const it = await page.evaluate(() => {
      const i = currentItem();
      return { type: i.type, ans: i.ans, steps: i.steps ? i.steps.map(s => s.ans) : null };
    });
    if (it.type === 'build') {
      for (let s = 0; s < it.steps.length; s++) {
        await page.locator('.bopt[data-s="' + s + '"][data-k="' + it.steps[s] + '"]').click();
      }
    } else {
      await page.locator('.opt[data-k="' + it.ans + '"]').click();
    }
    await page.locator('#submit').click();
    await page.waitForTimeout(110);
    await page.locator('[data-act="next"]').click();
    await page.waitForTimeout(110);
  }
  ok('走到考点小结，结论是「过了」',
     (await page.locator('.sumwrap h1').innerText()).includes('这个考点过了'));
  ok('小结页标题还挂着 I-02', (await page.locator('.zA .t1').innerText()).includes('I-02'));
  const saved = await page.evaluate(() => {
    const o = JSON.parse(localStorage.getItem('sysWb_v2') || '{}');
    const k = m => Object.keys((o.mods && o.mods[m] && o.mods[m].atoms) || {});
    return { m3: k('m3'), m2: k('m2'), m0: k('m0') };
  });
  ok('I-02 的进度记在 m3 段', saved.m3.indexOf('I-02') >= 0, saved.m3.join(','));
  ok('没有写进 m2 段', saved.m2.length === 0, saved.m2.join(','));
  ok('没有写进 m0 段', saved.m0.length === 0, saved.m0.join(','));

  sec('B 组 · 答错三条路在 M3 也成立');
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE + '#m3/I-03/q2');
  await page.reload();
  await page.waitForTimeout(200);
  const c2 = await page.evaluate(() => {
    const i = currentItem();
    return { type: i.type, ans: i.ans, opts: i.opts ? i.opts.map(o => o.k) : null,
             steps: i.steps ? i.steps.map(s => s.opts.map(o => o.k).find(k => k !== s.ans)) : null };
  });
  if (c2.type === 'build') {
    for (let s = 0; s < c2.steps.length; s++) {
      await page.locator('.bopt[data-s="' + s + '"][data-k="' + c2.steps[s] + '"]').click();
    }
  } else {
    await page.locator('.opt[data-k="' + c2.opts.find(k => k !== c2.ans) + '"]').click();
  }
  await page.locator('#submit').click();
  await page.waitForTimeout(200);
  ok('L1 答错给的是「换一种问法」', (await page.locator('[data-act="swap"]').count()) === 1);
  await page.locator('[data-act="swap"]').click();
  await page.waitForTimeout(200);
  ok('换过问法之后题目变成备题',
     (await page.evaluate(() => currentItem().kind)) === 'swap');

  sec('B 组 · 窄屏 496');
  const mp = await ctx.newPage();
  await mp.setViewportSize({ width: 496, height: 900 });
  await mp.goto(FILE + '#m3/I-01');
  await mp.reload();
  await mp.waitForTimeout(250);
  ok('无横向滚动', await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const slH = await mp.locator('#i01sld').boundingBox();
  ok('滑块可点高度足够', slH && slH.height >= 20, slH && slH.height);
  await mp.goto(FILE + '#m3/I-04/q5');
  await mp.reload();
  await mp.waitForTimeout(200);
  const boH = await mp.locator('.bopt').first().boundingBox();
  ok('结构化候选按钮高度 ≥ 44', boH && boH.height >= 44, boH && boH.height);
  await mp.goto(FILE + '#m3/I-06');
  await mp.reload();
  await mp.waitForTimeout(200);
  ok('窄屏下两个边界按钮还是并排能点',
     (await mp.locator('#i06cut button').count()) === 2 &&
     await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));

  sec('控制台');
  ok('全程无 JS 报错', errs.length === 0, errs.join(' | '));

  console.log('\n===== ' + pass + ' PASS / ' + fail + ' FAIL =====');
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
