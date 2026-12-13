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
WEST = {
    'appia': '-590,-,-326,-1.92,0',
    'kiln': '-521,-,-236,-.61,.025',
    'street': '-400,-,-48,-1.8,.025',
    'porticus': '-489,-,-398,-.95,.04',
    'shops': '-524.4,-,-245.7,-1.0899,.04',
    'furnace': '-397,-,-97,-.1,.025',
    'cavea': '-235,-,-78,1.02,.02',
    'olive': '-241.5,-,38,2.83,-.045',
    'hearth': '-244,-,45,2.65,-.17',
    'farm': '-632,-,-292,-2.05,.045',
    'tower': '-486,-,-32,1.94,.08',
    'niche': '-382,-,-162,-1.25,.035',
    'court': '-488.79,-,-404.79,-1.555,.055',
}
TRESCENE = {
    'loom': '561.06,-,-101.77,-1.5599,.105',
    'loomin': '564.15,-,-102.11,-1.4499,-.16',
    'stablein': '599.95,-,-86.99,-0.3627,-.16',
    'potter': '589.75,-,-118,.18,-.018',
    'east': '598.99,-,-127.8,-.093,.185',
    'keeperin': '490.87,-,-200.79,0.5196,-.16',
    'fountain': '529.16,-,-165.27,-.19,.025',
    'pass': '407.78,-,-102.02,-2.103,.25',
}
TIMBERS = {
    'north': '576.587,-,-113.196,3.07708,0.1662',
    'eave': '576.822,-,-108.311,3.07708,1.0300',
    'lane': '598.99,-,-127.8,-.093,.244',
    'steps': '601.653,-,-140.008,1.46280,0.5100',
    'court': '551.867,-,-142.252,-1.66849,0.2200',
    'shop': '544.265,-,-151.923,1.32720,0.2500',
    'gable': '517.694,-,-99.385,-0.53281,0.4400',
    'below': '519.874,-,-103.672,-0.53281,1.0700',
    'weaver': '561.06,-,-101.77,-1.5599,.37',
    'beam': '562.74,-,-101.97,-1.5599,.99',
    'west': '383.128,-,-125.320,-0.49806,0.2900',
    'pass': '407.78,-,-102.02,-2.103,.25',
}
TRIGGIO = {
    'filippo': '-240.68,-,-136.33,1.863,.03',
    'overlook': '-289.38,-,-151.83,-1.268,-.03',
    'praga': '-337.43,-,-109.4,.504,-.04',
    'arsa': '-401.18,-,-33.64,-1.855,.027',
    'eastarsa': '-340.72,-,-13.42,2.052,.015',
    'bathlane': '-463.72,-,-61.43,-.534,.043',
    'bridge': '-400,-,-48,-1.8,.025',
    'tanner': '-300,-,-30,0,.005',
    'horti': '-254.31,-,-90.12,.282,-.034',
    'theatre': '-337.43,-,-109.4,-1.78,.04',
    'passage': '-196.83,-,-64.14,-2.7,.03',
    'western': '-381.13,-,-30.05,-.513,.035',
    'corner': '-312.58,-,-152.88,.523,-.023',
    'modesto': '-49.5,-,66,1.49,.04',
    'arena': '-590,-,-143,-1.44,.01',
    'appia': '-590,-,-326,-1.92,0',
    'kiln': '-521,-,-236,-.61,.025',
    'porticus': '-489,-,-398,-.95,.04',
    'pass': '-458,-,-215,.22,-.02',
    'street': '-138.92,-,12.8,-.776,.04',
    'forkdown': '-86.2,-,-43.4,2.435,-.115',
    'road': '-113.47,-,-13.05,2.39,-.032',
    'vico': '-148.5,-,25.7,.917,.042',
    'market': '-167.04,-,66.81,-1.581,.045',
    'lower': '-106.35,-,65.34,1.59,.015',
    'rise': '-82.5,-,65.56,-.116,.123',
    'bend': '-128.97,-,102.24,.822,.072',
    'back': '-119.64,-,32.02,-1.89,.065',
    'neighbour': '-140.52,-,11.45,-1.86,-.07',
    'potter': '-170.04,-,66.81,-1.27,-.06',
    'rise2': '-206.68,-,63.12,1.19,.015',
    'descent': '-110.91,-,-15.64,.785,-.055',
    'cross': '-161.5,-,45.1,.48,.026',
    'east': '-49.5,-,66,1.49,.04',
    'garden': '-93,-,65.5,-1.55,.02',
    'north': '-164,-,50,.53,.06',
    'south': '-119.64,-,32.02,-1.86,-.03',
    'hearth90318800': '-125.933,-,1.470,-2.28995,-.04',
    'hearth165264086': '-234.979,-,51.230,-0.39307,-.04',
    'hearth44414610': '-71.283,-,64.806,-0.01441,-.04',
    'hearth60290350': '-89.758,-,66.585,3.12718,-.04',
    'hearth62143922': '-82.093,-,58.712,1.36254,-.04',
    'hearth21960000': '-43.807,-,55.603,0.06607,-.04',
    'hearth43372644': '-64.000,-,12.691,-1.95614,-.04',
}
# Named arrivals share the game's spawn and viewing direction.
LIMESTONE = {
    'start': '-1103.2000,-,-467.4000,0.22348,0',
    'shelter': '-1112.9840,-,-458.6880,0.82763,-0.07',
    'edge': '-1113.6000,-,-475.2000,1.34552,-0.18',
    'gate': '-1118.3880,-,-476.9160,1.53865,-0.36',
    'inside': '-1123.9840,-,-475.4880,0.92730,-0.25',
    'kiln': '-1107.2000,-,-475.4000,-0.64350,-0.24',
    'house': '-1112.6000,-,-473.2000,3.11834,-0.136',
    'catena': 'Turris Catenae',
    'leproso': 'Pons Leprosus',
    'major': 'Pons Maior (Ponte Fratto)',
    'calore': 'Pons Sancti Onuphrii',
    'steps': 'Gradus Muri',
    'castello': 'Castellum Aquae',
    'cistern': 'Cisterna',
    'iseum': 'Iseum',
    'theatre': 'Theatrum',
    'petrus': 'Sanctus Petrus',
    'corso': '69.0,-,-149.56,-2.016,-.025',
    'taberna': '85.04,-,-145.3,-.82,-.012',
    'east': '243.12,-,-107.6,-.93,.01',
    'tower': '360.51,-,-38.58,-2.33,.035',
    'street': '-138.92,-,12.8,-.776,.04',
    'road': '-113.47,-,-13.05,2.39,-.032',
    'vico': '-148.5,-,25.7,.917,.042',
    'back': '-119.64,-,32.02,-1.89,.065',
    'summa': 'Porta Summa',
    'modesto': 'Sanctus Modestus',
    'episc': 'Episcopium',
    'arena': 'Amphitheatrum',
    'foot': '-278,-,-163,-.74,-.24',
    'curtain': '-280,-,-160.5,-.86,-.035',
    'boss': '-517,-,-18,-.02,.08',
    'banks': '-741.24,-,-119.7,1.59,.21',
    'pier': '-745.8,-,-116.4,1.56,.09',
    'workshops': '-524.4,-,-245.7,-1.0899,.04',
}

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('url', help='Root URL of the local game build')
parser.add_argument('output', type=Path)
parser.add_argument('--chromium', default='/usr/bin/chromium')
parser.add_argument('--baseline', action='store_true', help='Use the earlier build’s view sequence and settling time')
parser.add_argument('--west', action='store_true', help='Revisit western streets from the same eye positions on both builds')
parser.add_argument('--trescene', action='store_true', help='Revisit the courts and workshops of Trescene')
parser.add_argument('--timbers', action='store_true', help='Revisit Trescene doorways, boarding and tile undersides')
parser.add_argument('--triggio', action='store_true', help='Revisit the street rows from San Modesto to the western approaches')
parser.add_argument('--limestone', action='store_true', help='Inspect the stone finish, corners and river crossings')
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
    first = TRIGGIO["street"] if args.triggio else TIMBERS["north"] if args.timbers else TRESCENE['loom'] if args.trescene and not args.baseline else '-528,-,-24.6,-1.96,.28'
    if args.limestone:
        first = '-86.2,-,-43.4,.735,-.11'
    page.goto(args.url.rstrip('/') + '/?shot=' + first + '&debug')
    page.wait_for_function('window.__done && window.__pop')
    views = (LIMESTONE if args.limestone else TRIGGIO if args.triggio else
             TIMBERS if args.timbers else TRESCENE if args.trescene else WEST if args.west else VIEWS)
    for name, coords in views.items():
        if args.baseline and name in ('baths', 'pilae'):
            continue
        # Allow the nearby residents to finish loading after a teleport.
        settle = 22 if args.trescene and not args.baseline and name in ('loom','loomin','potter') else 4
        if args.triggio and name in ('neighbour', 'potter'):
            settle = 34
        page.evaluate('''async ([coords, frames]) => {
            __fixTime(5);
            const [x, y, z, yaw, pitch] = coords.split(',').map(Number);
            const arrival = Number.isNaN(x)
                ? __teleports().find(t => t.name === coords)
                : {name:'Custom', x, y: isNaN(y) ? __groundY(x,z)+1.6 : y, z, yaw};
            if (!arrival) throw Error('Unknown arrival ' + coords);
            __teleport(arrival);
            if (Number.isFinite(pitch)) __setPitch(pitch);
            const pos = __player.pos.clone();
            const pump = setInterval(() => __stream.update(pos), 70);
            try {
                __stream.update(pos);
                await __stream.ready(pos.x, pos.z, 36);
            } finally { clearInterval(pump); }
            __resume(frames);
        }''', [coords, settle])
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
