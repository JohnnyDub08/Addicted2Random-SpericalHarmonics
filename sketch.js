// P5 Sketch: Aufbau und Bildschleife. Die Teile liegen in src/.

let cnv
let figur, sterne, planet, solar, aA
let leavingPlanet = null   // abgelöster großer Planet, schrumpft noch zu Ende
let sSize = 0.2          // Größe der Figur, pumpt mit PeakDetect
let modeChangedAt = 0    // millis() beim letzten Wechsel von PlanetMode oder LightShow

function preload() {
  soundFx = loadSound('audio/sFx.mp3')
}

function setup() {
  setAttributes('antialias', true)
  pixelDensity(1)
  cnv = createCanvas(windowWidth, windowHeight, WEBGL)
  cnv.style('z-index', -1)
  colorMode(HSB)
  centerCanvas()

  setupAudio()
  setupCamera()
  setupLights()
  setupShaders()
  setupSceneClicks()

  planet = new Planet(randomLook(floor(random(3000, 8000))))
  solar = new SolarSystem()
  sterne = new Stars(377)
  aA = new AudioAnalysis()
  figur = new Figur()
  sterne.setStars()
}

function centerCanvas() {
  cnv.position((windowWidth - width) / 2, (windowHeight - height) / 2)
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight)
  centerCanvas()
  if (!atPlanet()) sterne.setStars()
  resizeCamera()
}

function draw() {
  clickTargets = []
  updatePresetMorph()
  updateShapeValues()
  updateLabels()

  updateAudio()
  aA.update()

  // Peaks
  if (P.peakCheck.value && peakDetect.isDetected) sSize = lerp(sSize, 1.5, 0.5)
  else sSize = lerp(sSize, 1, 0.1)

  updateCamera()

  // Szene
  background(...colorSet().bg)

  /* Idee: Nebel als Hintergrundkugel
  texture(deepField);      // deepField = loadImage("textures/Nebula.png") in preload()
  noLights();
  sphere(90000, 6, 6) */

  drawLights()
  updateLightShow()

  figur.show()

  // Hintergrund: Sterne, Sonnensystem, Planetenszene. Bewegung läuft immer weiter,
  // gezeichnet wird nur mit Haken "Background". Die Korona kommt als Letztes.
  const showBackground = P.backgroundCheck.value
  if (showBackground) sterne.show()
  planet.update()
  if (leavingPlanet) {
    leavingPlanet.update()
    if (leavingPlanet.planetSize < 1) leavingPlanet = null
  }
  solar.update()
  if (showBackground) {
    solar.show()
    if (leavingPlanet) leavingPlanet.show()
    planet.show()
    solar.showCorona()
  }
  updateSceneCursor()
}

// true, solange seit dem letzten Moduswechsel weniger als del Millisekunden vergangen sind
function stopFuncAfter(del) {
  return del + modeChangedAt > millis()
}

// true, sobald seit dem letzten Moduswechsel mehr als del Millisekunden vergangen sind
function waitFuncFor(del) {
  return del + modeChangedAt < millis()
}

//Hilfe, Liebe, Hoffnung, Dankbar, Dankbarkeit
