# Opens the built site in a headless browser and uses it the way a visitor would.
# Fails on any script error. Run after building: python3 build.py && python3 tools/check.py
import asyncio, functools, http.server, pathlib, sys, threading
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{srv.server_address[1]}/index.html'


async def visit(browser, url, name, size, touch):
    context = await browser.new_context(viewport={'width': size[0], 'height': size[1]}, has_touch=touch, is_mobile=touch)
    page = await context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    # fonts and other outside requests are blocked, so their failures are not ours
    page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and errors.append(m.text))
    await page.route('https://**', lambda route: route.abort())
    async def scroll_to(y):
        await page.evaluate(f'scrollTo(0, {y})')
        await page.wait_for_timeout(250)

    async def scroll_through():
        height = await page.evaluate('document.documentElement.scrollHeight')
        for y in list(range(0, height, 500)) + list(range(height, -1, -500)):
            await scroll_to(y)

    async def frames_are_drawn(where):
        drawn = await page.evaluate('new Promise(ok => { let n = 0; const f = () => ++n < 2 ? requestAnimationFrame(f) : ok(true); requestAnimationFrame(f); setTimeout(() => ok(false), 20000) })')
        if not drawn:
            errors.append(f'the page stopped drawing {where}')

    try:
        await page.goto(url)
        await page.wait_for_function("document.querySelector('#start').textContent === 'Hold to start'", timeout=120000)

        await page.click('#mute')                       # sound on, as a visitor would have it
        for car in range(4):
            await scroll_to(0)
            await page.locator('#ignite .garage button').nth(car).click()
            await page.wait_for_function(f"document.querySelector('#ignite .garage button:nth-child({car + 1})').getAttribute('aria-busy') !== 'true'", timeout=60000)
            await page.wait_for_timeout(1500)
            if car == 0:
                await scroll_through()
            else:
                for section in ('stance', 'speed', 'engine', 'plan', 'finish', 'speed'):
                    await scroll_to(f"document.querySelector('#{section}').offsetTop + 400")
                    await page.wait_for_timeout(600)
            await frames_are_drawn(f'with car {car + 1}')

        await page.click('#mute')                       # and muted again
        await scroll_through()
        await scroll_to("document.querySelector('#drive').offsetTop + 200")
        await page.wait_for_timeout(1500)
        await page.click('#take')
        await page.keyboard.down('ArrowUp')
        await page.wait_for_timeout(3000)
        await page.keyboard.up('ArrowUp')
        await page.click('#take')
        await frames_are_drawn('after driving')
    except Exception as e:                          # a frozen page shows up as a timeout
        errors.append(f'the visit could not be finished: {str(e).splitlines()[0]}')

    await context.close()
    print(f'{name}: {"ok" if not errors else "FAILED"}')
    for e in errors[:10]:
        print('   ', e)
    return not errors


async def main():
    url = serve()
    async with async_playwright() as p:
        browser = await p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader',
                                                '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
        results = [await visit(browser, url, 'desktop', (1280, 720), False),
                   await visit(browser, url, 'phone', (390, 750), True)]
        await browser.close()
    sys.exit(0 if all(results) else 1)


asyncio.run(main())
