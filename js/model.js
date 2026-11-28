/* =====================================================================
   SOLAR MAINTENANCE LAB — CALCULATION ENGINE
   All equations used on the site live here, one function each.
   Nothing in this file is a trained AI model: the "expected power"
   estimator is a k-nearest-neighbours lookup over a SIMULATED clean-panel
   reference dataset, generated below from the physics model plus noise.
   ===================================================================== */

window.SML = window.SML || {};

SML.model = (function () {
  const P = () => SML.PANEL;
  const D = () => SML.DECISION;

  /* Eq. 1 — cell temperature from ambient temperature (NOCT model) */
  function cellTemp(ambient, irradiance) {
    return ambient + ((P().noct - 20) / 800) * irradiance;
  }

  /* Eq. 2 — physics-based expected power of a CLEAN panel */
  function physicsPower(irradiance, cellT) {
    const p = P().ratedPower * (irradiance / 1000) * (1 + P().gammaP * (cellT - 25));
    return Math.max(0, p);
  }

  /* Eq. 3 — module voltage corrected for temperature (simplified) */
  function voltage(irradiance, cellT) {
    if (irradiance <= 5) return 0;
    const lowLight = 1 + 0.06 * Math.log(Math.max(irradiance, 20) / 1000); // mild drop at low light
    return Math.max(0, P().vmp * (1 + P().betaV * (cellT - 25)) * lowLight);
  }

  /* Eq. 4 — electrical power from measured voltage and current */
  function power(v, i) { return v * i; }

  /* Eq. 5 — soiling ratio and soiling loss */
  function soilingRatio(measured, expected) { return expected > 0 ? measured / expected : 1; }
  function soilingLoss(measured, expected) { return (1 - soilingRatio(measured, expected)) * 100; }

  /* Eq. 6 — Mean Absolute Percentage Error */
  function mape(actual, predicted) {
    let sum = 0, n = 0;
    for (let k = 0; k < actual.length; k++) {
      if (actual[k] === 0 || !isFinite(actual[k]) || !isFinite(predicted[k])) continue;
      sum += Math.abs((actual[k] - predicted[k]) / actual[k]);
      n++;
    }
    return n ? (100 / n) * sum : NaN;
  }

  /* ---------- Simulated clean-panel reference dataset (seeded, repeatable) ---------- */
  function rng(seed) { // mulberry32
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) { // Box–Muller
    const u = Math.max(r(), 1e-9), v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  let reference = null, testSet = null;
  function buildReference() {
    const r = rng(2026);
    const make = (n) => Array.from({ length: n }, () => {
      const g = 150 + r() * 950;           // 150–1100 W/m²
      const amb = 18 + r() * 30;           // 18–48 °C
      const t = cellTemp(amb, g);
      const truth = physicsPower(g, t);
      return { g, t, p: truth * (1 + 0.015 * gauss(r)) }; // ±1.5 % sensor noise
    });
    reference = make(240);
    testSet = make(60);
  }

  /* "Comparable conditions" estimator: average power of the k most similar
     clean-panel readings (distance in normalised irradiance + temperature). */
  function expectedPowerKNN(irradiance, cellT, k = 5) {
    if (!reference) buildReference();
    const gs = 950, ts = 60; // normalisation ranges
    const ranked = reference
      .map(d => ({ d, dist: Math.hypot((d.g - irradiance) / gs, (d.t - cellT) / ts) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, k);
    // Scale each neighbour to the query irradiance so small irradiance gaps do not bias the estimate
    const est = ranked.reduce((s, x) => s + x.d.p * (irradiance / x.d.g), 0) / ranked.length;
    return { value: Math.max(0, est), neighbours: ranked.map(x => x.d) };
  }

  /* Accuracy of the estimator on a held-out SIMULATED test set */
  function estimatorMAPE() {
    if (!reference) buildReference();
    const actual = testSet.map(d => d.p);
    const pred = testSet.map(d => expectedPowerKNN(d.g, d.t).value);
    return mape(actual, pred);
  }

  /* ---------- Cleaning decision ---------- */
  function decide({ expected, measured, settings = {} }) {
    const s = Object.assign({}, D(), settings);
    const loss = Math.max(0, soilingLoss(measured, expected));          // %
    const ratedDaily = P().ratedPower * s.peakSunHours;                 // Wh/day of a clean panel
    const lostPerDay = ratedDaily * (loss / 100);                       // Wh/day lost to dust
    const recovered = lostPerDay * s.recoveryEfficiency * s.horizonDays; // Wh over the horizon
    const net = recovered - s.cleaningEnergy;                           // Wh
    const breakEvenLoss = (s.cleaningEnergy / (ratedDaily * s.recoveryEfficiency * s.horizonDays)) * 100;

    const aboveNoise = loss >= s.detectionThreshold;
    const worthIt = net > 0;
    let verdict, level;
    if (!aboveNoise) { verdict = "No cleaning needed"; level = "ok"; }
    else if (!worthIt) { verdict = "Soiling detected, cleaning not yet justified"; level = "watch"; }
    else { verdict = "Cleaning justified"; level = "clean"; }

    const steps = [
      `Expected clean-panel power under these conditions: ${expected.toFixed(1)} W.`,
      `Measured power: ${measured.toFixed(1)} W, so the soiling ratio is ${soilingRatio(measured, expected).toFixed(3)} and the estimated soiling loss is ${loss.toFixed(1)} %.`,
      aboveNoise
        ? `${loss.toFixed(1)} % is above the ${s.detectionThreshold} % detection threshold, so the drop is treated as real soiling, not sensor noise or model error.`
        : `${loss.toFixed(1)} % is below the ${s.detectionThreshold} % detection threshold, so the drop cannot be told apart from sensor noise or model error.`,
      `At ${s.peakSunHours} peak-sun hours, dust is costing about ${lostPerDay.toFixed(1)} Wh per day.`,
      `Cleaning would recover about ${recovered.toFixed(1)} Wh over the next ${s.horizonDays} days (${Math.round(s.recoveryEfficiency * 100)} % recovery), against ${s.cleaningEnergy} Wh used by one cleaning cycle.`,
      worthIt
        ? `Net energy benefit is +${net.toFixed(1)} Wh, so cleaning pays back its own energy cost.`
        : `Net energy benefit is ${net.toFixed(1)} Wh, so cleaning would use more energy than it recovers. Cleaning becomes worthwhile above about ${breakEvenLoss.toFixed(1)} % loss.`
    ];
    return { loss, lostPerDay, recovered, net, breakEvenLoss, aboveNoise, worthIt, verdict, level, steps };
  }

  /* ---------- Diurnal profile for the simulated monitoring feed ---------- */
  function dayProfile(hour, { peakIrr = 1000, ambMin = 24, ambMax = 42, soiling = 0 } = {}) {
    const sunrise = 6, sunset = 18;
    let g = 0;
    if (hour > sunrise && hour < sunset) g = peakIrr * Math.pow(Math.sin(Math.PI * (hour - sunrise) / (sunset - sunrise)), 1.25);
    const amb = ambMin + (ambMax - ambMin) * Math.max(0, Math.sin(Math.PI * (hour - 8) / 14));
    const t = g > 0 ? cellTemp(amb, g) : amb;
    const expected = physicsPower(g, t);
    const v = voltage(g, t);
    const pMeas = expected * (1 - soiling / 100);
    const i = v > 0 ? pMeas / v : 0;
    return { hour, g, amb, t, v, i, p: power(v, i), expected };
  }

  /* ---------- Strategy comparison over N days (simulated) ---------- */
  function simulateStrategies({ days = 30, dailyRate = 0.5, schedule = 7, storm = false, settings = {} } = {}) {
    const s = Object.assign({}, D(), settings);
    const ratedDaily = P().ratedPower * s.peakSunHours;
    const strategies = [
      { id: "none", label: "No cleaning" },
      { id: "fixed", label: `Fixed schedule (every ${schedule} days)` },
      { id: "smart", label: "Performance-based (this research)" }
    ];
    return strategies.map(st => {
      let soil = 0, cleanings = 0, produced = 0, lost = 0;
      const series = [];
      const r = rng(77); // same weather sequence for every strategy, so the comparison is fair
      for (let d = 1; d <= days; d++) {
        let add = dailyRate * (0.5 + r());                 // day-to-day variation in dust deposition
        if (storm && d === Math.round(days * 0.4)) add += 10; // one simulated dust-storm event
        soil = Math.min(60, soil + add);
        let clean = false;
        if (st.id === "fixed" && d % schedule === 0) clean = true;
        if (st.id === "smart") {
          const dec = decide({ expected: 100, measured: 100 * (1 - soil / 100), settings: s });
          clean = dec.level === "clean";
        }
        if (clean) { soil = soil * (1 - s.recoveryEfficiency); cleanings++; }
        const e = ratedDaily * (1 - soil / 100);
        produced += e; lost += ratedDaily - e;
        series.push({ day: d, energy: e, soiling: soil, cleaned: clean });
      }
      const used = cleanings * s.cleaningEnergy;
      return Object.assign({}, st, { series, cleanings, produced, lost, used, net: produced - used });
    });
  }

  return { cellTemp, physicsPower, voltage, power, soilingRatio, soilingLoss, mape,
           expectedPowerKNN, estimatorMAPE, decide, dayProfile, simulateStrategies };
})();
