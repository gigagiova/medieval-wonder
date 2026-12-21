"""Run against Vite with Playwright. Check the display canvas and the combined ink budget."""
import argparse
import shutil
from playwright.sync_api import sync_playwright


def check(page, base):
    errors = []
    navigations = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("framenavigated", lambda f: navigations.append(f.url) if f == page.main_frame else None)
    # Track both reusable sources and count settled, full-size draws.
    page.add_init_script("""(() => {
      const proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage;
      window.sheets = new Set();
      window.details = 0;
      proto.drawImage = function(source, ...args) {
        if (this.canvas.id === 'mapcv' && source instanceof HTMLCanvasElement) {
          sheets.add(source);
          if (source.width === this.canvas.width && source.height === this.canvas.height &&
              args[0] === 0 && args[1] === 0 && args[2] === this.canvas.clientWidth) details++;
        }
        return draw.call(this, source, ...args);
      };
    })()""")
    page.goto(base.rstrip("/") + "/map-test.html?closed")
    page.wait_for_function("window.__done", timeout=90000)

    def sizes():
        return page.evaluate("""() => [document.querySelector('#mapcv'), ...sheets]
            .map(c => [c.width, c.height])""")

    for width, height in [(390, 844), (844, 390), (2560, 1440), (390, 844)]:
        page.set_viewport_size(dict(width=width, height=height))
        hits = page.evaluate("details")
        page.locator("#mapbtn").tap()
        page.wait_for_function("hits => details > hits", arg=hits)
        assert page.locator("#mapov img.parchment").count() == 0
        initial = sizes()
        assert len(initial) == 3 and all(min(s) > 0 and max(s) <= 4000 for s in initial), initial
        assert initial[0][0]*initial[0][1] <= 2_000_000, initial
        assert sum(w*h for w,h in initial[1:]) <= 3_125_000, initial
        # A burst of wheel events must be coalesced before the next paint.
        # Count actual canvas operations so this stays independent of hardware.
        page.evaluate("""() => {
            const c = document.querySelector('#mapcv');
            const old = CanvasRenderingContext2D.prototype.fillText;
            window.paints = 0;
            c.getContext('2d').fillText = function(...args) {
                if (args[0] === 'Septentrio') paints++;
                return old.apply(this,args);
            };
            for(let i=0;i<20;i++) c.dispatchEvent(new WheelEvent('wheel',
                {deltaY:-12, clientX:180, clientY:160, cancelable:true}));
            if(paints) throw Error('Wheel handler painted synchronously');
        }""")
        assert page.evaluate("new Promise(r => requestAnimationFrame(() => r(paints)))") == 1
        hits = page.evaluate("details")
        page.evaluate("for(let i=0;i<6;i++) document.querySelector('.zoom-in').click()")
        assert page.locator("#mapov .scale").text_content() == "10 m"
        assert sizes() == initial
        page.mouse.move(width/2, height/2)
        page.mouse.down()
        page.mouse.move(width/5, height/4, steps=4)
        page.mouse.up()
        page.wait_for_function("hits => details > hits", arg=hits)
        assert sizes() == initial
        assert page.evaluate("""() => {
            const c = document.querySelector('#mapcv'), g = c.getContext('2d');
            return [5, c.width-5].every(x => [5, c.height-5].every(y =>
                g.getImageData(x, y, 1, 1).data[3] === 255));
        }""")
        if width == 844:
            page.set_viewport_size(dict(width=390, height=844))
            page.wait_for_function("mapcv.height > mapcv.width")
        # Dismiss mid-refinement and allow queued timers to run.
        page.evaluate("document.querySelector('.zoom-out').click()")
        page.wait_for_timeout(20)
        page.locator(".maptools .close").tap()
        page.wait_for_timeout(190)
        assert sizes() == [[0, 0]] * 3
        print(f"{width}×{height} surfaces {initial}, released on close")
    assert len(navigations) == 1, navigations
    assert not errors, errors


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="http://localhost:5173")
    parser.add_argument("--browser", choices=["chromium", "webkit"], default="chromium")
    args = parser.parse_args()
    with sync_playwright() as pw:
        engine = getattr(pw, args.browser)
        executable = shutil.which("chromium") if args.browser == "chromium" else engine.executable_path
        browser = engine.launch(executable_path=executable)
        check(browser.new_page(viewport=dict(width=390, height=844), device_scale_factor=3,
                               has_touch=True, is_mobile=True), args.base)
        browser.close()
