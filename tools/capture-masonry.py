"""Record street-level views of a running Beneventum build in the phone viewport."""
import argparse
import base64
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

# x, approximate eye y or ground, z, yaw, pitch. Teleport settles on the floor.
VIEWS = {
    'modesto': '-33.19,-,33.83,-.62,.1',
    'steps': '-24.34,33.826,11.56,2.93,-.55',
    'baths': '-29.76,28.966,25.70,-1.5,.02',
    'pilae': '-20.88,28.966,24.5,-.88,-.35',
    'bond': '-557.66,-,-395.86,.22,.08',
    'lamp': '-558.8,-,-395.8,-.29,.08',
    'tower': '-529.5,-,-24.3,-1.26,.24',
    'gatehouse': '-531,-,-19.2,-1.02,.29',
    'theatre': '-191,-,1.8,1.008,.22',
    'sacramenti': '-89.2,-,-43.4,-.644,.20',
    'threshold': '-69.22,-,-67.20,2.508,-.13',
    'courtine': '-280,-,-160.5,-.86,-.035',
    'foot': '-278,-,-163,-.74,-.24',
    'boss': '-517,-,-18,-.02,.08',
}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('url', help='Root URL of the local game build')
parser.add_argument('output', type=Path)
parser.add_argument('--chromium', default='/usr/bin/chromium')
parser.add_argument('--baseline', action='store_true', help='Skip the new underground rooms')
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=args.chromium, headless=True,
        args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
    page.set_default_timeout(900000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(args.url.rstrip('/') + '/?shot=-528,-,-24.6,-1.96,.28&debug')
    page.wait_for_function('window.__done && window.__pop')
    for name, coords in VIEWS.items():
        if args.baseline and name in ('baths', 'pilae'):
            continue
        page.evaluate('''async coords => {
            __fixTime(5);
            const [x, y, z, yaw, pitch] = coords.split(',').map(Number);
            __teleport({name:'Custom', x, y: isNaN(y) ? __groundY(x,z)+1.6 : y, z, yaw});
            __setPitch(pitch);
            const pos = __player.pos.clone();
            const pump = setInterval(() => __stream.update(pos), 70);
            try {
                __stream.update(pos);
                await __stream.ready(pos.x, pos.z, 36);
            } finally { clearInterval(pump); }
            __resume(4);
        }''', coords)
        page.wait_for_function('window.__done')
        page.evaluate('__resume(0,true)')
        page.wait_for_function('window.__done')
        png = base64.b64decode(page.evaluate('window.__shot').split(',')[1])
        (args.output / (name + '.png')).write_bytes(png)
        data = dict(view=name, hud=page.title(), position=page.evaluate('__player.pos'))
        print(json.dumps(data), flush=True)
    browser.close()
    if errors:
        raise SystemExit('\n'.join(errors))
