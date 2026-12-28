// Lists every mesh in a GLB with its material, triangle count and world bounds.
import { NodeIO, getBounds } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), f = v => v.map(x => +x.toFixed(2)).join(',');
for (const file of process.argv.slice(2)) {
  const d = await io.read(file); console.log('\n#', file.split(/[\\/]/).pop());
  for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const b = getBounds(n);
    const t = m.listPrimitives().reduce((a, p) => a + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0);
    console.log(`${n.getName().slice(0, 52)} | ${m.listPrimitives().map(p => p.getMaterial()?.getName()).join('+').slice(0, 28)} | ${t | 0} | ${f(b.min)} > ${f(b.max)}`); }
}
