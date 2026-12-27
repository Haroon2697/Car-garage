# Car Garage

Four supercars in a 3D studio, in the browser. Scroll through a film about each one, start the engine, look inside and drive it.

**[Open the live site](https://haroon2697.github.io/Car-garage/)**

![Scrolling from the first view through the signature shot, the speed run, the x-ray engine and the plan view](docs/scroll.gif)

An unofficial fan project with a Porsche 911 Carrera 4S, a Ferrari F40, a BMW M4 CSL and a Lamborghini Centenario.

## What you can do

- Scroll a different signature moment for each car: the 911's rear engine, the F40's wing, the M4's nose and the Centenario's diffuser.
- Start the engine and rev it, with a different firing order and note for each car.
- See the engine layout through an x-ray view.
- Drive among 30 cones, or race a timed lap through six gates, with the keyboard, a touch stick or phone tilt.
- Change the paint.

| Ferrari F40 | BMW M4 CSL |
|---|---|
| ![F40 rear wing](docs/f40.jpg) | ![M4 CSL nose](docs/m4.jpg) |
| **Lamborghini Centenario** | **X-ray** |
| ![Centenario rear](docs/centenario.jpg) | ![911 with its flat-six visible](docs/x-ray.jpg) |

![Drive mode](docs/drive.jpg)

## How it works

Plain JavaScript and [three.js](https://threejs.org), with no framework.

- **Small downloads.** Each model is simplified, quantised, delta-encoded and gzipped. The first visit transfers about 1.4 MB with gzip, and the other three cars load only when picked. A progress bar counts the bytes as they arrive.
- **Engine sound without recordings.** Each cylinder's exhaust pulse is placed according to the engine's firing order, rendered into loops in a Web Worker and blended by revs and throttle. Turbo whistle, limiter and gear changes are layered on top.
- **One scene, scroll as the timeline.** Each section defines its own camera path, and scroll position moves along it.
- **Keeping it smooth.** The page lowers its render resolution when frames get slow.
- **Checked on every push.** A headless browser uses the whole site at desktop and phone size and fails on any error. It also confirms the built files match the source.

## Project layout

    src/
      page.html        the page's markup
      styles/          CSS, joined in number order
      js/              the app, joined in number order into one script
      car-decode.js    unpacks a model
      loader.js        downloads the big files with a progress bar (website only)
    models/            packed car geometry and its description
    vendor/            three.js and fflate, with their licences
    tools/             model conversion scripts and the site check
    docs/              pictures for this page
    build.py           turns src/ and models/ into the site

`index.html`, `cars/` and `single.html` are generated. Edit `src/`, not those.

## Build and check

    python3 build.py
    python3 tools/check.py     # needs: pip install playwright && playwright install chromium

To view it locally, open `single.html`, which holds everything in one file, or serve the folder with `python3 -m http.server`.

The conversion scripts in `tools/` expect the original `.glb` downloads, which are not in this repository.

## Credits and notes

Model authors and licences are in [CREDITS.md](CREDITS.md). Keep them if you share or change the project.

This project is not affiliated with or endorsed by any car maker. Names and marks belong to their owners. The engine sounds are generated in the browser and the engines shown in x-ray are illustrations.
