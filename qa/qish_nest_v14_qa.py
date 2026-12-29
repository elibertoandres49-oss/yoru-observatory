# -*- coding: utf-8 -*-
"""QISHの窝 v14 · 自验收

跑法（站点根目录）：
    python qa/qish_nest_v14_qa.py
结果写 qa/qish_nest_v14_qa.result.json，控制台打印 通过 / 总数。

覆盖 v12 的全部回归（手机逐页 / 翻页手势 / 足迹 / 落页动画 / 桌面），加上 v14 的新东西：
  · 13 页（多一页 06 日志），导航 11 项
  · 日志：内容清空只留一格空位、点不开弹窗
  · 相册：走云端、标「所有人可见」、没登录拦下上传、说明字全删
  · 搜索：Ctrl+K 打开、搜「音游」出结果、Enter 跳页、搜「番剧」命中页面
  · 足迹：35 格热力、连续天数、最热闹
  · 聊天：每句有「回复」、表情条 24 个、回复条默认收起
  · 手机：触屏按键按压动效的 CSS 在
"""
import io
import json
import os
import socket
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8794
BASE = f"http://127.0.0.1:{PORT}/index.html"
PAGES = ["home", "about", "bangumi", "gallery", "manga", "posts", "rhythm",
         "gacha", "guestbook", "visits", "chat", "endcard", "footer"]
OUT = os.path.join(ROOT, "qa", "qish_nest_v14_qa.result.json")

results = []


def check(name, ok, detail=""):
    results.append({"name": name, "ok": bool(ok), "detail": detail})


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    handler = partial(Quiet, directory=ROOT)
    httpd = ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    httpd.serve_forever()


def wait_port(timeout=8):
    end = time.time() + timeout
    while time.time() < end:
        with socket.socket() as s:
            s.settimeout(0.4)
            if s.connect_ex(("127.0.0.1", PORT)) == 0:
                return True
        time.sleep(0.1)
    return False


def swipe(cdp, x0, y0, x1, y1, steps=10):
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y0}]})
    for i in range(1, steps + 1):
        cdp.send("Input.dispatchTouchEvent", {
            "type": "touchMove",
            "touchPoints": [{"x": x0 + (x1 - x0) * i / steps, "y": y0 + (y1 - y0) * i / steps}],
        })
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


OVERFLOW_JS = """(sel) => {
  const W = window.innerWidth + 1;
  const page = document.querySelector('#main-content > [data-page-active]') || document.querySelector(sel);
  if (!page) return [];
  const bad = [];
  page.querySelectorAll('*').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (r.right <= W && r.left >= -1) return;
    let n = el.parentElement, clipped = false;
    while (n && n !== document.body) {
      const cs = getComputedStyle(n);
      if (cs.overflowX !== 'visible' || cs.overflow === 'hidden') { clipped = true; break; }
      n = n.parentElement;
    }
    if (!clipped) bad.push((el.className || el.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
  });
  return bad.slice(0, 4);
}"""

BOTTOM_JS = """() => {
  const el = document.querySelector('#main-content > [data-page-active]');
  const pr = el.getBoundingClientRect();
  let maxDoc = 0, who = '';
  el.querySelectorAll('*').forEach(e => {
    const s = getComputedStyle(e);
    if (s.position === 'fixed' || s.visibility === 'hidden' || s.opacity === '0') return;
    if (e.closest('.marquee, .mascot-rays, .manga-wall, .bg-deco')) return;
    const r = e.getBoundingClientRect();
    if (r.height === 0) return;
    const doc = r.bottom - pr.top + el.scrollTop;
    if (doc > maxDoc) { maxDoc = doc; who = String(e.className || e.tagName).slice(0, 40); }
  });
  const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
  return {sh: el.scrollHeight, ch: el.clientHeight, maxScroll,
          atMax: Math.round(maxDoc - maxScroll), who};
}"""


def measure_bottom(pg, tries=3):
    last = None
    for _ in range(tries):
        pg.evaluate("""() => { const el = document.querySelector('#main-content > [data-page-active]');
            el.style.scrollBehavior = 'auto'; el.scrollTop = el.scrollHeight; }""")
        pg.wait_for_timeout(320)
        m = pg.evaluate(BOTTOM_JS)
        if last and last["sh"] == m["sh"]:
            return m
        last = m
    return last


def go(pg, pid):
    pg.evaluate("""(id) => {
      const p = window.__QISH_PAGER__;
      for (let i = 0; i < p.slides.length; i += 1) {
        if (p.slides[i] && p.slides[i].id === id) { p.go(i); return i; }
      }
      return -1;
    }""", pid)


def v14_checks(pg, tag):
    """日志 / 搜索 / 足迹 / 聊天 —— 与屏宽无关的部分"""
    check(f"{tag} 13 页", pg.evaluate("() => window.__QISH_PAGER__.total") == 13,
          pg.evaluate("() => window.__QISH_PAGER__.total"))
    check(f"{tag} 导航 11 项", pg.evaluate("() => document.querySelectorAll('#site-nav a').length") == 11)
    check(f"{tag} 版本 v14", pg.evaluate("() => document.querySelector('meta[name=site-version]').content") == "qish-nest-v14.0")

    # 日志（内容清空，只留一格空位）
    go(pg, "posts")
    pg.wait_for_timeout(700)
    check(f"{tag} 日志 0 篇", pg.evaluate("() => window.QISH_POST_VIEW.count") == 0)
    check(f"{tag} 日志留一格空位", pg.evaluate("() => document.querySelectorAll('#post-list .post-card.is-empty').length") == 1)
    check(f"{tag} 空位没写字", pg.evaluate("() => document.querySelector('#post-list .post-card.is-empty').textContent.replace('＋','').trim()") == "")
    check(f"{tag} 日志说明字删了", pg.evaluate("() => document.querySelectorAll('.post-note, #posts .gb-note').length") == 0)
    check(f"{tag} 没文章打不开弹窗", pg.evaluate("() => window.QISH_POST_VIEW.open(0)") is False)

    # 相册（云端，所有人可见）
    go(pg, "gallery")
    pg.wait_for_timeout(1400)
    g = pg.evaluate("""() => ({
      cloud: !!(window.__QISH_GALLERY__ && window.__QISH_GALLERY__.cloud),
      photos: window.__QISH_GALLERY__ ? window.__QISH_GALLERY__.photos.length : -1,
      chip: document.querySelector('.gallery-local-chip') ? document.querySelector('.gallery-local-chip').textContent.trim() : '',
      empty: !document.getElementById('gallery-empty').hidden,
      copy: document.querySelectorAll('#gallery-drop p, #gallery-drop small').length,
      privacy: document.querySelectorAll('.gallery-privacy').length
    })""")
    check(f"{tag} 相册走云端", g["cloud"] is True, g)
    check(f"{tag} 相册 0 张", g["photos"] == 0, g["photos"])
    check(f"{tag} 相册标所有人可见", g["chip"] == "所有人可见", g["chip"])
    check(f"{tag} 相册空态在", g["empty"] is True, g)
    check(f"{tag} 相册说明字删了", g["copy"] == 0 and g["privacy"] == 0, g)
    pg.evaluate("""() => {
      const dt = new DataTransfer();
      dt.items.add(new File([new Uint8Array([137,80,78,71,13,10,26,10])], 'x.png', {type: 'image/png'}));
      window.__QISH_GALLERY__.addFiles(dt.files);
    }""")
    pg.wait_for_timeout(1200)
    toast = pg.evaluate("() => document.getElementById('toast') ? document.getElementById('toast').textContent : ''")
    pg.evaluate("() => { const d = document.getElementById('auth-dialog'); if (d && d.open) d.close(); const m = document.getElementById('account-menu'); if (m) m.hidden = true; }")
    pg.wait_for_timeout(400)
    check(f"{tag} 没登录拦下上传", "登录" in toast, toast)

    clean = pg.evaluate("() => document.querySelectorAll('.gb-note, .visit-legend, .gallery-privacy').length")
    check(f"{tag} 全站解释小字删干净", clean == 0, clean)

    press = pg.evaluate("""() => {
      let hit = 0;
      function walk(rules) {
        for (const r of rules) {
          if (r.cssRules) { walk(r.cssRules); continue; }
          if (r.cssText && (r.cssText.includes('translateY(1.5px)') || r.cssText.includes('scale(0.82)'))) hit += 1;
        }
      }
      for (const sheet of document.styleSheets) {
        try { walk(sheet.cssRules); } catch (e) { /* 跨域 */ }
      }
      return hit;
    }""")
    check(f"{tag} 手机按压动效在", press >= 2, press)

    # 搜索
    pg.keyboard.press("Control+k")
    pg.wait_for_timeout(500)
    opened = pg.evaluate("() => document.getElementById('search-dialog').open")
    check(f"{tag} Ctrl+K 打开搜索", opened)
    n = pg.evaluate("() => window.QISH_SEARCH.query('音游') || document.querySelectorAll('#search-results .search-row').length")
    pg.wait_for_timeout(300)
    rows = pg.evaluate("() => document.querySelectorAll('#search-results .search-row').length")
    check(f"{tag} 搜「音游」有结果", rows >= 3, rows)
    pg.locator("#search-results .search-row-hit").first.click()
    pg.wait_for_timeout(900)
    check(f"{tag} 搜结果能跳页", pg.evaluate("() => document.getElementById('search-dialog').open") is False
          and pg.evaluate("() => window.__QISH_PAGER__.slides[window.__QISH_PAGER__.index].id") in ("rhythm", "posts"))
    pg.keyboard.press("Control+k")
    pg.wait_for_timeout(400)
    pg.evaluate("() => window.QISH_SEARCH.query('番剧')")
    pg.wait_for_timeout(300)
    hit_types = pg.evaluate("() => [...document.querySelectorAll('#search-results .search-row-type')].map(e => e.textContent)")
    check(f"{tag} 搜「番剧」命中页面", "页面" in hit_types, hit_types[:6])
    pg.evaluate("() => window.QISH_SEARCH.close()")
    pg.wait_for_timeout(250)

    # 足迹
    go(pg, "visits")
    pg.wait_for_timeout(900)
    v = pg.evaluate("""() => ({
      heat: document.querySelectorAll('#visit-heat .visit-heat-cell').length,
      today: document.querySelectorAll('#visit-heat-cell[data-today="1"], #visit-heat [data-today="1"]').length,
      streak: document.getElementById('visit-streak').textContent.trim(),
      best: document.getElementById('visit-best').textContent.trim(),
      bars: document.querySelectorAll('#visit-bars .visit-bar').length,
      state: document.getElementById('visit-state').dataset.state
    })""")
    check(f"{tag} 足迹 35 格热力", v["heat"] == 35, v["heat"])
    check(f"{tag} 热力标了今天", v["today"] == 1, v["today"])
    check(f"{tag} 连续天数是数字", v["streak"].replace(",", "").isdigit(), v["streak"])
    check(f"{tag} 最热闹有值", v["best"] not in ("", "—"), v["best"])
    check(f"{tag} 7 根柱还在", v["bars"] == 7, v["bars"])

    # 聊天
    go(pg, "chat")
    pg.wait_for_timeout(900)
    c = pg.evaluate("""() => {
      const items = document.querySelectorAll('#chat-list .chat-item').length;
      const replyBtns = document.querySelectorAll('#chat-list .chat-reply-btn').length;
      return {items, replyBtns};
    }""")
    check(f"{tag} 每句都有回复钮", c["items"] == c["replyBtns"], c)
    check(f"{tag} 回复条默认收起", pg.evaluate("() => document.getElementById('chat-reply').hidden") is True)
    pg.evaluate("() => document.getElementById('chat-emoji-toggle').click()")
    pg.wait_for_timeout(350)
    pg.evaluate("""() => { const d = document.getElementById('auth-dialog');
      if (d && d.open) d.close(); }""")
    emo = pg.evaluate("""() => ({
      hidden: document.getElementById('chat-emoji').hidden,
      cells: document.querySelectorAll('#chat-emoji .chat-emoji-cell').length
    })""")
    check(f"{tag} 表情条能展开 24 个", emo["hidden"] is False and emo["cells"] == 24, emo)
    if c["items"]:
        pg.locator("#chat-list .chat-reply-btn").first.click()
        pg.wait_for_timeout(300)
        check(f"{tag} 点回复出引用条", pg.evaluate("() => document.getElementById('chat-reply').hidden") is False)
        check(f"{tag} 引用条写了昵称", pg.evaluate("() => document.getElementById('chat-reply-text').textContent.trim().startsWith('@')"))
        pg.locator("#chat-reply-cancel").click()
        pg.wait_for_timeout(200)
        check(f"{tag} 引用条能取消", pg.evaluate("() => document.getElementById('chat-reply').hidden") is True)


def mobile_pass(pw, w, h):
    tag = f"{w}x{h}"
    browser = pw.chromium.launch(channel="msedge", headless=True)
    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1,
                              is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE, wait_until="networkidle", timeout=90000)
    pg.wait_for_timeout(1600)
    cdp = ctx.new_cdp_session(pg)

    check(f"{tag} 13 页", pg.evaluate("() => window.__QISH_PAGER__.total") == 13)
    check(f"{tag} 箭头可见", pg.evaluate("() => getComputedStyle(document.getElementById('pager-prev')).display !== 'none'"))
    check(f"{tag} 箭头不与音乐条重叠", pg.evaluate("""() => {
      const b = document.getElementById('pager-next').getBoundingClientRect();
      const d = document.querySelector('.music-dock').getBoundingClientRect();
      return b.bottom <= d.top + 1;
    }"""))

    swipe(cdp, int(w * 0.82), int(h * 0.62), int(w * 0.18), int(h * 0.63))
    pg.wait_for_timeout(950)
    check(f"{tag} 左滑到第 2 页", pg.evaluate("() => window.__QISH_PAGER__.index") == 1)
    swipe(cdp, int(w * 0.18), int(h * 0.62), int(w * 0.82), int(h * 0.63))
    pg.wait_for_timeout(950)
    check(f"{tag} 右滑回第 1 页", pg.evaluate("() => window.__QISH_PAGER__.index") == 0)
    swipe(cdp, int(w * 0.5), int(h * 0.75), int(w * 0.51), int(h * 0.35))
    pg.wait_for_timeout(700)
    check(f"{tag} 竖滑不翻页", pg.evaluate("() => window.__QISH_PAGER__.index") == 0)

    pg.locator("#pager-next").click(force=True)
    pg.wait_for_timeout(750)
    check(f"{tag} 点箭头下一页", pg.evaluate("() => window.__QISH_PAGER__.index") == 1)
    pg.locator("#pager-prev").click(force=True)
    pg.wait_for_timeout(750)
    check(f"{tag} 点箭头上一页", pg.evaluate("() => window.__QISH_PAGER__.index") == 0)

    dock_top = pg.evaluate("() => Math.round(document.querySelector('.music-dock').getBoundingClientRect().top)")
    for i, pid in enumerate(PAGES):
        go(pg, pid)
        pg.wait_for_timeout(620)
        check(f"{tag} {pid} 是当前页", pg.evaluate("() => document.querySelector('#main-content > [data-page-active]').id") == pid)
        bad = pg.evaluate(OVERFLOW_JS, "#main-content > [data-page-active]")
        check(f"{tag} {pid} 无横向溢出", not bad, bad)
        low = measure_bottom(pg)
        check(f"{tag} {pid} 滚到底不被浮层压住", low["atMax"] <= dock_top,
              {"atMax": low["atMax"], "dockTop": dock_top, "sh": low["sh"], "who": low["who"]})
        pg.evaluate("() => { const p = document.querySelector('#main-content > [data-page-active]'); p.scrollTop = 0; }")
        pg.wait_for_timeout(120)

    check(f"{tag} 搜索钮在顶栏", pg.evaluate("""() => {
      const b = document.getElementById('search-open').getBoundingClientRect();
      return b.width > 20 && b.right <= window.innerWidth + 1 && b.left >= 0;
    }"""))

    v14_checks(pg, tag)

    check(f"{tag} 无脚本报错", not errs, errs[:3])
    browser.close()


def reduced_pass(pw):
    browser = pw.chromium.launch(channel="msedge", headless=True)
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                              has_touch=True, reduced_motion="reduce")
    pg = ctx.new_page()
    pg.goto(BASE, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(900)
    go(pg, "gallery")
    pg.wait_for_timeout(80)
    check("reduced-motion 不挂 is-landing", pg.evaluate("""() => {
      const s = document.querySelector('#main-content > [data-page-active]');
      return !(s && s.classList.contains('is-landing'));
    }"""))
    go(pg, "gallery")
    pg.wait_for_timeout(1600)
    check("reduced-motion 相册还能用", pg.evaluate("() => !!window.__QISH_GALLERY__ && Array.isArray(window.__QISH_GALLERY__.photos) && !document.getElementById('gallery-empty').hidden"))
    browser.close()


def desktop_pass(pw):
    browser = pw.chromium.launch(channel="msedge", headless=True)
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE, wait_until="networkidle", timeout=90000)
    pg.wait_for_timeout(1500)

    check("桌面 13 页", pg.evaluate("() => window.__QISH_PAGER__.total") == 13)
    geo = pg.evaluate("""() => {
      const b = document.getElementById('pager-prev').getBoundingClientRect();
      const n = document.getElementById('pager-next').getBoundingClientRect();
      return {left: Math.round(b.x), right: Math.round(window.innerWidth - n.right)};
    }""")
    check("桌面箭头在两侧", geo["left"] <= 8 and geo["right"] <= 8, geo)

    heights = {}
    for pid in PAGES:
        go(pg, pid)
        pg.wait_for_timeout(560)
        heights[pid] = pg.evaluate("""() => {
          const p = document.querySelector('#main-content > [data-page-active]');
          return p.scrollHeight;
        }""")
    print("  desktop heights", heights)
    check("桌面 home 945 高", abs(heights["home"] - 945) <= 10, heights["home"])
    check("桌面 日志页不撑爆", heights["posts"] <= 1300, heights["posts"])
    check("桌面 足迹页不撑爆", heights["visits"] <= 1500, heights["visits"])

    go(pg, "posts")
    pg.wait_for_timeout(700)
    emptyCard = pg.evaluate("""() => {
      const c = document.querySelector('#post-list .post-card.is-empty');
      if (!c) return null;
      const r = c.getBoundingClientRect();
      return {w: Math.round(r.width), h: Math.round(r.height)};
    }""")
    check("桌面日志一格空位", bool(emptyCard) and emptyCard["w"] > 400, emptyCard)

    go(pg, "gallery")
    pg.wait_for_timeout(1200)
    gd = pg.evaluate("""() => {
      const d = document.getElementById('gallery-drop').getBoundingClientRect();
      return {w: Math.round(d.width), h: Math.round(d.height)};
    }""")
    check("桌面相册空态够大", gd["w"] > 900 and gd["h"] > 300, gd)

    go(pg, "rhythm")
    pg.wait_for_timeout(800)
    rhythm = pg.evaluate("""() => {
      const cards = document.querySelectorAll('#rhythm-grid .rhythm-card');
      return {total: cards.length, fold: getComputedStyle(document.getElementById('rhythm-fold')).display};
    }""")
    check("桌面音游 50 款", rhythm["total"] == 50, rhythm)
    check("桌面折叠按钮不出现", rhythm["fold"] == "none", rhythm["fold"])

    v14_checks(pg, "桌面")
    check("桌面无脚本报错", not errs, errs[:3])
    browser.close()


def main():
    threading.Thread(target=serve, daemon=True).start()
    if not wait_port():
        print("本地服务器起不来", PORT)
        raise SystemExit(2)
    with sync_playwright() as pw:
        mobile_pass(pw, 390, 844)
        mobile_pass(pw, 360, 740)
        desktop_pass(pw)
        reduced_pass(pw)

    passed = sum(1 for r in results if r["ok"])
    failed = [r for r in results if not r["ok"]]
    payload = {
        "suite": "v14_qa",
        "site_version": "qish-nest-v14.0",
        "viewport": ["390x844", "360x740", "1440x900", "390x844 reduced-motion"],
        "passed": passed,
        "total": len(results),
        "failed": failed,
        "results": results,
    }
    with io.open(OUT, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=2)
    for r in failed:
        print("FAIL", r["name"], "·", r["detail"])
    print(f"\n{passed} passed / {len(results)} total, failed: {len(failed)}")
    raise SystemExit(0 if not failed else 1)


if __name__ == "__main__":
    main()
