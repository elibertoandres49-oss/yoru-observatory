/* ============================================================================
   QISHの窝 · v17 管理员编辑器

   · 只有 qish_admin 名单里的人（1369310673 那个账号）看得到入口
   · 在这里改公告、写 / 改 / 删日志，存进 Supabase，别人刷新就能看到
   · 真正的门在数据库 RLS 上，这里只是把界面给到该给的人
   ========================================================================== */
(function () {
  "use strict";

  var STAGE_ID = "admin-stage";
  var isAdmin = false;
  var booted = false;
  var editingId = "";

  var els = {};

  function api() {
    return window.QISH_CONTENT || null;
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ---------------- 结构 ---------------- */
  function build() {
    if (booted) return;
    booted = true;

    var launch = el("button", "content-edit", "＋");
    launch.id = "content-edit";
    launch.type = "button";
    launch.hidden = false;
    launch.title = "写日志 / 改公告";
    launch.setAttribute("aria-label", "写日志、改公告");
    launch.addEventListener("click", function () { open("post"); });
    document.body.appendChild(launch);

    var stage = el("div", "admin-stage no-swipe");
    stage.id = STAGE_ID;
    stage.hidden = true;
    stage.innerHTML =
      '<div class="admin-sheet" role="dialog" aria-modal="true" aria-labelledby="admin-title">' +
        '<header class="admin-head">' +
          '<div>' +
            '<span class="gb-small-label">ADMIN <i>·</i> 窝内编辑</span>' +
            '<h2 class="admin-title" id="admin-title">写点什么</h2>' +
          '</div>' +
          '<div class="admin-head-tools">' +
            '<span class="admin-who" id="admin-who"></span>' +
            '<button class="music-close admin-close" id="admin-close" type="button" aria-label="关掉编辑器">' +
              '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
            '</button>' +
          '</div>' +
        '</header>' +
        '<div class="admin-gate" id="admin-gate" hidden>' +
          '<p class="admin-gate-text" id="admin-gate-text"></p>' +
          '<div class="admin-gate-actions">' +
            '<button class="btn btn-pop" type="button" id="admin-gate-login" hidden>去登录</button>' +
            '<button class="btn btn-pop" type="button" id="admin-gate-claim" hidden>把这个账号设为管理员</button>' +
            '<button class="btn" type="button" id="admin-gate-retry">重新检查</button>' +
          '</div>' +
        '</div>' +
        '<div class="admin-tabs" role="tablist">' +
          '<button class="admin-tab is-active" type="button" role="tab" data-admin-tab="notice" aria-selected="true">公告</button>' +
          '<button class="admin-tab" type="button" role="tab" data-admin-tab="post" aria-selected="false">日志</button>' +
        '</div>' +
        '<div class="admin-body">' +
          '<section class="admin-pane" data-admin-pane="notice">' +
            '<label class="admin-label" for="admin-notice-body">首页那条公告</label>' +
            '<textarea class="admin-textarea" id="admin-notice-body" rows="5" maxlength="500" placeholder="写一行就够。">' +
            '</textarea>' +
            '<label class="admin-check"><input type="checkbox" id="admin-notice-active"> 显示在首页</label>' +
            '<div class="admin-actions">' +
              '<button class="btn btn-pop" type="button" id="admin-notice-save">保存公告</button>' +
              '<button class="btn" type="button" id="admin-notice-clear">清空</button>' +
              '<span class="admin-status" id="admin-notice-status"></span>' +
            '</div>' +
          '</section>' +
          '<section class="admin-pane" data-admin-pane="post" hidden>' +
            '<div class="admin-post-split">' +
              '<div class="admin-post-list-wrap">' +
                '<p class="admin-label">已经有的</p>' +
                '<ul class="admin-post-list" id="admin-post-list"></ul>' +
                '<button class="btn" type="button" id="admin-post-new">＋ 新的一条</button>' +
              '</div>' +
              '<form class="admin-form" id="admin-form" autocomplete="off">' +
                '<div class="admin-form-row">' +
                  '<label class="admin-field"><span>日期</span><input type="date" id="admin-post-date" required></label>' +
                  '<label class="admin-field"><span>标签</span><input type="text" id="admin-post-tag" maxlength="12" placeholder="随手"> </label>' +
                '</div>' +
                '<label class="admin-field"><span>标题</span><input type="text" id="admin-post-title" maxlength="120" required></label>' +
                '<label class="admin-field"><span>一句话</span><input type="text" id="admin-post-summary" maxlength="120"></label>' +
                '<label class="admin-field"><span>正文（支持 ## 小标题、**粗体**、- 列表、> 引用）</span>' +
                  '<textarea class="admin-textarea" id="admin-post-body" rows="12"></textarea></label>' +
                '<label class="admin-check"><input type="checkbox" id="admin-post-pinned"> 置顶</label>' +
                '<div class="admin-actions">' +
                  '<button class="btn btn-pop" type="submit" id="admin-post-save">保存这条</button>' +
                  '<button class="btn" type="button" id="admin-post-reset">清空表单</button>' +
                  '<span class="admin-status" id="admin-post-status"></span>' +
                '</div>' +
              '</form>' +
            '</div>' +
          '</section>' +
        '</div>' +
      '</div>';
    document.body.appendChild(stage);

    els.stage = stage;
    els.launch = launch;
    els.tabs = stage.querySelectorAll("[data-admin-tab]");
    els.panes = stage.querySelectorAll("[data-admin-pane]");
    els.close = document.getElementById("admin-close");
    els.who = document.getElementById("admin-who");

    els.gate = document.getElementById("admin-gate");
    els.gateText = document.getElementById("admin-gate-text");
    els.gateLogin = document.getElementById("admin-gate-login");
    els.gateClaim = document.getElementById("admin-gate-claim");
    els.gateRetry = document.getElementById("admin-gate-retry");

    els.noticeBody = document.getElementById("admin-notice-body");
    els.noticeActive = document.getElementById("admin-notice-active");
    els.noticeSave = document.getElementById("admin-notice-save");
    els.noticeClear = document.getElementById("admin-notice-clear");
    els.noticeStatus = document.getElementById("admin-notice-status");

    els.postList = document.getElementById("admin-post-list");
    els.form = document.getElementById("admin-form");
    els.date = document.getElementById("admin-post-date");
    els.tag = document.getElementById("admin-post-tag");
    els.title = document.getElementById("admin-post-title");
    els.summary = document.getElementById("admin-post-summary");
    els.body = document.getElementById("admin-post-body");
    els.pinned = document.getElementById("admin-post-pinned");
    els.postSave = document.getElementById("admin-post-save");
    els.postReset = document.getElementById("admin-post-reset");
    els.postNew = document.getElementById("admin-post-new");
    els.postStatus = document.getElementById("admin-post-status");

    els.close.addEventListener("click", close);
    stage.addEventListener("click", function (event) {
      if (event.target === stage) close();
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !stage.hidden) close();
    });

    els.tabs.forEach(function (tab) {
      tab.addEventListener("click", function () { setTab(tab.dataset.adminTab); });
    });

    els.gateRetry.addEventListener("click", function () {
      var content = api();
      if (!content || !content.checkAdmin) return;
      els.gateText.textContent = "正在重新核对…";
      content.checkAdmin().then(paintGate, paintGate);
    });

    els.gateLogin.addEventListener("click", function () {
      var account = window.__QISH_ACCOUNT__;
      if (account && typeof account.openAuth === "function") account.openAuth();
      else els.gateText.textContent = "登录窗口没找到，刷新一下页面。";
    });

    els.gateClaim.addEventListener("click", function () {
      var content = api();
      if (!content || !content.claim) return;
      els.gateClaim.disabled = true;
      els.gateText.textContent = "正在绑定…";
      content.claim().then(function (out) {
        els.gateClaim.disabled = false;
        if (out && out.ok) {
          status(els.postStatus, "绑定好了，现在可以写。");
          paintGate();
        } else {
          els.gateText.textContent = "绑定失败：" + (out && out.message ? out.message : "未知原因");
        }
      }, function (error) {
        els.gateClaim.disabled = false;
        els.gateText.textContent = "绑定失败：" + fail(error);
      });
    });

    els.noticeSave.addEventListener("click", function () {
      saveNotice(els.noticeBody.value, els.noticeActive.checked);
    });
    els.noticeClear.addEventListener("click", function () {
      els.noticeBody.value = "";
      saveNotice("", false);
    });

    els.form.addEventListener("submit", function (event) {
      event.preventDefault();
      var post = {
        id: editingId || "",
        date: els.date.value || today(),
        title: els.title.value,
        tag: els.tag.value,
        summary: els.summary.value,
        body: els.body.value,
        pinned: els.pinned.checked
      };
      var content = api();
      if (!content) return;
      if (!isAdmin) {
        paintGate();
        status(els.postStatus, "还不是管理员，先看上面那行提示。", true);
        return;
      }
      status(els.postStatus, "存…");
      content.savePost(post).then(function () {
        status(els.postStatus, "存好了，别人刷新就能看到");
        resetForm();
        paintPosts();
      }).catch(function (error) {
        status(els.postStatus, fail(error), true);
      });
    });

    els.postNew.addEventListener("click", function () { resetForm(); els.title.focus(); });
    els.postReset.addEventListener("click", function () { resetForm(); });

    els.postList.addEventListener("click", function (event) {
      var edit = event.target.closest("[data-admin-post-edit]");
      var del = event.target.closest("[data-admin-post-delete]");
      var content = api();
      if (!content) return;
      if (edit) {
        var row = content.posts.filter(function (p) { return p.id === edit.dataset.adminPostEdit; })[0];
        if (!row) return;
        editingId = row.id;
        els.date.value = row.date || today();
        els.title.value = row.title || "";
        els.tag.value = row.tag || "";
        els.summary.value = row.summary || "";
        els.body.value = row.body || "";
        els.pinned.checked = !!row.pinned;
        els.postSave.textContent = "存这条改动";
        status(els.postStatus, "正在改「" + row.title + "」");
        els.title.focus();
      }
      if (del) {
        if (!window.confirm("删掉这条？删了就没了。")) return;
        status(els.postStatus, "删…");
        content.deletePost(del.dataset.adminPostDelete).then(function () {
          status(els.postStatus, "删掉了");
          resetForm();
          paintPosts();
        }).catch(function (error) {
          status(els.postStatus, fail(error), true);
        });
      }
    });
  }

  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }

  function status(node, text, isError) {
    if (!node) return;
    node.textContent = text || "";
    node.classList.toggle("is-error", !!isError);
  }

  function fail(error) {
    var message = String(error && error.message ? error.message : error);
    if (/Row Level Security|permission denied|new row violates/i.test(message)) return "没有权限，确认这个账号在管理员名单里。";
    if (/Failed to fetch|NetworkError/i.test(message)) return "连不上云端，检查网络。";
    return message;
  }

  /* ---------------- 公告 ---------------- */
  function paintNotice() {
    var content = api();
    var notice = content && content.notice;
    els.noticeBody.value = notice && notice.body ? notice.body : "";
    els.noticeActive.checked = !!(notice && notice.active);
  }

  function saveNotice(body, active) {
    var content = api();
    if (!content) return;
    if (!isAdmin) {
      paintGate();
      status(els.noticeStatus, "还不是管理员，先看上面那行提示。", true);
      return;
    }
    status(els.noticeStatus, "存…");
    content.saveNotice(body, active).then(function () {
      status(els.noticeStatus, "存好了，首页马上就有");
      paintNotice();
    }).catch(function (error) {
      status(els.noticeStatus, fail(error), true);
    });
  }

  /* ---------------- 日志列表 ---------------- */
  function paintPosts() {
    var content = api();
    var posts = content ? content.posts : [];
    if (!posts.length) {
      els.postList.replaceChildren(el("li", "admin-post-empty", "还没有云端的日志。"));
      return;
    }
    var frag = document.createDocumentFragment();
    posts.forEach(function (post) {
      var li = el("li", "admin-post-row");
      var info = el("div", "admin-post-info");
      info.appendChild(el("strong", "", post.title));
      info.appendChild(el("span", "", (post.date || "") + (post.tag ? " · " + post.tag : "")));
      li.appendChild(info);
      var edit = el("button", "admin-mini", "改");
      edit.type = "button";
      edit.dataset.adminPostEdit = post.id;
      li.appendChild(edit);
      var del = el("button", "admin-mini is-danger", "删");
      del.type = "button";
      del.dataset.adminPostDelete = post.id;
      li.appendChild(del);
      frag.appendChild(li);
    });
    els.postList.replaceChildren(frag);
  }

  function resetForm() {
    editingId = "";
    els.form.reset();
    els.date.value = today();
    els.postSave.textContent = "保存这条";
    status(els.postStatus, "");
  }

  /* ---------------- 开关 ---------------- */
  function setTab(name) {
    els.tabs.forEach(function (tab) {
      var on = tab.dataset.adminTab === name;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", String(on));
    });
    els.panes.forEach(function (pane) {
      pane.hidden = pane.dataset.adminPane !== name;
    });
  }

  function open(tab) {
    build();
    setTab(tab || "notice");
    paintNotice();
    paintPosts();
    if (!editingId) resetForm();
    els.stage.hidden = false;
    document.body.classList.add("modal-open");
    var who = window.__QISH_ACCOUNT__ && window.__QISH_ACCOUNT__.user;
    els.who.textContent = who && who.email ? who.email : "";
    paintGate();
    if (!isAdmin) {
      var content = api();
      if (content && content.checkAdmin) content.checkAdmin().then(paintGate, paintGate);
    }
  }

  /* 身份提示条：把「为什么不能写」说成人话 */
  function paintGate() {
    if (!els.gate) return;
    paintButtons();
    if (isAdmin) {
      els.gate.hidden = true;
      return;
    }
    var content = api();
    var state = content ? content.adminState : "idle";
    var email = content && content.email ? content.email : "";
    var err = content && content.adminError ? content.adminError : "";
    var account = window.__QISH_ACCOUNT__;
    var loggedIn = !!(account && account.user);
    var text = "";
    var showLogin = false;
    var showClaim = false;

    if (!loggedIn) {
      text = "现在没登录，只能看不能写。先登录，再回来点这里。";
      showLogin = true;
    } else if (state === "no-sdk") {
      text = "登录组件没加载，刷新页面试试。";
    } else if (state === "checking" || state === "idle") {
      text = "正在核对管理员身份…";
    } else {
      text = "当前账号 " + (email || "（没有邮箱）") + " 不在管理员名单里。";
      showClaim = true;
    }
    if (err && !isAdmin) text += " 云端说：" + err;

    els.gateText.textContent = text;
    els.gateLogin.hidden = !showLogin;
    els.gateClaim.hidden = !showClaim;
    els.gateRetry.hidden = showLogin;
    els.gate.hidden = false;
  }

  function paintButtons() {
    [els.noticeSave, els.noticeClear, els.postSave].forEach(function (node) {
      if (node) node.disabled = !isAdmin;
    });
  }

  function close() {
    if (!els.stage) return;
    els.stage.hidden = true;
    document.body.classList.remove("modal-open");
  }

  function setAdmin(next) {
    isAdmin = !!next;
    if (isAdmin) build();
    if (els.launch) {
      els.launch.hidden = false;
      els.launch.dataset.admin = isAdmin ? "1" : "0";
    }
    paintGate();
  }

  /* 入口在 content.js 里被 paintAdmin 调到，这里也自己盯一次 */
  window.QISH_ADMIN_EDITOR = {
    setAdmin: setAdmin,
    open: open,
    close: close,
    get admin() { return isAdmin; }
  };

  function boot() {
    build();
    var content = api();
    setAdmin(!!(content && content.admin));
    document.addEventListener("qish:account", function () {
      content = api();
      setAdmin(!!(content && content.admin));
    });
    window.setTimeout(function () {
      var current = api();
      if (current && current.admin) setAdmin(true);
    }, 2500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
