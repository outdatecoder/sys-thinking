# -*- coding: utf-8 -*-
"""
全量导出：母本 → SYS 结构（四模块合包）
- 数据来源：系统思维题库数据.json（由 _m0_build.py 写回）
- 题目改造正文与演示归属复用 _m0_build.py 里的 FIX / DEMO_META / proto_item
- 演示的标题、图注、数据表全部收在这里；模板里不再写死任何 S 段的文案

用法：python _build.py            # 导出四模块（M0—M3 全部接题，24 考点 / 192 题）
"""
import sys, os, io, json

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE)
import _m0_build as C
import _m1_fix as M1
import _m2_fix as M2
import _m3_fix as M3

# ======================================================================
# 四个模块的元信息
# ======================================================================
MODULES = [
    dict(id='m0', code='M0', name='系统眼',
         tagline='先学会看：要素、连接、目标',
         sub='六个考点，每个六道题，从识别一路到设计。答错不跳题：能换问法的换一种问法，不能换的就回看演示再重做。两次不过，这个考点标成待重学。',
         whyName='同一件事，别人看到的是「今天又缺货了」，你看到的是「谁在补、按什么规则补」。这只眼不长在脸上，长在「先看结构、再动手」的习惯上。M0 只练看，不要求你改。',
         prereq=''),
    dict(id='m1', code='M1', name='浴缸',
         tagline='看见存量与流量：为什么水总是慢半拍',
         sub='把一件事拆成一个池子和两条管子。这一层练的是：说得出池子里有多少、进得比出得快多少、延迟落在哪一段。',
         whyName='水一边进、一边出，池子里的水位总是慢半拍。晚到的那一个数，才是真正要盯的数。这一层练的是把一句话拆成「一个池子、两条管子」，并且说得出延迟落在哪一段。',
         prereq='M0'),
    dict(id='m2', code='M2', name='回路',
         tagline='找到转圈的那条线，判断它会把系统带到哪',
         sub='增强回路让它越转越快，调节回路把它拉回来。这一层练的是：绕一圈能不能回到起点，回到起点是加强还是抵消。',
         whyName='A 变多，让 B 也变多；B 变多，又让 A 变多。绕一圈回到起点，这就是回路。回到起点还在加速，是增强回路；回到起点被拉回来，是调节回路。名字先记住，认得出绕得回来才算数。',
         prereq='M1'),
    dict(id='m3', code='M3', name='冰山',
         tagline='从事件抬到模式，再抬到结构',
         sub='同一个结构会长出各种事件。这一层练的是：把一串事件读成一条曲线，再把这条曲线读成一个结构。',
         whyName='浮在水面上的是一次事件，水线下是反复出现的模式，再往下是长出这个模式的结构。冰山的意思是：盯事件永远救不完火，得往下潜。这一层练的就是往下潜的那三层。',
         prereq='M2'),
]

# ======================================================================
# M0 六个演示的正文：标题 / 操作说明 / 图形数据
# 视图只有五种：pair 双栏曲线 · revealList 点选展开 · ring 圈半径
#               track 跑道切换 · cutList 剪切对照
# 新增演示优先复用这五种；确实放不下的才加视图，不复制整段 SVG 代码。
# ======================================================================
DEMO_BODY = {
    'S-01': dict(
        view='pair',
        title='换掉 3 个店员，看曲线动不动',
        note='左右两栏是同一家店、同一批数据、同一条时间轴，只差一处：左边一次性换掉 3 名店员，右边人一个没换、只改了一条流转规则。看左边曲线有没有因为换人改形状，再看右边改了什么。两栏纵轴是同一个量，可以直接比高低。',
        data=dict(
            ltitle='换掉 3 个店员', rtitle='只改一条连接',
            left=[[11.8, 11.6, 11.9, 11.5, 11.7, 11.4, 11.6, 11.3]],
            right=[[11.8, 11.5, 7.2, 5.6, 5.4, 5.2, 5.1, 5.0]],
            lo=0, hi=14, h=92, xlab='周',
            lfoot='缺货率 11.8% → 11.3%', rfoot='缺货率 11.8% → 5.0%',
            axis='', xtick=list(range(1, 9)),
        )),
    'S-02': dict(
        view='revealList',
        title='点开三行说法，看哪条线在动',
        note='三行都是这个客服团队自己的说法，谁也没撒谎。一次点一行：看它那条线六个月里有没有动、停在哪儿。三行点完再回答一个问题——它到底在守哪一个。',
        data=dict(rows=[
            dict(k='say', name='墙上写的目标', sub='满意度 ≥ 4.5 分',
                 data=[4.6, 4.6, 4.6, 4.6, 4.6, 4.6], lo=4.4, hi=4.8,
                 tail='六个月一直在 4.6 分',
                 why='偏了没人来问，低了也没人加班。像一张贴上去的纸：风一吹还在那儿，但没人照着它做事。'),
            dict(k='grab', name='每月抓的指标', sub='平均通话时长',
                 data=[3.1, 3.0, 2.9, 2.8, 2.8, 2.8], lo=2.72, hi=3.15,
                 tail='压到 2.8 分钟就停住',
                 why='谁超了有人来问，还为此改过话术模板。这条线后面有人在使劲——有人一直在守的数，才是真目标。'),
            dict(k='real', name='客户的实际反应', sub='二次来电率',
                 data=[11, 13, 18, 22, 25, 27], lo=8, hi=30,
                 tail='从 11% 一路涨到 27%',
                 why='没人看、没人报、也不进任何一张考核表。可它是唯一还在说"问题没解决"的线——因为它不在任何人的视线里。'),
        ])),
    'S-03': dict(
        view='ring',
        title='拖圈的大小，看原因落在谁身上',
        note='现在圈的是小区，最常见的划法。往上再点两档，同一批数字不变，只有圈在长大——看原因从哪一层搬到哪一层，搬完你会认出来：边界不是世界本来就有的缝。',
        data=dict(tiers=[
            dict(r=38, name='只圈小区（50 米）', inside='小区车位 120 个、住户 260 户',
                 where='车位缺口 40 个', act='把绿化带改成车位',
                 why='圈里只有车位和住户，能数的就这两个数：120 个位、260 户，缺口 40 个。这个圈里唯一能动手的东西就是车位，所以对策只能是铲绿化带——答案被圈的大小锁死了，不是你想窄了。'),
            dict(r=90, name='圈到 300 米', inside='再加隔壁写字楼：夜间空位 200 个',
                 where='时段错配，不是车位不够', act='晚上错时租写字楼车位',
                 why='把写字楼圈进来，多出一个事实：夜里空着 200 个位。原因当场从"车位少"变成"时段错"，对策一分钱没花。数字一个没改，改的只是圈到哪儿为止。'),
            dict(r=0, name='圈到片区规划', inside='配建标准 0.6 车位／户',
                 where='配建标准本身定低了', act='推动改配建标准',
                 why='再往上圈一层，看见 0.6 车位／户这条标准——它定的时候这小区还没盖。到这一层，"谁做得不对"这个问题失效了：没有哪个人做错，是当年那把尺子短了。'),
        ])),
    'S-04': dict(
        view='pair',
        title='换 3 任店长，再给单子加两列',
        note='左边把下单人依次换成 A、B 和公认最优秀的 C，右边一个人没换、只在下单表上加了促销和天气两列。左图三条线几乎叠成一条，右图分开往下走。两边只差一处：动的是人，还是人手里那张单。',
        data=dict(
            ltitle='换掉店长（三次）', rtitle='同一个人，给下单表加两列',
            left=[[4.0, 4.2, 4.4, 4.2, 4.3, 4.2],
                  [4.1, 4.3, 4.2, 4.4, 4.2, 4.1],
                  [4.2, 4.0, 4.3, 4.2, 4.1, 4.2]],
            right=[[4.2, 4.2, 4.2, 3.4, 2.6, 2.1, 1.9]],
            lo=1.4, hi=4.8, h=86, xlab='', vline=True,
            lcap='三任店长，三条线', rcap='加「促销」「天气」两列',
            lfoot='缺货率一直没动', rfoot='缺货率 11.2% → 5.1%',
            capY=146, footY=162,
        )),
    'S-05': dict(
        view='track',
        title='同样 4 个人，换成接力看多几趟',
        note='先看 A：4 个人各自跑，一圈 5 分 00 秒，跑完在起点等下一趟。再切 B：还是这 4 个人、还是 5 分 00 秒，只是把棒交出去。人数、单圈、跑道都没变，那个数却变了——多出来的部分不在任何人身上。',
        data=dict(
            order=['A', 'B'],
            labels=dict(A='跑道 A：各自跑', B='跑道 B：接力'),
            ab=dict(
                A=dict(n=48, note='4 个人单圈都是 5 分 00 秒。跑完一圈，各自在起点等下一趟。'),
                B=dict(n=62, note='还是那 4 个人、还是 5 分 00 秒。交接区把等人的时间接走了。'),
            ),
            unit='趟／小时',
        )),
    'S-06': dict(
        view='cutList',
        title='剪断一条链，看多久之后才知道',
        note='两刀剪在同一条链上，剪完都是货送不到。可第一刀下去系统当场就叫，第二刀下去没人喊——车照跑、货照送、报表照填。比的是系统隔多久才知道自己出了事，不是损失大小。',
        data=dict(
            order=['none', 'phys', 'info'],
            buttons=[dict(t='none', label='都不剪', sub='照常营业'),
                     dict(t='phys', label='剪断物理流', sub='配送停了'),
                     dict(t='info', label='剪断信息流', sub='门店照卖，只是不报库存')],
            fields=[('a', '多久发现'), ('b', '谁先发现'), ('c', '后果')],
            cuts=dict(
                none=dict(a='一切正常', b='—', c='库存周转 4.2 次／月，报表对得上'),
                phys=dict(a='当天下午', b='门店店长', c='货架空，立刻缺货，所有人都知道'),
                info=dict(a='三个月后', b='总部财务对账', c='库存积压 2.3 倍，没有一个人上报'),
            ),
        )),
}


# M1 的六个演示正文（N1 接入）：F-01／F-06 点选、F-03／F-05 双栏、F-02／F-04 滑块
DEMO_BODY.update(M1.M1_DEMO_BODY)


# M2 的六个演示正文（N2 接入）：L-04／L-06 点选、L-01／L-03 双栏、L-02／L-05 滑块
DEMO_BODY.update(M2.M2_DEMO_BODY)


# M3 的六个演示正文（N3 接入）：I-03／I-05 点选、I-02／I-06 对照、I-01／I-04 滑块
DEMO_BODY.update(M3.M3_DEMO_BODY)


def atom_out(a, items):
    """一个考点导成前端结构。模块整体没接题时 items 为空，ready=false。"""
    meta = C.DEMO_META.get(a['id'], {})
    body = DEMO_BODY.get(a['id'])
    o = dict(
        id=a['id'], code=a.get('code', ''), name=a['name'], claim=a.get('claim', ''),
        teach=a.get('teach', {}),
        demoType=meta.get('demoType', ''),
        evidence=meta.get('evidence', ''),
        demoTitle=(body or {}).get('title', ''),
        demo=body or None,
        items=items,
        ready=bool(items),
    )
    return o


def build(mod='all'):
    d = C.load()
    out_mods = []
    for m in MODULES:
        atoms = []
        for a in d['atoms']:
            if a['module'] != m['code']:
                continue
            # 题目接入按模块整体放开：一个模块要么 48 题齐，要么先不接
            items = []
            if items_on(m['code']):
                items = [C.proto_item(i) for i in d['items'] if i['atom'] == a['id']]
            atoms.append(atom_out(a, items))
        out_mods.append(dict(m, atoms=atoms))

    SYS = dict(
        meta=dict(version='2026-10-23-n3', built=d['meta'].get('version', ''),
                  modules=len(out_mods),
                  atoms=sum(len(x['atoms']) for x in out_mods),
                  items=sum(len(a['items']) for x in out_mods for a in x['atoms'])),
        modules=out_mods,
    )
    js = 'var SYS = ' + json.dumps(SYS, ensure_ascii=False, indent=1) + ';\n'
    p = os.path.join(BASE, '_data_all.js')
    with io.open(p, 'w', encoding='utf-8') as f:
        f.write(js)
    print('data:', SYS['meta']['atoms'], 'atom /', SYS['meta']['items'], 'item', os.path.getsize(p), 'bytes')
    for m in out_mods:
        ready = [a for a in m['atoms'] if a['ready']]
        print('  %s %-4s %d atom / %d 题 / %d 演示' % (
            m['code'], m['name'], len(m['atoms']), sum(len(a['items']) for a in m['atoms']),
            sum(1 for a in m['atoms'] if a['demo'])))
    return SYS


def items_on(code):
    """哪些模块的题目已经接进外壳。M0—M3 全接（N3 之后四个模块都满）。"""
    return code in ('M0', 'M1', 'M2', 'M3')


if __name__ == '__main__':
    build()
