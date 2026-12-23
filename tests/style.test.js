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
});
