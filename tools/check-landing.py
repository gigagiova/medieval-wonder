"""Run against Vite preview. Replace the engine with a repeatable main-thread stall."""
import argparse
from playwright.sync_api import sync_playwright

cli = argparse.ArgumentParser()
cli.add_argument('--base', default='http://127.0.0.1:4173/')
cli.add_argument('--chromium', default='/usr/bin/chromium')
args = cli.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=args.chromium, args=[
        '--no-sandbox', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width': 800, 'height': 450})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    # Vite puts the engine module in the head in production. Its download
    # must not hold up the much smaller independent slideshow script.
    modules = []
    hold_engine = True

    def intercept(route):
        if route.request.resource_type == 'script' and '/landing/motion.js' not in route.request.url:
            if hold_engine:
                modules.append(route)
            else:
                route.fulfill(body=' ', content_type='text/javascript')
        else:
            route.continue_()

    page.route('**/*', intercept)
    page.goto(args.base, wait_until='commit')
    page.wait_for_selector('.landing-camera:nth-child(2)', state='attached')
    assert modules, 'Expected a pending engine module'
    hold_engine = False
    for request in modules:
        request.fulfill(body=' ', content_type='text/javascript')

    # A CSS clock or requestAnimationFrame timestamp can jump when JS resumes.
    # Sample actual composite frames, excluding both ends of the busy loop.
    session = page.context.new_cdp_session(page)
    frames = []

    def frame(event):
        frames.append((event['metadata']['timestamp'], hash(event['data'])))
        session.send('Page.screencastFrameAck', {'sessionId': event['sessionId']})

    session.on('Page.screencastFrame', frame)
    session.send('Page.startScreencast', {'format': 'jpeg', 'quality': 60, 'everyNthFrame': 3})
    page.wait_for_timeout(1700)
    start, end = page.evaluate('''() => {
        const start = Date.now()
        while (Date.now() - start < 3600) {}
        return [start / 1000, Date.now() / 1000]
    }''')
    page.wait_for_timeout(350)
    session.send('Page.stopScreencast')
    samples = {data for t, data in frames if start + .15 < t < end - .15}
    assert len(samples) >= 3, 'Landing froze during a long task'
    print(len(samples), 'distinct compositor samples during a 3.6 s stall')

    def at(shot):
        page.wait_for_function("""id => {
          const cameras = document.querySelectorAll('.landing-camera')
          return cameras.length === 2 && cameras[0].querySelector('.subject img').src.endsWith(id+'-front.webp')
        }""", arg=shot, timeout=10000)

    at('f')
    page.mouse.move(770, 360)
    page.wait_for_timeout(400)
    assert page.evaluate('parseFloat(getComputedStyle(document.querySelector(".subject")).translate) < 0')
    page.locator('#film-pause').click()
    page.wait_for_timeout(250)
    transform = "getComputedStyle(document.querySelector('.subject')).transform"
    still = page.evaluate(transform)
    page.wait_for_timeout(300)
    assert page.evaluate(transform) == still
    page.locator('#film-pause').click()

    # Detached Web Animations can outlive their targets' time on screen.
    # Keep handles to the animations so this check does not depend on GC.
    def loops(selector):
        return page.evaluate_handle("""selector => document.querySelector(selector)
            .getAnimations({subtree:true}).filter(a => a.effect.getTiming().iterations === Infinity)""", selector)

    def check_released(animations):
        assert animations.evaluate("list => list.length > 0 && list.every(a => a.playState === 'idle')"), \
            'Discarded camera still has live animations'
        animations.dispose()

    # Exercise all the remaining cuts without waiting for the full loop.
    for shot in 'egchbda':
        outgoing = loops('.landing-camera')
        page.evaluate("""() => document.querySelector('.landing-camera:last-child')
            .getAnimations().find(a => a.effect.getTiming().iterations === 1).finish()""")
        at(shot)
        check_released(outgoing)
    remaining = loops('.city-preview')
    page.evaluate("document.getElementById('overlay').classList.add('hidden')")
    page.wait_for_selector('.city-preview', state='detached')
    check_released(remaining)

    page.set_viewport_size({'width': 390, 'height': 844})
    page.emulate_media(reduced_motion='reduce')
    held = []
    page.route('**/landing/f-front.webp', lambda r: held.append(r))
    page.reload()
    assert page.locator('#film-pause').get_attribute('aria-pressed') == 'true'
    assert page.locator('.landing-camera').count() == 1
    page.locator('#film-pause').click()
    # Leave one image pending past the cut. Only the complete shot should
    # be visible and its movement must continue until a replacement is ready.
    page.wait_for_timeout(5000)
    assert len(held) == 1 and page.locator('.landing-camera').count() == 1
    still = page.evaluate(transform)
    page.wait_for_timeout(350)
    assert page.evaluate(transform) != still
    held.pop().abort()
    page.wait_for_selector('.subject img[src$="e-front.webp"]', state='attached')
    assert page.locator('.enter').is_disabled(), 'Missing image triggered game retry'
    page.add_init_script('Object.defineProperty(navigator, "connection", {value:{saveData:true}})')
    page.emulate_media(reduced_motion='no-preference')
    page.reload()
    assert page.locator('#film-pause').get_attribute('aria-pressed') == 'true'
    assert page.locator('.landing-camera').count() == 1
    for mode in ('?chapter=1', '?shot=1,2,3,4,5'):
        page.goto(args.base + mode)
        assert page.locator('.city-preview').count() == 0
    assert not errors, errors
    print('Rotation, pointer, pause, cleanup, reduced motion, data saver, delayed/failed image and direct entry passed')
    browser.close()
