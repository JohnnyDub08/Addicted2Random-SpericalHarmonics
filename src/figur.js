// Die Figur: Kugel, deren Radius aus vier Sinus-/Kosinus-Termen (m0..m7) entsteht.
// Das Gitter wird je Auflösung einmal gebaut; pro Frame werden nur die Punkte
// neu gerechnet und in einem Zeichenbefehl an die Grafikkarte geschickt.

// Stellung Modes: je Band eine Grundform. row(sinPhi, cosPhi) ist der Verlauf von
// Pol zu Pol, waves die Zahl der Wellen rund um die Achse.
const MODE_SHAPES = [
  { row: (s, c) => (3 * c * c - 1) / 2, waves: 0 },             // Bass: gestaucht / gestreckt
  { row: (s, c) => s * (5 * c * c - 1) * 0.6, waves: 1 },       // untere Mitten: kippt
  { row: (s, c) => s * s * (7 * c * c - 1) * 0.5, waves: 2 },   // Mitten: vier Buckel je Halbkugel
  { row: (s, c) => Math.pow(s, 6), waves: 6 }                   // obere Mitten: sechs Zacken am Äquator
]
const MODE_GAIN = 0.1   // FFTStrength 10 ergibt eine Grundform mit Ausschlag 1

class Figur {
  constructor() {
    this.rotateShape = 0   // Drehung zum Planeten
    this.geometries = {}   // Gitter je Auflösung
    this.ampHistory = []   // Lautstärke-Verlauf für die Spur
    this.centerVec = createVector(1, 0, 0)
    this.planetVec = createVector(0, 0, 0)
  }

  // Gitter aus total Streifen. Jeder Streifen hat eigene Punkte (obere und untere
  // Reihe), weil die untere Reihe die Normalen der oberen mitbenutzt.
  geometry(total) {
    if (this.geometries[total]) return this.geometries[total]

    const g = new p5.Geometry()
    g.gid = 'a2rFigur' + total
    g.strokeIndices = []   // Drahtgitter: Längs- und Querlinien
    const perStrip = (total + 1) * 2
    for (let i = 0; i < total; i++) {
      for (let j = 0; j <= total; j++) {
        for (let below = 0; below < 2; below++) {
          g.vertices.push(createVector(0, 0, 0))
          g.vertexNormals.push(createVector(0, 0, 0))
          // Texturkoordinaten gehören dazu: der Licht-Shader liest sie bei jedem Punkt,
          // ohne eigene bliebe der kleinere Puffer der zuletzt gezeichneten Kugel aktiv.
          g.uvs.push(j / total, (i + below) / total)
        }
      }
    }
    for (let i = 0; i < total; i++) {
      for (let j = 0; j < total; j++) {
        const a = i * perStrip + j * 2   // a oben, a+1 unten, a+2 / a+3 die Nachbarn
        g.faces.push([a, a + 1, a + 2], [a + 1, a + 3, a + 2])
        g.strokeIndices.push([a, a + 2], [a, a + 1])
      }
    }
    g.grid = new Float32Array((total + 1) * total * 3)   // Punkte des Kugelgitters
    g.colR = new Float32Array(total)
    g.cosT = new Float32Array(total)
    g.sinT = new Float32Array(total)

    // Grundformen für die Stellung Modes: vier Kugelflächenfunktionen, jede als
    // Produkt aus einem Anteil je Reihe (phi) und einem je Spalte (theta).
    g.modeRow = MODE_SHAPES.map(shape => {
      const row = new Float32Array(total + 1)
      for (let i = 0; i <= total; i++) row[i] = shape.row(Math.sin(i / total * Math.PI), Math.cos(i / total * Math.PI))
      return row
    })
    g.modeCol = MODE_SHAPES.map(shape => {
      const column = new Float32Array(total)
      for (let j = 0; j < total; j++) column[j] = Math.cos(shape.waves * j / total * Math.PI * 2)
      return column
    })
    return (this.geometries[total] = g)
  }

  // Relief: ein Wert je Reihe, der auf den Radius kommt
  relief(i, total) {
    switch (P.reliefSlider.value) {
      case RELIEF_SPECTRUM:   // Bass an einem Pol, Höhen am anderen (Frequenzen logarithmisch verteilt)
        return spectrum[Math.floor(Math.pow(700, i / total))] / 255
      case RELIEF_HISTORY:    // die letzten zwei Sekunden Lautstärke wandern von Pol zu Pol
        return aA.history[Math.floor(i / total * (HISTORY_LENGTH - 1))] * 3
      default:                // Wellenform
        return waveform[i]
    }
  }

  sphaere(m, sSize) {
    const total = P.resCheck.value ? 100 : 50
    const g = this.geometry(total)
    const scale = 60 * sSize
    const wave = P.waveSlider.value / 50
    const grid = g.grid
    const modes = P.bandsSlider.value === BANDS_MODES
    const sphere = P.sphereCheck.value   // glatte Kugel als Grundform, m-Regler ohne Wirkung
    const weight = [0, 0, 0, 0]   // Stärke der vier Grundformen in dieser Reihe

    // Zwei Terme hängen nur von der Spalte ab (theta) ...
    for (let j = 0; j < total; j++) {
      const theta = j / total * TWO_PI
      g.colR[j] = sphere ? 1 : pow(sin(m[4] * theta), m[5]) + pow(cos(m[6] * theta), m[7])
      g.cosT[j] = cos(theta)
      g.sinT[j] = sin(theta)
    }
    // ... und zwei nur von der Reihe (phi).
    for (let i = 0; i <= total; i++) {
      const phi = i / total * PI
      let rowR = sphere ? 1 : pow(sin(m[0] * phi), m[1]) + pow(cos(m[2] * phi), m[3])
      if (wave > 0) rowR += this.relief(i, total) * wave
      if (modes) for (let k = 0; k < 4; k++) weight[k] = aA.mov(k) * MODE_GAIN * g.modeRow[k][i]
      const sinPhi = sin(phi) * scale
      const cosPhi = cos(phi) * scale
      for (let j = 0; j < total; j++) {
        let r = rowR + g.colR[j]
        if (modes) for (let k = 0; k < 4; k++) r += weight[k] * g.modeCol[k][j]
        const n = (i * total + j) * 3
        grid[n] = r * sinPhi * g.cosT[j]
        grid[n + 1] = r * cosPhi
        grid[n + 2] = r * sinPhi * g.sinT[j]
      }
    }

    let a = 0
    for (let i = 0; i < total; i++) {
      for (let j = 0; j <= total; j++) {
        const top = (i * total + j % total) * 3
        const bottom = top + total * 3
        g.vertices[a].set(grid[top], grid[top + 1], grid[top + 2])
        g.vertices[a + 1].set(grid[bottom], grid[bottom + 1], grid[bottom + 2])
        g.vertexNormals[a].set(grid[top], grid[top + 1], grid[top + 2])
        g.vertexNormals[a + 1].set(grid[top], grid[top + 1], grid[top + 2])
        a += 2
      }
    }
    g.dirtyFlags.vertices = true
    g.dirtyFlags.vertexNormals = true

    if (P.wireCheck.value) {
      g._edgesToVertices()
      g.dirtyFlags.lineVertices = true
      g.dirtyFlags.lineNormals = true
      noFill()
      strokeWeight(0.7)
      stroke(colorSet().stars)
    } else {
      noStroke()
      specularMaterial(...colorSet().figur, 0.96)
    }
    model(g)
  }

  show() {
    const planetMode = atPlanet()
    push()
    if (P.travel.value > TRAVEL_ALONE) addClickTarget('figure', -1, 150, 30)   // Klick = eine Stufe zurück
    this.planetVec.set(planet.planetX, planet.planetY, 0)
    let shapeRot = this.centerVec.angleBetween(this.planetVec)
    if (isNaN(shapeRot)) shapeRot = 1  // Hack wegen verschwinden der Figur

    // Drehung zum Planeten
    if (planetMode) {
      this.rotateShape = stopFuncAfter(3000) ? lerp(this.rotateShape, shapeRot, 0.03) : shapeRot
    } else {
      this.rotateShape = lerp(this.rotateShape, 0, 0.01)
    }
    rotateZ(this.rotateShape)
    this.sphaere(aA.m, sSize)
    pop()

    if (!planetMode && P.spaceCheck.value) {
      push()
      rotateZ(this.rotateShape)
      this.showTrail()
      pop()
    }
  }

  showTrail() {
    const history = this.ampHistory
    const speed = P.spaceSlider.value / 1000
    history.push(level)

    const maxArray = 50
    const dis = 50 + speed
    const offSet = 450

    noStroke()
    specularMaterial(100, 0.3)
    beginShape(LINES)
    vertex(0, offSet - 200, 0)
    for (let i = 0; i < history.length; i++) {
      const amp = floor(map(history[i], 0, 1, 1, 5 * speed))
      const y = offSet + maxArray * dis - i * dis
      for (let j = 0; j <= TWO_PI; j += PI / 6) {     // Kreisförmiger Trail
        const x = amp * cos(j)
        const z = amp * sin(j)
        normal(x, y, z)
        vertex(x, y, z)
      }
    }
    endShape()
    if (history.length > maxArray) history.shift()
  }
}
