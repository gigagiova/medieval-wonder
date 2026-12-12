"""Exercise resident recovery in a production build with Playwright and Chromium."""

import argparse
import re
import shutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--url", default="http://localhost:4173/")
parser.add_argument("--case", choices=["normal", "transient", "blocked", "offline"], default="blocked")
parser.add_argument("--screenshot")
args = parser.parse_args()

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=shutil.which("chromium"),
        args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    )
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    page.set_default_timeout(180000)
    errors, attempts, backup = [], [], []
    page.on("pageerror", lambda e: errors.append(str(e)))

    def intercept(route):
        url = route.request.url
        if "/assets/residents-" in url:
            backup.append(url)
            if args.case == "offline" and len(backup) == 1:
                return route.abort()
        elif args.case == "transient":
            if "/m_mid.json" in url:
                attempts.append(url)
                if len(attempts) == 1:
                    return route.abort()
        elif args.case in ["offline", "blocked"]:
            attempts.append(url)
            return route.abort()
        route.continue_()

    page.route(re.compile(r"/(models/(people|anso)/|assets/residents-)"), intercept)
    page.goto(args.url.rstrip("/") + "/?at=Ansprand&debug", wait_until="domcontentloaded")
    page.wait_for_function("window.__ready === true")
    page.locator(".enter").first.tap()
    if args.case == "offline":
        page.locator("#npcstatus button").tap()
    page.wait_for_function("window.__npc?.people?.some(p=>p.name==='Ansprand' && p.study && p.visible)")
    page.wait_for_function("document.querySelector('#talkbtn')?.getAttribute('aria-label')?.includes('Ansprand')")
    page.locator("#talkbtn").tap()
    page.locator("#speech.open").wait_for()
    print(page.evaluate("[__npc.people.length, __stats(), document.querySelector('#speech .who').textContent]"))
    if args.screenshot:
        page.screenshot(path=args.screenshot)
    print(args.case, "requests", len(attempts), "backup", len(backup), "errors", errors)
    assert not errors, errors
    assert len(backup) == {"normal": 0, "transient": 0, "blocked": 1, "offline": 2}[args.case]
    if args.case == "transient":
        assert len(attempts) == 2
    if args.case in ["offline", "blocked"]:
        assert attempts
    browser.close()
