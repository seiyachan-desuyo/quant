// All prices and household budgets are fictional game parameters, in yuan.
export const places = [
  {
    name: "家乡小城",
    price: 360000,
    running: 480,
    pay: -1200,
    trend: [1, 0, -4, 1],
    note: "房价低，回乡工作月薪少 1,200 元",
  },
  {
    name: "近郊新城",
    price: 820000,
    running: 1150,
    pay: 0,
    trend: [4, 1, -6, 3],
    note: "保留原工作，通勤和物业开销较高",
  },
  {
    name: "市中心",
    price: 1680000,
    running: 890,
    pay: 600,
    trend: [6, 2, -5, 4],
    note: "工作机会多，月薪多 600 元，首付高",
  },
];
export const gifts = [
  ["不收不付", 0, 0],
  ["小额礼金", 18800, 10000],
  ["传统礼金", 58800, 38800],
];
export const weddings = [
  ["旅行登记", 3000, 2],
  ["亲友家宴", 24000, 3],
  ["热闹婚宴", 68000, 5],
];
export const carePlans = [
  ["亲自照料", 0, 2],
  ["请人照料", 2400, 0],
];
export const housingPay = (g) => places[g.house?.area]?.pay || 0;
export const childAge = (g) => (g.child ? g.year - g.child.year : null);
export const homeDebt = (g) => g.house?.balance || 0;
export const homeValue = (g) => g.house?.value || 0;
export const rentSaving = (g) =>
  Math.min(
    g.cost - 2000,
    Math.round(
      ([1900, 1900, 3500, 1700, 2500, 1800, 2100, 3800, 2500, 2100, 1700, 2200][
        g.job
      ] *
        g.cost) /
        [
          5650, 5700, 10500, 4900, 7300, 5200, 6200, 10900, 7100, 5900, 5100,
          6200,
        ][g.job],
    ),
  );
export function family(g) {
  const age = childAge(g);
  const stage =
    age === null
      ? ""
      : age < 3
        ? "婴幼儿"
        : age < 6
          ? "幼儿园"
          : age < 12
            ? "小学"
            : age < 18
              ? "中学"
              : "大学";
  const raising =
    age === null
      ? 0
      : age < 3
        ? 1800 + carePlans[g.child.care][1]
        : age < 6
          ? 2700
          : age < 12
            ? 1900
            : age < 18
              ? 2600
              : 3500;
  const partner = g.married ? 4200 * 12 : 0;
  const living = g.married ? 3400 : 0;
  const housing = g.house ? places[g.house.area].running - rentSaving(g) : 0;
  const lostMonths = age === 0 ? carePlans[g.child.care][2] : 0;
  const monthly = g.cost + housing + living + raising;
  return { stage, raising, living, partner, housing, lostMonths, monthly, age };
}
export const monthlyCost = (g) => family(g).monthly;
export function housePrice(g, area) {
  let price = places[area].price;
  for (let y = 1; y < g.year; y++) price = nextValue(price, area, y);
  return price;
}
export function nextValue(value, area, year) {
  return Math.round(
    (value * (100 + places[area].trend[Math.floor((year - 1) / 5)])) / 100,
  );
}
const rate = 0.036 / 12;
export function mortgage(house) {
  let balance = house?.balance || 0;
  const start = balance,
    months = house?.months || 0;
  const payment = start
    ? Math.round((start * rate) / (1 - (1 + rate) ** -months))
    : 0;
  let finance = 0;
  for (let i = 0; i < 12 && balance > 0; i++) {
    const interest = Math.round(balance * rate);
    finance += interest;
    balance -=
      months - i === 1 ? balance : Math.min(balance, payment - interest);
  }
  return { payment, finance, repaid: start - balance, balance };
}
export function settleHouse(g) {
  if (!g.house) return null;
  const { balance } = mortgage(g.house);
  return {
    ...g.house,
    balance,
    months: balance ? g.house.months - 12 : 0,
    value: nextValue(g.house.value, g.house.area, g.year),
  };
}
export function lifeStatus(g) {
  return [
    g.married ? "已婚" : "单身",
    g.house ? places[g.house.area].name : "租房",
    g.child ? "孩子 " + childAge(g) + " 岁" : g.noChild ? "暂不育儿" : "无孩",
  ].join(" · ");
}
export function plan(
  g,
  { kind, area = 0, down = 20, wedding = 0, gift = 0, care = 0, amount = 0 },
) {
  const n = { ...g, planned: true };
  let title,
    cost = 0,
    stars = 0,
    detail = "";
  switch (kind) {
    case "single":
      if (g.married) throw Error("已经结婚");
      title = "暂不结婚";
      break;
    case "marry": {
      if (g.married || !weddings[wedding] || !gifts[gift])
        throw Error("婚礼方案无效");
      const [, banquet, joy] = weddings[wedding],
        [, out, back] = gifts[gift];
      title = "结婚 · " + weddings[wedding][0];
      detail = "彩礼 " + out + "，嫁妆 " + back + "，婚礼 " + banquet;
      cost = out + banquet - back;
      stars = joy;
      n.married = { year: g.year, gift, wedding };
      break;
    }
    case "rent":
      if (g.house) throw Error("请先出售住房");
      title = "继续租房";
      break;
    case "buy": {
      if (g.house || !places[area] || ![20, 40, 100].includes(down))
        throw Error("购房方案无效");
      const value = housePrice(g, area),
        deposit = Math.round((value * down) / 100),
        fees = Math.round(value * 0.02);
      n.house = {
        area,
        value,
        balance: value - deposit,
        months: down === 100 ? 0 : 240,
        year: g.year,
      };
      title = "买房 · " + places[area].name;
      detail = "首付 " + deposit + "，购房杂费 " + fees;
      cost = deposit + fees;
      stars = 1;
      break;
    }
    case "sell": {
      if (!g.house) throw Error("暂无住房");
      title = "卖房 · " + places[g.house.area].name;
      const fees = Math.round(g.house.value * 0.03);
      cost = g.house.balance + fees - g.house.value;
      detail = "还清房贷 " + g.house.balance + "，交易费 " + fees;
      n.house = null;
      break;
    }
    case "prepay": {
      if (!Number.isSafeInteger(amount) || amount <= 0 || amount > homeDebt(g))
        throw Error("还款额须在剩余房贷范围内");
      title = "提前偿还房贷";
      cost = amount;
      n.house = {
        ...g.house,
        balance: homeDebt(g) - amount,
        months: amount === homeDebt(g) ? 0 : g.house.months,
      };
      break;
    }
    case "wait":
      if (g.child) throw Error("已有孩子");
      title = "暂不生育";
      n.noChild = true;
      break;
    case "baby": {
      if (g.child || !carePlans[care]) throw Error("育儿方案无效");
      title = "迎接孩子 · " + carePlans[care][0];
      n.child = { year: g.year, care };
      n.noChild = false;
      cost = 12000;
      stars = 3;
      break;
    }
    case "care": {
      if (
        !g.child ||
        childAge(g) >= 3 ||
        !carePlans[care] ||
        care === g.child.care
      )
        throw Error("请选择另一种照护方式");
      n.child = { ...g.child, care };
      title = "调整照护 · " + carePlans[care][0];
      break;
    }
    default:
      throw Error("方案无效");
  }
  n.cash -= cost;
  n.joy += stars;
  const reason =
    g.phase !== "plan"
      ? "本年已结算"
      : g.planned
        ? "本年已做规划"
        : cost > 0 && cost > g.cash
          ? "现金不足"
          : "";
  return { n, reason, cost, stars, title, detail };
}
