// Planetenszene: großer Planet mit Ringen, Mond und (als Option) Textur.
// Sein Aussehen kommt aus dem Sonnensystem (src/solarsystem.js, planetLook).

const PLANET_TEXTURES = [
  'moon0.jpeg', 'moon1.jpeg', 'moon2.jpeg', 'moon3.jpeg', 'moon4.jpeg', 'moon5.jpeg',
  'moon6.jpeg', 'moon7.jpeg', 'moon8.jpeg', 'moon9.jpeg', 'moon10.png', 'moon11.png',
  'moon12.png', 'moon13.png', 'moon14.png', 'moon15.png'
]
const planetTextures = []   // Bilder, erst geladen, wenn ein Planet sie braucht

function planetTexture(index) {
  if (planetTextures[index] === undefined) {
    planetTextures[index] = null
    loadImage('textures/' + PLANET_TEXTURES[index], img => { planetTextures[index] = img })
  }
  return planetTextures[index]
}

class Planet {
  // from (nur bei der Reise im System): Ort in der Welt und Größe des kleinen Planeten.
  // Dort übernimmt der große Planet und gleitet von da auf seine Bahn.
  constructor(look, from) {
    this.look = look
    const size = look.size
    this.size = size
    this.dist = size + size * 0.2
    this.maxCam = size * 0.5
    this.planetSize = 1
    this.planetDist = 1
    this.maxDistCam = 3000
    this.planetX = 0
    this.planetY = 0
    this.planetZ = 0
    this.leaving = false                    // true: wird von einem neuen Planeten abgelöst und schrumpft
    this.offset = createVector(0, 0, 0)     // vom Übergabeort zur Bahn, gleitet auf 0
    this.rotationState = (frameCount / (size * 0.1)) % TWO_PI
    if (from) {
      this.planetSize = Math.max(from.radius, 1)
      this.planetDist = from.pos.mag()
      this.offset.set(
        from.pos.x - this.planetDist * cos(this.rotationState),
        from.pos.y - this.planetDist * sin(this.rotationState),
        from.pos.z)
      // Lage schon jetzt setzen: Figur und Sterne lesen sie im Bild vor update()
      this.planetX = from.pos.x
      this.planetY = from.pos.y
      this.planetZ = from.pos.z
    }
    this.rings = look.rings
    this.hasMoon = Boolean(look.moon)
    if (this.hasMoon) {
      this.moonX = look.moon.x
      this.moonY = look.moon.y
      this.moonZ = look.moon.z
      this.moonSize = size * look.moon.size
      this.moonSpeed = look.moon.speed
    }
  }

  // Bewegung: läuft immer, auch wenn der Hintergrund ausgeblendet ist
  update() {
    const arriving = atPlanet() && !this.leaving
    if (arriving) {
      this.planetDist = lerp(this.planetDist + P.distSlider.value, this.dist, 0.03)
      this.planetSize = lerp(this.planetSize, this.size, 0.01)
      this.maxDistCam = lerp(this.maxDistCam, this.maxCam, 0.01)
    } else {
      this.planetDist = lerp(this.planetDist, 0, 0.05)
      this.planetSize = lerp(this.planetSize, 0, 0.1)
      this.maxDistCam = lerp(this.maxDistCam, 3000, 0.01)
    }
    if (!this.leaving) easycam.setDistanceMax(this.maxDistCam)
    this.offset.mult(1 - (arriving ? 0.03 : 0.05))

    this.rotationState = (frameCount / (this.size * 0.1)) % TWO_PI
    this.planetX = this.planetDist * cos(this.rotationState) + this.offset.x + 0.0000000001 //NaN Hack
    this.planetY = this.planetDist * sin(this.rotationState) + this.offset.y + 0.0000000001
    this.planetZ = this.offset.z
  }

  show() {
    const planetMode = atPlanet() && !this.leaving
    push()
    translate(this.planetX, this.planetY, this.planetZ)
    //rotateY(frameCount * 0.0001) // Drehung um eigene Achse
    //rotateZ(frameCount * 0.01); //WegenTextur

    let planetCol = map2(this.rotationState, 0, TWO_PI, 50, 200, 2, 2)
    let pump = 1
    if (planetMode && this.planetDist >= this.planetSize) {
      planetCol = map2(level, 0, 1, 50, 150, 3, 2)
      pump = map2(level, 0, 1, 1, 1.1, 7, 0)
    }

    if (planetMode) {
      this.showRings()
      if (this.hasMoon) this.showMoon()
    }

    // Körper: Tag- und Nachtseite nach der Sonne, Atmosphäre am Rand (src/shaders.js).
    // Der Zufallsplanet nimmt wie früher seine Farbe aus den Lichtern.
    const look = this.look
    const base = rgb(look.index >= 0 ? solarColor(look.index) : color(col5, col5Sat, 100))
    const [color1, color2] = bandColors(base)
    const sun = solar.sunWorld().sub(this.planetX, this.planetY, this.planetZ)
    /* Idee: Texturen durchwechseln
    let textures = floor((frameCount * 0.01) % tex.length)
    texture(tex[textures]) */
    const radius = this.planetSize * pump
    drawPlanetBody(radius, [sun.x, sun.y, sun.z], {
      color: look.bands ? color1 : base,
      color2,
      bands: look.bands,
      texture: P.planetTexCheck.value && !look.bands ? planetTexture(look.texture) : null,
      tint: look.tint ? rgb(look.tint) : base,
      atmo: base,
      atmoStrength: 0.9,
      shine: P.lichtCheck.value,
      bright: 0.35 + 0.8 * Math.min(planetCol, 100) / 100
    }, 64, 48)
    addClickTarget('planetScene', -1, radius, 0)   // verdeckt, was dahinter liegt

    if (look.disc) {
      rotateX(PI / 2)
      rotateY(PI / 4)
      drawRingDisc(radius * 2.3, 0.55, color2)
    }
    pop()
  }

  showRings() {
    push()
    rotateX(PI / 2)
    rotateY(PI / 4)
    stroke(col, colSat, 255)
    noFill()
    const ringDistance = this.size * 0.618
    for (let i = 3; i < this.rings; i++) {
      strokeWeight((i / 3 + 3) * (level + 1))
      this.circleWave(this.planetSize + i * ringDistance, i * ringDistance / 3)
    }
    pop()
  }

  showMoon() {
    push()
    const speed = frameCount * this.moonSpeed
    const x = this.size * this.moonX * cos(speed)
    const y = this.size * this.moonY * sin(speed)
    const z = this.size * this.moonZ * map(cos(speed), -PI, PI, -PI / 9, PI / 9)
    rotateX(PI / 2)
    translate(x, y, z)  //x - planet.size
    rotateX(-PI / 2)
    rotateY(-speed)

    //noLights()
    //ambientLight(127);
    //pointLight(255, 0, 255, -1, 0.5, 0)
    //texture(tex[this.moonTex])    Idee: Textur auch auf dem Mond
    //specularMaterial(255)
    noStroke()
    sphere(this.moonSize * map2(level, 0, 1, 1, 9, 2, 0))
    pop()
  }

  // Ring, dessen Radius der Wellenform folgt (zwei gespiegelte Halbkreise)
  circleWave(size, strength) {
    for (let side = -1; side <= 1; side += 2) {
      beginShape()
      for (let i = 0; i <= 180; i++) {
        const index = floor(map(i, 0, 180, 0, waveform.length - 1))
        const r = map(waveform[index], -1, 1, size - strength, size + strength)
        vertex(r * sin(radians(i)) * side, r * cos(radians(i)))
      }
      endShape()
    }
  }
}
