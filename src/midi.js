// MIDI: Regler und Haken mit einem Hardware-Controller steuern.
// Zuordnen: Haken "MidiLearn" setzen, Regler im Menü anfassen, Knopf am Controller
// drehen. Die Zuordnung (Kanal:Controller-Nummer -> Regler) bleibt im Browser gespeichert.

const MIDI_STORE = 'a2rMidiMap'
let midiMap = JSON.parse(localStorage.getItem(MIDI_STORE) || '{}')
let midiStarted = false

function startMidi() {
  if (midiStarted) return true
  if (!navigator.requestMIDIAccess) return false
  midiStarted = true
  navigator.requestMIDIAccess().then(access => {
    const listen = () => access.inputs.forEach(input => { input.onmidimessage = onMidiMessage })
    listen()
    access.onstatechange = listen
  })
  return true
}

function startMidiLearn(on) {
  if (!on) return
  lastTouched = null
  if (!startMidi()) {
    P.midiLearnCheck.labelEl.textContent = 'kein MIDI'
    setParam('midiLearnCheck', false)
  }
}

function onMidiMessage(event) {
  const [status, controller, value] = event.data
  if ((status & 0xf0) !== 0xb0) return   // nur Controller-Nachrichten (Control Change)
  const key = (status & 0x0f) + ':' + controller

  if (P.midiLearnCheck.value && lastTouched) {
    midiMap[key] = lastTouched.id
    localStorage.setItem(MIDI_STORE, JSON.stringify(midiMap))
  }
  const p = P[midiMap[key]]
  if (!p) return
  setParam(p.id, p.kind === 'range' ? p.min + value / 127 * ((p.menuMax ?? p.max) - p.min) : value >= 64)
}

// Gibt es schon eine Zuordnung, läuft MIDI ab dem Start; sonst erst mit MidiLearn.
if (Object.keys(midiMap).length > 0) startMidi()
