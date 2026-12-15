import { mini, count } from "./extra.mjs";
import {
  family,
  monthlyCost,
  housingPay,
  homeDebt,
  homeValue,
  mortgage,
  settleHouse,
  plan,
  lifeStatus,
} from "./life.mjs";
import { deck, events, city, milestones, adaptCards } from "./events.mjs";
export const jobs = [
  [
    "机械师",
    7800,
    5650,
    15000,
    60000,
    "车贷",
    "维修类事件花费减半",
    "修得了车，也能修好账单。",
  ],
  [
    "护士",
    8300,
    5700,
    12000,
    42000,
    "助学贷款",
    "医疗类事件花费减半",
    "轮班再忙，也要照顾自己的小金库。",
  ],
  [
    "程序员",
    13500,
    10500,
    22000,
    108000,
    "消费贷",
    "每次进修多加薪 300 元",
    "代码跑得快，账单追得紧。",
  ],
  [
    "教师",
    7200,
    4900,
    18000,
    36000,
    "装修贷",
    "每次休息多恢复 1 点精力",
    "给小朋友上课，给未来的自己存钱。",
  ],
  [
    "自由设计师",
    11000,
    7300,
    16500,
    60000,
    "设备分期",
    "每年月薪随机浮动 ±2,000 元",
    "灵感和订单，总有一个在路上。",
  ],
  [
    "外卖骑手",
    6800,
    5200,
    8000,
    24000,
    "电动车分期",
    "副业报酬多 50%，精力上限 4",
    "穿过小巷，把每一单送到未来。",
  ],
  [
    "会计",
    8800,
    6200,
    20000,
    46000,
    "学费贷",
    "贷款年利率低 2 个百分点",
    "把公司的账算清，也给自己留一笔。",
  ],
  [
    "基金经理",
    14500,
    10900,
    24000,
    150000,
    "车贷",
    "基金卖出免手续费",
    "市场上下起伏，账单准时到来。",
  ],
  [
    "维修店主",
    9400,
    7100,
    22000,
    85000,
    "开店贷",
    "副业每级多分红 1,500 元",
    "从一间小店开始积累口碑。",
  ],
  [
    "活动策划",
    7900,
    5900,
    14500,
    42000,
    "消费贷",
    "职场短单多赚 1,200 元",
    "人脉也是接单的机会。",
  ],
  [
    "宠物博主",
    7200,
    5100,
    11500,
    33000,
    "设备贷",
    "副业每两单升一级",
    "猫咪负责可爱，你负责剪辑。",
  ],
  [
    "旅行领队",
    8200,
    6200,
    16000,
    60000,
    "车贷",
    "精力上限 7，每年恢复 3",
    "看过世界，也要为下一站攒钱。",
  ],
].map(([name, pay, cost, cash, debt, loan, trait, motto], job) => ({
  name,
  pay,
  cost,
  cash,
  debt,
  loan,
  trait,
  motto,
  job,
}));
export const cycles = [
  ["繁荣期", 2, 6, 2, 4, [-4, 21], "企业扩张，指数上涨空间大，也会遇上回调。"],
  ["过热期", 5, 9, 4, 5, [-14, 20], "物价和利率一起走高，留心高息负债。"],
  ["衰退期", 1, 5, 2, 3, [-25, 7], "股价承压，小店分红减少。保留周转现金。"],
  ["复苏期", 2, 6, 2, 4, [-6, 24], "消费回暖，小店分红和指数逐渐恢复。"],
].map(([name, inflation, apr, bank, bond, stocks, tip], i) => ({
  name,
  inflation,
  apr,
  bank,
  bond,
  stocks,
  tip,
  i,
}));
export const market = (g) => cycles[Math.floor((g.year - 1) / 5)];
export const portrait = (i) => [0, 1, 2, 3, 4, 5, 19, 8, 13, 16, 6, 14][i];
export const products = [
  "银行存款",
  "债券基金",
  "指数基金",
  "街角小店",
  "红利基金",
  "科技基金",
];
export const loanRate = (g) => market(g).apr - (g.job === 6 ? 2 : 0);
export const drawRoles = () => {
  const pool = jobs.map((j) => j.job);
  return Array.from(
    { length: 3 },
    () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
  );
};
export const yields = (g) => [
  market(g).bank,
  market(g).bond,
  2,
  [7, 6, 3, 8][market(g).i],
  [5, 4, 3, 5][market(g).i],
  1,
];
export const ranges = (g) => [
  [0, 0],
  market(g).i === 1 ? [-6, 2] : [-2, 4],
  market(g).stocks,
  [
    [-4, 8],
    [-10, 7],
    [-16, 2],
    [-5, 12],
  ][market(g).i],
  [
    [-6, 12],
    [-13, 12],
    [-18, 6],
    [-5, 15],
  ][market(g).i],
  [
    [-14, 37],
    [-32, 32],
    [-40, 15],
    [-18, 42],
  ][market(g).i],
];
export const fee = (i, g) =>
  g?.job === 7 && i !== 3 ? 0 : [0, 1, 1, 10, 1, 1][i];
export const sum = (arr) => arr.reduce((a, b) => a + b, 0);
export const money = (n) =>
  (n < 0 ? "−" : "") + "¥" + Math.abs(Math.round(n)).toLocaleString("en-US");
export const sign = (n) => (n > 0 ? "+" : "") + money(n);
export const obligations = (g) => g.debt + homeDebt(g) + (g.due || 0);
export const total = (g) =>
  homeValue(g) + sum(g.hold) + g.cash + g.safe - obligations(g);
export const cap = (g) => (g.job === 5 ? 4 : g.job === 11 ? 7 : 6);
export const stamina = (g, n) => Math.max(0, Math.min(cap(g), g.energy + n));
export const current = (g) => deck[g.order[g.year - 1]];
export const income = (g) =>
  g.pay + housingPay(g) + (g.job === 4 ? g.luck[g.year - 1].freelance : 0);
export const sideIncome = (g) =>
  Math.min(4, Math.floor(g.side / (g.job === 10 ? 2 : 3))) *
    (g.job === 8 ? 6000 : 4500) +
  g.rent;
export function forecast(g) {
  const household = family(g),
    loan = mortgage(g.house);
  const paidMonths = Math.max(0, 12 - (g.months || 0) - household.lostMonths),
    due = g.due || 0,
    active = income(g) * paidMonths,
    spend = household.monthly * 12,
    interest = Math.round((g.debt * loanRate(g)) / 100),
    principal = Math.ceil(g.debt / g.term);
  const passive =
    sideIncome(g) +
    sum(g.hold.map((v, i) => Math.round((v * yields(g)[i]) / 100)));
  const bills = spend + principal + interest + due + loan.repaid + loan.finance,
    flow = active + household.partner + passive - bills;
  const past = g.history.slice(-2);
  const fi = Math.floor(
    (100 * (sum(past.map((h) => h.passive)) + passive)) /
      ((past.length + 1) * bills),
  );
  return {
    active,
    paidMonths,
    household,
    mortgage: loan,
    due,
    spend,
    interest,
    principal,
    passive,
    bills,
    flow,
    fi,
    average: (sum(past.map((h) => h.passive)) + passive) / (past.length + 1),
  };
}
// Keep saved event IDs and all past/current cards. Only deal unplayed years.
export function refreshDeck(g) {
  const pad = (arr) => products.map((_, i) => arr?.[i] ?? 0);
  if (!g.basis)
    g = {
      ...g,
      legacy: true,
      basis: pad(g.hold),
      hold: pad(g.hold),
      dividends: pad(),
      realized: pad(),
      luck: g.luck.map((l, i) => ({
        ...l,
        roll: [...l.roll, (l.roll[1] * 7.3) % 1, (l.roll[2] * 5.7) % 1],
      })),
    };
  if (g.deckVersion === 2) return g;
  let cursor = 0;
  const random = () => g.luck[cursor % 20].roll[Math.floor(cursor++ / 20) % 4];
  return {
    ...g,
    deckVersion: 2,
    order: deal(random, g.order.slice(0, g.year)),
  };
}
function deal(random, prefix = []) {
  const order = [...prefix];
  const first = events.length + milestones.length;
  const draw = (pool) => pool.splice(Math.floor(random() * pool.length), 1)[0];
  const available = (a, b) =>
    Array.from({ length: b - a }, (_, i) => i + a).filter(
      (id) => !prefix.includes(id),
    );
  const old = available(1, events.length);
  const safety = available(first + 2, first + 7);
  const fresh = available(first + 7, first + city.length);
  const fraudYear = 3 + Math.floor(random() * 2);
  const layoffYear = 11 + Math.floor(random() * 4);
  for (let y = prefix.length + 1; y <= 20; y++) {
    if (y === 1) order.push(0);
    else if (y % 5 === 0) order.push(events.length + y / 5 - 1);
    else if (y === 2) order.push(first);
    else if (y === fraudYear || y === 9 || y === 17) order.push(draw(safety));
    else if (y === layoffYear) order.push(first + 1);
    else if (
      [6, 8, 16, 19].includes(y) ||
      (y >= 11 && y <= 14 && y === (layoffYear === 11 ? 12 : 11))
    )
      order.push(draw(old));
    else order.push(draw(fresh));
  }
  return order;
}
export function start(job, random = Math.random) {
  const order = deal(random);
  const luck = order.map(() => ({
    risk: random(),
    freelance: (Math.floor(random() * 3) - 1) * 2000,
    roll: products.map(() => random()),
  }));
  const g = {
    ...jobs[job],
    deckVersion: 2,
    luck,
    order,
    year: 1,
    term: 6,
    energy: job === 5 ? 4 : 5,
    ap: 4,
    safe: 0,
    hold: products.map(() => 0),
    basis: products.map(() => 0),
    realized: products.map(() => 0),
    dividends: products.map(() => 0),
    skill: 0,
    side: 0,
    cover: 0,
    joy: 0,
    rent: 0,
    history: [],
    phase: "plan",
  };
  return reset(g);
}
function reset(g) {
  return adaptCards({
    ...g,
    due: 0,
    months: 0,
    eventChoices: null,
    planned: false,
    decision: null,
    openNet: total(g),
    openCash: g.cash,
    openDebt: g.debt,
    choice: null,
    minis: [],
    logs: [],
    traded: false,
    worked: 0,
    studied: false,
  });
}
export function options(g) {
  if (g.eventChoices) return g.eventChoices;
  const ev = current(g);
  const rate = ev.risk
    ? (g.cover ? 0.5 : 1) *
      ((g.job === 0 && ev.risk === "维修") ||
      (g.job === 1 && ev.risk === "医疗")
        ? 0.5
        : 1)
    : 1;
  return ev.options.map((o) => ({
    ...o,
    cash: Math.round(o.cash * rate),
    discount: Math.round(o.cash * (rate - 1)) || 0,
    energy: stamina(g, o.energy) - g.energy,
    cost: Math.max(3200 - g.cost, o.cost),
  }));
}
export const changes = (o) =>
  [
    ["现金", o.cash],
    ["本年分期应还", o.due],
    ["停薪月数", o.months],
    ["月薪", o.pay],
    ["月支出", o.cost],
    ["精力", o.energy],
    ["回忆星", o.joy],
    ["年分成", o.rent],
  ]
    .filter((x) => x[1])
    .map(([label, n]) => label + (n > 0 ? "+" : "") + n.toLocaleString("en-US"))
    .join(" · ") || "保持现状";
export const actions = [
  "职业进修",
  "发展副业",
  "投资理财",
  "偿还债务",
  "购买保险",
  "好好休息",
];
export function facts(g) {
  const tuition = [3000, 6500, 12000, 20000, 30000][g.skill] || 0;
  const raise =
    g.skill === 5
      ? 0
      : [800, 900, 1000, 1100, 1250][g.skill] + (g.job === 2 ? 300 : 0);
  const gig =
    (g.job === 5 ? 1.5 : 1) * (g.worked ? 3900 : 6200 + g.skill * 380);
  const rest = stamina(g, g.job === 3 ? 4 : 3) - g.energy;
  const info = [
    [
      tuition ? "月薪 +" + money(raise) : "技能已满级",
      "学费 " +
        money(tuition) +
        " · 精力 −2。加薪从今年开始，每年最多进修一次。",
      g.skill >= 5
        ? "已满级"
        : g.studied
          ? "今年已学习"
          : g.energy < 2
            ? "精力不足"
            : g.cash < tuition
              ? "现金不足"
              : "",
    ],
    [
      "赚取 " + money(gig),
      "消耗 2 精力。每接 " +
        (g.job === 10 ? 2 : 3) +
        " 单，年分成增加 " +
        money(g.job === 8 ? 6000 : 4500) +
        "，最多 4 级。进修提升首单报酬。",
      g.worked >= 2 ? "今年已接两单" : g.energy < 2 ? "精力不足" : "",
    ],
    [
      g.traded ? "本年自由交易" : "买入或卖出",
      "本年首次成交花 1 行动点，之后可自由调仓。现金分配和市值变化分开结算。",
      "",
    ],
    [
      "年利率 " + loanRate(g) + "%",
      "提前还本金会减少今年利息和最低还款，同时减少手里的现金。",
      !g.debt
        ? homeDebt(g)
          ? "管理房贷"
          : g.due
            ? "分期年末自动还"
            : "已还清"
        : g.cash <= 0
          ? "现金不足"
          : "",
    ],
    [
      "保障 3 年",
      "保费 ¥5,000，含今年在内的 3 年，医疗和维修事件支出减半。从第 2 年起，每年结算另有 20% 概率遇到意外。已处理的事件不追溯理赔。",
      g.cover ? "剩余 " + g.cover + " 年" : g.cash < 5000 ? "现金不足" : "",
    ],
    [
      "精力 +" + rest,
      "精力归零时结算，下年只有 3 点行动力。每年结束后自然恢复 2 点。",
      !rest ? "精力已满" : "",
    ],
  ];
  return { tuition, raise, gig, rest, info };
}
export function apply(g, id, { amount = 0, idx = 0, sell = false } = {}) {
  if (g.phase !== "plan") throw Error("已结算");
  let n = { ...g, hold: [...g.hold] },
    label;
  if (id === "event") {
    if (g.choice !== null) throw Error("已处理");
    n.eventChoices = options(g);
    const o = n.eventChoices[idx];
    n.minis = [];
    n.due = o.due || 0;
    n.months = o.months || 0;
    for (const key of ["cash", "pay", "cost", "energy", "joy", "rent"])
      n[key] += o[key];
    n.choice = idx;
    label = o.label + " · " + changes(o);
  } else if (id === "mini") {
    if (count(g) < 1 || count(g) >= 3) throw Error("事件已处理");
    const ev = mini(g),
      o = ev.options[idx];
    if (o.chance) {
      if (g.energy < 2) throw Error("精力不足");
      const won = g.luck[g.year - 1].roll[0] * 100 < o.chance;
      o.cash = won ? o.win : o.loss;
      o.label += won ? "成功" : "落选";
    }
    n.energy = stamina(g, o.energy);
    for (const k of ["cash", "joy", "pay", "cost"]) n[k] += o[k];
    label = ev.title + " · " + o.label + " · " + changes(o);
    n.minis = [...(g.minis || []), label];
  } else if (id === "safe") {
    if (
      !Number.isSafeInteger(amount) ||
      !amount ||
      amount > (sell ? g.safe : g.cash) ||
      amount < 0
    )
      throw Error("金额有误");
    n.cash += sell ? amount : -amount;
    n.safe += sell ? -amount : amount;
    label = (sell ? "取回应急金 " : "存入应急金 ") + money(amount);
  } else {
    const { info, tuition, raise, gig, rest } = facts(g);
    if (info[id][2]) throw Error(info[id][2]);
    if (!(id === 2 && g.traded) && --n.ap < 0) throw Error("行动点已用完");
    label = actions[id] + " · " + info[id][0];
    if (id === 0) {
      n.cash -= tuition;
      n.energy -= 2;
      n.pay += raise;
      n.skill++;
      n.studied = true;
    }
    if (id === 1) {
      n.cash += gig;
      n.energy -= 2;
      n.side++;
      n.worked++;
      if (sideIncome(n) > sideIncome(g))
        label += " · 年分成 " + sign(sideIncome(n) - sideIncome(g));
    }
    if (id === 2 || id === 3) {
      if (
        !Number.isSafeInteger(amount) ||
        amount < 1 ||
        amount > (id === 3 ? Math.min(g.debt, g.cash) : limit(g, idx, sell))
      )
        throw Error("金额有误");
      if (id === 3) {
        n.cash -= amount;
        n.debt -= amount;
        label = "提前还款 " + money(amount);
      } else {
        n.traded = true;
        n.basis = [...g.basis];
        n.realized = [...g.realized];
        const released = sell
          ? Math.round((g.basis[idx] * amount) / g.hold[idx])
          : 0;
        n.basis[idx] += sell ? -released : amount;
        if (sell)
          n.realized[idx] +=
            amount - Math.round((amount * fee(idx, g)) / 100) - released;
        n.hold[idx] += sell ? -amount : amount;
        n.cash += sell
          ? amount - Math.round((amount * fee(idx, g)) / 100)
          : -amount;
        label = (sell ? "卖出" : "买入") + products[idx] + " " + money(amount);
      }
    }
    if (id === 4) {
      n.cash -= 5000;
      n.cover = 3;
    }
    if (id === 5) n.energy += rest;
  }
  n.logs = [...g.logs, label];
  return n;
}
export function closeYear(g) {
  if (g.choice === null || g.phase !== "plan") throw Error("请先处理年度事件");
  const f = forecast(g);
  const price = g.hold.map((v, i) => {
    const [lo, hi] = ranges(g)[i];
    return (
      0 +
      Math.round(
        (v * (lo + Math.floor(g.luck[g.year - 1].roll[i] * (hi - lo + 1)))) /
          100,
      )
    );
  });
  const house = settleHouse(g);
  const accident = surprise(g),
    task = challenge(g);
  const balance = g.cash + f.flow + task.bonus - (accident?.loss || 0);
  const draw = Math.min(g.safe, Math.max(0, -balance));
  const loan = Math.max(0, -balance - draw);
  const n = {
    ...g,
    house,
    cash: Math.max(0, balance),
    safe: g.safe - draw,
    debt: g.debt - f.principal + loan,
    due: 0,
    term: loan ? 6 : Math.max(1, g.term - 1),
    hold: g.hold.map((v, i) => v + price[i]),
    dividends: g.hold.map(
      (v, i) => g.dividends[i] + Math.round((v * yields(g)[i]) / 100),
    ),
    phase: "review",
  };
  const h = {
    ...f,
    accident,
    task,
    decision: g.decision,
    net: total(n),
    debt: obligations(n),
    homeChange: homeValue(n) - homeValue(g),
    home: homeValue(n),
    homeLoan: homeDebt(n),
    life: lifeStatus(g),
    cash: n.cash,
    safe: n.safe,
    hold: n.hold,
    energy: g.energy,
    loan,
    draw,
    price,
    change: total(n) - g.openNet,
    cashChange: n.cash - g.openCash,
    manual: g.cash - g.openCash,
    paid: g.openDebt - g.debt,
    joy: g.joy,
    logs: g.logs,
    choice: g.choice,
  };
  n.history = [...g.history, h];
  return n;
}
export function next(g) {
  if (g.phase !== "review") throw Error("请先结算");
  if (g.year === 20) return { ...g, phase: "end" };
  return reset({
    ...g,
    phase: "plan",
    year: g.year + 1,
    cover: Math.max(0, g.cover - 1),
    energy: stamina(g, g.job === 11 ? 3 : 2),
    ap: g.energy ? 4 : 3,
    cost: Math.round((g.cost * (100 + market(g).inflation)) / 100),
  });
}
export function score(g) {
  const h = g.history.slice(-1)[0];
  const breakdown = {
    自由度: Math.min(50, Math.floor(h.fi / 2)),
    应急金: Math.min(15, Math.floor((g.safe / monthlyCost(g)) * 2.5)),
    无负债: obligations(g) ? 0 : 10,
    精力管理: Math.max(0, 10 - g.history.filter((r) => !r.energy).length * 2),
    生活回忆: Math.min(15, g.joy),
  };
  const points = sum(Object.values(breakdown));
  const title =
    h.fi >= 100
      ? g.joy >= 12
        ? "自由又尽兴"
        : "时间的主人"
      : h.fi >= 65
        ? "半退休的岛民"
        : h.net >= 1000000
          ? "百万筑梦家"
          : h.net >= 0
            ? "稳步向前的旅人"
            : "逆风掌舵人";
  return { points, title, breakdown };
}

export const shopLimit = (g) => 200000 + g.skill * 100000;
export function limit(g, i, sell) {
  return sell
    ? g.hold[i]
    : Math.max(
        0,
        Math.min(g.cash, i === 3 ? shopLimit(g) - g.hold[3] : Infinity),
      );
}
export function surprise(g) {
  const r = g.luck[g.year - 1].risk;
  if (r >= 0.2 || g.year === 1) return null;
  const medical = r < 0.1;
  const full = medical ? 24000 : 16000;
  const base = g.job === (medical ? 1 : 0) ? full / 2 : full;
  const loss = g.cover ? base / 2 : base;
  return {
    title: medical ? "意外住院" : "水管爆裂",
    pic: medical ? 12 : 13,
    loss,
    saved: base - loss,
  };
}
export function challenge(g) {
  const tasks = [
    ["今年完成一次进修", g.studied],
    ["留足 3 个月应急金", g.safe >= 3 * monthlyCost(g)],
    ["完成两次副业", g.worked === 2],
    ["保持至少 4 点精力", g.energy >= 4],
    ["年分成达 4,500 元", sideIncome(g) >= 4500],
    ["配置两种各满 1 万的资产", g.hold.filter((v) => v >= 10000).length >= 2],
    ["带着保障过年", g.cover > 0],
    ["留足 6 个月应急金", g.safe >= monthlyCost(g) * 6],
    ["配置三种各满 5 万的资产", g.hold.filter((v) => v >= 50000).length >= 3],
    [
      "为复利再投资 3 万",
      sum(g.hold) - sum(g.history.slice(-1)[0]?.hold || []) >= 30000,
    ],
    ["没有负债且精力满格", !obligations(g) && g.energy === cap(g)],
    ["被动收入覆盖一半生活费", forecast(g).passive >= monthlyCost(g) * 6],
  ];
  const [title, done] =
    tasks[
      [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 6, 2, 8, 3, 11, 9, 8, 10, 7, 11][
        g.year - 1
      ]
    ];
  return { title, done, bonus: done ? 3000 : 0 };
}

export function decide(g, selection) {
  const { n, reason, title, cost, detail, stars } = plan(g, selection);
  if (reason) throw Error(reason);
  const line = [
    title,
    detail,
    cost ? "现金 " + sign(-cost) : "",
    stars ? "回忆星 +" + stars : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    ...(selection.kind === "buy" && g.choice === null
      ? adaptCards(n, true)
      : n),
    decision: line,
    logs: [...g.logs, line],
  };
}
