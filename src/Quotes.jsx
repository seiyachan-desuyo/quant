import { useState } from "react";
import { ranges, sign, money, products } from "./game.mjs";
function series(g, id) {
  let close = 100;
  const rows = [];
  for (let year = -4; year < g.year; year++) {
    const i = Math.max(1, year);
    const [lo, hi] = ranges({
      year: year <= 0 ? [16, 6, 11, 1, 16][year + 4] : i,
    })[id];
    const rnd =
      year > 0
        ? g.luck[i - 1].roll[id]
        : Math.abs(Math.sin((year - 8) * 97 + id * 11) * 4571) % 1;
    const rate = lo + Math.floor((hi - lo + 1) * rnd);
    const open = close;
    close = open * (1 + rate / 100);
    const wick = open * (hi - lo) * 0.003;
    rows.push({
      year,
      open,
      close,
      high: Math.max(open, close) + wick * rnd,
      low: Math.min(open, close) - wick * (1 - rnd),
      rate,
    });
  }
  return rows.slice(-12);
}
export default function Quotes({ g, id }) {
  const [pick, select] = useState(null);
  const data = series(g, id),
    row = data[pick] || data.slice(-1)[0];
  const min = Math.min(...data.map((r) => r.low)),
    max = Math.max(...data.map((r) => r.high));
  const y = (v) => (max === min ? 48 : 85 - ((v - min) * 78) / (max - min));
  const avg = data.reduce((s, r) => s + r.rate, 0) / data.length;
  const vol = Math.sqrt(
    data.reduce((s, r) => s + (r.rate - avg) ** 2, 0) / data.length,
  );
  const pnl = g.hold[id] - g.basis[id];
  return (
    <div className="quotes">
      <div className="quoteNums">
        {[
          ["剩余本金", money(g.basis[id])],
          ["当前市值", money(g.hold[id])],
          ["持仓盈亏", sign(pnl)],
          [
            "持仓涨跌",
            g.basis[id] ? ((100 * pnl) / g.basis[id]).toFixed(1) + "%" : "—",
          ],
        ].map(([k, v]) => (
          <div key={k}>
            {k}
            <b>{v}</b>
          </div>
        ))}
      </div>
      <div className="line">
        <b>{products[id]} · 模拟年 K</b>
        <span>年波动率 {vol.toFixed(1)}%</span>
      </div>
      <svg
        viewBox="0 0 480 108"
        aria-label="模拟历史行情"
        onPointerLeave={() => select(null)}
      >
        {[8, 47, 86].map((a) => (
          <path
            key={a}
            d={"M0 " + a + "H480"}
            stroke="#dfd6bd"
            strokeDasharray="4 4"
          />
        ))}
        {data.map((r, i) => {
          const w = 480 / data.length,
            x = w * (i + 0.5),
            c = r.rate > 0 ? "#e56852" : r.rate < 0 ? "#16a48b" : "#9a8d78";
          return (
            <g
              key={i}
              onPointerEnter={() => select(i)}
              onClick={() => select(i)}
            >
              <rect
                x={x - w / 2}
                width={w}
                height="108"
                fill={r === row ? "#ffe7aa" : "transparent"}
              />
              <path d={"M" + x + " " + y(r.high) + "V" + y(r.low)} stroke={c} />
              <rect
                x={x - 9}
                y={y(Math.max(r.open, r.close))}
                width="18"
                height={Math.max(2, Math.abs(y(r.open) - y(r.close)))}
                fill={c}
                rx="2"
              />
              <text
                x={x}
                y="104"
                fontSize="12"
                fill="#846749"
                textAnchor="middle"
              >
                {r.year <= 0 ? "前" + (1 - r.year) : r.year + "年"}
              </text>
            </g>
          );
        })}
      </svg>
      <small>
        开 {row.open.toFixed(1)}　高 {row.high.toFixed(1)}　低{" "}
        {row.low.toFixed(1)}　收 {row.close.toFixed(1)}　{row.rate}%
      </small>
      <small>
        已实现 {sign(g.realized[id])} · 累计派息 {money(g.dividends[id])}
      </small>
      <details>
        <summary>怎么看年 K 和收益？</summary>
        <p>
          红涨绿跌，点柱查看模拟净值。前 1 至前 5
          为开局前行情，最高最低为示意，年收盘依结算涨跌计算。波动率为图中各年涨跌幅的标准差。本金按平均成本结转，持仓盈亏不含已卖出的收益和现金分红。
          {g.legacy ? "旧档按升级时市值作为起始成本。" : ""}
        </p>
      </details>
    </div>
  );
}
