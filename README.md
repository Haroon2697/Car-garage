# Car garage

**Live site:** https://haroon2697.github.io/Car-garage/

An unofficial, scroll-driven fan project with four cars in one studio: Porsche 911 Carrera 4S, Ferrari F40, BMW M4 CSL and Lamborghini Centenario.

Start the engine and hear it, scroll through a different signature moment for each car, look inside in x-ray, drive among the cones or race a timed lap with keys, a touch stick or phone tilt, and change the paint.

## Run it

Open `index.html` in a current browser. It carries the 911, and the other cars are fetched from `cars/` when you pick them. `python3 build.py` also writes `single.html`, one file with all four cars.

## Edit it

The page source is `src/index.html`. After a change, rebuild:

    python3 build.py

`tools/` holds the scripts that prepared the 3D models. They expect the original `.glb` downloads, which are not in this repository, so edit their paths before running them.

## GitHub Pages

Settings, Pages, "Deploy from a branch", then `main` and `/ (root)`.

## Notes

This project is not affiliated with or endorsed by any car maker. Names and marks belong to their owners. Engine sounds are generated in the browser and the engines shown in x-ray are illustrations.

Model credits and licences are in [CREDITS.md](CREDITS.md). Keep them if you share or change the project.

## Check

`python3 build.py && python3 tools/check.py` uses the site on a desktop and a phone screen and fails on any error. GitHub runs it on every push.
