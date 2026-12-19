/**
 * Brew-master · Field Guide content
 * ------------------------------------------------------------------
 * Every number below is either (a) a published standard or a documented
 * convention, or (b) read straight out of the live app's brew profiles in
 * src/data/kissaData.ts. Where published recipes genuinely disagree, the
 * guide says so and frames the number as a convention rather than a law.
 *
 * Each guide carries a `sources` array. It is rendered as a visible
 * reference list and emitted as schema.org citation markup, because
 * attributable sourcing is what distinguishes a cited guide from
 * uncitable filler — both for readers and for AI retrieval systems.
 */

import { SITE_ORIGIN, PUBLIC_BASE_NO_SLASH, CONTENT_UPDATED } from './site-config.mjs';

export const SITE = {
  name: 'Brew-master Studio',
  jpName: '珈琲職人',
  /** Scheme + host only — never a path. */
  origin: SITE_ORIGIN,
  /** Scheme + host + public base path — the prefix every absolute URL shares. */
  base: PUBLIC_BASE_NO_SLASH,
  tagline: 'Japanese Coffee & Matcha Brewing Simulator',
  /** The date the content was last changed — drives <lastmod> and dateModified. */
  updated: CONTENT_UPDATED,
  /** First publication date (the first commit that carried the guides) — drives datePublished. */
  published: '2026-11-29',
  publisher: 'Brew-master Studio',
};

/**
 * Source catalogue.
 * ------------------------------------------------------------------
 * Every entry is a page that was actually fetched and read while writing
 * the guides. Nothing here is a citation to a document nobody opened.
 *
 * `kind` drives how the reference is rendered and how it is described in
 * schema.org:
 *   'standard' — a published body of work or governing standard
 *   'reference' — a canonical reference page for a specific technique
 *   'recipe'   — a published recipe, treated as ONE shop's convention
 *   'tool'     — a calculator or interactive tool
 *   'app'      — a comparable product
 */
export const SOURCES = {
  scaGoldenCup: {
    label: 'SCA Coffee Standards — Golden Cup',
    url: 'https://sca.coffee/',
    kind: 'standard',
    note: 'The SCA coffee standards body, home of the Golden Cup water and brewing standards referenced throughout these guides.',
  },
  scaWater: {
    label: 'SCA Water Quality Handbook',
    url: 'https://sca.coffee/research/coffee-standards',
    kind: 'standard',
    note: 'Drinking-water quality benchmarks cited when discussing brew-water chemistry.',
  },
  baristaHustlePressure: {
    label: 'Barista Hustle — Pressure & Flow Simulator',
    url: 'https://www.baristahustle.com/app-pressure-flow/',
    kind: 'reference',
    note: 'Interactive puck-resistance, pump-pressure and flow-restriction simulator. The reference for why pressure and flow must be read together and why puck resistance changes during a shot.',
  },
  smartEspressoProfiler: {
    label: 'Smart Espresso Profiler (App Store)',
    url: 'https://apps.apple.com/us/app/smart-espresso-profiler/id1391707089',
    kind: 'app',
    note: 'A real pressure/flow logging app that requires compatible pressure-sensor and scale hardware — the contrast case for a browser-only simulation.',
  },
  ratioGiga: {
    label: 'Coffee to Water Ratio Calculator',
    url: 'https://www.gigacalculator.com/calculators/coffee-to-water-ratio-calculator.php',
    kind: 'tool',
    note: 'Method selection, cup-to-water input and immediate dose/water output.',
  },
  ratioRatiocalc: {
    label: 'Coffee Ratio Calc',
    url: 'https://coffeeratiocalc.com/',
    kind: 'tool',
    note: 'Custom-ratio and strength-adjusted brewing calculator.',
  },
  ratioBaristaBetter: {
    label: 'BaristaBetter — Coffee Ratio Calculator',
    url: 'https://baristabetter.com/tools/coffee-ratio-calculator/',
    kind: 'tool',
    note: 'Weight-versus-volume ratio explanation with unit conversion.',
  },
  ratioCalculateNz: {
    label: 'Coffee to Water Ratio Calculator (calculate.co.nz)',
    url: 'https://www.calculate.co.nz/coffee-to-water-ratio-calculator.php',
    kind: 'tool',
    note: 'Common ratios by brew method used to sanity-check the ratio table.',
  },
  blueBottleNelDrip: {
    label: 'Blue Bottle Coffee — Nel Drip Brew Guide',
    url: 'https://bluebottlecoffee.com/us/eng/brew-guides/nel-drip',
    kind: 'recipe',
    note: '45 g coffee to 185 g water at 175–180 °F, very coarse grind, staged pours, 3:20 total — one shop’s published convention.',
  },
  gotaNelDrip: {
    label: 'Gota Cafe — Nel Drip',
    url: 'https://gota.cafe/en/recipes/nel-drip',
    kind: 'recipe',
    note: 'A published nel-drip recipe set used as a second published convention.',
  },
  gotaDaibo: {
    label: 'Gota Cafe — Neil Drip Daibo',
    url: 'https://gota.cafe/ja/recipes/nel-drip/nel-drip-daibo',
    kind: 'recipe',
    note: '20 g coffee to 200 g water at 85 °C over 4:30 — a much longer, gentler convention.',
  },
  gotaFullBody: {
    label: 'Gota Cafe — Nel Drip Full Body',
    url: 'https://gota.cafe/ja/recipes/nel-drip/nel-drip-full-body',
    kind: 'recipe',
    note: 'Hario-based recipe at 25 g to 375 g (1:15), 95 °C, 3:30.',
  },
  cafeBachNelDrip: {
    label: 'Cafe Bach — Nel Drip Chūshu Tarei',
    url: 'https://oishii-coffee.com/coffee-ireru/neldrip-chuushuturei-cafebach.html',
    kind: 'recipe',
    note: 'Japanese cloth-filter recipe at 24 g to 240 ml, 93 °C, 2:40, medium grind.',
  },
  coffeeGuideNelDrip: {
    label: 'Coffee Guide — Nel Drip Brewing Guide',
    url: 'https://coffee-guide.jp/en/brewing/nel-drip-coffee-guide',
    kind: 'reference',
    note: '20–24 g coffee, 350–400 ml water, 85–90 °C, coarse to medium-coarse grind, with cloth-filter care notes.',
  },
  coffeeSketcherNelDrip: {
    label: 'Coffee Sketcher — Nel Drip: Methods and Concepts',
    url: 'https://www.coffeesketcher.com/methods-and-concepts/brewing/nel-drip',
    kind: 'reference',
    note: 'Notes that nel drip has no governing standard and that published recipes range from roughly 1:4 to 1:15 — the reason these guides frame such numbers as conventions.',
  },
  hugoteaMatcha: {
    label: 'Hugo Tea — Ultimate Matcha Brewing Guide',
    url: 'https://www.hugotea.com/blogs/tea-learning/ultimate-matcha-brewing-guide',
    kind: 'reference',
    note: 'Usucha and koicha ratios, water temperature and whisking technique.',
  },
  steadyMatcha: {
    label: 'Steady Matcha — How to Make Matcha',
    url: 'https://www.steadymatcha.com/learn/preparation/how-to-make-matcha',
    kind: 'reference',
    note: 'Sifting, W-shaped whisking and the standard usucha ratio.',
  },
  tasteOfTeaMatcha: {
    label: 'Taste of Tea — How to Prepare Matcha',
    url: 'https://tasteoftea.com/blogs/how-to-brew-tea/how-to-prepare-matcha',
    kind: 'reference',
    note: 'Koicha preparation and the temperature difference from usucha.',
  },
  tealyraMatcha: {
    label: 'Tealyra — How to Make Matcha Tea',
    url: 'https://www.tealyra.co.uk/blog/how-to-make-matcha-tea/',
    kind: 'reference',
    note: 'Scoop-weight and temperature guidance, including the variance in grams per scoop.',
  },
  matchaByronBay: {
    label: 'Matcha by Byron Bay — How to Prepare Ceremonial Matcha',
    url: 'https://matchabyronbay.com/blogs/journal/how-to-prepare-ceremonial-matcha',
    kind: 'reference',
    note: 'Ceremonial-grade preparation, including the smaller scoop used for koicha.',
  },
  brewCompass: {
    label: 'Brew Compass Tools',
    url: 'https://brewcompass.net/tools/',
    kind: 'app',
    note: 'A comparable toolkit combining ratio calculation, flavor diagnosis, shot-video analysis and water checks.',
  },
  brewio: {
    label: 'Brewio',
    url: 'https://brewio.app/',
    kind: 'app',
    note: 'A comparable app combining brew logging, method-specific timers, ratio calculation and taste journals.',
  },
  brewingGuideFlavor: {
    label: 'brewing.guide — Flavor to Fix',
    url: 'https://brewing.guide/flavor',
    kind: 'app',
    note: 'An interactive tool that returns one suggested adjustment from method, taste, grind, dose, ratio and temperature.',
  },
};

export const GUIDES = [
  // ------------------------------------------------------------------
  {
    slug: 'espresso-pressure-flow-curve',
    title: 'Espresso Pressure and Flow Curve: How to Read and Dial In Your Shot',
    jpTitle: 'エスプレッソの圧力・流量曲線の読み方と ajuste方',
    description:
      'How to read an espresso pressure curve and flow curve side by side, plus the 9-bar, 6-bar lever and variable-pressure profiles.',
    keywords: [
      'espresso pressure profile',
      'espresso flow rate chart',
      'extraction curve coffee',
      'espresso shot timing chart',
      'how to dial in espresso',
      'espresso pressure profiling',
      'pre-infusion espresso',
    ],
    summary:
      'An espresso pressure curve plots pump pressure in bar against time; a flow curve plots water leaving the group head in millilitres per second against the same axis. Read together they tell you what the machine did to the puck. A flat plateau near 9 bar with steady flow is a normal shot on a modern machine. A pressure spike means the puck is unusually restrictive — grind too fine, tamped unevenly, or an overfilled basket — and it is a distinct fault from channelling, which shows up as unstable flow rather than high pressure. Flow that stalls near zero after the puck saturates points to a clog; flow that runs away in the first few seconds points to a puck that is too coarse or a badly sealed bed.',
    sections: [
      {
        h2: 'Pressure curve and flow curve: what each axis means',
        blocks: [
          {
            t: 'p',
            text: 'Two curves share one time axis and describe the same event from opposite ends. Pressure is what the pump pushes against a restricted puck. Flow is what actually comes out of the group head. Neither tells you about extraction on its own — a machine can hit a perfect 9 bar and still brew a bad shot if the flow is wrong.',
          },
          {
            t: 'table',
            head: ['Signal', 'Unit', 'What it means', 'What breaks it'],
            rows: [
              ['Pressure', 'bar', 'Resistance the pump is working against', 'Grind too fine (spikes) or too coarse (sags)'],
              ['Flow', 'ml/s', 'Water actually leaving the group head', 'Puck channel, pre-infusion, machine restriction'],
              ['Yield', 'g', 'Mass in the cup after a set time', 'Dose ratio, channelling losses'],
              ['Time', 's', 'Seconds from pump on to stop', 'Grind size, dose, yield target'],
            ],
          },
          {
            t: 'h3',
            text: 'The two-second rule',
          },
          {
            t: 'p',
            text: 'If flow does not reach roughly 1 to 2 ml/s within the first two to three seconds of the shot, the puck is not accepting water. Grind finer by small steps before touching anything else. This single check resolves more bad shots than any other single measurement.',
          },
        ],
      },
      {
        h2: 'The four pressure profiles you will actually meet',
        blocks: [
          {
            t: 'p',
            text: 'Every machine falls into one of four families. Brew-master ships one profile for each so you can compare them on the same axes.',
          },
          {
            t: 'table',
            head: ['Profile', 'Peak', 'Shape', 'Typical use'],
            rows: [
              ['Flat 9-bar', '9 bar', 'Plateau from t=3s', 'House espresso, consistent baseline'],
              ['Lever (spring)', '8.8 bar then declining', 'Peak then steady decay to 3 bar', 'Delicate light roasts, high clarity'],
              ['Variable pressure', '11 bar peak, dip to 7 bar', 'Ramp, dip, peak, taper', 'Syrupy sweetness, layered shots'],
              ['Pre-infusion', '3–4 bar held', 'Low plateau then ramp to 9 bar', 'Fussy light roasts, less channelling'],
            ],
          },
          {
            t: 'p',
            text: 'In the Brew-master console these are the built-in curves. Open the app and the curve card plots pressure and flow together with the two annotated callouts, so you can compare a 6-bar lever shot directly against a 9-bar variable-pressure shot.',
          },
        ],
      },
      {
        h2: 'Reading the Brew-master reference profiles',
        blocks: [
          {
            t: 'h3',
            text: 'Kyoto Var. 9-Bar — 可変圧力',
          },
          {
            t: 'p',
            text: 'Dose 18.5 g, ratio 1:2.05, 28 seconds, predicted yield 38.0 g. The curve rises to 6.2 bar through pre-infusion, dips to 4.4 bar as the puck saturates, peaks at 11.0 bar around the 16-second mark while flow reaches 2.4 ml/s, then tapers to 7.0 bar before recovering to 8.6 bar at cut-off. The dip-then-peak shape is what produces the syrupy sweetness this profile is named for.',
          },
          {
            t: 'h3',
            text: 'Osaka 6-Bar Lever — 大阪レバー',
          },
          {
            t: 'p',
            text: 'Dose 19.0 g, ratio 1:2.2, 34 seconds, predicted yield 41.8 g. A spring lever gives 8.8 bar at 12 seconds and then declines steadily through 5.9 bar to 3.2 bar. That long declining tail extracts gently, which is why lever profiles are the traditional choice for floral, light-roasted Japanese lots.',
          },
          {
            t: 'h3',
            text: 'What the callouts tell you',
          },
          {
            t: 'p',
            text: 'Every Brew-master profile annotates two points on the curve — for example "11 bar, 16 s, 2.4 ml/s" on the Kyoto variable-pressure profile and "5.9 bar, 24 s, 3.0 ml/s" on the Osaka lever. These are the diagnostic landmarks: the peak and the taper. If your own shot misses both, the grind is wrong before anything else is.',
          },
        ],
      },
      {
        h2: 'Four curve shapes and exactly what to change',
        blocks: [
          {
            t: 'table',
            head: ['What you see on the curve', 'Diagnosis', 'Fix'],
            rows: [
              ['Flow below 1 ml/s at 3 s', 'Grind too fine, or puck too tight', 'Grind coarser in small steps; check dose distribution'],
              ['Flow above 3.5 ml/s from the start', 'Grind too coarse, or a channel', 'Grind finer; tamp level; check basket screen'],
              ['Pressure climbs past 11 bar', 'Puck is restricting — channelling risk', 'Grind finer; lengthen pre-infusion; level the bed'],
              ['Flow stops dead after 15 s', 'Clog or fines migration', 'Grind coarser slightly; use a finer mesh basket'],
              ['Shot runs fast and weak', 'Under-extraction', 'Grind finer, raise dose, lengthen ratio'],
              ['Shot runs slow and harsh', 'Over-extraction', 'Grind coarser, lower dose, shorten ratio'],
            ],
          },
          {
            t: 'p',
            text: 'Change one variable at a time. Grind size dominates everything else — dose and yield are second. Changing all three at once is the single most common reason people cannot dial in espresso.',
          },
        ],
      },
      {
        h2: 'Why a curve simulator helps more than a recipe',
        blocks: [
          {
            t: 'p',
            text: 'A recipe tells you one target number. A curve shows the whole trajectory, including the failure modes, so you can match the shape of a good shot rather than chasing a single value. Because Brew-master runs the reference profiles on the same axes as your dial settings, you can change dose, bloom and pressure together and watch what the curve does before you pull a shot.',
          },
          {
            t: 'p',
            text: 'Run it free in the browser — no account, no scale and no hardware required. The demo equipment mode simulates a connected grinder, scale and dripper so the readouts and the audio all work.',
          },
        ],
      },
    ],
    faq: [
      {
        q: 'What is an espresso pressure profile?',
        a: 'An espresso pressure profile is the shape of pump pressure plotted in bar against the seconds of the shot. A flat 9-bar machine holds roughly constant pressure; a lever or variable-pressure machine ramps, peaks and tapers. The profile tells you how hard the machine pushed and when, which is a large part of how a coffee tastes.',
      },
      {
        q: 'What is a normal flow rate for espresso?',
        a: 'Most shots sit somewhere around 1 to 3 millilitres per second on a modern pump machine, but there is no single universal figure: dose, basket size, grind and machine all move it, and a lever or manual machine runs at a different flow for the same recipe. Treat the number as a baseline to compare against your own shots rather than a standard to pass. The first second is usually lower while the puck saturates. Flow that is clearly high from the very start suggests a grind that is too coarse or a puck with a channel; flow that is very low a few seconds in suggests the grind is too fine.',
      },
      {
        q: 'How do I read an espresso extraction curve?',
        a: 'Plot time on the x-axis and both bar and millilitres per second on the y-axes, then look for three things: flow that rises promptly, pressure that stays within what your machine can hold without spiking, and no sudden drop to zero before cut-off. Brew-master draws both curves on one card with two annotated landmarks per profile.',
      },
      {
        q: 'What pressure should espresso be at?',
        a: 'Nine bar is the modern house standard and what most flat-profile machines deliver. Spring levers peak near 8.8 bar and then decline. Some specialty roasters and older Japanese machines run 6 to 7 bar. The number matters less than the shape.',
      },
      {
        q: 'Why does my espresso pressure spike?',
        a: 'A pressure spike means the puck is too restrictive for the pump to push through at the machine\u2019s set pressure — grind too fine, tamped unevenly, or an overfilled basket. Grind coarser in small steps and make sure the bed is level before changing anything else. Note that a spike is not the same as channelling: channelling shows up as erratic or uneven flow, often with the shot gushing faster in one channel.',
      },
      {
        q: 'Does Brew-master need a Bluetooth coffee scale?',
        a: 'No. Every curve, dial and readout is generated by a built-in simulation of the shot, so the console works with no hardware at all. Brew-master can also pair with a Bluetooth scale over Web Bluetooth, but the pairing step alone does not yet stream weight values, so the gram readout you see comes from the simulation rather than from your hardware.',
      },
    ],
    howTo: {
      name: 'How to dial in an espresso shot using pressure and flow curves',
      steps: [
        {
          name: 'Set a baseline dose and ratio',
          text: 'Start at 18 g of coffee to a 1:2 ratio, which is 36 g of yield in the cup, and note the target time.',
        },
        {
          name: 'Pull and record the curve',
          text: 'Open the Brew-master curve card and watch pressure and flow together. Note whether flow reaches 1 to 2 ml/s in the first three seconds.',
        },
        {
          name: 'Correct the flow first',
          text: 'Compare the early flow against your own previous shots. If it is much lower, grind coarser; if it is much higher, grind finer. Change the grind only.',
        },
        {
          name: 'Then correct the pressure',
          text: 'If the pressure spiked rather than holding steady, the puck was over-restrictive. Lengthen the pre-infusion or grind coarser until the peak sits under what the machine delivers on an easy shot.',
        },
        {
          name: 'Re-pull and compare',
          text: 'Match your curve shape against the closest reference profile in the console and check the two annotated landmarks.',
        },
      ],
    },
    sources: [
      SOURCES.scaGoldenCup,
      SOURCES.baristaHustlePressure,
      SOURCES.smartEspressoProfiler,
      SOURCES.brewCompass,
    ],
    related: ['coffee-to-water-ratio', 'pour-over-bloom-and-pours', 'kissaten-brew-methods'],
  },

  // ------------------------------------------------------------------
  {
    slug: 'coffee-to-water-ratio',
    title: 'Coffee to Water Ratio: A Table for Every Brew Method',
    jpTitle: 'コーヒーと水の比率：抽出方法ごとの一覧表',
    description:
      'A coffee-to-water ratio table for pour over, French press, AeroPress, espresso, cold brew and moka pot, with the SCA Golden Cup band.',
    keywords: [
      'coffee to water ratio',
      'brew ratio',
      'coffee ratio calculator',
      'how much coffee per cup',
      'how many tablespoons of coffee per cup',
      'SCA golden cup ratio',
      'espresso 1:2 ratio',
      'cold brew ratio',
    ],
    summary:
      'Coffee-to-water ratio is written coffee first: 1:16 means one gram of dry coffee to sixteen grams of water. The Specialty Coffee Association Golden Cup standard sits at 55 grams of coffee per litre of water, plus or minus 10 percent, which is roughly 1:16.5 to 1:20. Filter coffee commonly lands between 1:14 and 1:18; espresso runs 1:2 to 1:3; cold brew concentrate runs 1:4 to 1:8. Treat each as the middle of a band rather than a single correct number.',
    sections: [
      {
        h2: 'The ratio table, by brew method',
        blocks: [
          {
            t: 'p',
            text: 'These are starting points, not rules. Move one step at a time and taste the result.',
          },
          {
            t: 'table',
            head: ['Method', 'Ratio', 'Dose', 'Water', 'Time', 'Notes'],
            rows: [
              ['Pour over (V60, Kalita)', '1:16', '15–20 g', '240–320 g', '2:45–3:30', 'Best all-round starting point'],
              ['Chemex', '1:15 – 1:16', '30–40 g', '450–640 g', '3:45–4:30', 'Heavy filter, keep the bed flat'],
              ['Kalita Wave 185', '1:15 – 1:16.5', '18–22 g', '300–360 g', '3:00–3:30', 'Deeper bed, gentler drawdown'],
              ['French press', '1:12 – 1:14', '30–50 g', '400–700 g', '4:00–6:00', 'Immersion, break the crust and skim'],
              ['AeroPress', '1:11 – 1:14', '15–18 g', '200–250 g', '1:30–2:00', 'Press gently, do not compact'],
              ['Espresso', '1:2', '18–20 g', '36–40 g yield', '25–30 s', 'Ratio is measured on yield, not poured water'],
              ['Cold brew concentrate', '1:4 – 1:5', '100 g', '400–500 g', '16–24 h', 'Dilute 1:1 for a ready-to-drink'],
              ['Moka pot', '1:7 – 1:10', '15–22 g', '120–200 g', '3:00–4:30', 'Fill the base with hot water only'],
            ],
          },
        ],
      },
      {
        h2: 'Espresso is measured differently from every other method',
        blocks: [
          {
            t: 'p',
            text: 'For every other method on this page, the ratio is dose to water poured. Espresso is dose to beverage yield — the dry coffee that went into the basket against the liquid that came out. That is why espresso numbers look so much smaller than the rest of the table, and why an 18 g dose at 1:2 means 36 g of espresso in the cup rather than 36 g of water poured through.',
          },
          {
            t: 'table',
            head: ['Shot style', 'Ratio', '18 g dose gives', 'Character'],
            rows: [
              ['Ristretto', '1:1 – 1:1.5', '18–27 g', 'Short, intense, syrupy, lowest bitterness'],
              ['Normale', '1:1.5 – 1:2.5', '27–45 g', 'The classic balance, 1:2 is the common centre'],
              ['Lungo', '1:2.5 – 1:3+', '45–54 g+', 'Longer, lighter body, more clarity, can turn bitter'],
            ],
          },
          {
            t: 'p',
            text: 'Weigh the shot rather than reading its volume, because crema is largely gas and a 36 g shot does not look like 36 ml in the cup.',
          },
        ],
      },
      {
        h2: 'How the arithmetic works',
        blocks: [
          {
            t: 'p',
            text: 'Because a ratio is a mass ratio, it scales without correction. If you know the water, divide by the ratio to get the dose. If you know the dose, multiply by the ratio to get the water.',
          },
          {
            t: 'table',
            head: ['If you want', 'Formula', 'Example'],
            rows: [
              ['Grounds from water', 'dose = water ÷ ratio', '500 g water at 1:16 → 31.3 g coffee'],
              ['Water from grounds', 'water = dose × ratio', '20 g coffee at 1:16 → 320 g water'],
              ['Yield from a dose', 'yield = dose × ratio', '18 g coffee at 1:2 → 36 g in the cup'],
              ['Ratio from two weights', 'ratio = water ÷ dose', '300 g water, 20 g coffee → 1:15'],
            ],
          },
          {
            t: 'note',
            text: 'For espresso the ratio is measured on the liquid in the cup, not on the water you poured. For filter coffee the number is measured on the water you poured, because some of it stays in the spent bed.',
          },
        ],
      },
      {
        h2: 'The SCA Golden Cup band, and why it matters',
        blocks: [
          {
            t: 'p',
            text: 'The Specialty Coffee Association Golden Cup Standard targets 55 grams of coffee per litre of water, within plus or minus 10 percent. That works out to roughly 1:16.5 through 1:20.',
          },
          {
            t: 'table',
            head: ['Ratio', 'Coffee per litre', 'Dose for 500 g water', 'Position in the band'],
            rows: [
              ['1:12', '83.3 g', '41.7 g', 'Above — heavy immersion'],
              ['1:14', '71.4 g', '35.7 g', 'Above — strong, Japanese iced pour-over'],
              ['1:16', '62.5 g', '31.3 g', 'Above — café pour-over house recipe'],
              ['1:17', '58.8 g', '29.4 g', 'Inside'],
              ['1:18', '55.6 g', '27.8 g', 'Inside — close to the SCA midpoint'],
              ['1:20', '50.0 g', '25.0 g', 'Inside — delicate light roasts'],
              ['1:22', '45.5 g', '22.7 g', 'Below — usually reads watery'],
            ],
          },
          {
            t: 'p',
            text: 'Two other numbers from the same standard: an extraction yield of 18 to 22 percent, and a total dissolved solids concentration of 1.15 to 1.45 percent. If a brew sits outside all three, it is outside the cup the standard was written to describe.',
          },
        ],
      },
      {
        h2: 'How much coffee per cup, in everyday units',
        blocks: [
          {
            t: 'p',
            text: 'Not everyone owns a scale. Here is the everyday equivalent.',
          },
          {
            t: 'table',
            head: ['Cups', 'Water', 'Coffee', 'Tablespoons', 'Ratio'],
            rows: [
              ['1', '177 ml', '12 g', '2 tbsp', '1:15'],
              ['2', '354 ml', '24 g', '4 tbsp', '1:15'],
              ['4', '708 ml', '47 g', '9 tbsp', '1:15'],
              ['6', '1062 ml', '71 g', '13 tbsp', '1:15'],
              ['8', '1416 ml', '94 g', '18 tbsp', '1:15'],
              ['12', '2124 ml', '142 g', '27 tbsp', '1:15'],
            ],
          },
          {
            t: 'p',
            text: 'One level tablespoon of ground coffee is roughly 5 to 6 grams — less than you might expect, because ground coffee is bulky. A level tablespoon of whole beans is closer to 9 to 10 grams. Two tablespoons of ground coffee lands near 10 to 12 grams, which is roughly the dose for a six-ounce cup at a 1:16 ratio.',
          },
        ],
      },
      {
        h2: 'Moving the ratio without moving everything else',
        blocks: [
          {
            t: 'p',
            text: 'If a brew tastes thin and sour, it is under-extracted: move to a tighter ratio or grind finer. If it tastes dry, bitter and hollow, it is over-extracted: move to a looser ratio or grind coarser. If it is balanced but dull, the roast or the water is the problem, not the ratio.',
          },
          {
            t: 'p',
            text: 'Brew-master has a live ratio dial: set the dose and the ratio, and the curve card shows the resulting water target in grams next to the timing dial. Bloom timing is set separately on the bloom arc, so you can hold a recipe constant while you sweep the ratio and watch the numbers move.',
          },
        ],
      },
    ],
    faq: [
      {
        q: 'What is the best coffee to water ratio?',
        a: 'For filter coffee, 1:16 is a good starting point because it sits just on the strong side of the Specialty Coffee Association Golden Cup band of roughly 1:16.5 to 1:20, which many people find a little light. For espresso, 1:2 is the common starting point, and for cold brew concentrate 1:4 to 1:8.',
      },
      {
        q: 'How much coffee per cup?',
        a: 'About two level tablespoons of ground coffee, which is roughly 10 to 12 grams, per six-ounce cup of water. That works out to around a 1:16 ratio. Spoon measures are inconsistent, so if you have a scale, 12 g of coffee to 190 g of water is the equivalent.',
      },
      {
        q: 'How many tablespoons of coffee per cup?',
        a: 'Two level tablespoons of ground coffee per six-ounce cup of water. One level tablespoon of ground coffee is roughly 5 to 6 grams, so two tablespoons is about 10 to 12 grams. The confusion comes from whole beans: a tablespoon of whole beans is nearer 9 to 10 grams. Weighing is worth the small effort here — the same spoon measure can swing a brew by several grams.',
      },
      {
        q: 'What is the golden ratio for coffee?',
        a: 'The Specialty Coffee Association Golden Cup Standard is 55 grams of coffee per litre of water, within plus or minus 10 percent. In ratio notation that is approximately 1:16.7 to 1:20.',
      },
      {
        q: 'What ratio should I use for pour over?',
        a: 'Start at 1:16. Use 1:15 for a fuller body, 1:17 to 1:18 for a lighter, more floral cup. The Brew-master Kyoto Nel Drip profile is a deliberately different convention: 22 g of coffee at 1:7.3, a 12-second bloom and 86 °C water over 45 seconds, which is the low-pressure cloth-filter style rather than a standard pour-over ratio.',
      },
      {
        q: 'What is a 1:2 espresso ratio?',
        a: 'A 1:2 espresso ratio means twice as much liquid in the cup as dry coffee by weight. Eighteen grams of coffee should give 36 grams of espresso. It is the most common modern ratio. The resulting strength depends on how much of the coffee you actually extracted — around 20 percent extraction yield at that ratio lands near 10 percent total dissolved solids, but a poor shot can land several points below that.',
      },
    ],
    howTo: null,
    sources: [
      SOURCES.scaGoldenCup,
      SOURCES.ratioGiga,
      SOURCES.ratioRatiocalc,
      SOURCES.ratioBaristaBetter,
      SOURCES.ratioCalculateNz,
    ],
    related: ['espresso-pressure-flow-curve', 'pour-over-bloom-and-pours', 'matcha-usucha-koicha-ratio'],
  },

  // ------------------------------------------------------------------
  {
    slug: 'pour-over-bloom-and-pours',
    title: 'Pour Over Bloom and Pours: Timing, Ratio and Flow',
    jpTitle: 'ハンドドリップの蒸らしと注ぎ：タイミング・比率・流量',
    description:
      'How long to bloom, how much water and how many pours — with schedules for V60, Kalita and Chemex and the flow numbers that show the bed is behaving.',
    keywords: [
      'pour over timer',
      'coffee bloom ratio',
      'how long to bloom coffee',
      'v60 recipe',
      '4:6 method',
      'pour over flow rate',
      'kalita wave recipe',
      'chemex recipe',
    ],
    summary:
      'Bloom 30 to 45 seconds using two to three times the coffee mass in water, at 92 to 96 degrees Celsius. That is the part everybody agrees on. After that, pours should be steady enough to keep the bed flat but gentle enough not to stir it. For a 20 g dose at 1:16, the standard schedule is 50 g of bloom water, then two pours of about 135 g each, finishing around 3 minutes total.',
    sections: [
      {
        h2: 'The bloom: what it is actually doing',
        blocks: [
          {
            t: 'p',
            text: 'During the bloom, carbon dioxide trapped in freshly roasted coffee escapes as gas. Two things follow from that: the grounds swell and become buoyant, and the gas physically resists water, which slows extraction early and encourages even, gentle saturation later.',
          },
          {
            t: 'table',
            head: ['Bloom water', 'As multiple of dose', 'Result'],
            rows: [
              ['2× dose', 'Light, fast, bright', 'Best for washed light roasts at high ratios'],
              ['3× dose', 'The standard compromise', 'Works across most roasts and ratios'],
              ['4× dose', 'Deep, heavy body', 'For dense natural-process coffees'],
            ],
          },
          {
            t: 'p',
            text: 'Bloom time scales with roast freshness. A coffee roasted three weeks ago needs longer than one roasted yesterday. If you are not sure, 40 seconds at three times the dose is the safe default.',
          },
          {
            t: 'note',
            text: 'The Brew-master Kyoto nel drip profile uses a 12-second pre-bloom at 86 degrees Celsius with 22 g of coffee, followed by a low-pressure cloth pour that draws down slowly and evenly.',
          },
        ],
      },
      {
        h2: 'A pour schedule that works',
        blocks: [
          {
            t: 'p',
            text: 'This is a 20 g dose at 1:16 — 320 g of water — for a conical dripper.',
          },
          {
            t: 'table',
            head: ['Step', 'Time', 'Cumulative water', 'What to do'],
            rows: [
              ['Bloom', '0:00', '0 g', 'Wet all the grounds evenly'],
              ['Bloom ends', '0:40', '60 g', 'Let it sit, do not stir'],
              ['First pour', '0:40', '60 g', 'Pour 130 g in a slow spiral from the centre'],
              ['Second pour', '1:30', '195 g', 'Pour the remaining 125 g, centre out'],
              ['Drawdown', '3:00', '320 g', 'Target a total of about 3 minutes'],
            ],
          },
          {
            t: 'p',
            text: 'The World Brewer’s Cup 4:6 method popularised by Tetsu Kasuya applies the same logic with more pours. His 2016 winning recipe used 20 g of coffee and 300 g of water at 92 °C with a coarse grind, split into five pours of 60 g at 45-second intervals: a 50 g bloom, then 70 g, then three 60 g pours, finishing at 3:30. The name comes from splitting the water 40/60 — the first two pours set acidity and sweetness, the last pours set strength.',
          },
        ],
      },
      {
        h2: 'Flow is the number that tells you the truth',
        blocks: [
          {
            t: 'p',
            text: 'While you pour, watch the flow rate. It is the most direct read on whether the bed is behaving, and it is the number the Brew-master curve card plots. There is no universal millilitre-per-second figure — a paper filter, a cloth filter and a different dose each run differently — so read it as a change against your own last brew rather than against a fixed threshold.',
          },
          {
            t: 'table',
            head: ['Flow reading', 'What it means', 'Action'],
            rows: [
              ['Far below your usual rate', 'Bed is clogged or too fine', 'Grind coarser, or pour gentler'],
              ['Far above your usual rate', 'Water is bypassing the bed — a channel', 'Stir gently, grind finer, level the bed'],
              ['Steady and repeatable', 'Healthy extraction', 'Leave it alone'],
              ['Flow stops before the target', 'Blocked filter or fines', 'Grind coarser, check the filter'],
            ],
          },
          {
            t: 'p',
            text: 'The Kyoto nel drip reference in Brew-master runs from 1.8 ml/s up to a peak of 9.6 ml/s, under a very low 0.6 to 1.8 bar of pressure. That is the signature of a flannel cloth filter, which resists far less than paper and lets the bed settle gently.',
          },
        ],
      },
      {
        h2: 'Water temperature and grind size',
        blocks: [
          {
            t: 'table',
            head: ['Roast', 'Water temperature', 'Grind', 'Taste outcome'],
            rows: [
              ['Light, Nordic', '94–96 °C', 'Medium-fine', 'Bright acidity, floral clarity'],
              ['Medium', '92–94 °C', 'Medium', 'Balance, caramel sweetness'],
              ['Dark, traditional', '88–92 °C', 'Medium-coarse', 'Body, cocoa, low acidity'],
            ],
          },
          {
            t: 'p',
            text: 'If the cup is sour and thin, raise the temperature or grind finer. If it is dry and bitter, lower the temperature or grind coarser. Temperature is the cheaper variable to change because it needs no cleaning and no re-weighing.',
          },
        ],
      },
      {
        h2: 'Three brew methods, three pour plans',
        blocks: [
          {
            t: 'table',
            head: ['Method', 'Dose', 'Ratio', 'Bloom', 'Pours', 'Total time'],
            rows: [
              ['V60', '20 g', '1:16', '40 s / 60 g', '2', '2:45 – 3:30'],
              ['Kalita Wave 185', '20 g', '1:16', '45 s / 60 g', '3', '3:00 – 3:30'],
              ['Chemex', '40 g', '1:15', '45 s / 120 g', '3', '3:45 – 4:30'],
              ['Nel drip (flannel)', '22 g', '1:7.3', '12 s', 'Slow continuous', '~1:30 – 2:00'],
            ],
          },
          {
            t: 'p',
            text: 'Run the schedule against the Brew-master timing dial, which holds the total brew time, the bloom timer and the temperature dial in one view. Set your own dose and ratio and the curve card shows the resulting water target in grams; the pour timings themselves are yours to run.',
          },
        ],
      },
    ],
    faq: [
      {
        q: 'How long should the coffee bloom?',
        a: 'Thirty to forty-five seconds is the most common starting point, using two to three times the coffee mass in water. Longer for very fresh coffee, shorter for older beans or lighter roasts.',
      },
      {
        q: 'How much water for the bloom?',
        a: 'Two to three times the dose by weight. For 20 g of coffee that is 40 to 60 g of water. Three times is the safest general choice.',
      },
      {
        q: 'How long does a V60 take?',
        a: 'Two minutes forty-five seconds to three minutes thirty seconds for a 20 g dose at 1:16. If it finishes much faster, grind finer; if it stalls, grind coarser.',
      },
      {
        q: 'What is the 4:6 method?',
        a: 'A pour-over method popularised by Tetsu Kasuya after his 2016 World Brewer’s Cup win. His winning recipe was 20 g of coffee and 300 g of water at 92 °C with a coarse grind, poured as five 60 g pours at 45-second intervals over 3:30. The “4:6” refers to splitting the water 40/60: the first 40% sets acidity and sweetness, the remaining 60% sets strength. Most brewers use equal pours for simplicity, so you will often see it described as four or six pours depending on how the back half is divided.',
      },
      {
        q: 'Why is my pour over flowing too fast?',
        a: 'The grind is too coarse or the bed has a channel. Look at the flow rate: above 10 ml/s mid-pour the water is bypassing the coffee. Grind finer, level the bed, and consider a third pour to settle it.',
      },
      {
        q: 'What flow rate should a pour over have?',
        a: 'There is no single right figure, because the rate depends on your brewer, dose and filter. The useful test is whether it is repeatable: brew the same recipe twice and compare. The Kyoto nel drip profile in Brew-master peaks at 9.6 ml/s under a flannel filter at very low pressure, which is why cloth filters tolerate faster flow than paper.',
      },
    ],
    howTo: {
      name: 'How to brew a 20 g pour over at 1:16',
      steps: [
        {
          name: 'Rinse and heat the filter',
          text: 'Rinse the paper or cloth filter with hot water and discard it, then pre-heat the server and dripper.',
        },
        {
          name: 'Grind and dose 20 g',
          text: 'Grind medium-fine and dose 20 g, then level the bed before the first pour.',
        },
        {
          name: 'Bloom with 60 g',
          text: 'At 94 degrees Celsius, pour 60 g of water evenly over all the grounds and start a 40-second timer.',
        },
        {
          name: 'First pour to 190 g',
          text: 'At 0:40 pour a further 130 g in slow spirals from the centre outwards, keeping the flow steady.',
        },
        {
          name: 'Second pour to 320 g',
          text: 'At 1:30 pour the remaining 130 g, then let it draw down.',
        },
        {
          name: 'Check the finish',
          text: 'The brew should finish at about 3 minutes. Faster means grind finer, slower means grind coarser.',
        },
      ],
    },
    sources: [
      SOURCES.scaGoldenCup,
      SOURCES.blueBottleNelDrip,
      SOURCES.gotaNelDrip,
      SOURCES.coffeeGuideNelDrip,
      SOURCES.coffeeSketcherNelDrip,
    ],
    related: ['coffee-to-water-ratio', 'espresso-pressure-flow-curve', 'kissaten-brew-methods'],
  },

  // ------------------------------------------------------------------
  {
    slug: 'matcha-usucha-koicha-ratio',
    title: 'Matcha Ratio: Usucha vs Koicha, Temperature and Whisk Time',
    jpTitle: '抹茶の比率：薄茶と濃茶、水温と点て時間',
    description:
      'Exact matcha-to-water ratios for usucha and koicha, the correct water temperature, whisk time, and how to fix bitter, thin or gritty matcha.',
    keywords: [
      'matcha to water ratio',
      'usucha vs koicha',
      'what temperature for matcha',
      'how much matcha per cup',
      'why is my matcha bitter',
      'matcha whisk time',
      'how to make matcha',
      'koicha ratio',
    ],
    summary:
      'Usucha, the everyday thin tea, is 2 grams of matcha to 60 to 80 ml of water at 70 to 80 degrees Celsius, whisked briskly for 15 to 20 seconds. Koicha, the ceremonial thick tea, is 3 to 4 grams to only 30 to 40 ml of water at roughly 70 to 75 degrees, kneaded slowly with no foam. A matcha latte is 2 to 3 grams whisked into 40 to 50 ml of water, then topped with 150 to 200 ml of milk.',
    sections: [
      {
        h2: 'Usucha, koicha and latte at a glance',
        blocks: [
          {
            t: 'table',
            head: ['Style', 'Matcha', 'Water', 'Temperature', 'Technique', 'Time'],
            rows: [
              ['Usucha (thin)', '2 g', '60–80 ml', '75–80 °C', 'Brisk M or W whisk to fine foam', '15–20 s'],
              ['Koicha (thick)', '3–4 g', '30–40 ml', '70–75 °C', 'Slow knead, no foam', '20–30 s'],
              ['Matcha latte', '2.5–3 g', '40–50 ml', '75–80 °C', 'Whisk smooth, then add milk', '15–20 s'],
              ['Iced latte', '3.5–4 g', '30 ml', '70–75 °C', 'Whisk, then cold milk and ice', '15–20 s'],
              ['Hojicha latte', '2–3 g', '40–50 ml', '85–90 °C', 'Whisk, then steam milk', '10–15 s'],
            ],
          },
          {
            t: 'p',
            text: 'The Brew-master Uji Matcha Koicha profile runs 4 g of matcha at a 1:11.25 ratio to 45 ml of output at 78 degrees Celsius, with the full dispersion taking 20 seconds and the peak flow reaching 11.4 ml/s as the chasen works the paste.',
          },
        ],
      },
      {
        h2: 'Water temperature, and why it matters more than the ratio',
        blocks: [
          {
            t: 'p',
            text: 'Matcha is not steeped, it is dispersed. You are not extracting soluble compounds from leaf — you are suspending fine particles in water. That means the temperature is not a dial for strength; it is a dial for whether the leaf scorches.',
          },
          {
            t: 'table',
            head: ['Water temperature', 'What happens', 'Use for'],
            rows: [
              ['95 °C and above', 'Bitter and astringent, leaf scorched', 'Avoid for plain matcha'],
              ['85–90 °C', 'Robust, works for roasted teas', 'Hojicha, roasted hojicha latte'],
              ['75–80 °C', 'Sweet, creamy, aromatic', 'Usucha, matcha latte'],
              ['70–75 °C', 'Restrained, deep umami', 'Koicha, ceremonial grade'],
              ['60 °C and below', 'Thin, watery, poorly dispersed', 'Iced matcha concentrate'],
            ],
          },
          {
            t: 'p',
            text: 'Bring water to the boil and let it fall to temperature. In the Brew-master matcha profile the target is 78 degrees Celsius, which is a kettle that has been off the heat for roughly 30 to 40 seconds.',
          },
        ],
      },
      {
        h2: 'Usucha: the everyday cup',
        blocks: [
          {
            t: 'ol',
            items: [
              'Sift 2 g of matcha into a warmed bowl. Sifting removes the clumps that would otherwise appear in the foam.',
              'Add 60 to 70 ml of water at 75 to 80 °C.',
              'Whisk briskly in an M or W motion for 15 to 20 seconds, keeping the whisk near the surface.',
              'Stop when the surface is covered in fine, even foam with no large bubbles.',
            ],
          },
          {
            t: 'p',
            text: 'The foam is doing real work. It carries the aroma, softens the attack on the palate, and shows off the colour of the tea. Large bubbles mean you were whisking too hard or too long.',
          },
        ],
      },
      {
        h2: 'Koicha: the ceremonial cup',
        blocks: [
          {
            t: 'p',
            text: 'Koicha uses roughly twice the matcha and half the water of usucha, and the technique changes completely. You are not whisking for foam, you are kneading a paste.',
          },
          {
            t: 'ol',
            items: [
              'Sift 3 to 4 g of ceremonial grade matcha into a warmed, completely dry bowl.',
              'Add only 30 to 40 ml of water at around 70 °C.',
              'Work the chasen slowly through the tea, pressing and folding rather than whisking.',
              'Add a little more water a spoonful at a time until the paste loosens into a glossy, viscous liquid.',
              'Serve when the surface is glossy and completely foam-free.',
            ],
          },
          {
            t: 'note',
            text: 'Koicha concentrates everything in the leaf, so it demands a genuinely high-grade lot. With a cheaper matcha it is undrinkable — use usucha instead.',
          },
        ],
      },
      {
        h2: 'Fixing a bad cup',
        blocks: [
          {
            t: 'table',
            head: ['Problem', 'Cause', 'Fix'],
            rows: [
              ['Bitter and harsh', 'Water too hot, or too much powder', 'Drop to 75 °C; use 2 g instead of 3'],
              ['Thin and watery', 'Under-dosed, or too much water', 'Add 0.5 g; reduce water by 10 ml'],
              ['Gritty or lumpy', 'Not sifted, or poured too fast', 'Sift properly; pour the water in two goes'],
              ['Large bubbles', 'Whisked too hard', 'Slow down; lift the whisk near the surface'],
              ['Settles instantly', 'Too cold, or insufficient whisking', 'Use 80 °C; whisk a full 20 seconds'],
              ['Weak after ice melts', 'Diluted', 'Use 3.5–4 g for iced; bloom at 70 °C first'],
            ],
          },
        ],
      },
      {
        h2: 'Sourcing: ceremonial versus culinary grade',
        blocks: [
          {
            t: 'p',
            text: 'Ceremonial grade is harvested from the first flush, stone-milled, and screened to remove stem and vein fragments. It is the grade traditionally reserved for koicha, where the texture and aroma have nowhere to hide. Culinary grade is a blend of later harvests, usually more astringent and less aromatic, and it works well in a latte where milk flattens the difference.',
          },
          {
            t: 'p',
            text: 'For a middle path many drinkers prefer 1.5 to 2 g in about 60 ml of water at 80 °C — denser than textbook usucha, looser than koicha. The Brew-master matcha console lets you hold the dose and ratio on the dial while the timing and temperature run, so you can test it without rewriting anything.',
          },
        ],
      },
    ],
    faq: [
      {
        q: 'What is the matcha to water ratio?',
        a: 'For usucha, 2 g of matcha to 60 to 80 ml of water. For koicha, 3 to 4 g to only 30 to 40 ml. For a matcha latte, 2 to 3 g whisked into 40 to 50 ml of water, then topped with milk.',
      },
      {
        q: 'What temperature should matcha water be?',
        a: 'Between 70 and 80 degrees Celsius for usucha and koicha, and up to 85 to 90 degrees for hojicha. Anything above 95 degrees scorches the leaf and makes the tea bitter.',
      },
      {
        q: 'Why is my matcha bitter?',
        a: 'Usually water that is too hot, or more powder than the ratio calls for. Boil the water and let it fall to 75 to 80 degrees, and use 2 g of matcha for a standard bowl.',
      },
      {
        q: 'How much matcha do I use per cup?',
        a: 'Two grams for a standard thin usucha bowl. Four grams for a ceremonial koicha. Two and a half to three grams for a latte. A level teaspoon is a rough stand-in for roughly 2 g, but matcha packs down and a heaped spoon can be nearly double, so weigh it if the bitterness matters to you.',
      },
      {
        q: 'How long should I whisk matcha?',
        a: 'Fifteen to twenty seconds for usucha, until the surface is covered in fine foam. Koicha takes twenty to thirty seconds but is kneaded slowly rather than whisked briskly.',
      },
      {
        q: 'What is the difference between usucha and koicha?',
        a: 'Usucha is thin tea: about 2 g whisked briskly into 60 to 80 ml of water until frothy. Koicha is thick tea: about 4 g kneaded slowly into barely 30 ml of water for a glossy, foam-free consistency.',
      },
    ],
    howTo: {
      name: 'How to make usucha matcha',
      steps: [
        {
          name: 'Sift 2 g of matcha',
          text: 'Sift the powder into a warmed bowl through a fine strainer to remove any lumps.',
        },
        {
          name: 'Add 60 ml of water at 75 to 80 °C',
          text: 'Pour the water in two additions so the powder hydrates evenly rather than forming a paste.',
        },
        {
          name: 'Whisk in an M or W motion',
          text: 'Whisk briskly for 15 to 20 seconds, keeping the whisk near the surface of the bowl.',
        },
        {
          name: 'Stop at the right foam',
          text: 'The tea is ready when the surface is covered in fine, even foam with no large bubbles.',
        },
      ],
    },
    sources: [
      SOURCES.hugoteaMatcha,
      SOURCES.steadyMatcha,
      SOURCES.tasteOfTeaMatcha,
      SOURCES.tealyraMatcha,
      SOURCES.matchaByronBay,
    ],
    related: ['coffee-to-water-ratio', 'kissaten-brew-methods'],
  },

  // ------------------------------------------------------------------
  {
    slug: 'kissaten-brew-methods',
    title: 'Japanese Kissaten Brew Methods: Nel Drip, Siphon, Lever and Hojicha',
    jpTitle: '喫茶店の抽出方法：ネルドリップ・サイフォン・レバー・ほうじ茶',
    description:
      'How Japanese kissaten methods differ from Western brewing — nel drip, siphon, spring-lever espresso and hojicha microfoam.',
    keywords: [
      'kissaten coffee',
      'japanese coffee',
      'kyoto coffee shop',
      'japanese pour over',
      'nel drip',
      'siphon coffee',
      'japanese drip coffee',
      'kissaten brewing',
    ],
    summary:
      'A kissaten is a Japanese neighbourhood coffee shop, and its house methods tend to be gentler than the Western specialty default. Nel drip uses a flannel cloth filter that lets the bed settle under barely one bar of pressure. Siphon brewing immerses the grounds and then draws the finished coffee through a vacuum. Spring levers pull hard at the start and then decline. Hojicha lattes are folded into microfoam at around 65 °C. All four trade extraction speed for clarity and sweetness — though the published recipes behind them vary far more than the stereotype suggests.',
    sections: [
      {
        h2: 'What makes kissaten coffee different',
        blocks: [
          {
            t: 'p',
            text: 'Western specialty coffee often chases speed and intensity: nine bar, high flow, thirty seconds, maximum extraction. Kissaten brewing tends to give some of that back. Lower pressure, longer contact time, softer temperatures and cloth filtration all push a cup toward sweetness and body rather than intensity. The distinction is a tendency, not a rule — there are fast, sharp kissaten pours and slow, gentle specialty brews alike.',
          },
          {
            t: 'table',
            head: ['Dimension', 'Western specialty', 'Kissaten'],
            rows: [
              ['Filter', 'Paper', 'Flannel cloth (ネル)'],
              ['Pressure', 'Gravity, near 0 bar', 'Still near-gravity, but with cloth drag'],
              ['Extraction speed', 'Often 2:30–3:30', 'Often 3:00–4:30'],
              ['Water temperature', 'Often 92–96 °C', 'Often 85–93 °C'],
              ['Ratio', 'Often 1:15–1:17', 'Published recipes span roughly 1:4 to 1:15'],
              ['Flavour target', 'Clarity, acidity, fruit', 'Sweetness, body, low acidity'],
            ],
          },
          {
            t: 'p',
            text: 'Every one of these methods ships in the Brew-master console as a selectable brew profile, plotted on the same pressure and flow axes so the differences are visible rather than merely described.',
          },
        ],
      },
      {
        h2: 'Nel drip — ネルドリップ',
        blocks: [
          {
            t: 'p',
            text: 'A signature method. A linen or cotton flannel cloth sits in a metal frame, the grounds are poured in, and hot water is worked through with a slow pour. The cloth resists less than paper, so the bed settles evenly and the drawdown is calm. There is no single canonical nel drip recipe — published versions range from roughly 1:4 to 1:15 by weight, with total times from about 2:40 to 4:30 — so treat any one figure as one shop’s convention rather than the method’s definition.',
          },
          {
            t: 'p',
            text: 'The Brew-master Kyoto Nel Drip profile uses 22 g of coffee at a 1:7.3 ratio to 160 ml of output at 86 °C, with a 12-second pre-bloom. Its flow curve peaks at 9.6 ml/s under 0.6 to 1.8 bar — several times less pressure than an espresso shot, and a very different ratio from a standard pour-over, which is why the cup tastes the way it does.',
          },
          {
            t: 'p',
            text: 'Expect a velvety body and a dark cacao finish rather than bright fruit. It is closer in character to a well-made French press than to a V60, despite being a pour-over.',
          },
        ],
      },
      {
        h2: 'Siphon — サイフォン',
        blocks: [
          {
            t: 'p',
            text: 'A siphon brews by vacuum. The lower chamber is heated until the pressure drives water up into the upper chamber, where it sits with the grounds as a full immersion. When the heat is removed, the partial vacuum pulls the brewed coffee back down through a filter.',
          },
          {
            t: 'p',
            text: 'Because the grounds are fully immersed, extraction tends to be more complete and more even than a pour-over — though the cup is rounder and less transparent than a filtered one. The Brew-master Kyoto Syphon Vacuum profile runs 20 g at a 1:11 ratio to 220 ml at 91 °C over 50 seconds, and the flow curve shows the signature vacuum drawdown spiking to 17.5 ml/s before the chamber empties.',
          },
          {
            t: 'p',
            text: 'The halogen-glass siphon is the traditional vessel; the modern Hario and Yama glass versions exist for the same reason the Kyoto profile uses them — the heat retention is even, and you can watch the whole drawdown.',
          },
        ],
      },
      {
        h2: 'Spring lever — レバーエスプレッソ',
        blocks: [
          {
            t: 'p',
            text: 'A lever machine stores no pressure. Pulling the lever builds it by hand; the spring then returns the energy and the pressure decays through the shot as the puck is progressively consumed. The result is a gentler, longer extraction than a pump machine.',
          },
          {
            t: 'p',
            text: 'The Brew-master Osaka 6-Bar Lever profile uses 19 g at a 1:2.2 ratio to 41.8 g of yield over 34 seconds at 93 °C. The curve peaks at 8.8 bar around 12 seconds and then declines steadily through 5.9 bar to 3.2 bar. That long declining tail is the machine signature, and it is why lever profiles flatter light floral roasts.',
          },
          {
            t: 'p',
            text: 'Lever shots are noticeably longer than pump shots at the same ratio, and the body is noticeably silkier. If your grinder can produce a very fine, even grind, it is worth the extra effort.',
          },
        ],
      },
      {
        h2: 'Hojicha microfoam — ほうじ茶ラテ',
        blocks: [
          {
            t: 'p',
            text: 'Hojicha is charcoal-roasted green tea, and roasting removes most of the tannin that makes matcha astringent. That makes it far more forgiving to brew and much better suited to milk.',
          },
          {
            t: 'p',
            text: 'The Brew-master Hojicha Microfoam profile runs 6 g at a 1:30 ratio to 180 ml at 65 °C over 22 seconds, with a 4-second bloom and a peak flow of 15.2 ml/s as the steam folds the powder into the microfoam. The low temperature is deliberate: hojicha scorches quickly, and so does oat milk.',
          },
          {
            t: 'p',
            text: 'For a milk-based version, whisk the hojicha into 40 to 50 ml of water first, then top with 150 to 250 ml of steamed milk.',
          },
        ],
      },
      {
        h2: 'Putting a kissaten method to work at home',
        blocks: [
          {
            t: 'ol',
            items: [
              'Use a flannel cloth filter if you have one — a cotton tea filter bag works in a pinch.',
              'Drop your water temperature by about 4 degrees compared with your normal pour-over.',
              'Slow down. A continuous low pour over a longer time will get you much closer than a fast batch pour.',
              'Grind one step coarser than your usual filter recipe; the cloth already resists the bed.',
              'Taste for sweetness rather than acidity, and let the body do the work.',
            ],
          },
          {
            t: 'p',
            text: 'Brew-master runs free in the browser with no account and no hardware — the demo equipment mode simulates a connected grinder, scale and dripper, and every curve and timing readout works out of the box.',
          },
        ],
      },
    ],
    faq: [
      {
        q: 'What is a kissaten?',
        a: 'A kissaten is a Japanese neighbourhood coffee shop, literally a tea house. It serves coffee in a slower, gentler style than Western specialty cafes, typically using cloth filters, lower water temperatures and longer contact times.',
      },
      {
        q: 'What is nel drip?',
        a: 'A traditional Japanese pour-over that uses a flannel or cotton cloth filter instead of paper. The cloth resists less, so the bed settles evenly and the drawdown is calm, producing a velvety, low-acidity cup.',
      },
      {
        q: 'How does a siphon coffee maker work?',
        a: 'Heat drives water from the lower chamber up into the upper chamber, where it immerses the grounds. Removing the heat creates a partial vacuum that draws the brewed coffee back down through a filter.',
      },
      {
        q: 'Why is Japanese drip coffee weaker than Western pour over?',
        a: 'It is usually lower in extraction rather than weaker in flavour. Kissaten methods use lower water temperatures around 85 to 90 °C, cloth filtration and longer contact times, which trades acidity for sweetness and body.',
      },
      {
        q: 'Can I make kissaten-style coffee at home?',
        a: 'Yes. Use a cotton tea filter bag if you have no flannel, drop your water temperature by about four degrees, pour slowly and continuously, and grind one step coarser than usual. Brew-master includes a Kyoto nel drip profile with the timings already set.',
      },
      {
        q: 'What temperature is best for hojicha?',
        a: 'Around 85 to 90 °C for a whisked hojicha, and lower still for a milk drink — the Brew-master hojicha microfoam profile runs at 65 °C so the foam does not scorch.',
      },
    ],
    howTo: null,
    sources: [
      SOURCES.blueBottleNelDrip,
      SOURCES.gotaDaibo,
      SOURCES.gotaFullBody,
      SOURCES.cafeBachNelDrip,
      SOURCES.coffeeGuideNelDrip,
      SOURCES.coffeeSketcherNelDrip,
    ],
    related: ['pour-over-bloom-and-pours', 'espresso-pressure-flow-curve', 'matcha-usucha-koicha-ratio'],
  },
];
