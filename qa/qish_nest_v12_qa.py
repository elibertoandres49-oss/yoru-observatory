# -*- coding: utf-8 -*-
"""QISHの窝 v12 · 自验收

跑法（站点根目录）：
    python qa/qish_nest_v12_qa.py
结果写 qa/qish_nest_v12_qa.result.json，控制台打印 通过 / 总数。

覆盖：
  · 390×844 / 360×740 两档手机逐页：无报错、无横向溢出、滚到底不被底部浮层压住
  · 左右翻页：真触摸事件左滑翻页 / 右滑回退 / 竖滑不翻页 / 底部箭头可点 / 首访提示
  · 足迹页：12 页总数、7 根柱、数值口径、刷新后本机计数 +1
  · 落页动画：is-landing 上得去、reduced-motion 下不上
  · 桌面 1440×900：12 页高度、箭头在两侧中部、条幅贴封面底、音游 50 款
"""
import io
import json
import os
import socket
import subprocess
import sys
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8769
BASE = f"http://127.0.0.1:{PORT}/index.html"
PAGES = ["home", "about", "bangumi", "gallery", "manga", "rhythm", "gacha",
         "guestbook", "visits", "chat", "endcard", "footer"]
OUT = os.path.join(ROOT, "qa", "qish_nest_v12_qa.result.json")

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
    """滚到底，用文档坐标算「内容最底边在视口里的位置」，内容还在长就等等再量。"""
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

    total = pg.evaluate("() => window.__QISH_PAGER__.total")
    check(f"{tag} 12 页", total == 12, total)

    check(f"{tag} 首访提示出现", pg.evaluate("() => !!document.querySelector('.pager-hint')"))
    check(f"{tag} 箭头可见", pg.evaluate("() => getComputedStyle(document.getElementById('pager-prev')).display !== 'none'"))
    check(f"{tag} 箭头不与音乐条重叠", pg.evaluate("""() => {
      const b = document.getElementById('pager-next').getBoundingClientRect();
      const d = document.querySelector('.music-dock').getBoundingClientRect();
      return b.bottom <= d.top + 1;
    }"""))

    # 触摸手势
    swipe(cdp, int(w * 0.82), int(h * 0.62), int(w * 0.18), int(h * 0.63))
    pg.wait_for_timeout(950)
    check(f"{tag} 左滑到第 2 页", pg.evaluate("() => window.__QISH_PAGER__.index") == 1)
    swipe(cdp, int(w * 0.18), int(h * 0.62), int(w * 0.82), int(h * 0.63))
    pg.wait_for_timeout(950)
    check(f"{tag} 右滑回第 1 页", pg.evaluate("() => window.__QISH_PAGER__.index") == 0)
    swipe(cdp, int(w * 0.5), int(h * 0.75), int(w * 0.51), int(h * 0.35))
    pg.wait_for_timeout(700)
    check(f"{tag} 竖滑不翻页", pg.evaluate("() => window.__QISH_PAGER__.index") == 0)

    # 箭头
    pg.locator("#pager-next").click(force=True)
    pg.wait_for_timeout(750)
    check(f"{tag} 点箭头下一页", pg.evaluate("() => window.__QISH_PAGER__.index") == 1)
    pg.locator("#pager-prev").click(force=True)
    pg.wait_for_timeout(750)
    check(f"{tag} 点箭头上一页", pg.evaluate("() => window.__QISH_PAGER__.index") == 0)

    # 落页动画
    pg.evaluate("() => window.__QISH_PAGER__.go(2)")
    pg.wait_for_timeout(90)
    check(f"{tag} 落页动画挂上 is-landing", pg.evaluate("""() => {
      const s = document.querySelector('#main-content > [data-page-active]');
      return s && s.classList.contains('is-landing');
    }"""))
    pg.wait_for_timeout(700)

    # 逐页：溢出 + 底部不压
    dock_top = pg.evaluate("() => Math.round(document.querySelector('.music-dock').getBoundingClientRect().top)")
    for i, pid in enumerate(PAGES):
        pg.evaluate(f"() => window.__QISH_PAGER__.go({i})")
        pg.wait_for_timeout(620)
        check(f"{tag} {pid} 是当前页", pg.evaluate("() => document.querySelector('#main-content > [data-page-active]').id") == pid)
        bad = pg.evaluate(OVERFLOW_JS, "#main-content > [data-page-active]")
        check(f"{tag} {pid} 无横向溢出", not bad, bad)
        low = measure_bottom(pg)
        check(f"{tag} {pid} 滚到底不被浮层压住", low["atMax"] <= dock_top,
              {"atMax": low["atMax"], "dockTop": dock_top, "sh": low["sh"], "who": low["who"]})
        pg.evaluate("() => { const p = document.querySelector('#main-content > [data-page-active]'); p.scrollTop = 0; }")
        pg.wait_for_timeout(120)

    # 足迹页
    pg.evaluate("() => window.__QISH_PAGER__.go(8)")
    pg.wait_for_timeout(900)
    visits = pg.evaluate("""() => ({
      total: document.getElementById('visit-total').textContent.trim(),
      state: document.getElementById('visit-state').dataset.state,
      bars: document.querySelectorAll('#visit-bars .visit-bar').length,
      today: document.getElementById('visit-today').textContent.trim(),
      device: document.getElementById('visit-device').textContent.trim(),
      first: document.getElementById('visit-first').textContent.trim(),
      local: window.__QISH_VISITS__ ? window.__QISH_VISITS__.local.hits : null,
      cloud: !!window.__QISH_VISITS__ && !!window.__QISH_VISITS__.cloud
    })""")
    check(f"{tag} 足迹有 7 根柱", visits["bars"] == 7, visits["bars"])
    check(f"{tag} 足迹今日 ≥1", visits["today"] not in ("", "0"), visits["today"])
    check(f"{tag} 足迹总数是数字", visits["total"].replace(",", "").isdigit(), visits["total"])
    check(f"{tag} 足迹首次日期有值", len(visits["first"]) >= 8, visits["first"])
    print("  visits", visits)
    before = visits["local"]
    pg.reload(wait_until="networkidle")
    pg.wait_for_timeout(1500)
    after = pg.evaluate("() => window.__QISH_VISITS__.local.hits")
    check(f"{tag} 刷新后本机计数 +1", after == before + 1, {"before": before, "after": after})

    check(f"{tag} 无脚本报错", not errs, errs[:3])
    browser.close()


def reduced_pass(pw):
    browser = pw.chromium.launch(channel="msedge", headless=True)
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
                              has_touch=True, reduced_motion="reduce")
    pg = ctx.new_page()
    pg.goto(BASE, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(900)
    pg.evaluate("() => window.__QISH_PAGER__.go(3)")
    pg.wait_for_timeout(80)
    check("reduced-motion 不挂 is-landing", pg.evaluate("""() => {
      const s = document.querySelector('#main-content > [data-page-active]');
      return !(s && s.classList.contains('is-landing'));
    }"""))
    check("reduced-motion 仍能翻页", pg.evaluate("() => window.__QISH_PAGER__.index") == 3)
    browser.close()


def desktop_pass(pw):
    browser = pw.chromium.launch(channel="msedge", headless=True)
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE, wait_until="networkidle", timeout=90000)
    pg.wait_for_timeout(1500)
    check("桌面 12 页", pg.evaluate("() => window.__QISH_PAGER__.total") == 12)
    geo = pg.evaluate("""() => {
      const b = document.getElementById('pager-prev').getBoundingClientRect();
      const n = document.getElementById('pager-next').getBoundingClientRect();
      return {left: Math.round(b.x), top: Math.round(b.y), right: Math.round(window.innerWidth - n.right)};
    }""")
    check("桌面箭头在两侧中部", geo["left"] <= 8 and geo["right"] <= 8 and 380 < geo["top"] < 520, geo)
    heights = {}
    for i, pid in enumerate(PAGES):
        pg.evaluate(f"() => window.__QISH_PAGER__.go({i})")
        pg.wait_for_timeout(560)
        h = pg.evaluate("""() => {
          const p = document.querySelector('#main-content > [data-page-active]');
          return {scroll: p.scrollHeight, client: p.clientHeight};
        }""")
        heights[pid] = h["scroll"]
    print("  desktop heights", heights)
    check("桌面 home 945 高", abs(heights["home"] - 945) <= 8, heights["home"])
    check("桌面 足迹页不撑爆", heights["visits"] <= 1400, heights["visits"])
    marquee = pg.evaluate("""() => {
      window.__QISH_PAGER__.go(0);
      return true;
    }""")
    pg.wait_for_timeout(700)
    marquee = pg.evaluate("""() => {
      const m = document.querySelector('#main-content > .hero > .marquee').getBoundingClientRect();
      const hero = document.querySelector('#main-content > .hero').getBoundingClientRect();
      return {pos: getComputedStyle(document.querySelector('#main-content > .hero > .marquee')).position,
              delta: Math.round(Math.abs(m.bottom - hero.bottom))};
    }""")
    check("桌面条幅仍贴封面底", marquee["pos"] == "absolute" and marquee["delta"] < 4, marquee)
    pg.evaluate("() => window.__QISH_PAGER__.go(5)")
    pg.wait_for_timeout(800)
    rhythm = pg.evaluate("""() => {
      const cards = document.querySelectorAll('#rhythm-grid .rhythm-card');
      const shown = [...cards].filter(c => getComputedStyle(c).display !== 'none').length;
      return {total: cards.length, shown, fold: getComputedStyle(document.getElementById('rhythm-fold')).display};
    }""")
    check("桌面音游 50 款全显示", rhythm["total"] == 50 and rhythm["shown"] == 50, rhythm)
    check("桌面折叠按钮不出现", rhythm["fold"] == "none", rhythm["fold"])
    check("桌面无脚本报错", not errs, errs[:3])
    browser.close()


def main():
    threading.Thread(target=serve, daemon=True).start()
    if not wait_port():
        print("本地服务器起不来", PORT)
        sys.exit(2)
    with sync_playwright() as pw:
        mobile_pass(pw, 390, 844)
        mobile_pass(pw, 360, 740)
        desktop_pass(pw)
        reduced_pass(pw)

    passed = sum(1 for r in results if r["ok"])
    failed = [r for r in results if not r["ok"]]
    payload = {
        "suite": "v12_qa",
        "site_version": "qish-nest-v12.0",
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
    sys.exit(0 if not failed else 1)


if __name__ == "__main__":
    main()
