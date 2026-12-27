// 楽器の録音：読み込めて鳴る、大きさが前の音と近い、録音がない時は前の音で鳴る、止めると消える
const { run } = require("./helper");
run("楽器の音", async ({ open, ok }) => {
    const p = await open();
    const loaded = await p.evaluate(() => loadRealSounds());
    ok(loaded && await p.evaluate(() => Object.keys(realBuffers).length) === 50, "録音を全部読み込める", loaded);
    // 音を書き出して、録音で鳴ったかと、大きさを調べます
    const play = (kind, real) => p.evaluate(async ([kind, real]) => {
        const ALARMS = ["beep", "digital", "chime", "mellow", "warning", "bell"], keep = Object.assign({}, realBuffers);
        if (!real) Object.keys(realBuffers).forEach(k => delete realBuffers[k]);
        const c = new OfflineAudioContext(1, 44100 * 7, 44100), org = c.createOscillator.bind(c); let osc = 0;
        c.createOscillator = () => { osc++; return org(); };
        audioCtx = c; audioBus = null; alarmVolume = 1;
        const now = 0.05;
        if (kind === "tick") for (let i = 0; i < 14; i++) playPickTick(now + i * 0.07, false);
        if (kind === "heavy") for (let i = 0; i < 4; i++) playPickTick(now + i * 0.25, true);
        if (kind === "win") playPickWin(now);
        if (ALARMS.includes(kind)) { alarmType = kind; playAlarmPattern(); }
        if (kind.startsWith("1回")) { alarmType = kind.slice(2); const keepInit = initAudio, keepSilent = isSilentTestMode; window.initAudio = () => {}; isSilentTestMode = false; playSingleBeep(); window.initAudio = keepInit; isSilentTestMode = keepSilent; }
        Object.assign(realBuffers, keep);
        const x = (await c.startRendering()).getChannelData(0), W = 17640; let best = 0, peak = 0;
        for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
        for (let s = 0; s + W < x.length; s += 2205) { let e = 0; for (let i = s; i < s + W; i++) e += x[i] * x[i]; best = Math.max(best, Math.sqrt(e / W)); }
        audioCtx = null; audioBus = null; realAlarmGains = [];
        return { osc, db: 20 * Math.log10(best + 1e-9), peak };
    }, [kind, real]);
    for (const k of ["tick", "heavy", "win", "chime", "bell", "beep", "digital", "mellow", "warning"]) {
        const a = await play(k, false), b = await play(k, true);
        ok(a.osc > 0 && a.peak > 0.01, k + "：録音がない時は、前の音で鳴る", a);
        ok(b.osc === 0 && Math.abs(a.db - b.db) < 4 && b.peak < 1, k + "：録音で鳴り、大きさが前と近い", [a, b]);
    }
    for (const k of ["beep", "digital", "mellow", "warning", "chime", "bell"]) {
        const b = await play("1回" + k, true);
        ok(b.osc === 0 && b.peak > 0.05 && b.peak < 1, k + "：途中のベルの1回だけの音も、録音で鳴る", b);
    }
    // 席替えの音：全部の演出が録音で鳴り、割れない。録音がない時は前の音で鳴る
    const shuffle = await p.evaluate(async () => {
        const modes = [...document.querySelectorAll("#animationSelect option")].map(o => o.value).filter(v => !["slot", "drumroll", "slotstop", "random", "none"].includes(v)).concat("impact");
        const jobs = modes.map(m => [m, () => playShuffleAnimationSound(m)]).concat([["連打", () => playDrumRollSound(1.9)], ["ジャン", playDrumImpactSound], ["回る", () => playSlotTickSound(3)], ["止まる0", () => playSlotLockSound(0)], ["止まる8", () => playSlotLockSound(8)], ["決まった", playSlotFinishSound], ["777", playSlotJackpotSound]]);
        const org = initAudio; window.initAudio = () => {}; isSilentTestMode = false; document.getElementById("shuffleSoundToggle").checked = true; alarmVolume = 1;
        const keep = Object.assign({}, realBuffers), out = [];
        for (const real of [true, false]) {
            if (!real) Object.keys(realBuffers).forEach(k => delete realBuffers[k]);
            for (const [name, f] of jobs) {
                const c = new OfflineAudioContext(1, 44100 * 5, 44100); let calc = 0;
                for (const k of ["createOscillator"]) { const o = c[k].bind(c); c[k] = () => { calc++; return o(); }; }
                audioCtx = c; audioBus = null; noiseBuffer = null; f(); const noise = noiseBuffer !== null;
                const x = (await c.startRendering()).getChannelData(0); let pk = 0; for (const v of x) pk = Math.max(pk, Math.abs(v));
                if (pk < 0.02 || pk > 1.05 || (real ? calc > 0 || noise : !calc && !noise)) out.push([name, real, +pk.toFixed(3), calc, noise]);
            }
        }
        Object.assign(realBuffers, keep); audioCtx = null; audioBus = null; noiseBuffer = null; window.initAudio = org; alarmVolume = 0.5;
        return { n: jobs.length, out };
    });
    ok(shuffle.n > 38 && !shuffle.out.length, "席替えの音が全部録音で鳴る。ない時は前の音で鳴る", shuffle);
    // 実際の指名と、アラームの停止
    await p.sample();
    const r = await p.evaluate(async () => {
        const wait = ms => new Promise(f => setTimeout(f, ms)); let n = 0; const org = AudioContext.prototype.createBufferSource;
        AudioContext.prototype.createBufferSource = function () { n++; return org.call(this); };
        enterNominationMode(); pickRandomStudent(); while (isNominating) await wait(50); await wait(200);
        const nominate = n; alarmType = "chime"; isContinuousAlarm = false; isSilentTestMode = false; playAlarmSound(); const on = realAlarmGains.length; stopAlarmSound();
        const off = realAlarmGains.length; n = 0; isSilentTestMode = true; playAlarmSound(); pickRandomStudent(); while (isNominating) await wait(50);
        return { nominate, on, off, silent: n };
    });
    ok(r.nominate >= 15, "指名で録音が鳴る", r); ok(r.on === 4 && r.off === 0, "アラームを止められる", r); ok(r.silent === 0, "サイレントモードでは鳴らない", r);
});
