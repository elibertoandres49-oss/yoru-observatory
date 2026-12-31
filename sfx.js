/* ============================================================================
   QISHの窝 · v17.8 拟音（Web Audio 现场合成，不加载任何音频文件）
   ---------------------------------------------------------------------------
   给翻页、胶片、漫画、集邮用的几下声音：
   · swish(dir)  翻页的风，方向决定上扫还是下扫
   · paper()     纸页摩擦，两下轻响
   · tap()       按钮的「嗒」
   · stamp()     盖章，闷响加一声脆的
   · chime()     集齐一套时的小三音
   · thud()      落地
   全部走一个 master，默认开着；关掉后写进 localStorage，下次还是关。
   ========================================================================== */
(function () {
  "use strict";

  var KEY = "qish-sfx-v1";
  var ctx = null;
  var master = null;
  var noise = null;
  var enabled = true;
  var lastAt = {};

  try {
    if (window.localStorage.getItem(KEY) === "off") enabled = false;
  } catch (error) { /* 隐私模式 */ }

  function ready() {
    if (!enabled) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.6;
        master.connect(ctx.destination);
      } catch (error) {
        ctx = null;
        return null;
      }
    }
    if (ctx.state === "suspended" && ctx.resume) {
      try { ctx.resume(); } catch (error) { /* 需要手势 */ }
    }
    return ctx;
  }

  function noiseBuffer() {
    if (noise || !ctx) return noise;
    var len = Math.floor(ctx.sampleRate * 1.4);
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    noise = buffer;
    return noise;
  }

  /* 翻页翻得太快时别把声音叠成一团 */
  function once(name, ms) {
    var now = Date.now();
    if (lastAt[name] && now - lastAt[name] < ms) return false;
    lastAt[name] = now;
    return true;
  }

  function grain(when, offset, duration, level, filterType, freq) {
    var src = ctx.createBufferSource();
    src.buffer = noiseBuffer();
    var filter = ctx.createBiquadFilter();
    filter.type = filterType || "highpass";
    filter.frequency.value = freq || 1200;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, level), when + duration * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    try { src.start(when, offset, duration + 0.02); } catch (error) { /* 别炸 */ }
    return { src: src };
  }

  function tone(when, from, to, duration, level, type) {
    var osc = ctx.createOscillator();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(from, when);
    if (to && to !== from) osc.frequency.exponentialRampToValueAtTime(to, when + duration);
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, level), when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain);
    gain.connect(master);
    try { osc.start(when); osc.stop(when + duration + 0.03); } catch (error) { /* 别炸 */ }
  }

  /* ---------------- 对外的几下 ---------------- */

  function swish(dir) {
    var c = ready();
    if (!c || !once("swish", 110)) return;
    var t = c.currentTime + 0.01;
    var forward = dir >= 0;
    var src = c.createBufferSource();
    src.buffer = noiseBuffer();
    var band = c.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 1.15;
    band.frequency.setValueAtTime(forward ? 720 : 2600, t);
    band.frequency.exponentialRampToValueAtTime(forward ? 2900 : 680, t + 0.24);
    var high = c.createBiquadFilter();
    high.type = "highpass";
    high.frequency.value = 420;
    var gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.2, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    src.connect(high);
    high.connect(band);
    band.connect(gain);
    gain.connect(master);
    try { src.start(t, 0.06, 0.34); } catch (error) { /* 别炸 */ }
    // 底下垫一点低频「呼」，纸页才有重量
    tone(t, forward ? 130 : 96, forward ? 88 : 128, 0.26, 0.05, "sine");
  }

  function paper() {
    var c = ready();
    if (!c || !once("paper", 90)) return;
    var t = c.currentTime + 0.01;
    grain(t, Math.random() * 0.5, 0.13, 0.14, "highpass", 1500);
    grain(t + 0.085, Math.random() * 0.5, 0.11, 0.07, "highpass", 2100);
  }

  function tap() {
    var c = ready();
    if (!c || !once("tap", 45)) return;
    var t = c.currentTime + 0.005;
    grain(t, Math.random() * 0.3, 0.035, 0.1, "bandpass", 2400);
    tone(t, 420, 190, 0.07, 0.07, "triangle");
  }

  function stamp() {
    var c = ready();
    if (!c || !once("stamp", 200)) return;
    var t = c.currentTime + 0.005;
    tone(t, 118, 46, 0.2, 0.24, "sine");
    grain(t, 0.1, 0.06, 0.16, "highpass", 2600);
  }

  function chime() {
    var c = ready();
    if (!c || !once("chime", 400)) return;
    var t = c.currentTime + 0.01;
    [880, 1108.7, 1318.5].forEach(function (freq, index) {
      tone(t + index * 0.075, freq, freq, 0.85 - index * 0.1, 0.075, "sine");
    });
    grain(t, 0.2, 0.18, 0.05, "highpass", 3200);
  }

  function thud() {
    var c = ready();
    if (!c || !once("thud", 160)) return;
    var t = c.currentTime + 0.005;
    tone(t, 140, 42, 0.22, 0.22, "sine");
    grain(t, Math.random() * 0.3, 0.07, 0.1, "lowpass", 900);
  }

  /* ---------------- 开关 ---------------- */
  function persist() {
    try { window.localStorage.setItem(KEY, enabled ? "on" : "off"); } catch (error) { /* 忽略 */ }
  }

  function setEnabled(next) {
    enabled = !!next;
    persist();
    if (enabled) {
      ready();
      tap();
    }
    syncButton();
    return enabled;
  }

  var button = null;
  function syncButton() {
    if (!button) return;
    button.setAttribute("data-on", enabled ? "1" : "0");
    button.setAttribute("aria-pressed", enabled ? "true" : "false");
    button.setAttribute("aria-label", enabled ? "关掉音效" : "打开音效");
    button.title = enabled ? "音效：开" : "音效：关";
    var label = button.querySelector("span");
    if (label) label.textContent = enabled ? "音效开" : "音效关";
  }

  /* 页脚挂一个小开关，点一下关掉，不会自己跑回来 */
  function mountButton() {
    var foot = document.querySelector(".footer-bottom");
    if (!foot || document.querySelector(".sfx-toggle")) return;
    button = document.createElement("button");
    button.type = "button";
    button.className = "sfx-toggle";
    button.innerHTML = '<i aria-hidden="true"></i><span>音效开</span>';
    button.addEventListener("click", function () {
      setEnabled(!enabled);
      if (enabled) chime();
    });
    foot.appendChild(button);
    syncButton();
  }

  /* 第一次真的点/按键时把音频上下文叫醒，浏览器只允许这样 */
  function unlock() {
    ready();
    window.removeEventListener("pointerdown", unlock, true);
    window.removeEventListener("keydown", unlock, true);
  }
  window.addEventListener("pointerdown", unlock, true);
  window.addEventListener("keydown", unlock, true);

  window.QishSfx = {
    swish: swish,
    paper: paper,
    tap: tap,
    stamp: stamp,
    chime: chime,
    thud: thud,
    unlock: unlock,
    toggle: function () { return setEnabled(!enabled); },
    get enabled() { return enabled; },
    set enabled(value) { setEnabled(value); }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountButton);
  } else {
    mountButton();
  }
  document.addEventListener("qish:content", mountButton);
})();
