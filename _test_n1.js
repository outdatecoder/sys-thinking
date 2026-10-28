/* 系统思维工作台 · N1 专项验收（M1 浴缸接入）
   A 组 内容层：24 道结构化题的形状、错因、详解、模板归属（读产物里的 SYS）
   B 组 交互层：六卡接入、六个演示真能操作、三步判分、存档分段、窄屏
   用法：node _test_n1.js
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

/* 点模块条：前置没过会先弹一句（不拦），测试统一走「还是看」继续 */
async function pickMod(page, code) {
  await page.locator('.modbar button[data-m="' + code + '"]').click();
  await page.waitForTimeout(150);
  const skip = page.locator('[data-act="gateSkip"]');
  if (await skip.count()) { await skip.click(); await page.waitForTimeout(150); }
}
const cn = s => (String(s).match(/[\u4e00-\u9fa5]/g) || []).length;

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
  const M1 = await page.evaluate(() => {
    const m = SYS.modules.filter(x => x.code === 'M1')[0];
    return {
      code: m.code, n: m.atoms.length,
      atoms: m.atoms.map(a => ({
        id: a.id, name: a.name, demoType: a.demoType, evidence: a.evidence,
        why: (a.teach || {}).why || '', demo: a.demo,
        items: a.items.map(i => ({
          id: i.id, type: i.type, kind: i.kind, level: i.level, stem: i.stem, fix: i.fix,
          opts: i.opts || null, steps: i.steps || null
        }))
      }))
    };
  });
  const ALL = await page.evaluate(() => SYS.modules.map(m => ({
    code: m.code, atoms: m.atoms.map(a => ({ id: a.id, demoType: a.demoType, demo: !!a.demo }))
  })));

  sec('A 组 · M1 的骨架');
  ok('M1 是第二个模块，六个考点', M1.n === 6);
  const ids = M1.atoms.map(a => a.id).join(',');
  ok('考点是 F-01 … F-06', ids === 'F-01,F-02,F-03,F-04,F-05,F-06', ids);
  ok('每个考点 8 道题（6 主 + 2 备）', M1.atoms.every(a => a.items.length === 8),
     M1.atoms.map(a => a.items.length).join('/'));
  const builds = M1.atoms.reduce((n, a) => n + a.items.filter(i => i.type === 'build').length, 0);
  ok('结构化题为 24 道', builds === 24, builds);
  ok('没有剩下「待改造」的开放题',
     M1.atoms.every(a => a.items.every(i => i.type === 'build' || (i.opts && i.opts.length))));

  sec('A 组 · 三步的结构与判分（C1／C2）');
  const badStep = [], badCand = [], badAns = [], noTag = [], badAsk = [], lazyCand = [];
  M1.atoms.forEach(a => a.items.filter(i => i.type === 'build').forEach(i => {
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
  ok('每题都有一步错完的整体解法', M1.atoms.every(a => a.items.filter(i => i.type === 'build').every(i => cn(i.fix) >= 20)));

  sec('A 组 · 讲解页厚度与可观察证据（C8／C7）');
  M1.atoms.forEach(a => {
    ok(a.id + ' 的详解在 90—110 字', cn(a.why) >= 90 && cn(a.why) <= 110, cn(a.why) + ' 字');
  });
  ok('六个考点都有 evidence', M1.atoms.every(a => (a.evidence || '').split('→').length === 3));
  ok('evidence 是「做 X → 素养 Y → 证据 Z」三段', M1.atoms.every(a => (a.evidence || '').indexOf('→') > 0));

  sec('A 组 · 模板归属与相邻规则（C6）');
  const seq = M1.atoms.map(a => a.demoType).join(',');
  ok('M1 的模板序列是 T3,T1,T2,T1,T2,T3', seq === 'T3,T1,T2,T1,T2,T3', seq);
  let adj = 0;
  M1.atoms.forEach((a, i) => { if (i && M1.atoms[i - 1].demoType === a.demoType) adj++; });
  ok('M1 内部相邻重复 0 处', adj === 0, adj);
  ok('六个考点都有演示', M1.atoms.every(a => a.demo && a.demo.view));
  const views = ['pair', 'revealList', 'slider', 'ring', 'track', 'cutList'];
  ok('演示视图都在已实现的六种里', M1.atoms.every(a => views.indexOf(a.demo.view) >= 0),
     M1.atoms.map(a => a.demo.view).join(','));
  ok('演示标题写的是动作句（含「看」）', M1.atoms.every(a => a.demo.title.indexOf('看') > 0),
     M1.atoms.map(a => a.demo.title).join(' / '));
  ok('演示标题不是四字总结', M1.atoms.every(a => a.demo.title.length >= 10));
  const cnt = {};
  ALL.forEach(m => m.atoms.forEach(a => { if (a.demoType) cnt[a.demoType] = (cnt[a.demoType] || 0) + 1; }));
  // N3 之后全库 24 个考点都接了，配比必须是 8 / 8 / 8
  ok('已接入的 24 个考点配比 8 / 8 / 8', cnt.T1 === 8 && cnt.T2 === 8 && cnt.T3 === 8, JSON.stringify(cnt));
  ok('每个模块内部都是 2 / 2 / 2',
     ALL.filter(m => m.code === 'M0' || m.code === 'M1' || m.code === 'M2').every(m => {
       const c = {};
       m.atoms.forEach(a => { c[a.demoType] = (c[a.demoType] || 0) + 1; });
       return c.T1 === 2 && c.T2 === 2 && c.T3 === 2;
     }));

  sec('A 组 · 题干不再带手写作答要求');
  const wantWrite = /请把|请指出|请画出|请设计|请给出|说明你|并说明|请算出/;
  const leftOver = [];
  M1.atoms.forEach(a => a.items.filter(i => i.type === 'build').forEach(i => {
    if (wantWrite.test(i.stem)) leftOver.push(i.id);
  }));
  ok('结构化题的题干里没有「请把／请指出」这类手写要求', leftOver.length === 0, leftOver.join(','));

  sec('A 组 · 母本留痕');
  const DOC = fs.readFileSync(path.join(DIR, '系统思维P0知识点与样题.html'), 'utf8');
  /* 只数「题目」的三步表：它们的 caption 里都写着「结构化三步」。
     7.18 起母本里还有普通对照表（也用了 bstep 样式），不能混进这个数——
     这条断言的本意是「每道结构化题都对着一张表」，不是「母本里有多少张表」。 */
  const tables = (DOC.match(/<table class="bstep"><caption>[^<]*结构化三步/g) || []).length;
  ok('母本里有 69 张题目三步表（M0 12 + M1 24 + M2 21 + M3 12）', tables === 69, tables);
  ok('M1 的表题按阶写（还原壳 / 诊断壳 / 设计壳）',
     /F-01 \/ Q2 · 结构化三步（还原壳）/.test(DOC) && /F-01 \/ Q5 · 结构化三步（诊断壳）/.test(DOC));

  /* ================= B 组：交互 ================= */
  sec('B 组 · 首页 M1 已接入');
  await pickMod(page, 'm1');
  ok('M1 六张卡都不是占位态', (await page.locator('.acard.st-lock').count()) === 0);
  ok('六张卡都是 F 段考点',
     (await page.locator('.acard .aid').allInnerTexts()).join(',') === 'F-01,F-02,F-03,F-04,F-05,F-06');
  ok('底部出现「开始 F-01」', (await page.locator('[data-act="open"]').last().innerText()).includes('F-01'));
  ok('进度条不再显示「内容接入」', !(await page.locator('.hero').innerText()).includes('内容接入'));

  sec('B 组 · F-01 讲解页：演示与厚度');
  await page.goto(FILE + '#m1/F-01');
  await page.reload();
  await page.waitForTimeout(200);
  ok('演示块在', (await page.locator('.tblock.demo').count()) === 1);
  ok('演示是点选四行', (await page.locator('#f01pick .pk').count()) === 4);
  ok('开局四行都收起', (await page.locator('.pkd.open').count()) === 0);
  await page.locator('#f01pick .pk').first().click();
  await page.waitForTimeout(120);
  ok('点第一行就展开', (await page.locator('#f01d-a.open').count()) === 1);
  ok('展开里给的是单位，不是走势图', (await page.locator('#f01d-a .pform').innerText()).includes('升'));
  ok('展开里给了判据：没有时间分母', (await page.locator('#f01d-a .pkx').innerText()).includes('没有时间分母'));
  await page.locator('#f01pick .pk').first().click();
  await page.waitForTimeout(120);
  ok('再点一次收起', (await page.locator('.pkd.open').count()) === 0);

  const whyTxt = await page.locator('.tblock .why').innerText();
  ok('讲解页有一句原理 + 详解', cn(whyTxt) >= 90, cn(whyTxt) + ' 字');
  const evTxt = await page.locator('.zD').innerText();
  ok('右栏「学完能做什么」按三段展开', evTxt.includes('学完能做什么') && evTxt.split('→').length >= 3);

  sec('B 组 · F-02 斜率尺：拖游标看斜率');
  await page.goto(FILE + '#m1/F-02');
  await page.reload();
  await page.waitForTimeout(200);
  ok('滑块在，开局停在第一档', (await page.locator('#f02sv').innerText()).includes('第 5 天'));
  ok('开局读数已经是 +30', (await page.locator('#f02out').innerText()).includes('+30'));
  ok('图上有游标虚线（一条 path + 一条虚线）',
     (await page.locator('#f02svg path').count()) === 1 &&
     (await page.locator('#f02svg line[stroke-dasharray]').count()) >= 1);
  await page.evaluate(() => {
    const el = document.getElementById('f02sld');
    el.value = String(el.max);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(150);
  ok('拖到最后一档，档位名跟着变', (await page.locator('#f02sv').innerText()).includes('第 25 天'));
  ok('最后一档读数是 −30', (await page.locator('#f02out').innerText()).includes('−30'));
  ok('读数里点出「命令写在纸上，斜率写在管子上」',
     (await page.locator('#f02out').innerText()).includes('管子上'));

  sec('B 组 · F-04 两个 500：拖扰动看分岔');
  await page.goto(FILE + '#m1/F-04');
  await page.reload();
  await page.waitForTimeout(200);
  ok('开局扰动 0，两条线重合', (await page.locator('#f04out').innerText()).includes('重合'));
  ok('开局图上只有两条线', (await page.locator('#f04svg path').count()) === 2);
  await page.evaluate(() => {
    const el = document.getElementById('f04sld');
    el.value = '1';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(150);
  ok('加到 100 升，读数说 A 回来、B 停住',
     (await page.locator('#f04out').innerText()).includes('五天回到 500'));
  ok('两条线仍然两条（一条回、一条垂着）', (await page.locator('#f04svg path').count()) === 2);
  ok('图例写清两个箱子的进出',
     (await page.evaluate(() => document.querySelector('#f04svg').textContent)).includes('封死'));

  sec('B 组 · F-03 / F-05 双栏对照');
  await page.goto(FILE + '#m1/F-03');
  await page.reload();
  await page.waitForTimeout(200);
  ok('F-03 左右各一条线', (await page.locator('.tblock.demo svg path').count()) === 2);
  ok('F-03 两栏都写了「池中水量」',
     (await page.evaluate(() => document.querySelector('.tblock.demo svg').textContent)).includes('池中水量'));
  ok('F-03 图注说「看两条线分别在第几天贴到底」',
     (await page.locator('.dnote').innerText()).includes('贴到底'));
  await page.goto(FILE + '#m1/F-05');
  await page.reload();
  await page.waitForTimeout(200);
  ok('F-05 左一右二，共三条线', (await page.locator('.tblock.demo svg path').count()) === 3);
  ok('F-05 右栏标了「在途」',
     (await page.evaluate(() => document.querySelector('.tblock.demo svg').textContent)).includes('在途'));

  sec('B 组 · 三步判分：错在第几步就报第几步');
  await page.goto(FILE + '#m1/F-01/q2');
  await page.reload();
  await page.waitForTimeout(200);
  const st = await page.evaluate(() => currentItem().steps.map(s => ({
    ans: s.ans, ks: s.opts.map(o => o.k)
  })));
  ok('这一题确实是三步', st.length === 3);
  for (let s = 0; s < 3; s++) {
    const k = (s === 1) ? st[s].ks.filter(x => x !== st[s].ans)[0] : st[s].ans;
    await page.locator('.bopt[data-s="' + s + '"][data-k="' + k + '"]').click();
  }
  await page.locator('#submit').click();
  await page.waitForTimeout(150);
  ok('反馈指出「第 2 步」', (await page.locator('.fb .step-tag').innerText()).trim() === '第 2 步');
  ok('反馈挂了错因标签 E*', /^E[1-6]$/.test((await page.locator('.fb .etag').innerText()).trim()));
  ok('反馈给了正确思路', (await page.locator('.fb .fix').innerText()).includes('3000 个杯子'));
  ok('失败的那一步标成错', (await page.locator('#step1').getAttribute('class')).includes('no'));
  ok('失败步之后还没判的步骤不被打成错',
     !(await page.locator('#step2').getAttribute('class') || '').includes('no'));

  sec('B 组 · 六题走完，进度落到 m1 段');
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE + '#m1/F-01');
  await page.reload();
  await page.waitForTimeout(200);
  await page.locator('[data-act="startQ"]').click();
  await page.waitForTimeout(120);
  for (let n = 0; n < 6; n++) {
    const it = await page.evaluate(() => {
      const i = currentItem();
      return {
        type: i.type, ans: i.ans,
        steps: i.steps ? i.steps.map(s => s.ans) : null
      };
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
  ok('小结页标题还挂着 F-01', (await page.locator('.zA .t1').innerText()).includes('F-01'));
  const saved = await page.evaluate(() => {
    const o = JSON.parse(localStorage.getItem('sysWb_v2') || '{}');
    return {
      m1: Object.keys((o.mods && o.mods.m1 && o.mods.m1.atoms) || {}),
      m0: Object.keys((o.mods && o.mods.m0 && o.mods.m0.atoms) || {})
    };
  });
  ok('F-01 的进度记在 m1 段', saved.m1.indexOf('F-01') >= 0, saved.m1.join(','));
  ok('没有写进 m0 段', saved.m0.indexOf('F-01') < 0 && saved.m0.length === 0, saved.m0.join(','));

  sec('B 组 · 窄屏 496');
  const mp = await ctx.newPage();
  await mp.setViewportSize({ width: 496, height: 900 });
  await mp.goto(FILE + '#m1/F-02');
  await mp.reload();
  await mp.waitForTimeout(250);
  ok('无横向滚动', await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const slH = await mp.locator('#f02sld').boundingBox();
  ok('滑块可点高度足够', slH && slH.height >= 20, slH && slH.height);
  await mp.goto(FILE + '#m1/F-01/q2');
  await mp.reload();
  await mp.waitForTimeout(200);
  const boH = await mp.locator('.bopt').first().boundingBox();
  ok('结构化候选按钮高度 ≥ 44', boH && boH.height >= 44, boH && boH.height);

  sec('控制台');
  ok('全程无 JS 报错', errs.length === 0, errs.join(' | '));

  console.log('\n===== ' + pass + ' PASS / ' + fail + ' FAIL =====');
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
