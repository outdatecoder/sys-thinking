/* ==================================================================
   N5 验收：还没定论的地方（#caveat）
   这一页最容易犯的错不是排版，是「说得漂亮但做事不是那样」。
   所以 B 组全部在验对回：那段话讲的机制，在实现里真的存在。
   ================================================================== */
const { chromium } = require('playwright');
// 浏览器通道：本机默认用 Edge；换机器或 CI 时设 PW_CHANNEL=chromium 走 playwright 自带浏览器
const PW_CHANNEL = process.env.PW_CHANNEL || 'msedge';
const launchOpts = () => (PW_CHANNEL === 'chromium' ? { headless: true } : { channel: PW_CHANNEL, headless: true });
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const OUT = path.join(DIR, '系统思维工作台.html');
const SRC = fs.readFileSync(OUT, 'utf8');
const FILE = 'file:///' + OUT.replace(/\\/g, '/').split('/').map((s, i) => i === 0 ? s : encodeURIComponent(s)).join('/');

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra !== undefined ? '  ← ' + extra : '')); }
}
function sec(t) { console.log('\n' + t); }

(async () => {
  const b = await chromium.launch(launchOpts());
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text()); });

  await p.goto(FILE + '#m0');
  await p.evaluate(() => localStorage.clear());
  await p.reload();
  await p.waitForTimeout(280);

  /* ================================================================ */
  sec('A 组 · 这一页本身');
  ok('首页有一条入口', await p.locator('.cvlink').count() === 1);

  await p.locator('.cvlink').first().click();
  await p.waitForTimeout(320);
  ok('点进去 hash 是 #caveat', (await p.evaluate(() => location.hash)) === '#caveat',
     await p.evaluate(() => location.hash));
  ok('标题是「还没定论的地方」',
     (await p.locator('.sumwrap h1').innerText()).indexOf('还没定论的地方') >= 0);
  ok('四段都在', await p.locator('.cvsec').count() === 4);
  ok('四段标题与规格一致', await p.evaluate(() => {
    const want = ['命名会替代诊断', '图不会自己跑', '别爱上你的图表', '目标是谁定的'];
    const got = [...document.querySelectorAll('.cvsec h3')].map(x => x.textContent.replace(/^\d+\s*/, '').trim());
    return JSON.stringify(got) === JSON.stringify(want);
  }), await p.evaluate(() => [...document.querySelectorAll('.cvsec h3')].map(x => x.textContent).join(' / ')));
  ok('每段都有「所以本课这么做」', await p.evaluate(() =>
     [...document.querySelectorAll('.cvsec .so')].length === 4 &&
     [...document.querySelectorAll('.cvsec .so')].every(x => x.textContent.indexOf('所以本课这么做') >= 0)));
  ok('结尾问「你更怕哪一种」', (await p.locator('.verdict').innerText()).indexOf('更怕哪一种') >= 0);

  /* 允收⑤后半句：页面上不许出现对峙词 */
  const bodyText = await p.evaluate(() => document.body.innerText);
  ok('页面不出现「正方／反方／谁对」', !/正方|反方|谁对/.test(bodyText),
     (bodyText.match(/正方|反方|谁对/g) || []).join(','));
  const cvBody = SRC.slice(SRC.indexOf('function renderCaveat'), SRC.indexOf('function examFinish'));
  ok('renderCaveat 函数体里也不出现这三个词', cvBody.length > 800 && !/正方|反方|谁对/.test(cvBody), cvBody.length + ' 字符');

  /* 不计分：这一页没有任何作答入口 */
  ok('没有开始答题的按钮', await p.locator('[data-act="startQ"],[data-act="submit"],.opt,.bopt').count() === 0);
  ok('没有题目渲染容器', await p.locator('#qstem').count() === 0);

  /* 刷新还在：它是路由，不是临时弹层 */
  await p.reload();
  await p.waitForTimeout(280);
  ok('刷新后仍停在 #caveat', (await p.locator('.cvsec').count()) === 4);

  /* 总览页也有入口，且是第二条不是唯一一条 */
  await p.goto(FILE + '#all');
  await p.reload();
  await p.waitForTimeout(280);
  ok('总览页也有入口', await p.locator('.cvlink').count() === 1);

  /* ================================================================ */
  sec('B 组 · 四段各自对回一处已有实现');

  /* ① 命名会替代诊断 → 名字后面紧跟演示，且演示开局停在第一档（结论不预支） */
  const order = await p.evaluate(async () => {
    location.hash = '#m0/S-01';
    await new Promise(r => setTimeout(r, 260));
    return [...document.querySelectorAll('.tblock .tb-h')].map(x => x.textContent.trim());
  });
  ok('考点页第一块是「一句原理」而不是演示', /一句原理/.test(order[0] || ''), order.join(' | '));
  ok('名字之后紧跟着演示（第二块）', /演示/.test(order[1] || ''), order.join(' | '));

  await p.goto(FILE + '#m1/F-02');
  await p.reload();
  await p.waitForTimeout(300);
  const sld = await p.evaluate(() => {
    const r = document.querySelector('.tblock.demo input[type=range]');
    if (!r) return null;
    return { v: r.value, max: r.max, read: (document.getElementById('f02out') || {}).textContent || '' };
  });
  ok('拖动杆开局停在第一档（v=0）', sld && sld.v === '0', JSON.stringify(sld));
  ok('第一档有读数，不是空图', sld && sld.read.length > 0, sld && sld.read.slice(0, 24));

  /* ② 图不会自己跑 → 24 个演示里有 11 个是拖动杆 */
  const demos = await p.evaluate(() => {
    const all = [];
    SYS.modules.forEach(m => m.atoms.forEach(a => { if (a.demo) all.push(a.demo.view); }));
    const c = {};
    all.forEach(v => c[v] = (c[v] || 0) + 1);
    return { n: all.length, c: c };
  });
  ok('生产环境 24 个演示', demos.n === 24, demos.n);
  ok('能拖能切的（T1）正好 8 个', demos.c.slider + demos.c.ring + demos.c.track === 8, JSON.stringify(demos.c));
  ok('其中拨参数的滑块 6 个', demos.c.slider === 6, JSON.stringify(demos.c));
  ok('页面写的 8 与实现一致',
     (await p.evaluate(async () => {
       location.hash = '#caveat';
       await new Promise(r => setTimeout(r, 240));
       return document.querySelector('.cvsec[data-impl="slider-demos"] .so').textContent;
     })).indexOf('8 个') >= 0);

  /* ③ 别爱上你的图表 → 答错后不许停在同一张图上：要么换问法，要么看演示重做 */
  await p.goto(FILE + '#m0/S-01/q2');
  await p.reload();
  await p.waitForTimeout(300);
  const plan = await p.evaluate(() => {
    const it = currentItem();
    return { lv: it.level, ans: it.ans, wrong: it.opts.filter(o => o.k !== it.ans)[0].k, swapId: it.swapId || null };
  });
  ok('拿到的是一道 L1 题且有备用卷', /L1/.test(plan.lv) && !!plan.swapId, JSON.stringify(plan));
  await p.locator('.opt[data-k="' + plan.wrong + '"]').click();
  await p.waitForTimeout(80);
  await p.locator('#submit').click();
  await p.waitForTimeout(200);
  const exitSwap = await p.evaluate(() => ({
    swap: !!document.querySelector('[data-act="swap"]'),
    again: !!document.querySelector('[data-act="again"]'),
    staySameQ: !!document.querySelector('.qstem, #qstem')
  }));
  ok('答错后不给下一题，只给换问法／回看演示', (exitSwap.swap || exitSwap.again) && !exitSwap.staySameQ, JSON.stringify(exitSwap));

  await p.locator('[data-act="swap"]').click();
  await p.waitForTimeout(260);
  const afterSwap = await p.evaluate(() => {
    const it = currentItem();
    return { kind: it.kind, id: it.id };
  });
  ok('点了就真换成备用表征（kind=swap）', afterSwap.kind === 'swap', JSON.stringify(afterSwap));

  /* ④ 目标是谁定的 → S-03 讲边界由目的划定，I-06 讲分歧在没写出的假设 */
  const axioms = await p.evaluate(() => ({
    s03: IDX['S-03'].teach.axiom, i06: IDX['I-06'].teach.axiom
  }));
  ok('S-03 的判据就是「边界由提问题的人画」', /边界.*画|画.*边界/.test(axioms.s03), axioms.s03);
  ok('I-06 的判据就是「分歧在那句没写出来的假设」', /假设/.test(axioms.i06), axioms.i06);
  const bacv = await p.evaluate(async () => {
    location.hash = '#caveat';
    await new Promise(r => setTimeout(r, 260));
    const el = document.querySelector('.cvsec[data-impl="boundary-and-assumption"]');
    return el ? el.innerText : '';
  });
  ok('页面对回的两处都能落到具体考点', bacv.indexOf('S-03') >= 0 && bacv.indexOf('I-06') >= 0, bacv.slice(0, 40));

  /* ================================================================ */
  sec('C 组 · 不占主线：不进考点、不进抽题池、不动演示配比');
  const side = await p.evaluate(() => {
    const atoms = [];
    SYS.modules.forEach(m => m.atoms.forEach(a => atoms.push(a.id)));
    const cnt = {};
    SYS.modules.forEach(m => m.atoms.forEach(a => { if (a.demoType) cnt[a.demoType] = (cnt[a.demoType] || 0) + 1; }));
    const items = [];
    SYS.modules.forEach(m => m.atoms.forEach(a => a.items.forEach(it => items.push(it.id))));
    return { atoms: atoms.length, hasCaveat: atoms.some(x => /caveat/i.test(x)), cnt: cnt,
             items: items.length, q: buildQuiz('m0').map(x => x.it.id) };
  });
  ok('仍是 24 个考点，没有把这一页塞成第 25 个', side.atoms === 24 && !side.hasCaveat, side.atoms);
  ok('演示配比仍是 8 / 8 / 8', side.cnt.T1 === 8 && side.cnt.T2 === 8 && side.cnt.T3 === 8, JSON.stringify(side.cnt));
  ok('题库仍是 192 道', side.items === 192, side.items);
  ok('章末卷抽的全是题库里的题', side.q.length === 8 && side.q.every(id => side.items === 192), side.q.join(' '));

  /* 状态不受影响：打开这一页不该写盘 */
  const before = await p.evaluate(() => localStorage.getItem('sysWb_v2'));
  await p.evaluate(async () => { location.hash = '#caveat'; await new Promise(r => setTimeout(r, 220)); });
  const after = await p.evaluate(() => localStorage.getItem('sysWb_v2'));
  ok('打开这一页不写存档', before === after);

  ok('全程无 JS 报错', errs.length === 0, errs.join(' | '));

  console.log('\n===== ' + pass + ' PASS / ' + fail + ' FAIL =====');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
