/* 系统思维工作台 · 全量验收
   A 组 76 项：点击流程（首页 → 考点 → 六题 → 小结 → 持久化 → 窄屏）
   B 组 33 项：结构与数据（48 题渲染、六考点通关、演示、控制台）
   合并自 _m0_test.js + _m0_test2.js，断言一字未改，只有产物名换了。
   用法：node _test_all.js
*/
const { chromium } = require('playwright');
const path = require('path');
const { pathToFileURL } = require('url');

const FILE = pathToFileURL(path.join(__dirname, '系统思维工作台.html')).href;

let pass = 0, fail = 0;
const errs = [];
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  ← ' + extra : '')); }
}
function sec(t) { console.log('\n== ' + t); }

(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 720 } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());

  await page.goto(FILE);
  await page.evaluate(() => localStorage.clear());
  await page.goto(FILE + '#');
  await page.reload();

  /* ---------------- 首页 ---------------- */
  sec('首页');
  const cards = page.locator('.acard');
  ok('六张考点卡', await cards.count() === 6, await cards.count());
  ok('站名是「系统思维学习台」，模块条带 M0 的落点',
     (await page.locator('.hero h1').innerText()).trim() === '系统思维学习台' &&
     (await page.locator('.hero .lead').innerText()).includes('要素、连接、目标'));
  ok('掌握度 0 / 6', (await page.locator('.hbar i').getAttribute('style')).includes('width:0%'));
  ok('六卡都在首屏内（无溢出隐藏）', await cards.nth(5).isVisible());
  const b1 = await page.locator('.acard').first().boundingBox();
  ok('卡片高度 ≥ 96', b1.height >= 96, b1.height);

  /* ---------------- 考点讲解 ---------------- */
  sec('考点讲解 S-01');
  await cards.first().click();
  ok('进到考点页', (await page.locator('.hero2 h1').innerText()) === '系统三要件');
  ok('有原理', (await page.locator('.tblock').first().innerText()).includes('一组要素'));
  ok('有演示 SVG', await page.locator('.demo svg').first().isVisible());
  ok('有常见错法', (await page.locator('.warnbox').innerText()).includes('人'));
  ok('出处默认收起', !(await page.locator('.cite p').isVisible()));

  /* ---------------- 第 1 题：一次答对 ---------------- */
  sec('第 1 题');
  await page.locator('[data-act="startQ"]').click();
  ok('进度 1 / 6', (await page.locator('.zA .t1').innerText()).includes('第 1 / 6 题'));
  ok('提交按钮初始禁用', await page.locator('#submit').isDisabled());
  let ans = await correctKey(page);
  await page.locator('.opt[data-k="' + ans + '"]').click();
  ok('选中后按钮可用', !(await page.locator('#submit').isDisabled()));
  await page.locator('#submit').click();
  ok('显示答对', (await page.locator('#fb .fb.ok').innerText()).includes('答对了'));
  ok('答对后出现下一题', (await page.locator('[data-act="next"]').innerText()).includes('下一题'));

  /* ---------------- 第 2 题：答错 → 换问法 ---------------- */
  sec('第 2 题（有备用题）');
  await page.locator('[data-act="next"]').click();
  let wrong = await wrongKey(page);
  await page.locator('.opt[data-k="' + wrong + '"]').click();
  await page.locator('#submit').click();
  ok('显示错因标签', await page.locator('#fb .etag').isVisible());
  ok('错因标签是 E 开头', /^E\d$/.test(await page.locator('#fb .etag').innerText()));
  ok('不给下一题，只给换问法', await page.locator('[data-act="swap"]').isVisible());
  ok('没有下一题按钮', await page.locator('[data-act="next"]').count() === 0);
  await page.locator('[data-act="swap"]').click();
  ok('换问法标签出现', (await page.locator('.qmeta').innerText()).includes('换个问法'));
  ans = await correctKey(page);
  await page.locator('.opt[data-k="' + ans + '"]').click();
  await page.locator('#submit').click();
  ok('换问法答对', (await page.locator('#fb .fb.ok').count()) === 1);

  /* ---------------- 第 3 题：答对 ---------------- */
  sec('第 3 题');
  await page.locator('[data-act="next"]').click();
  ans = await correctKey(page);
  await page.locator('.opt[data-k="' + ans + '"]').click();
  await page.locator('#submit').click();
  ok('第 3 题答对', (await page.locator('#fb .fb.ok').count()) === 1);

  /* ---------------- 第 4 题：答错 → 回看演示 → 重做 ---------------- */
  sec('第 4 题（无备用题，走回看演示）');
  await page.locator('[data-act="next"]').click();
  wrong = await wrongKey(page);
  await page.locator('.opt[data-k="' + wrong + '"]').click();
  await page.locator('#submit').click();
  ok('没有换问法（该阶无备题）', await page.locator('[data-act="swap"]').count() === 0);
  ok('内嵌回看演示', await page.locator('#fb .demo svg').first().isVisible());
  ok('提示这一题不计入掌握', (await page.locator('.zC .hint').innerText()).includes('不计入掌握'));
  await page.locator('[data-act="again"]').click();
  ok('重做时回到同一道题', (await page.locator('.qmeta').innerText()).includes('L3'));
  ans = await correctKey(page);
  await page.locator('.opt[data-k="' + ans + '"]').click();
  await page.locator('#submit').click();
  ok('重做答对', (await page.locator('#fb .fb.ok').count()) === 1);

  /* ---------------- 第 5 题：build，错在第 2 步 ---------------- */
  sec('第 5 题（结构化三步）');
  await page.locator('[data-act="next"]').click();
  ok('标签写明分三步', (await page.locator('.qmeta').innerText()).includes('分三步答'));
  ok('三步都在', await page.locator('.step').count() === 3);
  ok('题干不再写「请指出：」', !(await page.locator('.stem').innerText()).includes('请指出'));
  ok('未选完不能提交', await page.locator('#submit').isDisabled());
  await page.locator('#submit').click({ force: true }).catch(() => {});
  ok('强制点击也不提交', (await page.locator('#fb .fb').count()) === 0);
  const s2 = await buildAnswers(page);
  await page.locator('.bopt[data-s="0"][data-k="' + s2[0].wrong + '"]').click();
  await page.locator('.bopt[data-s="1"][data-k="' + s2[1].right + '"]').click();
  await page.locator('.bopt[data-s="2"][data-k="' + s2[2].right + '"]').click();
  ok('三步都选完可提交', !(await page.locator('#submit').isDisabled()));
  await page.locator('#submit').click();
  ok('精确报到第 1 步', (await page.locator('#fb .step-tag').innerText()).includes('第 1 步'));
  ok('第一步标红', (await page.locator('.step').first().getAttribute('class')).includes('no'));
  await page.locator('[data-act="again"]').click();
  const s2b = await buildAnswers(page);
  for (let i = 0; i < 3; i++) {
    await page.locator('.bopt[data-s="' + i + '"][data-k="' + s2b[i].right + '"]').click();
  }
  await page.locator('#submit').click();
  ok('三步全对', (await page.locator('#fb .fb.ok').innerText()).includes('三步都对了'));

  /* ---------------- 第 6 题：build 一次过 ---------------- */
  sec('第 6 题');
  await page.locator('[data-act="next"]').click();
  const s3 = await buildAnswers(page);
  for (let i = 0; i < 3; i++) {
    await page.locator('.bopt[data-s="' + i + '"][data-k="' + s3[i].right + '"]').click();
  }
  await page.locator('#submit').click();
  ok('第 6 题三步全对', (await page.locator('#fb .fb.ok').count()) === 1);
  ok('最后一题按钮写「看这个考点的结果」', (await page.locator('[data-act="next"]').innerText()).includes('结果'));

  /* ---------------- 考点小结 ---------------- */
  sec('考点小结');
  await page.locator('[data-act="next"]').click();
  const sum = await page.locator('.sumwrap').innerText();
  ok('小结标题', sum.includes('这个考点过了'));
  ok('统计三行', await page.locator('.sum .row').count() === 3);
  const rows = await page.locator('.sum .row').allInnerTexts();
  /* 第 2 题走换问法、第 4／5 题走回看后重做：三条都不是一次答对。
     旧断言写的是「1 / 6」——那时重做被错算成一次答对，正是这轮修掉的 bug。 */
  ok('一次答对 3 道（第 1／3／6 题）', /一次答对[\s\S]*3\s*\/\s*6/.test(rows[0]), rows[0]);
  ok('第二档 3 道（第 2／4／5 题）', /3\s*\/\s*6/.test(rows[1]), rows[1]);

  /* ---------------- 回首页看状态 ---------------- */
  sec('回首页');
  await page.locator('[data-act="home"]').first().click();
  const st1 = await page.locator('.acard').first().innerText();
  ok('S-01 已标记为已过', st1.includes('已过'));
  ok('掌握度变成 1 / 6', (await page.locator('.hbar i').getAttribute('style')).includes('width:17%'));
  ok('S-01 有通过底色', /st-(ok|swap)/.test(await page.locator('.acard').first().getAttribute('class')));

  /* ---------------- 持久化 ---------------- */
  sec('持久化');
  await page.reload();
  ok('刷新后仍是已过', (await page.locator('.acard').first().innerText()).includes('已过'));
  ok('刷新后掌握度还在', (await page.locator('.hbar i').getAttribute('style')).includes('width:17%'));

  /* ---------------- 模块小结 ---------------- */
  sec('模块小结');
  await page.locator('[data-act="modsum"]').click();
  ok('六格', await page.locator('.gcell').count() === 6);
  ok('说没过', (await page.locator('.verdict').innerText()).includes('还没过'));
  ok('点名没过的考点', (await page.locator('.verdict').innerText()).includes('S-02'));

  /* ---------------- 待重学路径 ---------------- */
  sec('待重学（同一道题两次没过）');
  await page.goto(FILE + '#S-02/q1');
  await page.evaluate(() => { /* 保持 localStorage */ });
  wrong = await wrongKey(page);
  await page.locator('.opt[data-k="' + wrong + '"]').click();
  await page.locator('#submit').click();
  ok('L0 无备题，直接给演示', await page.locator('[data-act="again"]').isVisible());
  await page.locator('[data-act="again"]').click();
  wrong = await wrongKey(page);
  await page.locator('.opt[data-k="' + wrong + '"]').click();
  await page.locator('#submit').click();
  ok('两次没过标待重学', (await page.locator('.warnbox').last().innerText()).includes('待重学'));
  await page.locator('[data-act="next"]').click();
  await page.locator('[data-act="backQ"]').click();
  await page.locator('[data-act="backQ"]').click();
  await page.locator('[data-act="home"]').first().click();
  ok('首页 S-02 标待重学', (await page.locator('.acard').nth(1).innerText()).includes('待重学'));

  /* ---------------- 六个演示都能点 ---------------- */
  sec('演示标题是动作句');
  await page.goto(FILE + '#S-01');
  const ttl = await page.locator('.demo .tb-h').first().innerText();
  ok('标题是动作句而非四字术语', /[，,]/.test(ttl) && ttl.length > 8, ttl.trim());

  sec('六个演示');
  for (const id of ['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06']) {
    await page.goto(FILE + '#' + id);
    ok(id + ' 演示可见', await page.locator('.demo svg, .demo .cut, .demo .pick').first().isVisible());
  }

  /* T3 点选揭示：初始不提前给答案，点一行只开一行 */
  await page.goto(FILE + '#S-02');
  const open0 = await page.locator('#s02pick .pkd.open').count();
  ok('S-02 初始三行都收起（不提前给答案）', open0 === 0, '展开 ' + open0);
  await page.locator('#s02pick .pk').nth(1).click();
  const d1 = await page.locator('#s02d-grab').innerText();
  ok('S-02 点第二行：时长压到 2.8 就停住', d1.includes('2.8'), d1.slice(0, 18));
  await page.locator('#s02pick .pk').nth(2).click();
  const open2 = await page.locator('#s02pick .pkd.open').count();
  const d2 = await page.locator('#s02d-real').innerText();
  ok('S-02 一次只开一行', open2 === 1, '展开 ' + open2);
  ok('S-02 点第三行：二次来电从 11 涨到 27', d2.includes('27'), d2.slice(0, 18));
  await page.goto(FILE + '#S-03');
  const s03init = await page.locator('#s03out').innerText();
  const on0 = await page.locator('#s03seg button').nth(0).getAttribute('class');
  ok('S-03 开局停在基线档（只圈小区）', (on0 || '').includes('on') && s03init.includes('车位缺口'), s03init.split('\n')[0]);
  ok('S-03 开局不提前给最高档结论', !s03init.includes('配建标准'), s03init.slice(0, 20));
  await page.locator('#s03seg button').nth(0).click();
  const t1 = await page.locator('#s03out').innerText();
  await page.locator('#s03seg button').nth(2).click();
  const t3 = await page.locator('#s03out').innerText();
  ok('S-03 切档换结论', t1 !== t3, t1.split('\n')[0] + ' | ' + t3.split('\n')[0]);
  ok('S-03 每档带一段解释（≥40 字）', t1.length > 60 && t3.length > 60, t1.length + '/' + t3.length);
  await page.goto(FILE + '#S-05');
  const n1 = await page.locator('#s05num').innerText();
  await page.locator('#s05seg button').nth(1).click();
  const n2 = await page.locator('#s05num').innerText();
  ok('S-05 切跑道数字变（48 → 62）', n1.includes('48') && n2.includes('62'), n1 + ' → ' + n2);
  await page.goto(FILE + '#S-06');
  await page.locator('#s06cut button[data-t="info"]').click();
  ok('S-06 剪信息流：三个月后才发现', (await page.locator('#s06res').innerText()).includes('三个月后'));
  await page.locator('#s06cut button[data-t="phys"]').click();
  ok('S-06 剪物理流：当天发现', (await page.locator('#s06res').innerText()).includes('当天'));

  /* ---------------- 窄屏 ---------------- */
  sec('窄屏 496');
  await page.setViewportSize({ width: 496, height: 760 });
  await page.goto(FILE + '#');
  ok('窄屏单列', (await page.locator('.acard').first().boundingBox()).width > 400);
  ok('窄屏隐藏右栏', !(await page.locator('.zD').isVisible()));
  ok('主按钮 ≥ 44', (await page.locator('.btn.p').first().boundingBox()).height >= 44);
  await page.goto(FILE + '#S-01/q1');
  const ow = (await page.locator('.opt').first().boundingBox()).height;
  ok('选项高度 ≥ 48（触控）', ow >= 48, ow);
  ok('无横向滚动', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

  /* ---------------- B 组：结构与数据 ---------------- */
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  console.log('== 结构');
  const meta = await page.evaluate(() => ATOMS.map(a => ({
    id: a.id, n: a.items.length,
    main: a.items.filter(i => i.kind === 'main').length,
    swap: a.items.filter(i => i.kind === 'swap').length,
    build: a.items.filter(i => i.type === 'build').length,
    noWhy: a.items.filter(i => i.type === 'single' && !Object.keys(i.why || {}).length).length,
    swapIds: a.items.filter(i => i.kind === 'main').map(i => i.swapId || '-')
  })));
  ok('6 个 atom', meta.length === 6);
  for (const m of meta) {
    ok(m.id + ' 8 题（6 主 + 2 备）', m.n === 8 && m.main === 6 && m.swap === 2, JSON.stringify(m));
    ok(m.id + ' 选择题错因齐全', m.noWhy === 0, m.noWhy);
    ok(m.id + ' 换问法映射正确（只 L1/L2 有）', m.swapIds[0]==='-' && m.swapIds[1].length>4 && m.swapIds[2].length>4 && m.swapIds.slice(3).every(x=>x==='-'), m.swapIds.join(','));
  }
  ok('结构化共 12 道', meta.reduce((s, m) => s + m.build, 0) === 12, meta.map(m => m.build).join('/'));

  console.log('\n== 48 题逐题渲染');
  const bad = await page.evaluate(() => {
    const out = [];
    ATOMS.forEach(a => {
      openAtom(a.id); startQ();
      for (let i = 0; i < 6; i++) {
        V.i = i; renderQ();
        const it = currentItem();
        if (it.type === 'build') {
          const steps = document.querySelectorAll('.step').length;
          if (steps !== 3) out.push(it.id + ':steps=' + steps);
          it.steps.forEach((s, j) => {
            if (!document.querySelector('.bopt[data-s="' + j + '"][data-k="' + s.ans + '"]')) out.push(it.id + ':ans-missing-s' + j);
            if (s.opts.length < 3) out.push(it.id + ':opts<3');
          });
        } else {
          const n = document.querySelectorAll('.opt').length;
          if (n !== 4) out.push(it.id + ':opts=' + n);
          if (!document.querySelector('.opt[data-k="' + it.ans + '"]')) out.push(it.id + ':ans-missing');
        }
        if (!document.querySelector('.stem').innerText.trim()) out.push(it.id + ':empty-stem');
      }
    });
    return out;
  });
  ok('48 题全部可渲染、答案都在', bad.length === 0, bad.join(' | '));

  console.log('\n== 六个考点全通关');
  for (const id of ['S-01', 'S-02', 'S-03', 'S-04', 'S-05', 'S-06']) {
    const r = await page.evaluate((aid) => {
      openAtom(aid); startQ();
      for (let i = 0; i < 6; i++) {
        V.i = i; renderQ();
        const it = currentItem();
        if (it.type === 'build') {
          it.steps.forEach((s, j) => { V.bpicks[j] = s.ans; });
          updateSubmit();
        } else { V.sel = it.ans; }
        submit();
        if (V.phase !== 'fb') return 'stuck@' + it.id;
        if (!document.querySelector('#fb .fb.ok')) return 'not-ok@' + it.id;
        V.log[i] = it.kind === 'swap' ? 'swap' : 'ok';
        commit();
      }
      renderAtomSum();
      return document.querySelector('.sumwrap h1').textContent;
    }, id);
    ok(id + ' 六题走通', r === '这个考点过了', r);
  }
  const all = await page.evaluate(() => { renderHome(); return passedCount(); });
  ok('六个全过后掌握度 6 / 6', all === 6, all);

  console.log('\n== 全部演示');
  const demos = await page.evaluate(() => {
    const out = [];
    ATOMS.forEach(a => {
      openAtom(a.id);
      const svg = document.querySelectorAll('.demo svg').length + document.querySelectorAll('.demo .cut').length + document.querySelectorAll('.demo .pick').length;
      if (!svg) out.push(a.id + ':no-demo');
    });
    return out;
  });
  ok('六个考点都有演示图', demos.length === 0, demos.join(','));
  const dm = await page.evaluate(() => ATOMS.map(a => a.demoType));
  ok('demoType 全部有值（T1/T2/T3）', dm.every(x => /^T[123]$/.test(x)), dm.join(','));
  ok('相邻 atom 不同演示模板', dm.every((x, i) => i === 0 || x !== dm[i - 1]), dm.join(','));
  const ev = await page.evaluate(() => ATOMS.map(a => a.evidence));
  ok('每考点有「做 X → 素养 → 证据」三段句', ev.every(x => x && x.split('→').length === 3), (ev[0] || '').slice(0, 20));

  ok('B 组流程无 JS 报错', errs.length === 0, errs.join(' | '));

  sec('控制台');
  ok('A + B 两轮全程无 JS 报错', errs.length === 0, errs.join(' | '));

  console.log('\n===== ' + pass + ' PASS / ' + fail + ' FAIL =====');
  await browser.close();
  process.exit(fail ? 1 : 0);
})();

async function correctKey(page) {
  return await page.evaluate(() => {
    const it = currentItem();
    return it.type === 'build' ? String(it.steps[0].ans) : it.ans;
  });
}
async function wrongKey(page) {
  return await page.evaluate(() => {
    const it = currentItem();
    const all = it.opts.map(o => o.k);
    return all.filter(k => k !== it.ans)[0];
  });
}
async function buildAnswers(page) {
  return await page.evaluate(() => {
    const it = currentItem();
    return it.steps.map(s => ({
      right: s.ans,
      wrong: s.opts.map(o => o.k).filter(k => k !== s.ans)[0]
    }));
  });
}
