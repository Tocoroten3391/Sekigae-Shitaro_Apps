// バックアップの案内が、座席・ボタンに重ならない（画面スタイルと広さを変えて）
const { run } = require("./helper");
run("案内の位置", async ({ open, ok }) => {
    for (const style of ["a", "b", ""]) for (const [width, height] of [[1366, 768], [1685, 811], [820, 700], [420, 800]]) {
        const p = await open({ width, height, store: style ? { ui_style: style } : {} }); await p.sample();
        const size = () => p.evaluate(() => { const s = [...document.querySelectorAll("#classroom .seat")].pop().getBoundingClientRect(); return Math.round(s.bottom + scrollY); });
        // 文字の読み込みで操作の帯の高さが変わることがあるので、落ち着いてから測ります
        await p.evaluate(async () => { await document.fonts.ready; dispatchEvent(new Event("resize")); }); await p.waitForTimeout(400);
        const before = await size();
        await p.evaluate(() => showBackupReminder("first")); await p.waitForTimeout(400);
        const hit = await p.evaluate(() => {
            const R = e => e.getBoundingClientRect(), a = R(document.getElementById("backupReminderBar"));
            const over = e => { const b = R(e); return b.width && b.height && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; };
            return { shown: a.height > 0 && a.left >= 0 && a.right <= innerWidth, over: [...document.querySelectorAll("#classroom .seat, .main-btn-wrapper button, #topBarContainer button, #configMenuBtn")].filter(over).map(e => e.id || e.className), low: Math.round(R([...document.querySelectorAll("#classroom .seat")].pop()).bottom - innerHeight) };
        });
        const tag = "スタイル" + (style || "既定") + " " + width + "x" + height;
        ok(hit.shown && !hit.over.length, tag + "：重ならない", hit);
        if (width >= 1366) ok(hit.low <= 0, tag + "：座席が画面に収まる", hit);
        await p.evaluate(() => hideBackupReminder()); await p.waitForTimeout(300);
        ok(Math.abs(await size() - before) <= 1, tag + "：閉じると元の大きさ", [before, await size()]);
        await p.context().close();
    }
});
