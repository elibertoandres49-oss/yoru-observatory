"""v17 验收：播放器重做（搜索 / 播放 / 队列 / 歌词）+ 公告条 + 管理员编辑器 + 手机不溢出。

跑法：python qa\\qish_nest_v17_qa.py
产出：同目录 qish_nest_v17_qa.result.json，截图落 qa/shots/
"""

import json
import os
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

EXPECT_VERSION = "qish-nest-v17.1"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "qa", "shots")
PORT = 8846
BASE = f"http://127.0.0.1:{PORT}"

checks = []


def ok(group, name, detail=None):
    checks.append({"group": group, "name": name, "ok": True, "detail": detail})


def bad(group, name, detail=None):
    checks.append({"group": group, "name": name, "ok": False, "detail": detail})


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve():
    handler = partial(Quiet, directory=ROOT)
    threading.Thread(target=ThreadingHTTPServer(("127.0.0.1", PORT), handler).serve_forever, daemon=True).start()


BOX = """(sel) => { const e = document.querySelector(sel); if (!e) return null;
  const b = e.getBoundingClientRect();
  return [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)]; }"""

AUDIO = """() => { const a = document.getElementById('music-audio');
  return {paused: a.paused, ct: Math.round((a.currentTime || 0) * 10) / 10, rs: a.readyState,
          has: !!a.src, title: (document.getElementById('music-now-title') || {}).textContent,
          fill: document.getElementById('music-seek-fill').style.width,
          queue: document.getElementById('music-queue-count').textContent}; }"""


def main():
    os.makedirs(SHOTS, exist_ok=True)
    serve()
    time.sleep(1)
    results = {"site_version": None, "passed": 0, "total": 0, "failed": [], "checks": []}

    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            channel="msedge", headless=True,
            args=["--autoplay-policy=no-user-gesture-required"],
        )

        # ---------- 桌面 ----------
        desk = browser.new_context(viewport={"width": 1440, "height": 900})
        page = desk.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.goto(f"{BASE}/index.html", wait_until="domcontentloaded", timeout=90000)
        page.wait_for_timeout(3500)

        results["site_version"] = page.get_attribute("meta[name=site-version]", "content")
        if results["site_version"] == EXPECT_VERSION:
            ok("version", "版本号是 " + EXPECT_VERSION, results["site_version"])
        else:
            bad("version", "版本号是 " + EXPECT_VERSION, results["site_version"])

        need = [
            ("content.js", "window.QISH_CONTENT"),
            ("admin.js", "window.QISH_ADMIN_EDITOR"),
            ("posts.js", "window.QISH_POSTS_RELOAD"),
            ("music.js", "window.__QISH_MUSIC__"),
        ]
        for label, path in need:
            if page.evaluate(f"() => !!{path}"):
                ok("wiring", label + " 已挂上", path)
            else:
                bad("wiring", label + " 已挂上", path)

        # 公告条 + 编辑器结构
        bar = page.evaluate(BOX, "#notice-bar")
        if bar:
            ok("notice", "公告条节点在页面里", bar)
        else:
            bad("notice", "公告条节点在页面里", bar)

        page.evaluate(
            """() => { const b = document.getElementById('notice-bar'); b.hidden = false;
                 document.documentElement.classList.add('has-notice');
                 document.getElementById('notice-text').textContent = '测试公告：窝里更新了播放器。'; }"""
        )
        page.wait_for_timeout(300)
        lay = page.evaluate(
            """() => { const b = document.getElementById('notice-bar').getBoundingClientRect();
                 const h = document.querySelector('.hero');
                 const first = [].slice.call(h.querySelectorAll('h1, p, span, strong'))
                   .find(e => e.textContent.trim().length > 1 && e.getBoundingClientRect().height > 8) || h;
                 const m = first.getBoundingClientRect();
                 return {barBottom: Math.round(b.bottom), mainTop: Math.round(m.top),
                         text: document.getElementById('notice-text').textContent.length}; }"""
        )
        if lay["text"] > 5 and lay["mainTop"] >= lay["barBottom"] - 4:
            ok("notice", "公告出现时正文让位，不压字", lay)
        else:
            bad("notice", "公告出现时正文让位，不压字", lay)
        page.screenshot(path=os.path.join(SHOTS, "v17-notice.png"))

        page.evaluate(
            """() => { const b = document.getElementById('notice-bar'); b.hidden = true;
                 document.documentElement.classList.remove('has-notice'); }"""
        )

        page.evaluate("() => window.QISH_ADMIN_EDITOR.setAdmin(true)")
        page.wait_for_timeout(300)
        edit = page.evaluate(BOX, "#content-edit")
        plus = page.evaluate("() => (document.getElementById('content-edit') || {}).textContent")
        if edit and edit[2] >= 44 and edit[3] >= 44 and plus.strip() == "＋":
            ok("admin", "入口是个加号，指头按得到", {"box": edit, "text": plus})
        else:
            bad("admin", "入口是个加号，指头按得到", {"box": edit, "text": plus})
        page.evaluate("() => document.getElementById('content-edit').click()")
        page.wait_for_timeout(500)
        landing = page.evaluate("() => (document.querySelector('.admin-tab.is-active') || {}).textContent")
        sheet = page.evaluate(BOX, ".admin-sheet")
        tabs = page.evaluate("() => document.querySelectorAll('.admin-tab').length")
        fields = page.evaluate("() => document.querySelectorAll('.admin-field').length")
        if landing == "日志":
            ok("admin", "点加号直接落在写日志那页", landing)
        else:
            bad("admin", "点加号直接落在写日志那页", landing)
        if edit and sheet and tabs == 2 and fields >= 5:
            ok("admin", "管理员有入口，编辑器两页签、字段齐", {"edit": edit, "sheet": sheet, "tabs": tabs, "fields": fields})
        else:
            bad("admin", "管理员有入口，编辑器两页签、字段齐", {"edit": edit, "sheet": sheet, "tabs": tabs, "fields": fields})
        page.screenshot(path=os.path.join(SHOTS, "v17-admin.png"))
        page.evaluate("() => window.QISH_ADMIN_EDITOR.close()")

        # 播放器：真搜真放
        page.evaluate("() => window.__QISH_MUSIC__.open()")
        page.wait_for_timeout(400)
        page.fill("#music-search-input", "ヨルシカ")
        page.evaluate("() => document.querySelector('.music-search-btn').click()")
        for _ in range(4):
            page.wait_for_timeout(5000)
            if page.evaluate("() => document.querySelectorAll('#music-results .music-row').length") >= 5:
                break
        rows = page.evaluate("() => document.querySelectorAll('#music-results .music-row').length")
        if rows >= 5:
            ok("music", "搜关键词，结果列表出来了", rows)
        else:
            bad("music", "搜关键词，结果列表出来了", rows)
        page.screenshot(path=os.path.join(SHOTS, "v17-music-search.png"))

        if rows:
            page.evaluate("() => document.querySelector('#music-results .music-row-play').click()")
            page.wait_for_timeout(7000)
            st = page.evaluate(AUDIO)
            page.screenshot(path=os.path.join(SHOTS, "v17-music-playing.png"))
            if not st["paused"] and st["ct"] > 1 and st["rs"] >= 2:
                ok("music", "点播放真的响，进度在走", st)
            else:
                bad("music", "点播放真的响，进度在走", st)
            if float((st["fill"] or "0%").replace("%", "")) > 0:
                ok("music", "进度条跟着动", st["fill"])
            else:
                bad("music", "进度条跟着动", st["fill"])
            if st["queue"] == "1":
                ok("music", "点一首就进队列", st["queue"])
            else:
                bad("music", "点一首就进队列", st["queue"])

            page.evaluate("() => window.__QISH_MUSIC__.next()")
            page.wait_for_timeout(1500)
            if page.evaluate("() => window.__QISH_MUSIC__.queue.length") == 1:
                ok("music", "队列只有一首时，下一首好好停住不报错", [])
            else:
                bad("music", "队列只有一首时，下一首好好停住不报错", [])

            page.evaluate("() => document.querySelector('[data-music-tab=lyric]').click()")
            page.wait_for_timeout(2500)
            lines = page.evaluate("() => document.querySelectorAll('.music-lyric-line').length")
            if lines >= 5:
                ok("music", "歌词页有词、能跟着滚", lines)
            else:
                bad("music", "歌词页有词、能跟着滚", lines)
            page.screenshot(path=os.path.join(SHOTS, "v17-music-lyric.png"))

            page.evaluate("() => document.querySelector('[data-music-tab=queue]').click()")
            page.wait_for_timeout(400)
            qrows = page.evaluate("() => document.querySelectorAll('#music-queue .music-row').length")
            if qrows >= 1:
                ok("music", "队列页看得到歌", qrows)
            else:
                bad("music", "队列页看得到歌", qrows)
            page.screenshot(path=os.path.join(SHOTS, "v17-music-queue.png"))

            mode = page.evaluate(
                """() => { const m = window.__QISH_MUSIC__; const a = m.mode;
                     m.setMode('shuffle'); const b = m.mode; m.setMode('list');
                     return [a, b]; }"""
            )
            if mode[1] == "shuffle":
                ok("music", "播放模式能切", mode)
            else:
                bad("music", "播放模式能切", mode)

        page.evaluate("() => window.__QISH_MUSIC__.close()")
        page.wait_for_timeout(300)
        if page.evaluate("() => document.getElementById('music-stage').hidden"):
            ok("music", "关得掉", [])
        else:
            bad("music", "关得掉", [])

        if not errs:
            ok("desk", "桌面上没 JS 报错", [])
        else:
            bad("desk", "桌面上没 JS 报错", errs[:3])
        desk.close()

        # ---------- 手机 ----------
        phone = browser.new_context(
            viewport={"width": 390, "height": 844},
            is_mobile=True, has_touch=True, device_scale_factor=2,
        )
        page = phone.new_page()
        perrs = []
        page.on("pageerror", lambda e: perrs.append(str(e)))
        page.goto(f"{BASE}/index.html", wait_until="domcontentloaded", timeout=90000)
        page.wait_for_timeout(2500)
        page.screenshot(path=os.path.join(SHOTS, "v17-m-home.png"))

        page.evaluate("() => window.__QISH_MUSIC__.open()")
        page.wait_for_timeout(600)
        page.screenshot(path=os.path.join(SHOTS, "v17-m-music-idle.png"))

        sheet = page.evaluate(BOX, ".music-sheet")
        if sheet and sheet[0] == 0 and sheet[2] <= 390 and sheet[3] <= 844:
            ok("mobile", "整页播放器正好一屏", sheet)
        else:
            bad("mobile", "整页播放器正好一屏", sheet)

        play = page.evaluate(BOX, "#music-play2")
        if play and play[2] >= 42 and play[3] >= 42:
            ok("mobile", "播放键够大", play)
        else:
            bad("mobile", "播放键够大", play)

        ctrl = page.evaluate(BOX, ".music-controls")
        if ctrl and ctrl[0] >= 0 and ctrl[0] + ctrl[2] <= 390:
            ok("mobile", "控制条没挤出去", ctrl)
        else:
            bad("mobile", "控制条没挤出去", ctrl)

        wave = page.evaluate(
            """() => { const e = document.querySelector('#music-wave'); const bars = [...e.querySelectorAll('i')];
                 const rects = bars.map(b => b.getBoundingClientRect());
                 const bottoms = rects.map(r => Math.round(r.bottom));
                 return {n: bars.length, w: Math.round(rects[0].width), h: Math.round(e.getBoundingClientRect().height),
                         spread: Math.max(...bottoms) - Math.min(...bottoms)}; }"""
        )
        if wave["n"] >= 20 and wave["w"] <= 6 and wave["spread"] <= 4:
            ok("mobile", "声波是整齐的一排竖条，底边对齐", wave)
        else:
            bad("mobile", "声波是整齐的一排竖条，底边对齐", wave)

        page.evaluate("() => document.querySelector('[data-music-tab=search]').click()")
        page.fill("#music-search-input", "米津玄師")
        page.evaluate("() => document.querySelector('.music-search-btn').click()")
        for _ in range(4):
            page.wait_for_timeout(5000)
            if page.evaluate("() => document.querySelectorAll('#music-results .music-row').length") >= 5:
                break
        mrows = page.evaluate("() => document.querySelectorAll('#music-results .music-row').length")
        if mrows >= 5:
            ok("mobile", "手机上搜得到", mrows)
        else:
            bad("mobile", "手机上搜得到", mrows)
        if mrows:
            page.evaluate("() => document.querySelector('#music-results .music-row-play').click()")
            page.wait_for_timeout(7000)
            st = page.evaluate(AUDIO)
            page.screenshot(path=os.path.join(SHOTS, "v17-m-music-playing.png"))
            if not st["paused"] and st["ct"] > 1:
                ok("mobile", "手机点播放真的响", st)
            else:
                bad("mobile", "手机点播放真的响", st)

        overflow = page.evaluate("() => document.scrollingElement.scrollWidth - innerWidth")
        if overflow <= 0:
            ok("mobile", "播放器没有横向溢出", overflow)
        else:
            bad("mobile", "播放器没有横向溢出", overflow)

        page.evaluate("() => window.__QISH_MUSIC__.close()")
        page.wait_for_timeout(300)
        page.evaluate("() => window.QISH_ADMIN_EDITOR.setAdmin(true)")
        page.evaluate("() => window.QISH_ADMIN_EDITOR.open()")
        page.wait_for_timeout(500)
        asheet = page.evaluate(BOX, ".admin-sheet")
        pres = page.evaluate("() => document.querySelectorAll('.admin-field').length")
        page.screenshot(path=os.path.join(SHOTS, "v17-m-admin.png"))
        if asheet and asheet[2] <= 390 and pres >= 5:
            ok("mobile", "手机上编辑器整屏好填", {"sheet": asheet, "fields": pres})
        else:
            bad("mobile", "手机上编辑器整屏好填", {"sheet": asheet, "fields": pres})
        page.evaluate("() => window.QISH_ADMIN_EDITOR.close()")

        if not perrs:
            ok("mobile", "手机上没 JS 报错", [])
        else:
            bad("mobile", "手机上没 JS 报错", perrs[:3])
        phone.close()
        browser.close()

    results["checks"] = checks
    results["total"] = len(checks)
    results["passed"] = sum(1 for c in checks if c["ok"])
    results["failed"] = [c["name"] for c in checks if not c["ok"]]
    out = os.path.join(ROOT, "qa", "qish_nest_v17_qa.result.json")
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(results, fh, ensure_ascii=False, indent=2)

    for c in checks:
        print("{:<10} {:<4} {:<34} {}".format(c["group"], "ok" if c["ok"] else "FAIL", c["name"], c["detail"]))
    print("\n{} / {} passed".format(results["passed"], results["total"]))
    if results["failed"]:
        print("failed:", results["failed"])


if __name__ == "__main__":
    main()
