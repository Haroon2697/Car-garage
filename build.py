"""Builds the website from src/ and models/.

    python3 build.py

Writes index.html and cars/ (the website) and single.html (everything in one file).
These are generated: edit the files in src/, never the output.
"""
import base64
import hashlib
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / 'src'
MODELS = ROOT / 'models'
VENDOR = ROOT / 'vendor'

URL = 'https://haroon2697.github.io/Car-garage/'
TITLE = 'Car Garage: four supercars in 3D'
ABOUT = ('Start the engine, look inside in x-ray and drive a Porsche 911, Ferrari F40, BMW M4 CSL or '
         'Lamborghini Centenario. An unofficial fan project.')
ICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' "
        "height='64' rx='14' fill='%2307080b'/%3E%3Cpath d='M14 18V46M32 18V46M50 18V32M14 32H50' stroke='%23fff' "
        "stroke-width='5' fill='none' stroke-linecap='round'/%3E%3Ccircle cx='50' cy='46' r='7' fill='%23ff3b30'/%3E%3C/svg%3E")
CREDIT_911 = ('/* Car adapted from "(FREE) Porsche 911 Carrera 4S" by Lionsharp Studios (Karol Miklas), CC BY-SA 4.0: '
              'simplified, front wheels straightened, badges and plates removed. Shared under CC BY-SA 4.0. */\n')
OTHER_CARS = ['f40', 'm4', 'centenario']


def joined(folder):
    """The files of one folder, in the order of their numbers."""
    return ''.join(path.read_text() for path in sorted(folder.iterdir()))


def model(car):
    """A car's packed geometry as text, and its description."""
    data = base64.b64encode((MODELS / f'{car}.bin').read_bytes()).decode()
    return data, (MODELS / f'{car}.json').read_text()


def script(code):
    assert '</script' not in code
    return f'<script>{code}</script>'


def stamp(data):
    """A short fingerprint, so browsers never mix old and new files."""
    return hashlib.sha1(data).hexdigest()[:8]


def document(body, extra_head=''):
    return ('<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
            f'<style>body{{margin:0}}</style>{extra_head}</head><body>{body}</body></html>\n')


def share_tags():
    """What a shared link shows, and the browser tab."""
    picture = f'{URL}share.jpg?v={stamp((ROOT / "share.jpg").read_bytes())}'
    return ''.join([
        f'<title>{TITLE}</title>', f'<meta name="description" content="{ABOUT}">',
        f'<link rel="canonical" href="{URL}">', f'<link rel="icon" href="{ICON}">',
        '<meta name="theme-color" content="#07080b">', '<meta property="og:type" content="website">',
        f'<meta property="og:url" content="{URL}">', f'<meta property="og:title" content="{TITLE}">',
        f'<meta property="og:description" content="{ABOUT}">', f'<meta property="og:image" content="{picture}">',
        '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
        '<meta property="og:image:alt" content="Car Garage: the four cars in a dark studio">',
        '<meta name="twitter:card" content="summary_large_image">',
    ])


page = (SRC / 'page.html').read_text().replace('<!--styles-->\n', joined(SRC / 'styles'))
fflate = (VENDOR / 'fflate.min.js').read_text()
three = (VENDOR / 'three.min.js').read_text()
decode = script('\n' + (SRC / 'car-decode.js').read_text())
app = '\n(async()=>{\n' + joined(SRC / 'js') + '})();\n'
data_911, meta_911 = model('911')
car_911 = f'window.CARB64="{data_911}";window.CARMETA={meta_911};'

cars = {}
for car in OTHER_CARS:
    data, meta = model(car)
    cars[car] = json.dumps({'bin': data, 'meta': json.loads(meta)}, separators=(',', ':'))

# single.html: everything inside one file, to send to someone or open without a server
everything = [script(three), script(fflate), script(CREDIT_911 + car_911), decode, script(app)]
extras = ''.join(f'\n<script type="application/json" id="car-{c}">{d}</script>' for c, d in cars.items())
(ROOT / 'single.html').write_text(document(page.replace('<!--scripts-->', '\n'.join(everything)) + extras))

# The website: the text shows at once, then the 3D engine and the first car download with a progress bar.
# The other cars are separate files, fetched only when somebody picks them.
(ROOT / 'cars').mkdir(exist_ok=True)
(ROOT / 'cars/911.js').write_text(CREDIT_911 + car_911 + '\n')
for car, data in cars.items():
    (ROOT / f'cars/{car}.js').write_text(f'(window.CARDATA=window.CARDATA||{{}}).{car}={data};\n')

downloads = {'three': 'vendor/three.min.js', '911': 'cars/911.js', **{c: f'cars/{c}.js' for c in OTHER_CARS}}
table = {name: [f'{path}?v={stamp((ROOT / path).read_bytes())}', (ROOT / path).stat().st_size]
         for name, path in downloads.items()}
loader = (SRC / 'loader.js').read_text().replace('FILE_TABLE', json.dumps(table, separators=(',', ':')))
web_scripts = '\n'.join([script(fflate), decode, f'<script type="text/app" id="app">{app}</script>'])
web = ('<div id="boot" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100"><i></i></div>\n'
       '<script>window.SPLIT=true</script>\n'
       + re.sub(r'<title>.*?</title>\n?', '', page, count=1).replace('<!--scripts-->', web_scripts)
       + script('\n' + loader) + '\n')
(ROOT / 'index.html').write_text(document(web, share_tags()))
