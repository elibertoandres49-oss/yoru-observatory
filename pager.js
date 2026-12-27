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
  function pageFx(from, to) {
    var fx = window.SakugaFX;
    if (!fx || typeof fx.ticks !== "function") return;
    if (reduceMotion.matches || fx.calm) return;
    try {
      var forward = to > from;
      var x = forward ? window.innerWidth - 78 : 78;
      var y = Math.round(window.innerHeight * 0.46);
      fx.ticks(x, y, { dir: forward ? Math.PI : 0, n: 3, r: 11, len: 26, fan: 0.7, life: 0.3 });
      if (to === total - 2 && typeof fx.sfx === "function") {
        fx.sfx("don", window.innerWidth / 2, Math.round(window.innerHeight * 0.42), { size: 132, rot: -0.1, life: 0.95 });
      }
    } catch (error) {}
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
      main.style.transform = "translate3d(" + (-index * 100) + "%, 0, 0)";
      // 强制一次样式计算，保证下一帧恢复过渡
      void main.offsetWidth;
      main.classList.remove("is-jumping");
    } else {
      main.style.transform = "translate3d(" + (-index * 100) + "%, 0, 0)";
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

  /* ---------------- 触屏滑动 / 触控板横扫 ---------------- */
  var swipe = null;
  main.addEventListener(
    "pointerdown",
    function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (event.target.closest && event.target.closest("input, textarea, select, [contenteditable], dialog, .no-swipe")) return;
      swipe = { x: event.clientX, y: event.clientY, t: Date.now(), type: event.pointerType };
    },
    { passive: true }
  );
  main.addEventListener(
    "pointerup",
    function (event) {
      if (!swipe) return;
      var dx = event.clientX - swipe.x;
      var dy = event.clientY - swipe.y;
      var dt = Date.now() - swipe.t;
      var start = swipe;
      swipe = null;
      if (dt > 900) return;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      if (start.type === "mouse" && dt > 600) return;
      step(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );
  main.addEventListener("pointercancel", function () {
    swipe = null;
  });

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
  var startIndex = indexOfId((window.location.hash || "").replace("#", ""));
  if (startIndex < 0) startIndex = 0;
  index = startIndex;

  slides.forEach(function (slide, i) {
    setInert(i !== index, slide);
    if (i === index) slide.setAttribute("data-page-active", "");
  });

  main.style.transform = "translate3d(" + (-index * 100) + "%, 0, 0)";
  void main.offsetWidth;
  main.style.transition = "";
  document.body.classList.toggle("at-chat", idOf(index) === "chat");
  if (window.scrollX || window.scrollY) window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  paintChrome();
  syncHeader();
  if (pager) pager.hidden = false;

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
