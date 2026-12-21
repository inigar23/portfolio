// Where every card stands. x, z: middle of the foot on the open spread
// (x < 0 left page, z toward the reader). h: height. Width follows the art.
// stem: the art floats on a paper strip of this length. pin: 'foot' puts the
// piece's button on the page in front of it instead of over the art. Cards whose foot
// crosses x = 0 are V-folds glued to both pages.
export const spreads = {
  1: {
    pieces: [
      {img: 'hills',   x: 0,     z: -1.4,  h: .6},
      {img: 'wall',    x: -1.87, z: .25,   h: 1.86},
      {img: 'garden',  x: 1.87,  z: .25,   h: 1.76, sway: .004},
      {img: 'rainbow', x: 0,     z: .5,    h: 2.2},
      {img: 'cottage', x: 2.7,   z: .95,   h: 1.35},
      {img: 'desk',    x: -3.1,  z: 1.0,   h: 1.4},
      {img: 'fence',   x: 2.3,   z: 1.38,  h: .4},
      {img: 'ellie',   x: -1.55, z: 1.45,  h: 1.42},
      {img: 'dog',     x: 1.0,   z: 1.6,   h: .6,  sway: .008},
      {img: 'teddy',   x: -2.85, z: 1.85,  h: .8},
      {img: 'flowers', x: 2.25,  z: 1.76,  h: .74, sway: .01},
    ],
  },
  2: {
    pieces: [
      {img: 'mountains', x: 0,     z: -1.5,  h: .7},
      {img: 'oak',       x: -1.87, z: .3,    h: 1.9,  sway: .004},
      {img: 'birch',     x: 1.87,  z: .3,    h: 1.78, sway: .004},
      {img: 'fall1',     x: 0,     z: -.55,  h: 1.25, water: 1},
      {img: 'fall2',     x: 0,     z: .1,    h: .8,   water: 1},
      {img: 'fall3',     x: 0,     z: .75,   h: .62,  water: 1},
      {img: 'balloon',   x: 1.55,  z: .78,   h: .7,   stem: 1.72, sway: .012},
      {img: 'fox',       x: 2.8,   z: 1.0,   h: .95,  sway: .004},
      {img: 'bridge',    x: 0,     z: 1.35,  h: .62},
      {img: 'ellie',     x: -1.75, z: 1.35,  h: 1.75},
      {img: 'log',       x: -3.0,  z: 1.5,   h: .6},
      {img: 'mushrooms', x: -.8,   z: 1.85,  h: .48},
      {img: 'ferns',     x: 2.3,   z: 1.78,  h: .7,   sway: .01},
      {img: 'floor',     x: -2.25, z: 1.8,   h: .4,   sway: .006},
    ],
  },
  3: {
    pieces: [
      {img: 'rowL',    x: -1.9,  z: -.2,   h: 1.5},
      {img: 'rowR',    x: 1.9,   z: -.2,   h: 1.5},
      {img: 'academy', x: 0,     z: .5,    h: 2.8,  clock: [.502, .706, .034]},
      {img: 'letterG', x: -2.75, z: .55,   h: 1.25},
      {img: 'letterA', x: 1.9,   z: .85,   h: 1.2},
      {img: 'amp',     x: 2.55,  z: .95,   h: 1.15},
      {img: 'lamp',    x: -.95,  z: .95,   h: 1.75},
      {img: 'tree',    x: 3.35,  z: 1.34,  h: 1.3,  sway: .006},
      {img: 'bike',    x: -3.15, z: 1.3,   h: .95},
      {img: 'ellie',   x: -1.75, z: 1.5,   h: 1.8},
      {img: 'easel',   x: -.55,  z: 1.65,  h: .85},
      {img: 'card1',   x: .75,   z: 1.6,   h: .74},
      {img: 'card2',   x: 1.4,   z: 1.7,   h: .74},
      {img: 'card3',   x: 2.05,  z: 1.8,   h: .74},
      {img: 'card4',   x: 2.7,   z: 1.9,   h: .74},
      {img: 'tools',   x: 3.5,   z: 2.0,   h: .5},
      {img: 'pigeons', x: -2.6,  z: 2.0,   h: .28},
    ],
  },
  4: {
    pieces: [
      {img: 'hills',  x: 0,     z: -1.45, h: .7},
      {img: 'wall',   x: -1.87, z: .2,    h: 1.8},
      {img: 'shelf',  x: 1.95,  z: -.35,  h: .66},
      {img: 'atlas',  x: 2.05,  z: .35,   h: 1.75, sway: .003},
      {img: 'bloom',  x: 1.0,   z: 1.2,   h: 1.3},
      {img: 'mellow', x: 3.05,  z: 1.2,   h: 1.3},
      {img: 'chest',  x: -3.4,  z: .95,   h: .95},
      {img: 'ellie',  x: -1.8,  z: 1.4,   h: 1.75},
      {img: 'cat',    x: -.6,   z: 1.95,  h: .42},
      {img: 'tools',  x: 2.2,   z: 1.82,  h: .36},
    ],
  },
  5: {
    pieces: [
      {img: 'backdrop', x: 0,     z: -.1,   h: 2.08},
      {img: 'balloon',  x: 3.1,   z: .55,   h: .6,   stem: 1.75, sway: .012},
      {img: 'fox',      x: -3.0,  z: .9,    h: .9,   sway: .004},
      {img: 'forest',   x: -2.0,  z: .78,   h: .68},
      {img: 'rainbow',  x: 0,     z: .5,    h: 2.2},
      {img: 'cottage',  x: 2.65,  z: .8,    h: 1.6},
      {img: 'flowers',  x: 2.25,  z: 1.2,   h: .66,  sway: .008},
      {img: 'duo',      x: 0,     z: 1.4,   h: 1.5},
      {img: 'teddy',    x: -1.95, z: 1.6,   h: .75},
      {img: 'letter',   x: 2.95,  z: 1.62,  h: .95,  pin: 'foot'},
      {img: 'pencils',  x: 1.75,  z: 1.8,   h: .62},
      {img: 'meadow',   x: -2.2,  z: 1.78,  h: .36,  sway: .008},
      {img: 'cat',      x: -3.1,  z: 2.08,  h: .42},
    ],
  },
}
export function assets(n) {
  const s = spreads[n]
  return s ? [...new Set(s.pieces.map(p => p.img))] : []
}
