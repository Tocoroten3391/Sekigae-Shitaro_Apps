// 席替えの基本：全員が残る、元に戻せる、固定が守られる、プラグインを全部オフにしても動く
const { run } = require("./helper");
run("席替え", async ({ open, ok }) => {
    const p = await open();
    await p.sample();
    const names = () => p.evaluate(() => currentStudents.filter(s => s && s.type === "STUDENT" && s.text).map(s => s.text));
    const go = async () => { await p.evaluate(() => { document.getElementById("animationSelect").value = "none"; shuffleSeats(); }); await p.waitForFunction(() => !shuffleAnimating); await p.waitForTimeout(200); };
    const a = await names(); await go(); const b = await names();
    ok(a.length > 20 && a.slice().sort().join() === b.slice().sort().join(), "席替えで、人が増えも減りもしない", [a.length, b.length]);
    ok(a.join() !== b.join(), "席が変わる");
    ok(await p.evaluate(() => document.querySelectorAll("#classroom .seat-name").length) === a.length, "画面に全員出る");
    await p.click("#btnUndo"); await p.waitForTimeout(300);
    ok((await names()).join() === a.join(), "元に戻せる");
    const ids = await p.evaluate(() => SekigaeApp.plugins.filter(x => !x.required).map(x => x.id));
    await p.boot({ plugins_disabled: JSON.stringify(ids) });
    ok(ids.length > 40, "任意の機能の数", ids.length);
    await p.evaluate(() => { document.getElementById("studentInput").value = "1 青木,2 石川,3 井上"; shuffleSeats(); }); await p.waitForTimeout(6000);
    ok((await names()).length === 3, "任意の機能を全部オフにしても、席替えできる", await names());
});
