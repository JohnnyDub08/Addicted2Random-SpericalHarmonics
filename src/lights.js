// Lichter: zwei Lichtmodi (Haken "Licht") und zwei Lichtshows (Haken "LightShow").

let col = 0   // globale Farben, auch für Planet und Ringe
let col5 = 0
let colSat = 100, col5Sat = 100   // Sättigung dazu, aus dem Farb-Set
let lightVec, lightVecTemp

function setupLights() {
  lightVec = createVector(1, -1, 1)
  lightVecTemp = createVector(0, 0, 0)
}

function drawLights() {
  const second = P.lichtCheck.value   // zweiter Lichtmodus
  const angle = frameCount * 0.001
  const angle2 = frameCount * 0.01
  const radius = map(sin(angle2), -1, 1, 200, 500)
  const dirX = radius * cos(angle + PI)
  const dirY = radius * sin(angle + PI)
  const xLight = radius * cos(angle)
  const yLight = radius * sin(angle)
  const x2Light = radius * cos(angle2)
  const y2Light = radius * sin(angle2)
  // Farbton von Licht k: ohne Palette durch den ganzen Farbkreis (wie bisher),
  // mit Palette pendelt er um den Farbton seines Eintrags im Farb-Set.
  const palette = colorSet().light
  const entry = k => palette[k % palette.length]
  const hue = (k, degrees) => {
    const swing = sin(angle + radians(degrees))
    if (!palette) return map(swing, -1, 1, 0, 255)
    return ((entry(k)[0] + entry(k)[1] * swing) % 360 + 360) % 360
  }
  const sat = k => (palette && entry(k)[2] !== undefined ? entry(k)[2] : 100)
  col = hue(0, 0)
  const col2 = hue(1, second ? 15 : 180)
  const col3 = hue(2, 30)
  const col4 = hue(3, second ? 45 : 210)
  col5 = hue(palette ? palette.length - 1 : 4, 240)
  colSat = sat(0)
  col5Sat = sat(palette ? palette.length - 1 : 4)

  shininess(25)

  // Stellung Color: Band k steuert Licht k. Helligkeit folgt dem Band, der Farbton
  // verschiebt sich um Band mal FFTStrength (in Grad).
  const byBand = P.bandsSlider.value === BANDS_COLOR
  const bright = k => (byBand ? 0.15 + 0.85 * aA.env[k] : 1)
  const tint = (c, k) => (byBand ? ((c + aA.mov(k) * 4) % 360 + 360) % 360 : c)

  if (!second) {
    directionalLight(tint(col, 0), sat(0), 100 * bright(0), -1, 1, 0)
    directionalLight(tint(col2, 1), sat(1), 100 * bright(1), 1, 1, 0)
    directionalLight(tint(col3, 2), sat(2), 100 * bright(2), -1, -1, 0)
    directionalLight(tint(col4, 3), sat(3), 100 * bright(3), 1, -1, 0)
  } else if (P.scheinWCheck.value) {
    /* directionalLight(255, 0, 0, -1, 1, 0);
    directionalLight(255, 0, 0, 1, 1, 0);
    directionalLight(255, 0, 0, -1, -1, 0);
    directionalLight(255, 0, 255, 1, -1, 0); */
    const s4 = sat(3) / 100
    directionalLight(tint(col4, 0), 32 * s4, 100 * bright(0), -lightVec.y, lightVec.x, lightVec.z)
    directionalLight(tint(col4, 1), 64 * s4, 100 * bright(1), lightVec.z, -lightVec.y, -lightVec.x)
    directionalLight(tint(col4, 2), 96 * s4, 100 * bright(2), lightVec.z, lightVec.x, -lightVec.y)
    directionalLight(tint(col4, 3), 128 * s4, 100 * bright(3), -lightVec.x, lightVec.y, lightVec.z)
  }

  const points = [
    [col, dirX, dirY, x2Light],
    [col2, xLight, yLight, y2Light],
    [col3, -xLight, -x2Light, -yLight],
    [col4, -dirX, -y2Light, -dirY]
  ]
  points.forEach(([c, x, y, z], k) => pointLight(tint(c, k), sat(k), 100 * bright(k), x, y, z))

  const alphaV = 0.96
  if (!second) specularMaterial(90, alphaV)

  // ShowLights: Punktlichter als Punkt mit Linie zur Mitte zeigen
  if (P.lightCheck.value) {
    //ambientLight(0);
    points.forEach(([c, x, y, z], k) => {
      push()
      translate(x, y, z)
      stroke(c, sat(k), 255, alphaV)
      strokeWeight(5)
      point(0, 0, 0)
      pop()
      stroke(c, sat(k), 255, alphaV)
      line(0, 0, 0, x, y, z)
    })
  }

  /* Idee: Lichtmodus bei jedem zweiten Peak wechseln
  if (peakCounter3.countMe(2)) {
    console.log("Baam!")
    l = (l < 1) ? ++l : 0;
  } */
}

// Bewegt den Lichtvektor der Scheinwerfer (ScheinW).
function updateLightShow() {
  if (!P.lightShowCheck.value) {
    // Lichtsucher: bei jedem Peak ein neues zufälliges Ziel
    if (peakDetect.isDetected) {
      lightVecTemp.set(random(-10, 10) / 10, random(-10, 10) / 10, random(-10, 10) / 10)
    }
    lightVec.lerp(lightVecTemp, 0.1)
  } else {
    // LichtKreise, in der ersten Sekunde nach dem Umschalten weich angefahren
    const x = cos(frameCount * 0.1)
    const y = sin(frameCount * 0.025)
    const z = sin(frameCount * 0.05)
    if (stopFuncAfter(1000)) lightVec.lerp(x, y, z, 0.2)
    else lightVec.set(x, y, z)
  }
}
