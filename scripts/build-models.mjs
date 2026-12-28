// Turns downloaded CC BY models into app-ready cars: metres, front = +Z, left = +X, wheels on y = 0,
// one mesh per (part, role, material). Usage: node scripts/build-models.mjs <folder of <sketchfab id>.glb> [car id ...]
import { NodeIO, Document } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, dedup, prune, textureCompress, meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier, MeshoptDecoder } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs'; import path from 'path';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; await MeshoptDecoder.ready;
const [dir, ...only] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const WHEEL = new Set(['rim', 'tire', 'disc', 'lug', 'caliper']);
const pick = (rules, s) => { for (const [re, v] of rules) if (re.test(s)) return v; return null; };

// front: which way the source faces. roles: material name -> role. parts: node name -> part. len: real length in metres.
export const CARS = {
  c8: { pieces: [{ part: 'spoiler', role: /paint/, test: b => b[1] > .85 && b[5] < -1.85 && b[3] - b[0] > 1.4 }, { part: 'tips', role: /chrome/, as: 'exhaust', test: b => b[5] < -1.95 && b[4] < .36 && b[1] > .2 }], id: '790c40ccff6843eab0b7b4bd18421ff8', front: '-z', len: 4.634,
    nodeRoles: [[/Brake Caliper/, 'caliper'], [/Interior Stitches|Door Stitches/, 'stitch'], [/^Interior Trim_Badges|Steering Wheel Decals_Interior Badge/, 'badge']],
    roles: [[/^Body_Color/, 'paint'], [/^Black$|^Plastic|Invisible/, 'black'], [/^Painted_Black/, 'gloss'], [/^Chrome/, 'chrome'], [/^Mirror/, 'mirror'], [/^Gril/, 'grille'], [/^Badges|Interior_Badge/, 'badge'], [/^Day_|^Headlights/, 'headlight'], [/Indicator/, 'indicator'], [/^Taillights|^Brake_Lights/, 'taillight'], [/^Reverse|Plate_Lights/, 'reverse'], [/^Lights/, 'lamp'], [/^Engine_Cover/, 'engineCover'], [/^Engine_Decals/, 'engine'], [/^Carbon/, 'carbon'], [/^Interior_Alum|^Alum/, 'metalTrim'], [/^Carpet/, 'carpet'], [/^Seats/, 'seat'], [/Buttons|Gauges|Display|supergt/, 'screen'], [/^Interior_Trim/, 'trim'], [/^Interior/, 'interior'], [/^Windshield|Glass/, 'glass'], [/^Brake_Disc/, 'disc'], [/^Tire/, 'tire'], [/^material/, 'rim'], [/^License/, 'plate'], [/./, 'misc']],
    parts: [[/^Right Door|^Right Indicator \[/, 'doorR'], [/^Left Door|^Left Indicator \[/, 'doorL'], [/^Frunk/, 'hood'], [/^Trunk/, 'hatch'], [/^Roof/, 'roof'], [/^6\.2L|^Engine Bay/, 'engine'], [/^Interior|^Steering|^Speedo/, 'interior'], [/WIper|Wiper/, 'wiper'], [/^SUSp/, 'suspension']] },
  c7: { pieces: [{ part: 'spoiler', role: /paint|gloss|lens/, test: b => b[1] > .9 && b[5] < -1.95 && b[3] - b[0] > .5 }], id: '2b509d1bce104224b147c81757f6f43a', front: '+z', len: 4.495, skip: /^Shadow/, simplify: 0.5,
    roles: [[/^Car_Paint_2/, 'roofPaint'], [/^Car_Paint/, 'paint'], [/^material/, 'rim'], [/^Lug/, 'lug'], [/Emblem/, 'badge'], [/^Brake_Disc/, 'disc'], [/^Tire/, 'tire'], [/^Brake_Cal/, 'caliper'], [/^Glossy|WindowBorder/, 'gloss'], [/^Chrome|Side_Mirrors/, 'chrome'], [/^Reflect/, 'headlight'], [/^Tail_Lights_Red/, 'taillight'], [/^Tail_Lights_W/, 'reverse'], [/^Blinker|Side_Refl/, 'indicator'], [/^Daylight|^Main_Head|^Headlight_C|^Spoiler_L/, 'lens'], [/^Windows/, 'glass'], [/^Exhaust$/, 'exhaust'], [/^Interior/, 'interior'], [/^License/, 'plate'], [/./, 'black']], parts: [[/interior|seat|steering/i, 'interior']] },
  c6: { id: '90ec23ca50104ad5946377518ec6eeca', front: '-x', len: 4.435,
    nodeRoles: [[/^Exhausts/, 'exhaust'], [/^Mirrors.*Glass/, 'mirror']],
    roles: [[/^Red_Paint/, 'paint'], [/^Rims/, 'rim'], [/^Tyre/, 'tire'], [/^Brakepad/, 'disc'], [/^Brake_cal/, 'caliper'], [/^Lug/, 'lug'], [/^Window/, 'glass'], [/^License/, 'plate'], [/^Headlight_glass/, 'lens'], [/^Headlights$|^Fog/, 'headlight'], [/^Indicator/, 'indicator'], [/^Tailights/, 'taillight'], [/^White/, 'reverse'], [/^Material/, 'badge'], [/./, 'black']],
    parts: [[/^Bonnet/, 'hood'], [/^Boot|^Window_Rear/, 'hatch'], [/^Door|^Mirrors/, 'door'], [/^Roof_Pillars_Red/, 'roof'], [/^Wiper/, 'wiper']] },
  c5: { id: '283f9ddde44f4caeacb544d4057dcd3d', front: '-z', len: 4.566, opaque: true,
    roles: [[/^Mesh2Mtl/, 'paint'], [/^Mesh20/, 'rim'], [/^Mesh19/, 'tire'], [/^Mesh5Mtl/, 'glass'], [/^Mesh8/, 'interior'], [/^Mesh1Mtl/, 'black'], [/^Part1/, 'black'], [/./, 'keep']], parts: [[/^Object_15$/, 'interior']] },
  c4: { id: '944ec751e0334d58b249cb983147e7e9', front: '+z', len: 4.483, opaque: true,
    roles: [[/^Body0081|^Doortrim|^Corvettebrand/, 'paint'], [/^Windshield|^Cpitdoorrasub6/, 'glass'], [/^Meshessuprawheel11|^Meshessuprawheel003/, 'tire'], [/^Meshessuprawheel|^Meshessuprahub/, 'rim'], [/supra92seats|^Driver1|^Passenger1/, 'seat'], [/^Exhaust/, 'exhaust'], [/^Momo|^Cockpit|^Cpitdoorr|^Doorintl/, 'interior'], [/^Needle|^Ledfuel|^Default1/, 'screen'], [/^Taillightssub1|^Taillightssub2|^Taillights/, 'taillight'], [/^Reverse/, 'reverse'], [/^Headlight/, 'headlight'], [/^Front(acc|fog)/, 'lens'], [/^Rf|^Bodyasub4/, 'indicator'], [/^License/, 'plate'], [/^Bodyasub5/, 'badge'], [/./, 'black']],
    parts: [[/^Object_(6|7|8|9|12|13|22|23|24|25|26|27|48|52|55|56)$/, 'interior'], [/^Object_62$/, 'wiper']] },
  c3: { id: 'bcda727b04e44b1cb22276771e6bc553', front: '+z', len: 4.635, skip: /^shadow/,
    roles: [[/^body/, 'paint'], [/^win_f|^win_r/, 'glass'], [/^muffler/, 'exhaust'], [/^chrom/, 'chrome'], [/^tire|^tred/, 'tire'], [/^wheel|^map_wheel/, 'rim'], [/^interior/, 'interior'], [/^s_/, 'screen'], [/^map|^material/, 'keep'], [/./, 'black']], parts: [[/interior|s_/, 'interior']] },
  c2: { id: 'e087bd34f95840aa8afc006b48b147bc', front: '+z', len: 4.453, byNode: true,
    roles: [[/^main_body/, 'paint'], [/^body_chrom|^body_steel/, 'chrome'], [/^body_rubbe|^body_black|^body___/, 'black'], [/^clear_glas/, 'glass'], [/^red_glass/, 'taillight'], [/^tire_/, 'tire'], [/^steel/, 'rim'], [/^interior_s/, 'seat'], [/^interior_c/, 'carpet'], [/^interior_g/, 'screen'], [/^inter|^white/, 'interior'], [/./, 'black']], parts: [[/^inter|^white/, 'interior']] },
  c1: { id: '507ee2e6d6a34a3db7bf8373c70fecff', front: '+z', len: 4.5,
    roles: [[/^nodamage/, 'paint'], [/^chrome/, 'chrome'], [/^glass/, 'glass'], [/^interior/, 'interior'], [/^lights/, 'lamp'], [/^mirror/, 'mirror'], [/^tire/, 'tire'], [/^wheel/, 'rim'], [/./, 'black']], parts: [[/^Object_4$/, 'interior']] },
};

const yaw = { '+z': ([x, y, z]) => [x, y, z], '-z': ([x, y, z]) => [-x, y, -z], '-x': ([x, y, z]) => [z, y, -x], '+x': ([x, y, z]) => [-z, y, x] };
async function build(name, car) {
  const src = await io.read(path.join(dir, car.id + '.glb')), turn = yaw[car.front], groups = new Map(), prims = [];
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const node of src.getRoot().listNodes()) { const mesh = node.getMesh(); if (!mesh) continue;
    const m = node.getWorldMatrix(), nn = node.getName(), det = m[0] * (m[5] * m[10] - m[9] * m[6]) - m[4] * (m[1] * m[10] - m[9] * m[2]) + m[8] * (m[1] * m[6] - m[5] * m[2]);
    for (const p of mesh.listPrimitives()) { const mat = p.getMaterial(), mn = mat?.getName() || ''; if (car.skip?.test(mn) || p.getMode() !== 4) continue;
      const role = pick(car.nodeRoles || [], nn) || pick(car.roles, car.byNode ? nn : mn), part = pick(car.parts || [], nn) || 'body';
      const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), n = P.getCount(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), v = [], inv = det < 0 ? -1 : 1;
      // Cofactor matrix keeps normals right under any scale or mirror.
      const c = [m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8], m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9], m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]];
      for (let i = 0; i < n; i++) { P.getElement(i, v); const w = turn([m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12], m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13], m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]]); pos.set(w, i * 3);
        for (let k = 0; k < 3; k++) { if (w[k] < lo[k]) lo[k] = w[k]; if (w[k] > hi[k]) hi[k] = w[k]; }
        if (N) { N.getElement(i, v); let q = turn([c[0] * v[0] + c[3] * v[1] + c[6] * v[2], c[1] * v[0] + c[4] * v[1] + c[7] * v[2], c[2] * v[0] + c[5] * v[1] + c[8] * v[2]]); const l = Math.hypot(...q) * inv || 1; nor.set(q.map(a => a / l), i * 3); } }
      const idx = p.getIndices() ? Array.from(p.getIndices().getArray()) : [...Array(n).keys()]; if (det < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
      prims.push({ role, part, mat, pos, nor: N && nor, uv: U, idx }); } }
  const s = car.len / (hi[2] - lo[2]), cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2; let floor = Infinity;
  for (const p of prims) if (p.role === 'tire') for (let i = 1; i < p.pos.length; i += 3) floor = Math.min(floor, p.pos[i]);
  for (const p of prims) { const { pos, idx } = p; for (let i = 0; i < pos.length; i += 3) { pos[i] = (pos[i] - cx) * s; pos[i + 1] = (pos[i + 1] - floor) * s; pos[i + 2] = (pos[i + 2] - cz) * s; }
    const split = WHEEL.has(p.role) ? (x, z) => (p.role === 'caliper' ? 'cal' : 'wheel') + (z > 0 ? 'F' : 'R') + (x > 0 ? 'L' : 'R') : p.part === 'door' ? x => x > 0 ? 'doorL' : 'doorR' : () => p.part, by = {};
    for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]; (by[split((pos[a] + pos[b] + pos[c]) / 3, (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3)] ||= []).push(idx[i], idx[i + 1], idx[i + 2]); }
    for (const [part, ix] of Object.entries(by)) { const key = part + '|' + p.role + '|' + (p.mat ? src.getRoot().listMaterials().indexOf(p.mat) : -1); let g = groups.get(key); if (!g) groups.set(key, g = { part, role: p.role, mat: p.mat, pos: [], nor: [], uv: [], idx: [] });
      const map = new Map(), t = [0, 0]; for (const i of ix) { let j = map.get(i); if (j === undefined) { j = g.pos.length / 3; map.set(i, j); g.pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); g.nor.push(...(p.nor ? [p.nor[i * 3], p.nor[i * 3 + 1], p.nor[i * 3 + 2]] : [0, 1, 0])); p.uv ? p.uv.getElement(i, t) : (t[0] = t[1] = 0); g.uv.push(t[0], t[1]); } g.idx.push(j); } } }
  // Loose pieces (spoiler, exhaust tips) become parts of their own so the app can swap them.
  for (const rule of car.pieces || []) for (const g of [...groups.values()]) { if (g.part !== 'body' || !rule.role.test(g.role)) continue; const n = g.pos.length / 3, par = Int32Array.from({ length: n }, (_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, at = new Map();
    for (let i = 0; i < n; i++) { const k = [0, 1, 2].map(q => Math.round(g.pos[i * 3 + q] * 2000)).join(); at.has(k) ? par[f(i)] = f(at.get(k)) : at.set(k, i); } for (let i = 0; i < g.idx.length; i += 3) { par[f(g.idx[i + 1])] = f(g.idx[i]); par[f(g.idx[i + 2])] = f(g.idx[i]); }
    const bb = new Map(); for (const i of g.idx) { const r = f(i); let b = bb.get(r); if (!b) bb.set(r, b = [9, 9, 9, -9, -9, -9]); for (let q = 0; q < 3; q++) { const v = g.pos[i * 3 + q]; b[q] = Math.min(b[q], v); b[q + 3] = Math.max(b[q + 3], v); } }
    const hit = new Set([...bb].filter(([, b]) => rule.test(b)).map(([r]) => r)); if (!hit.size) continue; const keep = [], move = []; for (let i = 0; i < g.idx.length; i += 3) (hit.has(f(g.idx[i])) ? move : keep).push(g.idx[i], g.idx[i + 1], g.idx[i + 2]);
    const sub = ix => { const m = new Map(), o = { pos: [], nor: [], uv: [], idx: [] }; for (const i of ix) { let j = m.get(i); if (j === undefined) { m.set(i, j = m.size); o.pos.push(...g.pos.slice(i * 3, i * 3 + 3)); o.nor.push(...g.nor.slice(i * 3, i * 3 + 3)); o.uv.push(...g.uv.slice(i * 2, i * 2 + 2)); } o.idx.push(j); } return o; };
    groups.set(rule.part + g.role + Math.random(), { ...g, part: rule.part, role: rule.as || g.role, ...sub(move) }); if (keep.length) Object.assign(g, sub(keep)); else for (const [k, v] of groups) if (v === g) groups.delete(k); console.log(name, rule.part, move.length / 3, 'triangles'); }
  // Copy materials into a clean document.
  const out = new Document(), buf = out.createBuffer(), scene = out.createScene(name), mats = new Map(), tex = new Map();
  const T = t => { if (!t) return null; if (!tex.has(t)) tex.set(t, out.createTexture(t.getName()).setImage(t.getImage()).setMimeType(t.getMimeType())); return tex.get(t); };
  for (const g of groups.values()) { let mat = mats.get(g.mat); const o = g.mat;
    if (!mat && o) { mat = out.createMaterial(o.getName()).setBaseColorFactor(o.getBaseColorFactor()).setMetallicFactor(o.getMetallicFactor()).setRoughnessFactor(o.getRoughnessFactor()).setBaseColorTexture(T(o.getBaseColorTexture())).setNormalTexture(T(o.getNormalTexture())).setAlphaMode(car.opaque && !/glass|lens/.test(g.role) && o.getAlphaMode() === 'BLEND' && o.getBaseColorTexture() ? 'MASK' : o.getAlphaMode()).setDoubleSided(true); mats.set(o, mat); }
    const pr = out.createPrimitive().setMaterial(mat || null).setIndices(out.createAccessor().setType('SCALAR').setArray(new Uint32Array(g.idx)).setBuffer(buf)).setAttribute('POSITION', out.createAccessor().setType('VEC3').setArray(new Float32Array(g.pos)).setBuffer(buf)).setAttribute('NORMAL', out.createAccessor().setType('VEC3').setArray(new Float32Array(g.nor)).setBuffer(buf));
    if (o?.getBaseColorTexture() || o?.getNormalTexture()) pr.setAttribute('TEXCOORD_0', out.createAccessor().setType('VEC2').setArray(new Float32Array(g.uv)).setBuffer(buf));
    const ex = { part: g.part, role: g.role }; scene.addChild(out.createNode(`${g.part}_${g.role}`).setExtras(ex).setMesh(out.createMesh(`${g.part}_${g.role}`).setExtras(ex).addPrimitive(pr))); }
  const tri = [...groups.values()].reduce((a, g) => a + g.idx.length / 3, 0);
  await out.transform(dedup(), weld(), ...(car.simplify ? [simplify({ simplifier: MeshoptSimplifier, ratio: car.simplify, error: 0.0004 })] : []), prune({ keepExtras: true }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 88 }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 10 }));
  fs.mkdirSync('public/models', { recursive: true }); await io.write(`public/models/${name}.glb`, out);
  console.log(name, (tri / 1000 | 0) + 'k tris', groups.size + ' meshes', (fs.statSync(`public/models/${name}.glb`).size / 1e6).toFixed(1) + ' MB', 'size', hi.map((h, i) => ((h - lo[i]) * s).toFixed(2)).join(' x '));
}
for (const [k, c] of Object.entries(CARS)) if (!only.length || only.includes(k)) await build(k, c).catch(e => console.log(k, 'FAILED', e.stack.slice(0, 400)));
