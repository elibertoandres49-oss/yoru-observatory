/* ============================================================================
   QISHの窝 · v17.7 桌宠 梓（重做）
   ---------------------------------------------------------------------------
   和上一版（四张图轮播 + 圆框）的区别：
   · 不再是卡片框，她直接站在页面上，脚下有影子
   · 按住就能拎起来拖走，松手落地会压一下再弹回来，位置记住
   · 双击 / 长按出小菜单：换姿势、回角落、藏起来
   · 会自己呼吸、朝鼠标歪头、发呆久了打盹、隔一会儿自己换个姿势说句话
   · 点一下 = 嗯一声 + 冒心；拖得猛了落地会说「咚」
   reduced-motion 下保留点和对话，去掉晃动、心、呼吸。
   ========================================================================== */
(function () {
  "use strict";

  var root = document.getElementById("desk-pet");
  var button = document.getElementById("desk-pet-btn");
  var art = document.getElementById("desk-pet-art");
  var bubble = document.getElementById("desk-pet-bubble");
  var menu = document.getElementById("desk-pet-menu");
  if (!root || !button || !art || !bubble) return;

  var POS_KEY = "qish-pet-pos-v2";
  var HIDE_KEY = "qish-pet-hidden-v2";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  var poses = [
    { name: "wave", src: "./assets/desk-pet/wave.webp", line: "你好，我是梓。" },
    { name: "cat", src: "./assets/desk-pet/cat.webp", line: "抱一下，心情好了。" },
    { name: "question", src: "./assets/desk-pet/question.webp", line: "今天想看哪部番？" },
    { name: "sleep", src: "./assets/desk-pet/sleep.webp", line: "走开一下，马上回来。" }
  ];
  var chatter = ["我在。", "这页好看。", "别熬夜。", "喝水。", "放首歌吧。", "我在这儿站着。"];

  var index = 0;
  var bubbleTimer = 0;
  var animTimer = 0;
  var idleTimer = 0;
  var chatterTimer = 0;
  var asleep = false;
  var hidden = false;
  var restoreChip = null;

  var tilt = { x: 0, y: 0, r: 0 };
  var tiltTarget = { x: 0, y: 0, r: 0 };
  var tiltRaf = 0;
  var tiltLast = 0;

  var drag = {
    active: false,
    moved: false,
    id: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastT: 0,
    vel: 0,
    base: null
  };
  var pressTimer = 0;
  var lastTap = 0;

  var IDLE_SLEEP_MS = 40000;

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function persist(key, value) {
    try {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, String(value));
    } catch (error) { /* 隐私模式 */ }
  }

  function read(key) {
    try { return window.localStorage.getItem(key) || ""; } catch (error) { return ""; }
  }

  /* ---------------- 说话 / 小动作 ---------------- */
  function speak(text, ms) {
    bubble.textContent = text;
    bubble.classList.add("is-speaking");
    window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(function () {
      bubble.classList.remove("is-speaking");
    }, ms || 3000);
  }

  function play(cls, ms) {
    root.classList.remove(cls);
    void art.offsetWidth;
    root.classList.add(cls);
    window.clearTimeout(animTimer);
    animTimer = window.setTimeout(function () { root.classList.remove(cls); }, ms || 600);
  }

  function heart(count) {
    if (reduce.matches) return;
    var total = count || 1;
    for (var i = 0; i < total; i += 1) {
      (function (n) {
        window.setTimeout(function () {
          var node = document.createElement("span");
          node.className = "desk-pet-heart";
          node.setAttribute("aria-hidden", "true");
          node.textContent = "♥";
          node.style.setProperty("--dx", (Math.random() * 30 - 15).toFixed(0) + "px");
          node.style.setProperty("--rot", (Math.random() * 20 - 10).toFixed(0) + "deg");
          root.appendChild(node);
          node.addEventListener("animationend", function () {
            if (node.parentNode) node.parentNode.removeChild(node);
          });
          window.setTimeout(function () {
            if (node.parentNode) node.parentNode.removeChild(node);
          }, 1100);
        }, n * 90);
      })(i);
    }
  }

  function setPose(next) {
    index = ((next % poses.length) + poses.length) % poses.length;
    art.src = poses[index].src;
    root.dataset.pose = poses[index].name;
  }

  function sleepLabel(on) {
    button.setAttribute("aria-label", on ? "梓在打盹，点一下叫醒" : "桌宠梓：点一下互动，按住能拖走");
    button.title = on ? "梓在打盹…" : "点一下互动，按住拖走，双击出菜单";
  }

  /* ---------------- 打盹 / 自言自语 ---------------- */
  function armIdle() {
    window.clearTimeout(idleTimer);
    if (reduce.matches) return;
    idleTimer = window.setTimeout(goSleep, IDLE_SLEEP_MS);
  }

  function armChatter() {
    window.clearTimeout(chatterTimer);
    if (reduce.matches) return;
    chatterTimer = window.setTimeout(function () {
      if (asleep || hidden || document.hidden || drag.active) { armChatter(); return; }
      if (Math.random() < 0.45) {
        setPose(index + 1);
        speak(chatter[Math.floor(Math.random() * chatter.length)]);
      } else {
        speak(poses[index].line);
      }
      play("is-nodding", 480);
      armChatter();
    }, 22000 + Math.random() * 20000);
  }

  function goSleep() {
    if (reduce.matches || asleep || hidden || document.hidden || drag.active) return;
    asleep = true;
    setPose(3);
    root.classList.add("is-asleep");
    sleepLabel(true);
    bubble.classList.remove("is-speaking");
  }

  function wake(withBubble) {
    if (!asleep) return false;
    asleep = false;
    root.classList.remove("is-asleep");
    sleepLabel(false);
    if (withBubble) {
      speak("我醒了。", 2000);
      play("is-nodding", 460);
    }
    armIdle();
    return true;
  }

  /* ---------------- 位置 ---------------- */
  function place(left, top, remember) {
    var box = root.getBoundingClientRect();
    var w = box.width || 100;
    var h = box.height || 120;
    var maxLeft = Math.max(4, window.innerWidth - w - 4);
    var maxTop = Math.max(4, window.innerHeight - h - 4);
    var l = clamp(left, 4, maxLeft);
    var t = clamp(top, 4, maxTop);
    root.style.left = l + "px";
    root.style.top = t + "px";
    root.style.bottom = "auto";
    root.style.right = "auto";
    root.dataset.moved = "1";
    root.classList.toggle("is-flip", l > window.innerWidth - 190);
    if (remember) persist(POS_KEY, JSON.stringify({ l: Math.round(l), t: Math.round(t) }));
    return { l: l, t: t };
  }

  function goHome() {
    root.style.left = "";
    root.style.top = "";
    root.style.bottom = "";
    root.style.right = "";
    delete root.dataset.moved;
    root.classList.remove("is-flip");
    persist(POS_KEY, null);
    play("is-landing", 540);
  }

  function restorePos() {
    var raw = read(POS_KEY);
    if (!raw) return;
    try {
      var pos = JSON.parse(raw);
      if (!pos || typeof pos.l !== "number") return;
      place(pos.l, pos.t, false);
    } catch (error) { /* 坏数据就不管 */ }
  }

  /* ---------------- 藏起来 ---------------- */
  function showChip(on) {
    if (on && !restoreChip) {
      restoreChip = document.createElement("button");
      restoreChip.type = "button";
      restoreChip.className = "desk-pet-restore";
      restoreChip.textContent = "梓";
      restoreChip.setAttribute("aria-label", "把梓叫回来");
      restoreChip.title = "把梓叫回来";
      restoreChip.addEventListener("click", function () { setHidden(false); });
      document.body.appendChild(restoreChip);
    } else if (!on && restoreChip) {
      if (restoreChip.parentNode) restoreChip.parentNode.removeChild(restoreChip);
      restoreChip = null;
    }
  }

  function setHidden(on) {
    hidden = !!on;
    root.hidden = hidden;
    root.style.display = hidden ? "none" : "";
    showChip(hidden);
    persist(HIDE_KEY, hidden ? "1" : null);
    if (!hidden) {
      restorePos();
      speak("我回来了。", 2200);
      play("is-landing", 540);
      armIdle();
      armChatter();
    }
  }

  /* ---------------- 菜单 ---------------- */
  function menuOpen() { return menu && !menu.hidden; }

  function setMenu(on) {
    if (!menu) return;
    menu.hidden = !on;
    if (on) {
      var box = root.getBoundingClientRect();
      var flip = box.left > window.innerWidth - 180;
      menu.style.left = flip ? "auto" : "0";
      menu.style.right = flip ? "0" : "auto";
    }
  }

  if (menu) {
    menu.addEventListener("click", function (event) {
      var act = event.target.closest("[data-pet-act]");
      if (!act) return;
      var name = act.getAttribute("data-pet-act");
      setMenu(false);
      if (name === "pose") {
        if (asleep) wake(true);
        else {
          setPose(index + 1);
          speak(poses[index].line);
          play("is-nodding", 460);
          heart();
        }
        armIdle();
      } else if (name === "home") {
        goHome();
        speak("回角落啦。", 2000);
      } else if (name === "hide") {
        speak("先躲一下。", 1400);
        window.setTimeout(function () { setHidden(true); }, 500);
      }
    });
    document.addEventListener("click", function (event) {
      if (!menuOpen()) return;
      if (event.target.closest("#desk-pet-menu") || event.target.closest("#desk-pet-btn")) return;
      setMenu(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setMenu(false);
    });
  }

  /* ---------------- 拖动 ---------------- */
  function pointerDown(event) {
    if (drag.active) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    drag.active = true;
    drag.moved = false;
    drag.id = event.pointerId;
    drag.startX = event.clientX;
    drag.startY = event.clientY;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastT = performance.now();
    drag.vel = 0;
    var box = root.getBoundingClientRect();
    drag.base = { l: box.left, t: box.top, w: box.width, h: box.height };
    try { button.setPointerCapture(event.pointerId); } catch (error) { /* 忽略 */ }
    window.clearTimeout(pressTimer);
    pressTimer = window.setTimeout(function () {
      if (drag.active && !drag.moved) { setMenu(true); drag.active = false; }
    }, 620);
    setMenu(false);
    if (asleep) wake(false);
  }

  function pointerMove(event) {
    if (!drag.active || event.pointerId !== drag.id) return;
    var dx = event.clientX - drag.startX;
    var dy = event.clientY - drag.startY;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 7) {
      drag.moved = true;
      root.classList.add("is-grabbed");
      window.clearTimeout(pressTimer);
    }
    if (!drag.moved) return;
    var now = performance.now();
    var dt = Math.max(1, now - drag.lastT);
    drag.vel = (event.clientX - drag.lastX) / dt;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    drag.lastT = now;
    root.style.setProperty("--pet-tx", dx.toFixed(1) + "px");
    root.style.setProperty("--pet-ty", dy.toFixed(1) + "px");
    root.style.setProperty("--pet-rot", clamp(-dx * 0.05, -6, 6).toFixed(2) + "deg");
    root.style.setProperty("--pet-sway", clamp(-dx * 0.12, -14, 14).toFixed(2) + "deg");
  }

  function pointerUp(event) {
    if (!drag.active || (event.pointerId !== drag.id && event.type !== "pointercancel")) return;
    window.clearTimeout(pressTimer);
    drag.active = false;
    try { button.releasePointerCapture(event.pointerId); } catch (error) { /* 忽略 */ }

    if (!drag.moved) {
      root.classList.remove("is-grabbed");
      var now = Date.now();
      if (now - lastTap < 320) {
        lastTap = 0;
        setMenu(true);
        return;
      }
      lastTap = now;
      tap();
      return;
    }

    root.classList.remove("is-grabbed");
    var dx = event.clientX - drag.startX;
    var dy = event.clientY - drag.startY;
    var box = drag.base || { l: 0, t: 0, w: 100, h: 100 };
    root.style.setProperty("--pet-tx", "0px");
    root.style.setProperty("--pet-ty", "0px");
    root.style.setProperty("--pet-rot", "0deg");
    root.style.setProperty("--pet-sway", "0deg");
    place(box.l + dx, box.t + dy, true);
    play("is-landing", 560);
    setMenu(false);
    if (Math.abs(drag.vel) > 0.9) {
      speak("咚！", 1400);
      heart(2);
    }
    armIdle();
    armChatter();
  }

  function tap() {
    if (asleep) {
      wake(true);
      heart();
      armIdle();
      return;
    }
    setPose(index + 1);
    speak(poses[index].line);
    play("is-nodding", 470);
    heart();
    armIdle();
  }

  button.addEventListener("pointerdown", pointerDown);
  button.addEventListener("pointermove", pointerMove);
  button.addEventListener("pointerup", pointerUp);
  button.addEventListener("pointercancel", pointerUp);
  button.addEventListener("pointerenter", function (event) {
    if (event.pointerType === "touch") return;
    if (wake(false)) { speak("我醒了。", 2000); play("is-nodding", 460); }
    armIdle();
  });
  button.addEventListener("focus", function () { if (wake(false)) speak("我醒了。", 1800); armIdle(); });

  /* 键盘：空格 / 回车直接互动，菜单按钮自己处理 */
  button.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); tap(); }
  });

  /* ---------------- 朝鼠标歪头 ---------------- */
  function paintTilt() {
    if (drag.active) return;
    root.style.setProperty("--pet-tx", tilt.x.toFixed(2) + "px");
    root.style.setProperty("--pet-ty", tilt.y.toFixed(2) + "px");
    root.style.setProperty("--pet-rot", tilt.r.toFixed(2) + "deg");
  }

  function tiltStep(now) {
    tiltRaf = 0;
    if (reduce.matches) return;
    var dt = Math.max(0.001, Math.min(0.05, (now - tiltLast) / 1000));
    tiltLast = now;
    var ease = 1 - Math.exp(-dt * 8);
    tilt.x += (tiltTarget.x - tilt.x) * ease;
    tilt.y += (tiltTarget.y - tilt.y) * ease;
    tilt.r += (tiltTarget.r - tilt.r) * ease;
    paintTilt();
    if (Math.abs(tiltTarget.x - tilt.x) + Math.abs(tiltTarget.y - tilt.y) + Math.abs(tiltTarget.r - tilt.r) > 0.03) {
      tiltRaf = window.requestAnimationFrame(tiltStep);
    } else {
      tilt.x = tiltTarget.x; tilt.y = tiltTarget.y; tilt.r = tiltTarget.r;
      paintTilt();
    }
  }

  function aimTilt(event) {
    if (reduce.matches || drag.active || event.pointerType === "touch") return;
    var rect = root.getBoundingClientRect();
    var dx = clamp((event.clientX - (rect.left + rect.width / 2)) / 320, -1, 1);
    var dy = clamp((event.clientY - (rect.top + rect.height * 0.55)) / 280, -1, 1);
    tiltTarget.x = dx * 3;
    tiltTarget.y = dy * 2;
    tiltTarget.r = dx * 3;
    if (!tiltRaf) {
      tiltLast = performance.now();
      tiltRaf = window.requestAnimationFrame(tiltStep);
    }
  }

  function restTilt() {
    tiltTarget.x = 0; tiltTarget.y = 0; tiltTarget.r = 0;
    if (!tiltRaf && !reduce.matches) {
      tiltLast = performance.now();
      tiltRaf = window.requestAnimationFrame(tiltStep);
    }
  }

  window.addEventListener("pointermove", function (event) {
    if (event.pointerType === "touch") return;
    armIdle();
    aimTilt(event);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", restTilt);
  window.addEventListener("blur", restTilt);

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) { armIdle(); armChatter(); }
  });

  window.addEventListener("resize", function () {
    if (!root.dataset.moved) return;
    var box = root.getBoundingClientRect();
    place(box.left, box.top, true);
  });

  if (reduce.addEventListener) {
    reduce.addEventListener("change", function () {
      if (reduce.matches) {
        window.clearTimeout(idleTimer);
        window.clearTimeout(chatterTimer);
        asleep = false;
        root.classList.remove("is-asleep");
        sleepLabel(false);
        tiltTarget.x = 0; tiltTarget.y = 0; tiltTarget.r = 0;
        tilt.x = 0; tilt.y = 0; tilt.r = 0;
        paintTilt();
      } else {
        armIdle();
        armChatter();
      }
    });
  }

  window.addEventListener("load", function () {
    poses.forEach(function (pose) {
      if (pose.src === art.getAttribute("src")) return;
      var preload = new Image();
      preload.src = pose.src;
    });
  }, { once: true });

  /* ---------------- 启动 ---------------- */
  sleepLabel(false);
  restorePos();
  if (read(HIDE_KEY) === "1") setHidden(true);
  armIdle();
  armChatter();

  window.__QISH_DESK_PET__ = {
    get pose() { return root.dataset.pose; },
    get index() { return index; },
    get message() { return bubble.textContent; },
    get speaking() { return bubble.classList.contains("is-speaking"); },
    get asleep() { return asleep; },
    get hidden() { return hidden; },
    get placed() { return root.dataset.moved === "1"; },
    get menuOpen() { return menuOpen(); },
    get tilt() { return { x: tilt.x, y: tilt.y, r: tilt.r }; },
    nap: function () { goSleep(); },
    next: function () { tap(); },
    home: function () { goHome(); },
    hide: function () { setHidden(true); },
    show: function () { setHidden(false); },
    moveTo: function (left, top) { return place(left, top, true); }
  };
})();
