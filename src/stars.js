// Sterne: im freien Raum fliegen sie vorbei (SpaceTravel), im PlanetMode
// bilden sie eine Hülle um den Planeten und ordnen sich auf Peaks neu.

// Sterne gleicher Transparenz werden gesammelt und zusammen gezeichnet:
// 16 Zeichenbefehle statt einem je Stern.
const STAR_ALPHA_STEPS = 16

class Stars {
  constructor(amount) {
    this.amount = amount
    this.particles = []
    this.lerpSpace = createVector(0, 0, 0)
    this.tempParticles = this.aroundPlanet()
    this.buckets = Array.from({ length: STAR_ALPHA_STEPS + 1 }, () => [])
    this.counter = new PeakCounter()
  }

  setStars() {
    const space = (width + height) * 2
    this.particles = []
    for (let i = 0; i < this.amount; i++) {
      this.particles.push(createVector(random(-space, space), random(-space, space), random(-space, space)))
    }
  }

  setStarsPlanet() {
    this.particles = this.aroundPlanet()
  }

  // Zufällige Punkte in einer Hülle um den Planeten
  aroundPlanet() {
    const list = []
    const space = planet.size / 4
    for (let i = 0; i < this.amount; i++) {
      const p = createVector(random(-space, space), random(-space, space), random(-space, space))
      const getAround = createVector(0, 0, 0).sub(p).normalize().mult(planet.size * random(1.3, 1.618))
      list.push(p.add(getAround))
    }
    return list
  }

  show() {
    const stars = this.particles
    for (const bucket of this.buckets) bucket.length = 0
    const collect = (p, alpha) => {
      this.buckets[Math.round(constrain(alpha, 0, 1) * STAR_ALPHA_STEPS)].push(p)
    }

    push()
    translate(planet.planetX, planet.planetY, planet.planetZ) // Sterne werden mit dem Planet verschoben

    if (atPlanet()) {
      if (this.counter.countMe(8)) this.tempParticles = this.aroundPlanet()   // Neue SternPosition
      strokeWeight(1 + map2(level, 0, 1, 1.5, 150, 2, 2))

      // Warte mit Sternanimation, dann zur neuen Position gleiten
      // (Idee: weich anfahren mit rampUp(0.01, 0.07) statt festem Faktor)
      const target = this.tempParticles
      const moving = waitFuncFor(9000) && floor(stars[0].x) !== floor(target[0].x)
      for (let i = 0; i < stars.length; i++) {
        const p = stars[i]
        if (moving) p.lerp(target[i], 0.1)
        collect(p, map(dist(-planet.planetX, -planet.planetY, -planet.planetZ, p.x, p.y, p.z), 0, planet.size * 2, 1, 0))
      }
    } else {
      const space = (width + height) * 2
      const travel = P.spaceCheck.value
      const speed = P.spaceSlider.value / 1000
      strokeWeight(3.33)
      for (const p of stars) {
        p.add(this.lerpSpace)
        if (travel) {
          this.lerpSpace.y = lerp(this.lerpSpace.y, speed, 0.002)
          // SternArray Reset Y Achse
          if (p.y > space) {
            p.y = -space
            p.x = random(-space, space)
          }
        } else {
          this.lerpSpace.y = lerp(this.lerpSpace.y, 0, 0.0001) // WarpBremse
        }
        collect(p, map(dist(0, 0, 0, p.x, p.y, p.z), 0, space, 1, 0))
      }
    }

    const gray = colorSet().stars
    for (let b = 1; b <= STAR_ALPHA_STEPS; b++) {
      const bucket = this.buckets[b]
      if (bucket.length === 0) continue
      stroke(gray, b / STAR_ALPHA_STEPS)
      beginShape(POINTS)
      for (const p of bucket) vertex(p.x, p.y, p.z)
      endShape()
    }
    pop()
  }
}

function rampUp(value, t) {
  return lerp(value, 1, t)
}
