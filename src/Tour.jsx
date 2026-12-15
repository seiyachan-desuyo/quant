import { useLayoutEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
export default function Tour({ g, step, setStep, show, finish }) {
  const ref = useRef(),
    card = useRef();
  const [spot, setSpot] = useState(null);
  const steps = [
    [
      ".account",
      "先看看钱包",
      "现金可以马上花。净资产还要加上投资和房子，再扣掉负债。年净现金流告诉你，日常收支一年能剩多少。",
    ],
    [
      ".fiTitle",
      "20 年的小目标",
      "让利息、分红等被动收入覆盖日常开支和还款。FI 达到 100% 就是财务自由，点问号可以看计算过程。",
    ],
    [
      ".event",
      "每年三件新鲜事",
      g.choice === null
        ? "每年会自动弹出三件事。现在点亮起的事件，选一种处理方式。这次选择会记进账本，不耗行动点，本年结算前可以撤销。"
        : "这张事件已经处理好了。下次看到新卡，点开选择即可，不消耗行动点。",
    ],
    [
      ".ap",
      "每年有 4 个行动点",
      "闪电代表可用的行动次数。红心是精力，耗尽时下年会少 1 点行动力。记得给休息留个位置。",
    ],
    [
      ".grid",
      "选一次行动试试看",
      "进修能涨工资，接副业能赚现金。点任意行动先看代价，确认才执行。新手可以先看职业进修。",
    ],
    [
      ".lifeBtn",
      "你想过哪种生活？",
      "点人生规划，比较婚礼、住房和育儿的花费。每年可选一件，不占行动点。看看方案也可以先不决定。",
    ],
    [
      ".plan .bottom .gold",
      "准备好就结算",
      "处理完事件，就能在这里结算一年。剩余行动点不会留到明年。现在回到行动页，按自己的节奏安排吧。",
    ],
  ];
  const [target, title, description] = steps[step];
  const last = step === steps.length - 1;
  const event = step === 2 && g.choice === null;
  function highlight(e) {
    if (step === 4) {
      const index = Array.from(document.querySelectorAll(".action")).findIndex(
        (el) => {
          const r = el.getBoundingClientRect();
          return (
            e.clientX >= r.left &&
            e.clientX <= r.right &&
            e.clientY >= r.top &&
            e.clientY <= r.bottom
          );
        },
      );
      if (index >= 0) {
        setStep(5);
        show(index === 3 && !g.debt && g.house?.balance ? "life" : index);
        return;
      }
    }
    if (step === 5) {
      setStep(6);
      show("life");
      return;
    }
    forward();
  }
  function forward() {
    if (last) {
      finish();
      return;
    }
    if (event) show("event");
    else setStep(step + 1);
  }
  useLayoutEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  useLayoutEffect(() => {
    const el = document.querySelector(target);
    if (!el) return;
    let frame;
    function layout() {
      const r = el.getBoundingClientRect(),
        height = card.current.offsetHeight,
        width = card.current.offsetWidth;
      const above =
        innerHeight - r.bottom < height + 26 && r.top > innerHeight - r.bottom;
      const top = above
        ? Math.max(10, r.top - height - 22)
        : Math.min(innerHeight - height - 10, r.bottom + 22);
      const left = Math.max(
        10,
        Math.min(innerWidth - width - 10, r.left + r.width / 2 - width / 2),
      );
      setSpot({
        x: r.left - 5,
        y: r.top - 5,
        w: r.width + 10,
        h: r.height + 10,
        top,
        left,
        above,
        pointer: Math.max(
          22,
          Math.min(width - 32, r.left + r.width / 2 - left - 8),
        ),
      });
    }
    function align() {
      const r = el.getBoundingClientRect(),
        height = card.current.offsetHeight;
      if (
        r.top < 10 ||
        r.bottom > innerHeight - 10 ||
        Math.max(r.top, innerHeight - r.bottom) < height + 24
      ) {
        const above = r.top > innerHeight - r.bottom;
        window.scrollBy(0, above ? r.bottom - innerHeight + 16 : r.top - 16);
      }
      layout();
    }
    align();
    frame = requestAnimationFrame(align);
    const timeout = setTimeout(align, 300);
    window.addEventListener("resize", align);
    window.addEventListener("scroll", layout, true);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      window.removeEventListener("resize", align);
      window.removeEventListener("scroll", layout, true);
    };
  }, [target]);
  return (
    <dialog
      className="tour"
      aria-labelledby="tourTitle"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        finish();
      }}
    >
      {spot && (
        <button
          aria-label={"高亮区域 · " + title}
          tabIndex={-1}
          className="spot"
          style={{ top: spot.y, left: spot.x, width: spot.w, height: spot.h }}
          onClick={highlight}
        />
      )}
      <section
        className="coach"
        ref={card}
        style={{
          top: spot?.top,
          left: spot?.left,
          visibility: spot ? "visible" : "hidden",
        }}
      >
        <i
          style={{ left: spot?.pointer, [spot?.above ? "bottom" : "top"]: -8 }}
        />
        <div className="line">
          <span>
            新手引导　{step + 1} / {steps.length}
          </span>
          <button onClick={finish}>跳过引导</button>
        </div>
        <h3 id="tourTitle">{title}</h3>
        <p>{description}</p>
        <div className="line">
          <div className="beads">
            {steps.map((_, i) => (
              <em key={i} className={i === step ? "now" : ""} />
            ))}
          </div>
          {step > 0 && (
            <button className="backStep" onClick={() => setStep(step - 1)}>
              上一步
            </button>
          )}
          <button className="nextStep" onClick={forward}>
            {last ? "开始安排" : event ? "去做选择" : "下一步"}
            <ChevronRight size={16} />
          </button>
        </div>
      </section>
    </dialog>
  );
}
