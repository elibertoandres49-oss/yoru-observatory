/* ==========================================================================
   YORU · 夜行观测站 — real Live2D model, gaze lab, photo wall, and themes
   Runs the bundled Cubism .moc3 through Cubism Core 5 + pixi-live2d-display.
   Photos and theme choice stay in this browser; the site makes no network
   requests for either feature and never uploads user photos.
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (selector, root) { return (root || document).querySelector(selector); };
  var $$ = function (selector, root) { return Array.prototype.slice.call((root || document).querySelectorAll(selector)); };
  var clamp = function (value, min, max) { return Math.min(max, Math.max(min, value)); };
  var lerpFactor = function (dt, rate) { return 1 - Math.exp(-dt * rate); };
  var smooth = function (x) {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  };
  var signed = function (value, digits) {
    var d = digits === undefined ? 2 : digits;
    var n = Number(value.toFixed(d));
    return (n >= 0 ? "+" : "-") + Math.abs(n).toFixed(d);
  };

  /* ---------- DOM ---------- */
  var header = $("#site-header");
  var menuButton = $("#menu-toggle");
  var siteNav = $("#site-nav");
  var navLinks = $$(".site-nav a");
  var heroSection = $("#stage");
  var heroStage = $("#model-stage");
  var modelViewport = $("#model-viewport");
  var liveCanvas = $("#live-canvas");
  var miniLens = $("#mini-lens");
  var labLens = $("#lab-lens");
  var miniLensCtx = miniLens.getContext("2d");
  var labLensCtx = labLens.getContext("2d");
  var errorBox = $("#model-error");
  var errorText = $("#model-error-text");

  var eyeButtons = $$("[data-set-eye]");
  var gazeXInput = $("#gaze-x");
  var gazeYInput = $("#gaze-y");
  var tiltInput = $("#tilt");
  var gazeXValue = $("#gaze-x-value");
  var gazeYValue = $("#gaze-y-value");
  var tiltValue = $("#tilt-value");
  var trackingInput = $("#tracking");
  var autoBlinkInput = $("#auto-blink");
  var blinkButton = $("#blink-btn");
  var heroBlinkButton = $("#hero-blink");
  var resetButton = $("#reset-btn");
  var statusEl = $("#console-status");
  var statusTextEl = $("#console-status-text");
  var telemetryH = $("#tele-h");
  var telemetryV = $("#tele-v");
  var scope = $(".scope");
  var scopeStage = $(".scope-stage");

  var revealElements = $$("[data-reveal]");
  var sectionElements = ["stage", "profile", "lab", "notes", "gallery"].map(function (id) {
    return document.getElementById(id);
  });

  var reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduceMotion = reduceQuery.matches;

  /* The only eye channel ever written is the model's right eye. Blink uses
     two complete authored frames (1 = open, 0 = closed); no fractional / sliced
     intermediate value is ever passed to the auto-fitted eyelid rig. */
  var TILT_MAX_DEG = 4;
  var LENS_CROP = { x: 255, y: 184, size: 432 };
  var BLINK_DURATION = 360; // ms — matches the "约 0.36 秒" note on the site

  var state = {
    ready: false,
    app: null,
    model: null,
    baseW: 928,
    baseH: 2804,
    fitScale: 1,
    manual: { eye: 1, gx: 0, gy: 0, tiltDeg: 0 },
    current: { eye: 1, gx: 0, gy: 0, hx: 0, hy: 0, hz: 0 },
    pointer: { x: 0, y: 0, active: false, context: "none" },
    tracking: true,
    autoBlink: true,
    blinkAt: -1,
    nextBlink: performance.now() + 2600,
    elapsed: 0,
    lastTime: performance.now(),
    lastUiAt: 0,
    lastStatus: "",
    applied: { eye: 1, gx: 0, gy: 0, hx: 0, hy: 0, hz: 0, bx: 0, by: 0, bz: 0, breath: 0.46 }
  };

  /* ======================================================================
     NAVIGATION, MENU, HEADER, SCROLL REVEALS
     ====================================================================== */

  function setMenu(open, moveFocus) {
    var isOpen = document.body.classList.contains("nav-open");
    if (open === isOpen) return;
    document.body.classList.toggle("nav-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
    var label = $(".sr-only", menuButton);
    if (label) label.textContent = open ? "关闭导航" : "打开导航";
    // The nav becomes visible synchronously with the class toggle, so focus can
    // move immediately without racing a transition or a timer.
    if (open && moveFocus !== false && navLinks.length) {
      navLinks[0].focus({ preventScroll: true });
    }
  }

  menuButton.addEventListener("click", function () {
    setMenu(!document.body.classList.contains("nav-open"), true);
  });
  navLinks.forEach(function (link) {
    link.addEventListener("click", function () {
      if (document.body.classList.contains("nav-open")) setMenu(false, false);
    });
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && document.body.classList.contains("nav-open")) {
      setMenu(false, false);
      menuButton.focus();
    }
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth > 900 && document.body.classList.contains("nav-open")) setMenu(false, false);
  });

  var scrollTicking = false;
  function updateOnScroll() {
    scrollTicking = false;
    var y = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
    header.classList.toggle("is-scrolled", y > 12);

    var marker = y + window.innerHeight * 0.36;
    var activeId = sectionElements[0].id;
    for (var i = 0; i < sectionElements.length; i += 1) {
      var section = sectionElements[i];
      if (section && section.offsetTop <= marker) activeId = section.id;
    }
    navLinks.forEach(function (link) {
      var on = link.getAttribute("data-nav") === activeId;
      link.classList.toggle("is-active", on);
      if (on) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.addEventListener("scroll", function () {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateOnScroll);
  }, { passive: true });
  window.addEventListener("resize", updateOnScroll, { passive: true });
  updateOnScroll();

  function showAllReveals() {
    revealElements.forEach(function (el) { el.classList.add("is-visible"); });
  }
  if (reduceMotion || !("IntersectionObserver" in window)) {
    showAllReveals();
  } else {
    var revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -5% 0px" });
    revealElements.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ======================================================================
     CONTROL STATE + UI SYNC
     ====================================================================== */

  function setRangeFill(input) {
    var min = Number(input.min);
    var max = Number(input.max);
    var p = ((Number(input.value) - min) / (max - min)) * 100;
    input.style.setProperty("--fill", p.toFixed(2) + "%");
  }

  function updateOutputs() {
    var x = Number(gazeXInput.value);
    var y = Number(gazeYInput.value);
    var tilt = Number(tiltInput.value);

    var xLabel = Math.abs(x) <= 8 ? "居中" : (x < 0 ? "偏左 " : "偏右 ") + Math.abs(x);
    var yLabel = Math.abs(y) <= 8 ? "居中" : (y < 0 ? "偏下 " : "偏上 ") + Math.abs(y);
    var deg = (tilt / 100) * TILT_MAX_DEG;
    var tiltLabel = (deg > 0 ? "+" : deg < 0 ? "−" : "") + Math.abs(deg).toFixed(1) + "°";

    if (gazeXValue.textContent !== xLabel) gazeXValue.textContent = xLabel;
    if (gazeYValue.textContent !== yLabel) gazeYValue.textContent = yLabel;
    if (tiltValue.textContent !== tiltLabel) tiltValue.textContent = tiltLabel;
    gazeXInput.setAttribute("aria-valuetext", xLabel);
    gazeYInput.setAttribute("aria-valuetext", yLabel);
    tiltInput.setAttribute("aria-valuetext", tiltLabel);

    setRangeFill(gazeXInput);
    setRangeFill(gazeYInput);
    setRangeFill(tiltInput);
  }

  function syncEyeButtons() {
    var eyeIsOpen = state.manual.eye >= 0.5;
    eyeButtons.forEach(function (button) {
      var isOpenButton = Number(button.getAttribute("data-set-eye")) === 1;
      button.setAttribute("aria-pressed", String(isOpenButton === eyeIsOpen));
    });
  }

  function syncToggles() {
    trackingInput.checked = state.tracking;
    autoBlinkInput.checked = state.autoBlink;
  }

  function syncUI() {
    syncEyeButtons();
    syncToggles();
    updateOutputs();
    if (!state.ready) {
      statusEl.dataset.state = "idle";
      statusTextEl.textContent = "正在连接";
      state.lastStatus = "正在连接";
    }
  }

  function readManualInputs() {
    state.manual.gx = (Number(gazeXInput.value) / 100) * 0.30;
    state.manual.gy = (Number(gazeYInput.value) / 100) * 0.28;
    state.manual.tiltDeg = (Number(tiltInput.value) / 100) * TILT_MAX_DEG;
    updateOutputs();
  }

  function setEye(eye) {
    var next = eye >= 0.5 ? 1 : 0;
    state.manual.eye = next;
    if (next === 0) state.blinkAt = -1;
    syncEyeButtons();
  }

  function releasePointer(resetPosition) {
    state.pointer.active = false;
    state.pointer.context = "none";
    if (resetPosition) {
      state.pointer.x = 0;
      state.pointer.y = 0;
      heroStage.style.setProperty("--orbit-x", "0px");
      heroStage.style.setProperty("--orbit-y", "0px");
    }
  }

  function resetPose() {
    gazeXInput.value = "0";
    gazeYInput.value = "0";
    tiltInput.value = "0";
    state.manual.eye = 1;
    state.manual.gx = 0;
    state.manual.gy = 0;
    state.manual.tiltDeg = 0;
    state.blinkAt = -1;
    state.nextBlink = performance.now() + 2800;
    releasePointer(true);
    syncUI();
  }

  function triggerBlink(button) {
    if (state.manual.eye < 0.5) setEye(1);
    var now = performance.now();
    state.blinkAt = now;
    state.nextBlink = now + 2800 + Math.random() * 2800;
    if (button) {
      button.classList.remove("is-blinking");
      // restart the tiny icon animation
      void button.offsetWidth;
      button.classList.add("is-blinking");
      window.setTimeout(function () { button.classList.remove("is-blinking"); }, 430);
    }
  }

  eyeButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      releasePointer(false);
      setEye(Number(button.getAttribute("data-set-eye")));
    });
  });

  [gazeXInput, gazeYInput, tiltInput].forEach(function (input) {
    input.addEventListener("input", function () {
      releasePointer(false);
      readManualInputs();
    });
  });

  trackingInput.addEventListener("change", function () {
    state.tracking = trackingInput.checked;
    releasePointer(false);
  });
  autoBlinkInput.addEventListener("change", function () {
    state.autoBlink = autoBlinkInput.checked;
    state.blinkAt = -1;
    state.nextBlink = performance.now() + (state.autoBlink ? 1500 : 1e9);
  });

  resetButton.addEventListener("click", resetPose);
  blinkButton.addEventListener("click", function () { triggerBlink(blinkButton); });
  heroBlinkButton.addEventListener("click", function () { triggerBlink(heroBlinkButton); });
  modelViewport.addEventListener("click", function (event) {
    if (event.target && event.target.closest && event.target.closest("button, a")) return;
    triggerBlink(null);
  });

  /* ======================================================================
     POINTER -> GAZE
     - In the hero, the cursor's position relative to the stage sets the gaze.
     - In the gaze lab, moving the cursor over the round scope drives the eye.
     - Entering the control deck releases pointer influence so the sliders are
       precise and the two inputs never fight each other.
     ====================================================================== */

  var pendingPointer = null;
  var pointerRaf = 0;

  function applyPendingPointer() {
    pointerRaf = 0;
    if (!pendingPointer) return;
    var target = pendingPointer;
    pendingPointer = null;

    var centerX, centerY, halfW, halfH, context;
    if (target.inScope) {
      var sr = scopeStage.getBoundingClientRect();
      centerX = sr.left + sr.width * 0.5;
      centerY = sr.top + sr.height * 0.5;
      halfW = Math.max(sr.width * 0.47, 90);
      halfH = Math.max(sr.height * 0.47, 90);
      context = "scope";
    } else {
      var hr = heroStage.getBoundingClientRect();
      var heroVisible = hr.bottom > window.innerHeight * 0.14 && hr.top < window.innerHeight * 0.86;
      if (!heroVisible) {
        state.pointer.active = false;
        state.pointer.context = "none";
        return;
      }
      centerX = hr.left + hr.width * 0.5;
      centerY = hr.top + hr.height * 0.5;
      halfW = Math.max(window.innerWidth * 0.5, hr.width * 0.5, 260);
      halfH = Math.max(window.innerHeight * 0.5, hr.height * 0.5, 300);
      context = "hero";
    }

    var nx = clamp((target.x - centerX) / halfW, -1, 1);
    var ny = clamp((target.y - centerY) / halfH, -1, 1);
    state.pointer.x = nx;
    state.pointer.y = -ny;
    state.pointer.active = true;
    state.pointer.context = context;

    if (context === "hero" && !reduceMotion) {
      heroStage.style.setProperty("--orbit-x", (nx * -9).toFixed(1) + "px");
      heroStage.style.setProperty("--orbit-y", (ny * -7).toFixed(1) + "px");
    } else {
      heroStage.style.setProperty("--orbit-x", "0px");
      heroStage.style.setProperty("--orbit-y", "0px");
    }
  }

  function queuePointer(clientX, clientY, inScope) {
    pendingPointer = { x: clientX, y: clientY, inScope: inScope };
    if (!pointerRaf) pointerRaf = window.requestAnimationFrame(applyPendingPointer);
  }

  window.addEventListener("pointermove", function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    if (target.closest(".console-panel")) {
      pendingPointer = null;
      releasePointer(false);
      return;
    }
    var inScope = !!target.closest(".scope");
    if (event.pointerType === "touch" && !inScope && !target.closest("#model-stage")) return;
    if (!state.ready || !state.tracking) return;
    queuePointer(event.clientX, event.clientY, inScope);
  }, { passive: true });

  scope.addEventListener("pointerleave", function () {
    if (state.pointer.context === "scope") releasePointer(false);
  });
  document.documentElement.addEventListener("mouseleave", function () { releasePointer(false); });
  window.addEventListener("blur", function () { releasePointer(false); });

  /* ======================================================================
     LIVE2D UPDATE — every parameter is authored inside the validated ranges
     ====================================================================== */

  function blinkPulse(now) {
    if (state.blinkAt < 0) return 1;
    var phase = (now - state.blinkAt) / BLINK_DURATION;
    if (phase >= 1) {
      state.blinkAt = -1;
      return 1;
    }
    if (phase < 0.36) return 1 - smooth(phase / 0.36);
    if (phase < 0.54) return 0;
    return smooth((phase - 0.54) / 0.46);
  }

  function updateStatus(now) {
    var closed = state.manual.eye < 0.5;
    var blinking = !closed && state.blinkAt >= 0;
    var trackingNow = state.tracking && state.pointer.active && !reduceMotion;
    var label, mode;
    if (closed) {
      label = "已闭合"; mode = "closed";
    } else if (blinking) {
      label = "轻眨中"; mode = "idle";
    } else if (trackingNow) {
      label = "目光锁定"; mode = "locked";
    } else {
      label = "自由注视"; mode = "idle";
    }
    if (label !== state.lastStatus) {
      state.lastStatus = label;
      statusTextEl.textContent = label;
      statusEl.dataset.state = mode;
    }
    if (now - state.lastUiAt > 85) {
      state.lastUiAt = now;
      var app = state.applied;
      telemetryH.textContent = signed(app.gx, 2);
      telemetryV.textContent = signed(app.gy, 2);
    }
  }

  function applyParametersToCoreModel() {
    if (!state.ready) return;
    var now = performance.now();
    var dt = clamp((now - state.lastTime) / 1000, 0.001, 0.05);
    state.lastTime = now;
    state.elapsed += dt;
    var t = state.elapsed;
    var manual = state.manual;
    var cur = state.current;

    var heroRect = heroStage.getBoundingClientRect();
    var heroVisible = heroRect.bottom > window.innerHeight * 0.14 && heroRect.top < window.innerHeight * 0.86;
    var pointerOn = state.pointer.active &&
      (state.pointer.context === "scope" || (state.pointer.context === "hero" && heroVisible));
    var tracking = state.tracking && pointerOn && !reduceMotion;
    var px = tracking ? state.pointer.x : 0;
    var py = tracking ? state.pointer.y : 0;

    var target = {
      eye: manual.eye,
      gx: clamp(manual.gx + px * 0.18, -0.38, 0.38),
      gy: clamp(manual.gy + py * 0.15, -0.36, 0.36),
      hx: px * 4.0,
      hy: py * 2.4,
      hz: manual.tiltDeg - px * py * 0.8
    };

    var follow = lerpFactor(dt, 10.5);
    for (var key in target) {
      if (Object.prototype.hasOwnProperty.call(target, key)) {
        cur[key] += (target[key] - cur[key]) * follow;
      }
    }
    // The eyelid is a complete two-frame art swap, never an in-between mesh.
    cur.eye = target.eye;

    if (state.autoBlink && manual.eye >= 0.5 && state.blinkAt < 0 && now >= state.nextBlink) {
      state.blinkAt = now;
      state.nextBlink = now + 2800 + Math.random() * 2800;
    }
    var pulse = manual.eye < 0.5 ? 0 : (state.blinkAt >= 0 ? blinkPulse(now) : 1);
    var appliedEye = (manual.eye >= 0.5 && pulse >= 0.5) ? 1 : 0;

    var idle = reduceMotion ? 0 : 1;
    var sway = Math.sin(t * 0.67) * idle;
    var soft = Math.sin(t * 1.08 + 0.8) * idle;
    var rawBody = Math.sin(t * 0.92) * 0.82 + Math.sin(t * 1.84 + 0.7) * 0.18;
    var bodyWave = idle ? clamp((rawBody + 0.095) / 0.869, -1, 1) : 0;

    var core = state.model.internalModel.coreModel;
    var set = function (id, value) { core.setParameterValueById(id, value); };

    // The one and only eye. No left-eye parameter is written anywhere.
    set("ParamEyeROpen", appliedEye);

    var appliedGx = clamp(cur.gx + Math.sin(t * 0.47) * 0.018 * idle, -0.40, 0.40);
    var appliedGy = clamp(cur.gy + Math.cos(t * 0.39 + 0.4) * 0.014 * idle, -0.38, 0.38);
    set("ParamEyeBallX", appliedGx);
    set("ParamEyeBallY", appliedGy);
    set("ParamEyeBallRX", appliedGx);
    set("ParamEyeBallRY", appliedGy);
    set("ParamEyeRForm", 0);
    set("ParamEyeRSmile", 0);

    var appliedHx = clamp(cur.hx + sway * 0.22, -5.2, 5.2);
    var appliedHy = clamp(cur.hy + soft * 0.16, -4, 4);
    var appliedHz = clamp(cur.hz + sway * 0.38, -5.2, 5.2);
    set("ParamAngleX", appliedHx);
    set("ParamAngleY", appliedHy);
    set("ParamAngleZ", appliedHz);

    var appliedBx = px * 1.15 + bodyWave * 0.72;
    var appliedBy = soft * 0.26;
    var appliedBz = bodyWave * 1.55;
    var appliedBreath = idle ? 0.46 + 0.29 * (0.5 + 0.5 * Math.sin(t * 1.42)) : 0.46;
    set("ParamBodyAngleX", appliedBx);
    set("ParamBodyAngleY", appliedBy);
    set("ParamBodyAngleZ", appliedBz);
    set("ParamBreath", appliedBreath);

    state.applied = {
      eye: appliedEye, gx: appliedGx, gy: appliedGy,
      hx: appliedHx, hy: appliedHy, hz: appliedHz,
      bx: appliedBx, by: appliedBy, bz: appliedBz, breath: appliedBreath
    };
    updateStatus(now);
  }

  /* ======================================================================
     STAGE LAYOUT + LIVE LENSES
     ====================================================================== */

  function fitModel() {
    if (!state.ready) return;
    var w = Math.max(1, heroStage.clientWidth);
    var h = Math.max(1, heroStage.clientHeight);
    state.app.renderer.resize(w, h);
    var topPad = 22;
    var bottomPad = w < 600 ? 16 : 20;
    var horizontalPad = w < 600 ? 22 : 38;
    var s = Math.min((h - topPad - bottomPad) / state.baseH, (w - horizontalPad * 2) / state.baseW);
    s = Math.max(s, 0.01);
    state.fitScale = s;
    state.model.scale.set(s);
    state.model.x = (w - state.baseW * s) / 2;
    state.model.y = h - state.baseH * s - bottomPad;
  }

  function drawLens(ctx, destinationSize) {
    if (!state.ready || !state.app || !state.model) return;
    var app = state.app;
    var model = state.model;
    var res = app.renderer.resolution;
    var s = model.scale.x;
    var sx = (model.x + LENS_CROP.x * s) * res;
    var sy = (model.y + LENS_CROP.y * s) * res;
    var span = LENS_CROP.size * s * res;
    ctx.clearRect(0, 0, destinationSize, destinationSize);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    try {
      ctx.drawImage(app.view, sx, sy, span, span, 0, 0, destinationSize, destinationSize);
    } catch (error) {
      /* The first tick can fire before preserveDrawingBuffer has a full frame. */
    }
  }

  function isNearViewport(element, margin) {
    var r = element.getBoundingClientRect();
    var m = margin === undefined ? 140 : margin;
    return r.bottom > -m && r.top < window.innerHeight + m && r.right > -m && r.left < window.innerWidth + m;
  }

  function paintLenses() {
    if (state.ready && !document.hidden) {
      if (isNearViewport(miniLens)) drawLens(miniLensCtx, miniLens.width);
      if (isNearViewport(labLens)) drawLens(labLensCtx, labLens.width);
    }
    window.requestAnimationFrame(paintLenses);
  }

  function showError(error) {
    var message = String(error && error.message || error || "未知错误");
    console.error("Yoru Live2D:", error);
    $("#model-loader").style.display = "none";
    errorBox.hidden = false;
    errorText.textContent = "模型未能载入：" + message + "。请通过随附的「start_site.bat」或本地 HTTP 服务打开本页面。";
    document.documentElement.dataset.modelError = message;
    statusEl.dataset.state = "closed";
    statusTextEl.textContent = "连接失败";
    state.lastStatus = "连接失败";
  }

  function onReduceChange(event) {
    reduceMotion = event.matches;
    releasePointer(true);
    if (reduceMotion) showAllReveals();
  }
  if (reduceQuery.addEventListener) {
    reduceQuery.addEventListener("change", onReduceChange);
  } else if (reduceQuery.addListener) {
    reduceQuery.addListener(onReduceChange);
  }

  /* ======================================================================
     PURE BLACK / PURE WHITE THEME SWITCH
     - data-theme lives on <html>; an inline head script restores the saved
       choice before first paint, so there is no flash of the wrong theme.
     ====================================================================== */

  function applyTheme(theme, persist) {
    var next = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    $$("[data-theme-choice]").forEach(function (button) {
      var choice = button.getAttribute("data-theme-choice");
      var active = choice === next;
      button.setAttribute("aria-pressed", String(active));
      button.setAttribute("title", active
        ? (next === "light" ? "当前为纯白背景" : "当前为纯黑背景")
        : "切换到" + (choice === "light" ? "纯白背景" : "纯黑背景"));
    });
    var themeMeta = $("#theme-color-meta");
    if (themeMeta) themeMeta.setAttribute("content", next === "light" ? "#ffffff" : "#000000");
    if (persist !== false) {
      try { localStorage.setItem("yoru-theme", next); } catch (error) { /* private mode */ }
    }
    return next;
  }

  $$("[data-theme-choice]").forEach(function (button) {
    button.addEventListener("click", function () {
      applyTheme(button.getAttribute("data-theme-choice"), true);
    });
  });
  window.addEventListener("storage", function (event) {
    if (event.key === "yoru-theme" && (event.newValue === "light" || event.newValue === "dark")) {
      applyTheme(event.newValue, false);
    }
  });
  applyTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark", false);

  /* ======================================================================
     PHOTO WALL
     - File input + drag/drop import multiple photos.
     - Originals are stored as Blobs in IndexedDB, never sent over the network.
     - Object URLs feed the grid and the native <dialog> lightbox.
     ====================================================================== */

  var gallerySection = $("#gallery");
  var galleryShell = $("#gallery-shell");
  var galleryEmpty = $("#gallery-empty");
  var galleryDrop = $("#gallery-drop");
  var galleryCount = $("#gallery-count");
  var galleryGridWrap = $("#gallery-grid-wrap");
  var galleryGrid = $("#gallery-grid");
  var galleryAdd = $("#gallery-add");
  var galleryClear = $("#gallery-clear");
  var galleryAddTile = $("#gallery-add-tile");
  var galleryPick = $("#gallery-pick");
  var galleryPrivacyText = $(".gallery-privacy span");
  var photoInput = $("#photo-input");
  var photoDialog = $("#photo-dialog");
  var photoDialogImg = $("#photo-dialog-img");
  var photoDialogCount = $("#photo-dialog-count");
  var photoDialogTitle = $("#photo-dialog-title");
  var photoDialogSub = $("#photo-dialog-sub");
  var photoDialogClose = $("#photo-dialog-close");
  var photoPrev = $("#photo-prev");
  var photoNext = $("#photo-next");
  var photoDialogRemove = $("#photo-dialog-remove");
  var toastEl = $("#toast");

  var GALLERY_DB_NAME = "yoru-observatory-gallery";
  var GALLERY_STORE = "photos";
  var MAX_PHOTOS = 60;
  var MAX_FILE_SIZE = 20 * 1024 * 1024;
  var PRIVACY_DEFAULT = "你的照片只保存在当前浏览器的本地存储中，不会上传到服务器，也不会被其他人看到。清除浏览器数据后将不再保留。";
  var PRIVACY_SESSION_ONLY = "当前浏览器无法使用本地存储：照片只在本次打开期间保留，刷新后会消失。";
  var ALLOWED_MIME = {
    "image/jpeg": true,
    "image/jpg": true,
    "image/png": true,
    "image/webp": true,
    "image/gif": true,
    "image/avif": true,
    "image/bmp": true
  };
  var ALLOWED_EXT = { jpg: true, jpeg: true, png: true, webp: true, gif: true, avif: true, bmp: true };

  var gallery = {
    ready: false,
    persistent: true,
    db: null,
    photos: [],
    importing: false,
    dialogIndex: -1,
    dialogTrigger: null,
    toastTimer: 0,
    dragDepth: 0
  };
  var galleryReadyPromise = null;

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  function makePhotoId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "photo-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function shortName(name) {
    var value = String(name || "照片");
    return value.length > 28 ? value.slice(0, 25) + "…" : value;
  }

  function extensionOf(name) {
    var clean = String(name || "").toLowerCase();
    var dot = clean.lastIndexOf(".");
    return dot >= 0 ? clean.slice(dot + 1) : "";
  }

  function mimeForFile(file) {
    var type = String(file.type || "").toLowerCase();
    if (type && type !== "application/octet-stream") return type;
    var ext = extensionOf(file.name);
    var map = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", bmp: "image/bmp" };
    return map[ext] || "image/*";
  }

  function isAcceptedImage(file) {
    var type = String(file.type || "").toLowerCase();
    var ext = extensionOf(file.name);
    if (type === "image/svg+xml") return false;
    if (ALLOWED_MIME[type]) return true;
    // Some systems report an empty type for camera/AVIF files: only trust the
    // extension when the browser did not explicitly label it as a non-image.
    return !!ALLOWED_EXT[ext] && (!type || type.indexOf("image/") === 0);
  }

  function probeImage(file) {
    return new Promise(function (resolve) {
      var url;
      var image = new Image();
      var done = false;
      function finish(result) {
        if (done) return;
        done = true;
        image.onload = null;
        image.onerror = null;
        if (url) {
          try { URL.revokeObjectURL(url); } catch (error) { /* ignore */ }
        }
        resolve(result);
      }
      try { url = URL.createObjectURL(file); } catch (error) { resolve(null); return; }
      image.onload = function () {
        if (image.naturalWidth > 0 && image.naturalHeight > 0) finish({ width: image.naturalWidth, height: image.naturalHeight });
        else finish(null);
      };
      image.onerror = function () { finish(null); };
      image.src = url;
    });
  }

  function showToast(message, isError) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(gallery.toastTimer);
    gallery.toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-visible");
    }, 4200 + Math.min(String(message).length * 32, 1600));
  }

  function updatePrivacyNote() {
    if (!galleryPrivacyText) return;
    galleryPrivacyText.textContent = gallery.persistent ? PRIVACY_DEFAULT : PRIVACY_SESSION_ONLY;
  }

  function openGalleryDb() {
    return new Promise(function (resolve, reject) {
      if (!("indexedDB" in window)) { reject(new Error("IndexedDB unavailable")); return; }
      var request;
      try { request = window.indexedDB.open(GALLERY_DB_NAME, 1); }
      catch (error) { reject(error); return; }
      request.onupgradeneeded = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains(GALLERY_STORE)) db.createObjectStore(GALLERY_STORE, { keyPath: "id" });
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error || new Error("IndexedDB open failed")); };
      request.onblocked = function () { reject(new Error("IndexedDB blocked")); };
    });
  }

  function idbRequest(request) {
    return new Promise(function (resolve, reject) {
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error || new Error("IndexedDB request failed")); };
    });
  }

  function loadGalleryRecords() {
    return idbRequest(gallery.db.transaction(GALLERY_STORE, "readonly").objectStore(GALLERY_STORE).getAll());
  }

  function saveGalleryRecords(photos) {
    return new Promise(function (resolve, reject) {
      var tx = gallery.db.transaction(GALLERY_STORE, "readwrite");
      var store = tx.objectStore(GALLERY_STORE);
      photos.forEach(function (photo) {
        store.put({
          id: photo.id,
          name: photo.name,
          type: photo.type,
          blob: photo.blob,
          addedAt: photo.addedAt,
          width: photo.width,
          height: photo.height
        });
      });
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error || new Error("IndexedDB save failed")); };
      tx.onabort = function () { reject(tx.error || new Error("IndexedDB save aborted")); };
    });
  }

  function deleteGalleryRecord(id) {
    return new Promise(function (resolve, reject) {
      var tx = gallery.db.transaction(GALLERY_STORE, "readwrite");
      tx.objectStore(GALLERY_STORE).delete(id);
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error || new Error("IndexedDB delete failed")); };
      tx.onabort = function () { reject(tx.error || new Error("IndexedDB delete aborted")); };
    });
  }

  function clearGalleryRecords() {
    return new Promise(function (resolve, reject) {
      var tx = gallery.db.transaction(GALLERY_STORE, "readwrite");
      tx.objectStore(GALLERY_STORE).clear();
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error || new Error("IndexedDB clear failed")); };
      tx.onabort = function () { reject(tx.error || new Error("IndexedDB clear aborted")); };
    });
  }

  function updateGalleryCount() {
    galleryCount.textContent = pad2(gallery.photos.length);
  }

  function createPhotoCard(photo, index) {
    var card = document.createElement("figure");
    card.className = "photo-card";
    card.setAttribute("role", "listitem");
    card.setAttribute("data-photo-id", photo.id);

    var openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "photo-open";
    openButton.setAttribute("data-photo-open", photo.id);
    openButton.setAttribute("aria-label", "放大查看照片 " + (index + 1) + "：" + photo.name);
    openButton.title = "点击放大查看";

    var image = document.createElement("img");
    image.src = photo.url;
    image.alt = "";
    image.draggable = false;
    image.decoding = "async";
    image.loading = "lazy";
    image.addEventListener("error", function () {
      image.alt = "这张照片无法在浏览器中显示";
    });

    var zoom = document.createElement("span");
    zoom.className = "photo-zoom";
    zoom.setAttribute("aria-hidden", "true");
    zoom.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><circle cx="10.8" cy="10.8" r="6.2" stroke="currentColor" stroke-width="1.7"/><path d="m15.4 15.4 4.3 4.3" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
    openButton.appendChild(image);
    openButton.appendChild(zoom);

    var caption = document.createElement("figcaption");
    caption.className = "photo-caption";

    var frameIndex = document.createElement("span");
    frameIndex.className = "photo-index";
    frameIndex.textContent = "FRAME " + pad2(index + 1);

    var name = document.createElement("span");
    name.className = "photo-name";
    name.textContent = photo.name;
    name.title = photo.name;

    var removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "photo-remove";
    removeButton.setAttribute("data-remove-photo", photo.id);
    removeButton.setAttribute("aria-label", "删除照片 " + (index + 1) + "：" + photo.name);
    removeButton.title = "删除这张照片";
    removeButton.textContent = "×";

    caption.appendChild(frameIndex);
    caption.appendChild(name);
    caption.appendChild(removeButton);
    card.appendChild(openButton);
    card.appendChild(caption);
    return card;
  }

  function renderGallery() {
    if (!galleryGrid) return;
    updateGalleryCount();
    var hasPhotos = gallery.photos.length > 0;
    galleryEmpty.hidden = hasPhotos;
    galleryGridWrap.hidden = !hasPhotos;
    galleryAdd.hidden = !hasPhotos;
    galleryClear.hidden = !hasPhotos;
    galleryGrid.replaceChildren();
    gallery.photos.forEach(function (photo, index) {
      galleryGrid.appendChild(createPhotoCard(photo, index));
    });
    updatePrivacyNote();
  }

  function setGalleryBusy(busy) {
    gallery.importing = busy;
    galleryShell.classList.toggle("is-importing", busy);
    galleryShell.setAttribute("aria-busy", String(busy));
    [galleryPick, galleryAdd, galleryAddTile].forEach(function (button) {
      if (button) button.disabled = busy;
    });
    var label = galleryAdd ? galleryAdd.querySelector("span") : null;
    if (label) label.textContent = busy ? "正在导入…" : "添加照片";
  }

  function findPhotoIndex(id) {
    for (var i = 0; i < gallery.photos.length; i += 1) {
      if (gallery.photos[i].id === id) return i;
    }
    return -1;
  }

  async function addPhotoFiles(fileList) {
    if (galleryReadyPromise) await galleryReadyPromise;
    if (gallery.importing) return;
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;
    setGalleryBusy(true);
    try {
      var room = Math.max(0, MAX_PHOTOS - gallery.photos.length);
      var rejected = { types: 0, sizes: 0, decode: 0, limit: 0 };
      var accepted = [];
      for (var i = 0; i < files.length; i += 1) {
        var file = files[i];
        if (accepted.length >= room) { rejected.limit += 1; continue; }
        if (!isAcceptedImage(file)) { rejected.types += 1; continue; }
        if (file.size > MAX_FILE_SIZE) { rejected.sizes += 1; continue; }
        var dimensions = await probeImage(file);
        if (!dimensions) { rejected.decode += 1; continue; }
        accepted.push({
          id: makePhotoId(),
          name: file.name || "未命名照片",
          type: mimeForFile(file),
          blob: file,
          addedAt: Date.now() + accepted.length,
          width: dimensions.width,
          height: dimensions.height,
          url: URL.createObjectURL(file)
        });
      }

      if (accepted.length) {
        var saved = false;
        if (gallery.persistent && gallery.db) {
          try { await saveGalleryRecords(accepted); saved = true; }
          catch (error) { saved = false; }
        }
        if (!saved) gallery.persistent = false;
        gallery.photos = accepted.slice().reverse().concat(gallery.photos);
        renderGallery();

        var parts = [];
        parts.push("已添加 " + accepted.length + " 张照片" + (saved ? "" : "。浏览器未能持久保存，仅本次打开可见"));
        if (rejected.limit) parts.push("已达到 " + MAX_PHOTOS + " 张上限，另有 " + rejected.limit + " 张未导入");
        if (rejected.types) parts.push(rejected.types + " 个文件不是支持的图片格式");
        if (rejected.sizes) parts.push(rejected.sizes + " 张超过 20 MB");
        if (rejected.decode) parts.push(rejected.decode + " 个文件无法解码");
        showToast(parts.join("；"), false);
      } else {
        var reasons = [];
        if (rejected.limit) reasons.push("相册已达到 " + MAX_PHOTOS + " 张上限，请先删除一些照片");
        if (rejected.types) reasons.push(rejected.types + " 个文件不是支持的图片格式");
        if (rejected.sizes) reasons.push(rejected.sizes + " 张超过 20 MB");
        if (rejected.decode) reasons.push(rejected.decode + " 个文件无法解码");
        showToast(reasons.length ? reasons.join("；") : "没有可导入的照片", true);
      }
    } finally {
      setGalleryBusy(false);
    }
  }

  async function deletePhoto(id) {
    var index = findPhotoIndex(id);
    if (index < 0) return false;
    var removed = gallery.photos[index];
    if (gallery.persistent && gallery.db) {
      try { await deleteGalleryRecord(id); }
      catch (error) { gallery.persistent = false; }
    }
    index = findPhotoIndex(id);
    if (index >= 0) {
      gallery.photos.splice(index, 1);
      try { URL.revokeObjectURL(removed.url); } catch (error) { /* ignore */ }
    }
    renderGallery();
    showToast("已移除「" + shortName(removed.name) + "」", false);
    return true;
  }

  async function clearAllPhotos() {
    if (gallery.importing || !gallery.photos.length) return;
    if (!window.confirm("确定清空相册里的 " + gallery.photos.length + " 张照片吗？此操作无法撤销。")) return;
    if (gallery.persistent && gallery.db) {
      try { await clearGalleryRecords(); }
      catch (error) {
        showToast("清空失败：浏览器本地存储暂时不可用，请稍后重试。", true);
        return;
      }
    }
    var removed = gallery.photos.slice();
    gallery.photos = [];
    removed.forEach(function (photo) {
      try { URL.revokeObjectURL(photo.url); } catch (error) { /* ignore */ }
    });
    if (photoDialog.open) photoDialog.close();
    renderGallery();
    showToast("相册已清空", false);
    window.setTimeout(function () {
      var fallback = gallery.photos.length ? $(".photo-open", galleryGrid) : galleryPick;
      if (fallback) fallback.focus({ preventScroll: true });
    }, 0);
  }

  function updateLightbox() {
    if (gallery.dialogIndex < 0) return;
    if (gallery.dialogIndex >= gallery.photos.length) gallery.dialogIndex = gallery.photos.length - 1;
    if (gallery.dialogIndex < 0) { closeLightbox(); return; }
    var photo = gallery.photos[gallery.dialogIndex];
    photoDialogImg.src = photo.url;
    photoDialogImg.alt = photo.name;
    photoDialogCount.textContent = pad2(gallery.dialogIndex + 1) + " / " + pad2(gallery.photos.length);
    photoDialogTitle.textContent = photo.name;
    photoDialogSub.textContent = (photo.width && photo.height ? photo.width + " × " + photo.height + " px · " : "") + "仅保存在此浏览器";
    var single = gallery.photos.length < 2;
    photoDialog.classList.toggle("is-single", single);
    photoPrev.disabled = single;
    photoNext.disabled = single;
  }

  function openLightbox(id, trigger) {
    var index = findPhotoIndex(id);
    if (index < 0) return;
    gallery.dialogIndex = index;
    gallery.dialogTrigger = trigger || document.activeElement;
    updateLightbox();
    if (typeof photoDialog.showModal === "function") {
      if (!photoDialog.open) photoDialog.showModal();
    } else {
      photoDialog.setAttribute("open", "");
    }
    document.body.classList.add("photo-dialog-open");
    photoDialogClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (photoDialog.open && typeof photoDialog.close === "function") photoDialog.close();
    else finishLightboxClose();
  }

  function finishLightboxClose() {
    document.body.classList.remove("photo-dialog-open");
    try { photoDialogImg.removeAttribute("src"); } catch (error) { /* ignore */ }
    photoDialogImg.alt = "";
    gallery.dialogIndex = -1;
    var trigger = gallery.dialogTrigger;
    gallery.dialogTrigger = null;
    if (trigger && document.contains(trigger) && trigger.offsetParent !== null) {
      trigger.focus({ preventScroll: true });
      return;
    }
    var fallback = $(".photo-open", galleryGrid) || galleryAdd || galleryPick;
    if (fallback && fallback.offsetParent !== null) fallback.focus({ preventScroll: true });
  }

  function stepLightbox(delta) {
    if (gallery.photos.length < 2) return;
    gallery.dialogIndex = (gallery.dialogIndex + delta + gallery.photos.length) % gallery.photos.length;
    updateLightbox();
  }

  function hasDraggedFiles(dataTransfer) {
    if (!dataTransfer) return false;
    var types = dataTransfer.types;
    if (types) {
      for (var i = 0; i < types.length; i += 1) {
        if (types[i] === "Files") return true;
      }
    }
    return !!(dataTransfer.files && dataTransfer.files.length);
  }

  async function initGallery() {
    renderGallery();
    try {
      gallery.db = await openGalleryDb();
    } catch (error) {
      gallery.persistent = false;
      gallery.db = null;
    }
    if (gallery.db) {
      try {
        var stored = await loadGalleryRecords();
        stored.sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); });
        gallery.photos = stored.filter(function (record) {
          return record && record.blob && record.id;
        }).map(function (record) {
          return {
            id: record.id,
            name: record.name || "未命名照片",
            type: record.type || record.blob.type || "image/*",
            blob: record.blob,
            addedAt: record.addedAt || 0,
            width: record.width || 0,
            height: record.height || 0,
            url: URL.createObjectURL(record.blob)
          };
        });
      } catch (error) {
        gallery.persistent = false;
        gallery.db = null;
      }
    }
    gallery.ready = true;
    renderGallery();
    return gallery;
  }

  if (galleryDrop) {
    galleryDrop.addEventListener("click", function () {
      if (!gallery.importing) photoInput.click();
    });
  }
  [galleryAdd, galleryAddTile].forEach(function (button) {
    if (button) button.addEventListener("click", function () { if (!gallery.importing) photoInput.click(); });
  });
  photoInput.addEventListener("change", function () {
    var files = Array.prototype.slice.call(photoInput.files || []);
    photoInput.value = "";
    if (files.length) addPhotoFiles(files);
  });
  galleryGrid.addEventListener("click", function (event) {
    var openButton = event.target.closest("[data-photo-open]");
    if (openButton) {
      openLightbox(openButton.getAttribute("data-photo-open"), openButton);
      return;
    }
    var removeButton = event.target.closest("[data-remove-photo]");
    if (!removeButton) return;
    var id = removeButton.getAttribute("data-remove-photo");
    var card = removeButton.closest(".photo-card");
    var buttons = $$(".photo-open", galleryGrid);
    var cardIndex = buttons.indexOf($(".photo-open", card));
    deletePhoto(id).then(function () {
      var remaining = $$(".photo-open", galleryGrid);
      var fallback = remaining.length ? remaining[Math.min(cardIndex, remaining.length - 1)] : galleryAdd;
      if (fallback && fallback.offsetParent !== null) fallback.focus({ preventScroll: true });
      else if (galleryPick) galleryPick.focus({ preventScroll: true });
    });
  });
  galleryClear.addEventListener("click", clearAllPhotos);

  photoDialogClose.addEventListener("click", closeLightbox);
  photoPrev.addEventListener("click", function () { stepLightbox(-1); });
  photoNext.addEventListener("click", function () { stepLightbox(1); });
  photoDialog.addEventListener("click", function (event) {
    if (event.target === photoDialog) closeLightbox();
  });
  photoDialog.addEventListener("close", finishLightboxClose);
  photoDialog.addEventListener("keydown", function (event) {
    if (event.key === "ArrowRight") { event.preventDefault(); stepLightbox(1); }
    else if (event.key === "ArrowLeft") { event.preventDefault(); stepLightbox(-1); }
  });
  photoDialogRemove.addEventListener("click", async function () {
    if (gallery.dialogIndex < 0) return;
    var photo = gallery.photos[gallery.dialogIndex];
    var oldIndex = gallery.dialogIndex;
    await deletePhoto(photo.id);
    if (!gallery.photos.length) {
      closeLightbox();
    } else {
      gallery.dialogIndex = Math.min(oldIndex, gallery.photos.length - 1);
      updateLightbox();
    }
  });

  ["dragenter", "dragover"].forEach(function (type) {
    gallerySection.addEventListener(type, function (event) {
      if (!hasDraggedFiles(event.dataTransfer)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
      if (!gallery.importing) galleryShell.classList.add("is-dragging");
    });
  });
  gallerySection.addEventListener("dragleave", function (event) {
    if (!event.relatedTarget || !gallerySection.contains(event.relatedTarget)) {
      galleryShell.classList.remove("is-dragging");
      gallery.dragDepth = 0;
    }
  });
  gallerySection.addEventListener("drop", function (event) {
    if (!hasDraggedFiles(event.dataTransfer)) return;
    event.preventDefault();
    galleryShell.classList.remove("is-dragging");
    gallery.dragDepth = 0;
    if (gallery.importing) return;
    var files = Array.prototype.slice.call(event.dataTransfer.files || []);
    if (files.length) addPhotoFiles(files);
  });
  window.addEventListener("dragover", function (event) {
    if (hasDraggedFiles(event.dataTransfer) && !gallerySection.contains(event.target)) {
      if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
    }
  });
  window.addEventListener("drop", function (event) {
    if (hasDraggedFiles(event.dataTransfer) && !gallerySection.contains(event.target)) event.preventDefault();
  });

  /* ======================================================================
     BOOT
     ====================================================================== */
  /* ======================================================================
     BOOT
     ====================================================================== */

  async function boot() {
    syncUI();
    if (!window.PIXI || !PIXI.live2d || !PIXI.live2d.Live2DModel) {
      throw new Error("Pixi Live2D runtime missing");
    }
    if (!window.Live2DCubismCore) {
      throw new Error("Cubism Core missing");
    }

    var app = new PIXI.Application({
      view: liveCanvas,
      width: Math.max(1, heroStage.clientWidth),
      height: Math.max(1, heroStage.clientHeight),
      transparent: true,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      autoStart: false,
      preserveDrawingBuffer: true,
      resolution: 2
    });

    await PIXI.live2d.cubism4Ready;
    var model = await PIXI.live2d.Live2DModel.from("./model/SingleEye.model3.json", {
      autoInteract: false,
      autoUpdate: true,
      autoHitTest: false,
      autoFocus: false
    });
    app.stage.addChild(model);

    state.app = app;
    state.model = model;
    state.baseW = model.width;
    state.baseH = model.height;
    var internal = model.internalModel;

    // Breathing, blinking, gaze and body sway are authored by this page in
    // applyParametersToCoreModel so the one-eye rig stays inside its clean range.
    internal.eyeBlink = undefined;
    internal.breath = undefined;
    if (internal.motionManager) internal.motionManager.stopAllMotions();
    internal.on("beforeModelUpdate", applyParametersToCoreModel);

    state.ready = true;
    state.lastTime = performance.now();
    state.nextBlink = state.lastTime + 2600;
    fitModel();

    if (window.ResizeObserver) {
      new ResizeObserver(function () { fitModel(); }).observe(heroStage);
    }
    window.addEventListener("resize", fitModel);

    app.start();
    app.render();
    window.requestAnimationFrame(function () {
      heroStage.classList.add("is-ready");
      document.documentElement.dataset.modelReady = "true";
      window.requestAnimationFrame(paintLenses);
    });
  }

  // Exposed for local QA and for embedding hosts that want to drive the rig.
  window.__YORU__ = {
    state: state,
    triggerBlink: triggerBlink,
    resetPose: resetPose,
    setEye: setEye,
    releasePointer: releasePointer,
    fitModel: fitModel,
    setTheme: applyTheme
  };

  galleryReadyPromise = initGallery();
  window.__YORU_GALLERY__ = {
    get ready() { return gallery.ready; },
    get persistent() { return gallery.persistent; },
    get photos() {
      return gallery.photos.map(function (photo) {
        return {
          id: photo.id,
          name: photo.name,
          type: photo.type,
          size: photo.blob.size,
          width: photo.width,
          height: photo.height
        };
      });
    },
    get dialogIndex() { return gallery.dialogIndex; },
    addFiles: addPhotoFiles
  };

  boot().catch(showError);
})();
