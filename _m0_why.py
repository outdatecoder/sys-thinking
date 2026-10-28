# -*- coding: utf-8 -*-
"""M0 讲解页加厚：给每个考点补一段「原理详解」（2-3 行），
同步写进 题库 JSON（teach.why）与母本（<p class="axwhy">），并重建 _m0_data.js。"""
import io, os, re, json

BASE = os.path.dirname(os.path.abspath(__file__))
J = os.path.join(BASE, '系统思维题库数据.json')
H = os.path.join(BASE, '系统思维P0知识点与样题.html')

# ---- 原理详解：每条 100—120 字，讲「为什么这么说 / 怎么判 / 反直觉在哪」 ----
WHY = {
 'S-01': '三样里，要素看得见、换得动，所以最容易被当成抓手；连接和目标看不见，却决定行为。判据很朴素：把零件全换掉，行为是否照旧——照旧，说明你看到的不是人，是连接。反过来，只改一条连接、一个人不换，行为若变了，就是最硬的证据。',
 'S-02': '问一个系统要什么，得到的是它希望自己是什么；看它长期稳在哪个数、偏离时谁出手把它拉回来，才看得出它真正在守什么。判据只有一条：哪条线一到某个位置就停住、并且有人为它加班，那条线背后就是真目标。墙上写的那些，偏离了没人动，就只是愿望。',
 'S-03': '边界不是世界本来就有的缝，是提问题的人按目的画的圈。圈的大小跟着问题走：问这单为什么超时，圈到骑手和路口就够；问事故率为什么降不下来，就得圈进派单算法和考核。判断圈得对不对只看一条——圈里能不能找到可以动手改的东西。圈里全是"这人不行"，就是圈划小了。',
 'S-04': '同一个人换到别的结构里，行为跟着结构变；不同的人放进同一个结构，行为几乎一模一样。这条之所以难信，是因为换人当场见效、看得见动作，而结构的影响要几周才显形。验证的办法是个思想实验：把公认最优秀的人放进原结构，看他能撑多久才走回老路。',
 'S-05': '判据很硬：能不能用逐人数据加出来。加得出来的——总工时、总销量——是加总；加不出来的——拥堵、抢跑、口碑崩——才是涌现。所以涌现预测不了，只能把结构搭起来跑一遍看。演示里 40 个人的成绩单完全一样，换成同一条跑道，还是多出一个数，多的那个数就是涌现。',
 'S-06': '物理流断了看得见，所以当场有人喊；信息流断了每一环都还在正常干活，没人觉得有事。两者的差别不在损失大小，在系统多久之后才知道出了事。判断一条连接是不是关键，问一句：把它掐掉，谁在什么时候会发现？答不出"谁"和"什么时候"，这条连接就只是画上去的线。',
}

# ---- 图注：每条 2-3 行，只讲怎么操作、看什么，不给结论 ----
DNOTE = {
 'S-01': '左右两栏是同一家店、同一批数据、同一条时间轴，只差一处：左边一次性换掉 3 名店员，右边人一个没换、只改了一条流转规则。先看左边曲线有没有因为换了人而改形状，再看右边改了什么。两栏纵轴是同一个量，可以直接比高低。',
 'S-02': '两条线画在同一段时间上，但量的不是一回事，别比高低，只看各自的走势。左边每到月底就往上抬一点，刚够线就停；右边一直贴着地面走。两条线各自稳稳停在某个位置——停在哪儿，比说出口的那个词更能说明它在守什么。',
 'S-03': '拖档位，圈会胀会缩，圈里的东西跟着变，但问题一个字没改。看的是同一句话怎么答：原因落在谁身上——是人、是时段，还是定规则的那一层。圈划到哪一层，答案就只能出现在哪一层；所以圈太小的时候，不是没看到原因，是看到的原因永远在人身上。',
 'S-04': '左边把下单人依次换成 A、B 和公认最优秀的 C，右边一个人没换、只在那张下单表上加了促销和天气两列。左图三条线几乎叠成一条，右图分开往下走。两边的差别只有一处：动的到底是人，还是人手里那张单。',
 'S-05': '先看 A：40 个人各跑各的，跑完就散。再切 B：还是这 40 个人、还是同样的单圈时间，只是到站时间挤在了一起。切换时人数、成绩、平均速度一个都没变，右边却会多出一个数——翻遍每个人的成绩单也找不到它。',
 'S-06': '两刀剪在同一条链上，剪完都是货送不到。可第一刀下去系统当场就叫，第二刀下去没人喊——车照跑、货照送、报表照填。切两种刀比的不是损失大小，是系统隔多久才知道自己出了事。',
}


# M1 六条（N1 接入）
import _m1_fix as _M1
WHY.update(_M1.M1_WHY)
# M2 六条（N2 接入）
import _m2_fix as _M2
WHY.update(_M2.M2_WHY)
# M3 六条（N3 接入）
import _m3_fix as _M3
WHY.update(_M3.M3_WHY)


def do_json():
    with io.open(J, encoding='utf-8') as f:
        d = json.load(f)
    n = 0
    for a in d['atoms']:
        w = WHY.get(a['id'])
        if not w:
            continue
        a.setdefault('teach', {})['why'] = w
        n += 1
    with io.open(J, 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
    return n


def do_html():
    with io.open(H, encoding='utf-8') as f:
        s = f.read()
    # 幂等：先清掉上次插入的
    s = re.sub(r'\n\s*<p class="axwhy">.*?</p>', '', s, flags=re.S)
    n = 0
    for aid, w in WHY.items():
        # 定位该 atom 的 axiom 段：从 atom-h 起找第一处 <p class="ax">
        anchor = '<div class="atom-h"><span class="aid">%s</span>' % aid
        i = s.find(anchor)
        if i < 0:
            raise SystemExit('未找到 atom ' + aid)
        j = s.find('<p class="ax">', i)
        k = s.find('</p>', j) + 4
        assert j > 0 and k > j, aid
        s = s[:k] + '\n      <p class="axwhy">' + w + '</p>' + s[k:]
        n += 1
    # CSS
    if '.axwhy{' not in s:
        s = s.replace(
            '  .tch .ax em{',
            '  .tch .axwhy{margin:0;padding:12px 18px;background:#fff;border-bottom:1px solid var(--line);\n'
            '    font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;\n'
            '    font-size:13.2px;line-height:1.78;color:var(--ink-2);}\n'
            '  .tch .ax em{', 1)
    with io.open(H, 'w', encoding='utf-8') as f:
        f.write(s)
    return n


if __name__ == '__main__':
    print('json atom 补 why:', do_json())
    print('html 插入 axwhy:', do_html())
    import _m0_build
    atoms = _m0_build.build_js(_m0_build.load())
    print('data.js:', len(atoms), 'atom, why 齐全', all(a['teach'].get('why') for a in atoms))
