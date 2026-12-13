// Audio: Quellen (Stream, Datei, Mikrofon), Analyse und Raumklang.

const START_STREAMS = STATIONS[START_STATION].urls   // Sender-Liste: src/stations.js
const A2R_STREAM = 'http://a2r.twenty4seven.cc:8000/puredata.ogg'

let audio, mic, fft, amplitude, peakDetect, reverb
let spectrum          // FFT-Spektrum (Fast Fourier Transform), auch für nav/spectrum.js
let waveform = null   // Wellenform, nur wenn Ringe oder Wave-Regler sie brauchen
let level = 0         // Lautstärke 0..1, einmal pro Frame gelesen
let sourceIsStream = true
let audioWanted = false   // true, sobald der Stream oder eine Datei spielen soll
let reverbAmp = 0
let audioSourceBtn, serverAdress

// Sounddesign der Startseite: der Effektklang läuft durch einen Bandpass-Filter
// und Hall; gespielt wird er von nav/landing.js beim ersten Klick.
const STREAM_START_DELAY = 5500   // Millisekunden: der Stream setzt nach dem Intro ein
let soundFx, introFilter, introReverb

function setupAudio() {
  fft = new p5.FFT()
  mic = new p5.AudioIn()
  amplitude = new p5.Amplitude()
  amplitude.smooth(0.5)
  peakDetect = new PeakDetect()

  // Raumklang: nur der Hall-Anteil läuft durch den Effekt, der trockene Klang geht direkt hinaus.
  reverb = new p5.Reverb()
  reverb.drywet(1)
  reverb.amp(0)

  audioSourceBtn = document.getElementById('audioSource')
  serverAdress = document.getElementById('server')

  introFilter = new p5.Filter('bandpass')
  introFilter.amp(3)
  soundFx.disconnect()
  soundFx.connect(introFilter)
  introReverb = new p5.Reverb()
  introReverb.process(introFilter, 2, 1.0)
  introReverb.amp(1)

  useAudio(START_STREAMS[0], START_STREAMS.slice(1))
  // Der Browser erlaubt Klang erst nach einem Klick. Der erste Klick spielt das Intro
  // (nav/landing.js), danach setzt der Stream ein.
  window.addEventListener('click', () => {
    getAudioContext().resume()
    setTimeout(() => {
      if (!sourceIsStream) return
      audioWanted = true
      audio.play()
    }, STREAM_START_DELAY)
  }, { once: true })

  audioSourceBtn.addEventListener('click', switchSource)

  // Ausklapp-Menü mit den Radiosendern, nach Genre gruppiert
  const stationSelect = document.getElementById('stationSelect')
  const groups = {}
  STATIONS.forEach((station, i) => {
    if (!groups[station.genre]) {
      groups[station.genre] = document.createElement('optgroup')
      groups[station.genre].label = station.genre
      stationSelect.append(groups[station.genre])
    }
    groups[station.genre].append(new Option(station.name, i, i === START_STATION, i === START_STATION))
  })
  stationSelect.addEventListener('change', () => {
    const station = STATIONS[stationSelect.value]
    playAudio(station.urls[0], station.name, station.urls.slice(1))
    sourceIsStream = true
  })
  serverAdress.addEventListener('keydown', e => {
    if (e.keyCode === 13) playAudio(serverAdress.value, 'CustomServer')
  })
  select('#dropZone').drop(file => {
    // die acht Zeichen vor der Dateiendung
    playAudio(file.data, file.name.substring(file.name.length - 12, file.name.length - 4))
  })
}

// Hängt eine Audio-Adresse (Stream oder Datei) an Analyse und Raumklang.
// fallbacks: weitere Adressen, die der Reihe nach drankommen, wenn eine nicht lädt.
function useAudio(src, fallbacks = []) {
  mic.stop()
  if (audio) audio.remove()
  audio = createAudio(src)
  fft.setInput(audio)
  amplitude.setInput(audio)
  audio.connect(reverb)
  if (src.startsWith('http')) serverAdress.value = src   // das Textfeld zeigt, was läuft

  if (fallbacks.length > 0) {
    audio.elt.addEventListener('error', () => {
      useAudio(fallbacks[0], fallbacks.slice(1))
      if (audioWanted) audio.play()
    }, { once: true, capture: true })
  }
}

function playAudio(src, label, fallbacks) {
  useAudio(src, fallbacks)
  audioWanted = true
  audio.play()
  audioSourceBtn.innerHTML = label
}

function switchSource() {
  if (sourceIsStream) {
    audioSourceBtn.innerHTML = 'Mic/External'
    audioWanted = false
    audio.stop()
    mic = new p5.AudioIn()
    mic.start()
    fft.setInput(mic)
    amplitude.setInput(mic)
  } else {
    playAudio(A2R_STREAM, 'A2Random')
    // Ist der A2Random-Server nicht erreichbar (oder vom Browser als http-Adresse
    // auf einer https-Seite blockiert), zurück zum Start-Stream.
    audio.elt.addEventListener('error', () => playAudio(START_STREAMS[0], 'A2R offline', START_STREAMS.slice(1)), { once: true, capture: true })
  }
  sourceIsStream = !sourceIsStream
}

function updateAudio() {
  spectrum = fft.analyze() // .analyze muss laufen
  fft.smooth(P.smoothSlider.value / 100)
  peakDetect.update()
  level = amplitude.getLevel()
  const waveRelief = P.waveSlider.value > 0 && P.reliefSlider.value === RELIEF_WAVE
  waveform = atPlanet() || waveRelief ? fft.waveform() : null

  // "RaumKlang": je weiter die Kamera weg ist, desto mehr Hall
  const amp = P.roomCheck.value ? constrain(map(easycam.getDistance(), 300, 3000, 0, 1.5), 0, 1.5) : 0
  if (amp !== reverbAmp) {
    reverb.amp(amp, 0.1)
    reverbAmp = amp
  }
}

// Vier Bänder (Bass, untere Mitten, Mitten, obere Mitten). Jedes läuft durch zwei Stufen:
// 1. Automatischer Pegel: das Band merkt sich sein eigenes Minimum und Maximum, die
//    langsam nachlaufen, und liefert 0..1 relativ dazu. Leise und laute Quellen
//    wirken dadurch gleich stark.
// 2. Hüllkurvenfolger: schneller Anstieg (fest), Ausklingen nach dem Smooth-Regler
//    des Bands. Alles in Zeit gerechnet und damit unabhängig von der Bildrate.
// Das Ergebnis env[k] (0..1) treibt je nach Regler "Bands" die Formzahlen m0, m2,
// m4, m6 (Shape), vier Grundformen (Modes) oder die Lichter (Color).
const BANDS = ['bass', 'lowMid', 'mid', 'highMid']
const ATTACK_SECONDS = 0.02
const LEVEL_SECONDS = 10   // so träge laufen Minimum und Maximum nach
const LEVEL_MIN_RANGE = 40 // kleinster Abstand Minimum-Maximum (von 255), damit Rauschen nicht aufgeblasen wird
const HISTORY_LENGTH = 120 // Lautstärke-Verlauf: 120 Schritte zu 1/60 Sekunde = 2 Sekunden
const HISTORY_STEP = 1 / 60

// Anteil, um den ein Wert in dt Sekunden auf sein Ziel zuläuft
const glide = (dt, seconds) => (seconds === 0 ? 1 : 1 - Math.exp(-dt / seconds))

class AudioAnalysis {
  constructor() {
    this.env = [0, 0, 0, 0]
    this.low = [0, 0, 0, 0]
    this.high = [0, 0, 0, 0]
    this.history = new Float32Array(HISTORY_LENGTH)   // [0] ist der neueste Wert
    this.historyClock = 0
  }
  update() {
    const dt = deltaTime / 1000
    const slow = glide(dt, LEVEL_SECONDS)
    for (let k = 0; k < 4; k++) {
      const raw = fft.getEnergy(BANDS[k])
      this.low[k] = raw < this.low[k] ? raw : this.low[k] + (raw - this.low[k]) * slow
      this.high[k] = raw > this.high[k] ? raw : this.high[k] + (raw - this.high[k]) * slow
      const target = (raw - this.low[k]) / Math.max(this.high[k] - this.low[k], LEVEL_MIN_RANGE)

      // Regler 0 = kein Ausklingen, 100 = etwa 2 Sekunden, dazwischen exponentiell
      const slider = P['smoothSliderM' + k * 2].value
      const release = slider === 0 ? 0 : 0.02 * Math.pow(100, slider / 100)
      const seconds = target > this.env[k] ? Math.min(ATTACK_SECONDS, release) : release
      this.env[k] += (target - this.env[k]) * glide(dt, seconds)
    }

    this.historyClock = Math.min(this.historyClock + dt, 0.1)
    while (this.historyClock >= HISTORY_STEP) {
      this.history.copyWithin(1, 0)
      this.history[0] = level
      this.historyClock -= HISTORY_STEP
    }
    /* Idee: Oktavbänder statt der vier festen Bänder
    let oBands = fft.getOctaveBands(1, 33);
    let bands = fft.logAverages(oBands);
    mov0 = map(bands[0] + bands[1], 0, 512, 0, strenghtValuem0) ...
    mov6 = map(bands[6] + bands[7] + bands[8], 0, 385, 0, strenghtValuem6) */
    /* Idee: eigene Bandgrenzen
    let bass = [20, 250]; let lowMid = [250, 800]; let mid = [800, 5000]; let treble = [5000, 14000];
    fft.getEnergy(bass[0], bass[1]) ... */
  }
  // Bandwert mal FFTStrength-Regler
  mov(k) {
    return this.env[k] * fftStrength[k]
  }
  // m0..m7 der Figur; nur in der Stellung Shape verschieben die Bänder die Formzahlen
  get m() {
    const m = mValues.slice()
    if (P.bandsSlider.value === BANDS_SHAPE) for (let k = 0; k < 4; k++) m[k * 2] += this.mov(k)
    return m
  }
}

// Peak-Erkennung im Bass (45-100 Hertz): ein Peak ist der Moment, in dem der Bass
// deutlich über seinen eigenen laufenden Durchschnitt steigt. Das passt sich an
// Lautstärke und Tempo an; die Sperre zwischen zwei Peaks zählt in Millisekunden.
const PEAK_FACTOR = 1.25      // so weit über dem Durchschnitt
const PEAK_MARGIN = 0.04      // plus fester Abstand, damit Stille keine Peaks macht
const PEAK_AVERAGE_SECONDS = 1
const PEAK_LOCK_MS = 120

class PeakDetect {
  constructor() {
    this.average = 0
    this.above = false
    this.lastPeak = -Infinity
    this.isDetected = false   // true genau in dem Frame, in dem ein Peak beginnt
  }
  update() {
    const energy = fft.getEnergy(45, 100) / 255
    const above = energy > this.average * PEAK_FACTOR + PEAK_MARGIN
    const now = millis()
    this.isDetected = above && !this.above && now - this.lastPeak > PEAK_LOCK_MS
    if (this.isDetected) this.lastPeak = now
    this.above = above
    this.average += (energy - this.average) * glide(deltaTime / 1000, PEAK_AVERAGE_SECONDS)
  }
}

class PeakCounter {
  constructor() {
    this.count = 0
  }
  // true bei jedem peaks-ten erkannten Peak
  countMe(peaks) {
    if (peakDetect.isDetected) {
      this.count++
      if (this.count % peaks === 0) {
        this.count = 0
        return true
      }
    }
    return false
  }
}

// Audiostart an in manchen Browsern, Handys etc
function touchStarted() {
  getAudioContext().resume()
}
