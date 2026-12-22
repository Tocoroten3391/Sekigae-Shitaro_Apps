// 全部のテストを順に動かします：node tests/run.js
const { spawnSync } = require("child_process");
const fs = require("fs"), path = require("path");
const list = fs.readdirSync(__dirname).filter(f => /\.test\.m?js$/.test(f)).filter(f => !process.argv[2] || f.includes(process.argv[2])).sort();
const bad = list.filter(f => spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: "inherit", timeout: 300000 }).status !== 0);
console.log(bad.length ? "\n失敗：" + bad.join(", ") : "\n全て通りました（" + list.length + "本）");
process.exit(bad.length || !list.length ? 1 : 0);
