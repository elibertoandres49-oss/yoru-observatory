/* ============================================================================
   QISHの窝 · v10 横向翻页（deck pager）
   - #main-content 里的每个直接子元素（各 section + 尾页 + 页脚）都是一整页
   - 左右箭头 / 键盘 ←→ / 触屏左右滑 / 导航链接 / #hash 深链 都能切页
   - 每页内部仍可上下滚，滚到顶部时往左滑才翻页
   无依赖，纯原生。
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var main = document.getElementById("main-content");
  if (!main) return;

  var pager = document.getElementById("pager");
  var prevBtn = document.getElementById("pager-prev");
  var nextBtn = document.getElementById("pager-next");
  var countEl = document.getElementById("pager-count");
  var header = document.querySelector(".site-header");
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".site-nav a[data-nav]"));

  var slides = [];
  // 滚动条幅不是一页：把它并到封面页底部（横排时它当封面页的底边带）
  var marquee = main.querySelector(":scope > .marquee");
  var hero = document.getElementById("home");
  if (marquee && hero) hero.appendChild(marquee);

  slides = Array.prototype.slice.call(main.children).filter(function (node) {
    return node.nodeType === 1 && node.tagName !== "TEMPLATE" && node.tagName !== "SCRIPT";
  });
  var total = slides.length;
  if (!total) return;

  root.classList.add("pager-on");
  main.classList.add("deck");

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var index = 0;
  var locked = false;

  /* ---------------- deck 位移：一律用 px ----------------
     % 和 px 之间没法插值，跟手拖动结束时若从 -100% 切到 -100%+dx，
     transition 会直接跳一下；统一 px 才能滑得连贯。 */
  function deckWidth() {
    return main.clientWidth || window.innerWidth || 1;
  }
  function offsetOf(i) {
    return -i * deckWidth();
  }
  function applyOffset(i, extra) {
    main.style.transform = "translate3d(" + (offsetOf(i) + (extra || 0)) + "px, 0, 0)";
  }
  function setDragging(on) {
    main.classList.toggle("is-dragging", !!on);
  }

  function idOf(i) {
    var el = slides[i];
    return (el && el.id) || "";
  }

  function indexOfId(id) {
    if (!id) return -1;
    for (var i = 0; i < total; i += 1) if (slides[i].id === id) return i;
    return -1;
  }

  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function setInert(on, el) {
    if (!el) return;
    if (on) {
      el.setAttribute("inert", "");
      el.setAttribute("aria-hidden", "true");
    } else {
      el.removeAttribute("inert");
      el.removeAttribute("aria-hidden");
    }
  }

  function paintChrome() {
    if (countEl) {
      countEl.innerHTML = "<b>" + pad(index + 1) + "</b>/<span>" + pad(total) + "</span>";
      countEl.setAttribute("title", "第 " + (index + 1) + " 页，共 " + total + " 页");
    }
    if (prevBtn) prevBtn.setAttribute("aria-disabled", String(index === 0));
    if (nextBtn) nextBtn.setAttribute("aria-disabled", String(index === total - 1));

    var current = idOf(index);
    navLinks.forEach(function (link) {
      var on = link.getAttribute("data-nav") === current;
      link.classList.toggle("is-active", on);
      if (on) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  function syncHeader() {
    if (!header) return;
    var y = slides[index] ? slides[index].scrollTop : 0;
    header.classList.toggle("is-scrolled", y > 12);
  }

  /* ---------------- 翻页的漫画动效（sakuga-vfx，没有就静默跳过） ---------------- */
  var PAGE_WORDS = { manga: 1, gacha: 1, rhythm: 1 };

  function pageFx(from, to) {
    var fx = window.SakugaFX;
    if (!fx || typeof fx.ticks !== "function") return;
    if (reduceMotion.matches || fx.calm) return;
    try {
      var forward = to > from;
      var w = window.innerWidth;
      var h = window.innerHeight;
      // 边缘的速度线：跟着翻页方向扫一下，像分镜切换的「シュッ」
      fx.ticks(forward ? w - 74 : 74, Math.round(h * 0.46), {
        dir: forward ? Math.PI : 0, n: 4, r: 10, len: 30, fan: 0.85, life: 0.3
      });
      fx.ticks(forward ? w - 54 : 54, Math.round(h * 0.68), {
        dir: forward ? Math.PI : 0, n: 2, r: 6, len: 18, fan: 0.6, life: 0.26
      });
      // 有「重量」的页面才砸一个字，其余只扫线，节奏才不乱
      if (PAGE_WORDS[idOf(to)] && typeof fx.sfx === "function") {
        fx.sfx("don", Math.round(w * (forward ? 0.72 : 0.28)), Math.round(h * 0.4), {
          size: Math.min(150, Math.round(w * 0.34)), rot: forward ? -0.12 : 0.12, life: 0.8
        });
      }
      if (typeof fx.focusLines === "function" && to === total - 2) {
        fx.focusLines(w / 2, h * 0.5, { rx: w * 0.3, ry: h * 0.26, outer: w * 0.9, n: 26, life: 0.4 });
      }
    } catch (error) {}
  }

  /* 落页：给新页一个「原画压上来」的入场（CSS 里定义 qish-land） */
  function landSlide(to, from) {
    var el = slides[to];
    if (!el || reduceMotion.matches) return;
    el.style.setProperty("--land-x", (to > from ? 1 : -1) * 22 + "px");
    el.classList.remove("is-landing");
    void el.offsetWidth;
    el.classList.add("is-landing");
    window.clearTimeout(el.__landTimer);
    el.__landTimer = window.setTimeout(function () {
      el.classList.remove("is-landing");
    }, 560);
  }

  /* ---------------- 分镜角标：每次翻页右下角闪一下「03 · 相册」 ---------------- */
  var tabEl = null;
  var tabTimer = 0;

  function pageLabel(i) {
    var el = slides[i];
    if (!el) return "尾页";
    var title = el.querySelector(".section-title, .endcard-title, h2, h3");
    var text = title ? (title.textContent || "") : "";
    text = text.replace(/\s+/g, "").trim();
    if (text) return text;
    return el.id ? el.id : "—";
  }

  function mountTab() {
    if (tabEl) return tabEl;
    tabEl = document.createElement("div");
    tabEl.className = "page-tab";
    tabEl.setAttribute("aria-hidden", "true");
    document.body.appendChild(tabEl);
    return tabEl;
  }

  function flashTab(to) {
    if (reduceMotion.matches) return;
    var el = mountTab();
    el.innerHTML = "<b>P." + pad(to + 1) + "</b><i>" + pageLabel(to) + "</i>";
    el.classList.remove("is-on");
    void el.offsetWidth;
    el.classList.add("is-on");
    window.clearTimeout(tabTimer);
    tabTimer = window.setTimeout(function () {
      el.classList.remove("is-on");
    }, 1150);
  }

  /* 纸页翻过去那一道光：纯 CSS 动画，跑完自己收 */
  var turnEl = null;
  var turnTimer = 0;

  function pageTurn(forward) {
    if (reduceMotion.matches) return;
    if (!turnEl) {
      turnEl = document.createElement("div");
      turnEl.className = "page-turn";
      turnEl.setAttribute("aria-hidden", "true");
      document.body.appendChild(turnEl);
    }
    turnEl.setAttribute("data-dir", forward ? "next" : "prev");
    turnEl.classList.remove("is-on");
    void turnEl.offsetWidth;
    turnEl.classList.add("is-on");
    window.clearTimeout(turnTimer);
    turnTimer = window.setTimeout(function () {
      turnEl.classList.remove("is-on");
    }, 560);
  }

  function go(next, options) {
    var opts = options || {};
    var target = Math.max(0, Math.min(total - 1, Math.floor(Number(next))));
    if (target === index && !opts.force) {
      if (opts.smoothScroll !== false && slides[index]) {
        slides[index].scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
      }
      return;
    }
    var from = index;
    index = target;

    if (opts.instant) {
      main.classList.add("is-jumping");
      setDragging(false);
      applyOffset(index);
      // 强制一次样式计算，保证下一帧恢复过渡
      void main.offsetWidth;
      main.classList.remove("is-jumping");
    } else {
      applyOffset(index);
    }

    slides.forEach(function (slide, i) {
      var on = i === index;
      setInert(!on, slide);
      if (on) slide.setAttribute("data-page-active", "");
      else slide.removeAttribute("data-page-active");
      if (on) slide.scrollTop = 0;
    });

    paintChrome();
    syncHeader();
    pageFx(from, index);
    landSlide(index, from);
    if (!opts.instant) {
      pageTurn(index > from);
      flashTab(index);
      if (window.QishSfx && typeof window.QishSfx.swish === "function") {
        window.QishSfx.swish(index > from ? 1 : -1);
      }
    }
    if (hintEl) {
      hintEl.classList.add("is-gone");
      try {
        window.localStorage.setItem(HINT_KEY, "1");
      } catch (error) {}
    }
    document.body.classList.toggle("at-chat", idOf(index) === "chat");
    // 锚点导航可能把文档横向滚开半页，这里拉回 0，否则页码和画面会错位
    if (window.scrollX || window.scrollY) {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }

    if (opts.hash !== false) {
      var id = idOf(index);
      if (id && window.location.hash !== "#" + id) {
        try {
          history.replaceState(null, "", "#" + id);
        } catch (error) {
          window.location.hash = id;
        }
      }
    }

    if (opts.focus !== false) {
      var target2 = slides[index];
      if (target2 && typeof target2.focus === "function") {
        try {
          target2.focus({ preventScroll: true });
        } catch (error) {}
      }
    }

    document.dispatchEvent(
      new CustomEvent("qish:page", {
        detail: { index: index, id: idOf(index), from: from, total: total }
      })
    );
  }

  function step(delta) {
    if (locked) return;
    go(index + delta);
  }

  /* ---------------- 箭头 ---------------- */
  if (prevBtn) {
    prevBtn.addEventListener("click", function () {
      if (index === 0) return;
      step(-1);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", function () {
      if (index === total - 1) return;
      step(1);
    });
  }

  /* ---------------- 导航 / 任意站内 # 链接 ---------------- */
  document.addEventListener(
    "click",
    function (event) {
      if (event.defaultPrevented || event.button > 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var link = event.target.closest && event.target.closest('a[href^="#"]');
      if (!link) return;
      var hash = link.getAttribute("href") || "";
      if (hash.length < 2) return;
      var target = indexOfId(hash.slice(1));
      if (target < 0) return;
      event.preventDefault();
      // Let app.js close the mobile menu through the real #menu-toggle control.
      // Manually removing .nav-open here used to leave aria-expanded="true".
      go(target);
    },
    true
  );

  /* ---------------- sakuga-button 的切页快捷键 ---------------- */
  document.addEventListener(
    "click",
    function (event) {
      var btn = event.target.closest && event.target.closest("sakuga-button[data-goto]");
      if (!btn) return;
      var target = indexOfId(btn.getAttribute("data-goto"));
      if (target >= 0) go(target);
    },
    true
  );

  /* ---------------- 键盘 ---------------- */  function typingInField(target) {
    if (!target) return false;
    var tag = (target.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable;
  }

  function modalOpen() {
    if (document.body.classList.contains("modal-open")) return true;
    var dialog = document.querySelector("dialog[open]");
    return !!dialog;
  }

  function canScrollVertically(direction) {
    var slide = slides[index];
    if (!slide) return false;
    var max = slide.scrollHeight - slide.clientHeight;
    if (max <= 1) return false;
    return direction > 0 ? slide.scrollTop < max - 1 : slide.scrollTop > 1;
  }

  document.addEventListener("keydown", function (event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (typingInField(event.target) || modalOpen() || document.body.classList.contains("nav-open")) return;
    if (event.key === "PageDown") {
      // Let the active slide scroll first; only flip once it reaches the bottom.
      if (canScrollVertically(1)) {
        event.preventDefault();
        var downBy = Math.max(140, Math.round(slides[index].clientHeight * 0.85));
        slides[index].scrollBy({ top: downBy, behavior: reduceMotion.matches ? "auto" : "smooth" });
        return;
      }
      event.preventDefault();
      step(1);
    } else if (event.key === "PageUp") {
      if (canScrollVertically(-1)) {
        event.preventDefault();
        var upBy = Math.max(140, Math.round(slides[index].clientHeight * 0.85));
        slides[index].scrollBy({ top: -upBy, behavior: reduceMotion.matches ? "auto" : "smooth" });
        return;
      }
      event.preventDefault();
      step(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      go(0);
    } else if (event.key === "End") {
      event.preventDefault();
      go(total - 1);
    }
  });

  document.addEventListener(
    "dragstart",
    function (event) {
      if (event.target.closest && event.target.closest("img")) event.preventDefault();
    },
    true
  );

  /* ---------------- 触屏：跟手拖动 + 甩一下就翻 ---------------- */
  var touch = null;

  function isFormish(target) {
    return !!(target && target.closest && target.closest("input, textarea, select, [contenteditable], dialog, .no-swipe"));
  }

  main.addEventListener(
    "touchstart",
    function (event) {
      if (event.touches.length !== 1 || isFormish(event.target) || modalOpen()) {
        touch = null;
        return;
      }
      var t = event.touches[0];
      touch = {
        sx: t.clientX,
        sy: t.clientY,
        t: Date.now(),
        dx: 0,
        axis: null
      };
    },
    { passive: true }
  );

  main.addEventListener(
    "touchmove",
    function (event) {
      if (!touch || event.touches.length !== 1) return;
      var t = event.touches[0];
      var dx = t.clientX - touch.sx;
      var dy = t.clientY - touch.sy;

      if (!touch.axis) {
        // 先判方向：竖向就整段交给页面自己滚，横向才接管
        if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) {
          touch.axis = "y";
          return;
        }
        if (Math.abs(dx) > 12) {
          touch.axis = "x";
          setDragging(true);
        } else {
          return;
        }
      }
      if (touch.axis !== "x") return;

      event.preventDefault();
      var over = (dx > 0 && index === 0) || (dx < 0 && index === total - 1);
      touch.dx = over ? dx * 0.32 : dx;   // 到头了给点阻尼，知道没路了
      applyOffset(index, touch.dx);
    },
    { passive: false }
  );

  function settleTouch() {
    if (!touch) return;
    var st = touch;
    touch = null;
    if (st.axis !== "x") return;
    setDragging(false);

    var limit = deckWidth();
    var dx = st.dx;
    var dt = Math.max(1, Date.now() - st.t);
    var dir = dx < 0 ? 1 : -1;
    var reachable = dir > 0 ? index < total - 1 : index > 0;
    var far = Math.abs(dx) > Math.min(92, limit * 0.22);
    var fast = Math.abs(dx) / dt > 0.42 && Math.abs(dx) > 28;

    if (reachable && (far || fast)) {
      step(dir);
    } else {
      applyOffset(index);   // 没够长，弹回去
    }
  }

  main.addEventListener("touchend", settleTouch, { passive: true });
  main.addEventListener("touchcancel", settleTouch, { passive: true });

  /* ---------------- 鼠标拖拽（桌面也有点手感） ---------------- */
  var mouseDrag = null;

  main.addEventListener("pointerdown", function (event) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    if (isFormish(event.target) || modalOpen()) return;
    mouseDrag = { x: event.clientX, y: event.clientY, t: Date.now(), dx: 0, axis: null };
  });

  main.addEventListener("pointermove", function (event) {
    if (!mouseDrag || event.pointerType !== "mouse") return;
    var dx = event.clientX - mouseDrag.x;
    var dy = event.clientY - mouseDrag.y;
    if (!mouseDrag.axis) {
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        mouseDrag.axis = "x";
        setDragging(true);
      } else {
        return;
      }
    }
    var over = (dx > 0 && index === 0) || (dx < 0 && index === total - 1);
    mouseDrag.dx = over ? dx * 0.32 : dx;
    applyOffset(index, mouseDrag.dx);
  });

  main.addEventListener("pointerup", function (event) {
    if (!mouseDrag) return;
    var st = mouseDrag;
    mouseDrag = null;
    if (st.axis !== "x") return;
    setDragging(false);
    var limit = deckWidth();
    if (Math.abs(st.dx) > Math.min(92, limit * 0.22)) step(st.dx < 0 ? 1 : -1);
    else applyOffset(index);
  });

  main.addEventListener("pointercancel", function () {
    if (!mouseDrag) return;
    mouseDrag = null;
    setDragging(false);
    applyOffset(index);
  });

  /* ---------------- 触控板横扫 ---------------- */
  var wheelLock = 0;
  main.addEventListener(
    "wheel",
    function (event) {
      if (Math.abs(event.deltaX) < Math.abs(event.deltaY) * 1.2) return;
      if (Math.abs(event.deltaX) < 24) return;
      var now = Date.now();
      if (now < wheelLock) {
        event.preventDefault();
        return;
      }
      wheelLock = now + 620;
      event.preventDefault();
      step(event.deltaX > 0 ? 1 : -1);
    },
    { passive: false }
  );

  /* ---------------- 头部状态 / 滚动位置 ---------------- */
  slides.forEach(function (slide) {
    slide.addEventListener("scroll", syncHeader, { passive: true });
  });

  /* ---------------- 初始化 ---------------- */
  main.style.transition = "none";
  /* 进站一律从主页开始（刷新、回访、带 #页名 的旧链接都一样），
     页内翻页照旧会写 hash，但下次打开还是先看主页 */
  if (window.location.hash) {
    try {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch (error) { /* file:// 打开时可能不允许，忽略 */ }
  }
  var startIndex = 0;
  index = startIndex;

  slides.forEach(function (slide, i) {
    setInert(i !== index, slide);
    if (i === index) slide.setAttribute("data-page-active", "");
  });

  main.style.transform = "translate3d(" + offsetOf(index) + "px, 0, 0)";
  void main.offsetWidth;
  main.style.transition = "";
  document.body.classList.toggle("at-chat", idOf(index) === "chat");
  if (window.scrollX || window.scrollY) window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  paintChrome();
  syncHeader();
  if (pager) pager.hidden = false;

  /* 窗口变化：位移用 px 记的，得跟着重算（不带动画，否则会滑一下） */
  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      main.classList.add("is-jumping");
      applyOffset(index);
      void main.offsetWidth;
      main.classList.remove("is-jumping");
    }, 120);
  });

  /* 手机上第一次来，给一句「左右滑」的提示，滑过就不再出现 */
  var HINT_KEY = "qish-swipe-hint-v1";
  var hintEl = null;
  try {
    if (
      window.matchMedia("(max-width: 900px)").matches &&
      window.matchMedia("(hover: none)").matches &&
      !window.localStorage.getItem(HINT_KEY)
    ) {
      hintEl = document.createElement("p");
      hintEl.className = "pager-hint";
      hintEl.setAttribute("aria-hidden", "true");
      hintEl.innerHTML = "<i>←</i> 左右滑一下 <i>→</i>";
      (pager || document.body).appendChild(hintEl);
      window.setTimeout(function () {
        if (hintEl) hintEl.classList.add("is-gone");
      }, 6000);
    }
  } catch (error) {}

  window.addEventListener("hashchange", function () {
    var target = indexOfId((window.location.hash || "").replace("#", ""));
    if (target >= 0 && target !== index) go(target, { hash: false });
  });

  // 供测试 / 其他脚本调用
  window.__QISH_PAGER__ = {
    go: go,
    next: function () {
      step(1);
    },
    prev: function () {
      step(-1);
    },
    get index() {
      return index;
    },
    get total() {
      return total;
    },
    slides: slides.map(function (slide) {
      return { id: slide.id, cls: slide.className };
    })
  };

  // 首屏那一页也补一次通知，方便懒加载模块在直接打开 #hash 时启动
  document.dispatchEvent(
    new CustomEvent("qish:page", {
      detail: { index: index, id: idOf(index), from: index, total: total, boot: true }
    })
  );
})();
