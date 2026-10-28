# LEARNINGS · 系统思维学习工作台

> 索引文件。条目按「先现象 → 再根因 → 最后一条可执行的规矩」写。
> 已 promote 到 `MEMORY.md` 或已落成机检的，标 `Status: promoted` / `resolved`。

---

## [LRN-20261028-001] best_practice · 读数不许手写，计数同样不许凭记忆

**Logged**: 2026-10-28T09:45+08:00
**Priority**: critical
**Status**: promoted
**Area**: docs

### Summary
凡页面上出现的数字，都要由生成数据的同一个函数算出来再拼进文案；连「有几个演示是拖动杆」这种计数也必须现查。

### Details
`#caveat` 页初稿写「24 个演示里 11 个是拖动杆」。11 是 `demoType=T1` 的数目，但 T1 的视图有三种（`slider` 6 / `ring` 1 / `track` 1），真正能拖的只有 8 个。文案把「模板编号」当成了「交互形态」，看起来只是差 3，实际是把两套分类混成一个数。
同类问题还有两处：`README` 写「《系统之美》前十章」（原书七章加附录）、写「四份文件 md5 一致」但下面列了五项。

### Suggested Action
- 演示里的读数（「时长 9.7 分」「水位 160」）：由画曲线的函数返回后拼接，不写常量。
- 文档里的统计数：先用脚本从 `_data_all.js` / 产物里 grep 出来，再落笔。
- 写完**抽全部数字复查一遍**（正则扫 `\d{2,}` 逐个人工确认），这一步抓出过上述三处。

### Metadata
- Source: error
- Related Files: `_tpl.html`, `README.md`, `投稿文案.md`
- Tags: 数字, 文案, 自检
- Pattern-Key: harden.derive-numbers-from-source

---

## [LRN-20261028-002] best_practice · 先验「页面能不能加载」，再验「加载之后的降级」

**Logged**: 2026-10-28T09:45+08:00
**Priority**: critical
**Status**: promoted
**Area**: infra

### Summary
在本地 `file://` 里验证通过的「微信内降级」，放到线上一个字都跑不到——因为门票不在页面手里。

### Details
微信内置浏览器不支持 `<a download>`，于是做了「只读文本框 ＋ 全选并复制」的降级，并在本地用微信 UA 打开 `file://` 验过，一切正常，就写进了文档。
发布后按五种 UA 实测：UA 含 `MicroMessenger` 一律 **403**，返回的是托管平台自己的引导页「当前应用不支持在微信内打开」，**服务器返回 HTML 之前就拦了**，页面代码一行没执行。
结论：本地验的是「页面在微信 UA 下的行为」，线上缺的是「能不能进得来」——这是两件事，前者的通过不蕴含后者的通过。

### Suggested Action
任何「某环境下才走的路径」，验证顺序固定为：
1. 该环境下**能否拿到 200 与正确 HTML**（curl / fetch，看状态码与首字节）；
2. 拿到之后**才**验分支逻辑。
并且文档里要写清降级是「页面内保底」，还是「平台已放行」——两层不能混为一谈。

### Metadata
- Source: error
- Related Files: `_tpl.html`（`isWx()`）、`README.md`、`投稿文案.md`
- Tags: 部署, 微信, 验证顺序
- Pattern-Key: harden.verify-before-assume-environment
- See Also: ERR-20261028-002

---

## [LRN-20261028-003] best_practice · 值跟库长大就改数字，跟 bug 长出来就改行为

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: promoted
**Area**: tests

### Summary
断言变红时先问一句：是「被断言的东西变多了」还是「功能真坏了」？答案决定改数字还是改代码。

### Details
母本 `bstep` 表格数从 69 变成 70，是因为 7.18 节多了一张普通对照表（不是三步壳题表）。这里的正确动作是**收窄扫描口径**（只数 `caption` 含「结构化三步」的表），不是把 69 改成 70——改了数字，下次再加一张普通表又会红，而「三步壳题有几道」这条真正要守的性质，反倒没人守了。
反向的例子：`pair` 只传 `ltick` 时整段刻度不出，这是功能坏了，必须改代码，不能把断言放宽。

### Suggested Action
- 断言的期望值只跟「被守的性质」挂钩，不跟「当前实现的规模」挂钩。
- 规模变了 → 收窄口径或改成推导值；行为变了 → 改实现。
- 判据：**把断言放宽后，还能不能抓住你原本担心的事？** 抓不住就是放错了。

### Metadata
- Source: user_feedback
- Related Files: `_test_n1.js`, `_test_n2.js`, `_test_n3.js`, `_test_n5.js`
- Tags: 断言, 口径, 收窄
- Pattern-Key: harden.narrow-assertion-scope
- See Also: LRN-20261028-004

---

## [LRN-20261028-004] best_practice · 断言口径写错，比断言失败更难发现

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: resolved
**Area**: tests

### Summary
把扫描范围开到全站，禁用词会撞上完全无关的正常用词，测试绿或红都失去意义。

### Details
`#caveat` 页要求「不许出现正方／反方／谁对」（这页讲争议时不能用站队口吻）。第一版全站扫：`/反方/` 命中题干里的「往反方向调」，`谁对` 命中「这件事谁对谁错」的题目正文——和这页的写作要求毫无关系。改成只扫 `renderCaveat` 函数体，断言才真的在守那条规矩。
同类还有：取导出文本做断言用 `slice(0,24)`，而 `"kind":"sysWb-progress"` 恰好跨过第 24 个字符，断言时红时绿，看着像随机失败。N 必须比最长目标词长出一截（改 `slice(0,90)`）。

### Suggested Action
- 范围：断言尽量限定到「该管的那个函数 / 那段 HTML / 那个类」，不用全站扫。
- 截断：`slice(0,N)` 的 N 按最长目标词定，宁长勿短。
- 出现「时红时绿」，先怀疑断言自身不稳定，别急着改被测代码。

### Metadata
- Source: error
- Related Files: `_test_n5.js`, `_test_n0.js`
- Tags: 断言, 范围, flaky
- Pattern-Key: harden.scope-assertions
- See Also: LRN-20261028-003

---

## [LRN-20261028-005] best_practice · 给按钮补说明，等于替它做一次行为审计

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: promoted
**Area**: frontend

### Summary
要求写清「这个按钮清什么」时，被迫从头读一遍实现，读不通的地方就是 bug。

### Details
用户要求「重置本模块也做成带说明的」，于是要写「清掉本模块的答题进度和章末成绩」。写到「章末成绩」时，回去看 `reset()`，发现它只 `delete SAVE.mods[MOD]`，没清 `SAVE.quiz[MOD]`——重置后界面仍写「章末 已过」、下一模块的门还开着。
这不是先发现 bug 再补文案，是**文案逼出了 bug**：说不清楚，往往是因为做不完整。
另一个副产品：按钮改名「全选并复制」，说明段落还写「点『全部选中』」，界面上根本没有那个东西。

### Suggested Action
- 新增按钮先写一句说明（≤14 字，说清「动什么、不动什么」），写完再实现。
- 说明里的按钮名，测试要**先读按钮 `textContent` 再反查说明是否包含**，不硬编码名字——这样改名只能两处一起改。
- 「重置／清空／恢复」类必须连派生状态一起清：进度是源头，章末成绩、门禁依据、待重学标记都是它算出来的。

### Metadata
- Source: user_feedback
- Related Files: `_tpl.html`（`reset()`、`gateBar()`）、`_test_n4.js`
- Tags: 按钮说明, 行为审计, 派生状态
- Pattern-Key: harden.explain-then-audit
- See Also: LRN-20261028-006

---

## [LRN-20261028-006] best_practice · 别用 `title` 承载「这按钮干什么」

**Logged**: 2026-10-28T09:45+08:00
**Priority**: medium
**Status**: promoted
**Area**: frontend

### Summary
主场景是平板和手机，悬停不存在。要说明就常驻在按钮下方。

### Details
「总览／定起点」原本靠 `title` 提示，桌面悬停能看到，手指点下去什么也没有。改成按钮下方常驻一行 10.5px 小字（`.toolwrap` 结构：按钮 ＋ 下面一行说明），并把它提为通用写法，让「重置本模块」共用同一套，不另写类。
另外两句话要**等长对称**（各 7 字），否则会被连读成一句，读起来像半句话。

### Suggested Action
- 触屏优先：功能说明一律常驻可见，不依赖 hover / title。
- 同类按钮共用一套包装结构，窄屏只在 media query 里补 flex 与对齐。
- 并列的两句说明字数对齐。

### Metadata
- Source: user_feedback
- Related Files: `_tpl.html`（`.toolwrap`）、`_test_n4.js`
- Tags: 触屏, 说明, 组件复用
- Pattern-Key: harden.touch-first-affordance

---

## [LRN-20261028-007] best_practice · 「画得醒目」解决不了「不在视野里」

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: resolved
**Area**: frontend

### Summary
门禁提示条改了三轮配色仍然「用户注意不到」，真因是窄屏下它整块落在视口之外。

### Details
宽屏开发时提示条永远在首屏内，怎么看都醒目。真机 390／496 宽时模块条在页面下半部，点完模块按钮，提示条渲染在**视口下方**——用户看不到任何反应，只会以为没点上。
修法不是继续调配色，而是渲染后 `scrollIntoView({block:'nearest'})`，并给被点的那颗模块按钮挂 `.asking`（虚线变实线、底色同卡），让「我点的它」和卡连成一组。

### Suggested Action
「提示不醒目」先分两问：**它可见吗**（在不在视口内）→ **它够显眼吗**（配色／层级）。顺序反了会连改三轮无效。
凡动态插入的提示，插入后立刻 `scrollIntoView`。

### Metadata
- Source: user_feedback
- Related Files: `_tpl.html`（`gateBar()`）、`_test_n4.js`
- Tags: 窄屏, 可见性, 提示
- Pattern-Key: harden.visibility-before-styling
- See Also: LRN-20261028-006

---

## [LRN-20261028-008] best_practice · 数据字段缺失会静默降级，不会报错

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: resolved
**Area**: frontend

### Summary
两处「看起来像设计问题、其实是字段名不对」的 bug：`modByCode('m0')` 拿到空数组、`item.atom` 恒为 `undefined`。

### Details
1. `modByCode()` 内部只认 `'M0'`，传 `'m0'`（存档键是小写）时返回空数组，抽题静默得到 0 道，页面悄悄回首页——没有任何报错。
2. `proto_item()` 只按 atom 过滤，**不把 `atom` 带出来**。按考点轮转时 `seen[item.atom]` 全是 `undefined`，8 道题只覆盖 2 个考点，卷子看着正常、统计全错。

### Suggested Action
- 入参大小写在边界处统一（入口 `.toUpperCase()`），不在内部各处判断。
- 凡「按某个字段分组／去重」，先 `console.log` 一条样本确认该字段真存在；缺字段时断言要能抓到（`Object.keys` 检查）。
- 静默降级比抛错危险：能给出空结果的函数，调用方要判空并断言非空。

### Metadata
- Source: error
- Related Files: `_tpl.html`（`modByCode`、`itemsIn`）、`_test_n4.js`
- Tags: 字段, 静默失败, 大小写
- Pattern-Key: harden.assert-shape-not-just-behavior

---

## [LRN-20261028-009] best_practice · 抽题排序决定整卷难度分布，别用单一维度

**Logged**: 2026-10-28T09:45+08:00
**Priority**: medium
**Status**: resolved
**Area**: tests

### Summary
只按「最久没出现 → id」排序，整卷全落 L2；改成按级别**降序**，整卷全变 L4，通关率接近 0。

### Details
章末卷要求「1 道 L5 ＋ 6 道里对 5 道」。第一版排序让所有 L2 排前面，卷子变成送分卷；第二版把级别降序，L4 诊断题占满，几乎不可能过。
可行解是**偏好而非排序键**：7 天未出现 → `seenAt` 升序 → **级别偏好 L3 > L4 > L2** → id。让中间档占主体，难题当点缀。

### Suggested Action
涉及「随机抽题 + 难度配比」时，先把排序键写下来，再模拟 20 次看级别分布，别等真考才发现。

### Metadata
- Source: error
- Related Files: `_tpl.html`（章末组卷）、`_test_n4.js`
- Tags: 抽题, 难度分布, 排序
- Pattern-Key: design.paper-composition

---

## [LRN-20261028-010] best_practice · 机检能抓的，就不要写成承诺

**Logged**: 2026-10-28T09:45+08:00
**Priority**: medium
**Status**: promoted
**Area**: tests

### Summary
「单文件零外链」写了很久都是人工保证，直到把它变成两条断言。

### Details
模板 head 没有 `rel="icon"`，静态托管会去要 `/favicon.ico`，控制台一条 404。`file://` 下不出现，线上才暴露。
修法是内联一个 data URI 的 SVG 图标，同时加两条断言：**产物必须有内联 icon** ＋ **任何 `src`/`href` 不许是 `http(s):`**。从此零外链是机检，不是自觉。
唯一例外 `http://www.w3.org/2000/svg` 是 SVG 命名空间字符串，不是请求，断言要把它排除在外（按属性扫，不按全文字符串扫）。

### Suggested Action
- 凡是「口号式承诺」（零外链、无追踪、纯离线），找一条能在产物上跑的断言替代它。
- 断言按**属性**扫（`src=` / `href=`），不要全文扫 URL 子串。

### Metadata
- Source: error
- Related Files: `_tpl.html`（head）、`_test_n0.js`
- Tags: 零外链, favicon, 机检
- Pattern-Key: harden.promise-to-assertion

---

## [LRN-20261028-011] best_practice · 发布目录单独建，只放成品

**Logged**: 2026-10-28T09:45+08:00
**Priority**: medium
**Status**: promoted
**Area**: infra

### Summary
把项目根目录直接交出去，等于把母本、题库、脚本、测试一起公开，入口还会说不清。

### Details
根目录里有 831 KB 的母本、题库 JSON、四个构建脚本、八套测试、几个原型页。静态托管默认找 `index.html`，目录里没有——入口有歧义；内容也会被一并公开。
新建 `_publish/`，只放 `index.html` 与 `sys-think.html`，两份都由 `_gen.py` 从产物 `copyfile` 出来，逐字节相同，并加断言「发布目录里没有源文件」。
另：`DEPLOY_OLD` 列表自动删旧名副本——旧副本留着，总有人打开那一份然后说线上没更新。
**两份必须逐字节相同**，否则「本地验过的」与「线上跑的」是两个东西。

### Suggested Action
- 发布目录独立，构建产物与源码物理分开。
- 部署用文件名纯 ASCII（中文名在分享/扫码/CDN 里会被编码成百分号串）。
- 文件名由构建脚本里的常量决定，测试从该常量读，不硬编码。

### Metadata
- Source: user_feedback
- Related Files: `_gen.py`, `_publish/`, `_test_n0.js`
- Tags: 部署, 目录, 命名
- Pattern-Key: infra.separate-publish-dir

---

## [LRN-20261028-012] best_practice · 构建链幂等要四份一起验

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: promoted
**Area**: config

### Summary
「跑两遍结果一样」不能只看产物，母本也要一起验——母本被追加过 8 份同样的 CSS。

### Details
`apply_html()` 往母本插 `table.bstep` 样式时没有幂等判断，每跑一次就多插一份，母本里叠了 8 份一模一样的样式而没人发现（页面看不出来，重复样式无害）。
现在固定做法：跑一遍全链 → 记四份 md5（`_data_all.js` / 产物 / 题库 JSON / 母本）→ 再跑一遍 → `md5sum -c`。加发布目录就变六份。

### Suggested Action
- 任何「写入母本 / 写回 JSON」的脚本，插之前先查标记是否存在。
- 幂等验收覆盖**所有会被写的文件**，不只最终产物。
- 改完母本再跑一次 `_build.py`，确认产物 hash 未变——这能证明手写的新章节没有泄漏进解析器。

### Metadata
- Source: error
- Related Files: `_m0_build.py`, `_build.py`, `_gen.py`
- Tags: 幂等, 构建链, 母本
- Pattern-Key: build.idempotent-writes

---

## [LRN-20261028-013] best_practice · 图上的方向词与曲线必须机械可验

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: resolved
**Area**: frontend

### Summary
讲解通篇在讲「降」，曲线却在上升——肉眼走查 24 张图漏掉的那张，脚本一眼抓出来。

### Details
纵轴数值大在上、小在下，所以「下降」＝相邻点 y 递增。S-01/Q4 把「持续下降」画成 74→40 一路上抬（数值确实变小，但 y 一直减小＝画面上在升）。
现在 `_test_fig.js` 扫产物与母本所有题图：取「短方向词（≤8 字且不含先/后/回）」→ 找该 x 处最近的折线 → 比走向。贝塞尔曲线、带箭头的因果图边、复合词跳过（留人工）。

### Suggested Action
- 写方向词时同步确认画布语义（y 轴向下为正）。
- 「先降后回」的「回」要回到起点附近（±8px），不是冲到起点之上。
- 曲线端点旁不标数值（起点标签向右延伸必压线），读数交给图下那行文字。

### Metadata
- Source: error
- Related Files: `_m0_figfix2.py`, `_test_fig.js`
- Tags: 图表, 方向, 机检
- Pattern-Key: harden.figure-direction

---

## [LRN-20261028-014] best_practice · 图注一旦写具体，图文不一致就藏不住

**Logged**: 2026-10-28T09:45+08:00
**Priority**: medium
**Status**: resolved
**Area**: docs

### Summary
同一个考点，演示图写「车位」、母本写「骑手」，两处都自洽，放在一起就打架。

### Details
M0 走查查出 4 处场景错位：S-02 曲线方向与文案相反、S-03 车位 vs 骑手、S-04 药店 vs 报修、S-05 4 人接力 vs 40 人终点区。
根因是演示图与母本 `teach.demo` 分头写，名词各写各的。反过来利用这件事：**要求两边写同一批名词**，不一致就必然暴露。

### Suggested Action
- 演示图与 `teach.demo` 共用同一批名词与数字，先定名词再写两边。
- 图表配图遵循「题干只给现状，答对才给对比图」；揭示图不许挂进 `fix`（答错分支会渲染出答案）。
- 颜色只区分对象，不标记对错：四个选项同处一图时先纯色画完，确认看不出哪条是答案，再谈标注。

### Metadata
- Source: error
- Related Files: `_m0_fix.py`、各 `_mN_fix.py`、母本
- Tags: 图文一致, 场景, 配色
- Pattern-Key: harden.text-figure-consistency

---

## [LRN-20261028-015] best_practice · 门宣告之前先看有没有门

**Logged**: 2026-10-28T09:45+08:00
**Priority**: high
**Status**: resolved
**Area**: docs

### Summary
文案写「系统不会让你进下一模块」，实际点一下就能进——凡宣告约束，先确认约束存在。

### Details
小结页曾写着「系统不会让你进下一个模块」，而那时门禁根本不存在。同类的还有「重置会清空本章成绩」（重置其实没清，见 LRN-20261028-005）。
这类文案的杀伤力不在措辞，在于它会让人对整套系统失去信任：一次承诺不兑现，后面说的真话也不被信了。

### Suggested Action
写任何「系统会／不会……」的句子，回到代码确认一遍。做不到就改成真话，或者先把功能做出来。
软门禁的正确形态是「提示 ＋ 两个出口」，不是禁用；硬门（章末测验）单独做。

### Metadata
- Source: user_feedback
- Related Files: `_tpl.html`（`isGated`、`gateBar`）、`_test_n4.js`
- Tags: 文案诚实, 门禁
- Pattern-Key: harden.no-false-affordance

---

## [LRN-20261028-016] best_practice · 考试模式要从渲染层分叉，不要靠样式藏

**Logged**: 2026-10-28T09:45+08:00
**Priority**: medium
**Status**: promoted
**Area**: frontend

### Summary
章末与定起点复用答题组件，靠一个 `V.exam` 分支决定「说什么、不说什么」。

### Details
考试态必须：A 栏不标考点、不显示级别（必对题全 L3+，标了等于泄题）、不走换问法／回看演示、只标对错与 E 标签、**不给正确思路**（给了这题就白考）。
用 `visibility:hidden` 或 CSS 藏起来是不行的——DOM 里还在，截图、复制、搜素都能拿到。

### Suggested Action
同一个组件两种用途时，分叉点放在**数据/渲染层**，一次性决定这一屏输出什么，别靠样式层叠遮挡。

### Metadata
- Source: best_practice
- Related Files: `_tpl.html`（`renderQ` / `submit`）
- Tags: 考试模式, 复用, 信息泄露
- Pattern-Key: design.exam-mode-branch
