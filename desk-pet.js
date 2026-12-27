/* ============================================================================
   QISHの窝 · v10.4 persistent desk pet 梓
   Fixed bottom-left, outside #main-content, so it stays visible on every deck
   page. Click / tap cycles four chibi poses from the provided character sheet
   and shows a short line + floating hearts.
   v10.4 polish: the pet gently tilts toward the cursor (rAF smoothed), takes a
   quiet nap after 30s without interaction and wakes on hover / focus / click.
   Reduced-motion keeps clicks + dialogue while removing tilt, naps and hearts.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.getElementById("desk-pet");
  var button = document.getElementById("desk-pet-btn");
  var art = document.getElementById("desk-pet-art");
  var bubble = document.getElementById("desk-pet-bubble");
  if (!root || !button || !art || !bubble) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var poses = [
    { name: "wave", src: "./assets/desk-pet/wave.webp", width: 220, height: 300, line: "你好呀，我是梓。今天也来窝里坐坐吧。" },
    { name: "cat", src: "./assets/desk-pet/cat.webp", width: 206, height: 259, line: "抱紧猫猫～呼噜呼噜，心情变好了。" },
    { name: "question", src: "./assets/desk-pet/question.webp", width: 217, height: 285, line: "唔……今天想看哪部番？" },
    { name: "sleep", src: "./assets/desk-pet/sleep.webp", width: 311, height: 191, line: "摸鱼五分钟，马上回来……" }
  ];
  var index = 0;
  var bubbleTimer = 0;
  var bounceTimer = 0;
  var idleTimer = 0;
  var asleep = false;
  var tilt = { x: 0, y: 0, r: 0 };
  var tiltTarget = { x: 0, y: 0, r: 0 };
  var tiltRaf = 0;
  var tiltLast = 0;
  var IDLE_SLEEP_MS = 30000;

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function speak(text, ms) {
    bubble.textContent = text;
    bubble.classList.add("is-speaking");
    window.clearTimeout(bubbleTimer);
    bubbleTimer = window.setTimeout(function () {
      bubble.classList.remove("is-speaking");
    }, ms || 3200);
  }

  function bounce() {
    root.classList.remove("is-bouncing");
    void art.offsetWidth;
    root.classList.add("is-bouncing");
    window.clearTimeout(bounceTimer);
    bounceTimer = window.setTimeout(function () {
      root.classList.remove("is-bouncing");
    }, 680);
  }

  function heart() {
    if (reduce.matches) return;
    var node = document.createElement("span");
    node.className = "desk-pet-heart";
    node.setAttribute("aria-hidden", "true");
    node.textContent = "♥";
    node.style.setProperty("--dx", (Math.random() * 26 - 13).toFixed(0) + "px");
    node.style.setProperty("--rot", (Math.random() * 18 - 9).toFixed(0) + "deg");
    root.appendChild(node);
    node.addEventListener("animationend", function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    });
    window.setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 1100);
  }

  function setPose(next) {
    index = ((next % poses.length) + poses.length) % poses.length;
    var pose = poses[index];
    art.src = pose.src;
    art.width = pose.width;
    art.height = pose.height;
    root.dataset.pose = pose.name;
  }

  function sleepLabel(on) {
    button.setAttribute("aria-label", on ? "桌宠梓正在打盹：点一下叫醒她" : "桌宠梓：点一下和她互动");
    button.title = on ? "梓正在打盹…" : "点一下，和梓互动";
  }

  function armIdle() {
    window.clearTimeout(idleTimer);
    if (reduce.matches) return;
    idleTimer = window.setTimeout(goSleep, IDLE_SLEEP_MS);
  }

  function goSleep() {
    if (reduce.matches || asleep || document.hidden) return;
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
    setPose(0);
    sleepLabel(false);
    if (withBubble) { speak("唔…我醒啦！", 2200); bounce(); }
    armIdle();
    return true;
  }

  function nextPose() {
    if (wake(false)) {
      speak("唔…我醒啦！", 2200);
      bounce();
      heart();
      armIdle();
      return;
    }
    setPose(index + 1);
    speak(poses[index].line);
    bounce();
    heart();
    armIdle();
  }

  function paintTilt() {
    root.style.setProperty("--pet-tx", tilt.x.toFixed(2) + "px");
    root.style.setProperty("--pet-ty", tilt.y.toFixed(2) + "px");
    root.style.setProperty("--pet-rot", tilt.r.toFixed(2) + "deg");
  }

  function tiltStep(now) {
    tiltRaf = 0;
    if (reduce.matches) return;
    var dt = Math.max(0.001, Math.min(0.05, (now - tiltLast) / 1000));
    tiltLast = now;
    var ease = 1 - Math.exp(-dt * 9);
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
    if (reduce.matches || event.pointerType === "touch") return;
    var rect = root.getBoundingClientRect();
    var dx = clamp((event.clientX - (rect.left + rect.width / 2)) / 300, -1, 1);
    var dy = clamp((event.clientY - (rect.top + rect.height * 0.58)) / 260, -1, 1);
    tiltTarget.x = dx * 3.6;
    tiltTarget.y = dy * 2.2;
    tiltTarget.r = dx * 3.2;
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

  button.addEventListener("click", nextPose);
  button.addEventListener("pointerenter", function () {
    if (wake(false)) {
      speak("唔…我醒啦！", 2200);
      bounce();
      armIdle();
    }
    armIdle();
  });
  button.addEventListener("focus", function () {
    if (wake(false)) speak("唔…我醒啦！", 2200);
    armIdle();
  });
  window.addEventListener("pointermove", function (event) {
    if (event.pointerType === "touch") return;
    armIdle();
    aimTilt(event);
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", restTilt);
  window.addEventListener("blur", restTilt);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) armIdle();
  });
  if (reduce.addEventListener) {
    reduce.addEventListener("change", function () {
      if (reduce.matches) {
        window.clearTimeout(idleTimer);
        asleep = false;
        root.classList.remove("is-asleep");
        sleepLabel(false);
        tiltTarget.x = 0; tiltTarget.y = 0; tiltTarget.r = 0;
        tilt.x = 0; tilt.y = 0; tilt.r = 0;
        paintTilt();
      } else {
        armIdle();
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

  armIdle();
  sleepLabel(false);
  window.__QISH_DESK_PET__ = {
    get pose() { return root.dataset.pose; },
    get index() { return index; },
    get message() { return bubble.textContent; },
    get speaking() { return bubble.classList.contains("is-speaking"); },
    get asleep() { return asleep; },
    get tilt() { return { x: tilt.x, y: tilt.y, r: tilt.r }; },
    nap: function () { goSleep(); },
    next: function () { button.click(); }
  };
})();
