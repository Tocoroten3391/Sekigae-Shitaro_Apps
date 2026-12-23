// 演出が終わるまで、当たる人がどこにも出ない（重複させない設定がオンの時）
const { run } = require("./helper");
run("演出の前に結果を出さない", async ({ open, ok }) => {
    for (const style of ["classic", "a", "b"]) for (const mode of ["通常", "焦らし", "早押し"]) {
        const p = await open({ store: { ui_style: style, ui_style_classic_moved: "1", nomination_buzzer: "0" } }); await p.sample();
        const r = await p.evaluate(async mode => {
            const wait = ms => new Promise(f => setTimeout(f, ms)), hist = () => document.getElementById("uisNomHist").textContent;
            document.getElementById("nominateExcludeToggle").checked = true;
            document.getElementById("nominateTeaseToggle").checked = mode === "焦らし";
            if (mode === "早押し") window.nominationBuzzerOn = () => true;
            enterNominationMode(); await wait(200);
            const out = [];
            for (let i = 0; i < 3; i++) {
                const before = nominatedHistoryList.length;
                pickRandomStudent();
                const win = nominatedHistoryList[nominatedHistoryList.length - 1], name = nominationNameParts(win), label = (name.no ? name.no + " " : "") + name.name;
                let leak = 0, frames = 0;
                while (isNominating) { await wait(40); if (!isNominating) break; frames++; if (hist().includes(label) || !hist().includes(before + " / ") || getNominationProgress().done !== before) leak++; if (frames === 5) { renderClassroom("none"); await wait(60); if (isNominating && document.querySelectorAll("#classroom .seat.is-already-nominated").length !== before) leak++; } }
                await wait(150);
                out.push({ leak, frames, shown: hist().includes(label) && hist().includes((before + 1) + " / ") });
            }
            return out;
        }, mode);
        ok(r.every(x => x.frames > 2 && !x.leak && x.shown), (style + " " + mode), r);
        await p.context().close();
    }
});
