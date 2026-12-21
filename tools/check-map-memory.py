"""Run against Vite with Playwright. Check both map surfaces, including the detached one."""
import argparse
import shutil
from playwright.sync_api import sync_playwright


def check(page, base):
    errors = []
    navigations = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("framenavigated", lambda f: navigations.append(f.url) if f == page.main_frame else None)
    # Record the actual drawing target and its source without retaining discarded canvases.
    page.add_init_script("""(() => {
      const proto = CanvasRenderingContext2D.prototype, draw = proto.drawImage;
      proto.drawImage = function(source, ...args) {
        if (this.canvas.id === 'mapcv' && source instanceof HTMLCanvasElement)
          window.paper = source;
        return draw.call(this, source, ...args);
      };
    })()""")
    page.goto(base.rstrip("/") + "/map-test.html?closed")
    page.wait_for_function("window.__done", timeout=90000)

    def sizes():
        return page.evaluate("""() => [document.querySelector('#mapcv'), window.paper]
            .map(c => [c.width, c.height])""")

    for width, height in [(390, 844), (844, 390), (2560, 1440), (390, 844)]:
        page.set_viewport_size(dict(width=width, height=height))
        page.locator("#mapbtn").tap()
        page.wait_for_function("window.paper && paper.width > 0")
        assert page.locator("#mapov img.parchment").count() == 0
        initial = sizes()
        for (w, h), limit in zip(initial, [2_000_000, 3_125_000]):
            assert 0 < w*h <= limit and max(w, h) <= 4000, initial
        page.evaluate("for(let i=0;i<6;i++) document.querySelector('.zoom-in').click()")
        assert page.locator("#mapov .scale").text_content() == "10 m"
        assert sizes() == initial
        page.mouse.move(width/2, height/2)
        page.mouse.down()
        page.mouse.move(width/5, height/4, steps=4)
        page.mouse.up()
        assert sizes() == initial
        assert page.evaluate("""() => {
            const c = document.querySelector('#mapcv'), g = c.getContext('2d');
            return [5, c.width-5].every(x => [5, c.height-5].every(y =>
                g.getImageData(x, y, 1, 1).data[3] === 255));
        }""")
        if width == 844:
            page.set_viewport_size(dict(width=390, height=844))
            page.wait_for_function("paper.height > paper.width")
        page.locator(".maptools .close").tap()
        assert sizes() == [[0, 0], [0, 0]]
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
