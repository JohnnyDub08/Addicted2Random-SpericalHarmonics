// Sonnensystem nach JohnnyDub08/Planetensystem (planets.js): Sonne, acht Planeten,
// aufsteigende Spuren. Der Regler "Travel" und Klicks in die Szene wählen die Stufe:
//   Alone  – die Figur allein, das System nur als Sonne weit hinten
//   System – die Figur schwebt über der Sonne und reist mit dem System
//   Planet – Flug zu einem Planeten; Ankunft in der Planetenszene (src/planet.js)
// Das ganze System gleitet wie der Planet pro Frame auf sein Ziel: Größe, Blickpunkt
// im System und Lage in der Welt. Wachsen geht langsam, Schrumpfen schnell.

const TRAVEL_ALONE = 0
const TRAVEL_SYSTEM = 1
const TRAVEL_FIRST_PLANET = 2

const SOLAR_SUN = { size: 100, color: '#ffcc00' }

// name, Farbe, Bahnradius, Tempo aus planets.js. Größe: Quadratwurzel des echten Radius,
// Erde = 7 wie in planets.js (dort 5, 6, 7, 8, 10, 12, 7, 5 – Reihenfolge stimmte nicht).
// elements (für "Realistic"): Bahnelemente der NASA/JPL, "Keplerian Elements for Approximate
// Positions of the Major Planets", Tabelle 1 (gültig 1800–2050, Fehler höchstens 600″):
// je Wert zum Jahr 2000 und Änderung je Jahrhundert für Exzentrizität, Bahnneigung (Grad),
// mittlere Länge, Länge des Perihels, Länge des Knotens (Grad). Die große Halbachse fehlt
// absichtlich: die Abstände im Bild bleiben die aus planets.js.
// look: Aussehen in der Planetenszene (Textur = Nummer in PLANET_TEXTURES, bands = Gasriese
// mit Streifen, rings = Wellenform-Ringe wie bisher, disc = Saturnring, moon = Mond).
const SOLAR_PLANETS = [
  { name: 'Merkur', elements: [0.20563593, 0.00001906, 7.00497902, -0.00594749, 252.25032350, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081], size: 4.3, color: '#80a080', radius: 150, speed: 0.3, look: { texture: 0, rings: 0 } },
  { name: 'Venus', elements: [0.00677672, -0.00004107, 3.39467605, -0.00078890, 181.97909950, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418], size: 6.8, color: '#aacc00', radius: 180, speed: 0.26, look: { texture: 9, rings: 0 } },
  { name: 'Erde', elements: [0.01671123, -0.00004392, -0.00001531, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0, 0], size: 7, color: '#0000ff', radius: 210, speed: 0.23,
    look: { texture: 10, rings: 0, moon: { x: 4, y: 5, z: 4, size: 0.27, speed: 0.006 } } },
  { name: 'Mars', elements: [0.09339410, 0.00007882, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343], size: 5.1, color: '#ff0000', radius: 250, speed: 0.2,
    look: { texture: 15, rings: 0, moon: { x: 3, y: 3.5, z: 3, size: 0.12, speed: 0.009 } } },
  { name: 'Jupiter', elements: [0.04838624, -0.00013253, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106], size: 23.2, color: '#ffff00', radius: 300, speed: 0.17,
    look: { bands: true, rings: 4, moon: { x: 5, y: 6, z: 4, size: 0.15, speed: 0.008 } } },
  { name: 'Saturn', elements: [0.05386179, -0.00050991, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794], size: 21.2, color: '#ffffff', radius: 350, speed: 0.14,
    look: { bands: true, rings: 7, disc: true, moon: { x: 7, y: 6, z: 5, size: 0.12, speed: 0.006 } } },
  { name: 'Uranus', elements: [0.04725744, -0.00004397, 0.77263783, -0.00242939, 313.23810451, 428.48202785, 170.95427630, 0.40805281, 74.01692503, 0.04240589], size: 14, color: '#0000ff', radius: 420, speed: 0.13,
    look: { texture: 8, tint: '#7fe0e8', rings: 5, moon: { x: 4, y: 4, z: 6, size: 0.14, speed: 0.007 } } },
  { name: 'Neptun', elements: [0.00859048, 0.00005105, 1.77004347, 0.00035372, -55.12002969, 218.45945325, 44.96476227, -0.32241464, 131.78422574, -0.00508664], size: 13.8, color: '#0000ff', radius: 450, speed: 0.11,
    look: { texture: 1, rings: 4, moon: { x: 5, y: 4, z: 5, size: 0.2, speed: 0.008 } } },
  // Versteck: fast schwarz, weit draußen, ohne Spur. Klick darauf = Zufallsplanet.
  { name: '???', size: 4, color: '#101016', radius: 620, speed: 0.05, hidden: true }
]

const TRAVEL_RANDOM = TRAVEL_FIRST_PLANET + SOLAR_PLANETS.length - 1
const TRAVEL_NAMES = ['Alone', 'System', ...SOLAR_PLANETS.map(p => p.name)]

const BIG_PLANET_SCALE = 700   // Planetenszene: Größe = Größe im System × 700
const TRAIL_LENGTH = 300       // wie in planets.js
const TRAIL_DRIFT = 3          // so weit zieht die Spur je Schritt nach hinten (planets.js: nach oben;
                               // hier nach unten, damit das System mit der Figur in dieselbe Richtung fliegt)

// Ziele je Stufe
const SOLAR_ALONE = { scale: 5, world: [-28900, 2100, -16000], blend: 0, trail: 0, sun: 1 }
const SOLAR_SYSTEM = { scale: 6, world: [0, 2700, 0], blend: 1, trail: 1, sun: 1 }
const SOLAR_PLANET = { sunDistance: 90000, world: [0, 0, 0], blend: 1, trail: 0.35, sun: 0.3 }

// Systemuhr: zählt Takte; ein Takt bei Faktor 1 = ein Bild bei 60 Bildern je Sekunde
// (so lief planets.js). Der Regler "Orbit" stellt den Faktor ein, gleich für System und
// Planetenszene. Die Erde braucht bei Faktor 1 EARTH_YEAR_TICKS Takte für eine Runde.
const EARTH_YEAR_TICKS = Math.PI * 2 / (0.1 * 0.23)
const DAYS_PER_TICK = 365.25 / EARTH_YEAR_TICKS   // "Realistic": so viele Tage je Takt

function orbitFactor() {
  return 0.02 * Math.pow(50, P.orbitSlider.value / 100)   // 0,02 … 1
}

function orbitLabel() {
  const f = orbitFactor()
  return P.realOrbitCheck.value
    ? 'Tage/s=' + Math.round(DAYS_PER_TICK * 60 * f)
    : 'Jahr=' + Math.round(EARTH_YEAR_TICKS / 60 / f) + 's'
}

function julianDate(date) {
  return date.getTime() / 86400000 + 2440587.5
}

// Heliozentrische Länge (Bogenmaß) aus den JPL-Elementen, Formeln der JPL-Seite
function heliocentricLongitude(el, jd) {
  const T = (jd - 2451545.0) / 36525
  const rad = Math.PI / 180
  const e = el[0] + el[1] * T
  const I = (el[2] + el[3] * T) * rad
  const L = el[4] + el[5] * T
  const peri = el[6] + el[7] * T
  const node = (el[8] + el[9] * T) * rad
  const w = peri * rad - node                               // Argument des Perihels
  const M = ((((L - peri) % 360) + 540) % 360 - 180) * rad  // mittlere Anomalie, -180°…180°
  let E = M + e * Math.sin(M)                               // Kepler-Gleichung lösen
  for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
  const xp = Math.cos(E) - e
  const yp = Math.sqrt(1 - e * e) * Math.sin(E)
  const cw = Math.cos(w), sw = Math.sin(w), cn = Math.cos(node), sn = Math.sin(node), ci = Math.cos(I)
  const x = (cw * cn - sw * sn * ci) * xp + (-sw * cn - cw * sn * ci) * yp
  const y = (cw * sn + sw * cn * ci) * xp + (-sw * sn + cw * cn * ci) * yp
  return Math.atan2(y, x)
}

function atPlanet() {
  return P.travel.value >= TRAVEL_FIRST_PLANET
}

// Farbe eines Systemplaneten: im Set "Original" aus planets.js, sonst aus der Lichtpalette
function solarColor(k, alpha = 1) {
  const set = colorSet()
  const pl = SOLAR_PLANETS[k]
  if (!set.light || pl.hidden) {
    const c = color(pl.color)
    c.setAlpha(alpha)
    return c
  }
  const e = set.light[k % set.light.length]
  const hue = ((e[0] + ((k % 3) - 1) * (e[1] * 0.6 + 8)) % 360 + 360) % 360
  const sat = (e[2] === undefined ? 100 : e[2]) * 0.75
  return color(hue, sat, 90, alpha)
}

// Sonnenfarben: heiß, kühl, Korona
function solarPalette() {
  const set = colorSet()
  if (!set.light) return { hot: [1, 0.93, 0.6], cool: [0.95, 0.5, 0.05], corona: [1, 0.75, 0.3] }
  const [hue, , sat = 100] = set.light[0]
  return {
    hot: rgb(color(hue, sat * 0.35, 100)),
    cool: rgb(color((hue + 348) % 360, sat * 0.95, 80)),
    corona: rgb(color(hue, sat * 0.6, 100))
  }
}

// Streifenfarben eines Gasriesen aus seiner Grundfarbe
function bandColors(base) {
  return [base.map(v => v * 0.5), base.map(v => v + (1 - v) * 0.6)]
}

// Aussehen in der Planetenszene
function planetLook(k) {
  const pl = SOLAR_PLANETS[k]
  if (pl.hidden) return randomLook(random(1500, 15000))
  return { index: k, size: pl.size * BIG_PLANET_SCALE, ...pl.look }
}

// Der Zufallsplanet: wird wie früher jedes Mal neu ausgewürfelt
function randomLook(size) {
  const moon = random(16) > 5
    ? { x: random(3, 8), y: random(3, 8), z: random(3, 8), size: random(0.1, 0.33), speed: random(0.005, 0.01) }
    : null
  return { index: -1, size, rings: floor(random(0, 12)), moon, texture: floor(random(PLANET_TEXTURES.length)) }
}

class SolarSystem {
  constructor() {
    this.logScale = Math.log(SOLAR_ALONE.scale)
    this.focus = createVector(0, 0, 0)      // Blickpunkt im System
    this.world = createVector(...SOLAR_ALONE.world)   // dort liegt der Blickpunkt in der Welt
    this.blend = SOLAR_ALONE.blend
    this.trail = SOLAR_ALONE.trail
    this.sunSize = SOLAR_ALONE.sun
    this.time = 0
    this.realStartJD = julianDate(new Date())   // "Realistic": Datum beim Einschalten …
    this.realStartTime = 0                      // … und Stand der Systemuhr dazu
    this.lastFocus = -1
    this.lastTarget = createVector(0, 0, 0)
    this.pos = SOLAR_PLANETS.map(() => createVector(0, 0, 0))
    this.vis = SOLAR_PLANETS.map(() => 1)   // der angeflogene Planet verschwindet in der großen Szene
    this.trails = SOLAR_PLANETS.map(() => ({ xyz: new Float32Array(TRAIL_LENGTH * 3), head: 0, count: 0 }))
    this.place()
  }

  get scale() {
    return Math.exp(this.logScale)
  }

  // Simuliertes Datum im Modus "Realistic"
  realJD() {
    return this.realStartJD + (this.time - this.realStartTime) * DAYS_PER_TICK
  }

  realDateText() {
    return new Date((this.realJD() - 2440587.5) * 86400000).toLocaleDateString('de-DE')
  }

  // Haken "Realistic": ab jetzt die echten Stellungen von heute; alte Spuren passen nicht mehr
  setRealistic() {
    this.realStartJD = julianDate(new Date())
    this.realStartTime = this.time
    for (const t of this.trails) t.count = 0
  }

  // Bahn aus planets.js, oder mit "Realistic" die echte Länge zum simulierten Datum
  place() {
    const real = P.realOrbitCheck.value
    const jd = real ? this.realJD() : 0
    SOLAR_PLANETS.forEach((pl, k) => {
      const angle = real && pl.elements ? heliocentricLongitude(pl.elements, jd) : this.time * 0.1 * pl.speed
      this.pos[k].set(pl.radius * cos(angle), cos(angle) * pl.size * 5, pl.radius * sin(angle))
    })
  }

  recordTrails() {
    SOLAR_PLANETS.forEach((pl, k) => {
      if (pl.hidden) return
      const t = this.trails[k]
      const n = t.head * 3
      t.xyz[n] = this.pos[k].x
      t.xyz[n + 1] = this.pos[k].y
      t.xyz[n + 2] = this.pos[k].z
      t.head = (t.head + 1) % TRAIL_LENGTH
      t.count = Math.min(t.count + 1, TRAIL_LENGTH)
    })
  }

  // Ort in der Welt und sichtbare Größe des kleinen Planeten k: dort übernimmt der große
  handOver(k) {
    const s = this.scale
    const p = this.pos[k]
    return {
      pos: createVector(this.world.x + s * (p.x - this.focus.x), this.world.y + s * (p.y - this.focus.y), this.world.z + s * (p.z - this.focus.z)),
      radius: SOLAR_PLANETS[k].size * s * this.vis[k] * this.blend
    }
  }

  // Position der Sonne in der Welt
  sunWorld() {
    const s = this.scale
    return createVector(this.world.x - s * this.focus.x, this.world.y - s * this.focus.y, this.world.z - s * this.focus.z)
  }

  update() {
    // Systemuhr nach dem Regler "Orbit"; die Spuren bekommen einen Punkt je Takt
    const before = Math.floor(this.time)
    this.time += orbitFactor() * Math.min(deltaTime, 100) / (1000 / 60)
    this.place()
    if (Math.floor(this.time) !== before) this.recordTrails()

    const travel = P.travel.value
    const k = travel >= TRAVEL_FIRST_PLANET ? travel - TRAVEL_FIRST_PLANET : -1
    const stage = k >= 0 ? SOLAR_PLANET : travel === TRAVEL_SYSTEM ? SOLAR_SYSTEM : SOLAR_ALONE
    const scale = k >= 0 ? SOLAR_PLANET.sunDistance / SOLAR_PLANETS[k].radius : stage.scale
    const target = k >= 0 ? this.pos[k] : createVector(0, 0, 0)

    // Der angeflogene Planet bewegt sich weiter: diese Bewegung direkt mitnehmen
    if (k >= 0 && k === this.lastFocus) {
      this.focus.add(target.x - this.lastTarget.x, target.y - this.lastTarget.y, target.z - this.lastTarget.z)
    }
    this.lastFocus = k
    this.lastTarget.set(target)

    // Hineinzoomen: Blickpunkt schnell, Größe langsam; Hinauszoomen umgekehrt.
    // So bleibt der Zielplanet auf dem Weg immer näher als am Anfang.
    const growing = Math.log(scale) > this.logScale
    this.logScale = lerp(this.logScale, Math.log(scale), growing ? 0.012 : 0.05)
    this.focus.lerp(target, growing ? 0.05 : 0.012)
    this.world.lerp(stage.world[0], stage.world[1], stage.world[2], 0.03)
    this.blend = lerp(this.blend, stage.blend, 0.03)
    this.trail = lerp(this.trail, stage.trail, 0.03)
    this.sunSize = lerp(this.sunSize, stage.sun, 0.03)
    for (let i = 0; i < this.vis.length; i++) this.vis[i] = lerp(this.vis[i], i === k ? 0 : 1, 0.05)
  }

  // Ins System wechseln: alles Folgende in Systemkoordinaten
  enter() {
    push()
    translate(this.world.x, this.world.y, this.world.z)
    scale(this.scale)
    translate(-this.focus.x, -this.focus.y, -this.focus.z)
  }

  show() {
    const palette = solarPalette()
    this.enter()

    const sunR = SOLAR_SUN.size * this.sunSize
    drawSun(sunR, palette.hot, palette.cool, level)
    addClickTarget('sun', -1, sunR * 1.4, 22)

    SOLAR_PLANETS.forEach((pl, k) => {
      const r = pl.size * this.vis[k] * this.blend
      if (r < 0.01) return
      const p = this.pos[k]
      const base = rgb(solarColor(k))
      const [color1, color2] = bandColors(base)
      push()
      translate(p.x, p.y, p.z)
      drawPlanetBody(r, [-p.x, -p.y, -p.z], {
        color: pl.look && pl.look.bands ? color1 : base,
        color2,
        bands: pl.look && pl.look.bands,
        atmo: base,
        atmoStrength: pl.hidden ? 0 : 0.7
      }, 24, 16)
      if (this.vis[k] > 0.5 && this.blend > 0.5) addClickTarget('planet', k, r, pl.hidden ? 10 : 14)
      if (pl.look && pl.look.disc) {
        rotateX(HALF_PI - 0.45)
        drawRingDisc(r * 2.3, 0.55, color2)
      }
      pop()
    })

    // Spuren wie in planets.js (den Strahl der Sonne gibt es hier auf Meisters Wunsch nicht)
    if (this.trail * this.blend > 0.01) {
      noFill()
      strokeWeight(0.9)
      SOLAR_PLANETS.forEach((pl, k) => {
        const t = this.trails[k]
        if (pl.hidden || t.count < 3) return
        stroke(solarColor(k, this.trail * this.blend * this.vis[k]))
        beginShape()
        const start = (t.head - t.count + TRAIL_LENGTH) % TRAIL_LENGTH
        for (let i = 1; i < t.count - 1; i++) {
          const n = ((start + i) % TRAIL_LENGTH) * 3
          vertex(t.xyz[n], t.xyz[n + 1] + (t.count - i) * TRAIL_DRIFT, t.xyz[n + 2])
        }
        endShape()
      })
    }
    pop()
  }

  // Korona als Letztes im Bild: sie ist halbdurchsichtig und darf nichts verdecken
  showCorona() {
    this.enter()
    const sunR = SOLAR_SUN.size * this.sunSize
    drawCorona(sunR * 1.9, sunR, solarPalette().corona, 0.85 + level * 0.8)
    pop()
  }
}

// Regler "Travel": Stufe wechseln
function applyTravel(value, before) {
  modeChangedAt = millis()
  if (value >= TRAVEL_FIRST_PLANET) {
    // Der bisherige große Planet schrumpft wie beim Verlassen in die Figur
    if (before >= TRAVEL_FIRST_PLANET) {
      leavingPlanet = planet
      leavingPlanet.leaving = true
    }
    // Der neue übernimmt Ort und Größe des kleinen Planeten; der kleine verschwindet
    const k = value - TRAVEL_FIRST_PLANET
    planet = new Planet(planetLook(k), solar.handOver(k))
    solar.vis[k] = 0
    sterne.setStarsPlanet()
    easycam.setRotation([-0.5, 0, -0.5, 0], 6000)
    setParam('rotateSliderX', 1000000 / planet.size)
    setParam('rotateCheck', true)
    easycam.setDistance(950, 3000)
    setParam('spaceCheck', true)
    return
  }
  if (before >= TRAVEL_FIRST_PLANET) {
    sterne.setStars()
    setParam('spaceSlider', 50000)
    easycam.setRotation([-0.5, 1, -1, 0], 3000)
  }
  easycam.setDistance(value === TRAVEL_SYSTEM ? 2400 : 1500, 3000)
}

// ---- Klicks in die Szene ----
// Beim Zeichnen merkt sich jedes klickbare Ding Lage und Größe auf dem Bildschirm.
// Ein Klick trifft das nächstliegende Ding unter der Maus.

let clickTargets = []
let pointerAt = null

// Registriert den Ursprung des gerade gezeichneten Objekts (radius in Objektmaßen).
function addClickTarget(kind, index, radius, minPixels) {
  const m = _renderer.uMVMatrix.mat4
  const p = _renderer.uPMatrix.mat4
  const vx = m[12], vy = m[13], vz = m[14]
  const w = p[3] * vx + p[7] * vy + p[11] * vz + p[15]
  if (w <= 0) return   // hinter der Kamera
  const cx = p[0] * vx + p[4] * vy + p[8] * vz + p[12]
  const cy = p[1] * vx + p[5] * vy + p[9] * vz + p[13]
  const pixels = radius * Math.hypot(m[0], m[1], m[2]) * Math.abs(p[5]) * height / 2 / w
  clickTargets.push({
    kind, index, w,
    x: (cx / w + 1) / 2 * width,
    y: (1 - cy / w) / 2 * height,
    r: Math.max(pixels * 1.15, minPixels)
  })
}

function sceneTargetAt(x, y) {
  let best = null
  for (const t of clickTargets) {
    if (Math.hypot(x - t.x, y - t.y) > t.r) continue
    if (!best || t.w < best.w) best = t
  }
  return best
}

// Was ein Klick auf das Ding bewirken würde (null = nichts)
function clickTravel(target) {
  if (!target) return null
  const travel = P.travel.value
  if (target.kind === 'sun') return travel === TRAVEL_SYSTEM ? null : TRAVEL_SYSTEM
  if (target.kind === 'planet') return TRAVEL_FIRST_PLANET + target.index
  if (target.kind === 'figure') return travel >= TRAVEL_FIRST_PLANET ? TRAVEL_SYSTEM : travel === TRAVEL_SYSTEM ? TRAVEL_ALONE : null
  return null   // großer Planet: verdeckt nur, was dahinter liegt
}

function setupSceneClicks() {
  const el = cnv.elt
  const local = e => {
    const rect = el.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  let down = null
  let lastClick = 0
  el.addEventListener('pointerdown', e => { down = local(e) })
  el.addEventListener('pointermove', e => { pointerAt = local(e) })
  el.addEventListener('pointerleave', () => { pointerAt = null })
  el.addEventListener('pointerup', e => {
    if (!down) return
    const up = local(e)
    const moved = Math.hypot(up.x - down.x, up.y - down.y)
    down = null
    // Ziehen dreht die Kamera; der zweite Klick eines Doppelklicks (Kamera zurück) zählt nicht
    const now = performance.now()
    if (moved > 6 || now - lastClick < 350) return
    lastClick = now
    const travel = clickTravel(sceneTargetAt(up.x, up.y))
    if (travel !== null) setParam('travel', travel)
  })
}

// Am Ende jedes Bildes: Hand-Zeiger über klickbaren Dingen
function updateSceneCursor() {
  const clickable = pointerAt && clickTravel(sceneTargetAt(pointerAt.x, pointerAt.y)) !== null
  cnv.elt.style.cursor = clickable ? 'pointer' : ''
}
