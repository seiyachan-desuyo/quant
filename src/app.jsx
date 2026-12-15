import { drawRoles, portrait, loanRate } from "./game.mjs";
import { mini, count } from "./extra.mjs";
import Quotes from "./Quotes.jsx";
import Planner from "./Planner.jsx";
import Tour from "./Tour.jsx";
import { lifeStatus, monthlyCost, homeDebt, homeValue } from "./life.mjs";
import { decide } from "./game.mjs";
import { HouseHeart } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Button, Progress, Switch } from "animal-island-ui";
import {
  Settings,
  Volume2,
  VolumeX,
  Play,
  Trophy,
  BookOpen,
  X,
  ChevronLeft,
  ChevronRight,
  Star,
  Home,
  RotateCcw,
  Undo2,
  CircleHelp,
  Sun,
  Heart,
  ArrowRight,
  Check,
  CalendarDays,
  Mail,
  Zap,
  Wallet,
  Leaf,
  Download,
  LockKeyhole,
} from "lucide-react";
import { deck } from "./events.mjs";
import {
  challenge,
  refreshDeck,
  obligations,
  shopLimit,
  limit,
  start,
  jobs,
  market,
  cycles,
  money,
  sign,
  forecast,
  facts,
  actions,
  apply,
  current,
  options,
  changes,
  total,
  cap,
  closeYear,
  next,
  products,
  yields,
  ranges,
  fee,
  sideIncome,
  income,
  sum,
  score,
} from "./game.mjs";
import { buttonSound, note, tune, tracks, unlock, setVolume } from "./audio.mjs";
import {
  saveKey, readContainerSave, writeContainerSave, saveContainerPoster,
} from "./platform.mjs";

const empty = {
  g: null,
  seen: [],
  roles: [],
  badges: [],
  sound: true,
  music: true,
  musicVolume: 40,
  musicMode: -1,
  motion: true,
  best: null,
};
function loadSave(raw) {
  const s = JSON.parse(raw);
  if (s !== null && (typeof s !== "object" || Array.isArray(s))) throw Error("存档格式异常");
  const data = { ...empty, ...s };
  if (s?.musicVolume === undefined && s?.sound) data.music = true;
  if (data.g) data.g = refreshDeck(data.g);
  return data;
}
function readBrowserSave() {
  try {
    return loadSave(localStorage.getItem(saveKey));
  } catch {
    return empty;
  }
}
function CreditLink({ href, children }) {
  if (__MINITOOL__) return <span title={href}>{children}</span>;
  return <a href={href} target="_blank" rel="noreferrer">{children}</a>;
}
function Pic({ i, ...props }) {
  return <img src={art[i]} alt="" draggable="false" {...props} />;
}
function Icon({ label, onClick, children }) {
  return (
    <button className="orb" title={label} aria-label={label} onClick={onClick}>
      {children}
    </button>
  );
}
function Main({ children, ...p }) {
  return (
    <Button size="large" type="primary" block {...p}>
      {children}
    </Button>
  );
}
function Panel({ title, close, children, wide = false }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <div className="line heading">
          <h2>{title}</h2>
          <Icon label="关闭" onClick={close}>
            <X />
          </Icon>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Row({ name, value, cls = "" }) {
  return (
    <div className={"line row " + cls}>
      <span>{name}</span>
      <b>{value}</b>
    </div>
  );
}
function Tip({ children }) {
  return (
    <div className="tip">
      <Leaf size={18} fill="#6ebd86" />
      <span>{children}</span>
    </div>
  );
}
function Bar({ v, max = 100, tone = "mint" }) {
  return (
    <Progress
      percent={Math.min(100, Math.max(0, (v / max) * 100))}
      showInfo={false}
      size="small"
      tone={tone}
    />
  );
}
const badges = [
  ["初次上岛", "完成 20 年", (g) => g.phase === "end"],
  ["无债一身轻", "还清全部贷款", (g) => !obligations(g)],
  [
    "雨天也安心",
    "应急金覆盖 6 个月生活费",
    (g) => g.safe >= monthlyCost(g) * 6,
  ],
  ["睡后收入", "完成 3 次副业", (g) => g.side >= 3],
  ["职业达人", "技能达到 5 级", (g) => g.skill === 5],
  ["满载而归", "净资产突破百万", (g) => total(g) >= 1000000],
  ["尽兴生活", "收集 15 颗回忆星", (g) => g.joy >= 15],
  ["财务自由", "年末 FI 指数达到 100%", (g) => g.history.slice(-1)[0]?.fi >= 100],
  ["多面人生", "体验 6 种职业", (_, s) => s.roles.length >= 6],
  ["见多识广", "遇见 20 个不同事件", (_, s) => s.seen.length >= 20],
];
function App({ initialSave, saveUnavailable = false }) {
  const [s, set] = useState(initialSave),
    [screen, go] = useState("home"),
    [modal, show] = useState(""),
    [toast, say] = useState(""),
    [undo, saveUndo] = useState([]),
    [error, warn] = useState(saveUnavailable),
    [awake, wake] = useState(false);
  const timer = useRef();
  const [cards, draw] = useState(drawRoles);
  const [role, select] = useState(cards[0]);
  function reroll() {
    const next = drawRoles();
    draw(next);
    select(next[0]);
  }
  function newRun() {
    reroll();
    go("select");
  }
  const [reveal, revealing] = useState(false);
  const [tutorial, setTutorial] = useState(0);
  const finishTour = () => {
    setTutorial(null);
    if (count(g) < 3) show("event");
    set({ ...s, taught: true });
  };
  const replay = () => {
    show("");
    setTutorial(0);
  };
  const { g } = s,
    home = screen === "home";
  useEffect(() => {
    if (saveUnavailable) return;
    let active = true;
    const data = JSON.stringify(s);
    if (__MINITOOL__) {
      if (s === initialSave) return;
      writeContainerSave(data).then(
        () => { if (active) warn(false); },
        () => { if (active) warn(true); },
      );
    } else {
      try {
        localStorage.setItem(saveKey, data);
      } catch {
        warn(true);
      }
    }
    return () => { active = false; };
  }, [s, initialSave, saveUnavailable]);
  const autoTrack =
    screen !== "game" ? 0 : g.phase === "end" ? 2 : [1, 0, 2, 1][market(g).i];
  const track = s.musicMode < 0 ? autoTrack : s.musicMode;
  useEffect(() => {
    setVolume(s.musicVolume);
  }, [s.musicVolume, awake]);
  useEffect(() => {
    const sync = () => tune(awake && s.music && !document.hidden ? track : -1);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [awake, s.music, track]);
  useEffect(() => () => tune(-1), []);
  useEffect(() => {
    window.scrollTo(0, 0);
    say("");
  }, [screen]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [g?.year, g?.phase]);
  function flash(msg) {
    clearTimeout(timer.current);
    say(msg);
    timer.current = setTimeout(() => say(""), 2400);
  }
  function commit(n, remember = false) {
    say("");
    let update = { ...s, g: n, roles: [...new Set([...s.roles, n.job])] };
    if (n.choice !== null)
      update.seen = [...new Set([...s.seen, n.order[n.year - 1]])];
    const won = [];
    badges.forEach((badge, i) => {
      if (!s.badges.includes(i) && badge[2](n, update)) won.push(i);
    });
    update.badges = [...s.badges, ...won];
    if (n.phase === "end") update.best = Math.max(s.best || 0, score(n).points);
    if (remember) saveUndo([...undo.slice(-19), g]);
    else saveUndo([]);
    set(update);
    show("");
    if (won.length) {
      flash("解锁成就 · " + won.map((i) => badges[i][0]).join("、"));
      if (s.sound) {
        note(784, 0.24, 0.05, 0.09);
        note(1047, 0.5, 0.05, 0.2);
      }
    } else if (remember) flash(n.logs.slice(-1)[0]);
  }
  function act(id, args) {
    try {
      commit(apply(g, id, args), true);
      if (id === "event" && tutorial === 2) setTutorial(3);
      if (id === "event") {
        revealing(!!current(g).verify);
        show("event");
      }
      if (id === "mini" && count(g) < 2) show("event");
    } catch (e) {
      flash(e.message);
    }
  }
  function begin() {
    setTutorial(s.taught ? null : 0);
    commit(start(role));
    go("game");
  }
  useEffect(() => {
    if (
      screen === "game" &&
      g?.phase === "plan" &&
      tutorial === null &&
      count(g) < 3
    ) {
      revealing(false);
      show("event");
    }
  }, [screen, g?.year, g?.phase]);
  const resume = () => {
    setTutorial(s.taught ? null : 0);
    go("game");
  };
  function endYear() {
    commit(closeYear(g));
    if (s.sound)
      [523, 659, 784].forEach((f, i) => note(f, 0.4, 0.05, 0.09 * (i + 1)));
  }
  const tools = (
    <div className="tools">
      <Icon
        label={s.sound || s.music ? "全部静音" : "打开声音"}
        onClick={() => {
          if (s.sound || s.music)
            set({
              ...s,
              restore: { sound: s.sound, music: s.music },
              sound: false,
              music: false,
            });
          else {
            unlock();
            set({ ...s, ...(s.restore || { music: true, sound: true }) });
          }
        }}
      >
        {s.sound || s.music ? <Volume2 /> : <VolumeX />}
      </Icon>
      <Icon label="设置" onClick={() => show("settings")}>
        <Settings />
      </Icon>
    </div>
  );
  const close = () => {
    revealing(false);
    show("");
  };
  const game = g && screen === "game";
  const panel = (title, body, wide = false) => (
    <Panel key={modal} {...{ title, close, wide }}>
      {body}
    </Panel>
  );
  return (
    <div
      className={"shell" + (s.motion ? "" : " still") + (game ? " on-board" : "")}
      onClickCapture={(e) => {
        unlock();
        wake(true);
        const button = e.target.closest("button");
        if (s.sound && button && !button.disabled && button.getAttribute("aria-disabled") !== "true") {
          const closing = button.matches('[aria-label="关闭"], [aria-label="返回"]');
          buttonSound(closing ? "close" : button.matches(".gold, .start, [type=submit]") ? "confirm" : "tap");
        }
      }}
    >
      <div className="scene" />
      {home ? (
        <main className={g ? "home has-save" : "home"}>
          {tools}
          <div className="brand">
            <Pic i={20} alt="钱途" className="logo" />
            <div className="ribbon">
              <div>
                <Star />
                20 年现金流人生
                <Star />
              </div>
            </div>
          </div>
          <div className="menu">
            <button className="start" onClick={g ? resume : newRun}>
              <Play fill="currentColor" />
              {!g ? "开始游戏" : g.phase === "end" ? "查看结局" : "继续游戏"}
            </button>
            {g && (
              <button className="pill restart" onClick={newRun}>
                <RotateCcw />
                开始新游戏
              </button>
            )}
            <div className="subs">
              <button className="pill" onClick={() => show("guide")}>
                <BookOpen />
                玩法指南
              </button>
              <button className="pill" onClick={() => show("album")}>
                <Trophy />
                成就图鉴
              </button>
            </div>
          </div>
          <footer>模拟游戏，仅供体验，不构成投资建议</footer>
        </main>
      ) : (
        <>
          <header>
            <Icon
              label={screen === "select" ? "返回" : "主菜单"}
              onClick={() => go("home")}
            >
              {screen === "select" ? <ChevronLeft /> : <Home />}
            </Icon>
            <div className="topTitle">
              {screen === "select" ? (
                "选择你的起点"
              ) : g.phase === "end" ? (
                "人生纪念册"
              ) : (
                <>
                  <CalendarDays size={20} />第 {g.year} 年 <small>/ 20</small>
                </>
              )}
            </div>
            <div className="tools">
              <Icon label="玩法指南" onClick={() => show("guide")}>
                <CircleHelp />
              </Icon>
              <Icon label="设置" onClick={() => show("settings")}>
                <Settings />
              </Icon>
            </div>
          </header>
          {screen === "select" ? (
            <Roles
              {...{ role, select, cards, reroll }}
              begin={() => (g ? show("overwrite") : begin())}
            />
          ) : g.phase === "plan" ? (
            <Board
              {...{ g, show }}
              undo={
                undo.length
                  ? () => {
                      set({ ...s, g: undo.slice(-1)[0] });
                      saveUndo(undo.slice(0, -1));
                      flash("已撤销上一步");
                    }
                  : null
              }
              finish={() =>
                count(g) < 3 ? show("event") : g.ap ? show("early") : endYear()
              }
            />
          ) : (
            <Review
              {...{ g, show, flash }}
              advance={() => (g.phase === "end" ? newRun() : commit(next(g)))}
            />
          )}
        </>
      )}
      {game && g.phase === "plan" && tutorial !== null && modal === "" && (
        <Tour
          g={g}
          step={tutorial}
          setStep={setTutorial}
          show={show}
          finish={finishTour}
        />
      )}
      {game &&
        modal === "life" &&
        panel(
          "人生规划",
          <Planner
            g={g}
            close={close}
            save={(args) => commit(decide(g, args), true)}
          />,
          true,
        )}
      {modal === "settings" &&
        panel(
          "游戏设置",
          <>
            {[
              ["sound", "按钮音效"],
              ["music", "海岛音乐"],
              ["motion", "动画效果"],
            ].map(([k, title]) => (
              <Row
                key={k}
                name={title}
                value={
                  <Switch
                    aria-label={title}
                    checked={s[k]}
                    onChange={(v) => set({ ...s, [k]: v })}
                  />
                }
              />
            ))}
            {s.music && (
              <div className="dj">
                <label>
                  正在播放 · {tracks[track].name}
                  <select
                    aria-label="选择配乐"
                    value={s.musicMode}
                    onChange={(e) =>
                      set({ ...s, musicMode: Number(e.target.value) })
                    }
                  >
                    <option value={-1}>跟随场景</option>
                    {tracks.map((t, i) => (
                      <option key={i} value={i}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  音乐音量 {s.musicVolume}%
                  <input
                    aria-label="音乐音量"
                    type="range"
                    min="0"
                    max="100"
                    value={s.musicVolume}
                    onChange={(e) =>
                      set({ ...s, musicVolume: Number(e.target.value) })
                    }
                  />
                </label>
              </div>
            )}
            <p>
              {error
                ? "当前浏览器未能保存进度"
                : g
                  ? "已自动保存 · " + g.name + " · 第 " + g.year + " 年"
                  : "首次开局后将在此浏览器自动保存"}
            </p>
            <div className="pair">
              <Button onClick={() => show("guide")}>玩法指南</Button>
              <Button onClick={() => show("album")}>成就图鉴</Button>
            </div>
            <p className="muted center">
              钱途 · 20 年现金流人生 v4.0
              <br />
              插画 © みふねたかし · <CreditLink href="https://www.irasutoya.com/">いらすとや</CreditLink>
             　界面 Animal Island UI
              <br />
              音乐 · Kevin MacLeod（incompetech.com）
              <br />
              {tracks.map((t, i) => (
                <CreditLink key={i} href={"https://incompetech.com/music/royalty-free/index.html?isrc=" + ["USUAN1400037", "USUAN1400054", "USUAN1200076"][i]}>
                  {t.name}　
                </CreditLink>
              ))}
              <br />
              <CreditLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0 · 署名许可</CreditLink>
              {__MINITOOL__ ? " · 48 kbps 单声道版本 · creativecommons.org/licenses/by/4.0/" : " · 原曲循环播放"}
              <br />
              模拟游戏，不构成投资建议
            </p>
          </>,
        )}
      {modal === "guide" &&
        panel(
          "玩法指南",
          <Guide
            show={show}
            replay={game && g.phase === "plan" ? replay : null}
          />,
        )}
      {modal === "poster" && (
        <Panel title="钱途 · 游戏海报" close={() => show("guide")}>
          <Pic i={22} className="artPoster" />
        </Panel>
      )}
      {modal === "album" && panel("成就图鉴", <Album s={s} />, true)}
      {modal === "overwrite" &&
        panel(
          "开启新人生？",
          <>
            <p>
              将替换{g.name}第 {g.year} 年的进度。已收集的图鉴和最高分会保留。
            </p>
            <div className="pair">
              <Button onClick={close}>再想想</Button>
              <Main onClick={begin}>确认新开局</Main>
            </div>
          </>,
        )}
      {game &&
        modal === "early" &&
        panel(
          "提前结算？",
          <>
            <p>还有 {g.ap} 个行动点未使用，剩余点数不会带到下一年。</p>
            <div className="pair">
              <Button onClick={close}>继续安排</Button>
              <Main onClick={endYear}>确认结算</Main>
            </div>
          </>,
        )}
      {game &&
        modal === "event" &&
        panel(
          "第 " +
            g.year +
            " 年 · " +
            (reveal
              ? "事件回顾"
              : count(g) === 3
                ? "本年纪事"
                : "事件 " + (count(g) + 1) + " / 3"),
          reveal || !count(g) ? (
            <Event {...{ g, act }} close={() => revealing(false)} />
          ) : count(g) < 3 ? (
            <ShortEvent key={count(g)} g={g} act={act} />
          ) : (
            <>
              <h3>{current(g).title}</h3>
              <p>{current(g).options[g.choice].label}</p>
              {g.minis.map((t) => (
                <p key={t}>{t}</p>
              ))}
              <Tip>{current(g).tip}</Tip>
              <Main onClick={close}>返回</Main>
            </>
          ),
        )}
      {game &&
        typeof modal === "number" &&
        panel(
          actions[modal],
          <Action {...{ g, act }} id={modal} />,
          modal === 2,
        )}
      {game && modal === "market" && panel("五年市场周期", <Market g={g} />)}
      {game &&
        modal === "report" &&
        panel("财务报表", <Report {...{ g, show }} />)}
      {game &&
        modal === "safe" &&
        panel("应急金调拨", <Action {...{ g, act }} id="safe" />)}
      {game && modal === "journal" && panel("人生手账", <Journal g={g} />)}
      {error && <div className="warning" role="status">{saveUnavailable ? "存档读取失败，本次游玩暂不保存。可重新打开后重试。" : "无法自动保存，请勿刷新"}</div>}
      {toast && modal === "" && tutorial === null && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
function Roles({ role, select, begin, cards, reroll }) {
  const j = jobs[role],
    f = forecast(start(role, () => 0.5));
  return (
    <main className="paper roles enter">
      <div className="line">
        <h2>抽到 3 张职业卡</h2>
        <button className="link" onClick={reroll}>
          <RotateCcw size={17} />
          重新抽卡
        </button>
      </div>
      <div className="portraits" key={cards.join("-")}>
        {cards.map((i) => (
          <button
            key={i}
            aria-pressed={role === i}
            className={role === i ? "chosen" : ""}
            onClick={() => select(i)}
          >
            <Pic i={portrait(i)} />
            {jobs[i].name}
            <small>月薪 {money(jobs[i].pay)}</small>
            {role === i && <Check size={20} />}
          </button>
        ))}
      </div>
      <section className="dossier" key={role}>
        <Pic i={portrait(role)} />
        <div>
          <h2>
            {j.name}{" "}
            <span className="difficulty">
              {
                [
                  "标准",
                  "轻松",
                  "挑战",
                  "轻松",
                  "进阶",
                  "标准",
                  "轻松",
                  "挑战",
                  "进阶",
                  "标准",
                  "轻松",
                  "标准",
                ][role]
              }
            </span>
          </h2>
          <p>{j.motto}</p>
          <div className="stats">
            {["月收入", "月支出", "初始现金", j.loan].map((label, i) => (
              <div key={i}>
                {label}
                <b>{money([j.pay, j.cost, j.cash, j.debt][i])}</b>
              </div>
            ))}
          </div>
          <Tip>{j.trait}</Tip>
        </div>
      </section>
      <div className="line">
        <b>
          预计每月结余 {sign(f.flow / 12)}
          <small>（含还款）</small>
        </b>
        <button className="gold" onClick={begin}>
          开启 20 年 <ArrowRight />
        </button>
      </div>
    </main>
  );
}
const fiLabel = (f) => (f.fi === 0 && f.average > 0 ? "不足 1%" : f.fi + "%");
function FiHint({ g, f }) {
  const [pos, place] = useState(null),
    ref = useRef(null);
  function open() {
    const r = ref.current.getBoundingClientRect();
    const width = Math.min(312, innerWidth - 24);
    place({
      width,
      left: Math.max(
        12,
        Math.min(innerWidth - width - 12, r.left - width * 0.38),
      ),
      ...(r.bottom + 242 > innerHeight && r.top > 230
        ? { bottom: innerHeight - r.top + 5 }
        : { top: r.bottom + 5 }),
    });
  }
  useEffect(() => {
    if (!pos) return;
    const close = () => place(null);
    const outside = (e) => {
      if (!ref.current.contains(e.target)) close();
    };
    const escape = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [pos]);
  return (
    <b className="fiTitle">
      预计 FI 指数
      <button
        ref={ref}
        className="fiHelp"
        aria-label="了解 FI 指数"
        aria-expanded={!!pos}
        aria-describedby={pos ? "fiTip" : undefined}
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") open();
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") place(null);
        }}
        onFocus={(e) => {
          if (e.target.matches(":focus-visible")) open();
        }}
        onBlur={() => place(null)}
        onClick={(e) => {
          if (e.detail && pos && e.nativeEvent.pointerType === "touch")
            place(null);
          else open();
        }}
      >
        <CircleHelp size={17} />
      </button>
      {pos && (
        <span className="fiTip" role="tooltip" id="fiTip" style={pos}>
          <strong>FI · 财务自由指数</strong>
          分红、利息等被动收入能覆盖多少生活费和应还账单？工资和接单不算在内。达到
          100% 即实现游戏中的财务自由。
          <span>
            近 {Math.min(3, g.history.length + 1)} 年平均被动收入（含今年预估）
            <br />
            {money(f.average)} ÷ 本年必要支出 {money(f.bills)}
            <br />
            预计覆盖 {fiLabel(f)}
          </span>
        </span>
      )}
    </b>
  );
}
function Board({ g, show, finish, undo }) {
  const task = challenge(g),
    f = forecast(g),
    ev = current(g),
    m = market(g),
    { info } = facts(g);
  return (
    <main className="board enter">
      <aside className="paper">
        <div className="person">
          <Pic i={portrait(g.job)} />
          <div>
            <h2>{g.name}</h2>
            <small>
              技能 Lv.{g.skill}　回忆星 {g.joy}
            </small>
          </div>
        </div>
        <div className="account">
          <div className="line">
            <span>可用现金</span>
            <Wallet size={21} />
          </div>
          <strong>{money(g.cash)}</strong>
          <Row name="净资产" value={money(total(g))} />
          <Row name="负债" value={money(obligations(g))} />
          <div className="annual">
            <Row
              name="预计年收入"
              value={money(f.active + f.household.partner + f.passive)}
            />
            <small>
              工资及家用 {money(f.active + f.household.partner)} · 被动{" "}
              {money(f.passive)}
            </small>
            <Row name="预计年支出" value={money(f.bills)} />
            <small>
              生活 {money(f.spend)} · 还款 {money(f.bills - f.spend)}
            </small>
          </div>
          <Row
            name="预计年净现金流"
            value={sign(f.flow)}
            cls={f.flow < 0 ? "red" : "green"}
          />
        </div>
        <div className="line">
          <FiHint g={g} f={f} />
          <b className="green">{fiLabel(f)}</b>
        </div>
        <Bar v={f.fi} />
        <small>目标 100% · 被动收入覆盖全年开销</small>
        <button className="lifeBtn" onClick={() => show("life")}>
          <HouseHeart size={22} />
          <b>人生规划</b>
          <small>{lifeStatus(g)}</small>
          <ChevronRight size={17} />
        </button>
        <div className="pair">
          <Button onClick={() => show("report")}>财务报表</Button>
          <Button onClick={() => show("safe")}>应急金</Button>
        </div>
      </aside>
      <section className="paper plan">
        <div className="line">
          <button className="market" onClick={() => show("market")}>
            <Sun size={21} />
            {m.name} · 通胀 {m.inflation}% <ChevronRight size={17} />
          </button>
          <button className="link" onClick={() => show("journal")}>
            <BookOpen size={18} />
            人生手账
          </button>
        </div>
        <button
          className={"event " + (count(g) < 3 ? "" : "done")}
          onClick={() => show("event")}
        >
          <Pic i={count(g) > 0 && count(g) < 3 ? mini(g).pic : ev.pic} />
          <div>
            <small>
              年度事件 · {count(g)} / 3{" "}
              {count(g) === 3 ? "已完成 · 查看回顾" : " · 点击继续"}
            </small>
            <h3>{count(g) > 0 && count(g) < 3 ? mini(g).title : ev.title}</h3>
          </div>
          <ChevronRight />
        </button>
        <div className="line">
          <div className="energy" title={"精力 " + g.energy + "/" + cap(g)}>
            精力{" "}
            {Array.from({ length: cap(g) }, (_, i) => (
              <Heart
                key={i}
                size={17}
                fill={i < g.energy ? "#ff8477" : "#e5dac7"}
              />
            ))}
          </div>
          <div className="ap">
            行动点{" "}
            {Array.from({ length: 4 }, (_, i) => (
              <Zap
                key={i}
                size={20}
                fill={i < g.ap ? "#ffd250" : "#ece3d1"}
                color={i < g.ap ? "#d99126" : "#ded2ba"}
              />
            ))}{" "}
            {g.ap}/4
          </div>
        </div>
        <div className="grid">
          {actions.map((a, i) => (
            <button
              key={a}
              onClick={() =>
                show(i === 3 && !g.debt && homeDebt(g) ? "life" : i)
              }
              className={
                "action c" +
                i +
                (i === 3 && !g.debt && homeDebt(g)
                  ? ""
                  : info[i][2] || (!g.ap && !(i === 2 && g.traded))
                    ? " dim"
                    : "")
              }
            >
              <Pic i={i + 6} />
              <b>{a}</b>
              <small>{info[i][2] || info[i][0]}</small>
            </button>
          ))}
        </div>
        <div className={"quest " + (task.done ? "met" : "")}>
          <Trophy size={16} />
          挑战 · {task.title} <b>{task.done ? "✓ " : ""}年末 +3,000</b>
        </div>
        <div className="line bottom">
          <button className="link" disabled={!undo} onClick={undo}>
            <Undo2 size={18} />
            撤销
          </button>
          <button className="gold" onClick={finish}>
            {count(g) < 3 ? "处理年度事件" : "结算本年"}
            <ArrowRight size={21} />
          </button>
        </div>
      </section>
    </main>
  );
}
function ShortEvent({ g, act }) {
  const ev = mini(g);
  return (
    <>
      <div className="center">
        <Pic className="heroPic" i={ev.pic} />
        <h2>{ev.title}</h2>
      </div>
      <p>
        可用现金 {money(g.cash)} · 精力 {g.energy}/{cap(g)}
      </p>
      {g.minis?.length > 0 && <small>上张结果 · {g.minis.slice(-1)[0]}</small>}
      {ev.options.map((o, i) => (
        <button
          key={i}
          className="option"
          disabled={o.chance && g.energy < 2}
          onClick={() => act("mini", { idx: i })}
        >
          <b>{o.label}</b>
          <small>
            {o.chance
              ? g.energy < 2
                ? "需要 2 精力"
                : o.chance +
                  "% 成功得 " +
                  money(o.win) +
                  "，落选损失 " +
                  money(-o.loss) +
                  " · 精力 −2"
              : changes({
                  ...o,
                  energy:
                    Math.max(0, Math.min(cap(g), g.energy + o.energy)) -
                    g.energy,
                })}
          </small>
        </button>
      ))}
      <Tip>
        {count(g) === 1
          ? "进修能提高接单报酬和竞价成功率。精力见底时记得休息。"
          : "生活选择 · 一次性消费只影响现金，月支出变化还会影响未来。"}
      </Tip>
    </>
  );
}
function Event({ g, act, close }) {
  const ev = current(g);
  // Shuffle presentation, not choice IDs, so the answer stays consistent on reload.
  const order = ev.verify && g.luck[g.year - 1].roll[3] > 0.5 ? [1, 0] : [0, 1];
  const choices = options(g);
  return (
    <>
      <div className="center">
        <Pic className="heroPic" i={ev.pic} />
        <h2>{ev.title}</h2>
      </div>
      <p>{ev.story}</p>
      {ev.risk && (
        <p className="green">
          {ev.risk}事件 · {g.cover ? "保险生效" : "未投保"}
          {options(g)[0].discount ? " · 下方已扣除减免" : ""}
        </p>
      )}
      {order.map((i) => {
        const o = choices[i];
        return (
          <button
            key={i}
            disabled={g.choice !== null}
            onClick={() => act("event", { idx: i })}
            className={"option " + (i === g.choice ? "chosen" : "")}
          >
            <b>
              {i === g.choice ? "✓ " : ""}
              {o.label}
            </b>
            <small>
              {(!ev.verify || g.choice !== null) && (
                <>
                  {changes(o)}
                  {o.months && g.choice === null
                    ? " · 今年工资 " +
                      money(
                        (income(g) + o.pay) *
                          (12 - o.months - forecast(g).household.lostMonths),
                      )
                    : ""}{" "}
                  {g.choice === null && o.cash + g.cash < 0
                    ? " · 现金将透支"
                    : ""}
                </>
              )}
            </small>
          </button>
        );
      })}
      {ev.verify && g.choice !== null && (
        <h3 className={g.choice ? "red" : "green"}>
          {g.choice ? "遇到骗局了，及时止损" : "核实成功，避开骗局"}
        </h3>
      )}
      <Tip>
        {ev.verify && g.choice === null
          ? "先做选择，再揭晓这件事的真相。"
          : ev.tip}
      </Tip>
      {g.choice !== null && (
        <Button block onClick={close}>
          下一件事
        </Button>
      )}
    </>
  );
}
function Action({ id, g, act }) {
  const { info, raise } = facts(g);
  const [idx, choose] = useState(id === 2 ? 2 : 0),
    [sell, flip] = useState(false),
    [raw, input] = useState("");
  const safe = id === "safe",
    trade = id === 2,
    repay = id === 3,
    hasAmount = trade || repay || safe;
  const points = safe || (trade && g.traded) ? 0 : 1;
  const max = Math.max(
    0,
    repay
      ? Math.min(g.debt, g.cash)
      : safe
        ? sell
          ? g.safe
          : g.cash
        : limit(g, idx, sell),
  );
  const amount = Number(raw);
  const reason =
    (!safe && info[id][2]) ||
    (points > g.ap
      ? "行动点已用完"
      : hasAmount && max === 0
        ? "没有可用余额"
        : "");
  const disabled =
    !!reason ||
    (hasAmount &&
      (!Number.isSafeInteger(amount) || amount < 1 || amount > max));
  const verb = safe
    ? sell
      ? "取出"
      : "转入"
    : repay
      ? "还款"
      : sell
        ? "卖出"
        : "买入";
  const delta = amount > 0 && amount <= max ? amount : 0;
  const newF = repay ? forecast({ ...g, debt: g.debt - delta }) : null;
  return (
    <>
      {!trade && (
        <div className="actionIntro">
          <Pic i={safe ? 18 : id + 6} />
          <div>
            <h3>
              {safe
                ? "已存 " + money(g.safe)
                : id === 0
                  ? "技能 Lv." + g.skill + " / 5"
                  : id === 1
                    ? "累计接单 " + g.side + " 次"
                    : repay
                      ? "贷款余额 " + money(g.debt)
                      : id === 4
                        ? "当前保障 " + g.cover + " 年"
                        : "精力 " + g.energy + " / " + cap(g)}
            </h3>
            <p>
              {safe
                ? "覆盖 " +
                  (g.safe / monthlyCost(g)).toFixed(1) +
                  " 个月生活费，存够 6 个月可得满分。年末现金不足会自动取用。"
                : info[id][1]}
            </p>
          </div>
        </div>
      )}
      {repay && homeDebt(g) > 0 && (
        <Tip>
          这里偿还普通贷款。要提前还房贷，请打开「人生规划」里的「住房」。
        </Tip>
      )}
      {trade && (
        <>
          <div className="chips productList">
            {products.map((name, i) => (
              <button
                key={i}
                onClick={() => {
                  choose(i);
                  input("");
                }}
                className={i === idx ? "chosen" : ""}
              >
                {name}
                <small>{money(g.hold[i])}</small>
              </button>
            ))}
          </div>
          <Quotes key={idx} id={idx} g={g} />
          <div className="note quoteInfo">
            {market(g).name} · 年现金收益 {yields(g)[idx]}%<br />
            市值波动 {ranges(g)[idx].join("% 至 ")}%　卖出费 {fee(idx, g)}%
            {idx === 3 && (
              <>
                <br />
                经营上限 {money(shopLimit(g))}，进修每级 +10
                万，超出后只可卖出。
              </>
            )}
          </div>
          <p>{info[2][1]}</p>
          {!sell && amount > 0 && amount <= max && (
            <div className="preview">
              预计多收{" "}
              {money(
                Math.round(((amount + g.hold[idx]) * yields(g)[idx]) / 100) -
                  Math.round((g.hold[idx] * yields(g)[idx]) / 100),
              )}{" "}
              现金 · 买入部分市值变化{" "}
              {ranges(g)
                [idx].map((r) => sign(Math.round((amount * r) / 100)))
                .join(" 至 ")}
            </div>
          )}
        </>
      )}
      {trade && sell && delta > 0 && (
        <div className="preview">
          这笔卖出扣费 {money(Math.round((delta * fee(idx, g)) / 100))}
          ，预计实现盈亏{" "}
          {sign(
            delta -
              Math.round((delta * fee(idx, g)) / 100) -
              Math.round((g.basis[idx] * delta) / g.hold[idx]),
          )}
        </div>
      )}
      {hasAmount && (
        <>
          {!repay && (
            <div className="pair">
              {(safe ? ["转入", "取出"] : ["买入", "卖出"]).map((x, i) => (
                <button
                  key={x}
                  className={sell === !!i ? "tab chosen" : "tab"}
                  onClick={() => {
                    flip(!!i);
                    input("");
                  }}
                >
                  {x}
                </button>
              ))}
            </div>
          )}
          <Row name={"可" + verb} value={money(max)} />
          <input
            type="text"
            inputMode="numeric"
            aria-label="金额"
            placeholder="输入整数金额（元）"
            value={raw}
            onChange={(e) =>
              input(e.target.value.replace(/\D/g, "").slice(0, 10))
            }
          />
          <div className="chips">
            {["25%", "50%", "75%", "全部"].map((n, i) => (
              <button
                key={i}
                onClick={() => input(String(Math.floor((max * (i + 1)) / 4)))}
              >
                {n}
              </button>
            ))}
          </div>
          {amount > max ? (
            <p className="red">金额超过上限</p>
          ) : repay ? (
            <Tip>
              本年少付利息 {money(forecast(g).interest - newF.interest)}
              ，剩余最低还款 {money(newF.interest + newF.principal + newF.due)}
              。
            </Tip>
          ) : (
            <p>
              操作后可用现金{" "}
              {money(
                g.cash +
                  (sell
                    ? delta -
                      (safe ? 0 : Math.round((delta * fee(idx, g)) / 100))
                    : -delta),
              )}
            </p>
          )}
        </>
      )}
      {!hasAmount && !reason && (
        <Tip>
          {info[id][0]}　
          {id === 0
            ? "今年多赚 " + money(raise * forecast(g).paidMonths)
            : id === 1
              ? "副业年分成 " + money(sideIncome(g) - g.rent)
              : id === 5
                ? "今年还剩 " + g.ap + " 次行动"
                : "本年起生效"}
        </Tip>
      )}
      <Main disabled={disabled} onClick={() => act(id, { amount, idx, sell })}>
        {reason ||
          "确认" + (hasAmount ? verb : "行动") + " · " + points + " 行动点"}
      </Main>
    </>
  );
}
function Market({ g }) {
  return (
    <>
      {cycles.map((c, i) => (
        <div key={i} className={"cycle " + (market(g) === c ? "chosen" : "")}>
          <b>
            第 {5 * i + 1}–{5 * i + 5} 年　{c.name}{" "}
            {market(g) === c ? " · 当前" : ""}
          </b>
          <p>
            通胀 {c.inflation}%　贷款 {c.apr}%　存款 {c.bank}%
          </p>
          <small>{c.tip}</small>
        </div>
      ))}
      <Tip>游戏中的假设周期。现实中的市场涨跌和持续时间无法这样预先确定。</Tip>
    </>
  );
}
function Report({ g, show }) {
  const f = forecast(g);
  return (
    <>
      <div className="note">
        预计 FI {fiLabel(f)} · 年净现金流 {sign(f.flow)}
      </div>
      <h3>资产与负债</h3>
      {[
        "可用现金",
        "应急金",
        ...products,
        "自住房市值",
        "剩余房贷",
        "其他贷款余额",
        "分期应还（含费用）",
        "净资产",
      ].map((x, i) => (
        <Row
          key={i}
          name={x}
          value={money(
            [
              g.cash,
              g.safe,
              ...g.hold,
              homeValue(g),
              -homeDebt(g),
              -g.debt,
              -f.due,
              total(g),
            ][i],
          )}
        />
      ))}
      <Button block onClick={() => show("safe")}>
        调拨应急金
      </Button>
      <h3>本年经常性收支</h3>
      <Row
        name={"工资 · " + f.paidMonths + " 个月 × " + money(income(g))}
        value={money(f.active)}
      />
      <Row name="投资现金收益" value={money(f.passive - sideIncome(g))} />
      <Row name="副业及授权分成" value={money(sideIncome(g))} />
      {f.household.partner > 0 && (
        <Row name="伴侣年度贡献" value={money(f.household.partner)} />
      )}
      <Row
        name={"原生活费 · 每月 " + money(g.cost)}
        value={money(-g.cost * 12)}
      />
      {g.house && (
        <Row name="免租减物业通勤" value={sign(-f.household.housing * 12)} />
      )}
      {g.married && (
        <Row name="伴侣生活费" value={money(-f.household.living * 12)} />
      )}
      {g.child && (
        <Row
          name={"育儿费 · " + f.household.stage}
          value={money(-f.household.raising * 12)}
        />
      )}
      {homeDebt(g) > 0 && (
        <>
          <Row name="房贷还本" value={money(-f.mortgage.repaid)} />
          <Row name="房贷利息" value={money(-f.mortgage.finance)} />
        </>
      )}
      <Row
        name={"最低还本 · 剩 " + (g.debt ? g.term : 0) + " 年"}
        value={money(-f.principal)}
      />
      {f.due > 0 && (
        <Row name="分期还款（年末自动结清）" value={money(-f.due)} />
      )}
      <Row name={"利息 · " + loanRate(g) + "%"} value={money(-f.interest)} />
      <Tip>
        预计 FI 用含本年的最近 3
        年平均被动收入，除以本年家庭生活费、最低本息（含房贷）和分期账单之和。一次性收支见手账。
      </Tip>
    </>
  );
}
function Journal({ g }) {
  const history = g.phase === "plan" ? [...g.history, g] : g.history;
  return (
    <>
      <Tip>
        {lifeStatus(g)}。{g.trait}。职业技能 Lv.{g.skill}，累计接单 {g.side}{" "}
        次，回忆星 {g.joy} 颗。
      </Tip>
      {history
        .map((h, i) => (
          <details key={i} open={i === history.length - 1}>
            <summary>
              第 {i + 1} 年 · {deck[g.order[i]].title}
            </summary>
            {h.logs.length ? (
              h.logs.map((x, k) => <p key={k}>{x}</p>)
            ) : (
              <p>还没记录，去做个选择吧。</p>
            )}
            {h.net !== undefined && (
              <b>
                净资产 {money(h.net)} · FI {h.fi}%
              </b>
            )}
          </details>
        ))
        .reverse()}
    </>
  );
}
function Album({ s }) {
  const [tab, change] = useState(0);
  return (
    <>
      <div className="chips">
        {[
          "成就 " + s.badges.length + "/" + badges.length,
          "职业 " + s.roles.length + "/12",
          "事件 " + s.seen.length + "/" + deck.length,
        ].map((x, i) => (
          <button
            key={i}
            onClick={() => change(i)}
            className={tab === i ? "chosen" : ""}
          >
            {x}
          </button>
        ))}
      </div>
      {tab === 0 && s.best !== null && <p>历史最高分　{s.best} / 100</p>}
      <div className="collection">
        {[badges, jobs, deck][tab].map((v, i) => {
          const got = [s.badges, s.roles, s.seen][tab].includes(i);
          return (
            <div key={i} className={got ? "" : "locked"}>
              {tab === 0 ? (
                got ? (
                  <Trophy fill="#ffd358" />
                ) : (
                  <LockKeyhole />
                )
              ) : (
                <Pic i={tab === 1 ? portrait(i) : v.pic} />
              )}
              <div>
                <b>
                  {tab === 0
                    ? v[0]
                    : tab === 1
                      ? v.name
                      : got
                        ? v.title
                        : "等待发现"}
                </b>
                <small>
                  {tab === 0
                    ? v[1]
                    : tab === 1
                      ? got
                        ? v.trait
                        : "尚未体验"
                      : got
                        ? v.tip
                        : "未解锁"}
                </small>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
function Guide({ show, replay }) {
  return (
    <>
      <div className="actionIntro">
        <Pic i={18} />
        <div>
          <h3>20 年后，能靠资产生活吗？</h3>
          <p>让被动收入覆盖必要支出与还款，把财务自由指数 FI 提高到 100%。</p>
        </div>
      </div>
      {replay && <Main onClick={replay}>重看新手引导</Main>}
      {[
        [
          "每年怎么过？",
          "选职业后，每年有 4 点行动力。每年自动弹出三件事，关闭后也可稍后处理，不消耗行动点。每次行动花 1 点，当年第一次投资后可自由调仓。年末处理完事件即可结算，剩余点数不结转。",
        ],
        [
          "结婚、买房和养娃怎么选？",
          "打开人生规划，每年最多确认一件，不占行动点，也可以不做。房贷按月等额本息，年末汇总。结婚后伴侣贡献计入家庭现金流，不能算被动收入。育儿按年龄分阶段计费，孩子出生时可选择停薪照料或付费请人。所有金额均为游戏假设。",
        ],
        [
          "第一年可以试什么？",
          "接副业拿现金，再进修涨工资。累了就休息，最后看看财务报表，决定还债或投资。精力每年回 2 点（领队 3 点），耗尽时下一年少 1 次行动。",
        ],
        [
          "为什么工资高，FI 还很低？",
          "FI = 最近三年平均被动收入 ÷（本年生活费 + 最低本息还款 + 当年分期）。不足三年按已有年份计算。工资和接单报酬属于主动收入。副业每满 3 单增加年分成，和投资现金收益一起计入被动收入。",
        ],
        [
          "怎样让钱滚起来？",
          "现金收益在年末到账，可在下一年再投资。比如本金 1 万元，假设每年 4%，第一年得 400 元，连本带息再投入，第二年得 416 元。市值涨跌只改变持仓价值。",
        ],
        [
          "现金不够会怎样？",
          "事件可以让余额暂时为负。年末结算工资、被动收入、生活费和最低还款后，依次动用应急金和新增贷款。贷款按剩余年限等额还本，新增借款会把余债重新分摊到 6 年。",
        ],
        [
          "最后怎么评分？",
          "财务自由度占 50 分，应急金占 15 分（6 个月满分），无债 10 分，精力管理 10 分（每次耗尽扣 2 分），回忆星每颗 1 分，最高 15 分。",
        ],
      ].map(([title, body], i) => (
        <details key={i} open={!i}>
          <summary>{title}</summary>
          <p>{body}</p>
        </details>
      ))}
      <details>
        <summary>挑战和意外</summary>
        <p>
          年末达成本年挑战可得 3,000 元，和意外一起单独计入现金。从第 2
          年起，每年有 10% 概率意外住院（24,000 元）、10% 概率水管爆裂（16,000
          元）。职业减免和保险可以叠加。意外与事件卡相互独立。
        </p>
      </details>
      <details>
        <summary>分期和工作空窗怎么算？</summary>
        <p>
          分期按 12
          个月合计，包含模拟费用，计入负债和今年的必要支出。年末自动结清，余额不足再按补缺规则处理。裁员补偿到账一次，空窗月份没有工资，下一年恢复计算
          12 个月工资。
        </p>
      </details>
      <button className="link posterLink" onClick={() => show("poster")}>
        <Pic i={22} />
        查看游戏海报
        <ChevronRight size={16} />
      </button>
      <p className="muted">
        每 5
        年更换一次市场环境。游戏内收益、利率、保障规则均为模拟设定，不构成投资建议。
      </p>
    </>
  );
}
function Curve({ g }) {
  const values = [
    jobs[g.job].cash - jobs[g.job].debt,
    ...g.history.map((h) => h.net),
  ];
  const max = Math.max(...values, 1),
    min = Math.min(0, ...values);
  const y = (n) => 12 + ((max - n) / (max - min)) * 88;
  const path = values
    .map(
      (v, i) =>
        (i ? "L" : "M") + (8 + (484 * i) / (values.length - 1)) + " " + y(v),
    )
    .join(" ");
  return (
    <div className="curve">
      <svg viewBox="0 0 500 110" role="img" aria-label="净资产折线图">
        <path d={path + " L492 105 H8Z"} fill="#d0f0db" />
        <path
          d={"M8 " + y(0) + "H492"}
          stroke="#bea783"
          strokeDasharray="5 5"
        />
        <path
          d={path}
          fill="none"
          stroke="#23a38d"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {values.map((v, i) => (
          <circle
            key={i}
            cx={8 + (484 * i) / (values.length - 1)}
            cy={y(v)}
            r={4}
            fill="#23a38d"
          >
            <title>
              第 {i} 年 · {money(v)}
            </title>
          </circle>
        ))}
      </svg>
      <div className="line">
        <small>起点 {money(values[0])}</small>
        <small>
          第 {g.year} 年 {money(values.slice(-1)[0])}
        </small>
      </div>
    </div>
  );
}
function recap(g) {
  const h = g.history.slice(-1)[0];
  const best = g.history.reduce((a, b) => (a.change > b.change ? a : b));
  return (
    "第 " +
    (g.history.indexOf(best) + 1) +
    " 年净资产表现最好，变化为 " +
    sign(best.change) +
    "。20 年累计支付利息 " +
    money(sum(g.history.map((r) => r.interest + (r.mortgage?.finance || 0)))) +
    "，收获被动收入 " +
    money(sum(g.history.map((r) => r.passive))) +
    "。" +
    (h.fi < 100
      ? "按最近三年的平均值，每年还差 " +
        money(h.bills - sum(g.history.slice(-3).map((r) => r.passive)) / 3) +
        " 被动收入才能覆盖开销。" +
        (g.side < 3
          ? "下次可试试早点完成三次副业。"
          : "下一局试试降低固定开支，比较同样的分红能覆盖几个月。")
      : g.safe < monthlyCost(g) * 6
        ? "收入已覆盖账单，下次试试再留足 6 个月应急金。"
        : "你既能靠资产生活，也有应对突然开销的余量。")
  );
}
async function poster(g) {
  const canvas = document.createElement("canvas");
  canvas.width = 1000;
  canvas.height = 1320;
  const c = canvas.getContext("2d"),
    { title, points } = score(g);
  c.fillStyle = "#fff8e5";
  c.fillRect(0, 0, 1000, 1320);
  c.drawImage(document.querySelector(".scenePic"), 0, 0, 1000, 563);
  c.drawImage(document.querySelector(".posterLogo"), 255, 60, 490, 251);
  c.fillStyle = "#67401f";
  c.textAlign = "center";
  const print = (x, y, size) => {
    c.font = "900 " + size + "px sans-serif";
    c.fillText(x, 500, y);
  };
  c.fillStyle = "#138e80";
  print("钱途 · 20 年现金流人生", 635, 30);
  c.fillStyle = "#67401f";
  print(title, 730, 74);
  print(
    g.name +
      "    /    " +
      points +
      " 分    /    FI " +
      g.history.slice(-1)[0].fi +
      "%",
    812,
    38,
  );
  print("净资产  " + money(total(g)), 894, 58);
  const player = document.querySelector(".finalPic"),
    ratio = 210 / Math.max(player.naturalWidth, player.naturalHeight);
  const w = player.naturalWidth * ratio,
    ht = player.naturalHeight * ratio;
  c.drawImage(player, 500 - w / 2, 1036 - ht / 2, w, ht);
  print(
    "收集了 " + g.joy + " 颗回忆星  ·  副业接单 " + g.side + " 次",
    1215,
    32,
  );
  print("模拟游戏，不构成投资建议", 1280, 23);
  if (__MINITOOL__) {
    await saveContainerPoster(canvas.toDataURL("image/png"));
  } else {
    const a = document.createElement("a");
    a.href = canvas.toDataURL();
    a.download = "钱途-" + title + ".png";
    a.click();
  }
}
function Review({ g, advance, show, flash }) {
  const h = g.history.slice(-1)[0],
    end = g.phase === "end",
    { title, points, breakdown } = score(g);
  const advice = h.loan
    ? "现金和应急金都用完了，新增借款 " + money(h.loan) + "，余债按 6 年偿还。"
    : h.draw
      ? "应急金帮你填上了 " + money(h.draw) + " 的缺口。"
      : h.fi >= 100
        ? "你做到了！被动收入已经能够覆盖开销。"
        : !g.energy
          ? "精力耗尽，下年少 1 个行动点。"
          : current(g).tip;
  return (
    <main className="paper review enter">
      {end && (
        <>
          <img src={art[21]} hidden className="scenePic" alt="" />
          <Pic i={20} hidden className="posterLogo" />
        </>
      )}
      <div className="actionIntro">
        <Pic className="finalPic" i={end ? portrait(g.job) : 18} />
        <div>
          <small>
            {end
              ? g.name + " · 人生评分 " + points + " / 100"
              : "第 " + g.year + " 年结算 · " + market(g).name}
          </small>
          <h2>{end ? title : "净资产 " + sign(h.change)}</h2>
        </div>
      </div>
      <div className="stats">
        {["净资产", "剩余负债", "年净现金流", "FI 指数"].map((x, i) => (
          <div key={x}>
            {x}
            <b>{i === 3 ? h.fi + "%" : money([h.net, h.debt, h.flow][i])}</b>
          </div>
        ))}
      </div>
      {end ? (
        <>
          <Curve g={g} />
          <Tip>{recap(g)}</Tip>
          <details>
            <summary>家庭账本 · {lifeStatus(g)}</summary>
            <Row
              name="伴侣累计贡献"
              value={money(
                sum(g.history.map((r) => r.household?.partner || 0)),
              )}
            />
            <Row
              name="育儿月费合计"
              value={money(
                sum(g.history.map((r) => (r.household?.raising || 0) * 12)),
              )}
            />
            <Row
              name="累计房贷利息"
              value={money(sum(g.history.map((r) => r.mortgage?.finance || 0)))}
            />
            <Row name="自住房净值" value={money(homeValue(g) - homeDebt(g))} />
            {g.history.map(
              (r, i) =>
                r.decision && (
                  <p key={i}>
                    第 {i + 1} 年 · {r.decision}
                  </p>
                ),
            )}
          </details>
          <details>
            <summary>二十年里的关键选择</summary>
            <Row
              name="首次达到财务自由"
              value={
                g.history.some((r) => r.fi >= 100)
                  ? "第 " +
                    (g.history.findIndex((r) => r.fi >= 100) + 1) +
                    " 年"
                  : "尚未达到"
              }
            />
            <Row
              name="首次还清债务"
              value={
                g.history.some((r) => r.debt === 0)
                  ? "第 " +
                    (g.history.findIndex((r) => r.debt === 0) + 1) +
                    " 年"
                  : "尚未还清"
              }
            />
            <Row
              name="累计工资"
              value={money(sum(g.history.map((r) => r.active)))}
            />
            <Row
              name="累计生活支出"
              value={money(sum(g.history.map((r) => r.spend)))}
            />
            <Row
              name="投资市值累计涨跌"
              value={sign(sum(g.history.map((r) => sum(r.price))))}
            />
            <Row
              name="应急金自动补缺"
              value={money(sum(g.history.map((r) => r.draw)))}
            />
            <Row
              name="完成挑战"
              value={g.history.filter((r) => r.task.done).length + " 次"}
            />
            {[5, 10, 15, 20].map((y) => (
              <p key={y}>
                {deck[g.order[y - 1]].title}　
                {deck[g.order[y - 1]].options[g.history[y - 1].choice].label}
              </p>
            ))}
          </details>
          <details>
            <summary>评分明细</summary>
            {Object.entries(breakdown).map(([k, v]) => (
              <Row key={k} name={k} value={v + " 分"} />
            ))}
          </details>
        </>
      ) : (
        <>
          <div className="pair ledger">
            {[
              h.paidMonths < 12
                ? "工资收入（" + h.paidMonths + " 个月）"
                : "工资收入",
              "被动收入",
              "生活支出",
              h.due ? "还本付息及分期" : "最低还本付息",
              "操作与事件净额",
              "投资市值变化",
              ...(h.household?.partner ? ["伴侣贡献"] : []),
              ...(h.home ? ["房贷本息", "房价变动"] : []),
            ].map((x, i) => (
              <Row
                key={x}
                name={x}
                value={sign(
                  [
                    h.active,
                    h.passive,
                    -h.spend,
                    -h.interest - h.principal - (h.due || 0),
                    h.manual,
                    sum(h.price),
                    ...(h.household?.partner ? [h.household.partner] : []),
                    ...(h.home
                      ? [-h.mortgage.repaid - h.mortgage.finance, h.homeChange]
                      : []),
                  ][i],
                )}
              />
            ))}
          </div>
          <div className="line row">
            <b>年末现金 {money(h.cash)}</b>
            <span>比年初 {sign(h.cashChange)}</span>
          </div>
          {(h.task.done || h.accident) && (
            <div className="bonus">
              {h.task.done && (
                <div className="green">挑战达成 · {h.task.title}　+¥3,000</div>
              )}
              {h.accident && (
                <div className="red">
                  <Pic i={h.accident.pic} />
                  年末意外 · {h.accident.title} −{money(h.accident.loss)}{" "}
                  {h.accident.saved
                    ? "（保险已省 " + money(h.accident.saved) + "）"
                    : ""}
                </div>
              )}
            </div>
          )}
          {(g.married || g.house || g.child) && (
            <div className="familyReview">
              <b>{lifeStatus(g)}</b>
              {g.child && (
                <span>
                  {h.household.stage} · 每月 {money(h.household.raising)}
                </span>
              )}
              {g.house && <span>剩余房贷 {money(homeDebt(g))}</span>}
            </div>
          )}
          <Tip>{advice}</Tip>
          <details>
            <summary>查看资产与年度明细</summary>
            <Row name="应急金余额" value={money(g.safe)} />
            <Row name="年初现金" value={money(g.openCash)} />
            <Row name="挑战奖励" value={money(h.task.bonus)} />
            <Row name="意外自付" value={money(h.accident?.loss || 0)} />
            <Row name="应急金补缺" value={money(h.draw)} />
            <Row name="新增贷款" value={money(h.loan)} />
            {products.map((x, i) => (
              <Row
                key={x}
                name={x + "（" + sign(h.price[i] || 0) + "）"}
                value={money(h.hold[i] || 0)}
              />
            ))}
            {h.due > 0 && <Row name="已结清分期" value={money(h.due)} />}
            <Row name="提前还本" value={money(h.paid)} />
            {h.home > 0 && (
              <>
                <Row name="自住房市值" value={money(h.home)} />
                <Row name="房贷还本" value={money(h.mortgage.repaid)} />
                <Row name="房贷利息" value={money(h.mortgage.finance)} />
              </>
            )}
            {g.child && (
              <Row
                name="生活费中的育儿支出"
                value={money(h.household.raising * 12)}
              />
            )}
            <Row name="其他贷款利息" value={money(h.interest)} />
            {h.logs.map((v, i) => (
              <p key={i}>{v}</p>
            ))}
            <Curve g={g} />
          </details>
          {g.year < 20 && (
            <p className="muted">
              明年 · {market({ ...g, year: g.year + 1 }).name}　生活费 +
              {market(g).inflation}%　{g.energy ? 4 : 3} 行动点　精力 +
              {g.job === 11 ? 3 : 2}（上限 {cap(g)}）
            </p>
          )}
        </>
      )}
      <div className="line bottom">
        <button className="link" onClick={() => show("journal")}>
          <BookOpen size={18} />
          手账
        </button>
        {end && (
          <button className="link" onClick={async () => {
            try {
              await poster(g);
              if (__MINITOOL__) flash("海报已保存到相册");
            } catch (err) {
              flash(err instanceof Error ? err.message : "海报保存失败，请检查相册权限");
            }
          }}>
            <Download size={18} />
            保存海报
          </button>
        )}
        <button className="gold" onClick={advance}>
          {end
            ? "再来一局"
            : g.year === 20
              ? "人生复盘"
              : "进入第 " + (g.year + 1) + " 年"}
          <ChevronRight size={18} />
        </button>
      </div>
    </main>
  );
}
async function mount() {
  const root = createRoot(document.getElementById("root"));
  if (!__MINITOOL__) {
    root.render(<App initialSave={readBrowserSave()} />);
    return;
  }
  let deadline;
  try {
    const timeLimit = new Promise((_, reject) => {
      deadline = setTimeout(() => reject(Error("读取存档超时")), 3500);
    });
    const raw = await Promise.race([readContainerSave(), timeLimit]);
    root.render(<App initialSave={loadSave(raw)} />);
  } catch {
    root.render(<App initialSave={empty} saveUnavailable />);
  } finally {
    clearTimeout(deadline);
  }
}
mount();
