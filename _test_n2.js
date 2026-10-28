/* 系统思维工作台 · N2 专项验收（M2 回路接入）
   A 组 内容层：21 道结构化题的形状、错因、详解、模板归属（读产物里的 SYS）
   B 组 交互层：六卡接入、六个演示真能操作、三步判分、反馈滚到眼前、存档分段、窄屏
   用法：node _test_n2.js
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
  const M2 = await page.evaluate(() => {
    const m = SYS.modules.filter(x => x.code === 'M2')[0];
    return {
      code: m.code, n: m.atoms.length,
      atoms: m.atoms.map(a => ({
        id: a.id, name: a.name, demoType: a.demoType, evidence: a.evidence,
        why: (a.teach || {}).why || '', demo: a.demo, ready: a.ready,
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

  sec('A 组 · M2 的骨架');
  ok('M2 是第三个模块，六个考点', M2.n === 6);
  const ids = M2.atoms.map(a => a.id).join(',');
  ok('考点是 L-01 … L-06', ids === 'L-01,L-02,L-03,L-04,L-05,L-06', ids);
  ok('每个考点 8 道题（6 主 + 2 备）', M2.atoms.every(a => a.items.length === 8),
     M2.atoms.map(a => a.items.length).join('/'));
  const builds = M2.atoms.reduce((n, a) => n + a.items.filter(i => i.type === 'build').length, 0);
  ok('结构化题为 21 道', builds === 21, builds);
  ok('六张卡都接进来了', M2.atoms.every(a => a.ready === true));
  ok('没有剩下「待改造」的开放题',
     M2.atoms.every(a => a.items.every(i => i.type === 'build' || (i.opts && i.opts.length))));

  sec('A 组 · 三步的结构与判分（C1／C2）');
  const badStep = [], badCand = [], badAns = [], noTag = [], badAsk = [], lazyCand = [];
  M2.atoms.forEach(a => a.items.filter(i => i.type === 'build').forEach(i => {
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
     M2.atoms.every(a => a.items.filter(i => i.type === 'build').every(i => cn(i.fix) >= 20)));

  sec('A 组 · 讲解页厚度与可观察证据（C8／C7）');
  M2.atoms.forEach(a => {
    ok(a.id + ' 的详解在 90—110 字', cn(a.why) >= 90 && cn(a.why) <= 110, cn(a.why) + ' 字');
  });
  ok('六个考点都有 evidence', M2.atoms.every(a => (a.evidence || '').split('→').length === 3));
  ok('evidence 是「做 X → 素养 Y → 证据 Z」三段',
     M2.atoms.every(a => (a.evidence || '').indexOf('→') > 0));

  sec('A 组 · 模板归属与相邻规则（C6）');
  const seq = M2.atoms.map(a => a.demoType).join(',');
  ok('M2 的模板序列是 T2,T1,T2,T3,T1,T3', seq === 'T2,T1,T2,T3,T1,T3', seq);
  let adj = 0;
  M2.atoms.forEach((a, i) => { if (i && M2.atoms[i - 1].demoType === a.demoType) adj++; });
  ok('M2 内部相邻重复 0 处', adj === 0, adj);
  ok('六个考点都有演示', M2.atoms.every(a => a.demo && a.demo.view));
  const views = ['pair', 'revealList', 'slider', 'ring', 'track', 'cutList'];
  ok('演示视图都在已实现的六种里', M2.atoms.every(a => views.indexOf(a.demo.view) >= 0),
     M2.atoms.map(a => a.demo.view).join(','));
  ok('演示标题写的是动作句（含「看」）', M2.atoms.every(a => a.demo.title.indexOf('看') > 0),
     M2.atoms.map(a => a.demo.title).join(' / '));
  ok('演示标题不是四字总结', M2.atoms.every(a => a.demo.title.length >= 10));
  const cnt = {};
  ALL.forEach(m => m.atoms.forEach(a => { if (a.demoType) cnt[a.demoType] = (cnt[a.demoType] || 0) + 1; }));
  // N3 之后全库 24 个考点都接了，配比必须是 8 / 8 / 8
  ok('已接入的 24 个考点配比 8 / 8 / 8', cnt.T1 === 8 && cnt.T2 === 8 && cnt.T3 === 8, JSON.stringify(cnt));
  ok('每个模块内部都是 2 / 2 / 2',
     ALL.filter(m => ['M0', 'M1', 'M2'].indexOf(m.code) >= 0).every(m => {
       const c = {};
       m.atoms.forEach(a => { c[a.demoType] = (c[a.demoType] || 0) + 1; });
       return c.T1 === 2 && c.T2 === 2 && c.T3 === 2;
     }));
  ok('L-06 已经不是 T1（母本 7.6 那条调整落了地）',
     M2.atoms.filter(a => a.id === 'L-06')[0].demoType === 'T3');

  sec('A 组 · 题干不再带手写作答要求');
  const wantWrite = /请把|请指出|请画出|请设计|请给出|请分别说出|请用|请为每条边|请判断|说明你|并说明|请算出/;
  const leftOver = [];
  M2.atoms.forEach(a => a.items.filter(i => i.type === 'build').forEach(i => {
    if (wantWrite.test(i.stem)) leftOver.push(i.id);
  }));
  ok('结构化题的题干里没有「请把／请指出」这类手写要求', leftOver.length === 0, leftOver.join(','));
  const dangling = [];
  M2.atoms.forEach(a => a.items.filter(i => i.type === 'build').forEach(i => {
    const t = i.stem.replace(/<[^>]+>/g, '');
    if (/从$|从["“][^"”]*$|，$|：$|、$/.test(t.trim())) dangling.push(i.id);
  }));
  ok('没有切出半句话（末尾不留「从」这类残句）', dangling.length === 0, dangling.join(','));

  sec('A 组 · 母本留痕');
  const DOC = fs.readFileSync(path.join(DIR, '系统思维P0知识点与样题.html'), 'utf8');
  /* 只数「题目」的三步表：它们的 caption 里都写着「结构化三步」。
     7.18 起母本里还有普通对照表（也用了 bstep 样式），不能混进这个数——
     这条断言的本意是「每道结构化题都对着一张表」，不是「母本里有多少张表」。 */
  const tables = (DOC.match(/<table class="bstep"><caption>[^<]*结构化三步/g) || []).length;
  ok('母本里有 69 张题目三步表（M0 12 + M1 24 + M2 21 + M3 12）', tables === 69, tables);
  ok('M2 的表题按阶写（还原壳 / 诊断壳 / 设计壳）',
     /L-01 \/ Q2 · 结构化三步（还原壳）/.test(DOC) && /L-01 \/ Q5 · 结构化三步（诊断壳）/.test(DOC) &&
     /L-01 \/ Q6 · 结构化三步（设计壳）/.test(DOC));

  /* ================= B 组：交互 ================= */
  sec('B 组 · 首页 M2 已接入');
  await pickMod(page, 'm2');
  ok('M2 六张卡都不是占位态', (await page.locator('.acard.st-lock').count()) === 0);
  ok('六张卡都是 L 段考点',
     (await page.locator('.acard .aid').allInnerTexts()).join(',') === 'L-01,L-02,L-03,L-04,L-05,L-06');
  ok('底部出现「开始 L-01」', (await page.locator('[data-act="open"]').last().innerText()).includes('L-01'));
  ok('进度条不再显示「内容接入」', !(await page.locator('.hero').innerText()).includes('内容接入'));

  sec('B 组 · L-01 同图两种命运：双栏两条线');
  await page.goto(FILE + '#m2/L-01');
  await page.reload();
  await page.waitForTimeout(200);
  ok('演示块在', (await page.locator('.tblock.demo').count()) === 1);
  ok('左右各一条线，共两条', (await page.locator('.tblock.demo svg path').count()) === 2);
  const l01txt = await page.evaluate(() => document.querySelector('.tblock.demo svg').textContent);
  ok('两栏都标了「用户数」', l01txt.split('用户数').length === 3);
  ok('脚注写清第 12 个月两栏各是多少',
     l01txt.includes('8916') && l01txt.includes('69'));
  ok('图注讲清只有方向不同、刻度同一条',
     (await page.locator('.dnote').innerText()).includes('唯一的差别') &&
     (await page.locator('.dnote').innerText()).includes('刻度同一条'));

  sec('B 组 · L-02 改目标值：滑块三档');
  await page.goto(FILE + '#m2/L-02');
  await page.reload();
  await page.waitForTimeout(200);
  ok('滑块在，开局停在 18℃', (await page.locator('#l02sv').innerText()).includes('18℃'));
  ok('开局读数说停在 18.0℃', (await page.locator('#l02out').innerText()).includes('18.0'));
  ok('图上有一条 22℃ 参照线',
     (await page.evaluate(() => document.querySelector('#l02svg').textContent)).includes('22℃'));
  await page.evaluate(() => {
    const el = document.getElementById('l02sld');
    el.value = String(el.max);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(150);
  ok('拖到最后一档，档位名变成 26℃', (await page.locator('#l02sv').innerText()).includes('26℃'));
  ok('读数说停在 26.0℃ 且形状一样', (await page.locator('#l02out').innerText()).includes('26.0'));
  ok('读数点出「稳在哪儿才是要害」',
     (await page.locator('#l02out').innerText()).includes('稳在哪儿'));

  sec('B 组 · L-03 换个名字：两栏画同一批数');
  await page.goto(FILE + '#m2/L-03');
  await page.reload();
  await page.waitForTimeout(200);
  ok('左右各一条线，共两条', (await page.locator('.tblock.demo svg path').count()) === 2);
  const l03txt = await page.evaluate(() => document.querySelector('.tblock.demo svg').textContent);
  ok('左栏叫「库存」、右栏叫「积压」', l03txt.includes('库存') && l03txt.includes('积压'));
  ok('两栏脚注是两种读法',
     l03txt.includes('缺了就补') && l03txt.includes('越补越积压'));
  ok('图注说明两栏曲线一丝不差',
     (await page.locator('.dnote').innerText()).includes('一丝不差'));

  sec('B 组 · L-04 改一条边：三行点选');
  await page.goto(FILE + '#m2/L-04');
  await page.reload();
  await page.waitForTimeout(200);
  ok('演示是点选三行', (await page.locator('#l04pick .pk').count()) === 3);
  ok('开局三行都收起', (await page.locator('.pkd.open').count()) === 0);
  await page.locator('#l04pick .pk').nth(1).click();
  await page.waitForTimeout(120);
  ok('点第二行就展开', (await page.locator('#l04d-n1.open').count()) === 1);
  ok('展开里给的是 O 的计数与性质',
     (await page.locator('#l04d-n1 .pform').innerText()).includes('O 个数') &&
     (await page.locator('#l04d-n1 .pform').innerText()).includes('调节'));
  await page.locator('#l04pick .pk').nth(2).click();
  await page.waitForTimeout(120);
  ok('点第三行换成它，前一行收起', (await page.locator('.pkd.open').count()) === 1 &&
     (await page.locator('#l04d-n2.open').count()) === 1);
  ok('翻两条回到偶数、回到增强',
     (await page.locator('#l04d-n2 .pform').innerText()).includes('偶数') &&
     (await page.locator('#l04d-n2 .pform').innerText()).includes('增强'));
  await page.locator('#l04pick .pk').nth(2).click();
  await page.waitForTimeout(120);
  ok('再点一次收起', (await page.locator('.pkd.open').count()) === 0);

  sec('B 组 · L-05 拨延迟：摆幅变、中心不变');
  await page.goto(FILE + '#m2/L-05');
  await page.reload();
  await page.waitForTimeout(200);
  ok('滑块在，开局停在 0 分钟', (await page.locator('#l05sv').innerText()).includes('0 分钟'));
  ok('开局读数说停住、没越过', (await page.locator('#l05out').innerText()).includes('一次都没越过'));
  ok('图上有一条目标参照线',
     (await page.evaluate(() => document.querySelector('#l05svg').textContent)).includes('目标 500'));
  await page.evaluate(() => {
    const el = document.getElementById('l05sld');
    el.value = '1';
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(150);
  ok('15 分钟这档冲过头再收回', (await page.locator('#l05out').innerText()).includes('527'));
  await page.evaluate(() => {
    const el = document.getElementById('l05sld');
    el.value = String(el.max);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(150);
  ok('60 分钟这档在 640 与 360 之间摆',
     (await page.locator('#l05out').innerText()).includes('640') &&
     (await page.locator('#l05out').innerText()).includes('360'));
  ok('读数点出中心还是 500', (await page.locator('#l05out').innerText()).includes('中心仍是 500'));

  sec('B 组 · L-06 点三个时点：换手早于形状');
  await page.goto(FILE + '#m2/L-06');
  await page.reload();
  await page.waitForTimeout(200);
  ok('演示是点选三行', (await page.locator('#l06pick .pk').count()) === 3);
  await page.locator('#l06pick .pk').nth(1).click();
  await page.waitForTimeout(120);
  ok('第 15 个月两力相等', (await page.locator('#l06d-m15 .pform').innerText()).includes('1.0'));
  ok('这一行点明形状上看不出来',
     (await page.locator('#l06d-m15 .pkx').innerText()).includes('看不出来'));
  await page.locator('#l06pick .pk').nth(2).click();
  await page.waitForTimeout(120);
  ok('第 21 个月调节已反超', (await page.locator('#l06d-m21 .pform').innerText()).includes('1.4'));

  sec('B 组 · 三步判分：错在第几步就报第几步');
  await page.goto(FILE + '#m2/L-01/q2');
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
  await page.waitForTimeout(200);
  ok('反馈指出「第 2 步」', (await page.locator('.fb .step-tag').innerText()).trim() === '第 2 步');
  ok('反馈挂了错因标签 E*', /^E[1-6]$/.test((await page.locator('.fb .etag').innerText()).trim()));
  ok('反馈给了正确思路', (await page.locator('.fb .fix').innerText()).includes('绕一圈方向相同'));
  ok('失败的那一步标成错', (await page.locator('#step1').getAttribute('class')).includes('no'));
  ok('失败步之后还没判的步骤不被打成错',
     !(await page.locator('#step2').getAttribute('class') || '').includes('no'));

  sec('B 组 · 提交后反馈自己滚到眼前');
  const vis = await page.evaluate(() => {
    const b = document.getElementById('zB').getBoundingClientRect();
    const f = document.getElementById('fb').getBoundingClientRect();
    return { top: Math.round(f.top), boxTop: Math.round(b.top), boxH: Math.round(b.height), scroll: document.getElementById('zB').scrollTop };
  });
  ok('容器确实滚下去了', vis.scroll > 0, JSON.stringify(vis));
  ok('反馈顶部落在可视区里（按了提交不会像没反应）',
     vis.top >= vis.boxTop - 2 && vis.top < vis.boxTop + vis.boxH - 40, JSON.stringify(vis));

  sec('B 组 · 六题走完，进度落到 m2 段');
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE + '#m2/L-01');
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
  ok('小结页标题还挂着 L-01', (await page.locator('.zA .t1').innerText()).includes('L-01'));
  const saved = await page.evaluate(() => {
    const o = JSON.parse(localStorage.getItem('sysWb_v2') || '{}');
    return {
      m2: Object.keys((o.mods && o.mods.m2 && o.mods.m2.atoms) || {}),
      m1: Object.keys((o.mods && o.mods.m1 && o.mods.m1.atoms) || {}),
      m0: Object.keys((o.mods && o.mods.m0 && o.mods.m0.atoms) || {})
    };
  });
  ok('L-01 的进度记在 m2 段', saved.m2.indexOf('L-01') >= 0, saved.m2.join(','));
  ok('没有写进 m1 段', saved.m1.length === 0, saved.m1.join(','));
  ok('没有写进 m0 段', saved.m0.length === 0, saved.m0.join(','));

  sec('B 组 · 小结三档必须说实话（换问法 / 重做 都算第二档）');
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE + '#m2/L-02');
  await page.reload();
  await page.waitForTimeout(200);
  await page.locator('[data-act="startQ"]').click();
  await page.waitForTimeout(120);

  const cur = () => page.evaluate(() => {
    const i = currentItem();
    return { id: i.id, kind: i.kind, type: i.type, ans: i.ans,
             opts: i.opts ? i.opts.map(o => o.k) : null,
             steps: i.steps ? i.steps.map(s => s.ans) : null };
  });
  async function submitRight(c) {
    if (c.type === 'build') {
      for (let s = 0; s < c.steps.length; s++) {
        await page.locator('.bopt[data-s="' + s + '"][data-k="' + c.steps[s] + '"]').click();
      }
    } else {
      await page.locator('.opt[data-k="' + c.ans + '"]').click();
    }
    await page.locator('#submit').click();
    await page.waitForTimeout(120);
  }
  async function submitWrong(c) {
    if (c.type === 'build') {
      const ws = await page.evaluate(() => currentItem().steps.map(s => s.opts.map(o => o.k).find(k => k !== s.ans)));
      for (let s = 0; s < ws.length; s++) {
        await page.locator('.bopt[data-s="' + s + '"][data-k="' + ws[s] + '"]').click();
      }
    } else {
      await page.locator('.opt[data-k="' + c.opts.find(k => k !== c.ans) + '"]').click();
    }
    await page.locator('#submit').click();
    await page.waitForTimeout(150);
  }

  // 第 1 题：一次答对
  await submitRight(await cur());
  await page.locator('[data-act="next"]').click(); await page.waitForTimeout(110);
  // 第 2 题：答错 → 换问法 → 答对
  await submitWrong(await cur());
  await page.locator('[data-act="swap"]').click(); await page.waitForTimeout(150);
  await submitRight(await cur());
  await page.locator('[data-act="next"]').click(); await page.waitForTimeout(110);
  // 第 3 题：一次答对
  await submitRight(await cur());
  await page.locator('[data-act="next"]').click(); await page.waitForTimeout(110);
  // 第 4 题（L3，没有备题）：答错 → 回看演示 → 重做 → 答对
  const q4 = await cur();
  await submitWrong(q4);
  ok('L3 没有换问法，只给回来重做', await page.locator('[data-act="swap"]').count() === 0);
  await page.locator('[data-act="again"]').click(); await page.waitForTimeout(150);
  await submitRight(await cur());
  await page.locator('[data-act="next"]').click(); await page.waitForTimeout(110);
  // 第 5、6 题：一次答对
  for (let n = 0; n < 2; n++) {
    await submitRight(await cur());
    await page.locator('[data-act="next"]').click(); await page.waitForTimeout(150);
  }

  const rows = await page.locator('.sum .row').allInnerTexts();
  ok('三行仍在', rows.length === 3, rows.length);
  ok('一次答对只数第一次就对的 4 道', /一次答对[\s\S]*4\s*\/\s*6/.test(rows[0]), rows[0]);
  ok('第二档叫「换问法／重做才过」，记 2 道', rows[1].includes('重做') && /2\s*\/\s*6/.test(rows[1]), rows[1]);
  ok('重做后答对不再冒充一次答对（回归点）', !/5\s*\/\s*6|6\s*\/\s*6/.test(rows[0]), rows[0]);
  ok('两档加起来正好 6', (parseInt(rows[0].match(/(\d+)\s*\/\s*6/)[1], 10) +
     parseInt(rows[1].match(/(\d+)\s*\/\s*6/)[1], 10)) === 6, rows[0] + ' | ' + rows[1]);

  await page.locator('[data-act="home"]').first().click();
  await page.waitForTimeout(200);
  ok('首页卡片徽标写「已过 · 二次」',
     (await page.locator('.acard.st-swap').first().innerText()).includes('二次'));

  sec('B 组 · 窄屏 496');
  const mp = await ctx.newPage();
  await mp.setViewportSize({ width: 496, height: 900 });
  await mp.goto(FILE + '#m2/L-05');
  await mp.reload();
  await mp.waitForTimeout(250);
  ok('无横向滚动', await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const slH = await mp.locator('#l05sld').boundingBox();
  ok('滑块可点高度足够', slH && slH.height >= 20, slH && slH.height);
  await mp.goto(FILE + '#m2/L-01/q2');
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
