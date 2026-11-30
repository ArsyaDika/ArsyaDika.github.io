# Site maintenance notes

This site is a single static page with no build step. To add a project, save a preview image in `assets/img/`, add one block to `projects.yml`, then commit and push. GitHub Pages updates the site within 1 to 2 minutes. The workflows shown in the "Automation" section are configured in `automation.yml`.

Run locally with `python -m http.server 8000`, then open http://localhost:8000.

Built with HTML, CSS and JavaScript · MapLibre GL JS · js-yaml · OpenFreeMap

## Content fields

- `projects.yml`: set `tier: featured` for the projects shown in the "Selected work" section (in file order), and `tier: archive` for the "All projects" grid. Add up to three short `stats` for a featured project.
- Hero background: `assets/video/hero.mp4` (muted, about 3 MB) with `assets/img/hero-poster.jpg` as the still frame. Visitors on Data Saver or with reduced motion see the still frame.
- Project map: if the online basemap cannot load, the map falls back to the simple land outline in `assets/data/land.geojson` (Natural Earth, public domain).
