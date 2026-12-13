// Farb-Sets, gewählt mit dem Color-Regler. Jedes Set stimmt Hintergrund, Figur,
// Lichter, Planet, Ringe und Sterne aufeinander ab.
// Werte in HSB (Farbton 0-360, Sättigung 0-100, Helligkeit 0-100).
//   bg     Hintergrund
//   figur  Grundfarbe der Figur
//   stars  Grauwert der Sterne und des Drahtgitters (hell auf dunklem Grund, dunkel auf hellem)
//   light  Lichtpalette: Liste aus [Farbton, Ausschlag, Sättigung]. Die Lichter pendeln
//          langsam um ihren Farbton (± Ausschlag); Licht k nimmt Eintrag k, bei kürzerer
//          Liste reihum. Sättigung fehlt = 100. Ohne light läuft der ganze Farbkreis.
const COLOR_SETS = [
  { name: 'Original', bg: [0, 0, 0],     figur: [0, 0, 100],    stars: 255 },
  { name: 'DeepSea',  bg: [215, 80, 14], figur: [190, 35, 100], stars: 255, light: [[200, 35]] },
  { name: 'Ember',    bg: [10, 85, 14],  figur: [30, 45, 100],  stars: 255, light: [[20, 25]] },
  { name: 'Neon',     bg: [280, 90, 12], figur: [300, 30, 100], stars: 255, light: [[310, 30], [185, 15]] },
  { name: 'Forest',   bg: [150, 70, 10], figur: [95, 40, 100],  stars: 255, light: [[110, 40]] },
  { name: 'Gold',     bg: [45, 60, 8],   figur: [48, 55, 100],  stars: 255, light: [[42, 14]] },
  { name: 'Sunset',   bg: [265, 60, 16], figur: [20, 40, 100],  stars: 255, light: [[20, 25], [320, 20]] },
  { name: 'Arctic',   bg: [205, 45, 18], figur: [0, 0, 100],    stars: 255, light: [[195, 20, 60]] },
  { name: 'Toxic',    bg: [100, 80, 8],  figur: [75, 50, 100],  stars: 255, light: [[85, 20], [290, 15]] },
  { name: 'Rose',     bg: [340, 60, 14], figur: [345, 30, 100], stars: 255, light: [[340, 20], [30, 15]] },
  { name: 'Duo',      bg: [225, 70, 10], figur: [0, 0, 100],    stars: 255, light: [[180, 10], [320, 10]] },
  { name: 'Noir',     bg: [0, 0, 4],     figur: [0, 0, 90],     stars: 255, light: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [355, 8, 100]] },
  { name: 'Ice',      bg: [200, 25, 92], figur: [210, 50, 75],  stars: 0,   light: [[205, 25, 70]] },
  { name: 'Candy',    bg: [330, 35, 95], figur: [175, 50, 90],  stars: 0,   light: [[330, 30, 80], [175, 20, 80]] },
  { name: 'Paper',    bg: [40, 8, 95],   figur: [0, 0, 30],     stars: 0,   light: [[35, 15, 40]] },
  { name: 'Mono',     bg: [0, 0, 100],   figur: [0, 0, 12],     stars: 0,   light: [[0, 0, 0]] }
]

function colorSet() {
  return COLOR_SETS[P.colorSlider.value]
}
