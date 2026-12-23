// クラシックの指名：座席と、名前・ボタンが重ならない。終わると元の画面に戻る
const { run } = require("./helper");
run("クラシックの指名画面", async ({ open, ok }) => {
    const store = { ui_style: "classic", ui_style_classic_moved: "1" };
    for (const [width, height] of [[1366, 768], [1685, 811], [1024, 700], [900, 600]]) {
        const p = await open({ width, height, store }); await p.sample(); await p.waitForTimeout(1500);
        const seat = () => p.evaluate(() => { const r = document.querySelector("#classroom .seat").getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)].join(); });
        const before = await seat();
        await p.evaluate(() => { document.getElementById("nominateExcludeToggle").checked = true; enterNominationMode(); }); await p.waitForTimeout(700);
        const look = () => p.evaluate(() => {
            const R = e => e.getBoundingClientRect(), hit = (a, b) => a.width && b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
            const parts = ["#uisNomCard", "#btnGiantNominate", "#uisNomHist", "#uisNomExit"].map(s => document.querySelector(s)), seats = [...document.querySelectorAll("#classroom .seat:not(.is-nominated)")];
            const names = [...document.querySelectorAll("#classroom .seat-name")].filter(e => e.scrollWidth > e.parentElement.clientWidth + 1).length;
            return { hidden: parts.filter(e => !R(e).width).length, over: seats.filter(s => parts.some(q => hit(R(s), R(q)))).length, out: seats.concat(parts).filter(e => R(e).bottom > innerHeight + 1 || R(e).right > innerWidth + 1).length, toast: [...document.querySelectorAll(".toast")].some(t => hit(R(t), R(document.querySelector("#uisNomExit")))), names };
        });
        const good = v => !v.hidden && !v.over && !v.out && !v.toast && !v.names, tag = width + "x" + height;
        let v = await look(); ok(good(v), tag + "：始めた時に重ならない", v);
        await p.click("#btnGiantNominate"); await p.waitForFunction(() => document.querySelector("#uisNomCard.is-decided"), null, { timeout: 20000 }); await p.waitForTimeout(500);
        v = await look(); ok(good(v), tag + "：当たった時に重ならない", v);
        const same = await p.evaluate(() => document.querySelector("#classroom .seat.is-nominated .seat-name").textContent.trim() === document.querySelector(".uis-nc-nm b").textContent.trim());
        ok(same, tag + "：席と右の名前が同じ人");
        await p.click("#uisNomExit"); await p.waitForTimeout(700);
        ok(await seat() === before && !(await p.shown("uisNomCard")), tag + "：終わると元の画面", [before, await seat()]);
        await p.context().close();
    }
    const q = await open({ width: 420, height: 800, store }); await q.sample(); await q.evaluate(() => enterNominationMode()); await q.waitForTimeout(600);
    ok(await q.shown("nominateNameDisplay") && !(await q.shown("uisNomCard")), "せまい画面は今まで通り");
    const t = await open({ store }); await t.sample(); await t.evaluate(() => { document.getElementById("nominateTextOnlyToggle").checked = true; enterNominationMode(); }); await t.waitForTimeout(600);
    ok(await t.shown("nominateNameDisplay") && !(await t.shown("uisNomCard")) && !(await t.shown("classroom")), "文字だけの指名は今まで通り");
});
