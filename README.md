# Solar Maintenance Lab: research website

Researcher & Maker: Sandra Ali Abdulhadi Alalmai

This is a static website made of HTML, CSS and JavaScript. It has no build step, no server code and no database.
It runs on any static host (GitHub Pages, Netlify, Cloudflare Pages), or you can just open `index.html`.

## Files

| File | What it holds |
|---|---|
| `index.html` | All page text and layout (8 sections) |
| `js/data.js` | **The file to edit for numbers**: panel specs, decision settings, dust scenarios, your real measurements, references |
| `js/model.js` | All equations: cell temperature, expected power, soiling loss, MAPE, decision rule, simulations |
| `js/app.js` | Navigation, interactive controls and charts |
| `css/style.css` | Design. The colours are defined at the top (`--navy`, `--gold`, …) |
| `vendor/`, `fonts/` | Chart.js and the IBM Plex fonts, stored locally so the site works without internet |

## Common edits

**Add your real measurements.** Open `js/data.js`, find `SML.EXPERIMENTAL = [`, and add one line per reading:

```js
{ date: "2026-12-01", time: "12:00", condition: "Clean", irradiance: 950, temperature: 50, voltage: 16.6, current: 5.0 },
```

Put the word "clean" in `condition` for clean-panel readings. The site then calculates the model's MAPE from those readings.
The Results page shows these readings under **Part B · Experimental**, separate from the simulated results.

**Change the panel.** Edit `SML.PANEL` in `js/data.js` to match your panel's datasheet: rated power, Vmp, Imp, temperature coefficients and NOCT.

**Change the decision rule.** Edit `SML.DECISION`: detection threshold, energy per cleaning, recovery, peak-sun hours and horizon.

**Change text.** Edit the wording directly in `index.html`. Each section starts with a comment such as `<!-- 4. AI LAB -->`.

**Update the targets table.** When you have results, change "Awaiting experimental data" in the Results section of `index.html` to your measured value.

**Change the building calculator examples.** Edit `SML.BUILDINGS` in `js/data.js` (appliances, solar size, dust, cleaning energy, water) for the Energy Optimization System page.

**Change the Solar Planner game.** Edit `SML.PLANNER` in `js/data.js` (energy per m², floors, panel size, sandstorm dust).

**Add a reference.** Add an entry to `SML.REFERENCES` in `js/data.js`. The list is sorted alphabetically automatically.

**After any change**, raise the number in `?v=6` (for example to `?v=7`) on the CSS and JS lines at the top and bottom of `index.html`.
This makes phones download the new version instead of showing an old saved copy.

## Data labels

- `SIMULATED`: produced by the model equations
- `DEMONSTRATION`: illustrates the method (AI Lab)
- `PRELIMINARY EXAMPLE`: example figures from the research document, not verified
- `EXPERIMENTAL`: real measurements, taken only from `SML.EXPERIMENTAL`
