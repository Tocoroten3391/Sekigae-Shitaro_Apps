// 不具合の報告：状況の表示。中継役が使えない時は、GitHub に直接聞く
const { run } = require("./helper");
run("送った報告の状況", async ({ open, ok }) => {
    let down = false; const hits = { relay: 0, gh: 0 };
    const reply = (r, o) => { r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(o) }); return true; };
    const p = await open({ route: r => {
        const u = r.request().url();
        if (u.includes("workers.dev/status")) { hits.relay++; return down ? false : reply(r, { ok: true, items: { 4: { found: true, state: "done", replies: 1, reply: "直しました" }, 5: { found: true, state: "open", replies: 0, reply: "" } } }); }
        if (u.startsWith("https://api.github.com/")) { hits.gh++; return reply(r, { state: "open", comments: 0 }); }
        return false;
    } });
    const sent = JSON.stringify([{ n: 5, url: "https://github.com/x/5", kind: "idea", title: "二つ目", t: 2 }, { n: 4, url: "https://github.com/x/4", kind: "bug", title: "一つ目", t: 1 }]);
    const store = { feedback_sent_v1: sent, feedback_seen_v1: JSON.stringify({ 4: "open:0", 5: "open:0" }), feedback_checked_at_v1: String(Date.now()) };
    await p.boot(store); await p.evaluate(() => openFeedback()); await p.waitForTimeout(600);
    const s = n => p.text('#fbOverlay .fb-state[data-n="' + n + '"]');
    ok(/新しい動き.*対応済み.*直しました/.test(await s(4)), "対応済みと返信", await s(4)); ok(/受付中/.test(await s(5)), "受付中"); ok(hits.gh === 0, "中継役だけに聞く", hits);
    down = true; await p.boot(store); await p.evaluate(() => openFeedback()); await p.waitForTimeout(800);
    ok(hits.gh === 2 && /受付中/.test(await s(4)), "中継役が使えない時は GitHub に聞く", hits);
});
