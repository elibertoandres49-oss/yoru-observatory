# -*- coding: utf-8 -*-
"""QISHの窝 v11.2 · 手机端专项验收

跑法（在站点根目录，或任意目录都行，脚本会自己找根目录）：
    python qa/qish_nest_v11_2_mobile_qa.py

它自己起一个 http.server（8767），用 Edge 无头跑 390×844 / 360×740 / 1440×900 三档，
检查：11 页无脚本报错、底部浮层不压内容、音游折叠、聊天输入条位置、桌面无回归。
全部通过 exit 0，否则 exit 1 并打印失败项。
"""
import asyncio, json, os, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8767
URL = "http://127.0.0.1:%d/index.html" % PORT
FAILED = []
PASSED = []


def check(name, ok, detail=""):
    (PASSED if ok else FAILED).append(name)
    print(("PASS " if ok else "FAIL ") + name + (("  · " + str(detail)) if detail else ""))


PAGE_FINAL = """() => {
  const p = document.querySelector('#main-content > [data-page-active]');
  const dock = document.querySelector('.music-dock').getBoundingClientRect();
  const inFlow = e => {
    const s = getComputedStyle(e);
    return s.position !== 'fixed' && s.position !== 'absolute' && !e.closest('.toast') && !e.closest('[role="status"]');
  };
  const kids = [...p.querySelectorAll('h1,h2,h3,p,li,a,button,input,textarea,.profile-card,.chat-shell,.manga-card,.gacha-shell')]
    .filter(e => {
      const s = getComputedStyle(e), b = e.getBoundingClientRect();
      return b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden]') && inFlow(e);
    });
  const maxBottom = kids.length ? Math.max.apply(null, kids.map(e => e.getBoundingClientRect().bottom)) : 0;
  // 只有「没有任何祖先裁切」的超宽元素才算真溢出（跑马灯、射线这类本来就该被裁）
  const clipped = e => {
    for (let up = e.parentElement; up && up !== document.body; up = up.parentElement) {
      const s = getComputedStyle(up);
      if (/hidden|clip|auto|scroll/.test(s.overflowX)) return true;
    }
    return false;
  };
  const leaking = [...p.querySelectorAll('*')].filter(e => {
    const b = e.getBoundingClientRect(), s = getComputedStyle(e);
    return b.width > 0 && s.display !== 'none' && s.visibility !== 'hidden'
      && (b.right > innerWidth + 2 || b.left < -2) && !clipped(e);
  }).slice(0, 3).map(e => e.tagName.toLowerCase() + '.' + (e.className || '').toString().split(/\\s+/)[0]);
  return { id: p.id, maxBottom: Math.round(maxBottom), dockTop: Math.round(dock.top), leaking };
}"""


async def phone(viewport, label):
    async with async_playwright() as pw:
        b = await pw.chromium.launch(channel="msedge", headless=True)
        ctx = await b.new_context(viewport=viewport, is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL, wait_until="load")
        await pg.wait_for_timeout(2600)
        total = await pg.evaluate("()=>window.__QISH_PAGER__.total")
        check("%s 页数 = 11" % label, total == 11, total)

        for i in range(total):
            await pg.evaluate("(i)=>window.__QISH_PAGER__.go(i)", i)
            await pg.wait_for_timeout(700)
            await pg.evaluate("""() => {
              const p = document.querySelector('#main-content > [data-page-active]');
              p.scrollTop = p.scrollHeight;
            }""")
            await pg.wait_for_timeout(260)
            await pg.evaluate("""() => {
              const p = document.querySelector('#main-content > [data-page-active]');
              p.scrollTop = p.scrollHeight;
            }""")
            await pg.wait_for_timeout(320)
            d = await pg.evaluate(PAGE_FINAL)
            check("%s %s 内容不被底部条压住" % (label, d["id"]), d["maxBottom"] <= d["dockTop"], d)
            check("%s %s 无横向溢出" % (label, d["id"]), not d["leaking"], d["leaking"])

        # 音游折叠
        await pg.evaluate("()=>window.__QISH_PAGER__.go(5)")
        await pg.wait_for_timeout(800)
        closed = await pg.evaluate("""() => {
          const btn = document.querySelector('#rhythm-fold');
          const vis = [...document.querySelectorAll('#rhythm-grid .rhythm-card')].filter(e => e.getBoundingClientRect().height > 0).length;
          return { hidden: btn.hidden, label: btn.textContent.trim(), vis, fold: document.querySelector('#rhythm-grid').dataset.fold };
        }""")
        check("%s 音游默认只显示 8 款" % label, closed["vis"] == 8 and closed["fold"] == "closed", closed)
        check("%s 折叠按钮文案带总数" % label, not closed["hidden"] and "50" in closed["label"], closed["label"])
        await pg.click("#rhythm-fold")
        await pg.wait_for_timeout(600)
        opened = await pg.evaluate("""() => {
          const vis = [...document.querySelectorAll('#rhythm-grid .rhythm-card')].filter(e => e.getBoundingClientRect().height > 0).length;
          return { vis, label: document.querySelector('#rhythm-fold').textContent.trim() };
        }""")
        check("%s 展开后 50 款全部显示" % label, opened["vis"] == 50, opened)
        check("%s 展开后按钮变「收起」" % label, "收起" in opened["label"], opened["label"])

        # 聊天输入条在音乐条上面
        await pg.evaluate("()=>window.__QISH_PAGER__.go(8)")
        await pg.wait_for_timeout(800)
        chat = await pg.evaluate("""() => {
          const form = document.querySelector('#chat-form').getBoundingClientRect();
          const dock = document.querySelector('.music-dock').getBoundingClientRect();
          return { formBottom: Math.round(form.bottom), dockTop: Math.round(dock.top) };
        }""")
        check("%s 聊天输入条不被音乐条压住" % label, chat["formBottom"] < chat["dockTop"], chat)

        check("%s 无脚本报错" % label, not errs, errs[:2])
        await b.close()


async def desktop():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(channel="msedge", headless=True)
        ctx = await b.new_context(viewport={"width": 1440, "height": 900})
        pg = await ctx.new_page()
        errs, cons = [], []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
        await pg.goto(URL, wait_until="load")
        await pg.wait_for_timeout(2600)
        d = await pg.evaluate("""() => {
          const fold = document.querySelector('#rhythm-fold');
          const cards = [...document.querySelectorAll('#rhythm-grid .rhythm-card')].filter(e => e.getBoundingClientRect().height > 0).length;
          const mq = document.querySelector('.marquee').getBoundingClientRect();
          const hero = document.querySelector('.hero').getBoundingClientRect();
          return { foldDisplay: getComputedStyle(fold).display, cards,
                   marqueeAtHeroBottom: Math.abs(mq.bottom - hero.bottom) < 4 };
        }""")
        check("桌面 音游 50 款全显示", d["cards"] == 50, d["cards"])
        check("桌面 折叠按钮不出现", d["foldDisplay"] == "none", d["foldDisplay"])
        check("桌面 封面条幅仍在封面底部", d["marqueeAtHeroBottom"], d)
        check("桌面 无脚本报错", not errs and not cons, (errs[:2], cons[:2]))
        await b.close()


def main():
    server = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd=ROOT,
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1.6)
        asyncio.run(phone({"width": 390, "height": 844}, "390x844"))
        asyncio.run(phone({"width": 360, "height": 740}, "360x740"))
        asyncio.run(desktop())
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except Exception:
            server.kill()

    print("\n%d passed / %d total, failed: %s" % (len(PASSED), len(PASSED) + len(FAILED), FAILED))
    with open(os.path.join(ROOT, "qa", "qish_nest_v11_2_mobile_qa.result.json"), "w", encoding="utf-8") as fh:
        json.dump({"passed": len(PASSED), "total": len(PASSED) + len(FAILED), "failed": FAILED}, fh, ensure_ascii=False, indent=2)
    sys.exit(1 if FAILED else 0)


if __name__ == "__main__":
    main()
