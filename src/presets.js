// Presets: Browser-Speicher (SaveValues / LoadValues) und Datei (SaveFile / Dateifeld).
// Beide lesen und schreiben dieselbe Regler-Tabelle.

function presetParams() {
  return Object.values(P).filter(p => p.preset !== false)
}

// read(p) liefert den gespeicherten Wert eines Reglers oder null/undefined, wenn er fehlt.
// readOld(name) liefert einen Wert unter einem älteren Namen.
function applyPreset(read, readOld) {
  // Travel zuerst: der Wechsel stellt selbst Regler, die das Preset danach überschreibt.
  const list = presetParams().sort((a, b) => (b.id === 'travel') - (a.id === 'travel'))
  for (const p of list) {
    let raw = read(p)
    // Ältere Presets kennen statt "Travel" den Haken "PlanetMode": an = Zufallsplanet
    if (p.id === 'travel' && (raw === null || raw === undefined)) {
      const old = readOld('planetMode')
      if (old !== null && old !== undefined) raw = old === true || old === 'true' ? TRAVEL_RANDOM : TRAVEL_ALONE
    }
    if (raw === null || raw === undefined) continue
    setParam(p.id, p.kind === 'check' ? raw === true || raw === 'true' : raw)
  }
}

function hasLocalPreset() {
  return localStorage.getItem('m0') !== null
}

function savePresetLocal() {
  for (const p of presetParams()) localStorage.setItem(p.ls, p.value)
}

function loadPresetLocal() {
  applyPreset(p => localStorage.getItem(p.ls), name => localStorage.getItem(name))
}

function savePresetFile() {
  const data = {}
  for (const p of presetParams()) data[p.id] = p.kind === 'range' ? String(p.value) : p.value

  const link = document.createElement('a')
  link.download = 'preset.txt'
  link.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'text/plain' }))
  link.click()
  URL.revokeObjectURL(link.href)
}

function loadPresetFile(file) {
  const reader = new FileReader()
  reader.onload = () => {
    const preset = JSON.parse(reader.result)
    applyPreset(p => preset[p.id], name => preset[name])
    // Aus einer Datei geladen bleiben SpaceTravel und HighRes immer aus.
    setParam('spaceCheck', false)
    setParam('resCheck', false)
  }
  reader.onerror = () => console.error(reader.error)
  reader.readAsText(file)
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('resetBtn').addEventListener('click', resetParams)
  document.getElementById('saveBtn').addEventListener('click', savePresetLocal)
  document.getElementById('loadBtn').addEventListener('click', loadPresetLocal)
  document.getElementById('saveFileBtn').addEventListener('click', savePresetFile)
  document.getElementById('presetFile').addEventListener('change', e => {
    if (e.target.files[0]) loadPresetFile(e.target.files[0])
  })
})
