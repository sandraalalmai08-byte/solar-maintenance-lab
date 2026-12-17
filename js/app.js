/* =====================================================================
   SOLAR MAINTENANCE LAB — PAGE LOGIC
   Navigation, interactive controls and charts. Numbers come from
   js/data.js and equations from js/model.js.
   ===================================================================== */
(function () {
  const M = SML.model;
  const $ = (id) => document.getElementById(id);
  const fmt = (n, d = 1) => (isFinite(n) ? Number(n).toFixed(d) : "–");
  const C = { navy: "#0B1D3A", navy5: "#2A4470", gold: "#E8B931", gold6: "#C9971A", blue: "#2E7DD7", green: "#1F8A5B", red: "#C2412D", amber: "#D98A1E", grid: "#E6EBF3", muted: "#5A6A85" };

  /* ---------- Chart defaults ---------- */
  Chart.defaults.font.family = "'IBM Plex Sans', system-ui, sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.color = C.muted;
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.boxWidth = 8;
  Chart.defaults.plugins.tooltip.backgroundColor = C.navy;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.titleFont = { weight: "600" };
  Chart.defaults.maintainAspectRatio = false;
  Chart.defaults.animation.duration = 400;
  const axis = (title, extra = {}) => Object.assign({ grid: { color: C.grid }, border: { display: false }, title: { display: !!title, text: title, color: C.muted, font: { size: 11, weight: "600" } } }, extra);
  const charts = {};
  function chart(id, cfg) {
    if (charts[id]) { charts[id].data = cfg.data; if (cfg.options) charts[id].options = cfg.options; charts[id].update(); return charts[id]; }
    charts[id] = new Chart($(id), cfg);
    return charts[id];
  }

  /* ---------- Router: one page visible at a time ---------- */
  const pages = [...document.querySelectorAll(".page")];
  const navLinks = [...document.querySelectorAll(".nav a")];
  const inits = {};
  const booted = {};
  function show() {
    const id = (location.hash || "#home").slice(1);
    const target = pages.find(p => p.id === id) ? id : "home";
    pages.forEach(p => p.classList.toggle("show", p.id === target));
    navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + target));
    document.querySelector(".nav").classList.remove("open");
    document.querySelector(".nav-toggle").setAttribute("aria-expanded", "false");
    window.scrollTo(0, 0); requestAnimationFrame(() => window.scrollTo(0, 0));
    if (inits[target] && !booted[target]) { booted[target] = true; inits[target](); }
    if (target !== "dashboard") stopPlay();
  }
  window.addEventListener("hashchange", show);
  document.querySelector(".nav-toggle").addEventListener("click", function () {
    const nav = document.querySelector(".nav");
    const open = nav.classList.toggle("open");
    this.setAttribute("aria-expanded", open ? "true" : "false");
  });

  /* ================= 3. DASHBOARD ================= */
  let playTimer = null;
  function stopPlay() { if (playTimer) { clearInterval(playTimer); playTimer = null; $("dashPlay").textContent = "▶ Play day"; } }
  inits.dashboard = function () {
    $("panelName").textContent = SML.PANEL.name;
    $("panelRated").textContent = SML.PANEL.ratedPower;
    const sel = $("dashScenario");
    SML.SCENARIOS.forEach(s => sel.add(new Option(`${s.label} (${s.soiling} % soiling, assumed)`, s.id)));
    sel.value = "medium";

    function profile() {
      const sc = SML.SCENARIOS.find(s => s.id === sel.value);
      const hours = [];
      for (let h = 5; h <= 19.001; h += 0.25) hours.push(M.dayProfile(h, { soiling: sc.soiling }));
      return hours;
    }
    function drawCharts() {
      const prof = profile();
      const labels = prof.map(p => hhmm(p.hour));
      chart("chDashEnv", {
        type: "line",
        data: { labels, datasets: [
          { label: "Irradiance (W/m²)", data: prof.map(p => p.g), borderColor: C.gold6, backgroundColor: "rgba(232,185,49,.18)", fill: true, tension: .35, pointRadius: 0, yAxisID: "y" },
          { label: "Panel temperature (°C)", data: prof.map(p => p.t), borderColor: C.red, borderDash: [5, 4], tension: .35, pointRadius: 0, yAxisID: "y1" }
        ] },
        options: { interaction: { mode: "index", intersect: false }, scales: { x: axis("Time", { ticks: { maxTicksLimit: 8 } }), y: axis("W/m²", { beginAtZero: true }), y1: axis("°C", { position: "right", grid: { display: false } }) },
          plugins: { tooltip: { callbacks: { label: c => `${c.dataset.label}: ${fmt(c.raw)}` } } } }
      });
      chart("chDashPow", {
        type: "line",
        data: { labels, datasets: [
          { label: "Expected clean power (W)", data: prof.map(p => p.expected), borderColor: C.navy5, borderDash: [6, 4], tension: .35, pointRadius: 0 },
          { label: "Measured power V × I (W)", data: prof.map(p => p.p), borderColor: C.gold6, backgroundColor: "rgba(232,185,49,.15)", fill: true, tension: .35, pointRadius: 0 }
        ] },
        options: { interaction: { mode: "index", intersect: false }, scales: { x: axis("Time", { ticks: { maxTicksLimit: 8 } }), y: axis("Power (W)", { beginAtZero: true }) },
          plugins: { tooltip: { callbacks: { label: c => `${c.dataset.label}: ${fmt(c.raw)}` } } } }
      });
    }
    function readout() {
      const h = parseFloat($("dashHour").value);
      const sc = SML.SCENARIOS.find(s => s.id === sel.value);
      const r = M.dayProfile(h, { soiling: sc.soiling });
      $("dashHourOut").textContent = hhmm(h);
      const set = (id, bar, v, d, max) => { $(id).textContent = fmt(v, d); $(bar).style.width = Math.min(100, (v / max) * 100) + "%"; };
      set("rG", "bG", r.g, 0, 1200); set("rT", "bT", r.t, 1, 80); set("rV", "bV", r.v, 2, SML.PANEL.vmp * 1.2);
      set("rI", "bI", r.i, 2, SML.PANEL.imp * 1.2); set("rP", "bP", r.p, 1, SML.PANEL.ratedPower * 1.1);
      ["chDashEnv", "chDashPow"].forEach(id => { const c = charts[id]; if (!c) return; c.$cursor = Math.round((h - 5) * 4); c.update("none"); });
    }
    sel.addEventListener("change", () => { drawCharts(); readout(); });
    $("dashHour").addEventListener("input", readout);
    $("dashPlay").addEventListener("click", () => {
      if (playTimer) return stopPlay();
      $("dashPlay").textContent = "❚❚ Pause";
      playTimer = setInterval(() => {
        const el = $("dashHour"); let h = parseFloat(el.value) + 0.25; if (h > 19) h = 5;
        el.value = h; readout();
      }, 160);
    });
    drawCharts(); readout();
  };
  /* vertical "now" line on dashboard charts */
  Chart.register({ id: "cursor", afterDatasetsDraw(c) {
    if (c.$cursor == null) return;
    const x = c.scales.x.getPixelForValue(c.$cursor), { top, bottom } = c.chartArea, ctx = c.ctx;
    ctx.save(); ctx.strokeStyle = C.navy; ctx.globalAlpha = .55; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke(); ctx.restore();
  } });

  /* ================= 4. AI LAB ================= */
  inits["ai-lab"] = function () {
    const D = SML.DECISION;
    $("labThr").value = D.detectionThreshold; $("labCE").value = D.cleaningEnergy; $("labH").value = D.horizonDays; $("labPSH").value = D.peakSunHours;
    // Presets build a reading from the physics model + an ASSUMED soiling level
    const presets = [
      { label: "Clean panel", g: 950, amb: 30, s: 1 },
      { label: "Light dust", g: 900, amb: 32, s: 4 },
      { label: "Dusty week", g: 1000, amb: 38, s: 12 },
      { label: "After dust storm", g: 980, amb: 40, s: 28 },
      { label: "Hazy morning", g: 420, amb: 26, s: 6 }
    ];
    const box = $("labPresets");
    presets.forEach(p => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = p.label;
      b.addEventListener("click", () => {
        const t = M.cellTemp(p.amb, p.g), v = M.voltage(p.g, t), exp = M.physicsPower(p.g, t) * (1 - p.s / 100);
        $("labG").value = Math.round(p.g); $("labT").value = t.toFixed(1); $("labV").value = v.toFixed(2); $("labI").value = (exp / v).toFixed(2);
        [...box.children].forEach(x => x.classList.toggle("on", x === b)); run();
      });
      box.appendChild(b);
    });
    function run() {
      const g = +$("labG").value, t = +$("labT").value, v = +$("labV").value, i = +$("labI").value;
      const settings = { detectionThreshold: +$("labThr").value, cleaningEnergy: +$("labCE").value, horizonDays: +$("labH").value, peakSunHours: +$("labPSH").value };
      const knn = M.expectedPowerKNN(g, t);
      const expected = knn.value, measured = M.power(v, i);
      const dec = M.decide({ expected, measured, settings });
      $("oExp").textContent = fmt(expected); $("oMeas").textContent = fmt(measured);
      $("oLoss").textContent = fmt(dec.loss); $("oNet").textContent = (dec.net > 0 ? "+" : "") + fmt(dec.net);
      $("oVerdict").className = "verdict " + dec.level; $("oVerdictText").textContent = dec.verdict;
      const notes = measured > expected * 1.03 ? [`Measured power is higher than expected. Check the sensor readings (irradiance may be under-reported), because a clean panel should not beat the clean-panel estimate by this much.`] : [];
      $("oSteps").innerHTML = dec.steps.concat(notes).map(s => `<li>${s}</li>`).join("");
      chart("chLabBar", {
        type: "bar",
        data: { labels: ["Expected (clean)", "Measured"], datasets: [{ data: [expected, measured], backgroundColor: [C.navy5, dec.level === "clean" ? C.red : dec.level === "watch" ? C.amber : C.green], borderRadius: 8, maxBarThickness: 70 }] },
        options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => fmt(c.raw) + " W" } } }, scales: { y: axis("Power (W)", { beginAtZero: true }), x: axis("", { grid: { display: false } }) } }
      });
      chart("chLabNN", {
        type: "scatter",
        data: { datasets: [
          { label: "Comparable clean readings (simulated)", data: knn.neighbours.map(n => ({ x: n.g, y: n.p })), backgroundColor: C.blue, pointRadius: 6 },
          { label: "Expected", data: [{ x: g, y: expected }], backgroundColor: C.navy, pointStyle: "rectRot", pointRadius: 9 },
          { label: "Measured", data: [{ x: g, y: measured }], backgroundColor: C.gold, borderColor: C.gold6, pointStyle: "triangle", pointRadius: 10 }
        ] },
        options: { plugins: { tooltip: { callbacks: { label: c => `${c.dataset.label}: ${fmt(c.raw.x, 0)} W/m², ${fmt(c.raw.y)} W` } } }, scales: { x: axis("Irradiance (W/m²)"), y: axis("Power (W)") } }
      });
      $("oNNnote").textContent = `The 5 simulated clean-panel readings closest to ${fmt(g, 0)} W/m² and ${fmt(t)} °C.`;
    }
    $("labForm").addEventListener("input", () => { [...box.children].forEach(x => x.classList.remove("on")); run(); });
    box.children[2].click();
  };

  /* ================= 5. SIMULATOR ================= */
  inits.simulator = function () {
    let current = SML.SCENARIOS[0];
    const tabs = $("simTabs");
    SML.SCENARIOS.forEach(s => {
      const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.style.setProperty("--c", s.color);
      b.innerHTML = `<b>${s.label}</b><span>${s.soiling} % soiling (assumed)</span>`;
      b.addEventListener("click", () => { current = s; $("sS").value = s.soiling; mark(); run(); });
      tabs.appendChild(b);
    });
    function mark() { [...tabs.children].forEach((b, k) => { const on = SML.SCENARIOS[k] === current && +$("sS").value === current.soiling; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); }); }
    $("sR").value = SML.PANEL.ratedPower; $("sC").value = SML.DECISION.cleaningEnergy; $("sH").value = SML.DECISION.horizonDays;
    function run() {
      const g = +$("sG").value, a = +$("sA").value, s = +$("sS").value, rated = +$("sR").value, ce = +$("sC").value, hz = +$("sH").value;
      $("sGo").textContent = g + " W/m²"; $("sAo").textContent = a + " °C"; $("sSo").textContent = s + " %";
      $("sRo").textContent = rated + " W"; $("sCo").textContent = ce + " Wh"; $("sHo").textContent = hz + (hz === 1 ? " day" : " days");
      const saved = SML.PANEL.ratedPower; SML.PANEL.ratedPower = rated; // temporary: simulate a different panel size
      const t = M.cellTemp(a, g), exp = M.physicsPower(g, t), meas = exp * (1 - s / 100);
      const dec = M.decide({ expected: exp, measured: meas, settings: { cleaningEnergy: ce, horizonDays: hz } });
      const all = SML.SCENARIOS.map(sc => ({ sc, m: exp * (1 - sc.soiling / 100) }));
      SML.PANEL.ratedPower = saved;
      $("kT").textContent = fmt(t) + " °C"; $("kE").textContent = fmt(exp) + " W"; $("kM").textContent = fmt(meas) + " W";
      $("kL").textContent = fmt(exp - meas) + " W"; $("kD").textContent = fmt(dec.lostPerDay) + " Wh";
      $("kN").textContent = (dec.net > 0 ? "+" : "") + fmt(dec.net) + " Wh";
      $("sVerdict").className = "verdict " + dec.level; $("sVerdictText").textContent = dec.verdict;
      chart("chSim", {
        type: "bar",
        data: { labels: all.map(x => x.sc.label), datasets: [
          { label: "Measured power (W)", data: all.map(x => x.m), backgroundColor: all.map(x => x.sc.color), borderRadius: 8, maxBarThickness: 64 },
          { label: "Expected clean power (W)", data: all.map(() => exp), type: "line", borderColor: C.navy, borderDash: [6, 4], pointRadius: 0, fill: false }
        ] },
        options: { plugins: { tooltip: { callbacks: { label: c => `${c.dataset.label}: ${fmt(c.raw)}` } } }, scales: { y: axis("Power (W)", { beginAtZero: true }), x: axis("", { grid: { display: false } }) } }
      });
      mark();
    }
    document.querySelector(".sim-in").addEventListener("input", run);
    tabs.children[0].click();
  };



  /* ================= SOLAR PLANNER GAME ================= */
  function initPlanner() {
    const P = SML.PLANNER, perPanel = P.panelW / 1000 * P.psh * P.pr; // kWh/day per clean panel
    const MAXTILES = 48;
    let type = "house", panels = 0, dust = 0, k = 1, maxPanels = 0, tiles = 0, area = 0;
    const box = $("gTypes");
    Object.entries(P.types).forEach(([id, t]) => {
      const b = document.createElement("button"); b.type = "button"; b.dataset.t = id; b.innerHTML = `<i>${t.icon}</i>${t.label}`;
      b.addEventListener("click", () => { type = id; setType(); });
      box.appendChild(b);
    });
    const say = (html) => { $("gMsg").innerHTML = html; };
    function setType() {
      const t = P.types[type];
      [...box.children].forEach(b => b.classList.toggle("on", b.dataset.t === type));
      $("gArea").min = t.min; $("gArea").max = t.max; $("gArea").step = t.max > 1500 ? 50 : 10; $("gArea").value = t.def;
      panels = 0; dust = 0; layout(); say(`Great choice: a <b>${t.label.toLowerCase()}</b>. Slide to its size, then tap <b>+ Add panel</b>.`);
    }
    function demand() { return area * P.types[type].kwhPerM2; }
    function needed() { return Math.ceil(demand() / perPanel); }
    function layout() {
      const t = P.types[type]; area = +$("gArea").value;
      const roof = area / t.floors * t.roofShare;
      maxPanels = Math.max(1, Math.floor(roof / P.panelM2));
      k = Math.max(1, Math.ceil(maxPanels / MAXTILES));
      tiles = Math.ceil(maxPanels / k);
      panels = Math.min(panels, maxPanels);
      const cols = Math.max(3, Math.min(8, Math.round(Math.sqrt(tiles * 1.6))));
      const roofEl = $("gRoof");
      roofEl.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      roofEl.style.width = Math.min(82, 30 + cols * 6.5) + "%";
      roofEl.innerHTML = Array.from({ length: tiles }, () => '<div class="g-tile"></div>').join("");
      $("gAreaO").textContent = area + " m²";
      $("gLabel").textContent = `${t.icon} ${t.label} · ${area} m²` + (k > 1 ? ` · 1 tile = ${k} panels` : "");
      draw();
    }
    function draw() {
      const need = needed(), prod = panels * perPanel * (1 - dust / 100), dem = demand();
      const cov = dem > 0 ? Math.min(prod, dem) / dem * 100 : 0;
      const on = Math.ceil(panels / k);
      [...$("gRoof").children].forEach((el, i) => { el.classList.toggle("on", i < on); el.style.setProperty("--dust", (dust / 45 * 0.85).toFixed(2)); });
      $("gNeed").textContent = fmt(dem, 0) + " kWh/day";
      $("gPanelsNeed").textContent = need;
      $("gRoofMax").textContent = maxPanels + " panels";
      $("gPanels").textContent = panels;
      $("gProd").textContent = fmt(prod, 1) + " kWh";
      $("gDust").textContent = fmt(dust, 0) + " %";
      $("gCov").textContent = fmt(cov, 0) + " %";
      $("gBar").style.width = Math.min(100, cov) + "%";
      const stars = cov >= 100 ? 3 : cov >= 80 ? 2 : cov >= 50 ? 1 : 0;
      $("gStars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
      $("gPlus").disabled = panels >= maxPanels; $("gMinus").disabled = panels <= 0; $("gClean").disabled = panels <= 0; $("gStorm").disabled = panels <= 0;
      return { need, prod, dem, cov, stars };
    }
    function progressMsg() {
      const r = draw();
      if (r.need > maxPanels && panels >= maxPanels) return say(`The roof is full with <b>${maxPanels} panels</b>, giving <b>${fmt(r.cov, 0)} %</b> of the energy this ${P.types[type].label.toLowerCase()} needs. The rest would come from the grid.`);
      if (r.cov >= 100 && dust === 0) return say(`⭐⭐⭐ <b>Fully powered!</b> ${panels} panels make ${fmt(r.prod, 1)} kWh a day, enough for this building. Now try <b>Sandstorm!</b>`);
      if (r.cov >= 100) return say(`Still fully powered, even with ${fmt(dust, 0)} % dust.`);
      say(`<b>${panels}</b> of about <b>${Math.min(r.need, maxPanels)}</b> panels placed: ${fmt(r.cov, 0)} % powered.` + (dust > 0 ? ` Dust is stealing ${fmt(panels * perPanel * dust / 100, 1)} kWh a day.` : ""));
    }
    $("gArea").addEventListener("input", () => { layout(); progressMsg(); });
    $("gPlus").addEventListener("click", () => { panels = Math.min(maxPanels, panels + k); progressMsg(); });
    $("gMinus").addEventListener("click", () => { panels = Math.max(0, panels - k); progressMsg(); });
    $("gAuto").addEventListener("click", () => { panels = Math.min(maxPanels, Math.ceil(needed() / k) * k); progressMsg(); });
    $("gReset").addEventListener("click", setType);
    $("gStorm").addEventListener("click", () => {
      const sc = $("gScene"); sc.classList.remove("storming"); void sc.offsetWidth; sc.classList.add("storming");
      dust = Math.min(45, dust + P.stormDust);
      const r = draw();
      say(`🌪 A sandstorm covered the panels: <b>${fmt(dust, 0)} % dust</b>. Production fell to ${fmt(r.prod, 1)} kWh a day (${fmt(r.cov, 0)} % powered). Should we clean? Ask the robot!`);
    });
    $("gClean").addEventListener("click", () => {
      const thr = SML.DECISION.detectionThreshold;
      if (dust < thr) return say(`🤖 The panels are clean enough (dust below ${thr} %). <b>No cleaning needed</b>, which saves energy and water.`);
      const dem = demand(), before = panels * perPanel * (1 - dust / 100), afterDust = dust * 0.05, after = panels * perPanel * (1 - afterDust / 100);
      const usable = (Math.min(after, dem) - Math.min(before, dem)) * P.horizonDays;
      const cost = panels * P.cleanKWhPerPanel, net = usable - cost, water = panels * P.waterLPerPanel;
      if (net > 0) {
        const bot = $("gBot"); bot.classList.remove("run"); void bot.offsetWidth; bot.classList.add("run");
        setTimeout(() => {
          dust = afterDust; draw();
          say(`🤖 <b>Cleaning is worth it!</b> Over ${P.horizonDays} days it gives the building <b>+${fmt(usable, 1)} kWh</b> and uses only ${fmt(cost, 1)} kWh. Net benefit: <b>+${fmt(net, 1)} kWh</b>. Water used: ${fmt(water, 0)} L.`);
        }, 1300);
      } else {
        say(`🤖 <b>Not worth cleaning yet: delay and monitor.</b> The building already gets all the energy it needs, so cleaning would recover only ${fmt(usable, 1)} kWh of <i>usable</i> energy for ${fmt(cost, 1)} kWh of cleaning energy. This is the core idea of the research: clean only when it pays back.`);
      }
    });
    setType();
  }

  /* ================= ENERGY OPTIMIZATION SYSTEM ================= */
  inits.energy = function () {
    initPlanner();
    const PR = 0.80, RECOVERY = 0.95;
    let rows = [];
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    function load(type) {
      const b = SML.BUILDINGS[type];
      rows = b.appliances.map(a => Object.assign({}, a));
      $("eoKwp").max = type === "office" ? 200 : 30;   // set limits BEFORE values, or the browser clamps them
      $("eoCE").max = type === "office" ? 10 : 2;
      $("eoKwp").value = b.kwp; $("eoPsh").value = b.psh; $("eoLoss").value = b.loss;
      $("eoCE").value = b.cleaningKWh; $("eoDays").value = b.days; $("eoWater").value = b.waterL;
      drawRows(); run();
    }
    function drawRows() {
      $("eoRows").innerHTML = rows.map((r, i) => `<tr data-i="${i}">
        <td><input class="nm" data-k="name" value="${esc(r.name)}" aria-label="Appliance name"></td>
        <td><input type="number" min="0" step="1" data-k="watts" value="${r.watts}" aria-label="Watts"></td>
        <td><input type="number" min="0" max="24" step="0.5" data-k="hours" value="${r.hours}" aria-label="Hours per day"></td>
        <td><input type="number" min="0" step="1" data-k="qty" value="${r.qty}" aria-label="Quantity"></td>
        <td class="num" data-out="${i}"></td>
        <td><button type="button" class="rm" data-rm="${i}" aria-label="Remove">×</button></td></tr>`).join("");
    }
    $("eoRows").addEventListener("input", e => {
      const tr = e.target.closest("tr"), k = e.target.dataset.k; if (!tr || !k) return;
      const r = rows[+tr.dataset.i]; r[k] = k === "name" ? e.target.value : Math.max(0, parseFloat(e.target.value) || 0);
      if (k === "hours") r.hours = Math.min(24, r.hours);
      run();
    });
    $("eoRows").addEventListener("click", e => { const i = e.target.dataset.rm; if (i == null) return; rows.splice(+i, 1); drawRows(); run(); });
    $("eoAdd").addEventListener("click", () => { rows.push({ name: "New appliance", watts: 100, hours: 1, qty: 1 }); drawRows(); run(); });
    document.querySelectorAll(".eo-type button").forEach(b => b.addEventListener("click", () => {
      document.querySelectorAll(".eo-type button").forEach(x => x.classList.toggle("on", x === b)); load(b.dataset.type);
    }));
    ["eoKwp", "eoPsh", "eoLoss", "eoCE", "eoDays", "eoWater"].forEach(id => $(id).addEventListener("input", run));

    function run() {
      // Eq. A: E_load = Σ W × h / 1000 (× quantity)
      let load = 0;
      rows.forEach((r, i) => { const e = r.watts * r.hours * r.qty / 1000; load += e; const c = document.querySelector(`[data-out="${i}"]`); if (c) c.textContent = fmt(e, 2); });
      const kwp = +$("eoKwp").value, psh = +$("eoPsh").value, L = +$("eoLoss").value, ce = +$("eoCE").value, days = +$("eoDays").value, water = +$("eoWater").value;
      $("eoKwpO").textContent = kwp + " kWp"; $("eoPshO").textContent = psh + " h"; $("eoLossO").textContent = L + " %";
      $("eoCEO").textContent = ce + " kWh"; $("eoDaysO").textContent = days + (days === 1 ? " day" : " days"); $("eoWaterO").textContent = water + " L";
      const clean = kwp * psh * PR, dusty = clean * (1 - L / 100), after = clean * (1 - (L / 100) * (1 - RECOVERY));
      const usedD = Math.min(dusty, load), usedA = Math.min(after, load);
      // Eq. D: coverage = solar used / building demand
      const covD = load > 0 ? usedD / load * 100 : 0, covA = load > 0 ? usedA / load * 100 : 0;
      // Eq. C: E_net = E_recovered (usable by the building, over the period) − E_cleaning
      const recTotal = (after - dusty) * days, recUsable = (usedA - usedD) * days, net = recUsable - ce;
      const thr = SML.DECISION.detectionThreshold;
      let level, verdict;
      if (L < thr) { level = "ok"; verdict = "No cleaning needed (loss below detection threshold)"; }
      else if (net > 0) { level = "clean"; verdict = "Positive benefit: recommend cleaning"; }
      else { level = "watch"; verdict = "Low benefit: delay and monitor"; }
      $("eoLoad").textContent = fmt(load, 1) + " kWh/day"; $("eoClean").textContent = fmt(clean, 1) + " kWh/day"; $("eoDusty").textContent = fmt(dusty, 1) + " kWh/day";
      $("eoCovD").textContent = fmt(covD, 0) + " %"; $("eoCovC").textContent = fmt(covA, 0) + " %"; $("eoNet").textContent = (net > 0 ? "+" : "") + fmt(net, 1) + " kWh";
      $("eoVerdict").className = "verdict " + level; $("eoVerdictText").textContent = verdict;
      const steps = [
        `The building needs about ${fmt(load, 1)} kWh per day.`,
        `A clean ${kwp} kWp system would produce about ${fmt(clean, 1)} kWh per day. With ${L} % soiling it produces ${fmt(dusty, 1)} kWh.`,
        L < thr ? `${L} % is below the ${thr} % detection threshold, so the loss cannot be told apart from normal measurement error.` :
          `${L} % is above the ${thr} % detection threshold, so it is treated as real soiling.`,
        `Cleaning would raise production by ${fmt(after - dusty, 1)} kWh per day (${fmt(recTotal, 1)} kWh over ${days} days). Of that, ${fmt(recUsable, 1)} kWh is energy the building actually uses${recUsable < recTotal - 0.05 ? ", because solar already covers most or all of the demand and there is no battery storage" : ""}.`,
        `One cleaning uses ${ce} kWh, so the net benefit is ${net > 0 ? "+" : ""}${fmt(net, 1)} kWh.`,
        `Solar coverage would go from ${fmt(covD, 0)} % to ${fmt(covA, 0)} % of the building's demand. Water use (${water} L per cleaning) is reported separately and is not part of the energy balance.`
      ];
      $("eoSteps").innerHTML = steps.map(t => `<li>${t}</li>`).join("");
      chart("chEo", {
        type: "bar",
        data: { labels: ["Building demand", "Solar (dusty)", "Solar (after cleaning)"], datasets: [{ label: "kWh/day", data: [load, dusty, after], backgroundColor: [C.navy5, C.red, C.gold6], borderRadius: 8, maxBarThickness: 80 }] },
        options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => fmt(c.raw, 1) + " kWh/day" } } }, scales: { y: axis("Energy (kWh/day)", { beginAtZero: true }), x: axis("", { grid: { display: false } }) } }
      });
    }
    load("home");
  };

  /* ================= 6. RESULTS ================= */
  inits.results = function () {
    const colors = { none: C.red, fixed: C.blue, smart: C.gold6 };
    function run() {
      const res = M.simulateStrategies({ days: 30, dailyRate: +$("rEnv").value, schedule: +$("rSched").value, storm: $("rStorm").checked });
      const labels = res[0].series.map(s => "Day " + s.day);
      chart("chResDaily", {
        type: "line",
        data: { labels, datasets: res.map(r => ({ label: r.label, data: r.series.map(s => s.energy), borderColor: colors[r.id], backgroundColor: colors[r.id], tension: .15, borderWidth: r.id === "smart" ? 3 : 2,
          pointRadius: r.series.map(s => s.cleaned ? 5 : 0), pointStyle: "circle" })) },
        options: { interaction: { mode: "index", intersect: false }, scales: { x: axis("", { ticks: { maxTicksLimit: 10 } }), y: axis("Energy (Wh/day)") },
          plugins: { tooltip: { callbacks: { label: c => `${c.dataset.label}: ${fmt(c.raw, 0)} Wh${res[c.datasetIndex].series[c.dataIndex].cleaned ? " (cleaned)" : ""}` } } } }
      });
      chart("chResSoil", {
        type: "line",
        data: { labels, datasets: res.map(r => ({ label: r.label, data: r.series.map(s => s.soiling), borderColor: colors[r.id], backgroundColor: colors[r.id] + "22", fill: r.id === "none", tension: .15, pointRadius: 0, borderWidth: r.id === "smart" ? 3 : 2, stepped: false })) },
        options: { interaction: { mode: "index", intersect: false }, scales: { x: axis("", { ticks: { maxTicksLimit: 10 } }), y: axis("Soiling loss (%)", { beginAtZero: true }) },
          plugins: { tooltip: { callbacks: { label: c => `${c.dataset.label}: ${fmt(c.raw)} %` } } } }
      });
      const base = res.find(r => r.id === "none");
      chart("chResNet", {
        type: "bar",
        data: { labels: res.map(r => r.label.replace(" (this research)", "")), datasets: [
          { label: "Energy used for cleaning (Wh)", data: res.map(r => r.used), backgroundColor: C.navy5, borderRadius: 6 },
          { label: "Net benefit vs no cleaning (Wh)", data: res.map(r => r.net - base.net), backgroundColor: res.map(r => colors[r.id]), borderRadius: 6 }
        ] },
        options: { plugins: { tooltip: { callbacks: { label: c => `${c.dataset.label}: ${fmt(c.raw, 0)}` } } }, scales: { y: axis("Energy (Wh)"), x: axis("", { grid: { display: false }, ticks: { autoSkip: false, maxRotation: 0, callback(v) { const l = this.getLabelForValue(v); return l.length > 18 ? l.split(" (") : l; } } }) } }
      });
      const best = res.reduce((a, b) => (b.net > a.net ? b : a));
      $("resTable").innerHTML = `<thead><tr><th>Strategy</th><th>Cleanings</th><th>Produced</th><th>Lost to dust</th><th>Cleaning energy</th><th>Net vs none</th></tr></thead><tbody>` +
        res.map(r => `<tr class="${r === best ? "best" : ""}"><td><span class="sw" style="background:${colors[r.id]}"></span>${r.label}</td><td class="num">${r.cleanings}</td><td class="num">${fmt(r.produced / 1000, 2)} kWh</td><td class="num">${fmt(r.lost / 1000, 2)} kWh</td><td class="num">${fmt(r.used, 0)} Wh</td><td class="num">${r.id === "none" ? "–" : (r.net - base.net >= 0 ? "+" : "") + fmt(r.net - base.net, 0) + " Wh"}</td></tr>`).join("") + "</tbody>";
      const fx = res.find(r => r.id === "fixed"), sm = res.find(r => r.id === "smart");
      const dNet = sm.net - fx.net, dClean = fx.cleanings - sm.cleanings;
      const f = [
        `Without cleaning, dust removes <b>${fmt(base.lost / 1000, 2)} kWh</b> (${fmt(base.lost / (base.produced + base.lost) * 100)} %) of the panel's potential output over 30 days.`,
        `The fixed schedule cleans <b>${fx.cleanings}</b> times; the performance-based rule cleans <b>${sm.cleanings}</b> times${dClean > 0 ? `, saving ${dClean} cleaning cycle${dClean > 1 ? "s" : ""}` : dClean < 0 ? `, reacting with ${-dClean} extra cleaning${dClean < -1 ? "s" : ""} where dust built up faster` : ""}.`,
        Math.abs(dNet) < 1 ? `Both cleaning strategies end with practically the same net energy.` :
          `The performance-based rule ends with <b>${dNet > 0 ? "+" : ""}${fmt(dNet, 0)} Wh</b> net energy compared with the fixed schedule${dNet > 0 ? "." : ", so in this setting the fixed schedule happens to fit the dust rate well."}`,
        `Try other dust environments, schedules and a dust storm: the performance-based rule adapts its cleaning to the measured loss, while the fixed schedule does not.`
      ];
      $("resFindings").innerHTML = f.map(x => `<li>${x}</li>`).join("");
    }
    ["rEnv", "rSched", "rStorm"].forEach(id => $(id).addEventListener("change", run));
    run();
    chart("chPrelim", {
      type: "bar",
      data: { labels: ["Clean panel", "Dusty panel", "After cleaning"], datasets: [{ label: "Power (W) — preliminary example", data: [10, 7, 9.5], backgroundColor: [C.navy5, C.red, C.gold6], borderRadius: 8, maxBarThickness: 70 }] },
      options: { plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => c.raw + " W (example, not verified)" } } }, scales: { y: axis("Power (W)", { beginAtZero: true, max: 12 }), x: axis("", { grid: { display: false } }) } }
    });
    renderExperimental();
  };

  function renderExperimental() {
    const rows = (SML.EXPERIMENTAL || []).filter(r => r && isFinite(r.voltage) && isFinite(r.current));
    const area = $("expArea");
    if (!rows.length) {
      area.innerHTML = `<div class="empty"><h3>No experimental measurements have been entered yet</h3>
        <p>This area is reserved for real readings from the experiment. Nothing here is simulated, and it stays empty until real data is added.</p>
        <p>To add readings, open <code>js/data.js</code> and fill in the <code>SML.EXPERIMENTAL</code> list. The table, the soiling loss and the model error (MAPE) are then calculated automatically.</p></div>`;
      return;
    }
    const calc = rows.map(r => {
      const p = M.power(r.voltage, r.current), e = M.physicsPower(r.irradiance, r.temperature);
      return Object.assign({}, r, { p, e, loss: M.soilingLoss(p, e) });
    });
    const clean = calc.filter(r => /clean/i.test(r.condition || ""));
    const mapeClean = clean.length ? M.mape(clean.map(r => r.p), clean.map(r => r.e)) : NaN;
    area.innerHTML = `<div class="chart-card table-card"><h3>Recorded measurements (${calc.length})</h3><div class="table-wrap"><table class="data"><thead><tr><th>Date</th><th>Time</th><th>Condition</th><th>G (W/m²)</th><th>T (°C)</th><th>V</th><th>I (A)</th><th>P = V×I (W)</th><th>Expected (W)</th><th>Soiling loss</th></tr></thead><tbody>` +
      calc.map(r => `<tr><td>${r.date || ""}</td><td>${r.time || ""}</td><td>${r.condition || ""}</td><td class="num">${fmt(r.irradiance, 0)}</td><td class="num">${fmt(r.temperature)}</td><td class="num">${fmt(r.voltage, 2)}</td><td class="num">${fmt(r.current, 2)}</td><td class="num">${fmt(r.p)}</td><td class="num">${fmt(r.e)}</td><td class="num">${fmt(r.loss)} %</td></tr>`).join("") +
      `</tbody></table></div><p class="fine">Expected power uses Eq. 2 with the panel settings in data.js. ${isFinite(mapeClean) ? `MAPE of the expected-power model on the ${clean.length} reading${clean.length === 1 ? "" : "s"} marked "clean": <b class="mono">${fmt(mapeClean, 2)} %</b>.` : `Mark clean-panel readings with a condition containing the word "clean" to calculate the model's MAPE.`}</p></div>
      <div class="chart-card" style="margin-top:20px"><h3>Measured vs expected power (experimental)</h3><div class="chart-box"><canvas id="chExp"></canvas></div></div>`;
    new Chart($("chExp"), {
      type: "bar",
      data: { labels: calc.map(r => `${r.date || ""} ${r.time || ""}`.trim()), datasets: [
        { label: "Expected clean power (W)", data: calc.map(r => r.e), backgroundColor: C.navy5, borderRadius: 4 },
        { label: "Measured power (W)", data: calc.map(r => r.p), backgroundColor: C.green, borderRadius: 4 }
      ] },
      options: { scales: { y: axis("Power (W)", { beginAtZero: true }), x: axis("", { grid: { display: false } }) } }
    });
  }

  /* ================= 7. METHODOLOGY ================= */
  inits.methodology = function () {
    $("simMape").textContent = fmt(M.estimatorMAPE(), 2) + " %";
    const parse = s => s.split(/[\s,;]+/).map(x => x.trim()).filter(Boolean).map(Number);
    $("mGo").addEventListener("click", () => {
      const a = parse($("mA").value), f = parse($("mF").value), out = $("mOut");
      if (!a.length || a.length !== f.length) { out.textContent = `Enter the same number of values in both boxes (now ${a.length} and ${f.length}).`; return; }
      if (a.some(isNaN) || f.some(isNaN)) { out.textContent = "Only numbers, please."; return; }
      const v = M.mape(a, f);
      out.textContent = isFinite(v) ? `MAPE = ${v.toFixed(2)} %  (n = ${a.filter(x => x !== 0).length})` : "Actual values must not be zero.";
    });
  };

  /* ================= 8. REFERENCES ================= */
  inits.references = function () {
    $("refList").innerHTML = [...SML.REFERENCES].sort((a, b) => a.authors.localeCompare(b.authors)).map(r => {
      const link = r.doi ? `https://doi.org/${r.doi}` : r.url || "";
      return `<li>${r.authors} (${r.year}). ${r.doi ? r.title + ". <i>" + r.source + "</i>." : "<i>" + r.title + "</i>. " + r.source + "."} ${link ? `<a href="${link}" target="_blank" rel="noopener">${link}</a>` : ""}</li>`;
    }).join("");
  };

  function hhmm(h) { const hh = Math.floor(h), mm = Math.round((h - hh) * 60); return String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0"); }

  show();
  window.addEventListener("load", () => window.scrollTo(0, 0));
})();
