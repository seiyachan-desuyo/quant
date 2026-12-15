import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  apply,
  closeYear,
  next,
  forecast,
  facts,
  market,
  total,
  score,
  sum,
  options,
  jobs,
  limit,
} from "../src/game.mjs";
function rng(seed) {
  return () => (seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32;
}
test("事件必须处理一次，单次学习和 4 点行动上限生效", () => {
  let g = start(0);
  assert.throws(() => closeYear(g));
  g = apply(g, "event");
  assert.throws(() => apply(g, "event"));
  g = apply(g, 0);
  assert.throws(() => apply(g, 0));
  g = apply(apply(apply(g, 1), 5), 1);
  assert.equal(g.ap, 0);
  assert.throws(() => apply(g, 4));
  assert.throws(() => next(g));
  assert.throws(() => closeYear(closeYear(g)));
});
test("应急金、还本、买卖不凭空增加净资产", () => {
  let g = start(0),
    net = total(g);
  for (const id of ["safe", 2, 3]) {
    g = apply(g, id, { amount: 1000 });
    assert.equal(total(g), net);
  }
  for (const amount of [-1, 0, 0.5, NaN, 200000])
    assert.throws(() => apply(g, 2, { amount }));
  g = apply(g, 2, { idx: 3, amount: 900 });
  g = apply(g, 2, { idx: 3, amount: 900, sell: true });
  assert.equal(g.ap, 2);
  assert.equal(total(g), net - 90);
});
test("维修减免与保险叠加，保障三年，透支先扣应急金", () => {
  let g = start(0);
  g.order[0] = 3;
  g = apply(g, 4);
  assert.equal(options(g)[0].cash, -2000);
  g = apply(g, "event");
  g.cash = -50000;
  g.safe = 10000;
  let n = closeYear(g);
  assert.equal(n.safe, 0);
  assert.equal(n.cash, 0);
  assert.equal(n.history[0].loan, 40000 - forecast(g).flow);
  g = next(n);
  for (let i = 0; i < 2; i++) g = next(closeYear(apply(g, "event")));
  assert.equal(g.cover, 0);
});
test("过劳、分红与三年平均 FI", () => {
  let g = { ...start(3), energy: 0, hold: [0, 0, 0, 1000000] };
  g = next(closeYear(apply(g, "event")));
  assert.equal(g.ap, 3);
  assert.equal(g.history[0].passive, 70000);
  g.hold = [0, 0, 0, 0];
  for (let i = 0; i < 2; i++) g = next(closeYear(apply(g, "event")));
  g.rent = 0;
  g.history.slice(-2).forEach((h) => (h.passive = 0));
  assert.equal(forecast(g).fi, 0);
});
function play(job, seed, style) {
  let g = start(job, rng(seed));
  assert.equal(new Set(g.order).size, 20);
  for (let i = 1; i <= 20; i++) {
    assert.equal(g.year, i);
    assert.equal(market(g).i, Math.floor((i - 1) / 5));
    g = apply(g, "event", {
      idx: i === 1 ? 0 : i === 5 ? 1 : i === 15 && g.cash < 58000 ? 1 : 0,
    });
    if (style) {
      if (!facts(g).info[0][2]) g = apply(g, 0);
      if (g.energy < 3) g = apply(g, 5);
      if (g.energy > 2) g = apply(g, 1);
      if (g.ap > 1 && g.debt && g.cash > 5000)
        g = apply(g, 3, { amount: Math.min(g.cash - 5000, g.debt) });
      if (g.ap > 0 && g.cash > 5000) {
        const idx = style === 1 ? 0 : style === 2 ? 1 : 3;
        const amount = Math.min(g.cash - 5000, limit(g, idx, false));
        if (amount) g = apply(g, 2, { idx, amount });
        if (g.cash > 5000) g = apply(g, 2, { idx: 1, amount: g.cash - 5000 });
      }
    }
    let n = closeYear(g);
    let h = n.history.at(-1);
    assert.equal(
      h.net,
      total(g) +
        h.flow +
        h.principal +
        h.due +
        sum(h.price) +
        h.task.bonus -
        (h.accident?.loss || 0),
    );
    assert.ok(n.cash >= 0 && n.safe >= 0 && n.debt >= 0);
    g = next(n);
  }
  assert.equal(g.phase, "end");
  assert.equal(g.history.length, 20);
  const { points } = score(g);
  assert.ok(points >= 0 && points <= 100);
  return g.history.at(-1).fi;
}
test("十二职业，四种策略各 50 局，逐年核对账目", () => {
  for (const job of jobs) {
    const means = [0, 1, 2, 3].map((style) =>
      Math.round(
        sum(Array.from({ length: 50 }, (_, s) => play(job.job, s, style))) / 50,
      ),
    );
    console.log(job.name, "平均 FI（无行动、存款、债基、小店搭配债基）", means);
    assert.ok(means[3] > means[0]);
  }
});

test("小店上限随技能提升，年末意外和保障计入实际现金", () => {
  let g = { ...start(0), cash: 500000 };
  assert.equal(limit(g, 3, false), 200000);
  assert.throws(() => apply(g, 2, { amount: 200001, idx: 3 }));
  g = apply(g, 0);
  assert.equal(limit(g, 3, false), 300000);
  g = next(closeYear(apply(g, "event")));
  g.order[1] = 1;
  g.luck[1].risk = 0.16;
  g = apply(g, "event", { idx: 1 });
  const bare = closeYear(g);
  const covered = closeYear(apply(g, 4));
  assert.equal(bare.history[1].accident.loss, 8000);
  assert.equal(covered.history[1].accident.loss, 4000);
  assert.equal(covered.cash, bare.cash - 5000 + 4000);
});

test("二十年内事件不重复，跨年存档可以恢复相同结果", () => {
  let g = start(2, rng(42));
  for (let year = 1; year <= 20; year++) {
    g = apply(g, "event", { idx: year % 2 });
    const saved = JSON.parse(JSON.stringify(g));
    assert.deepEqual(closeYear(saved), closeYear(g));
    g = next(closeYear(saved));
  }
  assert.equal(new Set(g.order).size, 20);
});

import { deck, city } from "../src/events.mjs";
import { refreshDeck, obligations } from "../src/game.mjs";
test("旧档保留当年与历史，未开始年份加入新卡，所有 52 张都可抽到", () => {
  const seen = new Set();
  for (let seed = 1; seed <= 500; seed++) {
    const g = start(1, rng(seed));
    g.order.forEach((i) => seen.add(i));
    assert.equal(g.order.filter((i) => deck[i].verify).length, 3);
    assert.equal(deck[g.order[1]], city[0]);
    assert.ok(g.order.slice(10, 14).includes(deck.indexOf(city[1])));
    const old = {
      ...g,
      year: 1 + (seed % 20),
      deckVersion: undefined,
      order: [
        0, 1, 2, 3, 24, 4, 5, 6, 7, 25, 8, 9, 10, 11, 26, 12, 13, 14, 15, 27,
      ],
    };
    const upgraded = refreshDeck(old);
    assert.deepEqual(
      upgraded.order.slice(0, old.year),
      old.order.slice(0, old.year),
    );
    assert.equal(new Set(upgraded.order).size, 20);
    assert.deepEqual(refreshDeck(upgraded), upgraded);
  }
  assert.equal(seen.size, 52);
});
test("花呗分期计入负债和FI分母，到期只扣一次", () => {
  let g = next(closeYear(apply(start(0), "event")));
  g.cash = 50000;
  const full = apply(g, "event");
  const split = apply(g, "event", { idx: 1 });
  assert.equal(full.cash, 42800);
  assert.equal(split.cash, 50000);
  assert.equal(obligations(split) - obligations(full), 7440);
  assert.equal(forecast(split).bills - forecast(full).bills, 7440);
  assert.equal(total(split) - total(full), -240);
  assert.equal(closeYear(full).cash - closeYear(split).cash, 240);
  assert.equal(closeYear(split).due, 0);
  assert.equal(next(closeYear(split)).due, 0);
});
test("裁员按空窗月数停薪，补偿一次到账，次年恢复全年工资", () => {
  const g = start(0);
  g.order[0] = deck.indexOf(city[1]);
  const n = apply(g, "event", { idx: 1 });
  assert.equal(n.cash, g.cash + 18000);
  assert.equal(forecast(n).active, (g.pay + 400) * 8);
  assert.equal(forecast(next(closeYear(n))).active, (g.pay + 400) * 12);
});

import { decide, current, income } from "../src/game.mjs";
import { homeDebt, homeValue, mortgage, family, places } from "../src/life.mjs";

test("彩礼、嫁妆和婚宴一次入账，伴侣贡献从当年持续，不算分红", () => {
  const g = { ...start(0), cash: 140000 };
  const n = decide(g, { kind: "marry", gift: 2, wedding: 1 });
  assert.equal(n.cash, g.cash - 58800 + 38800 - 24000);
  assert.equal(n.ap, g.ap);
  assert.equal(forecast(n).flow - forecast(g).flow, 9600);
  assert.equal(forecast(n).passive, forecast(g).passive);
  assert.throws(() => decide(n, { kind: "rent" }));
  const a = next(closeYear(apply(n, "event")));
  assert.equal(forecast(a).household.partner, 50400);
  assert.throws(() => decide(a, { kind: "marry" }));
  assert.throws(() => decide(start(3), { kind: "marry", wedding: 2 }));
});

test("首付不凭空增减净资产，住房交易费、提前还款、出售准确计入", () => {
  for (let area = 0; area < 3; area++)
    for (const down of [20, 40, 100]) {
      const g = { ...start(0), cash: 3200000 };
      const p = places[area].price,
        n = decide(g, { kind: "buy", area, down });
      assert.equal(total(n), total(g) - p * 0.02);
      assert.equal(n.cash, g.cash - (p * down) / 100 - p * 0.02);
      assert.equal(homeDebt(n), (p * (100 - down)) / 100);
      assert.equal(income(n) - income(g), places[area].pay);
      assert.equal(family(n).monthly, g.cost - 1900 + places[area].running);
      const a = next(closeYear(apply(n, "event")));
      const b = decide(a, { kind: "sell" });
      assert.equal(total(b), total(a) - Math.round(homeValue(a) * 0.03));
      assert.equal(homeDebt(b), 0);
      if (down < 100) {
        const c = decide(a, { kind: "prepay", amount: 10000 });
        assert.equal(total(c), total(a));
        assert.ok(forecast(c).mortgage.payment < forecast(a).mortgage.payment);
        assert.equal(
          forecast(decide(a, { kind: "prepay", amount: homeDebt(a) })).mortgage
            .payment,
          0,
        );
      }
    }
  assert.throws(() => decide(start(2), { kind: "buy" }));
});

test("从婴儿到大学分阶段付费，照护方案与停薪贯通，保留其他年度事件", () => {
  let g = decide(start(1), { kind: "baby", care: 0 });
  assert.equal(forecast(g).paidMonths, 10);
  assert.equal(family(g).raising, 1800);
  const alt = decide(start(1), { kind: "baby", care: 1 });
  assert.equal(forecast(alt).paidMonths, 12);
  assert.equal(family(alt).raising, 4200);
  g = next(closeYear(apply(g, "event")));
  g = decide(g, { kind: "care", care: 1 });
  assert.equal(family(g).raising, 4200);
  assert.equal(current(g), city[0]);
  for (let y = 2; y <= 20; y++) {
    const age = y - 1;
    assert.equal(
      family(g).raising,
      age < 3
        ? 4200
        : age < 6
          ? 2700
          : age < 12
            ? 1900
            : age < 18
              ? 2600
              : 3500,
    );
    if (age >= 3) assert.throws(() => decide(g, { kind: "care", care: 0 }));
    assert.throws(() => decide(g, { kind: "baby" }));
    g = next(closeYear(apply(g, "event")));
  }
  assert.equal(new Set(g.order).size, 20);
  assert.ok(g.order.some((id) => id >= 58));
});

test("三地房贷按期清零，家庭账本 20 年逐年对账、存读档一致", () => {
  for (let i = 0; i < 120; i++) {
    let g = decide(
      { ...start(i % 6, rng(i)), cash: 900000 },
      { kind: "buy", area: i % 3, down: i % 2 ? 20 : 40 },
    );
    const principal = homeDebt(g);
    let paid = 0;
    for (let y = 1; y <= 20; y++) {
      if (y === 2)
        g = decide(g, { kind: "marry", gift: i % 3, wedding: i % 3 });
      if (y === 3) g = decide(g, { kind: "baby", care: i % 2 });
      assert.ok(![1, 15, 24, 38].includes(g.order[y - 1]));
      g = apply(g, "event", { idx: i % 2 });
      const n = closeYear(g),
        h = n.history.at(-1);
      paid += h.mortgage.repaid;
      assert.equal(
        h.net,
        total(g) +
          h.flow +
          h.principal +
          h.due +
          h.mortgage.repaid +
          h.homeChange +
          sum(h.price) +
          h.task.bonus -
          (h.accident?.loss || 0),
      );
      assert.equal(n.house.months, 240 - 12 * y);
      assert.equal(h.debt, obligations(n));
      if (i < 2) assert.deepEqual(n, closeYear(JSON.parse(JSON.stringify(g))));
      g = next(n);
    }
    assert.equal(homeDebt(g), 0);
    assert.equal(principal, paid);
    assert.equal(new Set(g.order).size, 20);
  }
});

import { count, mini } from "../src/extra.mjs";
import { drawRoles, products } from "../src/game.mjs";
test("每局 60 件事，抽卡不重复，职业特性和每年两次短选择", () => {
  for (const j of jobs) {
    assert.equal(new Set(drawRoles()).size, 3);
    let g = start(j.job, rng(9 + j.job));
    const ids = new Set();
    for (let i = 1; i <= 20; i++) {
      g = apply(g, "event");
      for (let k = 0; k < 2; k++) {
        const event = mini(g);
        ids.add(event.title);
        const idx = event.options.length === 3 && g.energy >= 2 ? 2 : 0;
        const after = apply(g, "mini", { idx });
        assert.deepEqual(after, apply(g, "mini", { idx }));
        g = after;
      }
      assert.equal(count(g), 3);
      assert.throws(() => apply(g, "mini"));
      g = next(closeYear(g));
    }
    assert.equal(ids.size, 40);
  }
});
test("部分卖出按比例释放成本，卖出费与分红独立核算", () => {
  for (let idx = 0; idx < products.length; idx++) {
    let g = start(0, rng(123));
    g = apply(g, 2, { idx, amount: 10000 });
    g = next(closeYear(apply(g, "event")));
    const value = g.hold[idx],
      income = g.dividends[idx];
    g = apply(g, 2, { idx, amount: value / 2, sell: true });
    assert.equal(g.basis[idx], 5000);
    assert.equal(g.dividends[idx], income);
    g = apply(g, 2, { idx, amount: g.hold[idx], sell: true });
    assert.equal(g.basis[idx], 0);
    assert.equal(
      g.realized[idx],
      value -
        10000 -
        2 * Math.round((value / 2) * [0, 0.01, 0.01, 0.1, 0.01, 0.01][idx]),
    );
  }
});
