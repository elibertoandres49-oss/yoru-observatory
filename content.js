/* ============================================================================
   QISHの窝 · v17 云端内容（公告 + 日志）

   - 公告：public.qish_notice 第一行，所有人可读
   - 日志：public.qish_post 全部行，所有人可读
   - 写权限在数据库里（RLS 只放给 qish_admin 里的人），前端能写不代表能改成，
     拿不到管理员身份时 Supabase 会直接拒掉
   - 读用 REST，写用 supabase-js（要带登录态）
   ========================================================================== */
(function () {
  "use strict";

  var CLOUD_URL = "https://gmrzngjwwqftkwatrqcd.supabase.co";
  var CLOUD_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdtcnpuZ2p3d3FmdGt3YXRycWNkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcxNzM1NjMsImV4cCI6MjEwMjc0OTU2M30.iy-RrMQ-hg6-r0Y0RKkmxq3pBPbPmjkq2piifrcRh1M";
  var DISMISS_KEY = "qish-notice-dismiss-v1";

  var state = {
    notice: null,
    posts: [],
    ready: false,
    error: "",
    admin: false,
    adminState: "idle",
    adminError: "",
    email: ""
  };

  function headers() {
    return { apikey: CLOUD_KEY, Authorization: "Bearer " + CLOUD_KEY };
  }

  function getJson(path, timeout) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? window.setTimeout(function () { ctrl.abort(); }, timeout || 9000) : 0;
    return fetch(CLOUD_URL + path, {
      headers: headers(),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).finally(function () {
      if (timer) window.clearTimeout(timer);
    });
  }

  /* ---------------- 公告 ---------------- */
  var bar = document.getElementById("notice-bar");
  var barText = document.getElementById("notice-text");
  var barClose = document.getElementById("notice-close");
  var barEdit = document.getElementById("notice-edit");
  var barOpen = document.getElementById("notice-open");
  var noticePanel = document.getElementById("notice-panel");
  var noticePanelBody = document.getElementById("notice-panel-body");

  function dismissedId() {
    try {
      return window.localStorage.getItem(DISMISS_KEY) || "";
    } catch (error) {
      return "";
    }
  }

  function paintNotice() {
    if (!bar || !barText) return;
    var notice = state.notice;
    if (!notice || !notice.active || !String(notice.body || "").trim()) {
      bar.hidden = true;
      document.documentElement.classList.remove("has-notice");
      return;
    }
    var body = String(notice.body).trim();
    var firstLine = body.split("\n")[0];
    barText.textContent = firstLine;
    barText.title = body;
    noticePanelBody.textContent = body;
    var key = (notice.updated_at || "") + "|" + body.slice(0, 40);
    bar.hidden = dismissedId() === key;
    document.documentElement.classList.toggle("has-notice", !bar.hidden);
    if (barEdit) barEdit.hidden = !state.admin;
  }

  if (barClose) {
    barClose.addEventListener("click", function () {
      var notice = state.notice || {};
      try {
        window.localStorage.setItem(DISMISS_KEY, (notice.updated_at || "") + "|" + String(notice.body || "").trim().slice(0, 40));
      } catch (error) { /* 忽略 */ }
      if (bar) bar.hidden = true;
      if (noticePanel) noticePanel.hidden = true;
      document.documentElement.classList.remove("has-notice");
    });
  }

  if (barOpen && noticePanel && noticePanelBody) {
    barOpen.addEventListener("click", function () {
      noticePanel.hidden = !noticePanel.hidden;
    });
  }

  function loadNotice() {
    return getJson("/rest/v1/qish_notice?id=eq.1&select=body,active,updated_at")
      .then(function (rows) {
        state.notice = Array.isArray(rows) && rows.length ? rows[0] : null;
        paintNotice();
      })
      .catch(function (error) {
        state.error = String(error && error.message ? error.message : error);
        if (bar) bar.hidden = true;
      });
  }

  /* ---------------- 日志 ---------------- */
  var cloudPosts = [];

  function normalizePost(row) {
    return {
      id: String(row.id || ""),
      date: String(row.date || "").slice(0, 10),
      title: String(row.title || ""),
      tag: row.tag ? String(row.tag) : "",
      summary: row.summary ? String(row.summary) : "",
      body: String(row.body || ""),
      pinned: !!row.pinned,
      cloud: true,
      updatedAt: row.updated_at || ""
    };
  }

  function loadPosts() {
    return getJson("/rest/v1/qish_post?select=id,date,title,tag,summary,body,pinned,updated_at&order=pinned.desc,date.desc,created_at.desc&limit=200")
      .then(function (rows) {
        cloudPosts = (Array.isArray(rows) ? rows : []).map(normalizePost).filter(function (p) { return p.title; });
        if (typeof window.QISH_POSTS_RELOAD === "function") window.QISH_POSTS_RELOAD();
      })
      .catch(function (error) {
        state.error = String(error && error.message ? error.message : error);
      });
  }

  /* ---------------- 管理员身份 ---------------- */
  function accountUser() {
    var api = window.__QISH_ACCOUNT__;
    return api && api.user ? api.user : null;
  }

  function client() {
    if (!window.supabase || typeof window.supabase.createClient !== "function") return null;
    if (!state.sb) {
      state.sb = window.supabase.createClient(CLOUD_URL, CLOUD_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
      });
    }
    return state.sb;
  }

  function claimRow(sb, user) {
    return sb.from("qish_admin").insert({ user_id: user.id, note: "自动认领" })
      .then(function (ins) {
        if (ins.error) return { ok: false, message: String(ins.error.message || ins.error) };
        return { ok: true, message: "" };
      }, function (error) {
        return { ok: false, message: String(error && error.message ? error.message : error) };
      });
  }

  function checkAdmin() {
    var user = accountUser();
    state.email = user && user.email ? user.email : "";
    state.adminError = "";
    if (!user) {
      state.admin = false;
      state.adminState = "guest";
      paintAdmin();
      return Promise.resolve(false);
    }
    var sb = client();
    if (!sb) {
      state.admin = false;
      state.adminState = "no-sdk";
      state.adminError = "supabase.min.js 没加载";
      paintAdmin();
      return Promise.resolve(false);
    }
    state.adminState = "checking";
    paintAdmin();
    return sb.from("qish_admin").select("user_id").eq("user_id", user.id).maybeSingle()
      .then(function (res) {
        if (res.error) state.adminError = String(res.error.message || res.error);
        if (res.data && res.data.user_id) return true;
        // 没在名单里：如果邮箱对得上，自己认领一次（策略只放行指定邮箱）
        return claimRow(sb, user).then(function (out) {
          if (!out.ok) state.adminError = out.message || state.adminError;
          return out.ok;
        });
      })
      .then(function (isAdmin) {
        state.admin = !!isAdmin;
        state.adminState = isAdmin ? "admin" : "not-admin";
        paintAdmin();
        return state.admin;
      })
      .catch(function (error) {
        state.admin = false;
        state.adminState = "error";
        state.adminError = String(error && error.message ? error.message : error);
        paintAdmin();
        return false;
      });
  }

  /* 手动认领：把页面上的失败原因直接抛给界面，不再静默失败 */
  function claimAdmin() {
    var user = accountUser();
    var sb = client();
    if (!user) return Promise.resolve({ ok: false, message: "还没登录" });
    if (!sb) return Promise.resolve({ ok: false, message: "supabase.min.js 没加载" });
    return claimRow(sb, user).then(function (out) {
      if (out.ok) {
        state.admin = true;
        state.adminState = "admin";
        state.adminError = "";
        paintAdmin();
      } else {
        state.adminError = out.message;
        state.adminState = "not-admin";
        paintAdmin();
      }
      return out;
    });
  }

  /* 管理员入口按钮：只有管理员看得见，别人连按钮都没有 */
  function paintAdmin() {
    if (barEdit) barEdit.hidden = !state.admin;
    var launch = document.getElementById("content-edit");
    if (launch) {
      launch.hidden = !state.admin;
      launch.dataset.admin = state.admin ? "1" : "0";
    }
    if (window.QISH_ADMIN_EDITOR && typeof window.QISH_ADMIN_EDITOR.setAdmin === "function") {
      window.QISH_ADMIN_EDITOR.setAdmin(state.admin);
    }
    paintClaim();
  }

  /* 「我的资料」里那一小块：只有 @1369310673 的账号才看得到 */
  var ADMIN_MAIL_LOCAL = "1369310673";

  function paintClaim(mail) {
    var box = document.getElementById("admin-claim");
    if (!box) return;
    var email = state.email || "";
    var mine = email.toLowerCase().indexOf(ADMIN_MAIL_LOCAL + "@") === 0;
    box.hidden = !mine;
    if (!mine) return;
    var note = document.getElementById("admin-claim-state");
    var mailNode = document.getElementById("admin-claim-mail");
    var btn = document.getElementById("admin-claim-btn");
    if (mailNode) mailNode.textContent = email;
    if (btn) btn.hidden = !!state.admin;
    if (!note) return;
    if (state.admin) note.textContent = "已经是管理员，加号在左下角。";
    else if (mail) note.textContent = mail;
    else if (state.adminError) note.textContent = "没认领：" + state.adminError;
    else note.textContent = "还没认领。";
  }

  /* 认领管理员 + 重发验证邮件：都挂在「我的资料」那块小面板上 */
  document.addEventListener("click", function (event) {
    var t = event.target;
    if (!t || !t.closest) return;
    if (t.closest("#admin-claim-btn")) {
      var note = document.getElementById("admin-claim-state");
      var btn = document.getElementById("admin-claim-btn");
      if (btn) btn.disabled = true;
      if (note) note.textContent = "正在认领…";
      var content = window.QISH_CONTENT;
      if (content && content.claim) {
        content.claim().then(function (out) {
          if (btn) btn.disabled = false;
          var node = document.getElementById("admin-claim-state");
          if (node) node.textContent = out && out.ok ? "认领成功，加号出现了。" : ("不行：" + (out && out.message ? out.message : "原因不明"));
          paintAdmin();
        }, function (error) {
          if (btn) btn.disabled = false;
          var node = document.getElementById("admin-claim-state");
          if (node) node.textContent = "不行：" + (error && error.message ? error.message : error);
        });
      }
      return;
    }
    if (t.closest("#admin-mail-btn")) {
      var msg = document.getElementById("admin-claim-state");
      var sb = client();
      if (!sb || !state.email) { if (msg) msg.textContent = "先登录再点这个。"; return; }
      if (msg) msg.textContent = "正在重发验证邮件…";
      sb.auth.resend({ type: "signup", email: state.email }).then(function (res) {
        if (msg) msg.textContent = res && res.error ? ("重发失败：" + res.error.message) : ("验证邮件已发给 " + state.email + "，去邮箱点链接。");
      }, function (error) {
        if (msg) msg.textContent = "重发失败：" + (error && error.message ? error.message : error);
      });
    }
  });

  /* ---------------- 写 ---------------- */
  function saveNotice(body, active) {
    var sb = client();
    if (!sb) return Promise.reject(new Error("登录组件没加载"));
    return sb.from("qish_notice").upsert({
      id: 1,
      body: String(body || ""),
      active: !!active,
      updated_at: new Date().toISOString()
    }, { onConflict: "id" }).then(function (res) {
      if (res.error) throw res.error;
      return loadNotice();
    });
  }

  function savePost(post) {
    var sb = client();
    if (!sb) return Promise.reject(new Error("登录组件没加载"));
    var row = {
      id: String(post.id || "").trim() || ("p" + Date.now()),
      date: String(post.date || "").slice(0, 10) || new Date().toISOString().slice(0, 10),
      title: String(post.title || "").trim(),
      tag: post.tag ? String(post.tag).trim() : null,
      summary: post.summary ? String(post.summary).trim() : null,
      body: String(post.body || ""),
      pinned: !!post.pinned,
      updated_at: new Date().toISOString()
    };
    if (!row.title) return Promise.reject(new Error("标题不能空"));
    return sb.from("qish_post").upsert(row, { onConflict: "id" }).then(function (res) {
      if (res.error) throw res.error;
      return loadPosts();
    });
  }

  function deletePost(id) {
    var sb = client();
    if (!sb) return Promise.reject(new Error("登录组件没加载"));
    return sb.from("qish_post").delete().eq("id", String(id)).then(function (res) {
      if (res.error) throw res.error;
      return loadPosts();
    });
  }

  /* ---------------- 对外 ---------------- */
  window.QISH_CONTENT = {
    get ready() { return state.ready; },
    get error() { return state.error; },
    get admin() { return state.admin; },
    get adminState() { return state.adminState; },
    get adminError() { return state.adminError; },
    get email() { return state.email; },
    get posts() { return cloudPosts.slice(); },
    get notice() { return state.notice; },
    reload: function () {
      return Promise.all([loadNotice(), loadPosts()]).then(function () {
        state.ready = true;
      });
    },
    reloadPosts: loadPosts,
    reloadNotice: loadNotice,
    checkAdmin: checkAdmin,
    claim: claimAdmin,
    saveNotice: saveNotice,
    savePost: savePost,
    deletePost: deletePost
  };

  state.ready = false;
  window.QISH_CONTENT.reload();

  document.addEventListener("qish:account", function () { checkAdmin(); });
  document.addEventListener("qish:profile-open", function () { paintClaim(); });
  checkAdmin();
})();
