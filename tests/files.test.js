// ファイルのそろい方：版と更新履歴、プラグインの一覧、配る zip の中身
const fs = require("fs"), path = require("path"), vm = require("vm");
const { spawnSync } = require("child_process");
const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log("  NG " + m); } };
const ver = read("script.js").match(/const APP_VERSION = "([^"]+)"/)[1];
const ctx = {}; vm.runInNewContext(read("changelog.js").replace(/^const /m, "var "), ctx);
ok(ctx.LOCAL_CHANGELOG[0].version === ver, "更新履歴の先頭が、今の版と同じ");
ok(JSON.stringify(ctx.LOCAL_CHANGELOG) === JSON.stringify(JSON.parse(read("server/changelog.json"))), "changelog.js と changelog.json が同じ");
ok(spawnSync(process.execPath, [path.join(ROOT, "tools/sync_plugin_catalog.js")]).status === 0, "プラグインの一覧がそろっている");
const srcs = Array.from(read("index.html").matchAll(/<script src="([^":]+)"/g)).map(m => m[1]);
srcs.forEach(f => ok(fs.existsSync(path.join(ROOT, f)), "ファイルがある：" + f));
// アプリが使うフォルダが、配る zip に入っているか
const zipLine = (read(".github/workflows/release.yml").match(/zip -qr .*/) || [""])[0];
["index.html", "script.js", "style.css", "changelog.js", "icons", "plugins", "lib"].forEach(f => ok(new RegExp("\\s" + f.replace(".", "\\.") + "(\\s|$)").test(zipLine), "配る zip に入る：" + f));
// 絵文字を使わない（数字と #、*、©®™ は除く）。アイコンの名前は、形の一覧（UIS_PICO）にあるものだけ
const code = ["index.html", "script.js", "style.css"].concat(fs.readdirSync(path.join(ROOT, "plugins")).map(f => "plugins/" + f));
const shapes = new Set(Array.from((read("plugins/ui-styles.js").match(/const UIS_PICO = \{[\s\S]*?\n\};/) || [""])[0].matchAll(/^    (\w+): "/gm)).map(m => m[1]));
ok(shapes.size > 100, "アイコンの形の一覧が読める");
code.forEach(f => {
    const t = read(f);
    const emo = t.match(/(?![0-9#*©®™])\p{Emoji}/gu);
    ok(!emo, "絵文字がない：" + f + " " + (emo || []).slice(0, 5).join(""));
    Array.from(t.matchAll(/(?:data-pico="|data-ico="|\bico\("|\bsetIco\([^,;]+, "|\bicon: ")(\w+)"/g)).forEach(m => ok(shapes.has(m[1]), "アイコンの形がある：" + f + " " + m[1]));
});
console.log((bad ? "NG  " : "OK  ") + "ファイルのそろい方"); process.exit(bad ? 1 : 0);
