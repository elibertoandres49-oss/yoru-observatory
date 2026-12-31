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
    "sb_publishable_93641cSzi9EF-iRoYbvGXw_iDqbYQwI";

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
  /* 云端函数没建好时别每次刷新都打一发 404：失败后 24 小时内不再重试 */
  var OFF_KEY = "qish-visit-rpc-off-v1";

  function rpcOff() {
    try {
      var at = Number(window.localStorage.getItem(OFF_KEY)) || 0;
      return at > 0 && Date.now() - at < 86400000;
    } catch (error) {
      return false;
    }
  }

  function noteRpcOff() {
    try { window.localStorage.setItem(OFF_KEY, String(Date.now())); } catch (error) {}
  }

  function hitCloud() {
    if (!window.fetch) return Promise.resolve(null);
    if (rpcOff()) return Promise.resolve(null);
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
        if (res.status === 404 || res.status === 400) noteRpcOff();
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
    streak: $("#visit-streak"),
    best: $("#visit-best"),
    device: $("#visit-device"),
    first: $("#visit-first"),
    state: $("#visit-state"),
    bars: $("#visit-bars"),
    heat: $("#visit-heat"),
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

  /* ---------------- 连续天数 / 最热闹 / 35 天热力 ---------------- */
  function localStreak() {
    var streak = 0;
    var d = new Date();
    // 今天没记就从昨天开始数，避免半夜刷新显示 0
    if (!Number(local.days[todayKey(d)])) d.setDate(d.getDate() - 1);
    while (Number(local.days[todayKey(d)])) {
      streak += 1;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }

  function localBest() {
    var bestDay = "";
    var bestHits = 0;
    Object.keys(local.days).forEach(function (key) {
      var n = Number(local.days[key]) || 0;
      if (n > bestHits) { bestHits = n; bestDay = key; }
    });
    return { day: bestDay, hits: bestHits };
  }

  function localHeat(days) {
    var out = [];
    for (var i = days - 1; i >= 0; i -= 1) {
      var d = new Date();
      d.setDate(d.getDate() - i);
      var key = todayKey(d);
      out.push({ d: key, n: Number(local.days[key]) || 0 });
    }
    return out;
  }

  function renderHeat(list) {
    if (!els.heat) return;
    var today = todayKey();
    var max = 1;
    list.forEach(function (item) {
      if (Number(item.n) > max) max = Number(item.n);
    });
    var html = "";
    list.forEach(function (item) {
      var n = Number(item.n) || 0;
      var level = n === 0 ? 0 : Math.min(3, Math.ceil((n / max) * 3));
      html +=
        '<li class="visit-heat-cell" data-level="' + level + '"' +
        (item.d === today ? ' data-today="1"' : "") +
        ' title="' + dayShort(item.d) + " · " + fmt(n) + ' 次">' +
        '<span class="sr-only">' + dayShort(item.d) + " " + fmt(n) + " 次</span>" +
        "</li>";
    });
    els.heat.innerHTML = html;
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

    // 连续天数 / 最热闹：云端有就先用，没有（旧 SQL）就用本机
    var streak = typeof data.streak === "number" ? data.streak : localStreak();
    if (els.streak) els.streak.textContent = fmt(streak);
    var bestHits = Number(data.best_hits) || 0;
    if (bestHits > 0) {
      if (els.best) els.best.textContent = fmt(bestHits);
      if (els.best) els.best.title = "最热闹的一天 · " + pretty(data.best_day);
    } else {
      var lb = localBest();
      if (els.best) els.best.textContent = lb.hits ? fmt(lb.hits) : "—";
      if (els.best) els.best.title = lb.day ? "最热闹的一天 · " + pretty(lb.day) : "";
    }

    var heat = Array.isArray(data.last35) && data.last35.length
      ? data.last35.map(function (row) {
          return { d: row.d || row.day, n: row.n || row.hits || 0 };
        })
      : localHeat(35);
    renderHeat(heat);

    if (els.legend) {
      els.legend.textContent =
        "全站每天 +1 一次（同一个人多刷新也算）。上面 7 天是柱子，下面 35 天是格子。";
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
    if (els.streak) els.streak.textContent = fmt(localStreak());
    var lb = localBest();
    if (els.best) {
      els.best.textContent = lb.hits ? fmt(lb.hits) : "—";
      els.best.title = lb.day ? "最热闹的一天 · " + pretty(lb.day) : "";
    }
    renderHeat(localHeat(35));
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
