/* =====================================================================
   SOLAR MAINTENANCE LAB — EDITABLE DATA FILE
   ---------------------------------------------------------------------
   This is the ONLY file you need to touch to update numbers.
   - PANEL:      the specifications of the PV module used in the study
   - DECISION:   the settings of the cleaning-decision rule
   - SCENARIOS:  the dust levels used by the simulator (ASSUMED values)
   - EXPERIMENTAL: your REAL measurements (empty until you add them)
   - REFERENCES: the bibliography shown on the References page
   Save the file and refresh the page. No build step is needed.
   ===================================================================== */

window.SML = window.SML || {};

/* --- PV module used in the study (edit to match your panel's label) --- */
SML.PANEL = {
  name: "Monocrystalline PV module (demonstration values)",
  ratedPower: 100,        // W at Standard Test Conditions (1000 W/m², 25 °C)
  vmp: 18.0,              // V, voltage at maximum power (STC)
  imp: 5.56,              // A, current at maximum power (STC)
  gammaP: -0.0040,        // 1/°C, power temperature coefficient (datasheet)
  betaV: -0.0032,         // 1/°C, voltage temperature coefficient (datasheet)
  noct: 45                // °C, Nominal Operating Cell Temperature (datasheet)
};

/* --- Cleaning-decision rule settings --- */
SML.DECISION = {
  detectionThreshold: 3.0,   // %  losses below this are treated as sensor noise / model error
  cleaningEnergy: 25,        // Wh energy consumed by ONE cleaning cycle (pump, brush motor, etc.)
  recoveryEfficiency: 0.95,  // fraction of the soiling loss that one cleaning removes
  peakSunHours: 6.0,         // h/day equivalent full-sun hours (typical for central Saudi Arabia; replace with site data)
  horizonDays: 7             // days until the next decision point
};

/* --- Simulator dust scenarios: ASSUMED soiling losses, not measurements --- */
SML.SCENARIOS = [
  { id: "clean",  label: "Clean",       soiling: 0,  dailyRate: 0.0, color: "#2E7DD7" },
  { id: "low",    label: "Low dust",    soiling: 4,  dailyRate: 0.2, color: "#E8B931" },
  { id: "medium", label: "Medium dust", soiling: 12, dailyRate: 0.5, color: "#E07B24" },
  { id: "high",   label: "High dust",   soiling: 25, dailyRate: 1.0, color: "#C2412D" }
];

/* =====================================================================
   EXPERIMENTAL MEASUREMENTS — REAL DATA ONLY
   ---------------------------------------------------------------------
   Leave this list EMPTY until you have real readings. The Results page
   shows a clear "no experimental data yet" notice while it is empty.
   Add one line per reading, for example:

   { date: "2026-12-01", time: "12:00", condition: "Dusty (7 days)",
     irradiance: 950, temperature: 52, voltage: 16.9, current: 4.80 },

   Power (W) = voltage × current is calculated automatically, and so are
   the expected power, the soiling loss and the model error (MAPE).
   ===================================================================== */
SML.EXPERIMENTAL = [
  // add your real measurements here
];

/* --- References (shown on the References page) --- */
SML.REFERENCES = [
  {
    authors: "Sarver, T., Al-Qaraghuli, A., & Kazmerski, L. L.",
    year: 2013,
    title: "A comprehensive review of the impact of dust on the use of solar energy: History, investigations, results, literature, and mitigation approaches",
    source: "Renewable and Sustainable Energy Reviews, 22, 698–733",
    doi: "10.1016/j.rser.2012.12.065"
  },
  {
    authors: "Mani, M., & Pillai, R.",
    year: 2010,
    title: "Impact of dust on solar photovoltaic (PV) performance: Research status, challenges and recommendations",
    source: "Renewable and Sustainable Energy Reviews, 14(9), 3124–3131",
    doi: "10.1016/j.rser.2010.07.065"
  },
  {
    authors: "Benghanem, M., Almohammedi, A., Khan, M. T., & Al-Masraqi, A.",
    year: 2018,
    title: "Effect of dust accumulation on the performance of photovoltaic panels in desert countries: A case study for Madinah, Saudi Arabia",
    source: "International Journal of Power Electronics and Drive Systems, 9(3), 1356–1366",
    doi: "10.11591/ijpeds.v9.i3.pp1356-1366"
  },
  {
    authors: "Adinoyi, M. J., & Said, S. A. M.",
    year: 2013,
    title: "Effect of dust accumulation on the power outputs of solar photovoltaic modules",
    source: "Renewable Energy, 60, 633–636",
    doi: "10.1016/j.renene.2013.06.014"
  },
  {
    authors: "Said, S. A. M., Hassan, G., Walwil, H. M., & Al-Aqeeli, N.",
    year: 2018,
    title: "The effect of environmental factors and dust accumulation on photovoltaic modules and dust-accumulation mitigation strategies",
    source: "Renewable and Sustainable Energy Reviews, 82, 743–760",
    doi: "10.1016/j.rser.2017.09.042"
  },
  {
    authors: "Ilse, K., Micheli, L., Figgis, B. W., Lange, K., Daßler, D., Hanifi, H., Wolfertstetter, F., Naumann, V., Hagendorf, C., Gottschalg, R., & Bagdahn, J.",
    year: 2019,
    title: "Techno-economic assessment of soiling losses and mitigation strategies for solar power generation",
    source: "Joule, 3(10), 2303–2321",
    doi: "10.1016/j.joule.2019.08.019"
  },
  {
    authors: "Micheli, L., & Muller, M.",
    year: 2017,
    title: "An investigation of the key parameters for predicting PV soiling losses",
    source: "Progress in Photovoltaics: Research and Applications, 25(4), 291–307",
    doi: "10.1002/pip.2860"
  },
  {
    authors: "Deceglie, M. G., Micheli, L., & Muller, M.",
    year: 2018,
    title: "Quantifying soiling loss directly from PV yield",
    source: "IEEE Journal of Photovoltaics, 8(2), 547–551",
    doi: "10.1109/JPHOTOV.2017.2784682"
  },
  {
    authors: "Khadka, N., Bista, A., Adhikari, B., Shrestha, A., Bista, D., & Adhikary, B.",
    year: 2020,
    title: "Current practices of solar photovoltaic panel cleaning system and future prospects of machine learning implementation",
    source: "IEEE Access, 8, 135948–135962",
    doi: "10.1109/ACCESS.2020.3011553"
  },
  {
    authors: "Liu, Y., Li, H., Li, L., Yin, X., Wu, X., Su, Z., Gao, F., Cai, B., Tang, L., & Zhou, S.",
    year: 2024,
    title: "Solar photovoltaic panel soiling accumulation and removal methods: A review",
    source: "IET Renewable Power Generation, 18(16), 4097–4118",
    doi: "10.1049/rpg2.12940"
  },
  {
    authors: "Gandomzadeh, M., Yaghoubi, A. A., Hoorsun, A., Parsay, A., Gholami, A., Zandi, M., Gavagsaz-Ghoachani, R., & Kazem, H. A.",
    year: 2025,
    title: "Dust mitigation methods and multi-criteria decision-making cleaning strategies for photovoltaic systems: Advances, challenges, and future directions",
    source: "Energy Strategy Reviews, 57, Article 101629",
    doi: "10.1016/j.esr.2024.101629"
  },
  {
    authors: "Shahzad, N., Hussain, N., Umar, S., Azam, M. F., Yousaf, T., & Waqas, A.",
    year: 2025,
    title: "Impacts of soiling on solar panel performance and state-of-the-art effective cleaning methods: A recent review",
    source: "Journal of Cleaner Production, 497, Article 145119",
    doi: "10.1016/j.jclepro.2025.145119"
  },
  {
    authors: "Skoplaki, E., & Palyvos, J. A.",
    year: 2009,
    title: "On the temperature dependence of photovoltaic module electrical performance: A review of efficiency/power correlations",
    source: "Solar Energy, 83(5), 614–624",
    doi: "10.1016/j.solener.2008.10.008"
  },
  {
    authors: "Hyndman, R. J., & Koehler, A. B.",
    year: 2006,
    title: "Another look at measures of forecast accuracy",
    source: "International Journal of Forecasting, 22(4), 679–688",
    doi: "10.1016/j.ijforecast.2006.03.001"
  },
  {
    authors: "International Electrotechnical Commission",
    year: 2021,
    title: "IEC 61724-1:2021 Photovoltaic system performance — Part 1: Monitoring",
    source: "IEC, Geneva",
    url: "https://webstore.iec.ch/publication/65561"
  },
  {
    authors: "Kingdom of Saudi Arabia",
    year: 2016,
    title: "Saudi Vision 2030",
    source: "Official Vision 2030 portal",
    url: "https://www.vision2030.gov.sa/"
  }
];

/* =====================================================================
   ENERGY OPTIMIZATION SYSTEM — building calculator presets
   Typical EXAMPLE values only (edit to match a real building).
   watts = power of one appliance, hours = hours of use per day,
   qty = how many. cleaningKWh = energy one cleaning cycle uses,
   waterL = water per cleaning (reported separately).
   ===================================================================== */
SML.BUILDINGS = {
  home: {
    label: "Residential home",
    kwp: 10, psh: 6.0, loss: 12, cleaningKWh: 0.2, days: 7, waterL: 20,
    appliances: [
      { name: "Air conditioner (1.5 ton)", watts: 1800, hours: 10, qty: 2 },
      { name: "Refrigerator (average)", watts: 100, hours: 24, qty: 1 },
      { name: "LED lighting", watts: 10, hours: 6, qty: 20 },
      { name: "Water heater", watts: 2000, hours: 1, qty: 1 },
      { name: "Washing machine", watts: 500, hours: 1, qty: 1 },
      { name: "Television", watts: 100, hours: 5, qty: 1 },
      { name: "Laptop", watts: 60, hours: 6, qty: 2 }
    ]
  },
  office: {
    label: "Commercial building",
    kwp: 60, psh: 6.0, loss: 12, cleaningKWh: 1.5, days: 7, waterL: 150,
    appliances: [
      { name: "Central air conditioning unit", watts: 5000, hours: 10, qty: 4 },
      { name: "Desktop computer", watts: 150, hours: 9, qty: 30 },
      { name: "LED lighting", watts: 40, hours: 10, qty: 100 },
      { name: "Server rack", watts: 1000, hours: 24, qty: 1 },
      { name: "Printer / copier", watts: 300, hours: 4, qty: 3 }
    ]
  }
};

/* --- Solar Planner game: typical ESTIMATES (edit freely) ---
   kwhPerM2 = average electricity use per m² of floor area per day
   floors   = number of floors (roof area = floor area ÷ floors)
   roofShare = share of the roof that can hold panels                */
SML.PLANNER = {
  panelW: 400, panelM2: 2.0, psh: 6.0, pr: 0.80,
  cleanKWhPerPanel: 0.02, waterLPerPanel: 1.0, horizonDays: 7, stormDust: 15,
  types: {
    house:     { label: "House",     icon: "🏠", kwhPerM2: 0.15, floors: 1, roofShare: 0.6, min: 80,  max: 600,  def: 250 },
    villa:     { label: "Villa",     icon: "🏡", kwhPerM2: 0.16, floors: 2, roofShare: 0.6, min: 200, max: 1500, def: 450 },
    apartment: { label: "Apartment", icon: "🏢", kwhPerM2: 0.13, floors: 4, roofShare: 0.5, min: 60,  max: 400,  def: 150 },
    office:    { label: "Office",    icon: "🏬", kwhPerM2: 0.25, floors: 2, roofShare: 0.6, min: 200, max: 5000, def: 800 }
  }
};
