import { useState } from "react";
import { Button } from "animal-island-ui";
import { HeartHandshake, House, Baby, ArrowRight, Check } from "lucide-react";
import { money, sign, forecast, total } from "./game.mjs";
import {
  plan,
  places,
  weddings,
  gifts,
  carePlans,
  housePrice,
  lifeStatus,
  rentSaving,
  homeDebt,
  mortgage,
} from "./life.mjs";

function Choices({ labels, selected, choose }) {
  return (
    <div className="choices">
      {labels.map(([name, description], i) => (
        <button
          key={i}
          onClick={() => choose(i)}
          aria-pressed={i === selected}
          className={selected === i ? "chosen" : ""}
        >
          <b>{name}</b>
          {description && <small>{description}</small>}
        </button>
      ))}
    </div>
  );
}
function Delta({ name, before, after, pct = false }) {
  const fmt = (n) => (pct ? n + "%" : money(n));
  return (
    <div>
      <small>{name}</small>
      <b>{fmt(before)}</b>
      <ArrowRight size={14} />
      <strong
        className={after === before ? "" : after > before ? "green" : "red"}
      >
        {fmt(after)}
      </strong>
    </div>
  );
}
export default function Planner({ g, save, close }) {
  const [tab, change] = useState(g.house ? 1 : g.child ? 2 : 0);
  const [wedding, setWedding] = useState(0),
    [gift, setGift] = useState(0),
    [area, setArea] = useState(0),
    [down, setDown] = useState(20),
    [care, setCare] = useState(g.child ? 1 - g.child.care : 0);
  const [amount, input] = useState(""),
    [kind, setKind] = useState("");
  const h = g.house,
    f = forecast(g),
    fam = f.household;
  const selection = {
    kind,
    area,
    down,
    wedding,
    gift,
    care,
    amount: Number(amount),
  };
  const value = housePrice(g, area),
    deposit = Math.round((value * down) / 100);
  const pm = mortgage({ balance: value - deposit, months: 240 }).payment;
  const tabs = [
    ["婚姻", HeartHandshake],
    ["住房", House],
    ["育儿", Baby],
  ];
  const pick = (id, label) => (
    <button
      className={kind === id ? "chosen" : ""}
      onClick={() => setKind(id)}
      aria-pressed={kind === id}
    >
      {kind === id && <Check size={16} />}
      {label}
    </button>
  );
  let preview, error;
  if (kind) {
    try {
      preview = plan(g, selection);
    } catch (e) {
      error = e.message;
    }
  }
  const after = preview && forecast(preview.n);
  return (
    <div className="planner">
      <div className="lifeHead">
        <b>{lifeStatus(g)}</b>
        <small>
          {g.planned ? "本年已安排 · 明年可再选" : "每年任选一件 · 不耗行动点"}
        </small>
      </div>
      <nav>
        {tabs.map(([name, Icon], i) => (
          <button
            key={i}
            className={tab === i ? "active" : ""}
            onClick={() => {
              change(i);
              setKind("");
            }}
          >
            <Icon size={20} />
            {name}
          </button>
        ))}
      </nav>
      {tab === 0 &&
        (g.married ? (
          <>
            <h3>第 {g.married.year} 年，成为一家人</h3>
            <p>
              {weddings[g.married.wedding][0]} · {gifts[g.married.gift][0]}
              。每月伴侣拿出 ¥4,200 分担家用，家庭生活费增加
              ¥3,400。伴侣的劳动收入不计入 FI。
            </p>
          </>
        ) : (
          <>
            <h3>两个人，怎么过日子？</h3>
            <p>
              婚后按家庭记账。伴侣每月贡献 ¥4,200，生活费每月多
              ¥3,400。双方可以商量礼金和婚礼规模。
            </p>
            <div className="either">
              {pick("single", "暂不结婚")}
              {pick("marry", "筹备婚礼")}
            </div>
            {kind === "marry" && (
              <>
                <h4>婚礼预算</h4>
                <Choices
                  labels={weddings.map(([name, v]) => [name, money(v)])}
                  selected={wedding}
                  choose={setWedding}
                />
                <h4>
                  礼金安排 <small>彩礼付出 / 嫁妆带入</small>
                </h4>
                <Choices
                  labels={gifts.map(([name, out, back]) => [
                    name,
                    money(out) + " / " + money(back),
                  ])}
                  selected={gift}
                  choose={setGift}
                />
                <small>
                  仅模拟一种协商结果，嫁妆计入家庭账户，双方都可选择零礼金。
                </small>
              </>
            )}
          </>
        ))}
      {tab === 1 &&
        (!h ? (
          <>
            <h3>把家安在哪里？</h3>
            <p>
              生活费中已含每月 {money(rentSaving(g))}{" "}
              租金。买房后扣除租金，改付月供、物业和通勤费。房价随五年周期涨跌，升值不会直接增加
              FI。
            </p>
            <div className="either">
              {pick("rent", "继续租房")}
              {pick("buy", "挑选住房")}
            </div>
            {kind === "buy" && (
              <>
                <h4>区域与总价</h4>
                <Choices
                  labels={places.map((a, i) => [
                    a.name,
                    money(housePrice(g, i)),
                  ])}
                  selected={area}
                  choose={setArea}
                />
                <small>
                  {places[area].note} · 每月物业与通勤{" "}
                  {money(places[area].running)}
                </small>
                <h4>
                  付款方式 <small>模拟固定年利率 3.6% · 20 年等额本息</small>
                </h4>
                <Choices
                  labels={[20, 40, 100].map((p) => [
                    p === 100 ? "全款" : "首付 " + p + "%",
                    money(Math.round((value * p) / 100)),
                  ])}
                  selected={[20, 40, 100].indexOf(down)}
                  choose={(i) => setDown([20, 40, 100][i])}
                />
                <small>
                  另付 2% 杂费 {money(Math.round(value * 0.02))} · 贷款{" "}
                  {money(value - deposit)} · 月供约 {money(pm)}
                </small>
              </>
            )}
          </>
        ) : (
          <>
            <h3>
              {places[h.area].name} · 第 {h.year} 年购入
            </h3>
            <p>
              市值 {money(h.value)} · 房贷余额 {money(h.balance)}
              <br />
              剩余 {h.months} 个月 · 月供约 {money(f.mortgage.payment)}
              。本年还本 {money(f.mortgage.repaid)}，付息{" "}
              {money(f.mortgage.finance)}。
            </p>
            <div className="either">
              {h.balance > 0 && pick("prepay", "提前还房贷")}
              {pick("sell", "出售并租房")}
            </div>
            {kind === "prepay" && (
              <>
                <div className="prepay">
                  <input
                    aria-label="提前还房贷金额"
                    inputMode="numeric"
                    value={amount}
                    placeholder="还款金额（元）"
                    onChange={(e) =>
                      input(e.target.value.replace(/\D/g, "").slice(0, 9))
                    }
                  />
                  <button
                    onClick={() =>
                      input(String(Math.max(0, Math.min(homeDebt(g), g.cash))))
                    }
                  >
                    最大
                  </button>
                </div>
                <small>
                  保持期限，按剩余本金重算月供
                  {after ? " · 还款后约 " + money(after.mortgage.payment) : ""}
                </small>
              </>
            )}
            {kind === "sell" && (
              <p>
                按当前市值出售，扣 3%
                交易费和房贷余额。回到租房状态，恢复原工作地薪资。
              </p>
            )}
          </>
        ))}
      {tab === 2 && (
        <>
          {g.child ? (
            <>
              <h3>
                孩子 {fam.age} 岁 · {fam.stage}
              </h3>
              <p>
                本年每月育儿支出 {money(fam.raising)}。
                {fam.age < 3
                  ? "目前由家庭选择" + carePlans[g.child.care][0] + "。"
                  : ""}
              </p>
              {fam.age < 3 && (
                <div className="either">
                  {pick("care", "改为" + carePlans[care][0])}
                </div>
              )}
            </>
          ) : (
            <>
              <h3>家里要添新成员吗？</h3>
              <p>
                迎接孩子需要一次性准备
                ¥12,000。可以选择暂不生育，未来再决定。单身也能独立承担养育开销。
              </p>
              <div className="either">
                {pick("wait", "暂不生育")}
                {pick("baby", "迎接孩子")}
              </div>
              {kind === "baby" && (
                <>
                  <h4>头三年怎么照顾？</h4>
                  <Choices
                    selected={care}
                    choose={setCare}
                    labels={[
                      ["亲自照料", "每月 ¥1,800 · 首年停薪 2 个月"],
                      ["请人照料", "每月 ¥4,200 · 正常领薪"],
                    ]}
                  />
                </>
              )}
            </>
          )}
          <div className="stages">
            {[
              [
                "0–2 岁",
                1800 +
                  carePlans[
                    g.child && kind !== "care" ? g.child.care : care
                  ][1],
              ],
              ["3–5 岁", 2700],
              ["6–11 岁", 1900],
              ["12–17 岁", 2600],
              ["18 岁起", 3500],
            ].map(([age, price], i) => (
              <div
                key={age}
                className={
                  fam.stage === ["婴幼儿", "幼儿园", "小学", "中学", "大学"][i]
                    ? "green"
                    : ""
                }
              >
                {age}
                <b>{money(price)}</b>
              </div>
            ))}
          </div>
          <small>
            每月预算从 3 岁起随成长阶段自动调整，本局最多养育一个孩子。
          </small>
        </>
      )}
      {error && <p className="red">{error}</p>}
      {preview && (
        <>
          <div className="impact">
            <div className="line">
              <b>{preview.title}</b>
              <b>
                {preview.cost ? "即时 " + sign(-preview.cost) : "无一次性花费"}
                {preview.stars ? " · ★+" + preview.stars : ""}
              </b>
            </div>
            <div className="deltas">
              <Delta name="可用现金" before={g.cash} after={preview.n.cash} />
              <Delta name="净资产" before={total(g)} after={total(preview.n)} />
              <Delta name="预计年净现金流" before={f.flow} after={after.flow} />
              <Delta name="预计 FI" before={f.fi} after={after.fi} pct />
            </div>
            {preview.reason === "现金不足" ? (
              <small className="red">
                还差 {money(-preview.n.cash)}，可先存钱或从应急金转出。
              </small>
            ) : after.flow < 0 ? (
              <small className="red">经常性收支有缺口，请留意年末现金。</small>
            ) : null}
          </div>
          <Button
            block
            type="primary"
            size="large"
            disabled={!!preview.reason}
            onClick={() => save(selection)}
          >
            {preview.reason || "确认安排"}
          </Button>
        </>
      )}
      {!kind && (
        <Button block onClick={close}>
          先回去想想
        </Button>
      )}
    </div>
  );
}
