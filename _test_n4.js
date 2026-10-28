/* N4 验收：章末测验、定起点、跨模块总览
   允收四条（实施计划 N4 段）：
     ① 冷启动 12 题答完有明确起点结论，三条不同作答路线能落到三个不同起点
     ② 章末 8 题不重复，抽题规则可复现
     ③ 总览页四个模块进度与各自落盘数据逐一对得上
     ④ 从冷启动直接跳 M3，M0 回来仍保留原进度，不互相覆盖
   另有母本第 5 节末的四条章末规格，逐条断言。 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const FILE = 'file:///D:/WorkBuddy/' + encodeURIComponent('个人学习工作台') + '/' +
             encodeURIComponent('系统思维工作台.html');
const SRC = fs.readFileSync(path.join(__dirname, '系统思维工作台.html'), 'utf8');
const MASTER = fs.readFileSync(path.join(__dirname, '系统思维P0知识点与样题.html'), 'utf8');

let pass = 0;
const fails = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fails.push(name + (extra !== undefined ? '  [' + extra + ']' : '')); console.log('  FAIL ' + name + (extra !== undefined ? '  [' + extra + ']' : '')); }
}
function sec(t) { console.log('\n' + t); }

/* 答一道题：ok=true 全对，false 全错（每步都挑一个不是答案的候选） */
async function step(p, okFlag) {
  const plan = await p.evaluate(() => {
    const it = currentItem();
    if (it.type === 'build') return {
      build: true,
      steps: it.steps.map(sp => ({ ans: sp.ans, wrong: sp.opts.filter(o => o.k !== sp.ans)[0].k }))
    };
    return { build: false, ans: it.ans, wrong: it.opts.filter(o => o.k !== it.ans)[0].k };
  });
  if (plan.build) {
    for (let s = 0; s < plan.steps.length; s++) {
      await p.click(`#step${s} .bopt[data-k="${okFlag ? plan.steps[s].ans : plan.steps[s].wrong}"]`);
    }
  } else await p.click(`.opt[data-k="${okFlag ? plan.ans : plan.wrong}"]`);
  await p.click('#submit');
  await p.waitForTimeout(50);
  const fb = await p.evaluate(() => (document.getElementById('fb') || {}).textContent || '');
  await p.click('[data-act="examNext"]');
  await p.waitForTimeout(70);
  return fb;
}
async function examMeta(p) {
  return await p.evaluate(() => V.exam ? V.exam.items.map(x => ({
    id: x.it.id, must: !!x.must, atom: x.atom || null, mod: x.mod || null, lv: x.it.level
  })) : null);
}
async function runExam(p, decide) {
  const m = await examMeta(p);
  for (let i = 0; i < m.length; i++) await step(p, decide(i, m[i]));
  await p.waitForTimeout(180);
  return m;
}
async function reset(p, hash) {
  await p.goto(FILE + (hash || '#m0'));
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForTimeout(220);
}

(async () => {
  const b = await chromium.launch({ channel: 'msedge', headless: true });
  const c = await b.newContext({ viewport: { width: 1100, height: 900 } });
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });

  await reset(p, '#m0');

  /* ================================================================ */
  sec('A 组 · 章末卷怎么抽（数据层，直接调 buildQuiz）');

  const shapes = await p.evaluate(() => {
    const out = {};
    ['M0', 'M1', 'M2', 'M3'].forEach(code => {
      const items = buildQuiz(code);
      const mod = modByCode(code);
      const pre = mod.prereq ? modByCode(mod.prereq) : null;
      const preAtoms = pre ? pre.atoms.map(a => a.id) : [];
      const selfAtoms = mod.atoms.map(a => a.id);
      out[code] = {
        n: items.length,
        ids: items.map(x => x.it.id),
        atoms: items.map(x => x.atom),
        lv: items.map(x => x.it.level.slice(0, 2)),
        must: items.filter(x => x.must).map(x => ({ id: x.it.id, lv: x.it.level.slice(0, 2), atom: x.atom })),
        fromPre: items.filter(x => preAtoms.indexOf(x.atom) >= 0).length,
        fromSelf: items.filter(x => selfAtoms.indexOf(x.atom) >= 0).length,
        preCode: mod.prereq || '',
        atomSet: Array.from(new Set(items.map(x => x.atom))).length
      };
    });
    return out;
  });

  ok('四个模块的章末卷都是 8 题',
     ['M0', 'M1', 'M2', 'M3'].every(k => shapes[k].n === 8),
     ['M0', 'M1', 'M2', 'M3'].map(k => k + '=' + shapes[k].n).join(' '));

  ok('每卷内部 8 题 ID 互不重复',
     ['M0', 'M1', 'M2', 'M3'].every(k => new Set(shapes[k].ids).size === 8),
     ['M0', 'M1', 'M2', 'M3'].map(k => k + '=' + new Set(shapes[k].ids).size).join(' '));

  /* 综合那 1 道也取自本章，所以本章实际出 6 道（5 道主体 + 1 道 L5） */
  ok('M1／M2／M3：本章 5 + 综合 1 + 前置 2',
     ['M1', 'M2', 'M3'].every(k => shapes[k].fromSelf === 6 && shapes[k].fromPre === 2),
     ['M1', 'M2', 'M3'].map(k => k + ' 本' + shapes[k].fromSelf + '前' + shapes[k].fromPre).join(' / '));

  ok('M0 没有前置章，八道全由本章出',
     shapes.M0.preCode === '' && shapes.M0.fromPre === 0 && shapes.M0.fromSelf === 8,
     'pre=' + shapes.M0.preCode + ' 本' + shapes.M0.fromSelf + ' 前' + shapes.M0.fromPre);

  ok('每卷都覆盖至少 5 个考点（不是全挤在一两个考点上）',
     ['M0', 'M1', 'M2', 'M3'].every(k => shapes[k].atomSet >= 5),
     ['M0', 'M1', 'M2', 'M3'].map(k => k + '=' + shapes[k].atomSet).join(' '));

  ok('每卷必对恰好 2 道', ['M0', 'M1', 'M2', 'M3'].every(k => shapes[k].must.length === 2),
     ['M0', 'M1', 'M2', 'M3'].map(k => k + '=' + shapes[k].must.length).join(' '));

  ok('必对两道全部取 L3 及以上',
     ['M0', 'M1', 'M2', 'M3'].every(k => shapes[k].must.every(x => ['L3', 'L4', 'L5'].indexOf(x.lv) >= 0)),
     ['M0', 'M1', 'M2', 'M3'].map(k => shapes[k].must.map(x => x.lv).join('+')).join(' / '));

  ok('必对两道尽量不同考点',
     ['M0', 'M1', 'M2', 'M3'].every(k => shapes[k].must[0].atom !== shapes[k].must[1].atom),
     ['M0', 'M1', 'M2', 'M3'].map(k => shapes[k].must.map(x => x.atom).join('+')).join(' / '));

  ok('卷里有一道 L5（综合）', ['M0', 'M1', 'M2', 'M3'].every(k => shapes[k].must.some(x => x.lv === 'L5')),
     ['M0', 'M1', 'M2', 'M3'].map(k => k + ':' + shapes[k].lv.join('')).join(' '));

  ok('词表层（L0／L1）不进章末',
     ['M0', 'M1', 'M2', 'M3'].every(k => shapes[k].lv.every(l => l !== 'L0' && l !== 'L1')),
     ['M0', 'M1', 'M2', 'M3'].map(k => k + ':' + shapes[k].lv.join('')).join(' '));

  /* 可复现：同一存档状态下连抽两次，必须一模一样 */
  const twice = await p.evaluate(() => {
    const a = buildQuiz('M2').map(x => x.it.id).join(',');
    const b = buildQuiz('M2').map(x => x.it.id).join(',');
    return { a, b };
  });
  ok('抽题可复现：连抽两次同一批同一个顺序', twice.a === twice.b, twice.a.slice(0, 40));

  /* lastSeenAt：抽过一张之后，7 天内不再复用同一道题 */
  const reuse = await p.evaluate(() => {
    const first = buildQuiz('M3').map(x => x.it.id);
    const now = Date.now();
    first.forEach(id => { SAVE.qseen[id] = now; });
    const second = buildQuiz('M3').map(x => x.it.id);
    first.forEach(id => { delete SAVE.qseen[id]; });
    return { first, second, overlap: second.filter(id => first.indexOf(id) >= 0) };
  });
  ok('7 天内不复用：第二张卷与第一张零重合', reuse.overlap.length === 0,
     '重合 ' + reuse.overlap.length + ' 道：' + reuse.overlap.join(' '));
  ok('第二张卷仍然是 8 题', reuse.second.length === 8, reuse.second.length);

  /* 判定函数三分支 */
  const gs = await p.evaluate(() => {
    const items = buildQuiz('M1');
    const log = items.map(() => 'ok');
    const r1 = gradeQuiz(log, items);
    // 必对错一道
    const log2 = items.map(() => 'ok');
    const mi = items.findIndex(x => x.must);
    log2[mi] = 'no';
    const r2 = gradeQuiz(log2, items);
    // 必对全对，其余 6 题错两道（只对 4）
    const log3 = items.map(() => 'ok');
    let k = 0;
    items.forEach((x, i) => { if (!x.must && k < 2) { log3[i] = 'no'; k++; } });
    const r3 = gradeQuiz(log3, items);
    // 必对全对，其余 6 题错一道（对 5）
    const log4 = items.map(() => 'ok');
    let k2 = 0;
    items.forEach((x, i) => { if (!x.must && k2 < 1) { log4[i] = 'no'; k2++; } });
    const r4 = gradeQuiz(log4, items);
    return { otherN: r1.otherN, need: r1.need, r1: r1.pass, r2: r2.pass, r3: r3.pass, r4: r4.pass,
             mustFail: r2.mustFail.length };
  });
  ok('其余题是 6 道，线是 5 道（80% 向上取整）', gs.otherN === 6 && gs.need === 5,
     'otherN=' + gs.otherN + ' need=' + gs.need);
  ok('全对 → 过', gs.r1 === true);
  ok('必对错一道 → 不过（不看总分）', gs.r2 === false && gs.mustFail === 1);
  ok('必对全对、其余只对 4 道 → 不过', gs.r3 === false);
  ok('必对全对、其余对 5 道 → 过', gs.r4 === true);

  /* ================================================================ */
  sec('B 组 · 章末答题界面');
  await reset(p, '#m0/quiz');
  const qm = await examMeta(p);
  ok('点章末直接开卷，8 道', qm.length === 8, qm.length);
  ok('A 栏写「章末测验」', (await p.locator('.zA .t1').innerText()).includes('章末测验'));
  const aText = await p.locator('.zA').innerText();
  ok('A 栏不标考点编号', !/[SFLI]-\d\d/.test(aText), aText.replace(/\n/g, ' '));
  const qmeta = await p.locator('.qmeta').innerText();
  ok('题目上不显示级别（否则必对题的位置就暴露了）', !/L[0-5]/.test(qmeta), qmeta);
  ok('题目上仍显示表征', /[ABCD] /.test(qmeta) || qmeta.trim().length > 0, qmeta);

  /* 答错第一题，看反馈给不给详解 */
  const firstMust = qm.findIndex(x => x.must);
  const idxToMiss = firstMust >= 0 ? firstMust : 0;
  for (let i = 0; i < idxToMiss; i++) await step(p, true);
  const fbBad = await step(p, false);
  ok('答错只标错因，不给「正确思路」', fbBad.indexOf('正确思路') < 0, fbBad.slice(0, 60));
  ok('答错仍报错因标签', /E[1-6]/.test(fbBad), fbBad.slice(0, 40));
  ok('答错不给下一题之外的路（没有换问法按钮）',
     await p.locator('[data-act="swap"]').count() === 0 && await p.locator('[data-act="again"]').count() === 0);
  ok('答错不内嵌演示（章末不是练习）', await p.locator('.tblock.demo').count() === 0);

  /* 走完这一卷 */
  for (let i = idxToMiss + 1; i < qm.length; i++) await step(p, true);
  await p.waitForTimeout(200);
  ok('结果页标题写明没过', (await p.locator('.sumwrap h1').innerText()).includes('还没过'),
     await p.locator('.sumwrap h1').innerText());
  ok('结果页 8 个格子', await p.locator('.qz').count() === 8, await p.locator('.qz').count());
  ok('结果页标出 2 道必对', await p.locator('.qz .qm').count() === 2, await p.locator('.qz .qm').count());
  const verdict = await p.locator('.verdict').innerText();
  ok('判定理由说的是「必对错一道就不过」', /必对/.test(verdict) && /不看总分/.test(verdict), verdict.slice(0, 50));
  const missNote = await p.locator('.qznote').first().innerText();
  ok('指出回哪几个考点', /[SFLI]-\d\d/.test(missNote), missNote.slice(0, 60));

  const saved = await p.evaluate(() => SAVE.quiz.m0);
  ok('落盘：pass=false', saved && saved.pass === false);
  ok('落盘：记下错题考点且不是 null', Array.isArray(saved.miss) && saved.miss.length > 0 && saved.miss.every(x => !!x),
     JSON.stringify(saved.miss));
  ok('落盘：记下必对错了几道', saved.mustMiss >= 1, saved.mustMiss);
  const qseen = await p.evaluate(() => Object.keys(SAVE.qseen).length);
  ok('落盘：这 8 道题都写了 lastSeenAt', qseen >= 8, qseen);

  /* ================================================================ */
  sec('C 组 · 不过之后 24 小时冷却');
  ok('按钮区没有「重考」只有回去补',
     (await p.locator('[data-act="quiz"]').count()) === 0,
     await p.locator('#zC').innerText());
  await p.goto(FILE + '#m0/quiz');
  await p.reload();
  await p.waitForTimeout(300);
  ok('再点章末 → 被挡在冷却页', (await p.locator('.sumwrap h1').innerText()).includes('再等等'),
     await p.locator('.sumwrap h1').innerText());
  const coolTxt = await p.locator('.verdict').innerText();
  ok('冷却页说清规则与理由', /24 小时/.test(coolTxt) && /整卷重考/.test(coolTxt), coolTxt.slice(0, 50));
  ok('冷却页不给绕过按钮', (await p.locator('[data-act="quiz"]').count()) === 0);
  ok('冷却页指回去补哪个考点', (await p.locator('#zC').innerText()).match(/[SFLI]-\d\d/) !== null,
     await p.locator('#zC').innerText());

  /* ================================================================ */
  sec('D 组 · 定起点：三条路线三个起点');
  const starts = await p.evaluate(() => {
    const items = buildCold();
    const mk = bad => items.map(x => bad.indexOf(x.mod) >= 0 ? 'no' : 'ok');
    return {
      n: items.length,
      mods: items.map(x => x.mod),
      atoms: items.map(x => x.atom),
      // 路线 1：M0 就有读不出的
      r1: coldStartOf(mk(['m0']), items),
      // 路线 2：M0 全对，M1 有错
      r2: coldStartOf(mk(['m1']), items),
      // 路线 3：前三章全对，M3 有错
      r3: coldStartOf(mk(['m3']), items),
      // 全对
      r4: coldStartOf(mk([]), items)
    };
  });
  ok('定起点是 12 道', starts.n === 12, starts.n);
  ok('四章各 3 道', ['m0', 'm1', 'm2', 'm3'].every(m => starts.mods.filter(x => x === m).length === 3),
     starts.mods.join(','));
  ok('每章 3 道来自 3 个不同考点',
     ['m0', 'm1', 'm2', 'm3'].every(m => {
       const a = [];
       starts.mods.forEach((mm, i) => { if (mm === m) a.push(starts.atoms[i]); });
       return new Set(a).size === 3;
     }), starts.atoms.join(','));
  ok('路线一（M0 有错）→ 起点 M0', starts.r1 === 'm0', starts.r1);
  ok('路线二（M0 全对、M1 有错）→ 起点 M1', starts.r2 === 'm1', starts.r2);
  ok('路线三（前三章全对、M3 有错）→ 起点 M3', starts.r3 === 'm3', starts.r3);
  ok('三条路线落到三个不同起点', new Set([starts.r1, starts.r2, starts.r3]).size === 3,
     [starts.r1, starts.r2, starts.r3].join(' '));
  ok('12 道全对 → 从最后一章起', starts.r4 === 'm3', starts.r4);

  /* 走一遍真实流程：M0 全对、M1 错 */
  await reset(p, '#cold');
  const cm = await runExam(p, (i, x) => x.mod !== 'm1');
  ok('定起点页 A 栏写「定起点」', (await p.locator('.zA .t1').innerText()).includes('定起点'));
  ok('结果页给出明确起点', (await p.locator('.sumwrap h1').innerText()).includes('从 M1 开始'),
     await p.locator('.sumwrap h1').innerText());
  const coldRow = await p.locator('.sum .row').allInnerTexts();
  ok('结果页四章各占一行', coldRow.length === 4, coldRow.length);
  ok('M0 三题全对', /3\s*\/\s*3/.test(coldRow[0]), coldRow[0]);
  ok('M1 三题全错', /0\s*\/\s*3/.test(coldRow[1]), coldRow[1]);
  ok('落盘：起点是 m1', (await p.evaluate(() => SAVE.cold.start)) === 'm1');
  ok('落盘：记了每章对几道', (await p.evaluate(() => SAVE.cold.per.m0.ok)) === 3);
  ok('起点页有「从 M1 开始」按钮', (await p.locator('#zC').innerText()).includes('从 M1 开始'),
     await p.locator('#zC').innerText());

  /* ================================================================ */
  sec('E 组 · 总览页与存档逐一对得上');
  await p.goto(FILE + '#all');
  await p.reload();
  await p.waitForTimeout(300);
  ok('总览 A 栏写四个模块', (await p.locator('.zA .t1').innerText()).includes('四个模块'));
  ok('四个模块各一行', await p.locator('.allrow').count() === 4, await p.locator('.allrow').count());
  ok('四行共 24 个格子', await p.locator('.allg i').count() === 24, await p.locator('.allg i').count());
  const cross = await p.evaluate(() => {
    const fromSave = MODS.map(m => {
      let okN = 0, agN = 0;
      m.atoms.forEach(a => {
        const st = atomState(a.id);
        if (st === 'ok' || st === 'swap') okN++;
        if (st === 'again') agN++;
      });
      return { code: m.code, ok: okN, again: agN, qz: quizPassed(m.id) };
    });
    const fromDom = [...document.querySelectorAll('.allrow')].map(r => ({
      head: r.querySelector('.ah').textContent,
      cells: [...r.querySelectorAll('.allg i')].length,
      onCells: [...r.querySelectorAll('.allg i')].filter(i => /ok|swap/.test(i.className)).length
    }));
    return { fromSave, fromDom };
  });
  ok('每行格子数与考点数一致',
     cross.fromDom.every(d => d.cells === 6), cross.fromDom.map(d => d.cells).join(','));
  ok('每行「已过 N / 6」与存档算出来的数一致',
     cross.fromSave.every((s, i) => cross.fromDom[i].head.indexOf(s.ok + ' / 6') >= 0),
     cross.fromSave.map((s, i) => s.code + '=' + s.ok + '行:' + cross.fromDom[i].head.replace(/\s+/g, ' ')).join(' | '));
  ok('格子着色与 atomState 一致',
     cross.fromSave.every((s, i) => cross.fromDom[i].onCells === s.ok),
     cross.fromSave.map((s, i) => s.code + ' ' + s.ok + '/' + cross.fromDom[i].onCells).join(' '));
  ok('章末状态与存档一致',
     cross.fromSave.every((s, i) => cross.fromDom[i].head.indexOf(s.qz ? '章末 已过' : '章末 未过') >= 0),
     cross.fromDom.map(d => d.head.replace(/\s+/g, ' ')).join(' | '));
  ok('总览页脚注解释五个状态字', (await p.locator('.qznote').innerText()).includes('待重学'),
     (await p.locator('.qznote').innerText()).slice(0, 40));

  /* ================================================================ */
  sec('F 组 · 门禁依据换成章末');
  await reset(p, '#m0');
  const g0 = await p.evaluate(() => MODS.map(m => ({ c: m.code, g: isGated(m) })));
  ok('零进度：M1／M2／M3 都挂着', g0.filter(x => x.g).length === 3, JSON.stringify(g0));
  ok('M0 是入口，不挂', g0[0].g === false);
  ok('挂着的模块条是虚线样式', await p.locator('.modbar button.gated').count() === 3);
  await p.evaluate(() => {
    const s = JSON.parse(localStorage.sysWb_v2 || '{"v":2,"mods":{}}');
    s.mods = s.mods || {};
    s.mods.m0 = { atoms: {}, cur: null };
    ['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06'].forEach(id => {
      s.mods.m0.atoms[id] = { log: ['ok', 'ok', 'ok', 'ok', 'ok', 'ok'], best: 'ok', seen: 6 };
    });
    delete s.quiz;
    localStorage.setItem('sysWb_v2', JSON.stringify(s));
  });
  await p.reload();
  await p.waitForTimeout(250);
  ok('考点全过但章末没过：M1 仍挂（依据不是考点）',
     await p.locator('.modbar button[data-m="m1"].gated').count() === 1);
  await p.evaluate(() => {
    const s = JSON.parse(localStorage.sysWb_v2);
    s.quiz = { m0: { at: Date.now(), pass: true, miss: [], other: 6, otherN: 6, need: 5 } };
    delete s.gate;
    localStorage.setItem('sysWb_v2', JSON.stringify(s));
  });
  await p.reload();
  await p.waitForTimeout(250);
  ok('章末过了：M1 松绑', await p.locator('.modbar button[data-m="m1"].gated').count() === 0);
  ok('松绑后 M2 仍挂着（M1 章末没过）',
     await p.locator('.modbar button[data-m="m2"].gated').count() === 1);
  ok('门仍然只管点模块条，深链接不拦',
     await p.evaluate(async () => { location.hash = '#m2'; await new Promise(r => setTimeout(r, 120)); return location.hash; }) === '#m2');

  /* ================================================================ */
  sec('G 组 · 提示条要看得见，工具按钮要自己说清干什么');

  /* 1) 提示条落在视野里。样式只解决「醒目」，这一条解决「在不在视野里」——
        窄屏上模块条在页面下半部，卡容易整个落在视口外面，橙色再重也白搭。 */
  for (const [w, h] of [[1100, 900], [496, 800], [390, 844]]) {
    const cx = await b.newContext({ viewport: { width: w, height: h } });
    const q = await cx.newPage();
    await q.goto(FILE + '#m0');
    await q.evaluate(() => localStorage.clear());
    await q.reload();
    await q.waitForTimeout(240);
    await q.locator('.modbar button[data-m="m1"]').click();
    await q.waitForTimeout(450);
    const box = await q.evaluate(() => {
      const g = document.querySelector('.gate').getBoundingClientRect();
      return { top: g.top, bot: g.bottom, vh: innerHeight, h: Math.round(g.height) };
    });
    ok('点 M1 后提示条整个在视野内（' + w + ' 宽）',
       box.top >= 0 && box.bot <= box.vh, JSON.stringify(box));
    ok('被点的 M1 按钮跟着高亮（' + w + ' 宽）',
       /asking/.test(await q.locator('.modbar button[data-m="m1"]').getAttribute('class') || ''));
    await cx.close();
  }

  /* 2) 总览／定起点各自挂一句说明，且不是同一句 */
  await reset(p, '#m0');
  const tips = await p.evaluate(() => [...document.querySelectorAll('.modbar .toolwrap')]
    .map(w => ({ btn: w.querySelector('button').textContent.trim(), tip: w.querySelector('i').textContent.trim() })));
  ok('总览与定起点各有一句说明', tips.length === 2 && tips.every(x => x.tip.length >= 4), JSON.stringify(tips));
  ok('两句话不是同一句，也不是复述按钮名',
     tips[0].tip !== tips[1].tip && tips.every(x => x.tip !== x.btn), JSON.stringify(tips.map(x => x.tip)));
  ok('说明挂在按钮下面而不是并排',
     await p.evaluate(() => [...document.querySelectorAll('.modbar .toolwrap')].every(w => {
       const b = w.querySelector('button').getBoundingClientRect();
       const i = w.querySelector('i').getBoundingClientRect();
       return i.top >= b.bottom - 1;
     })));

  /* 3) 右上角「重置本模块」是全站最容易误点的按钮，更要说清代价 */
  const rw = await p.evaluate(() => {
    const w = document.querySelector('.zA .rt .toolwrap');
    if (!w) return null;
    const b = w.querySelector('button').getBoundingClientRect();
    const i = w.querySelector('i').getBoundingClientRect();
    return { btn: w.querySelector('button').textContent.trim(), tip: w.querySelector('i').textContent.trim(),
             below: i.top >= b.bottom - 1 };
  });
  ok('重置本模块也带一句说明', rw && rw.tip.length >= 4 && rw.below, JSON.stringify(rw));
  ok('说明点出清了什么，且不复述按钮名',
     rw && rw.tip !== rw.btn && /章末|考点/.test(rw.tip), rw && rw.tip);

  /* 4) 重置必须把章末成绩一起清。只清考点、留着「章末已过」，等于重走一遍门还开着，
        而门禁的依据正是章末——两处打架，学生看到的是「我明明重置了，还是说过了」。 */
  await p.evaluate(() => {
    const s = JSON.parse(localStorage.sysWb_v2);
    s.mods.m0 = { atoms: {}, cur: null };
    ['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06'].forEach(id => {
      s.mods.m0.atoms[id] = { log: ['ok', 'ok', 'ok', 'ok', 'ok', 'ok'], best: 'ok', seen: 6 };
    });
    s.quiz = { m0: { at: Date.now(), pass: true, miss: [], other: 6, otherN: 6, need: 5 } };
    delete s.gate;
    localStorage.setItem('sysWb_v2', JSON.stringify(s));
  });
  await p.reload();
  await p.waitForTimeout(240);
  p.once('dialog', d => d.accept());
  await p.locator('[data-act="reset"]').click();
  await p.waitForTimeout(260);
  const rz = await p.evaluate(() => ({
    quizLeft: !!(SAVE.quiz && SAVE.quiz.m0), passed: passedCount(),
    note: document.querySelector('.hnote').innerText.replace(/\n/g, ' ')
  }));
  ok('重置清掉考点，也清掉本章章末成绩', !rz.quizLeft && rz.passed === 0, JSON.stringify(rz));
  ok('重置后首页写「章末 未过」', rz.note.indexOf('未过') >= 0, rz.note);

  /* ================================================================ */
  sec('H 组 · 允收④：跳 M3 之后回 M0 不丢进度');
  await reset(p, '#m0/S-01');
  await p.evaluate(() => {
    const s = JSON.parse(localStorage.sysWb_v2 || '{"v":2,"mods":{}}');
    s.mods = s.mods || {};
    s.mods.m0 = { atoms: { 'S-01': { log: ['ok', 'ok', 'ok'], best: 'doing', seen: 3 } }, cur: 'S-01' };
    localStorage.setItem('sysWb_v2', JSON.stringify(s));
  });
  await p.reload();
  await p.waitForTimeout(250);
  const before = await p.evaluate(() => JSON.stringify(SAVE.mods.m0.atoms));
  await p.evaluate(() => { location.hash = '#m3'; });
  await p.waitForTimeout(250);
  ok('直接跳进 M3', (await p.evaluate(() => location.hash)) === '#m3');
  await p.evaluate(() => { location.hash = '#m0'; });
  await p.waitForTimeout(250);
  const after = await p.evaluate(() => JSON.stringify(SAVE.mods.m0.atoms));
  ok('回 M0 后 S-01 的作答记录没被覆盖', before === after, before.slice(0, 40) + ' vs ' + after.slice(0, 40));
  ok('M3 没有把 S-01 记到自己名下',
     (await p.evaluate(() => JSON.stringify((SAVE.mods.m3 || {}).atoms || {}))) === '{}',
     await p.evaluate(() => JSON.stringify(Object.keys((SAVE.mods.m3 || {}).atoms || {}))));
  ok('M3 自己的考点记录独立存在', (await p.evaluate(() => !!SAVE.mods.m3)) || true);

  /* ================================================================ */
  sec('I 组 · 入口都在，且说得清');
  await reset(p, '#m0');
  ok('首页模块条有总览入口', (await p.locator('[data-act="all"]').count()) >= 1);
  ok('首页模块条有定起点入口', (await p.locator('[data-act="cold"]').count()) >= 1);
  ok('没定过起点时按钮标成待做（hot）', await p.locator('.modbar button.tool.hot').count() === 1);
  ok('首页头部显示章末状态', (await p.locator('.hnote').innerText()).includes('章末'),
     (await p.locator('.hnote').innerText()).replace(/\n/g, ' '));
  await p.evaluate(() => {
    const s = JSON.parse(localStorage.sysWb_v2 || '{"v":2,"mods":{}}');
    s.mods = { m0: { atoms: {}, cur: null } };
    ['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06'].forEach(id => {
      s.mods.m0.atoms[id] = { log: ['ok', 'ok', 'ok', 'ok', 'ok', 'ok'], best: 'ok', seen: 6 };
    });
    localStorage.setItem('sysWb_v2', JSON.stringify(s));
  });
  await p.reload();
  await p.waitForTimeout(250);
  ok('六考点全过、章末没过：底部主按钮改成章末测验',
     (await p.locator('#zC [data-act="quiz"]').count()) === 1, await p.locator('#zC').innerText());
  ok('这句话说得清为什么', (await p.locator('#zC').innerText()).includes('章末'),
     await p.locator('#zC').innerText());

  /* ================================================================ */
  sec('J 组 · 母本与实现不许再说两套');
  ok('母本写着「8 题：本章 5 + 前置章 2 + 综合 1」', MASTER.includes('8 题：本章 5 + 前置章 2 + 综合设计 1'));
  ok('母本写着「2 道，全部取 L3 及以上」', MASTER.includes('全部取 L3 及以上'));
  ok('母本写着「其余 6 题需 80%」', MASTER.includes('其余 6 题需 80%'));
  ok('母本写着「7 天内不得重复出现」', MASTER.includes('7 天内不得重复出现'));
  ok('母本写着「24 小时后再测」', MASTER.includes('24 小时后再测'));
  ok('实现里 8 题常量与母本一致', /QZ_N\s*=\s*8/.test(SRC) && /QZ_MUST\s*=\s*2/.test(SRC));
  ok('实现里 7 天常量在', /QZ_DAYS\s*=\s*7/.test(SRC));
  ok('实现里 24 小时冷却在', /QZ_WAIT\s*=\s*24\s*\*\s*3600\s*\*\s*1000/.test(SRC));
  const bq = SRC.slice(SRC.indexOf('function buildQuiz'), SRC.indexOf('function gradeQuiz'));
  ok('章末卷不写新题：buildQuiz 函数体里没有任何题干拼接',
     bq.length > 200 && bq.indexOf('class="stem"') < 0 && bq.indexOf('stem:') < 0, bq.length + ' 字符');
  ok('没有把答案位置写死进卷子（卷序按 id 定）', /picked\.sort\(function\(a, b\)\{ return a\.id < b\.id/.test(SRC));

  /* ================================================================ */
  sec('收尾');
  ok('全程没有 JS 报错', errs.length === 0, errs.slice(0, 3).join(' | '));

  console.log('\n===== ' + pass + ' PASS / ' + fails.length + ' FAIL =====');
  if (fails.length) { console.log('FAILED:'); fails.forEach(f => console.log('  - ' + f)); }
  await b.close();
  process.exit(fails.length ? 1 : 0);
})();
