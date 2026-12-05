# Sulav Badal — Engineering Portfolio

Live site: **https://sulavbadal.com.np/** (canonical hostname: `www.sulavbadal.com.np`).

An electrical-engineering portfolio that opens directly into a scroll-driven HexaBot walkthrough. The introduction, controller, wiring, joints, and original build photographs share one continuous scene. A separate wire-to-PCB soldering scene and hanging cable lead into the project pages. This sequence uses about 20% less scroll travel than the previous version, keeping all soldering and cable-following stages. Workshop sound starts muted and is synthesized locally after the visitor enables it. The former electronics lab and its controls have been removed from the homepage.

## Run locally

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/`. The website files live at the repository root. There is no build step, backend, API key, or dependency installation. Three.js and fonts are served from `assets/`.

## Project pages

Each project now states “My contribution” and “Current status” on its homepage card and dedicated page. The homepage project cards and opening links navigate to ordinary HTML pages, so project navigation and build descriptions work without JavaScript:

- `hexabot.html` — walking playback, manual gait positioning, ESP32/wiring/joint inspection, and original assembly photographs.
- `watering.html` — adjustable soil moisture, dry/wet scenarios, and a simulated sensor-to-watering feedback loop.
- `balance.html` — push/drag disturbances, recovery behavior, a simulated body-angle graph, pause, and reset.
- `meropaw.html` — a static case study of the Python pet-management application, its normalized data models, and supported workflows.

The three hardware demonstrations use local Three.js modules and clearly distinguish browser behavior from physical build results. The Meropaw case study needs no JavaScript. Each page links to other projects and back to the homepage. The brief homepage entrance, changing HexaBot scroll chapters, and separate soldering sequence remain available. A persistent Projects shortcut provides direct access to the individual pages.

## Hosting

GitHub Pages publishes the repository root of `claude/3d-automation-lab-homepage-kxh6Y`, the existing configured publication branch. `.nojekyll` serves the files directly. `CNAME` retains the existing custom hostname `www.sulavbadal.com.np`; the apex domain redirects there.

The earlier portfolio's files and the `portfolio-3d/` project remain in repository history and their existing directories. The root `index.html` is the current engineering portfolio.

## Content and assets

Project claims are drawn from Sulav's résumé. The balancing robot credits the Elegoo reference design. Browser animations, readouts, and firmware sketches are illustrative. The balance plot contains simulation values, not measurements from physical hardware. Reduced-motion and WebGL fallback paths are included.

The final HexaBot reveal uses a background-removed cutout of Sulav’s original assembly photograph and an unchanged servo-joint photograph. Both are labelled as earlier build stages, and the cutout is labelled as an edited background. See `PHOTO-PROVENANCE.md`. No video is loaded or played by the portfolio.

Conceptual workbench images are distinguished from actual project photographs. See `ASSET-NOTES.txt`, `CONNECTION-ASSET-NOTES.txt`, and `RESEARCH-NOTES.md` for prompts, provenance, and design references. `CUTOUT-ASSET-NOTES.txt` records the built-in image-editing tool and final background-extraction prompt. Third-party font and Three.js license notices are under `assets/`.
