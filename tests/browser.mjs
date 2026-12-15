import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
const b = await chromium.launch({ channel: "chrome", headless: true });
const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
p.setDefaultTimeout(3000);
p.on("pageerror", (e) => {
  console.error(e);
  process.exitCode = 1;
});
p.on("console", (m) => {
  if (m.type() === "error") console.error(m.text().slice(0, 140));
});
const snap = async (name) => {
  await p.waitForTimeout(300);
  await p.screenshot({
    path: "/tmp/q-" + name + ".jpg",
    fullPage: true,
    quality: 85,
  });
};
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const hit = (name) => p.locator(name).first().click();
await p.addInitScript(() => {
  const NativeAudio = window.AudioContext;
  window.AudioContext = class extends NativeAudio {
    constructor(...a) {
      super(...a);
      window.testAudio = this;
      const probe = this.createAnalyser();
      const connect = AudioNode.prototype.connect;
      probe.connect(this.destination);
      AudioNode.prototype.connect = function (dest, ...args) {
        return connect.call(
          this,
          dest === window.testAudio.destination ? probe : dest,
          ...args,
        );
      };
      window.peak = () => {
        const data = new Float32Array(probe.fftSize);
        probe.getFloatTimeDomainData(data);
        return Math.max(...data.map(Math.abs));
      };
    }
  };
});
await p.goto(pathToFileURL("index.html").href);
await snap("home");
for (const [width, height] of [
  [320, 660],
  [390, 844],
  [768, 1024],
  [1440, 900],
  [1920, 1080],
]) {
  await p.setViewportSize({ width, height });
  await snap("width" + width);
}
await p.setViewportSize({ width: 1366, height: 768 });
await click("开始游戏");
await snap("role");
await p.evaluate(() => (Math.random = () => 0));
await click("重新抽卡");
await hit(".gold");
await snap("tour");
await click("下一步");
await snap("tourfi");
await click("下一步");
await hit(".spot");
await hit(".option");
await hit(".option");
await hit(".option");
await click("下一步");
await snap("tourgrid");
await p.locator(".spot").click({ position: { x: 64, y: 52 } });
await p.getByRole("heading", { name: "职业进修" }).waitFor();
await click("关闭");
await hit(".spot");
await p.getByRole("heading", { name: "人生规划" }).waitFor();
await click("关闭");
await click("开始安排");
await click("撤销");
await snap("board");
await hit(".lifeBtn");
await click("筹备婚礼");
await snap("marry");
await click("确认安排");
await click("撤销");
await hit(".lifeBtn");
await click("住房");
await click("挑选住房");
await snap("buy");
await click("关闭");

await p.locator(".fiHelp").hover();
await p.getByRole("tooltip").waitFor();
await snap("hint");
await p.keyboard.press("Escape");
await p.getByRole("tooltip").waitFor({ state: "hidden" });
await click("设置");
await snap("music");
for (const track of ["0", "1", "2"]) {
  await p.getByLabel("选择配乐").selectOption(track);
  await p.waitForTimeout(1200);
  const peak = await p.evaluate(() => window.peak());
  console.log("audio", track, peak);
  if (!(peak > 0 && peak < 1)) throw Error("audio test");
}
await p.getByLabel("选择配乐").selectOption("-1");
await p.getByLabel("海岛音乐").click();
await p.waitForTimeout(800);
if ((await p.evaluate(() => window.peak())) > 0.0001) throw Error("muting");
await p.getByLabel("海岛音乐").click();
await click("关闭");
await hit(".event");
await snap("event");
await hit(".option");
await hit(".c2");
await snap("trade");
await p.getByText("红利基金", { exact: false }).first().click();
await p.getByText("指数基金", { exact: false }).first().click();
await click("50%");
await hit("dialog [class*=animal-btn-primary]");
await p.reload();
await p.setViewportSize({ width: 390, height: 844 });
await snap("mobile");
await click("继续游戏");
await snap("mboard");
await click("玩法指南");
await click("重看新手引导");
await snap("mtour");
await click("下一步");
await click("下一步");
await snap("mtourevent");
await click("跳过引导");
await hit(".lifeBtn");
await click("育儿");
await click("迎接孩子");
await snap("baby");
await click("关闭");
await click("了解 FI 指数");
await snap("mhint");
await p.keyboard.press("Escape");
const confirm = () => hit("dialog [class*=animal-btn-primary]");
await hit(".c0");
await confirm();
await hit(".c1");
await confirm();
await hit(".c5");
await confirm();
await click("应急金");
await click("25%");
await confirm();
await hit(".gold");
await snap("review");
await hit(".gold");
await click("关闭");
await click("财务报表");
await snap("report");
await click("关闭");
await hit(".c3");
await click("50%");
await confirm();
await hit(".c4");
await confirm();
await click("撤销");
await hit(".market");
await click("关闭");
for (let year = 2; year <= 20; year++) {
  if (year === 3) await p.setViewportSize({ width: 1280, height: 800 });
  if (year === 2) await hit(".event");
  await p.locator(".option").first().waitFor();
  if (year === 2) await snap("bill");
  const verify = await p
    .getByText("先做选择，再揭晓", { exact: false })
    .count();
  await p
    .locator(".option")
    .nth(verify || year === 2 ? 1 : 0)
    .click();
  if (verify) {
    await snap("verify");
    await click("下一件事");
  }
  await hit(".option");
  await hit(".option");
  if (year === 3 || year === 4 || year === 10) {
    await hit(".lifeBtn");
    if (year === 3) {
      await click("筹备婚礼");
    }
    if (year === 4) {
      await click("育儿");
      await click("迎接孩子");
    }
    if (year === 10) {
      await click("住房");
      await click("挑选住房");
    }
    const ok = p.getByRole("button", { name: "确认安排" });
    if (await ok.count()) await ok.click();
    else await click("关闭");
  }
  await hit(".gold");
  await confirm();
  if (year === 20) await snap("last");
  await hit(".gold");
}
await snap("end");
const save = p.waitForEvent("download");
await click("保存海报");
await (await save).saveAs("/tmp/q-test.png");
await click("手账");
await snap("journal");
await click("关闭");
await click("主菜单");
await click("成就图鉴");
await snap("album");
await click("关闭");
await click("玩法指南");
await hit(".posterLink");
await snap("poster");
await click("关闭");
await click("关闭");
await click("设置");
await hit("[role=switch]");
await click("关闭");
await click("开始新游戏");
await hit(".gold");
await confirm();
await click("关闭");
await snap("new");
for (const [width, height] of [
  [320, 660],
  [375, 760],
  [768, 1024],
  [1024, 768],
  [1440, 900],
]) {
  await p.setViewportSize({ width, height });
  await snap("game" + width);
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth))
    throw Error("Overflow at " + width);
}
await b.close();
