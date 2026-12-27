// 画面スタイル：クラシックの人は一度だけシンプルに変わる。選び直したクラシックと、黒板はそのまま
const { run } = require("./helper");
run("画面スタイルの切り替え", async ({ open, ok }) => {
    const p = await open();
    const now = () => p.evaluate(() => ({ saved: localStorage.getItem("ui_style"), cls: ["a", "b", "classic"].filter(v => document.body.classList.contains("ui-style-" + v)).join(), sel: document.getElementById("uiStyleSelect").value, toast: /シンプル/.test(document.getElementById("toastContainer").textContent) }));
    await p.boot({ ui_style: "classic" }); let v = await now();
    ok(v.saved === "a" && v.cls === "a" && v.sel === "a" && v.toast, "クラシックの人はシンプルになり、知らせが出る", v);
    await p.click(".toast-action"); ok((await now()).cls === "classic", "知らせのボタンで戻せる", await now());
    await p.reload(); await p.ready(); v = await now();
    ok(v.cls === "classic" && !v.toast, "選び直したクラシックは、開き直しても残る", v);
    await p.boot({ ui_style: "b" }); v = await now(); ok(v.cls === "b" && !v.toast, "黒板の人は変わらない", v);
    await p.boot(); v = await now(); ok(v.cls === "a" && !v.toast, "初めての人には知らせを出さない", v);
    // アイコン：必須のプラグインなので、オフの記録が残っていても出る
    ok(await p.evaluate(() => { try { SekigaeApp.setEnabled && SekigaeApp.setEnabled("ui-styles", false); } catch (e) { /* 何もしない */ } return SekigaeApp.isRequired("ui-styles") && SekigaeApp.isEnabled("ui-styles"); }), "画面スタイルは必須で、オフにできない");
    await p.reload(); await p.ready(); await p.sample();
    const ic = await p.evaluate(() => { toggleAnimGallery(); const e = document.querySelector(".gal-try .pico"), r = e && e.getBoundingClientRect(), c = e && getComputedStyle(e, "::before"); return { w: r && Math.round(r.width), mask: !!c && /svg/.test(c.maskImage || c.webkitMaskImage), rail: document.querySelectorAll("#configMenuBtn .pico").length }; });
    ok(ic.w >= 14 && ic.mask && ic.rail === 0, "線のアイコンが出て、二重にならない", ic);
    // 何もしていない間、アイコンの付け直しが回り続けない
    const n = await p.evaluate(async () => { closeGallery(); await new Promise(r => setTimeout(r, 800)); let n = 0; const o = uisIconPass; uisIconPass = function () { n++; return o.apply(this, arguments); }; await new Promise(r => setTimeout(r, 2000)); uisIconPass = o; return n; });
    ok(n < 15, "待っている間に、付け直しが回り続けない", n);
});
