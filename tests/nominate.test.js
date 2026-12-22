// 指名：順番リストのとおりに当たる、終わるとランダム、設定では中身を伏せる
const { run } = require("./helper");
run("指名と順番リスト", async ({ open, ok }) => {
    const p = await open(); await p.sample();
    const r = await p.evaluate(() => {
        const t = currentStudents.filter(s => s && s.type === "STUDENT" && s.text).map(s => s.text), seats = t.map(x => ({ data: { text: x } }));
        const pick = () => pickSeatWeightedByHistory(seats).data.text;
        nqSave({ on: true, list: [t[5], "いない人", t[2]] });
        const got = [pick(), pick()], rest = nqState().list, after = pick();
        nqSave({ on: false, list: [t[1]] }); pick();
        return { ok: got[0] === t[5] && got[1] === t[2], rest, after: t.includes(after), off: nqState().list.length };
    });
    ok(r.ok, "順番どおりに当たる", r); ok(r.rest.join() === "いない人", "当たった人だけ外れる", r); ok(r.after, "終わるとランダム"); ok(r.off === 1, "オフの時は使わない");
    const name = await p.evaluate(() => { const t = currentStudents.find(s => s && s.text).text; nqSave({ on: true, list: [t] }); nqRender(); return nqLabel(t); });
    const inner = () => p.evaluate(() => ({ html: document.getElementById("nqPanel").textContent, hidden: document.getElementById("nqBody").hidden }));
    let v = await inner(); ok(v.hidden && !v.html.includes(name), "普段は閉じていて、名前がどこにもない", v);
    await p.evaluate(() => { toggleConfigMenu(); document.getElementById("nqOpenBtn").click(); });
    v = await inner(); ok(!v.hidden && v.html.includes(name), "開くと名前が出る");
    await p.evaluate(() => toggleConfigMenu()); await p.waitForTimeout(100);
    v = await inner(); ok(v.hidden && !v.html.includes(name), "設定を閉じると、また伏せる", v);
    await p.evaluate(() => { nqSave({ on: false, list: [] }); startNominationMode && startNominationMode(); }).catch(() => {});
});
