// テストの共通部品。アプリをブラウザで開いて、結果を数えます
const path = require("path");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..");
const URL_APP = "file://" + ROOT + "/index.html";

async function run(title, body) {
    let bad = 0, n = 0;
    const ok = (cond, name, info) => { n++; if (!cond) { bad++; console.log("  NG " + name + (info === undefined ? "" : "  " + JSON.stringify(info))); } };
    const browser = await chromium.launch();
    const errors = [];
    // 新しい画面を開きます。外への通信は止めます（routes で、代わりの返事を決められます）
    const open = async (o = {}) => {
        const ctx = await browser.newContext({ viewport: { width: o.width || 1366, height: o.height || 768 }, hasTouch: !!o.touch });
        const p = await ctx.newPage();
        p.setDefaultTimeout(15000);
        p.on("pageerror", e => errors.push(String(e)));
        await p.route(/^https?:/, r => (o.route && o.route(r)) || r.abort());
        p.boot = async (store = {}) => {
            await p.goto(URL_APP);
            await p.evaluate(s => { localStorage.clear(); localStorage.setItem("tour_done_v1", "1"); Object.keys(s).forEach(k => localStorage.setItem(k, s[k])); }, store);
            await p.reload();
            await p.ready();
        };
        p.ready = async () => {
            await p.waitForFunction(() => typeof shuffleSeats === "function");
            await p.addStyleTag({ content: "html body #classroom .seat.seat.seat { animation: none !important; }" }); // 座席の揺れを止めて、位置を安定させます
            await p.waitForTimeout(700);
            await p.evaluate(() => { const t = document.getElementById("tourOverlay"); if (t) t.remove(); });
        };
        p.sample = async () => { await p.evaluate(() => welcomeStartSample()); await p.waitForTimeout(700); await p.evaluate(() => { const t = document.getElementById("tourOverlay"); if (t) t.remove(); }); };
        p.shown = id => p.evaluate(i => { const e = document.getElementById(i); return !!e && !!e.getClientRects().length; }, id);
        p.text = sel => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent : ""; }, sel);
        await p.boot(o.store);
        return p;
    };
    try { await body({ open, ok, ROOT }); }
    catch (e) { bad++; console.log("  NG 途中で止まりました：" + (e && e.stack || e)); }
    ok(errors.length === 0, "JavaScript のエラーがない", errors.slice(0, 3));
    await browser.close();
    console.log((bad ? "NG  " : "OK  ") + title + "（" + (n - Math.min(bad, n)) + "/" + n + "）");
    process.exit(bad ? 1 : 0);
}
module.exports = { run, ROOT };
