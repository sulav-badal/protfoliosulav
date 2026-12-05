# Sulav Badal — Engineering Portfolio

Live site: **https://sulavbadal.com.np/** (canonical hostname: `www.sulavbadal.com.np`).

An electrical-engineering portfolio with a local Three.js workbench, Engineering Vision enabled by default, a scroll-driven HexaBot walkthrough, original build-photo reveal, a separate soldering scene, a hanging cable transition, and an optional balancing-robot experiment. Workshop sound starts muted and is synthesized locally after the visitor enables it.

## Run locally

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/`. The website files live at the repository root. There is no build step, backend, API key, or dependency installation. Three.js and fonts are served from `assets/`.

## Project pages

The homepage project cards and opening links navigate to ordinary HTML pages, so project navigation and build descriptions work without JavaScript:

- `hexabot.html` — walking playback, manual gait positioning, ESP32/wiring/joint inspection, and original assembly photographs.
- `watering.html` — adjustable soil moisture, dry/wet scenarios, and a simulated sensor-to-watering feedback loop.
- `balance.html` — push/drag disturbances, recovery behavior, a simulated body-angle graph, pause, and reset.
- `meropaw.html` — a static case study of the Python pet-management application, its normalized data models, and supported workflows.

The three hardware demonstrations use local Three.js modules and clearly distinguish browser behavior from physical build results. The Meropaw case study needs no JavaScript. Each page links to other projects and back to the homepage. The original homepage entrance, workbench, HexaBot scroll sequence, and separate soldering sequence remain available.

## Hosting

GitHub Pages publishes the repository root of `claude/3d-automation-lab-homepage-kxh6Y`, the existing configured publication branch. `.nojekyll` serves the files directly. `CNAME` retains the existing custom hostname `www.sulavbadal.com.np`; the apex domain redirects there.

The earlier portfolio's files and the `portfolio-3d/` project remain in repository history and their existing directories. The root `index.html` is the current engineering portfolio.

## Content and assets

Project claims are drawn from Sulav's résumé. The balancing robot credits the Elegoo reference design. Browser animations, readouts, and firmware sketches are illustrative. The balance plot contains simulation values, not measurements from physical hardware. Reduced-motion and WebGL fallback paths are included.

The final HexaBot reveal uses unchanged original assembly and servo-joint photographs, clearly labelled as earlier build stages. See `PHOTO-PROVENANCE.md`. No video is loaded or played by the portfolio.

Conceptual workbench images are distinguished from actual project photographs. See `ASSET-NOTES.txt`, `CONNECTION-ASSET-NOTES.txt`, and `RESEARCH-NOTES.md` for prompts, provenance, and design references. Third-party font and Three.js license notices are under `assets/`.
