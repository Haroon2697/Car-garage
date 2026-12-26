# Builds index.html (one self-contained file) from src/ and vendor/. Run: python3 build.py
import pathlib,base64,json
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
for i in ['f40','m4','centenario']:
    d=json.dumps({'bin':base64.b64encode((SRC/f'car_{i}.bin').read_bytes()).decode(),'meta':json.loads((SRC/f'carmeta_{i}.json').read_text())},separators=(',',':'))
    page+=f'\n<script type="application/json" id="car-{i}">{d}</script>'
three=P('vendor/three.min.js').read_text()
assert '</script' not in three and '</script' not in fflate
head='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style></head><body>'
P('index.html').write_text(head+page.replace(CDN,'<script>'+three+'</script>')+'</body></html>\n')
