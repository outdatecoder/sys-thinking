# -*- coding: utf-8 -*-
"""
M0 切片 · 第一步：12 道开放式题改成结构化三步
- 壳：L4 诊断三步 / L5 设计三步（母本 7.2）
- 输出：写回 系统思维题库数据.json（format=build + steps）
        写回 系统思维P0知识点与样题.html（每题插一张「结构化三步」表）
        生成 _m0_data.js（原型内嵌数据）
"""
import json, re, io, os, sys

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE)
import _m1_fix as M1
FIX_M1 = M1.M1_FIX
import _m2_fix as M2
FIX_M2 = M2.M2_FIX
import _m3_fix as M3
FIX_M3 = M3.M3_FIX

C = lambda k, t: (k, t)          # 候选
def S(ask, cands, ans, why):
    return dict(ask=ask, cands=cands, ans=ans, why=why)

# ======================================================================
# 十二道题的改造正文
# 语言基线：句长 <= 25 字；错因反馈一句话；不出现「问家长」
# 错因标签沿用现有实践：E3 归因于人 / E1 层次与概念混淆 /
#                       E2 只读得出数字读不出方向 / E5 把结构问题当静态或方案不落地
#                       E4 忽略延迟 / E6 漏掉另一条回路
# ======================================================================
FIX = {}

FIX["S-01 / Q5"] = dict(
  steps=[
    S("谁把三要件说全了", [
        C("A", "甲：缺人，加两个技师就能压下来"),
        C("B", "乙：流程太长，上一套报告流转系统"),
        C("C", "丙：设备、人、排班都在，但考核的是设备利用率"),
      ], "C", {
        "A": ("E3", "这是把结构问题记在人头上。考核不改，加人以后报告总量也涨。"),
        "B": ("E1", "上系统改的是传递速度，改不了「谁先做」这条规则。"),
      }),
    S("「48 小时出报告」和真正的目标差在哪", [
        C("A", "墙上写的那条才是目标，只是没做到"),
        C("B", "每天结算的那条才是目标，墙上那条是给别人看的"),
        C("C", "两条目标其实是一回事"),
      ], "B", {
        "A": ("E1", "把宣称当目标。目标看行为，不看横幅。"),
        "C": ("E5", "两条目标打架时，行为跟结算的那条走。"),
      }),
    S("哪条连接能查证「排班在服务谁」", [
        C("A", "工单里「加急」标记的占比与平均等待时长"),
        C("B", "技师排班表的班次数量"),
        C("C", "设备采购清单的型号与到货时间"),
      ], "A", {
        "B": ("E2", "读得出班次，读不出优先级。同一条连接，看的是插队规则。"),
        "C": ("E3", "还在往资源上加。加设备不会让急单排到前面。"),
      }),
  ],
  fix="丙说全了。差在：48 小时是写在墙上给人看的，设备利用率是每天结算、决定奖金的。两个目标打架，行为跟结算的那个走。",
)

FIX["S-01 / Q6"] = dict(
  steps=[
    S("最决定「包裹全挤在晚上」的是哪一位", [
        C("A", "要素：3 个店员、2 个窗口，人手不够"),
        C("B", "连接：到达全天均匀，取件集中在 18—21 点"),
        C("C", "目标：结算的是「当日上架率」，不奖励「被取走」"),
      ], "C", {
        "A": ("E3", "去年招过人，两个月又爆。人手不是决定项。"),
        "B": ("E2", "这是现象，不是原因。要问它为什么一直这样。"),
      }),
    S("两周内能落地、又不回到「加人」的动作", [
        C("A", "按到达曲线错开窗口时段：午间加 1 小时，晚间两个窗口全开"),
        C("B", "把考核改成「晚间取件完成率」"),
        C("C", "在门口贴告示，请居民错峰来取"),
      ], "A", {
        "B": ("E5", "方向对，但两周改不了考核，也没法用一次改动验证。"),
        "C": ("E3", "把结构问题当成态度问题。激励没变，队伍照旧。"),
      }),
    S("用什么读数验证「瓶颈在时段不在人手」", [
        C("A", "18:00—21:00 的平均等待时长，看能不能从 40 分钟降到 15 分钟以内"),
        C("B", "客户满意度评分"),
        C("C", "当天上架完成的包裹数"),
      ], "A", {
        "B": ("E1", "满意度没有基线和时点，证伪不了任何判断。"),
        "C": ("E2", "这就是原来的考核数，它本来就不会变。"),
      }),
  ],
  fix="最决定行为的是目标：只算「当日上架率」，扫完就算完成，没人管取件堵不堵。两周内能动的却是连接：把窗口时段按到达曲线错开。",
)

FIX["S-02 / Q5"] = dict(
  steps=[
    S("从这两条行为证据反推，它真正在优化的目标是什么", [
        C("A", "一次解决客户问题，只是执行走偏了"),
        C("B", "把平均通话时长做进考核"),
        C("C", "客户满意度"),
      ], "B", {
        "A": ("E3", "3 分钟是硬指标。走偏是必然，不是员工不努力。"),
        "C": ("E1", "满意度是挂断那一刻问的，那时问题还没暴露。"),
      }),
    S("哪一条证据最说明「问题没解决」", [
        C("A", "二次来电率从 11% 涨到 27%"),
        C("B", "平均通话时长 2.8 分钟"),
        C("C", "满意度调查 4.6 分"),
      ], "A", {
        "B": ("E2", "这是它想压的那个数，不是问题解决的证据。"),
        "C": ("E5", "把当时的态度当成结论。客户还没发现问题。"),
      }),
    S("为什么「满意度 4.6」不能用来反驳你", [
        C("A", "满意度是主观的，不算数"),
        C("B", "调查发在挂断那一刻，客户还没发现问题"),
        C("C", "样本太小，属于噪音"),
      ], "B", {
        "A": ("E5", "不是不算数，是测的时点错了。要解释它为什么高。"),
        "C": ("E2", "把它当噪音删掉，就丢了一条有用的线索。"),
      }),
  ],
  fix="真实目标是「把时长做进考核」。二次来电翻倍＝问题没解决；主动挂断上升＝坐席在赶时间。满意度是挂断那一刻问的，客户还没发现问题没解决。",
)

FIX["S-02 / Q6"] = dict(
  steps=[
    S("从行为反推，它现在的实际目标是什么", [
        C("A", "全民阅读，只是没做好"),
        C("B", "到馆人次与活动场次"),
        C("C", "借阅量，只是宣传不够"),
      ], "B", {
        "A": ("E1", "这是在复述标语。行为证据指向另一个目标。"),
        "C": ("E3", "已经办了三年活动，借阅量还在掉。方向错了。"),
      }),
    S("改写目标，改成哪一个", [
        C("A", "人均借阅册数 + 复借率"),
        C("B", "多办活动、加大宣传"),
        C("C", "多采购新书、常换展台"),
      ], "A", {
        "B": ("E3", "这是加压力，不是改目标。活动已经办到没人来了。"),
        "C": ("E1", "动的是要素。书多了，人还是借同样几本。"),
      }),
    S("这个改法最可能带来的副作用", [
        C("A", "活动经费被砍，短期到馆人次下降，上级可能认为工作退步"),
        C("B", "没有副作用，指标更合理了"),
        C("C", "馆员会集体反对"),
      ], "A", {
        "B": ("E5", "换目标一定改变资源分配，一定有人受损。"),
        "C": ("E3", "归因于人。真正的反噬在经费与到馆人数上。"),
      }),
  ],
  fix="行为指向「到馆人次＋活动场次」：活动越办越多，借阅量却一直掉。改成「人均借阅册数＋复借率」，副作用是活动经费被砍、短期到馆人数下降。",
)

FIX["S-03 / Q5"] = dict(
  steps=[
    S("三个边界的差别到底在哪", [
        C("A", "谁圈得大，谁就看得更全面"),
        C("B", "各自回答不同时间尺度的问题"),
        C("C", "三个人的专业水平不一样"),
      ], "B", {
        "A": ("E1", "边界没有优劣，只有匹配不匹配目标。"),
        "C": ("E3", "归因于人。三个人都能给出对的对策，只是问题不同。"),
      }),
    S("为什么不能说「丙最全面所以丙对」", [
        C("A", "丙解决不了今晚的停车"),
        C("B", "丙的方案要花的钱更多"),
        C("C", "丙不了解这个小区的实际情况"),
      ], "A", {
        "B": ("E2", "钱是成本，不是判据。判据是它回答哪个问题。"),
        "C": ("E3", "归因于信息不足。丙的边界本来就不管今晚。"),
      }),
    S("目标是「这周先止血」、物业只能做一件事，选哪个", [
        C("A", "甲：把绿化带改成车位"),
        C("B", "乙：晚上错时租隔壁写字楼的车位"),
        C("C", "丙：推动修改片区配建标准"),
      ], "B", {
        "A": ("E5", "改造要审批和施工，一周落不了地。"),
        "C": ("E1", "用规划语言回答运营问题，五年后才见效。"),
      }),
  ],
  fix="三个边界分别回答「今晚停哪」「这季怎么共享」「五年后会不会再犯」。丙不最对：边界由问题定。要今晚止血，选乙。",
)

FIX["S-03 / Q6"] = dict(
  steps=[
    S("「急诊滞留」这个目标真正要解决的是什么", [
        C("A", "急诊医生看诊太慢"),
        C("B", "病人卡在等检查、等会诊、等床位"),
        C("C", "急诊的床位太少"),
      ], "B", {
        "A": ("E1", "看诊只是其中一段。滞留的主因通常不在这一段。"),
        "C": ("E1", "这是要素层解释。加床位不会让检查报告出得更快。"),
      }),
    S("边界内必须圈进哪一项", [
        C("A", "门诊与社区卫生中心"),
        C("B", "检验影像的急诊通道 + 住院部床位调配"),
        C("C", "只有急诊科"),
      ], "B", {
        "A": ("E5", "边界过大就失去行动力，等于没有人对这一段负责。"),
        "C": ("E1", "最常见的边界错误：划在「有责任的科」里。"),
      }),
    S("用什么读数验证边界划对了", [
        C("A", "分环节中位时长：分诊→首诊→检查报告→决策→离院"),
        C("B", "急诊科的人均工作量"),
        C("C", "病人满意度"),
      ], "A", {
        "B": ("E2", "工作量说明不了病人卡在哪一段。"),
        "C": ("E1", "满意度没有基线，也定位不到环节。"),
      }),
  ],
  fix="滞留＝病人卡在等检查、等会诊、等床位。边界必须圈进检验影像急诊通道与住院部床位调配——不给它们算时间，它们就没动力提速。",
)

FIX["S-04 / Q5"] = dict(
  steps=[
    S("谁把原因落在了结构上", [
        C("A", "甲：科长能力不行，换到能干的就好了"),
        C("B", "丙：按先来后到派工，不分停机损失"),
        C("C", "丁：加两个人手，修得快一点"),
      ], "B", {
        "A": ("E3", "已经换过四任。按这个逻辑，只能解释为四任都不行。"),
        "C": ("E1", "加人是参数。ICU 的呼吸机仍排在身高仪后面。"),
      }),
    S("该动哪一条连接", [
        C("A", "派工依据：从「先来后到」改成「停机损失 × 临床紧急度」"),
        C("B", "厂家合同里的响应时限与赔付条款"),
        C("C", "科长的年度考核指标"),
      ], "A", {
        "B": ("E3", "外部归因。同级医院停机是 2.1 天，厂家不是决定项。"),
        "C": ("E2", "隔了一层。考核改了，派工规则不一定跟着改。"),
      }),
    S("为什么换人只能把问题延后三个月", [
        C("A", "新人前三个月会亲自催单插队，之后被同一条规则卷回去"),
        C("B", "新人工资更高，成本压不住"),
        C("C", "四任科长水平都不行"),
      ], "A", {
        "B": ("E5", "成本不是停机时长的原因。"),
        "C": ("E3", "这不是解释，是巧合。四个人不可能一样差。"),
      }),
  ],
  fix="丙。该动的是派工优先级：从「先来后到」改成「停机损失×临床紧急度」。新人前三个月靠催单插队压住，之后会被同一条规则卷回去。",
)

FIX["S-04 / Q6"] = dict(
  steps=[
    S("你要动的是哪一个结构位", [
        C("A", "要素：再加窗口，或者加人"),
        C("B", "连接：后厨出餐节奏与到店曲线之间的那条信息"),
        C("C", "目标：把「错峰下课」改成强制规定"),
      ], "B", {
        "A": ("E3", "历史上加过一次，两个月就反弹。拿资源堵结构。"),
        "C": ("E5", "强制只改课表，不改学生抢着来的收益。"),
      }),
    S("具体动作，哪一个能落地", [
        C("A", "分批出餐 + 提前 10 分钟预打包，并把各年级下课表与到店曲线给后厨看"),
        C("B", "教育学生排队是美德，别挤在一起"),
        C("C", "把错峰下课的间隔再拉长 15 分钟"),
      ], "A", {
        "B": ("E5", "把行为模式当成态度问题。激励没变，曲线不变。"),
        "C": ("E3", "已经试过错峰，各年级都会想办法提前来。"),
      }),
    S("用什么读数验证这 8 周", [
        C("A", "连续两周的峰值排队时长中位数 + 剩饭重量"),
        C("B", "学生满意度问卷"),
        C("C", "食堂的营业额"),
      ], "A", {
        "B": ("E1", "没有基线也没有时点，证伪不了任何判断。"),
        "C": ("E2", "营业额跟排队时长不同向，读不出改没改对。"),
      }),
  ],
  fix="动连接：后厨分批出餐，并把各年级下课表与到店曲线给它看。加窗口、错峰都失效，因为学生的激励没变。",
)

FIX["S-05 / Q5"] = dict(
  steps=[
    S("谁讲的是涌现", [
        C("A", "甲：地勤太慢，加人就快"),
        C("B", "乙：天气原因，不可抗力"),
        C("C", "丙：每段单独看都合格，延误在衔接处被放大"),
      ], "C", {
        "A": ("E3", "归因于一线。地勤再快，也补不回机组超时。"),
        "B": ("E5", "天气是触发条件，不是放大机制。"),
      }),
    S("为什么「每个航班合格」推不出「机场运行正常」", [
        C("A", "前者是零件级命题，后者是系统级命题"),
        C("B", "因为检查的方法不科学"),
        C("C", "因为数据是机场自己报的"),
      ], "A", {
        "B": ("E2", "方法没问题。问题在命题的层级不同。"),
        "C": ("E5", "换成第三方数据，结论还是推不出来。"),
      }),
    S("什么最能证明「延误是被放大的」", [
        C("A", "第一段晚 20 分钟，第三段机组超时直接取消"),
        C("B", "当天雷雨持续了 4 个小时"),
        C("C", "地勤比平时少了 2 个人"),
      ], "A", {
        "B": ("E2", "这是触发条件。同样的雷雨，有的枢纽 3 小时就恢复。"),
        "C": ("E3", "归因于人。少 2 个人解释不了 40 分钟变 6 小时。"),
      }),
  ],
  fix="丙。单航班是零件级命题，机场正常是系统级命题：每段都在容差内，衔接处照样把 20 分钟放大成 6 小时。",
)

FIX["S-05 / Q6"] = dict(
  steps=[
    S("该改的是个体规则还是交互规则", [
        C("A", "个体：加强培训与考核"),
        C("B", "交互：格口分配与波次规则之间的冲突"),
        C("C", "个体：装摄像头，错一件罚一件"),
      ], "B", {
        "A": ("E3", "培训过三轮没效果。个体都合规时，培训改不了规则冲突。"),
        "C": ("E1", "这是加压力，不是改结构。规则冲突还在。"),
      }),
    S("具体动作，哪一个改的是交互规则", [
        C("A", "格口按波次预占，满格自动切到备用格口"),
        C("B", "每人每天错分不超过 2 件"),
        C("C", "把格口编号贴大一点、加颜色区分"),
      ], "A", {
        "B": ("E1", "这是把指标压到人身上，规则本身没动。"),
        "C": ("E2", "改的是界面，不是规则。"),
      }),
    S("怎么验证「是规则冲突而不是手滑」", [
        C("A", "看错分是否集中在同一时段、同一格口、同一波次"),
        C("B", "看错分率有没有下降"),
        C("C", "看分拣员自己怎么解释"),
      ], "A", {
        "B": ("E2", "降了也分不清是规则改了还是人更小心了。"),
        "C": ("E3", "问当事人只会得到「手滑了」，而手滑不会集中在同一格口。"),
      }),
  ],
  fix="改交互规则：格口按波次预占、满格自动切备用格口。人人合规还错，说明错在规则打架，不在手滑。",
)

FIX["S-06 / Q5"] = dict(
  steps=[
    S("断掉的是哪一条信息流", [
        C("A", "厂家 → 经销商的促销政策"),
        C("B", "门店 → 经销商／厂家的终端动销回传"),
        C("C", "经销商 → 门店的发货单"),
      ], "B", {
        "A": ("E5", "政策传得很顺，促销确实执行了。"),
        "C": ("E2", "物流往下走得很顺，断的是往上回的那条。"),
      }),
    S("断点在哪一层", [
        C("A", "断在「经销商 → 厂家」"),
        C("B", "断在「门店 → 经销商」"),
        C("C", "没有断点，只是数据延迟"),
      ], "B", {
        "A": ("E2", "经销商进货量报得挺全。缺的是再往下一层。"),
        "C": ("E4", "延迟只是晚到，这里是根本没有。"),
      }),
    S("补上之后回路怎么变", [
        C("A", "从开环变调节：动销慢就自动减促销"),
        C("B", "从调节变增强：卖得越好促销越多"),
        C("C", "不变，只是报表更准"),
      ], "A", {
        "B": ("E1", "补上动销是让它能自我修正，不是越卖越推。"),
        "C": ("E2", "回路结构变了，不只是报表精度变了。"),
      }),
  ],
  fix="断的是「门店→经销商」的终端动销回传。报表只往上走一层，促销按出货量结算，门店最优动作就是囤，囤到临期再退。",
)

FIX["S-06 / Q6"] = dict(
  steps=[
    S("该动哪一位", [
        C("A", "要素：再加一套器械"),
        C("B", "信息流：器械在哪 + 几点能用"),
        C("C", "目标：把 9 小时写进 CSSD 的考核"),
      ], "B", {
        "A": ("E3", "预算只够一套，加完还是 9 小时，只是多一套在等。"),
        "C": ("E5", "压指标不改流程，只会把等待挪到别处。"),
      }),
    S("具体动作，哪一个能让回路闭环", [
        C("A", "关台扫码 + 每个环节扫码，汇成手术排班台与 CSSD 共见的看板"),
        C("B", "上一套器械追溯系统"),
        C("C", "每天早会口头对一遍器械数量"),
      ], "A", {
        "B": ("E1", "系统是载体，不是连接。说不出谁在何时报什么。"),
        "C": ("E2", "口头对数是开环，信息仍然只在一个人那里。"),
      }),
    S("术后最该盯的新问题", [
        C("A", "看板一挂钩考核，CSSD 会报「已放行」而不是「真可用」"),
        C("B", "扫码枪的采购成本"),
        C("C", "护士不习惯用电脑"),
      ], "A", {
        "B": ("E5", "成本是一次性的，行为改变是持续的。"),
        "C": ("E3", "归因于人的习惯。真正会变的是上报口径。"),
      }),
  ],
  fix="补的是「器械在哪＋几点能用」这条信息流，让需求时点和可用时点对上。预算只够加一套，加完还是 9 小时。",
)

SNOTE = '<br><span class="snote">分三步作答，每步从候选里挑一个。</span>'

# 原开放题的「请指出：…」这类作答要求，改由三步承载；只保留真正的约束条件
CUT = {
  'S-01 / Q5':'请指出：', 'S-01 / Q6':'请用三要件各写一行',
  'S-02 / Q5':'请从这两条行为证据', 'S-02 / Q6':'请指出它现在的实际目标',
  'S-03 / Q5':'请指出：三个边界', 'S-03 / Q6':'请你按目的画边界',
  'S-04 / Q5':'请指出：谁把原因', 'S-04 / Q6':'请设计一个不换人',
  'S-05 / Q5':'请指出：谁讲的是涌现', 'S-05 / Q6':'请用涌现的视角',
  'S-06 / Q5':'请指出：断掉的是哪一条', 'S-06 / Q6':'请设计一条新的信息流',
}
TAIL = {
  'S-04 / Q6':'<br><b>约束：</b>不换人、不加窗口，8 周内跑完。',
  'S-06 / Q6':'<br><b>要求：</b>一条信息流要说清谁、在什么时候、把什么告诉谁。',
}
SNOTE_OLD = '<br><span class="snote">分三步作答，每步从候选里挑一个。真正上课时是手写，判分要点在提交后的反馈里。</span>'


# M1 的 24 道（N1 接入）
FIX.update(FIX_M1)
# M2 的 21 道（N2 接入）
FIX.update(FIX_M2)
# M3 的 12 道（N3 接入：每考点 Q5 诊断壳 + Q6 设计壳）
FIX.update(FIX_M3)
# M2 切掉作答要求之后要补回的目标句
TAIL.update(M2.TAIL_M2)
# M3 同理
TAIL.update(M3.TAIL_M3)


# ======================================================================
def load():
    with io.open(os.path.join(BASE, '系统思维题库数据.json'), encoding='utf-8') as f:
        return json.load(f)

def save(d):
    with io.open(os.path.join(BASE, '系统思维题库数据.json'), 'w', encoding='utf-8') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)

def apply_json(d):
    n = 0
    for it in d['items']:
        if it['id'] in FIX:
            f = FIX[it['id']]
            it['format'] = 'build'
            it['steps'] = []
            for sp in f['steps']:
                it['steps'].append(dict(
                    ask=sp['ask'],
                    cands=[c[1] for c in sp['cands']],
                    keys=[c[0] for c in sp['cands']],
                    ans=sp['ans'],
                    tags={sp['cands'][i][0]: sp['why'][sp['cands'][i][0]][0]
                          for i in range(len(sp['cands'])) if sp['cands'][i][0] in sp['why']},
                    why={sp['cands'][i][0]: sp['why'][sp['cands'][i][0]][1]
                         for i in range(len(sp['cands'])) if sp['cands'][i][0] in sp['why']},
                ))
            it['fix'] = f['fix']
            it['stem'] = it['stem'].replace(SNOTE_OLD, '').rstrip()
            if SNOTE.strip() not in it['stem']:
                it['stem'] = it['stem'] + SNOTE
            n += 1
    # meta 重算
    from collections import Counter
    c = Counter(i['format'] for i in d['items'])
    d['meta']['byFormat'] = dict(c)
    d['meta']['optionTagCoverage'] = sum(1 for i in d['items'] if i['format'] == 'single_choice' and i.get('optionTags'))
    d['meta']['note'] = 'build = 已改造的结构化三步题；steps 含 ask/cands/keys/ans/tags/why'
    d['meta']['version'] = '2026-10-21b'
    return n

def esc(s):
    return s.replace('<', '&lt;').replace('>', '&gt;')

SHELL = {'L4': '诊断壳', 'L5': '设计壳'}
def shell_of(level):
    return SHELL.get(level, '还原壳')

def table_html(iid, f, level='L4'):
    rows = []
    for i, sp in enumerate(f['steps']):
        cands = []
        for k, t in sp['cands']:
            if k == sp['ans']:
                cands.append('<li><b class="ok">%s　%s</b></li>' % (k, t))
            else:
                tag = sp['why'].get(k)
                tail = ('　<span class="etag">%s</span>' % tag[0]) if tag else ''
                cands.append('<li><b>%s</b>　%s%s</li>' % (k, t, tail))
        rows.append('<tr><td class="num">%d</td><td>%s</td><td><ul class="cand">%s</ul></td></tr>'
                    % (i + 1, sp['ask'], ''.join(cands)))
    return ('<div class="tbl-wrap"><table class="bstep"><caption>%s · 结构化三步（%s）</caption>'
            '<thead><tr><th style="width:7%%">步</th><th style="width:30%%">问什么</th>'
            '<th>候选与判分（粗体为正确项，灰标签为错因）</th></tr></thead><tbody>%s</tbody></table></div>'
            '<p class="bstep-n">判分逐步比：错在第几步就报第几步，不笼统说「答错」。选错项不扣分，只挂 E 标签决定下一步走哪条路。</p>'
            % (iid, shell_of(level), ''.join(rows)))

def apply_html():
    p = os.path.join(BASE, '系统思维P0知识点与样题.html')
    with io.open(p, encoding='utf-8') as f:
        html = f.read()
    lv = {}
    for it in load()['items']:
        lv[it['id']] = it.get('levelKey', 'L4')
    n = 0
    for iid, f in FIX.items():
        # 逐题幂等：这一题的表已经在，就跳过（M0 装过，M1 还没装）
        if '<caption>%s · 结构化三步' % iid in html:
            continue
        anchor = '<span class="qid">%s</span>' % iid
        pos = html.find(anchor)
        if pos < 0:
            print('  ! 找不到', iid); continue
        ans_pos = html.find('<div class="ans">', pos)
        if ans_pos < 0:
            print('  ! 找不到 ans', iid); continue
        html = html[:ans_pos] + table_html(iid, f, lv.get(iid, 'L4')) + '\n      ' + html[ans_pos:]
        n += 1
    # 补 CSS（插在 </style> 前）
    css = ('\n  /* M0 切片：结构化三步表 */\n'
           '  table.bstep ul.cand{list-style:none;margin:0;padding:0;}\n'
           '  table.bstep ul.cand li{padding:3px 0;font-size:13px;line-height:1.55;color:#5B6661;}\n'
           '  table.bstep ul.cand li b{color:#3D4844;}\n'
           '  table.bstep ul.cand li b.ok{color:#2F6F62;}\n'
           '  table.bstep .etag{display:inline-block;font-size:10.5px;padding:0 5px;border-radius:3px;'
           'background:#F3F1EC;border:1px solid #DCD7CD;color:#8C8478;font-weight:700;}\n'
           '  p.bstep-n{font-size:12px;color:#8C8478;margin:-8px 0 14px;}\n')
    # 幂等：先清掉旧的再插一份。原来没有这道判断，每跑一次就多叠一份，
    # 母本里已经叠了 8 份同样的 CSS（不影响渲染，但文件一直在长）。
    html = html.replace(css, '')
    html = html.replace('</style>', css + '</style>', 1)
    with io.open(p, 'w', encoding='utf-8') as f:
        f.write(html)
    return n


# ---------------------------- 原型数据 ----------------------------
WHY_RE = re.compile(r'选\s*([A-D])\s*→\s*(E\d)\s*([^。]*。)')

def parse_why(it):
    out = {}
    txt = it.get('whyText') or ''
    for m in WHY_RE.finditer(txt):
        out[m.group(1)] = dict(tag=m.group(2), t=m.group(3).strip())
    return out

def trim_m1(iid, s):
    """M1 的题干末尾还带着「请把……并说明……」这类作答要求，
    结构化三步已经把同一件事拆成候选问过一遍；留着会让人以为还要手写。"""
    own = M1.TRIM_BY_ID.get(iid)
    if own and own in s:
        return s.split(own)[0].rstrip()
    best = -1
    for mk in M1.TRIM_MARKERS:
        i = s.find(mk)
        if i > 0 and (best < 0 or i < best):
            best = i
    return s[:best].rstrip() if best > 0 else s

def trim_m2(iid, s):
    """M2 同样带作答要求。另外把「三个人讨论：甲…乙…丙…」拆成一行一个，
    不然整段挤成一块，读不下去。"""
    best = -1
    for mk in M2.TRIM_MARKERS_M2:
        i = s.find(mk)
        if i > 0 and (best < 0 or i < best):
            best = i
    s = s[:best].rstrip() if best > 0 else s
    return re.sub(r'(?<=[：。）」”"])\s*(?=[甲乙丙丁]：)', '<br>', s)

def trim_m3(iid, s):
    """M3 的题干末尾也带「请指出…并写出…要求：」，切点落在从句开头；
    另外把「运营：…产品：…」这种两人对话折成一行一个。"""
    best = -1
    for mk in M3.TRIM_MARKERS_M3:
        i = s.find(mk)
        if i > 0 and (best < 0 or i < best):
            best = i
    s = s[:best].rstrip() if best > 0 else s
    for rx in M3.FOLD_M3:
        s = rx.sub('<br>', s)
    return s

def clean_stem(iid, s):
    s = s.replace(SNOTE_OLD, '').replace(SNOTE, '').rstrip()
    if iid.startswith('F-'):
        s = trim_m1(iid, s)
    if iid.startswith('L-'):
        s = trim_m2(iid, s)
    if iid.startswith('I-'):
        s = trim_m3(iid, s)
    a = CUT.get(iid)
    if a and a in s:
        s = s.split(a)[0].rstrip()
    s = s + TAIL.get(iid, '')
    s = re.sub(r'(?<=。)\s*(?=[甲乙丙丁]：)', '<br>', s)
    s = re.sub(r'(?<=」)\s*(?=[甲乙丙丁]：)', '<br>', s)
    return s

def proto_item(it):
    o = dict(
        id=it['id'], level=it['level'], rep=it['rep'],
        kind=('main' if it['kind'] == 'Q' else 'swap'),
        type=('build' if it['format'] == 'build' else 'single'),
        stem=clean_stem(it['id'], it['stem']),
    )
    if it.get('figHtml'):
        o['fig'] = it['figHtml']
    if it['format'] == 'build':
        steps = []
        for s in it['steps']:
            opts = [dict(k=s['keys'][i], t=s['cands'][i]) for i in range(len(s['cands']))]
            why = {k: dict(tag=s['tags'][k], t=s['why'][k]) for k in s['tags'] if k in s['why']}
            steps.append(dict(h=s['ask'], opts=opts, ans=s['ans'], why=why))
        o['steps'] = steps
        o['fix'] = it.get('fix', '')
    else:
        o['opts'] = [dict(k=x['k'], t=x['html']) for x in it['options']]
        o['ans'] = it['answer']
        o['why'] = parse_why(it)
        o['fix'] = it.get('explain', '')
    o['probe'] = it.get('probe', '')
    o['swapId'] = '' if it['kind'] != 'Q' else (it.get('nextWrong') or '')
    return o


# 演示模板归属 + 可观察证据（母本 7.6 映射表同步）
# demoType 必须与 tpl 里真实实现一致；相邻两个 atom 不得同模板（可由脚本校验）
DEMO_META = {
 'S-01': dict(demoType='T2',
   evidence='换掉 3 个店员，曲线没动 → 认得出起作用的是结构 → 能说出换人前后哪条线变了、哪条没变'),
 'S-02': dict(demoType='T3',
   evidence='点开三行说法，只有一行在动 → 分得清声称的目标与真的目标 → 能指认一条被守住的线，并说出谁在守'),
 'S-03': dict(demoType='T1',
   evidence='拖动圈的半径，原因换了三层 → 会自己划边界 → 能把同一个问题画出两个大小的圈，并说出原因搬到哪一层'),
 'S-04': dict(demoType='T2',
   evidence='换 3 任店长不动、加两列才动 → 会从结构找原因 → 能指出一个"换谁都一样"的位置，并说出该改哪一列'),
 'S-05': dict(demoType='T1',
   evidence='同样 4 个人，接力多出 14 趟 → 认得出涌现 → 能算出一个谁身上都没有的数，并说出它落在哪段关系上'),
 'S-06': dict(demoType='T3',
   evidence='剪两种流，发现时间差三个月 → 分得清物理流与信息流 → 能对一条连接问出"掐掉它，谁什么时候会发现"'),
}

DEMO_META.update(M1.M1_DEMO_META)
DEMO_META.update(M2.M2_DEMO_META)
DEMO_META.update(M3.M3_DEMO_META)

def build_js(d):
    atoms = []
    for a in d['atoms']:
        if a['module'] != 'M0':
            continue
        items = [proto_item(i) for i in d['items'] if i['atom'] == a['id']]
        meta = DEMO_META.get(a['id'], {})
        atoms.append(dict(id=a['id'], name=a['name'], claim=a['claim'], teach=a['teach'],
                          demoType=meta.get('demoType', ''), evidence=meta.get('evidence', ''), items=items))
    js = 'var M0_DATA = ' + json.dumps(atoms, ensure_ascii=False, indent=1) + ';\n'
    with io.open(os.path.join(BASE, '_m0_data.js'), 'w', encoding='utf-8') as f:
        f.write(js)
    return atoms

if __name__ == '__main__':
    d = load()
    n = apply_json(d)
    save(d)
    print('json: 改造', n, '道')
    m = apply_html()
    print('html: 插入', m, '张表')
    atoms = build_js(d)
    tot = sum(len(a['items']) for a in atoms)
    print('data.js:', len(atoms), 'atom /', tot, 'item')
    for a in atoms:
        bad = [i['id'] for i in a['items'] if i['type'] == 'single' and not i.get('why')]
        if bad:
            print('  ! 无错因分支:', bad)
    print('ok', os.path.getsize(os.path.join(BASE, '_m0_data.js')), 'bytes')
