// PresetMorph: gleitet auf Peaks zwischen zwei Regler-Ständen hin und her.
// A = Stand der Regler beim Einschalten, B = das mit SaveValues gespeicherte Preset.

const PRESET_MORPH_PEAKS = 8      // nach so vielen Peaks wechselt das Ziel
const PRESET_MORPH_SPEED = 0.03   // Anteil des Wegs pro Frame

const presetMorph = { a: null, b: null, target: null, now: null, counter: new PeakCounter() }

function morphParams() {
  return presetParams().filter(p => p.kind === 'range' && p.morph !== false)
}

function startPresetMorph(on) {
  const check = P.presetMorphCheck
  if (!on) return
  if (!hasLocalPreset()) {
    check.labelEl.textContent = 'erst SaveValues'
    setParam('presetMorphCheck', false)
    return
  }
  check.labelEl.textContent = check.text
  const m = presetMorph
  m.a = {}
  m.b = {}
  for (const p of morphParams()) {
    m.a[p.id] = p.value
    const saved = Number(localStorage.getItem(p.ls))
    m.b[p.id] = localStorage.getItem(p.ls) === null || !isFinite(saved) ? p.value : saved
  }
  m.now = { ...m.a }
  m.target = m.b
}

function updatePresetMorph() {
  if (!P.presetMorphCheck.value) return
  const m = presetMorph
  if (m.counter.countMe(PRESET_MORPH_PEAKS)) m.target = m.target === m.a ? m.b : m.a
  for (const id in m.now) {
    m.now[id] = lerp(m.now[id], m.target[id], PRESET_MORPH_SPEED)
    setParam(id, m.now[id])
  }
}
