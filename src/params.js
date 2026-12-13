// Die eine Tabelle für alle Regler und Haken im Menü.
// Daraus entstehen: Menüzeilen, Beschriftungen, Reset, Presets (Browser-Speicher
// und Datei), Preset-Überblendung und MIDI-Zuordnung.
//
//   id     Kennung des Eingabefelds, zugleich der Name in der Preset-Datei
//   ls     Name im Browser-Speicher (localStorage)
//   value  Startwert          reset  Wert beim Reset-Knopf (fehlt = Reset lässt ihn in Ruhe)
//   label  Beschriftung rechts neben dem Regler, bekommt den aktuellen Wert
//   zero   Klick auf die Beschriftung stellt den Regler auf 0
//   half   Haken teilt sich die Zeile mit dem nächsten
//   preset false = gehört nicht in Presets
//   menuMax kleiner als max = die Werte darüber bietet das Menü nicht an (Travel: Zufallsplanet)
//   morph  false = wird von der Preset-Überblendung nicht bewegt

const floor1 = v => Math.floor(v * 10) / 10

const title = text => ({ kind: 'title', text })
const range = (id, ls, min, max, value, reset, label, extra) =>
  ({ kind: 'range', id, ls, min, max, value, reset, label, ...extra })
const check = (id, ls, text, value, reset, extra) =>
  ({ kind: 'check', id, ls, text, value, reset, ...extra })

// Abgeleitete Werte, einmal pro Frame in updateShapeValues() berechnet
const mValues = new Array(8)      // m0..m7 der Figur (m0, m2, m4, m6 mit AutoMorph)
const fftStrength = new Array(4)  // Stärke der Bänder auf m0, m2, m4, m6
let morphSpeed = 0

// Was die vier Bänder antreiben (Regler "Bands") ...
const BAND_TARGETS = ['Shape', 'Modes', 'Color']
const BANDS_SHAPE = 0, BANDS_MODES = 1, BANDS_COLOR = 2
// ... und was als Relief auf der Figur liegt (Regler "Relief", Stärke = Wave-Regler)
const RELIEFS = ['Wave', 'Spectrum', 'History']
const RELIEF_WAVE = 0, RELIEF_SPECTRUM = 1, RELIEF_HISTORY = 2

const PARAMS = [
  title('SphericalHarmonics'),
  range('m0Slider', 'm0', -2100, 2100, -770, 0, () => 'm0=' + floor1(mValues[0]), { zero: true }),
  range('m1Slider', 'm1', 0, 9, 1, 1, v => 'm1=' + v, { zero: true }),
  range('m2Slider', 'm2', -2100, 2100, -470, 0, () => 'm2=' + floor1(mValues[2]), { zero: true }),
  range('m3Slider', 'm3', 0, 9, 1, 1, v => 'm3=' + v, { zero: true }),
  range('m4Slider', 'm4', -2100, 2100, 1170, 0, () => 'm4=' + floor1(mValues[4]), { zero: true }),
  range('m5Slider', 'm5', 0, 9, 1, 1, v => 'm5=' + v, { zero: true }),
  range('m6Slider', 'm6', -2100, 2100, -270, 0, () => 'm6=' + floor1(mValues[6]), { zero: true }),
  range('m7Slider', 'm7', 0, 9, 1, 1, v => 'm7=' + v, { zero: true }),
  check('morphCheck', 'morphCheck', 'AutoMorph', false, false),
  range('morphSlider', 'morph', 1, 1000, 100, undefined, v => v / 1000),

  title('FFTStrength'),
  range('strenghtSliderm0', 'sM0', -2100, 2100, 1380, 0, v => 'm0S=' + floor1(v / 100), { zero: true }),
  range('strenghtSliderm2', 'sM2', -2100, 2100, 1140, 0, v => 'm2S=' + floor1(v / 100), { zero: true }),
  range('strenghtSliderm4', 'sM4', -900, 900, -900, 0, v => 'm4S=' + floor1(v / 100), { zero: true }),
  range('strenghtSliderm6', 'sM6', -900, 900, 900, 0, v => 'm6S=' + floor1(v / 100), { zero: true }),

  title('FFTSmooth'),
  range('smoothSlider', 'smooth', 0, 100, 80, 80, v => 'All' + v / 100),
  range('smoothSliderM0', 'smoothM0', 0, 100, 0, 0, v => 'm0=' + v / 100, { zero: true }),
  range('smoothSliderM2', 'smoothM2', 0, 100, 0, 0, v => 'm2=' + v / 100, { zero: true }),
  range('smoothSliderM4', 'smoothM4', 0, 100, 0, 0, v => 'm4=' + v / 100, { zero: true }),
  range('smoothSliderM6', 'smoothM6', 0, 100, 0, 0, v => 'm6=' + v / 100, { zero: true }),

  check('spaceCheck', 'spaceCheck', 'SpaceTravel', true, false),
  range('spaceSlider', 'travelSpeed', 0, 50000, 33000, 0, v => 'Warp' + Math.floor(v / 1000), { zero: true }),
  check('rotateCheck', 'rotateCheck', 'AutoRotate', false, false),
  range('rotateSliderX', 'rotateX', -1000, 1000, 100, 0, v => 'X=' + v / 1000, { zero: true }),
  range('rotateSliderY', 'rotateY', -1000, 1000, 0, 0, v => 'Y=' + v / 1000, { zero: true }),
  range('rotateSliderZ', 'rotateZ', -1000, 1000, 0, 0, v => 'Z=' + v / 1000, { zero: true }),
  check('peakCheck', 'peakCheck', 'PeakDetect', false, false, { half: true }),
  check('lightCheck', 'lightCheck', 'ShowLights', false, false, { half: true }),
  check('resCheck', 'resCheck', 'HighRes', false, false, { half: true }),

  title('Planet'),
  range('travel', 'travel', TRAVEL_ALONE, TRAVEL_RANDOM, TRAVEL_ALONE, TRAVEL_ALONE, v => TRAVEL_NAMES[v],
    { menuMax: TRAVEL_RANDOM - 1, morph: false, onChange: (v, before) => applyTravel(v, before) }),
  range('orbitSlider', 'orbitSpeed', 0, 100, 65, 65, () => orbitLabel()),
  check('planetTexCheck', 'planetTex', 'PlanetTex', true, true, { half: true }),
  check('lichtCheck', 'licht', 'Licht', false, false, { half: true }),
  check('scheinWCheck', 'scheinW', 'ScheinW', true, true, { half: true }),
  check('lightShowCheck', 'lightShow', 'LightShow', false, false, { half: true, onChange: () => { modeChangedAt = millis() } }),
  check('autoCamCheck', 'autoCam', 'AutoCam', false, false, { half: true }),
  check('realOrbitCheck', 'realOrbits', 'Realistic', false, false,
    { half: true, label: on => (on ? solar.realDateText() : 'Realistic'), onChange: () => solar.setRealistic() }),
  range('distSlider', 'planetDist', 0, 200, 0, 0, v => 'Dist=' + v),

  title('Scene'),
  check('backgroundCheck', 'background', 'Background', true, true),
  check('analyzerCheck', 'analyzer', 'Analyzer', true, true, { onChange: on => setAnalyzer(on) }),
  range('colorSlider', 'colorSet', 0, COLOR_SETS.length - 1, 0, 0, v => COLOR_SETS[v].name, { morph: false }),

  title('Extras'),
  range('bandsSlider', 'bands', 0, BAND_TARGETS.length - 1, 0, 0, v => BAND_TARGETS[v], { morph: false }),
  range('reliefSlider', 'relief', 0, RELIEFS.length - 1, 0, 0, v => RELIEFS[v], { morph: false }),
  range('waveSlider', 'wave', 0, 100, 0, 0, v => 'Relief=' + v / 100, { zero: true }),
  check('sphereCheck', 'sphere', 'Sphere', false, false, { half: true }),
  check('wireCheck', 'wireframe', 'Wireframe', false, false, { half: true }),
  check('roomCheck', 'raumKlang', 'RaumKlang', false, false, { half: true }),
  check('presetMorphCheck', null, 'PresetMorph', false, false, { half: true, preset: false, onChange: on => startPresetMorph(on) }),
  check('midiLearnCheck', null, 'MidiLearn', false, undefined, { half: true, preset: false, onChange: on => startMidiLearn(on) })
]

const P = {}             // Regler nach id: P.m0Slider.value
let lastTouched = null   // zuletzt von Hand bewegter Regler (für MidiLearn)

for (const p of PARAMS) if (p.kind !== 'title') P[p.id] = p

// Der einzige Weg, einen Regler vom Programm aus zu stellen.
function setParam(id, value) {
  const p = P[id]
  if (p.kind === 'range') {
    value = Math.round(Number(value))
    if (!isFinite(value)) return
    value = Math.min(p.max, Math.max(p.min, value))
  } else {
    value = Boolean(value)
  }
  if (value === p.value) return
  const before = p.value
  p.value = value
  if (p.kind === 'range') p.input.value = value
  else p.input.checked = value
  if (p.onChange) p.onChange(value, before)
}

function resetParams() {
  for (const p of Object.values(P)) if (p.reset !== undefined) setParam(p.id, p.reset)
}

function buildMenu() {
  const host = document.getElementById('controls')
  const add = html => {
    host.insertAdjacentHTML('beforeend', html)
    return host.lastElementChild
  }
  let halfRow = null   // offene Zeile, in die noch ein halber Haken passt

  for (const p of PARAMS) {
    if (p.kind !== 'check' || !p.half) halfRow = null

    if (p.kind === 'title') {
      add(`<div class="row"><div class="col-sm-9"><h3 class="schrift">${p.text}</h3></div></div>`)
      continue
    }
    let row
    if (p.kind === 'range') {
      row = add(`<div class="row">
        <div class="col-sm-9"><input type="range" min="${p.min}" max="${p.menuMax ?? p.max}" value="${p.value}" class="slider" id="${p.id}"></div>
        <div class="col-sm-3"><label class="schrift"></label></div></div>`)
    } else if (p.half) {
      const cell = `<div class="col-sm-6"><div class="row">
        <div class="col-sm-2"><input type="checkbox" id="${p.id}"></div>
        <div class="col-sm-10"><label class="schrift">${p.text}</label></div></div></div>`
      if (halfRow) {
        halfRow.insertAdjacentHTML('beforeend', cell)
        row = halfRow.lastElementChild
        halfRow = null
      } else {
        halfRow = add('<div class="row"></div>')
        halfRow.insertAdjacentHTML('beforeend', cell)
        row = halfRow.lastElementChild
      }
    } else {
      row = add(`<div class="row">
        <div class="col-sm-1"><input type="checkbox" id="${p.id}"></div>
        <div class="col-sm-11"><label class="schrift">${p.text}</label></div></div>`)
    }

    p.input = row.querySelector('input')
    p.labelEl = row.querySelector('label')
    p.shown = null

    if (p.kind === 'check') p.input.checked = p.value
    p.input.addEventListener(p.kind === 'range' ? 'input' : 'change', () => {
      const before = p.value
      p.value = p.kind === 'range' ? Number(p.input.value) : p.input.checked
      if (p.preset !== false) lastTouched = p
      if (p.onChange) p.onChange(p.value, before)
    })
    if (p.zero) p.labelEl.addEventListener('click', () => setParam(p.id, 0))
  }
}

// Beschriftungen nur schreiben, wenn das Menü offen ist und sich der Text ändert.
function updateLabels() {
  if (!sidebar) return
  for (const p of Object.values(P)) {
    if (!p.label) continue
    const text = String(p.label(p.value))
    if (text !== p.shown) {
      p.labelEl.textContent = text
      p.shown = text
    }
  }
}

// m0..m7 und Band-Stärken aus den Reglern, m0/m2/m4/m6 bei AutoMorph als Schwingung.
const MORPH_PHASE = [0, Math.PI / 2, Math.PI, Math.PI * 1.5]

function updateShapeValues() {
  const morph = P.morphCheck.value
  if (morph) morphSpeed += P.morphSlider.value / 100000

  for (let k = 0; k < 4; k++) {
    const base = P['m' + k * 2 + 'Slider'].value / 100
    mValues[k * 2] = morph
      ? floor(map(sin(morphSpeed + MORPH_PHASE[k]), -1, 1, 0, base) * 1000) / 1000
      : base
    mValues[k * 2 + 1] = P['m' + (k * 2 + 1) + 'Slider'].value
    fftStrength[k] = P['strenghtSliderm' + k * 2].value / 100
  }
}

document.addEventListener('DOMContentLoaded', buildMenu)
