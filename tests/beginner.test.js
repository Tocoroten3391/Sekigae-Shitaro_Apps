// 初めて使う人：名簿のボタン、サンプル、空の名簿、バックアップの案内、ⓘと記号の説明
const { run } = require("./helper");
const PRESET = JSON.stringify([{ id: "c1", name: "1年1組", list: ["1 青木", "2 石川"], t: 1 }]);
run("初めて使う人の案内", async ({ open, ok }) => {
    const p = await open();
    const editor = () => p.shown("rosterEditorModalOverlay");
    await p.evaluate(() => welcomeOpenRoster()); ok(await editor(), "はじめの画面から名簿を作る画面へ");
    for (const f of ["shuffleSeats", "openShufflePreview", "openAbsentModal", "pickRandomStudent"]) {
        await p.boot(); await p.evaluate(n => window[n](), f); await p.waitForTimeout(200);
        ok(await p.evaluate(() => document.querySelectorAll(".toast-action").length) === 1, "名簿が空：ボタン付きの知らせ " + f);
        await p.click(".toast-action"); ok(await editor(), "ボタンで名簿を作る画面へ " + f);
    }
    await p.boot(); await p.evaluate(() => { shuffleSeats(); shuffleSeats(); });
    ok(await p.evaluate(() => document.querySelectorAll(".toast").length) === 1, "同じ知らせは重ならない");
    await p.boot(); await p.sample();
    ok(await p.shown("classStatusRealBtn"), "サンプル中：本物の名簿にするボタン");
    await p.evaluate(() => checkBackupReminder()); ok(!(await p.shown("backupReminderBar")), "サンプル中は、バックアップの案内を出さない");
    // 「他の操作」のⓘ
    await p.click("#btnMoreMenu"); await p.waitForTimeout(200);
    const tips = await p.evaluate(() => Array.from(document.querySelectorAll("#moreMenu .pop-tip-row")).map(r => ({ id: r.querySelector("button").id, vis: !!r.getClientRects().length, btn: !!r.querySelector("button").getClientRects().length, tip: r.querySelectorAll(".info-tip").length })));
    ok(tips.length >= 9 && tips.every(t => t.tip === 1 && t.vis === t.btn), "ⓘが1つずつ付き、隠れたボタンのⓘは出ない", tips);
    await p.hover("#moreMenu .pop-tip-row:has(#btnPreviewShuffle) .info-tip"); ok(/3つの案/.test(await p.text("#infoTipBox.is-show")), "触れると説明が出る");
    await p.click("#moreMenu .pop-tip-row:has(#btnPreviewShuffle) .info-tip"); ok(await p.shown("moreMenu") && !(await p.shown("shufflePreviewModalOverlay")), "ⓘを押しても、機能は動かない");
    await p.click("#btnPreviewShuffle"); await p.waitForTimeout(200); ok(await p.shown("shufflePreviewModalOverlay"), "ボタンは今まで通り動く");
    // 座席の記号
    await p.boot(); await p.sample();
    await p.hover('.seat[data-seat-index="1"] .seat-position');
    const t = await p.text("#infoTipBox.is-show"), lab = await p.text('.seat[data-seat-index="1"] .seat-position');
    ok(t.startsWith(lab + "は席の場所です。") && /前から1番目/.test(t), "記号の説明", t);
    await p.click('.seat[data-seat-index="1"] .seat-position'); await p.waitForTimeout(200); ok(await p.shown("seatModalOverlay"), "マウスで押すと、今まで通り座席の設定");
    const q = await open({ touch: true }); await q.sample();
    await q.tap('.seat[data-seat-index="1"] .seat-position'); await q.waitForTimeout(200);
    ok(/席の場所/.test(await q.text("#infoTipBox.is-show")) && !(await q.shown("seatModalOverlay")), "指で触れると説明だけ");
    await q.tap('.seat[data-seat-index="1"] .seat-name'); await q.waitForTimeout(200); ok(await q.shown("seatModalOverlay"), "名前に触れると、今まで通り座席の設定");
    // 案内は一度だけ
    await p.boot({ seat_shuffler_presets: PRESET });
    const nudge = () => p.evaluate(() => { checkBackupReminder(); return !document.getElementById("backupReminderBar").hidden; });
    ok(await nudge(), "初めての記録で、バックアップの案内"); await p.evaluate(() => backupReminderLater()); ok(!(await nudge()), "二度目は出ない");
});
