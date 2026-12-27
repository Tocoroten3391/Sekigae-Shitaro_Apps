// ロックと復旧コード
const { run } = require("./helper");
run("ロックと復旧コード", async ({ open, ok }) => {
    const p = await open();
    const locked = () => p.evaluate(() => isAppLocked()), err = () => p.text("#lockModalError");
    const ask = async () => { await p.evaluate(() => { closeLockModal(); if (!isAppLocked()) lockApp(); onLockButton(); }); await p.waitForTimeout(200); };
    const submit = async f => { await p.waitForTimeout(150); /* 開いた直後に、入力欄へ移る動き（50ミリ秒後）を待ちます */ for (const k of Object.keys(f)) await p.fill("#" + k, f[k]); await p.click("#lockModalOkBtn"); await p.waitForTimeout(900); };
    const recover = (c, n) => submit({ lockRecoveryInput: c, lockNewPinInput: n, lockConfirmPinInput: n });
    const done = async () => { await p.check("#lockCodeSaved"); await p.click("#lockCodeDoneBtn"); await p.waitForTimeout(300); };
    await p.evaluate(() => onLockButton()); await submit({ lockNewPinInput: "4321", lockConfirmPinInput: "4321" });
    ok(await locked() && await p.shown("lockRecoveryOverlay"), "決めるとロックされ、復旧コードが出る");
    const code = await p.text("#lockCodeBox"); await done();
    ok(!(await p.evaluate(c => JSON.stringify(localStorage).includes(c), code)), "コードそのものは残さない");
    await p.reload(); await p.ready(); ok(await locked(), "開き直してもロック中");
    await ask(); await p.click("#lockForgotBtn"); await recover("AAAAA-BBBBB", "5555");
    ok(await locked() && /違います/.test(await err()), "違うコードでは解除しない", [await locked(), await err()]);
    await recover(code.toLowerCase(), "5555"); ok(!(await locked()), "正しいコードで解除"); await done();
    await ask(); await submit({ lockPinInput: "4321" }); ok(await locked(), "古い番号は使えない");
    await p.click("#lockForgotBtn"); await recover(code, "7777"); ok(await locked(), "使ったコードは使えない");
    await ask(); await submit({ lockPinInput: "5555" }); ok(!(await locked()), "新しい番号で解除");
    await ask(); for (let i = 0; i < 5; i++) await submit({ lockPinInput: "0000" });
    ok(/30秒/.test(await err()), "5回間違えると待つ", await err());
});
