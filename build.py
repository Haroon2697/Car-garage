# Builds index.html + cars/ (the website) and single.html (everything in one file). Run: python3 build.py
import pathlib,base64,json,hashlib
ROOT=pathlib.Path(__file__).parent
P=lambda n:ROOT/n
SRC=ROOT/'src'
s=(SRC/'index.html').read_text();meta=(SRC/'carmeta.json').read_text()
car=base64.b64encode((SRC/'car.bin').read_bytes()).decode()
fflate=P('vendor/fflate.min.js').read_text()
CREDIT='/* Car adapted from "(FREE) Porsche 911 Carrera 4S" by Lionsharp Studios (Karol Miklas), CC BY-SA 4.0: simplified, front wheels straightened, badges and plates removed. Shared under CC BY-SA 4.0. */\n'
page=s.replace('/*CAR*/',CREDIT+f'window.CARB64="{car}";window.CARMETA={meta};')
CDN='<script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>'
assert CDN in page
page=page.replace(CDN,CDN+'\n<script>'+fflate+'</script>')
CARS=['f40','m4','centenario']
data={i:json.dumps({'bin':base64.b64encode((SRC/f'car_{i}.bin').read_bytes()).decode(),'meta':json.loads((SRC/f'carmeta_{i}.json').read_text())},separators=(',',':')) for i in CARS}
three=P('vendor/three.min.js').read_text()
assert '</script' not in three and '</script' not in fflate
head='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style></head><body>'
# what a shared link shows, and the browser tab
URL='https://haroon2697.github.io/Car-garage/'
TITLE='Car Garage: four supercars in 3D'
ABOUT='Start the engine, look inside in x-ray and drive a Porsche 911, Ferrari F40, BMW M4 CSL or Lamborghini Centenario. An unofficial fan project.'
stamp=lambda b:hashlib.sha1(b).hexdigest()[:8]
ICON="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%2307080b'/%3E%3Cpath d='M14 18V46M32 18V46M50 18V32M14 32H50' stroke='%23fff' stroke-width='5' fill='none' stroke-linecap='round'/%3E%3Ccircle cx='50' cy='46' r='7' fill='%23ff3b30'/%3E%3C/svg%3E"
def webhead():
    v=stamp(P('share.jpg').read_bytes())
    tags=[f'<title>{TITLE}</title>',f'<meta name="description" content="{ABOUT}">',f'<link rel="canonical" href="{URL}">',
      f'<link rel="icon" href="{ICON}">','<meta name="theme-color" content="#07080b">',
      '<meta property="og:type" content="website">',f'<meta property="og:url" content="{URL}">',f'<meta property="og:title" content="{TITLE}">',
      f'<meta property="og:description" content="{ABOUT}">',f'<meta property="og:image" content="{URL}share.jpg?v={v}">',
      '<meta property="og:image:width" content="1200">','<meta property="og:image:height" content="630">',
      '<meta property="og:image:alt" content="Car Garage: the four cars in a dark studio">','<meta name="twitter:card" content="summary_large_image">']
    return head.replace('</head>',''.join(tags)+'</head>')
wrap=lambda body:head+body.replace(CDN,'<script>'+three+'</script>')+'</body></html>\n'
# the website: only the first car is in the page, the others are fetched when picked
P('cars').mkdir(exist_ok=True)
for c,d in data.items():
    P(f'cars/{c}.js').write_text(f'(window.CARDATA=window.CARDATA||{{}}).{c}={d};\n')
P('cars/911.js').write_text(CREDIT+f'window.CARB64="{car}";window.CARMETA={meta};\n')
# The website shows its text at once, then downloads the 3D engine and the first car with a progress bar.
web=page
def swap(a,b):
    global web
    assert web.count(a)==1,a
    web=web.replace(a,b)
import re
web=re.sub(r'<title>.*?</title>\n?','',web,count=1)
swap(CDN+'\n','')
swap('<script>'+CREDIT+f'window.CARB64="{car}";window.CARMETA={meta};</script>\n','')
swap('<script>\n(async()=>{','<script type="text/app" id="app">\n(async()=>{')
files={k:(u,P(u).read_bytes()) for k,u in [('three','vendor/three.min.js'),('911','cars/911.js')]+[(c,f'cars/{c}.js') for c in CARS]}
table=json.dumps({k:[f'{u}?v={stamp(b)}',len(b)] for k,(u,b) in files.items()},separators=(',',':'))
loader=(SRC/'loader.js').read_text().replace('/*FILES*/',table)
web='<div id="boot" role="progressbar" aria-label="Loading" aria-valuemin="0" aria-valuemax="100"><i></i></div>\n<script>window.SPLIT=true</script>\n'+web+'<script>\n'+loader+'</script>\n'
P('index.html').write_text(webhead()+web+'</body></html>\n')
# one file with everything in it, to send or to open without a server
P('single.html').write_text(wrap(page+''.join(f'\n<script type="application/json" id="car-{c}">{d}</script>' for c,d in data.items())))
