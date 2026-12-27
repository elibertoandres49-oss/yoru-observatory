/* ============================================================================
   QISHの窝 · v10.2 pointer motion
   - A small ink dot follows the mouse exactly; a lighter ring trails it with
     delta-time exponential smoothing (rAF stops once it has settled).
   - Mousedown squashes the ring and drops a short manga-style pop ring.
   - Touch devices and prefers-reduced-motion get no custom pointer effect.
   - The native cursor stays visible; everything is pointer-events:none.
   ========================================================================== */
(function () {
  "use strict";

  var LINK_SELECTOR = "a, button, input, textarea, select, label, summary, [role='button'], [role='link'], sakuga-button";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fx = null;
  var dot = null;
  var ring = null;
  var active = false;
  var raf = 0;
  var last = 0;
  var target = { x: 0, y: 0 };
  var current = { x: 0, y: 0 };

  function ensure() {
    if (fx || !document.body) return;
    fx = document.createElement("div");
    fx.className = "cursor-fx";
    fx.id = "cursor-fx";
    fx.setAttribute("aria-hidden", "true");
    dot = document.createElement("span");
    dot.className = "cursor-fx-dot";
    ring = document.createElement("span");
    ring.className = "cursor-fx-ring";
    fx.appendChild(dot);
    fx.appendChild(ring);
    document.body.appendChild(fx);
  }

  function place(el, x, y) {
    if (el) el.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)";
  }

  function stop() {
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function hide() {
    active = false;
    stop();
    if (fx) fx.classList.remove("is-on", "is-link", "is-down");
  }

  function tick(now) {
    raf = 0;
    if (!active || reduce.matches) return;
    var dt = Math.max(0.001, Math.min(0.05, (now - last) / 1000));
    last = now;
    var ease = 1 - Math.exp(-dt * 22);
    current.x += (target.x - current.x) * ease;
    current.y += (target.y - current.y) * ease;
    place(dot, target.x, target.y);
    place(ring, current.x, current.y);
    if (Math.abs(target.x - current.x) + Math.abs(target.y - current.y) > 0.12) {
      raf = window.requestAnimationFrame(tick);
    } else {
      current.x = target.x;
      current.y = target.y;
      place(ring, current.x, current.y);
    }
  }

  function schedule() {
    if (!raf && active && !reduce.matches) {
      last = performance.now();
      raf = window.requestAnimationFrame(tick);
    }
  }

  function move(event) {
    if (event.pointerType === "touch" || reduce.matches) return;
    ensure();
    if (!fx) return;
    target.x = event.clientX;
    target.y = event.clientY;
    if (!active) {
      active = true;
      current.x = target.x;
      current.y = target.y;
      place(dot, target.x, target.y);
      place(ring, current.x, current.y);
      fx.classList.add("is-on");
    }
    var link = event.target && event.target.closest && event.target.closest(LINK_SELECTOR);
    fx.classList.toggle("is-link", !!link);
    schedule();
  }

  function down(event) {
    if (event.pointerType === "touch") {
      hide();
      return;
    }
    if (event.pointerType !== "mouse" || event.button !== 0 || reduce.matches) return;
    ensure();
    if (!fx) return;
    if (!active) {
      active = true;
      target.x = event.clientX;
      target.y = event.clientY;
      current.x = target.x;
      current.y = target.y;
      place(dot, target.x, target.y);
      place(ring, current.x, current.y);
      fx.classList.add("is-on");
    }
    fx.classList.add("is-down");
    var ripple = document.createElement("span");
    ripple.className = "cursor-click";
    ripple.setAttribute("aria-hidden", "true");
    ripple.style.setProperty("--cx", event.clientX + "px");
    ripple.style.setProperty("--cy", event.clientY + "px");
    fx.appendChild(ripple);
    window.setTimeout(function () {
      if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
    }, 760);
  }

  function up() {
    if (fx) fx.classList.remove("is-down");
  }

  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerdown", down, { passive: true });
  window.addEventListener("pointerup", up, { passive: true });
  window.addEventListener("pointercancel", up, { passive: true });
  window.addEventListener("blur", hide);
  document.documentElement.addEventListener("pointerleave", hide);

  if (reduce.addEventListener) reduce.addEventListener("change", function () { if (reduce.matches) hide(); });
  else if (reduce.addListener) reduce.addListener(function () { if (reduce.matches) hide(); });

  window.__QISH_POINTER_FX__ = {
    get active() { return active; },
    get target() { return { x: target.x, y: target.y }; },
    get ring() { return { x: current.x, y: current.y }; },
    get reduced() { return reduce.matches; }
  };
})();
