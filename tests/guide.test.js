// 使い方：説明が、折りたたみの外に出ない。空の折りたたみが見えない
const { run } = require("./helper");
run("使い方", async ({ open, ok }) => {
    const p = await open();
    const check = async name => {
        const r = await p.evaluate(() => {
            const g = document.querySelector(".usage-guide"), out = [];
            g.querySelectorAll(".usage-group").forEach(x => Array.from(x.children).forEach(c => { if (c.tagName !== "DETAILS" && !c.classList.contains("usage-group-title") && c.textContent.trim()) out.push(c.textContent.trim().slice(0, 20)); }));
            const li = Array.from(g.querySelectorAll("li")).filter(x => !x.closest("details")).length;
            const empty = Array.from(g.querySelectorAll("details")).filter(d => !d.querySelector("li, details") && getComputedStyle(d).display !== "none").length;
            return { out, li, empty };
        });
        ok(!r.out.length && !r.li && !r.empty, name, r);
    };
    await check("全部オン");
    const ids = await p.evaluate(() => SekigaeApp.plugins.filter(x => !x.required).map(x => x.id));
    await p.boot({ plugins_disabled: JSON.stringify(ids) }); await check("全部オフ");
    for (const k of [0, 1]) { await p.boot({ plugins_disabled: JSON.stringify(ids.filter((_, i) => i % 2 === k)) }); await check("半分オフ " + k); }
});
