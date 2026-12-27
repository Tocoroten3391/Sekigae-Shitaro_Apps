// ==========================================
// 音の土台プラグイン（必須）：アラームや効果音の元になる、音を鳴らすしくみです。
// アプリの土台になる部分を、役割ごとに分けたファイルです。オフにはできません
// ==========================================
function updateVolumeUI() {
    const slider = $id('alarmVolumeSlider');
    const text = $id('volumeValueText');
    if (!slider || !text) return;
    
    alarmVolume = parseFloat(slider.value);
    text.textContent = Math.round(alarmVolume * 100) + '%';
    
    const percent = ((alarmVolume - parseFloat(slider.min)) / (parseFloat(slider.max) - parseFloat(slider.min))) * 100;
    slider.style.setProperty('--val', percent + '%');
}

function initAudio() {
    if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
            audioCtx = new AudioContext();
        }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// 全ての音をまとめる出力経路。音量が大きい時や音が重なった時の割れ（クリップ）をコンプレッサーで抑え、
// 響き（リバーブ）用の経路も用意する。

let audioBus = null;

let audioBusCtx = null;

function makeReverbImpulse(ctx, seconds = 1.8, decay = 2.6) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        for (let i = 0; i < length; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
        }
    }
    return buf;
}

function getAudioBus() {
    if (!audioCtx) return null;
    if (audioBus && audioBusCtx === audioCtx) return audioBus;
    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 20;
    comp.ratio.value = 10;
    comp.attack.value = 0.003;
    comp.release.value = 0.25;
    const master = audioCtx.createGain();
    master.gain.value = 0.85;
    comp.connect(master);
    master.connect(audioCtx.destination);

    const dry = audioCtx.createGain();
    dry.connect(comp);

    const wet = audioCtx.createGain();
    const conv = audioCtx.createConvolver();
    conv.buffer = makeReverbImpulse(audioCtx);
    wet.connect(conv);
    conv.connect(comp);

    audioBus = { dry: dry, wet: wet };
    audioBusCtx = audioCtx;
    return audioBus;
}

// 1つの音を鳴らす。クリック音が出ないよう、立ち上がりと余韻をなめらかにしている。
// opts: attack(立ち上がり秒) / release(消える秒) / decay(true: 叩いた直後から自然に減衰) /
//       vol(音量倍率) / filter(ローパス周波数) / detune(セント。少しずらした音を重ねて厚みを出す) /
//       harm(1オクターブ上の倍音の強さ) / wet(響きの量 0〜1)

function playTone(freq, startTime, duration, type = "sine", opts = {}) {
    if (!audioCtx) return;
    const bus = getAudioBus();
    if (!bus) return;

    const vol = alarmVolume * (opts.vol !== undefined ? opts.vol : 1);
    if (vol <= 0) return;
    const attack = Math.min(opts.attack !== undefined ? opts.attack : 0.012, duration / 3);
    const release = Math.min(opts.release !== undefined ? opts.release : 0.06, duration / 2);
    const endTime = startTime + duration;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + attack);
    if (opts.decay) {
        gain.gain.exponentialRampToValueAtTime(0.0001, endTime);
    } else {
        gain.gain.setValueAtTime(vol, Math.max(startTime + attack, endTime - release));
        gain.gain.linearRampToValueAtTime(0.0001, endTime);
    }

    let node = gain;
    if (opts.filter) {
        const lp = audioCtx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = opts.filter;
        lp.Q.value = 0.7;
        lp.connect(gain);
        node = lp;
    }
    gain.connect(bus.dry);
    if (opts.wet) {
        const send = audioCtx.createGain();
        send.gain.value = opts.wet;
        gain.connect(send);
        send.connect(bus.wet);
    }

    const addOsc = (f, t, level, cents) => {
        const osc = audioCtx.createOscillator();
        osc.type = t;
        osc.frequency.value = f;
        if (cents) osc.detune.value = cents;
        if (level === 1) {
            osc.connect(node);
        } else {
            const g = audioCtx.createGain();
            g.gain.value = level;
            osc.connect(g);
            g.connect(node);
        }
        osc.start(startTime);
        osc.stop(endTime + 0.03);
    };
    const main = opts.detune ? 0.6 : 1;
    addOsc(freq, type, main, 0);
    if (opts.detune) addOsc(freq, type, main, opts.detune);
    if (opts.harm) addOsc(freq * 2, "sine", opts.harm, 0);
}

// ベルや鐘の音。基本の音に、鐘らしい倍音（整数倍ではない音）を重ね、それぞれ違う速さで減衰させる。

function playBell(freq, startTime, ringTime = 2.0, vol = 1, wet = 0.55) {
    const partials = [
        { ratio: 1.0,  amp: 1.0,  life: 1.0 },
        { ratio: 2.0,  amp: 0.45, life: 0.75 },
        { ratio: 2.76, amp: 0.3,  life: 0.55 },
        { ratio: 4.07, amp: 0.16, life: 0.4 },
        { ratio: 5.4,  amp: 0.1,  life: 0.28 }
    ];
    partials.forEach(pt => {
        playTone(freq * pt.ratio, startTime, ringTime * pt.life, "sine", { attack: 0.004, decay: true, vol: vol * pt.amp * 0.55, wet: wet });
    });
}

// ---- 本物の楽器の音：lib の sound-samples.js、sound-samples-alarm.js、sound-samples-shuffle.js の録音を鳴らします。読み込めない時は、上の計算で作る音を鳴らします ----
const REAL_SOUND_LIBS = ["lib/sound-samples.js", "lib/sound-samples-alarm.js", "lib/sound-samples-shuffle.js"];
const REAL_SETS = { clave: ["clave1", "clave2"], vibes: ["vb3", "vb4", "vb5"], chime: ["hc4"], tube: ["tb1", "tb2", "tb3", "tb4"], harp: ["ha1", "ha2", "ha3", "ha4", "ha5", "ha6"], pop: ["kup"], clock: ["clk"], siren: ["sir"] };
const realBuffers = {};
let realSoundReady = null;   // 読み込みの約束（1回だけ）
let realLastClave = "";
let realAlarmGains = [];     // 鳴っているアラーム（止めた時に、すっと消すため）

// 指名とアラームの録音を先に、席替えの録音を後に読み込みます
function loadRealSounds() {
    if (!realSoundReady) realSoundReady = REAL_SOUND_LIBS.reduce((p, f) => p.then(a => loadRealFile(f).then(b => a && b)), Promise.resolve(true));
    return realSoundReady;
}
function loadRealFile(file) {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OC) return Promise.resolve(false);
    return new Promise((done, fail) => {
        const s = document.createElement("script");
        s.src = file; s.onload = done; s.onerror = fail;
        document.head.appendChild(s);
    }).then(async () => {
        const ctx = new OC(1, 1, 44100), src = window.SEKIGAE_SAMPLES;
        window.SEKIGAE_SAMPLES = null;   // 元のデータは、鳴らせる形にしたら手放します
        for (const k of Object.keys(src)) {
            const bin = atob(src[k][1]), u = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
            const buf = await new Promise((ok, ng) => { const r = ctx.decodeAudioData(u.buffer, ok, ng); if (r && r.catch) r.catch(ng); });
            realBuffers[k] = { hz: src[k][0], buf: buf };
        }
        return true;
    }).catch(() => false);
}

function realSetReady(set) { return !!audioCtx && REAL_SETS[set].every(k => realBuffers[k]); }

function playRealSample(key, start, vol, rate, wet) {
    const bus = getAudioBus(), v = alarmVolume * vol;
    if (!bus || v <= 0) return null;
    const src = audioCtx.createBufferSource(), gain = audioCtx.createGain();
    src.buffer = realBuffers[key].buf;
    src.playbackRate.value = rate;
    gain.gain.value = v;
    src.connect(gain); gain.connect(bus.dry);
    if (wet) { const w = audioCtx.createGain(); w.gain.value = wet; gain.connect(w); w.connect(bus.wet); }
    src.start(start);
    return { gain: gain, src: src };
}

// 出したい高さに一番近い録音を選び、少しだけ速さを変えて、高さを合わせます
function playRealNote(set, freq, start, vol, wet) {
    let best = REAL_SETS[set][0];
    REAL_SETS[set].forEach(k => { if (Math.abs(Math.log(realBuffers[k].hz / freq)) < Math.abs(Math.log(realBuffers[best].hz / freq))) best = k; });
    return playRealSample(best, start, vol, freq / realBuffers[best].hz, wet);
}

// 指名とルーレットの「カチッ」：拍子木。毎回、録音と、高さと、大きさを、少しずつ変えます
function playPickTick(start, heavy) {
    if (!realSetReady("clave")) {
        if (heavy) playTone(900, start, 0.06, "square", { filter: 2400, attack: 0.001, release: 0.045, vol: 0.2 });
        else playTone(1700, start, 0.03, "square", { filter: 3800, attack: 0.001, release: 0.02, vol: 0.12 });
        return;
    }
    realLastClave = realLastClave === "clave1" ? "clave2" : "clave1";
    playRealSample(realLastClave, start, (heavy ? 0.75 : 0.525) * (0.8 + Math.random() * 0.2), (heavy ? 0.66 : 1) * (0.96 + Math.random() * 0.08), 0.06);
}

// 名前が決まった時の音：ビブラフォン
function playPickWin(start) {
    const notes = [784, 988, 1175, 1568];
    if (!realSetReady("vibes")) { notes.forEach((f, i) => playBell(f, start + i * 0.09, 1.1, 0.55, 0.4)); return; }
    notes.forEach((f, i) => playRealNote("vibes", f, start + i * 0.09 + (i ? Math.random() * 0.02 - 0.01 : 0), 0.269 * [0.7, 0.75, 0.85, 1][i], 0.25));
}

// アラームの音：set の録音で、notes を gap 秒おきに鳴らします。録音がまだなら、false を返します
function playRealAlarm(set, notes, start, gap, vol) {
    if (!realSetReady(set)) return false;
    realAlarmGains = realAlarmGains.filter(x => !x.ended);
    notes.forEach((f, i) => {
        const n = playRealNote(set, f, start + i * gap, vol * (0.92 + Math.random() * 0.08), 0.2);
        if (n) { n.src.onended = () => { n.ended = true; }; realAlarmGains.push(n); }
    });
    return true;
}
// 高さを変えない録音のアラーム（電子音、目覚まし時計、サイレンの笛）：times 秒の所で1回ずつ鳴らします。len を書くと、その秒数で切ります
function playRealAlarmHit(set, times, start, vol, len) {
    if (!realSetReady(set)) return false;
    realAlarmGains = realAlarmGains.filter(x => !x.ended);
    times.forEach(d => {
        const n = playRealSample(REAL_SETS[set][0], start + d, vol, 1, 0.05);
        if (!n) return;
        if (len) { n.gain.gain.setTargetAtTime(0, start + d + len, 0.04); n.src.stop(start + d + len + 0.3); }
        n.src.onended = () => { n.ended = true; }; realAlarmGains.push(n);
    });
    return true;
}
function stopRealAlarm() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    realAlarmGains.forEach(n => { if (!n.ended) { n.gain.gain.setTargetAtTime(0, t, 0.06); n.src.stop(t + 0.4); } });
    realAlarmGains = [];
}

// ---- 本体への登録（必須：オン・オフの切り替えはできません） ----
SekigaeApp.registerPlugin({
    id: "sound",
    name: "音の土台",
    version: "1.3",
    required: true,
    description: "アラームや効果音の元になる、音を鳴らすしくみです。",
    mount() {
        // 起動の邪魔をしないように、画面が出て、手が空いてから読み込みます
        setTimeout(() => { if (window.requestIdleCallback) requestIdleCallback(loadRealSounds, { timeout: 3000 }); else loadRealSounds(); }, 2000);
    }
});
