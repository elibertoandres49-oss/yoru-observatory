/* ============================================================================
   QISHの窝 · v12 足迹（访问统计）
   - 云端：Supabase RPC qish_visit_hit()，每天一行 qish_visits，函数里原子 +1
   - 本机：localStorage 兜底，云端没建表也能看到「这台设备来过几次」
   - 只存「每天多少次」，不存 IP、不存设备、不认人
   无依赖，失败就静默降级。
   ========================================================================== */
(function () {
  "use strict";

  var SUPABASE_URL = "https://gmrzngjwwqftkwatrqcd.supabase.co";
  var SUPABASE_ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdtcnpuZ2p3d3FmdGt3YXRycWNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxNzM1NjMsImV4cCI6MjEwMjc0OTU2M30.iy-RrMQ-hg6-r0Y0RKkmxq3pBPbPmjkq2piifrcRh1M";

  var LOCAL_KEY = "qish-visits-v1";
  var section = document.getElementById("visits");
  if (!section) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function $(sel) {
    return section.querySelector(sel);
  }
  function pad(n) {
    return (n < 10 ? "0" : "") + n;
  }
  function todayKey(date) {
    var d = date || new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function pretty(day) {
    if (!day) return "—";
    var parts = String(day).slice(0, 10).split("-");
    return parts.length === 3 ? parts[0] + "." + parts[1] + "." + parts[2] : String(day);
  }
  function dayShort(day) {
    var parts = String(day).slice(0, 10).split("-");
    return parts.length === 3 ? parts[1] + "/" + parts[2] : String(day);
  }
  function fmt(n) {
    var num = Math.max(0, Math.round(Number(n) || 0));
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  /* ---------------- 本机计数 ---------------- */
  function readLocal() {
    try {
      var raw = window.localStorage.getItem(LOCAL_KEY);
      var data = raw ? JSON.parse(raw) : null;
      if (!data || typeof data !== "object") throw new Error("bad");
      if (!data.days || typeof data.days !== "object") data.days = {};
      data.hits = Math.max(0, Number(data.hits) || 0);
      return data;
    } catch (error) {
      return { hits: 0, first: "", days: {} };
    }
  }

  function bumpLocal() {
    var data = readLocal();
    var key = todayKey();
    data.hits += 1;
    data.days[key] = (Number(data.days[key]) || 0) + 1;
    if (!data.first) data.first = key;
    data.last = key;
    // 只留最近 60 天，别让 localStorage 一直长
    var keys = Object.keys(data.days).sort();
    while (keys.length > 60) delete data.days[keys.shift()];
    try {
      window.localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
    } catch (error) {}
    return data;
  }

  var local = bumpLocal();

  /* ---------------- 云端计数 ---------------- */
  function hitCloud() {
    if (!window.fetch) return Promise.resolve(null);
    var url = SUPABASE_URL + "/rest/v1/rpc/qish_visit_hit";
    return fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: "Bearer " + SUPABASE_ANON_KEY
      },
      body: "{}",
      cache: "no-store"
    })
      .then(function (res) {
        if (!res.ok) return null;
        return res.json();
      })
      .catch(function () {
        return null;
      });
  }

  /* ---------------- 渲染 ---------------- */
  var els = {
    total: $("#visit-total"),
    today: $("#visit-today"),
    yesterday: $("#visit-yesterday"),
    week: $("#visit-week"),
    days: $("#visit-days"),
    device: $("#visit-device"),
    first: $("#visit-first"),
    state: $("#visit-state"),
    bars: $("#visit-bars"),
    legend: $("#visit-legend"),
    peak: $("#visit-peak")
  };

  var lastTotal = 0;

  function countUp(el, to) {
    if (!el) return;
    var target = Math.max(0, Math.round(Number(to) || 0));
    if (reduceMotion.matches || target < 1000 || target - lastTotal < 50) {
      el.textContent = fmt(target);
      return;
    }
    var from = lastTotal;
    var started = 0;
    el.textContent = fmt(from);
    function tick(now) {
      if (!started) started = now;
      var p = Math.min(1, (now - started) / 720);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (target - from) * eased);
      if (p < 1) window.requestAnimationFrame(tick);
      else el.textContent = fmt(target);
    }
    window.requestAnimationFrame(tick);
  }

  function setState(kind, text) {
    if (!els.state) return;
    els.state.dataset.state = kind;
    els.state.textContent = text;
  }

  function localWeek() {
    var sum = 0;
    for (var i = 0; i < 7; i += 1) {
      var d = new Date();
      d.setDate(d.getDate() - i);
      sum += Number(local.days[todayKey(d)]) || 0;
    }
    return sum;
  }

  function localBars() {
    var out = [];
    for (var i = 6; i >= 0; i -= 1) {
      var d = new Date();
      d.setDate(d.getDate() - i);
      var key = todayKey(d);
      out.push({ d: key, n: Number(local.days[key]) || 0 });
    }
    return out;
  }

  function renderBars(list, peak) {
    if (!els.bars) return;
    var max = 1;
    list.forEach(function (item) {
      if (Number(item.n) > max) max = Number(item.n);
    });
    var html = "";
    list.forEach(function (item) {
      var n = Number(item.n) || 0;
      var h = Math.max(6, Math.round((n / max) * 100));
      html +=
        '<li class="visit-bar' +
        (n === 0 ? " is-zero" : "") +
        (n === max && n > 0 ? " is-peak" : "") +
        '" style="--h:' + h + '%">' +
        '<span class="visit-bar-n">' + (n ? fmt(n) : "") + "</span>" +
        '<i class="visit-bar-fill" aria-hidden="true"></i>' +
        '<span class="visit-bar-d">' + dayShort(item.d) + "</span>" +
        "</li>";
    });
    els.bars.innerHTML = html;
    if (els.peak) els.peak.textContent = peak ? "峰值 " + fmt(peak) : "";
  }

  function renderCloud(data) {
    var today = data.today || 0;
    countUp(els.total, data.total);
    lastTotal = Number(data.total) || 0;
    els.today.textContent = fmt(today);
    els.yesterday.textContent = fmt(data.yesterday || 0);
    els.week.textContent = fmt(data.week || 0);
    els.days.textContent = fmt(data.days || 0);
    els.device.textContent = fmt(local.hits);
    els.first.textContent = pretty(data.first || local.first);
    setState("cloud", "云端 · " + (data.day ? pretty(data.day) : "今天"));
    renderBars(
      (data.last7 || []).map(function (row) {
        return { d: row.d, n: row.n };
      }),
      Math.max.apply(
        null,
        (data.last7 || []).map(function (row) {
          return Number(row.n) || 0;
        }).concat([0])
      )
    );
    if (els.legend) {
      els.legend.textContent =
        "全站每天 +1 一次（同一个人多刷新也算），下面是最近 7 天。";
    }
  }

  function renderLocalOnly() {
    countUp(els.total, local.hits);
    lastTotal = Number(local.hits) || 0;
    els.today.textContent = fmt(local.days[todayKey()] || 0);
    var yd = new Date();
    yd.setDate(yd.getDate() - 1);
    els.yesterday.textContent = fmt(local.days[todayKey(yd)] || 0);
    els.week.textContent = fmt(localWeek());
    els.days.textContent = fmt(Object.keys(local.days).length);
    els.device.textContent = fmt(local.hits);
    els.first.textContent = pretty(local.first);
    setState("local", "只记在这台设备");
    var bars = localBars();
    renderBars(
      bars,
      Math.max.apply(
        null,
        bars.map(function (b) {
          return b.n;
        }).concat([0])
      )
    );
    if (els.legend) els.legend.textContent = "云端还没接通，先看这台设备的记录。";
  }

  setState("loading", "读取中");
  renderLocalOnly();

  hitCloud().then(function (data) {
    if (!data || typeof data !== "object" || !("total" in data)) {
      setState("local", "只记在这台设备");
      return;
    }
    if (window.__QISH_VISITS__) window.__QISH_VISITS__.cloud = data;
    renderCloud(data);
  });

  /* 给自动化留的只读接口 */
  window.__QISH_VISITS__ = {
    get local() {
      return { hits: local.hits, first: local.first, days: Object.assign({}, local.days) };
    },
    cloud: null,
    hitCloud: hitCloud
  };
})();
