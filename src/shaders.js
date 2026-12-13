// Shader für Sonne, Korona, Planeten und Saturnring.
// GLSL ES 1.0 (WebGL 1), wie p5.js 1.4 es verwendet. Jeder Shader benutzt nur
// Attribute, die p5-Kugeln und -Flächen liefern (Position, Normale, Texturkoordinate).

const GLSL_PRECISION = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`

// Rauschen (Wertrauschen und fbm = mehrere Lagen Rauschen übereinander)
const GLSL_NOISE = `
float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
                 mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
                 mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}
`

// Gemeinsamer Vertex-Shader. Richtungen werden schon hier normiert, damit keine
// großen Zahlen (das System reicht weit hinaus) in den Fragment-Shader gelangen.
const GLSL_VERTEX = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aTexCoord;
uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
uniform mat3 uNormalMatrix;
uniform vec3 uSunDir;      // Richtung zur Sonne im Objektraum
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vSun;
varying vec3 vLocal;
varying vec2 vUv;
void main() {
  vec4 viewPos = uModelViewMatrix * vec4(aPosition, 1.0);
  gl_Position = uProjectionMatrix * viewPos;
  vNormal = normalize(uNormalMatrix * aNormal);
  vView = normalize(-viewPos.xyz);
  vSun = normalize((uModelViewMatrix * vec4(uSunDir, 0.0)).xyz);
  vLocal = aPosition;
  vUv = aTexCoord;
}
`

// 1. Sonnenoberfläche: fließendes, brodelndes Rauschen, selbstleuchtend
const GLSL_SUN = GLSL_PRECISION + GLSL_NOISE + `
uniform float uTime;
uniform vec3 uHot;
uniform vec3 uCool;
uniform float uPulse;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;
void main() {
  float nv = max(dot(normalize(vNormal), normalize(vView)), 0.0);
  vec3 p = vLocal * 3.0;
  float flow = fbm(p + vec3(0.0, uTime * 0.15, 0.0) + fbm(p * 1.7 - uTime * 0.1));
  float cells = fbm(vLocal * 12.0 + uTime * 0.3);
  float heat = clamp(flow * 1.2 + cells * 0.4 - 0.25, 0.0, 1.0);
  vec3 c = mix(uCool, uHot, heat);
  c *= mix(0.55, 1.15, sqrt(nv));          // Randverdunklung
  c += uHot * uPulse * 0.35;
  gl_FragColor = vec4(c, 1.0);
}
`

// 2. Korona: größere Kugel, leuchtet nur rund um den Sonnenrand
const GLSL_CORONA = GLSL_PRECISION + GLSL_NOISE + `
uniform vec3 uColor;
uniform float uInner;      // Sonnenradius / Koronaradius
uniform float uStrength;
uniform float uTime;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;
void main() {
  float nv = dot(normalize(vNormal), normalize(vView));
  if (nv < 0.0) discard;                       // nur die Vorderseite
  float s = sqrt(max(0.0, 1.0 - nv * nv));     // Abstand von der Mitte, 0..1
  float t = clamp((s - uInner) / (1.0 - uInner), 0.0, 1.0);
  float flicker = 0.85 + 0.3 * fbm(vLocal * 4.0 + uTime * 0.2);
  float glow = s < uInner ? 0.12 : pow(1.0 - t, 2.2) * flicker;
  gl_FragColor = vec4(uColor, clamp(glow * uStrength, 0.0, 1.0));
}
`

// 3. Planet mit Tag- und Nachtseite und Atmosphäre, 4. Gasriesen-Streifen
const GLSL_PLANET = GLSL_PRECISION + GLSL_NOISE + `
uniform vec3 uColor;
uniform vec3 uColor2;      // zweite Streifenfarbe
uniform float uBands;      // 1 = Gasriese mit Streifen
uniform float uUseTex;
uniform sampler2D uTex;
uniform vec3 uTexTint;   // nicht uTint: den Namen setzt p5 selbst
uniform vec3 uAtmo;        // Farbe der Atmosphäre
uniform float uAtmoStrength;
uniform float uShine;      // Glanzpunkt (Haken "Licht")
uniform float uBright;
uniform float uTime;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vSun;
varying vec3 vLocal;
varying vec2 vUv;
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);
  vec3 l = normalize(vSun);

  vec3 base = uColor;
  if (uBands > 0.5) {
    float lat = vLocal.y;
    float warp = fbm(vec3(vLocal.x * 2.0 + uTime * 0.02, lat * 6.0, vLocal.z * 2.0));
    float band = 0.5 + 0.35 * sin(lat * 22.0 + warp * 4.0) + 0.15 * sin(lat * 71.0 + warp * 9.0);
    base = mix(uColor, uColor2, clamp(band, 0.0, 1.0));
    base = mix(base, vec3(1.0), smoothstep(0.62, 0.9, fbm(vLocal * 7.0 + warp)) * 0.25);
  } else if (uUseTex > 0.5) {
    base = texture2D(uTex, vUv).rgb * mix(vec3(1.0), uTexTint, 0.35);
  }

  float ndl = dot(n, l);
  float day = smoothstep(-0.12, 0.35, ndl);               // weiche Grenze Tag/Nacht
  vec3 c = base * (0.05 + 0.95 * day) * uBright;
  c += pow(max(dot(reflect(-l, n), v), 0.0), 24.0) * 0.45 * day * uShine;

  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  c += uAtmo * rim * uAtmoStrength * (0.25 + 0.75 * smoothstep(-0.3, 0.6, ndl));
  gl_FragColor = vec4(c, 1.0);
}
`

// 5. Saturnring: flache Scheibe mit Streifen und Lücken
const GLSL_RING = GLSL_PRECISION + `
uniform vec3 uColor;
uniform float uInner;      // Innenradius / Außenradius
varying vec2 vUv;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  if (r < uInner || r > 1.0) discard;
  float t = (r - uInner) / (1.0 - uInner);
  float bands = 0.55 + 0.45 * sin(t * 61.0) * sin(t * 17.0 + 1.3);
  float gap = smoothstep(0.0, 0.015, abs(t - 0.64) - 0.035);    // Cassini-Teilung
  float edge = smoothstep(0.0, 0.06, t) * smoothstep(1.0, 0.9, t);
  float a = bands * gap * edge * 0.85;
  if (a < 0.02) discard;
  gl_FragColor = vec4(uColor * (0.55 + 0.45 * bands), a);
}
`

const SHADERS = {}

function setupShaders() {
  SHADERS.sun = createShader(GLSL_VERTEX, GLSL_SUN)
  SHADERS.corona = createShader(GLSL_VERTEX, GLSL_CORONA)
  SHADERS.planet = createShader(GLSL_VERTEX, GLSL_PLANET)
  SHADERS.ring = createShader(GLSL_VERTEX, GLSL_RING)
}

// p5-Farbe (oder Farbangabe) als Zahlen 0..1 für den Shader
function rgb(c) {
  return (c instanceof p5.Color ? c : color(c))._array.slice(0, 3)
}

function drawSun(radius, hot, cool, pulse) {
  shader(SHADERS.sun)
  SHADERS.sun.setUniform('uSunDir', [0, 1, 0])
  SHADERS.sun.setUniform('uTime', millis() / 1000)
  SHADERS.sun.setUniform('uHot', hot)
  SHADERS.sun.setUniform('uCool', cool)
  SHADERS.sun.setUniform('uPulse', pulse)
  noStroke()
  sphere(radius, 48, 32)
  resetShader()
}

// Halbdurchsichtig: wird als Letztes im Bild gezeichnet, damit sie nichts verdeckt.
function drawCorona(radius, sunRadius, glowColor, strength) {
  shader(SHADERS.corona)
  SHADERS.corona.setUniform('uSunDir', [0, 1, 0])
  SHADERS.corona.setUniform('uColor', glowColor)
  SHADERS.corona.setUniform('uInner', sunRadius / radius)
  SHADERS.corona.setUniform('uStrength', strength)
  SHADERS.corona.setUniform('uTime', millis() / 1000)
  noStroke()
  fill(0, 0, 100, 0.99)   // Alpha unter 1 schaltet in p5 das Mischen ein
  sphere(radius, 48, 32)
  resetShader()
}

// look: { color, color2, bands, texture (Bild oder null), tint, atmo, atmoStrength, shine, bright }
function drawPlanetBody(radius, sunDir, look, detailX = 32, detailY = 24) {
  const s = SHADERS.planet
  shader(s)
  s.setUniform('uSunDir', sunDir)
  s.setUniform('uColor', look.color)
  s.setUniform('uColor2', look.color2 || look.color)
  s.setUniform('uBands', look.bands ? 1 : 0)
  s.setUniform('uUseTex', look.texture ? 1 : 0)
  if (look.texture) s.setUniform('uTex', look.texture)
  s.setUniform('uTexTint', look.tint || [1, 1, 1])
  s.setUniform('uAtmo', look.atmo || look.color)
  s.setUniform('uAtmoStrength', look.atmoStrength === undefined ? 0.8 : look.atmoStrength)
  s.setUniform('uShine', look.shine ? 1 : 0)
  s.setUniform('uBright', look.bright || 1)
  s.setUniform('uTime', millis() / 1000)
  noStroke()
  sphere(radius, detailX, detailY)
  resetShader()
}

// Ring als Fläche in der aktuellen xy-Ebene; halbdurchsichtig.
function drawRingDisc(outer, innerRatio, ringColor) {
  shader(SHADERS.ring)
  SHADERS.ring.setUniform('uSunDir', [0, 1, 0])
  SHADERS.ring.setUniform('uColor', ringColor)
  SHADERS.ring.setUniform('uInner', innerRatio)
  noStroke()
  fill(0, 0, 100, 0.99)
  plane(outer * 2, outer * 2)
  resetShader()
}
