// Lists the materials of a GLB: colour, metal/rough, alpha, texture sizes, triangles.
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const file of process.argv.slice(2)) {
  const d = await io.read(file); console.log('\n#', file.split(/[\\/]/).pop());
  const tris = new Map(); for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) tris.set(p.getMaterial(), (tris.get(p.getMaterial()) || 0) + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3);
  for (const m of d.getRoot().listMaterials()) { const t = m.getBaseColorTexture();
    console.log(m.getName().slice(0, 40).padEnd(40), m.getBaseColorFactor().map(v => +v.toFixed(2)).join(','), 'M' + m.getMetallicFactor().toFixed(1), 'R' + m.getRoughnessFactor().toFixed(1), m.getAlphaMode(), t ? 'tex ' + t.getSize() : '-', m.getNormalTexture() ? 'nrm' : '', tris.get(m) | 0); }
}
