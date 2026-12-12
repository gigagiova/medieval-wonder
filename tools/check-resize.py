"""Exercise the game's real frame loop, pointer lock and map with a changing viewport."""
import argparse
import math
from pathlib import Path

from playwright.sync_api import sync_playwright

cli = argparse.ArgumentParser()
cli.add_argument('--base', default='http://127.0.0.1:4173')
cli.add_argument('--out', type=Path, default=Path('/tmp/resize'))
cli.add_argument('--chromium', default='/usr/bin/chromium')
args = cli.parse_args()
args.out.mkdir(parents=True, exist_ok=True)

with sync_playwright() as api:
    browser = api.chromium.launch(executable_path=args.chromium, args=[
        '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 440, 'height': 390})
    page.set_default_timeout(480000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def check(label, width, height):
        # The first draw after a change must update both culling and projection.
        page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
        state = page.evaluate("""() => {
            const c = __renderer.domElement, m = __camera.projectionMatrix.elements;
            const {composer, ao, grade} = __look;
            const size = t => [t.width, t.height];
            return {
                css: [c.clientWidth, c.clientHeight], ratio: __renderer.getPixelRatio(),
                aspect: __camera.aspect, projection: m[5] / m[0],
                buffers: [c, composer.readBuffer, composer.writeBuffer, ao].map(size)
                    .concat([grade.uniforms.uRes.value.toArray()]),
                stats: __stats()
            };
        }""")
        print(label, state, flush=True)
        page.screenshot(path=args.out / (label + '.png'))
        assert state['css'] == [width, height]
        assert math.isclose(state['aspect'], width / height)
        assert math.isclose(state['projection'], width / height)
        expected = [math.floor(x * state['ratio']) for x in (width, height)]
        assert all(size == expected for size in state['buffers'])
        assert not errors, errors

    page.goto(args.base + '/?debug', wait_until='domcontentloaded')
    page.wait_for_function("document.querySelector('body > canvas') && !window.__camera")
    page.set_viewport_size({'width': 740, 'height': 390})
    page.wait_for_function('window.__ready')
    page.locator('.enter').click()
    # Allow a full adaptive resolution sample even on slow software renderers.
    page.evaluate("""() => new Promise(resolve => {
        let left = 20;
        function tick() { if (--left) requestAnimationFrame(tick); else resolve(); }
        requestAnimationFrame(tick);
    })""")
    check('widened', 740, 390)

    locked = 'document.pointerLockElement === __renderer.domElement'
    assert page.evaluate(locked)
    page.keyboard.press('m')
    page.wait_for_selector('#mapov')
    page.wait_for_function('!document.pointerLockElement')
    page.set_viewport_size({'width': 390, 'height': 844})
    page.wait_for_function("""() => {
        const c = document.querySelector('#mapov canvas');
        return c.width === 390 && c.height === c.clientHeight;
    }""")
    page.screenshot(path=args.out / 'map.png')
    page.keyboard.press('m')
    page.wait_for_selector('#mapov', state='hidden')
    check('portrait', 390, 844)
    assert page.evaluate(locked)
    page.set_viewport_size({'width': 844, 'height': 390})
    check('landscape', 844, 390)

    # A layout change can happen without a window resize event.
    page.evaluate("__renderer.domElement.style.width = '593px'")
    check('layout', 593, 390)
    page.evaluate("__renderer.domElement.style.removeProperty('width')")
    check('restored', 844, 390)
    # Deliver several turns' worth of relative motion under native lock.
    delta = page.evaluate("""() => {
        const yaw = __player.yaw;
        for (let i = 0; i < 120; ++i)
            document.dispatchEvent(new MouseEvent('mousemove', {movementX: 64}));
        return __player.yaw - yaw;
    }""")
    assert abs(delta) > 4 * math.pi
    page.keyboard.press('Escape')
    page.wait_for_function('!document.pointerLockElement')
    page.mouse.click(410, 200)
    page.wait_for_function(locked)
    page.keyboard.press('Escape')
    page.wait_for_function('!document.pointerLockElement')

    # A denied request must never hide a free cursor or turn on hover.
    page.evaluate("""() => {
        __renderer.domElement.requestPointerLock = () => Promise.reject(new DOMException('Denied'));
    }""")
    page.mouse.click(410, 200)
    page.wait_for_selector('#capture-hint')
    yaw = page.evaluate('__player.yaw')
    page.mouse.move(230, 220)
    assert page.evaluate('__player.yaw') == yaw
    assert page.evaluate('getComputedStyle(__renderer.domElement).cursor') != 'none'
    page.mouse.wheel(120, 0)
    page.wait_for_function('yaw => __player.yaw !== yaw', arg=yaw)
    page.evaluate('delete __renderer.domElement.requestPointerLock')
    page.mouse.click(410, 200)
    page.wait_for_function(locked)
    assert page.locator('#capture-hint').is_hidden()
    assert not errors, errors
    print('Pointer lock, repeated turns, Escape, denied capture and retry passed.')
    browser.close()
