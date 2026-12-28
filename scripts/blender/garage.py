"""Builds the Jerusalem stone garage and path traces it.
python -I garage.py <bpy lib folder> <folder with tex/ mod/ env/> <day|night> <shell|props|light|look|glb> <out file> [width] [samples]
Everything is original geometry. Stone, props and street photos are CC0 from Poly Haven.
Blender axes: the car sits at the origin and faces -Y. In the app that is +Z."""
import sys, math, os
sys.path.insert(0, sys.argv[1])
import bpy, bmesh
from mathutils import Vector, Matrix
SRC, TIME, WHAT, OUT = sys.argv[2:6]
W = int(sys.argv[6]) if len(sys.argv) > 6 else 1024
SPP = int(sys.argv[7]) if len(sys.argv) > 7 else 64
DAY = TIME == 'day'
HX, HY, SPR, RISE, BAYS = 8.0, 10.0, 2.9, 3.1, 3          # half width, half length, springing, vault rise
BL = 2 * HY / BAYS; EYE = 1.6
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; col = sc.collection

# ---------- materials ----------
def nodes(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; return m, t, t.nodes['Principled BSDF']
def img(p, data=False):
    i = bpy.data.images.load(p, check_existing=True)
    if data: i.colorspace_settings.name = 'Non-Color'
    return i
def stone(name, tex, size, tint=(1, 1, 1), sat=1.0, bump=.03, rough=(.55, .95), val=1.0, var=.18, disp=True):
    m, t, b = nodes(name); N, L = t.nodes, t.links
    geo = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / size,) * 3; L.new(geo.outputs['Position'], mp.inputs[0])
    def T(s, data):
        n = N.new('ShaderNodeTexImage'); n.image = img(f'{SRC}/tex/{tex}_{s}', data); n.projection = 'BOX'; n.projection_blend = .15; L.new(mp.outputs[0], n.inputs[0]); return n
    d, r = T('diff.jpg', False), T('rough.jpg', True)
    h = N.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = val; L.new(d.outputs[0], h.inputs['Color'])
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; L.new(h.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*tint, 1)
    # slow colour changes so the repeats never show, like stones from different cuts
    ns = N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = .55; ns.inputs['Detail'].default_value = 5; L.new(geo.outputs['Position'], ns.inputs['Vector'])
    rp = N.new('ShaderNodeMapRange'); rp.inputs[1].default_value = .3; rp.inputs[2].default_value = .7; rp.inputs[3].default_value = 1 - var; rp.inputs[4].default_value = 1 + var * .55; L.new(ns.outputs[0], rp.inputs[0])
    m2 = N.new('ShaderNodeMix'); m2.data_type = 'RGBA'; m2.blend_type = 'MULTIPLY'; m2.inputs[0].default_value = 1; L.new(mx.outputs[2], m2.inputs[6]); L.new(rp.outputs[0], m2.inputs[7]); L.new(m2.outputs[2], b.inputs['Base Color'])
    rr = N.new('ShaderNodeMapRange'); rr.inputs[3].default_value, rr.inputs[4].default_value = rough; L.new(r.outputs[0], rr.inputs[0]); L.new(rr.outputs[0], b.inputs['Roughness'])
    if disp: q = T('disp.png', True); bp = N.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = bump; bp.inputs['Strength'].default_value = 1; L.new(q.outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m
WALL = stone('wall', 'sandstone_blocks_05', 3.0, (1.0, .965, .885), .72, .05, val=1.62)
VAULT = stone('vault', 'sandstone_blocks_05', 2.3, (1.0, .97, .90), .6, .022, val=1.85, var=.12)
DRESS = stone('dress', 'sandstone_blocks_04', 3.0, (1.0, 1.0, .95), .42, .008, val=1.42, var=.1)
FLOOR = stone('floor', 'sandstone_blocks_04', 2.4, (1.0, .985, .93), .4, .0015, (.24, .5), 1.28, .1)
def slabs(m):   # worn limestone slabs: every slab its own shade and polish, thin dark joints
    t = m.node_tree; N, L = t.nodes, t.links; b = N['Principled BSDF']; geo = N.new('ShaderNodeNewGeometry'); br = N.new('ShaderNodeTexBrick'); br.offset = .37; br.offset_frequency = 2; br.squash = .72; br.squash_frequency = 3
    br.inputs['Color1'].default_value = (.70, .67, .61, 1); br.inputs['Color2'].default_value = (1.12, 1.09, 1.02, 1); br.inputs['Mortar'].default_value = (.30, .26, .21, 1); br.inputs['Scale'].default_value = 1; br.inputs['Mortar Size'].default_value = .005; br.inputs['Mortar Smooth'].default_value = .4; br.inputs['Brick Width'].default_value = .92; br.inputs['Row Height'].default_value = .56; L.new(geo.outputs['Position'], br.inputs['Vector'])
    old = b.inputs['Base Color'].links[0].from_socket; mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; L.new(old, mx.inputs[6]); L.new(br.outputs['Color'], mx.inputs[7]); L.new(mx.outputs[2], b.inputs['Base Color'])
    bp = N.new('ShaderNodeBump'); bp.invert = True; bp.inputs['Distance'].default_value = .006; L.new(br.outputs['Fac'], bp.inputs['Height']); o = b.inputs['Normal'].links[0].from_socket; L.new(o, bp.inputs['Normal']); L.new(bp.outputs[0], b.inputs['Normal'])
slabs(FLOOR)
def flat(name, c, r=.5, metal=0, emit=0):
    m, t, b = nodes(name); b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = emit
    return m
IRON = flat('iron', (.025, .023, .022), .45, .9)

# ---------- shell ----------
shell = []
def add(name, me, mat, group=shell):
    o = bpy.data.objects.new(name, me); col.objects.link(o); me.materials.clear(); me.materials.append(mat); group.append(o); return o
def za(x): return RISE * math.sqrt(max(0, 1 - (x / HX) ** 2))
def zb(y): yb = ((y + HY) % BL) - BL / 2 if abs(abs(y) - HY) > 1e-6 else BL / 2; return RISE * .8 * math.sqrt(max(0, 1 - (yb / (BL / 2)) ** 2))
def grid(name, f, nu, nv, mat, flip=False, smooth=True):
    bm = bmesh.new(); v = [[bm.verts.new(f(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv):
            q = [v[i][j], v[i + 1][j], v[i + 1][j + 1], v[i][j + 1]]; bm.faces.new(q[::-1] if flip else q)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=.5)
    return add(name, me, mat)
# groin vault: the long barrel crossed by three short ones
ys = sorted({round(-HY + BL * b + BL / 2 * (1 - math.cos(math.pi * k / 28)), 5) for b in range(BAYS) for k in range(29)})
grid('vault', lambda u, v: (-HX * math.cos(math.pi * u), ys[round(v * (len(ys) - 1))], SPR + max(za(-HX * math.cos(math.pi * u)), zb(ys[round(v * (len(ys) - 1))]))), 72, len(ys) - 1, VAULT, flip=True)
grid('floor', lambda u, v: (-HX - 6 + u * (2 * HX + 12), -HY - 2 + v * (2 * HY + 16), 0), 40, 52, FLOOR, smooth=False)

def arch_pts(cx, z0, w, zs, n=24):   # doorway outline, straight sides then a half circle
    r = w / 2; return [(cx - r, z0)] + [(cx - r * math.cos(math.pi * k / n), zs + r * math.sin(math.pi * k / n)) for k in range(n + 1)] + [(cx + r, z0)]
def wall(name, u0, u1, top, holes, thick, M, mat=WALL):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = thick / 2
    def poly(p): s = cu.splines.new('POLY'); s.points.add(len(p) - 1); [setattr(s.points[i], 'co', (x, y, 0, 1)) for i, (x, y) in enumerate(p)]; s.use_cyclic_u = True
    poly([(u0, -.02), (u1, -.02), (u1, top), (u0, top)]); [poly(h) for h in holes]
    o = bpy.data.objects.new(name, cu); col.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.transform(M @ Matrix.Translation((0, 0, -thick / 2)))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return add(name, me, mat)
def ring(name, cx, zs, r, w, M, depth=.14, n=13, legs=0, wide=.42, sill=0):   # arch stones, each cut and slightly bevelled
    bm = bmesh.new()
    def block(quad):
        a = [bm.verts.new((x, z, -.03)) for x, z in quad]; b = [bm.verts.new((x, z, depth)) for x, z in quad]; bm.faces.new(b); bm.faces.new(a[::-1]); [bm.faces.new((a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i])) for i in range(4)]
    g = .006 / r
    for k in range(n):
        a0, a1 = math.pi * k / n + g, math.pi * (k + 1) / n - g; e = wide + (.1 if k == n // 2 else 0); block([(cx + r * math.cos(a0), zs + r * math.sin(a0)), (cx + (r + e) * math.cos(a0), zs + (r + e) * math.sin(a0)), (cx + (r + e) * math.cos(a1), zs + (r + e) * math.sin(a1)), (cx + r * math.cos(a1), zs + r * math.sin(a1))])
    if legs:
        hh = (zs - sill) / legs
        for s in (-1, 1):
            for k in range(legs): z0, z1 = sill + k * hh + .006, sill + (k + 1) * hh - .006; e = wide * (1.12 if k % 2 else .86); block([(cx + s * r, z0), (cx + s * (r + e), z0), (cx + s * (r + e), z1), (cx + s * r, z1)][::s])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.012, segments=2, affect='EDGES'); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.transform(M); return add(name, me, DRESS)
def box(name, x, y, z, sx, sy, sz, mat, bev=.02, group=shell):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * sx + x, v.co.y * sy + y, v.co.z * sz + z))) for v in bm.verts]
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=2, affect='EDGES')
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return add(name, me, mat, group)
# local (u, up, out of the wall) -> world. The wall body lies behind its face.
back = Matrix(((1, 0, 0, 0), (0, 0, -1, HY), (0, 1, 0, 0), (0, 0, 0, 1)))
front = Matrix(((-1, 0, 0, 0), (0, 0, 1, -HY), (0, 1, 0, 0), (0, 0, 0, 1)))
right = Matrix(((0, 0, -1, HX), (-1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
left = Matrix(((0, 0, 1, -HX), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
GW, GS = 5.2, 1.75                        # gate width and springing
wall('back', -HX, HX, 6.2, [arch_pts(-.6, -.01, GW, GS), arch_pts(-6.1, 2.3, 1.1, 3.3), arch_pts(5.4, 2.3, 1.1, 3.3)], .9, back)
ring('gate', -.6, GS, GW / 2, GW, back, .12, 19, 4, .5)
[ring('bw', x, 3.3, .55, 1.1, back, .07, 9, 3, .22, 2.3) for x in (-6.1, 5.4)]
wall('front', -HX, HX, 6.2, [arch_pts(0, 3.2, 1.8, 4.2), arch_pts(-4.3, 2.4, 1.2, 3.5), arch_pts(4.3, 2.4, 1.2, 3.5)], .9, front)
ring('fw', 0, 4.2, .9, 1.8, front, .07, 11, 3, .28, 3.2); [ring('fw', x, 3.5, .6, 1.2, front, .07, 9, 3, .24, 2.4) for x in (-4.3, 4.3)]
for M, s in ((left, -1), (right, 1)):
    wall('side', -HY, HY, 6.2, [arch_pts(b * BL, 3.0, 1.5, 3.95) for b in (-1, 0, 1)], .8, M)
    for b in (-1, 0, 1): ring('sw', b * BL, 3.95, .75, 1.5, M, .06, 11, 3, .25, 3.0); ring('blind', b * BL, .95, 2.35, 4.7, M, .1, 17, 3, .4)
# piers, capitals and the big ribs across the hall
for k in range(BAYS + 1):
    y = -HY + BL * k; e = k in (0, BAYS); dy = .5 if e else .9; yy = y + (.25 if k == 0 else -.25 if k == BAYS else 0)
    for s in (-1, 1):
        box('pier', s * (HX - .2), yy, SPR / 2, .8, dy, SPR, DRESS); box('base', s * (HX - .2), yy, .16, .96, dy + .16, .32, DRESS, .03); box('cap', s * (HX - .2), yy, SPR + .02, .98, dy + .18, .2, DRESS, .04); box('cap2', s * (HX - .2), yy, SPR - .14, .88, dy + .08, .12, DRESS, .03)
    n = 41; bm = bmesh.new()
    for i in range(n):
        a0, a1 = math.pi * i / n + .0012, math.pi * (i + 1) / n - .0012; p = []
        for a in (a0, a1):
            for d in (.32, -.06): p.append((-(HX - .2 if d > 0 else HX) * math.cos(a), SPR + (RISE - d) * math.sin(a)))
        q = [p[0], p[1], p[3], p[2]]; f = [bm.verts.new((x, yy - dy / 2 + .08, z)) for x, z in q]; g = [bm.verts.new((x, yy + dy / 2 - .08, z)) for x, z in q]; bm.faces.new(f); bm.faces.new(g[::-1]); [bm.faces.new((f[(j + 1) % 4], f[j], g[j], g[(j + 1) % 4])) for j in range(4)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.01, segments=1, affect='EDGES'); me = bpy.data.meshes.new('rib'); bm.to_mesh(me); bm.free(); add('rib', me, DRESS)
# the courtyard behind the gate: old city houses with little domes
YB = HY + 9.5
yard = Matrix.Translation((0, 9.5, 0)) @ back
wall('yard', -14, 14, 5.4, [arch_pts(-3.6, -.01, 1.5, 1.7), arch_pts(1.9, 1.3, .9, 2.2), arch_pts(-.7, 2.9, .8, 3.7), arch_pts(3.4, 3.0, .7, 3.7), arch_pts(-5.6, 2.8, .8, 3.6)], .7, yard)
[ring('yr', x, z, r, 2 * r, yard, .06, 9, 3, .2, sl) for x, z, r, sl in ((-3.6, 1.7, .75, 0), (1.9, 2.2, .45, 1.3), (-.7, 3.7, .4, 2.9), (3.4, 3.7, .35, 3.0), (-5.6, 3.6, .4, 2.8))]
box('yb', 0, YB + 1.2, 2.6, 28, .1, 5.2, flat('dark', (.05, .04, .035), .9), 0); box('cop', 0, YB + .1, 5.42, 28, .9, .16, DRESS)
for x, y, sx, h in ((-7.5, 5, 6, 7.4), (-1.6, 6.5, 4.6, 8.3), (4.6, 5, 5.4, 6.9)):
    box('house', x, YB + y, h / 2, sx, 5, h, WALL); box('hc', x, YB + y, h, sx + .2, 5.2, .18, DRESS); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=20, radius=sx * .33); [setattr(v, 'co', Vector((v.co.x + x, v.co.y + YB + y - .4, v.co.z * .8 + h))) for v in bm.verts]; me = bpy.data.meshes.new('dome'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); add('dome', me, DRESS)
    for d in (-1.1, .9): box('hw', x + d, YB + y - 2.5, h - 1.1, .55, .1, .9, flat('win', (.02, .03, .05) if DAY else (1, .6, .25), .3, 0, 0 if DAY else 2.4), 0)
for s in (-1, 1): box('yside', s * 9.5, HY + 5.4, 2.4, .8, 9, 4.8, WALL)
# iron window bars
bars = []
def bar(p, sx, sy, sz): bars.append(box('bar', *p, sx, sy, sz, IRON, 0, []))
for s in (-1, 1):
    for b in (-1, 0, 1):
        [bar((s * (HX + .3), b * BL + d, 3.85), .025, .025, 1.75) for d in (-.5, -.25, 0, .25, .5)]; [bar((s * (HX + .3), b * BL, z), .025, 1.5, .025) for z in (3.4, 3.95)]
[bar((x + d, -HY - .35, 3.75), .025, .025, 2.8) for x in (-4.3, 0, 4.3) for d in (-.6, -.3, 0, .3, .6)]; [bar((x + d, HY + .35, 3.1), .025, .025, 1.6) for x in (-6.1, 5.4) for d in (-.25, 0, .25)]
shell += bars

# ---------- props ----------
props = []
def prop(name, x, y, z=0, rot=0, h=None, scale=1, tilt=None):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{SRC}/mod/{name}/{name}.gltf'); new = [o for o in bpy.data.objects if o not in before]; bpy.context.view_layer.update()
    ms = [o for o in new if o.type == 'MESH']; pts = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]; lo = Vector([min(p[i] for p in pts) for i in range(3)]); hi = Vector([max(p[i] for p in pts) for i in range(3)]); k = h / (hi.z - lo.z) if h else scale
    T = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z') @ (tilt or Matrix()) @ Matrix.Scale(k, 4) @ Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)); W0 = {o: o.matrix_world.copy() for o in ms}
    for o in ms: o.parent = None; o.data = o.data.copy(); o.data.transform(T @ W0[o]); o.matrix_world = Matrix(); o.name = name; props.append(o)
    for o in new:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    return hi - lo
R = math.radians
WOOD = flat('wood', (.16, .085, .04), .6); RED = flat('red', (.32, .012, .01), .28, .1); STEEL = flat('steel', (.32, .33, .34), .32, .9); LED = flat('led', (1, .955, .88) if DAY else (1, .93, .84), .4, 0, 26 if DAY else 15)
def group(*a, **k): return box(*a, **k, group=props)
# work wall: bench with vice and tools, tool wall, chests, tyres
group('bench', -7.2, 1.3, .9, .85, 3.0, .08, WOOD, bev=.01); [group('leg', -7.2 + a, 1.3 + b, .43, .08, .08, .86, IRON, bev=0) for a in (-.33, .33) for b in (-1.4, 0, 1.4)]; group('under', -7.2, 1.3, .22, .8, 2.9, .04, STEEL, bev=0)
prop('metal_tool_chest', -7.25, 1.9, .94, R(90)); prop('bench_vice_01', -7.0, .25, .94, R(90)); prop('Drill_01', -7.05, .9, .94, R(30)); prop('lubricant_spray', -7.3, .75, .94); prop('cleaner_tin_01', -7.35, .55, .94); prop('desk_lamp_arm_01', -7.35, 2.6, .94, R(60)); prop('cardboard_box_01', -7.2, .5, .25, R(8)); prop('cardboard_box_01', -7.15, 1.9, .25, R(95))
group('board', -7.93, 1.3, 1.85, .05, 2.6, 1.1, flat('peg', (.045, .05, .055), .55, .4), bev=.006)
for i in range(11):   # spanners hung by size
    L = .16 + .025 * i; group('sp', -7.895, .2 + i * .1, 2.25 - L / 2, .012, .022, L, STEEL, bev=.004); [group('sh', -7.895, .2 + i * .1, z, .014, .05, .045, STEEL, bev=.01) for z in (2.25, 2.25 - L)]
prop('adjustable_wrench', -7.87, 1.45, 1.7, tilt=None); prop('cross_pein_hammer', -7.87, 1.75, 1.7); prop('garden_hose_wall_mounted_01', -7.85, 2.35, 1.6, R(90))
def cabinet(x, y, w, h, m, n):
    group('cab', x, y, .1 + h / 2, .6, w, h, m, bev=.015); group('ctop', x, y, .12 + h, .62, w + .02, .04, flat('rub', (.02, .02, .02), .7), bev=.008)
    for i in range(n): z = .1 + h * (i + .5) / n; group('dr', x + .305, y, z, .02, w - .05, h / n - .02, m, bev=.006); group('hd', x + .325, y, z + h / n * .3, .02, w - .12, .018, STEEL, bev=.006)
    [group('wh', x + a, y + b, .05, .08, .04, .1, IRON, bev=.01) for a in (-.22, .22) for b in (-w / 2 + .1, w / 2 - .1)]
cabinet(-7.55, -1.15, 1.1, .95, RED, 6); cabinet(-7.55, -2.3, 1.1, .95, RED, 5); prop('drill_press_01', -7.3, 4.3, 0, R(90), 1.75) 
prop('tool_cart', -6.5, -5.2, 0, R(72)); prop('metal_jerrycan', -7.35, -5.9, 0, R(60)); prop('metal_jerrycan', -7.3, -6.25, 0, R(110)); prop('hand_truck', -7.55, 5.3, 0, R(90))
def tyre(x, y, z, r=.34, w=.27, upright=False):
    bm = bmesh.new(); prof = [(.62, -.5), (.80, -.52), (.94, -.47), (1, -.36), (1, -.1), (.985, -.09), (.985, -.06), (1, -.05), (1, .05), (.985, .06), (.985, .09), (1, .1), (1, .36), (.94, .47), (.80, .52), (.62, .5)]
    for i in range(64):
        a0, a1 = 2 * math.pi * i / 64, 2 * math.pi * (i + 1) / 64
        for (p, q), (p2, q2) in zip(prof, prof[1:]): bm.faces.new([bm.verts.new((r * u * math.cos(a), r * u * math.sin(a), w * v)) for a, u, v in ((a0, p, q), (a1, p, q), (a1, p2, q2), (a0, p2, q2))])
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new('tyre'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=.6); me.transform(Matrix.Translation((x, y, z + (r if upright else w / 2))) @ (Matrix.Rotation(R(90), 4, 'X') if upright else Matrix())); add('tyre', me, flat('rubber', (.018, .018, .019), .62), props)
[tyre(-7.35, -3.75, i * .275) for i in range(4)]; [tyre(-7.4, -4.55, i * .275, .345) for i in range(3)]
# wall rack with spare wheels and tyres on the other side
for y in (-2.05, .55): group('rk', 7.5, y, 1.15, .5, .05, 2.3, IRON, bev=0)
for z in (.35, 1.15, 1.95): [group('rail', 7.5 + a, -.75, z, .04, 2.6, .04, IRON, bev=0) for a in (-.2, .2)]; [tyre(7.5, -1.8 + i * .3, z - .0, .335, .24, True) for i in range(8 if z < 1.5 else 5)]
# two-post car lift, standing ready near the gate
YEL = flat('yel', (.55, .30, .01), .35, .1)
for s in (-1, 1):
    x = 4.6 + s * 1.55; y = 6.2; group('post', x, y, 1.95, .26, .34, 3.9, RED, bev=.02); group('foot', x, y, .02, .7, .8, .04, RED, bev=.01); group('car', x - s * .16, y, .62, .2, .42, .7, STEEL, bev=.02)
    for t in (-1, 1): a = group('arm', 0, 0, 0, .95, .1, .1, YEL, bev=.015); a.data.transform(Matrix.Translation((x - s * .2, y, .22)) @ Matrix.Rotation(math.atan2(t * .62, -s * .8), 4, 'Z') @ Matrix.Translation((.5, 0, 0)))
group('beam', 4.6, 6.2, 3.94, 3.4, .3, .16, RED, bev=.02)
prop('covered_car', 5.1, -6.6, 0, R(8), 1.28)
# slim LED lines above the car, the lights detailers use
for x in (-1.75, 1.75):
    group('ledb', x, 0, 4.06, .10, 5.6, .05, IRON, bev=0); group('led', x, 0, 4.025, .06, 5.55, .03, LED, bev=0); [group('wire', x, y, 4.85, .008, .008, 1.6, IRON, bev=0) for y in (-2.4, 2.4)]
for y in (-3.3, 3.3): group('ledb', 0, y, 4.06, 3.4, .10, .05, IRON, bev=0); group('led', 0, y, 4.025, 3.35, .06, .03, LED, bev=0)
prop('wine_barrel_01', 7.1, 4.6, 0, R(20)); prop('wine_barrel_01', 7.15, 5.6, 0, R(120)); prop('wooden_crate_01', 7.2, 3.5, 0, R(-90)); prop('wooden_stool_01', -6.35, .9, 0, R(15)); prop('ceramic_vase_04', 7.3, 2.75, 0, 0, .7)
for x in (-3.95, 2.75): prop('potted_plant_01', x, 9.25, 0, R(x * 40), 1.7)
prop('planter_pot_clay', 3.6, 9.4, 0, 0, .5); prop('potted_plant_01', -1.9, YB - .6, 0, 1, 2.0); prop('potted_plant_01', 1.1, YB - .5, 0, 2, 1.5); prop('street_lamp_02', -2.35, YB - .02, 2.2, R(180), .9)
prop('large_castle_door', 7.72, 1.75, 0, R(90), 2.4)
glow = []
def lamp(p, watts, c=(1, .80, .58) if DAY else (1, .68, .39), r=.09): l = bpy.data.lights.new('l', 'POINT'); l.energy = watts; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = p; col.objects.link(o); glow.append(o)
for y in (-BL, BL):
    d = prop('lantern_chandelier_01', 0, y, 4.15, 0, 1.0); box('chain', 0, y, 5.5, .02, .02, .8, IRON, 0, props); lamp((0, y, 4.05), 60 if DAY else 105)
for s in (-1, 1):
    for y in (-BL / 2, BL / 2): prop('industrial_wall_lamp', s * 7.36, y, 2.15, R(-90 * s), .34); lamp((s * 7.05, y, 2.32), 9 if DAY else 34, r=.06)

for m in bpy.data.materials:   # lit glass
    if 'lantern_chandelier' in m.name or 'industrial_wall_lamp' in m.name or 'street_lamp' in m.name:
        b = m.node_tree.nodes.get('Principled BSDF') or next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if b and '_glass' in m.name:
            for l in list(m.node_tree.links):
                if l.to_node == b and l.to_socket.name in ('Alpha', 'Base Color', 'Emission Color', 'Emission Strength'): m.node_tree.links.remove(l)
            b.inputs['Base Color'].default_value = (1, .8, .55, 1); b.inputs['Alpha'].default_value = .75; b.inputs['Roughness'].default_value = .35; b.inputs['Transmission Weight'].default_value = .6; b.inputs['Emission Color'].default_value = (1, .60, .28, 1); b.inputs['Emission Strength'].default_value = 3 if DAY else 5
lamp((-2.35, YB - .7, 3.0), 12 if DAY else 90)
# ---------- light from outside ----------
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; bg = N['Background']; en = N.new('ShaderNodeTexEnvironment'); en.image = img(f'{SRC}/env/{TIME}.hdr'); mp = N.new('ShaderNodeMapping'); tc = N.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value[2] = R(float(os.environ.get('ROT', '0'))); L.new(tc.outputs['Generated'], mp.inputs[0]); L.new(mp.outputs[0], en.inputs[0]); L.new(en.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.0 if DAY else 1.6
def area(p, sx, sy, d, watts, c):
    a = bpy.data.lights.new('a', 'AREA'); a.shape = 'RECTANGLE'; a.size, a.size_y, a.energy, a.color = sx, sy, watts, c; o = bpy.data.objects.new('a', a); o.location = p; o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; col.objects.link(o)
if DAY:
    s = bpy.data.lights.new('sun', 'SUN'); s.energy = 9; s.angle = .012; s.color = (1, .86, .66); o = bpy.data.objects.new('sun', s); o.rotation_euler = Vector((-.55, .5, -.66)).to_track_quat('-Z', 'Y').to_euler(); col.objects.link(o)
    for s in (-1, 1): [area((s * (HX + 1.0), b * BL, 4.2), 1.6, 1.9, (-s, 0, -.35), 105, (.86, .93, 1)) for b in (-1, 0, 1)]
    area((-.6, HY + 1.2, 2.6), 5, 4, (0, -1, -.1), 200, (.92, .96, 1)); area((0, -HY - 1.1, 4), 9, 2.4, (0, 1, -.35), 190, (.9, .95, 1))
else:
    for s in (-1, 1): [area((s * (HX + 1.0), b * BL, 4.2), 1.6, 1.9, (-s, 0, -.35), 16, (.38, .58, 1)) for b in (-1, 0, 1)]
    area((0, -HY - 1.1, 4), 9, 2.4, (0, 1, -.35), 120, (.38, .58, 1))

# ---------- output ----------
if WHAT == 'glb':
    # Light copies of the same shapes: the app paints the traced picture onto them.
    plate = grid('plate', lambda u, v: (-60 + u * 120, HY + 60, -2 + v * 60), 16, 8, IRON, flip=False); shell.append(plate) if plate not in shell else None
    for g, nm in ((shell, 'shell'), (props, 'props')):
        bpy.ops.object.select_all(action='DESELECT')
        for o in g:
            o.select_set(True)
            if g is props and len(o.data.polygons) > 1500: md = o.modifiers.new('d', 'DECIMATE'); md.ratio = max(.04, 1500 / len(o.data.polygons))
        bpy.context.view_layer.objects.active = g[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = nm; o.data.materials.clear(); [o.data.uv_layers.remove(u) for u in list(o.data.uv_layers)]; print(nm, len(o.data.polygons), 'faces')
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{OUT}_{nm}.glb', use_selection=True, export_materials='NONE', export_texcoords=False, export_normals=False, export_yup=True)
    sys.exit()
sc.render.engine = 'CYCLES'; cy = sc.cycles; pr = bpy.context.preferences.addons['cycles'].preferences if 'cycles' in bpy.context.preferences.addons else None
if pr is None: bpy.ops.preferences.addon_enable(module='cycles'); pr = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA'):
    try:
        pr.compute_device_type = kind; pr.get_devices(); gp = [d for d in pr.devices if d.type == kind]
        if gp: [setattr(d, 'use', d.type == kind) for d in pr.devices]; cy.device = 'GPU'; print('using', gp[0].name, kind); break
    except TypeError as e: print(e)
cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_use_gpu = False; cy.max_bounces = 10; cy.diffuse_bounces = 6; cy.sample_clamp_indirect = 8; cy.caustics_reflective = cy.caustics_refractive = False; cy.use_auto_tile = True; cy.tile_size = 2048
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); col.objects.link(co); sc.camera = co; sc.render.resolution_percentage = 100
if WHAT == 'look':
    V = {'a': ((3.9, -4.9, 1.35), (0, 0, .55), 30), 'b': ((-5, -7, 1.7), (2, 6, 1.6), 75), 'c': ((-4.5, 7, 1.7), (3, -6, 1.8), 75)}[os.environ.get('V', 'b')]; co.location = V[0]; co.rotation_euler = (Vector(V[1]) - Vector(V[0])).to_track_quat('-Z', 'Y').to_euler(); cam.angle = R(V[2] * 1.5); sc.render.resolution_x, sc.render.resolution_y = W, W * 9 // 16
else:
    cam.type = 'PANO'; cam.panorama_type = 'EQUIRECTANGULAR'; co.location = (0, 0, .8 if WHAT == 'light' else EYE); co.rotation_euler = (R(90), 0, 0); sc.render.resolution_x, sc.render.resolution_y = W, W // 2
    if WHAT == 'shell': [setattr(o, 'visible_camera', False) for o in props]
sc.view_settings.view_transform = 'Standard'; im = sc.render.image_settings; f = 'HDR' if OUT.endswith('.hdr') else 'OPEN_EXR' if OUT.endswith('.exr') else 'JPEG'; im.file_format = f
if f == 'OPEN_EXR': im.color_depth = '16'; im.exr_codec = 'DWAA'
sc.view_settings.exposure = float(os.environ.get('EXP', '0')); sc.render.filepath = OUT; bpy.ops.render.render(write_still=True); print('saved', OUT)
