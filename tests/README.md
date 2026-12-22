# テスト

アプリをブラウザで自動で動かして、壊れていないかを確かめます。GitHub では、公開の前に自動で動きます。失敗すると公開は止まります。

手元で動かす時：

```
npm install --no-save playwright@1.63.0
npx playwright install chromium
node tests/run.js          # 全部
node tests/run.js lock     # 名前に lock が入るものだけ
```
