"""Exercise the normal title, controls, travel and journal in a fresh phone viewport.
Run with the Python playwright package, Chromium and a built site served by Vite.
"""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

cli = argparse.ArgumentParser()
cli.add_argument('--base', default='http://127.0.0.1:4173')
cli.add_argument('--out', type=Path, default=Path('/tmp/journey'))
cli.add_argument('--chromium', default='/usr/bin/chromium')
args = cli.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as api:
    browser = api.chromium.launch(executable_path=args.chromium, args=[
        '--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True)
    errors = []

    def error(message):
        print('Error', message, flush=True)
        errors.append(str(message))

    page.on('pageerror', error)
    page.on('console', lambda m: error(m.text[:800]) if m.type == 'error' else None)
    page.on('response', lambda r: error(r.url) if r.status >= 400 else None)
    page.set_default_timeout(150000)
    page.goto(args.base, wait_until='domcontentloaded')
    page.wait_for_function('window.__ready === true', timeout=360000)
    print('Ready', page.evaluate('__stats()'), flush=True)
    assert page.locator('.enter').is_enabled()
    page.screenshot(path=args.out/'title.png')
    page.locator('.enter').tap()
    page.wait_for_selector('#overlay.hidden', state='attached')
    page.wait_for_timeout(1100)
    page.screenshot(path=args.out/'start.png')
    print('Entered', page.evaluate('[__stats(),__camera.position]'), flush=True)
    page.keyboard.press('f')
    assert page.locator('#lanternbtn').get_attribute('aria-pressed') == 'true'
    page.locator('#lanternbtn').tap()
    page.keyboard.press('m')
    page.wait_for_selector('#mapov')
    page.screenshot(path=args.out/'plan.png')
    page.keyboard.press('m')
    assert page.locator('#mapov').is_hidden()
    page.locator('#mapbtn').tap()
    assert page.locator('#mapov input, [role="searchbox"]').count() == 0
    assert page.locator('#mapov aside').count() == 0
    assert page.locator('#mapov footer').is_hidden()
    assert page.locator('#mapcv').bounding_box()['width'] == 390
    page.keyboard.press('ArrowRight')
    assert page.locator('#mapov footer').is_visible()
    assert page.locator('#mapov h3').inner_text()
    page.locator('.bearing').tap()
    page.wait_for_selector('#waypoint')
    page.locator('#waypoint').tap()
    page.keyboard.press('m')
    page.locator('#mapov .journal').tap()
    page.locator('.entries button').first.tap()
    assert 'Nux Sacra' in page.locator('#mapov h3').inner_text()
    page.locator('.visit').tap()
    page.wait_for_selector('#passage',state='hidden')
    page.wait_for_selector('#lorebtn')
    print('Travelled', page.evaluate('[__stats(),__camera.position]'), flush=True)
    page.keyboard.press('e')
    page.wait_for_selector('#lorecard.open')
    assert page.evaluate("JSON.parse(localStorage['beneventum-found-v1']).includes('nux')")
    page.screenshot(path=args.out/'clue.png')
    page.keyboard.press('Escape')
    assert page.locator('#lorecard').is_hidden()
    page.keyboard.press('m')
    page.locator('#mapov .journal').tap()
    page.locator('.entries button').last.tap()
    page.wait_for_selector('#lorecard.open')
    page.locator('#lorecard button').tap()
    assert page.locator('#overlay').is_hidden()
    print('Reread', page.evaluate('[__camera.position, __camera.rotation.y]'), flush=True)
    before = page.evaluate('__camera.position.toArray()')
    page.keyboard.down('s')
    page.wait_for_function('p=>Math.hypot(__camera.position.x-p[0],__camera.position.z-p[2])>.08', arg=before)
    page.keyboard.up('s')
    page.keyboard.press('m')
    page.set_viewport_size({'width': 1366, 'height': 768})
    page.wait_for_timeout(1000)
    assert page.locator('#mapov input, [role="searchbox"]').count() == 0
    page.screenshot(path=args.out/'desktop-map.png')
    assert not errors, errors
    print('Passed entry, light, keyboard, place selection, bearing, travel, first clue, journal, movement and resize')
    browser.close()
