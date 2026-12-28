// The C8. hinges are measured on the 3D model, in metres (front = +Z, left = +X). strut: [sideways, frame height, frame z, lid height, lid z].
export const CARS = [
  { id: 'c8', file: 'c8', gen: 'C8', name: 'Corvette C8', years: [2020, 2027], layout: 'Mid engine, rear drive', engine: 'LT2 6.2L V8', sound: 'cross', tagline: 'The mid-engine one. The best base for an exotic build.', opens: 'Doors, front trunk, engine cover, roof', credit: 'Hari Prasath R', blackRoof: false, sideTrim: true, smooth: true,
    hinges: { doorL: { at: [.86, .55, .85] }, doorR: { at: [-.86, .55, .85] }, hood: { at: [0, .8, 1.03], dir: -1, max: 1.0, strut: [.47, .56, 1.3, .72, 1.6] }, hatch: { at: [0, 1.13, -.58], dir: 1, max: .95, strut: [.56, .7, -1.05, .93, -1.35] }, roof: { at: [0, 1.15, 0], lift: .45, back: -.2 } } },
];
export const carById = id => CARS.find(c => c.id === id) || CARS[0];
