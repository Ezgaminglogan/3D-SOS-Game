"""Generate SOS game models -> public/models/*.glb.
Run: blender -b --factory-startup --python-exit-code 1 -P scripts/blender/generate_models.py
"""
import bpy, bmesh, os, json

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "models")
os.makedirs(OUT, exist_ok=True)

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)


def mat(name, rgb, metal=0.0, rough=0.6):
    m = bpy.data.materials.new(name)
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    return m


def obj(name, bm, mats):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def chamfer(ob, w):
    md = ob.modifiers.new("Chamfer", "BEVEL")
    md.width = w
    md.segments = 1
    md.limit_method = "ANGLE"
    md.harden_normals = True


# Board tile: 1x1, 0.2 tall, bottom at z=0. Material 0 = recessed center, 1 = rim.
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0)
bmesh.ops.scale(bm, vec=(1, 1, 0.2), verts=bm.verts)
bmesh.ops.translate(bm, vec=(0, 0, 0.1), verts=bm.verts)
bm.faces.ensure_lookup_table()
top = max(bm.faces, key=lambda f: f.calc_center_median().z)
for f in bm.faces:
    f.material_index = 1
bmesh.ops.inset_individual(bm, faces=[top], thickness=0.09)
bmesh.ops.translate(bm, vec=(0, 0, -0.035), verts=top.verts)
top.material_index = 0
tile = obj("BoardTile", bm, [mat("TileCenter", (0.95, 0.94, 0.9)), mat("TileRim", (0.07, 0.07, 0.07))])
chamfer(tile, 0.025)

# Block letters from a 5x5 pixel pattern (cell 0.14 -> 0.7 wide), 0.22 tall, bottom-flush centered origin.
PAT = {
    "S": ["#####", "#....", "#####", "....#", "#####"],
    "O": ["#####", "#...#", "#...#", "#...#", "#####"],
}


def letter(ch):
    c, h = 0.14, 0.22
    cells = {(r, k) for r, row in enumerate(PAT[ch]) for k, v in enumerate(row) if v == "#"}
    bm = bmesh.new()
    vcache = {}

    def v(x, y, z):
        key = (x, y, z)
        if key not in vcache:
            vcache[key] = bm.verts.new(((x - 2.5) * c, (2.5 - y) * c, z * h))
        return vcache[key]

    # emit only exposed faces (voxel mesher), grid coords: x=col, y=row
    for r, k in cells:
        bm.faces.new([v(k, r, 1), v(k, r + 1, 1), v(k + 1, r + 1, 1), v(k + 1, r, 1)][::-1])  # top
        bm.faces.new([v(k, r, 0), v(k, r + 1, 0), v(k + 1, r + 1, 0), v(k + 1, r, 0)])  # bottom
        if (r - 1, k) not in cells:
            bm.faces.new([v(k, r, 0), v(k + 1, r, 0), v(k + 1, r, 1), v(k, r, 1)])
        if (r + 1, k) not in cells:
            bm.faces.new([v(k, r + 1, 0), v(k, r + 1, 1), v(k + 1, r + 1, 1), v(k + 1, r + 1, 0)])
        if (r, k - 1) not in cells:
            bm.faces.new([v(k, r, 0), v(k, r, 1), v(k, r + 1, 1), v(k, r + 1, 0)])
        if (r, k + 1) not in cells:
            bm.faces.new([v(k + 1, r, 0), v(k + 1, r + 1, 0), v(k + 1, r + 1, 1), v(k + 1, r, 1)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.dissolve_limit(bm, angle_limit=0.01, verts=bm.verts, edges=bm.edges)
    ob = obj("Letter" + ch, bm, [mat("LetterBody", (0.1, 0.1, 0.1), rough=0.45)])
    chamfer(ob, 0.018)
    return ob


ls, lo = letter("S"), letter("O")

# Strike beam: 1 unit long on X, centered origin, scaled in-engine.
bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1.0)
bmesh.ops.scale(bm, vec=(1, 0.12, 0.08), verts=bm.verts)
beam = obj("StrikeBeam", bm, [mat("BeamBody", (0.98, 0.8, 0.08), rough=0.4)])
chamfer(beam, 0.02)

report = {}
for ob, fn in [(tile, "board-tile.glb"), (ls, "letter-s.glb"), (lo, "letter-o.glb"), (beam, "strike-beam.glb")]:
    for o in bpy.data.objects:
        o.select_set(o is ob)
    bpy.context.view_layer.objects.active = ob
    path = os.path.join(OUT, fn)
    r = bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_apply=True)
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    tb = bmesh.new()
    tb.from_mesh(me)
    report[fn] = {
        "result": list(r),
        "bytes": os.path.getsize(path),
        "dims": [round(d, 3) for d in ob.dimensions],
        "tris": sum(len(p.vertices) - 2 for p in me.polygons),
        "non_manifold_edges": sum(1 for e in tb.edges if not e.is_manifold),
    }
    tb.free()
    ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()
print("@@JSON@@" + json.dumps(report))
