// Kamera: eine EasyCam für die ganze Laufzeit.

let easycam
const autoCamCounter = new PeakCounter()

function setPerspective() {
  const eyeZ = height / 2 / tan(PI / 6)
  perspective(PI / 3, width / height, eyeZ / 10, 1500000) // weit genug für das Sonnensystem
}

function setupCamera() {
  // simple Kamera ohne Rechtsklick
  easycam = createEasyCam({ distance: 900, center: [0, 0, 0], rotation: [0.5, -0.5, 0, 0] })
  easycam.setDistanceMin(300)
  easycam.setDistanceMax(3000)
  easycam.setRotation([-1, -0.5, 0.5, -0.5], 10000)
  easycam.setDistance(1000, 10000)
  setPerspective()
  document.oncontextmenu = () => false
}

// Nach einer Größenänderung: dieselbe Kamera auf die neue Fläche setzen und neu einfliegen.
function resizeCamera() {
  easycam.setViewport([0, 0, width, height])
  easycam.setState({ distance: 600, center: [0, 0, 0], rotation: [1, 0, 0, 0] }, 0)
  easycam.setDistanceMin(300)
  easycam.setDistanceMax(3000)
  easycam.setRotation([0, -0.5, 0, 0], 6000)
  easycam.setDistance(300, 3000)
  setPerspective()
}

function updateCamera() {
  if (P.rotateCheck.value) {
    easycam.rotateX(P.rotateSliderX.value / 100000)
    easycam.rotateY(P.rotateSliderY.value / 100000)
    easycam.rotateZ(P.rotateSliderZ.value / 100000)
  }

  // AutoCam: bei jedem zwölften Peak eine neue zufällige Kamerafahrt
  if (P.autoCamCheck.value && autoCamCounter.countMe(12)) {
    const maxDistance = atPlanet() ? planet.dist - planet.size : 1500
    easycam.setState({
      distance: random(400, maxDistance),
      center: [0, 0, 0],
      rotation: [random(-1, 1), random(-1, 1), random(-1, 1), random(-1, 1)]
    }, 3333)
  }
}
