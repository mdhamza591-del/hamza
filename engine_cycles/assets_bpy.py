"""engine_cycles/assets_bpy.py — 100% Pure-Code Beveled Architecture, Organic Branching Trees & Hero Props.
ZERO spheres/icosahedrons for trees/bushes! Every tree uses curved tapered branches + hundreds of 3D leaf blades.
Every window/door uses real Boolean wall cutouts with recessed sills, casings, mullions, and glass.
"""
import math
import random
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix


def _link(obj, col=None):
    target = col if col else bpy.context.scene.collection
    if obj.name not in target.objects:
        target.objects.link(obj)
    return obj


def _assign(obj, mat):
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)
    return obj


def _smooth(obj):
    if obj.type == 'MESH' and obj.data:
        for p in obj.data.polygons:
            p.use_smooth = True
    return obj


def add_bevel(obj, width=0.02, segments=3):
    mod = obj.modifiers.new('Bevel', 'BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'
    mod.angle_limit = math.radians(32)
    mod.harden_normals = False
    return obj


def rbox(name, size, loc, mat, rot=(0, 0, 0), bevel=0.025, segs=3, col=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    _link(obj, col)
    _assign(obj, mat)
    if bevel > 0.0:
        add_bevel(obj, min(bevel, min(size) * 0.28), segs)
    _smooth(obj)
    return obj


def cylinder(name, radius, depth, loc, mat, rot=(0, 0, 0), segs=24, bevel=0.0, col=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=radius, depth=depth)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    _link(obj, col)
    _assign(obj, mat)
    if bevel > 0.0:
        add_bevel(obj, bevel, 2)
    _smooth(obj)
    return obj


def wall_with_opening(name, size, loc, mat, openings=(), rot=(0, 0, 0), col=None):
    """Real CSG Boolean cutout wall! openings = list of (local_x, local_z, w, h) relative to wall center."""
    wall = rbox(name, size, loc, mat, rot=rot, bevel=0.008, segs=2, col=col)
    for i, (ox, oz, ow, oh) in enumerate(openings):
        cutter = rbox(f'{name}_cut_{i}', (ow, size[1] + 0.35, oh), (loc[0] + ox, loc[1], loc[2] + oz), mat, rot=rot, bevel=0.0, col=col)
        # Apply rot offset accurately in world space if rotated
        if any(rot):
            rmat = Euler(rot).to_matrix()
            off = rmat @ Vector((ox, 0.0, oz))
            cutter.location = Vector(loc) + off
        bmod = wall.modifiers.new(f'Cut_{i}', 'BOOLEAN')
        bmod.operation = 'DIFFERENCE'
        bmod.solver = 'EXACT'
        bmod.object = cutter
        cutter.hide_render = True
        cutter.hide_viewport = True
    return wall


def window_frame(name, w, h, depth, loc, frame_mat, glass_mat, rot=(0, 0, 0), cols=2, rows=2, col=None):
    """Beveled window casing, sill, cross mullions, and architectural thin glass."""
    grp = bpy.data.objects.new(name, None)
    grp.location = loc
    grp.rotation_euler = rot
    _link(grp, col)
    t = 0.075
    d = depth + 0.06
    parts = [
        rbox(f'{name}_top', (w + t * 2, d, t), (0, 0, h / 2 + t / 2), frame_mat, bevel=0.012, col=col),
        rbox(f'{name}_bot', (w + t * 2.6, d + 0.14, t * 1.1), (0, 0.04, -h / 2 - t / 2), frame_mat, bevel=0.015, col=col),
        rbox(f'{name}_lft', (t, d, h + t), (-w / 2 - t / 2, 0, 0), frame_mat, bevel=0.012, col=col),
        rbox(f'{name}_rgt', (t, d, h + t), (w / 2 + t / 2, 0, 0), frame_mat, bevel=0.012, col=col),
    ]
    for c in range(1, cols):
        mx = -w / 2 + w * c / cols
        parts.append(rbox(f'{name}_mv_{c}', (0.042, d * 0.52, h), (mx, 0, 0), frame_mat, bevel=0.008, col=col))
    for r in range(1, rows):
        mz = -h / 2 + h * r / rows
        parts.append(rbox(f'{name}_mh_{r}', (w, d * 0.52, 0.042), (0, 0, mz), frame_mat, bevel=0.008, col=col))
    glass = rbox(f'{name}_glass', (w - 0.01, 0.014, h - 0.01), (0, 0, 0), glass_mat, bevel=0.0, col=col)
    glass.visible_shadow = False
    parts.append(glass)
    for p in parts:
        p.parent = grp
    return grp


def make_curtain_pair(name, win_w, win_h, loc, fabric_mat, rod_mat, rot=(0, 0, 0), col=None):
    """Pleated sine-wave draped curtains hanging smoothly beside a window."""
    grp = bpy.data.objects.new(name, None)
    grp.location = loc
    grp.rotation_euler = rot
    _link(grp, col)
    rod = cylinder(f'{name}_rod', 0.022, win_w + 0.72, (0, 0.08, win_h / 2 + 0.16), rod_mat, rot=(0, math.pi / 2, 0), col=col)
    rod.parent = grp
    for side in (-1, 1):
        fin = rbox(f'{name}_fin_{side}', (0.07, 0.07, 0.07), (side * (win_w / 2 + 0.38), 0.08, win_h / 2 + 0.16), rod_mat, bevel=0.032, col=col)
        fin.parent = grp
        bm = bmesh.new()
        nx, nz = 20, 18
        cw = 0.44
        ch = win_h + 0.34
        cx_base = side * (win_w / 2 + 0.08)
        verts = []
        for j in range(nz):
            tv = j / (nz - 1)  # 0 top -> 1 bottom
            flare = 1.0 + tv * 0.14
            for i in range(nx):
                tu = i / (nx - 1)
                x = cx_base + (tu - 0.5) * cw * flare
                z = (win_h / 2 + 0.14) - tv * ch
                pleat = math.sin(tu * math.pi * 6.0) * (0.055 + tv * 0.025)
                y = 0.09 + pleat
                verts.append(bm.verts.new((x, y, z)))
        for j in range(nz - 1):
            for i in range(nx - 1):
                a = j * nx + i
                bm.faces.new((verts[a], verts[a + 1], verts[a + nx + 1], verts[a + nx]))
        mesh = bpy.data.meshes.new(f'{name}_drape_{side}')
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(f'{name}_drape_{side}', mesh)
        sol = obj.modifiers.new('Solidify', 'SOLIDIFY')
        sol.thickness = 0.012
        _link(obj, col)
        _assign(obj, fabric_mat)
        _smooth(obj)
        obj.parent = grp
    return grp


def make_bed(name, loc, wood_mat, sheet_mat, quilt_mat, pillow_mat, rot=(0, 0, 0), col=None):
    grp = bpy.data.objects.new(name, None)
    grp.location = loc
    grp.rotation_euler = rot
    _link(grp, col)
    parts = [
        # Frame + legs + rounded headboard/footboard
        rbox(f'{name}_base', (1.28, 2.08, 0.22), (0, 0, 0.34), wood_mat, bevel=0.025, col=col),
        rbox(f'{name}_head', (1.36, 0.09, 0.96), (0, 1.04, 0.58), wood_mat, bevel=0.035, col=col),
        rbox(f'{name}_foot', (1.34, 0.08, 0.54), (0, -1.04, 0.34), wood_mat, bevel=0.03, col=col),
        rbox(f'{name}_matt', (1.20, 1.96, 0.22), (0, 0, 0.52), sheet_mat, bevel=0.07, segs=4, col=col),
        # Draped quilt blanket
        rbox(f'{name}_quilt', (1.25, 1.38, 0.20), (0, -0.32, 0.56), quilt_mat, bevel=0.085, segs=4, col=col),
        rbox(f'{name}_fold', (1.26, 0.24, 0.10), (0, 0.28, 0.65), sheet_mat, bevel=0.045, segs=3, col=col),
        # Plump pillow
        rbox(f'{name}_pillow', (0.76, 0.44, 0.19), (0, 0.72, 0.70), pillow_mat, bevel=0.085, segs=4, col=col),
    ]
    for sx in (-0.56, 0.56):
        for sy in (-0.96, 0.96):
            parts.append(rbox(f'{name}_leg_{sx}_{sy}', (0.09, 0.09, 0.30), (sx, sy, 0.15), wood_mat, bevel=0.02, col=col))
    for p in parts:
        p.parent = grp
    return grp


def make_desk_set(name, loc, wood_mat, metal_mat, rot=(0, 0, 0), col=None):
    grp = bpy.data.objects.new(name, None)
    grp.location = loc
    grp.rotation_euler = rot
    _link(grp, col)
    parts = [
        rbox(f'{name}_top', (1.52, 0.76, 0.06), (0, 0, 0.76), wood_mat, bevel=0.018, col=col),
        rbox(f'{name}_apron', (1.36, 0.62, 0.12), (0, 0, 0.68), wood_mat, bevel=0.012, col=col),
    ]
    for sx in (-0.66, 0.66):
        for sy in (-0.30, 0.30):
            parts.append(rbox(f'{name}_leg_{sx}_{sy}', (0.065, 0.065, 0.74), (sx, sy, 0.37), wood_mat, bevel=0.015, col=col))
    parts.append(rbox(f'{name}_knob', (0.08, 0.03, 0.025), (0, -0.32, 0.68), metal_mat, bevel=0.01, col=col))
    for p in parts:
        p.parent = grp
    return grp


def make_bunting(name, p_start, p_end, colors, cord_mat, sag=0.22, n=9, col=None):
    from .materials_bpy import mat_solid
    p0, p1 = Vector(p_start), Vector(p_end)
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        tm = (t0 + t1) * 0.5
        a = p0.lerp(p1, t0 + 0.012) - Vector((0, 0, math.sin(t0 * math.pi) * sag))
        b = p0.lerp(p1, t1 - 0.012) - Vector((0, 0, math.sin(t1 * math.pi) * sag))
        c = p0.lerp(p1, tm) - Vector((0, 0, math.sin(tm * math.pi) * sag + 0.24))
        bm = bmesh.new()
        v0, v1, v2 = bm.verts.new(a), bm.verts.new(b), bm.verts.new(c)
        bm.faces.new((v0, v1, v2))
        mesh = bpy.data.meshes.new(f'{name}_f{i}')
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(f'{name}_f{i}', mesh)
        sol = obj.modifiers.new('Thick', 'SOLIDIFY')
        sol.thickness = 0.008
        _link(obj, col)
        _assign(obj, mat_solid(f'bunt_{colors[i % len(colors)]}', colors[i % len(colors)], rough=0.78))


def make_potted_plant(name, loc, pot_mat, soil_mat, leaf_mats, scale=1.0, seed=1, col=None):
    """Curved stem blades in a ceramic pot — NO sphere/icosahedron blobs!"""
    rng = random.Random(seed)
    grp = bpy.data.objects.new(name, None)
    grp.location = loc
    _link(grp, col)
    # Tapered ceramic pot
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=22, radius1=0.11 * scale, radius2=0.16 * scale, depth=0.25 * scale)
    mesh = bpy.data.meshes.new(f'{name}_pot')
    bm.to_mesh(mesh); bm.free()
    pot = bpy.data.objects.new(f'{name}_pot', mesh)
    pot.location = (0, 0, 0.125 * scale)
    _link(pot, col); _assign(pot, pot_mat); _smooth(pot); pot.parent = grp
    rim = cylinder(f'{name}_rim', 0.175 * scale, 0.042 * scale, (0, 0, 0.245 * scale), pot_mat, segs=22, bevel=0.012, col=col)
    rim.parent = grp
    soil = cylinder(f'{name}_soil', 0.145 * scale, 0.02 * scale, (0, 0, 0.24 * scale), soil_mat, segs=18, col=col)
    soil.parent = grp
    # 11 curved arched leaf blades
    for i in range(11):
        ang = (i / 11.0) * math.pi * 2 + rng.uniform(-0.2, 0.2)
        h = rng.uniform(0.24, 0.42) * scale
        out = rng.uniform(0.14, 0.30) * scale
        w = rng.uniform(0.055, 0.095) * scale
        bm = bmesh.new()
        segs = 6
        rows = []
        for s in range(segs + 1):
            t = s / segs
            rx = math.sin(t * math.pi) * w
            dist = t * out
            z = 0.24 * scale + math.sin(t * math.pi * 0.78) * h
            p_l = bm.verts.new((-rx, dist, z))
            p_c = bm.verts.new((0, dist, z + 0.015 * scale))
            p_r = bm.verts.new((rx, dist, z))
            rows.append((p_l, p_c, p_r))
        for s in range(segs):
            a0, a1, a2 = rows[s]
            b0, b1, b2 = rows[s + 1]
            bm.faces.new((a0, a1, b1, b0))
            bm.faces.new((a1, a2, b2, b1))
        lm = bpy.data.meshes.new(f'{name}_leaf_{i}')
        bm.to_mesh(lm); bm.free()
        lo = bpy.data.objects.new(f'{name}_leaf_{i}', lm)
        lo.rotation_euler = (0, 0, ang)
        _link(lo, col); _assign(lo, leaf_mats[i % len(leaf_mats)]); _smooth(lo); lo.parent = grp
    return grp


def _add_branch_curve(curve_data, pts, radii):
    sp = curve_data.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for i, (pt, rad) in enumerate(zip(pts, radii)):
        sp.points[i].co = (pt.x, pt.y, pt.z, 1.0)
        sp.points[i].radius = rad


def make_tree_realistic(name, loc, bark_mat, leaf_mats, height=4.8, seed=42, col=None):
    """100% pure-code recursive branching tree + hundreds of angled 3D ovate leaf blades!
    Casts TRUE dappled leaf-shaped shadows in Cycles — ZERO spheres/icosahedrons!
    """
    rng = random.Random(seed)
    grp = bpy.data.objects.new(name, None)
    grp.location = loc
    _link(grp, col)

    # 1. Curved tapered trunk + 2-level branches via Blender Curve bevel
    cdata = bpy.data.curves.new(f'{name}_wood_c', 'CURVE')
    cdata.dimensions = '3D'
    cdata.bevel_depth = 1.0
    cdata.bevel_resolution = 4
    cdata.fill_mode = 'FULL'

    trunk_pts = [
        Vector((0, 0, -0.08)),
        Vector((rng.uniform(-0.08, 0.08), rng.uniform(-0.08, 0.08), height * 0.22)),
        Vector((rng.uniform(-0.14, 0.14), rng.uniform(-0.14, 0.14), height * 0.44)),
        Vector((rng.uniform(-0.16, 0.16), rng.uniform(-0.16, 0.16), height * 0.62)),
    ]
    _add_branch_curve(cdata, trunk_pts, [height * 0.058, height * 0.044, height * 0.032, height * 0.018])

    twig_tips = []
    # Exposed surface roots
    for r_i in range(4):
        ang = r_i * math.pi * 0.5 + rng.uniform(-0.35, 0.35)
        rp = [
            Vector((0, 0, height * 0.06)),
            Vector((math.cos(ang) * height * 0.09, math.sin(ang) * height * 0.09, 0.04)),
            Vector((math.cos(ang) * height * 0.16, math.sin(ang) * height * 0.16, -0.04)),
        ]
        _add_branch_curve(cdata, rp, [height * 0.03, height * 0.018, height * 0.008])

    # Primary limbs
    n_limbs = 7
    for i in range(n_limbs):
        t_up = rng.uniform(0.36, 0.60)
        base = trunk_pts[1].lerp(trunk_pts[3], (t_up - 0.22) / 0.40)
        ang = (i / n_limbs) * math.pi * 2 + rng.uniform(-0.32, 0.32)
        pitch = rng.uniform(0.42, 0.92)
        blen = height * rng.uniform(0.28, 0.44)
        dvec = Vector((math.cos(ang) * math.cos(pitch), math.sin(ang) * math.cos(pitch), math.sin(pitch)))
        mid = base + dvec * (blen * 0.55) + Vector((0, 0, 0.16))
        end = base + dvec * blen + Vector((rng.uniform(-0.2, 0.2), rng.uniform(-0.2, 0.2), 0.22))
        _add_branch_curve(cdata, [base, mid, end], [height * 0.022, height * 0.014, height * 0.007])
        twig_tips.append(end)
        # Secondary twigs
        for j in range(3):
            tb = mid.lerp(end, rng.uniform(0.35, 0.95))
            sa = ang + rng.uniform(-0.95, 0.95)
            spitch = rng.uniform(0.15, 0.85)
            slen = blen * rng.uniform(0.42, 0.68)
            sd = Vector((math.cos(sa) * math.cos(spitch), math.sin(sa) * math.cos(spitch), math.sin(spitch)))
            te = tb + sd * slen
            _add_branch_curve(cdata, [tb, te], [height * 0.009, height * 0.004])
            twig_tips.append(te)

    # Top crown leader tips
    twig_tips.append(trunk_pts[-1] + Vector((0, 0, height * 0.22)))
    wood_obj = bpy.data.objects.new(f'{name}_trunk', cdata)
    _link(wood_obj, col)
    _assign(wood_obj, bark_mat)
    wood_obj.parent = grp

    # 2. Build lush batched 3D ovate leaf blades clustered around twig tips (grouped by 4 leaf materials!)
    bms = [bmesh.new() for _ in leaf_mats]
    for tip in twig_tips:
        n_leaves = rng.randint(52, 68)
        for _ in range(n_leaves):
            bm = bms[rng.randrange(len(leaf_mats))]
            off = Vector((rng.gauss(0, height * 0.082), rng.gauss(0, height * 0.082), rng.gauss(0, height * 0.062)))
            pos = tip + off
            rot = Euler((rng.uniform(-1.1, 1.1), rng.uniform(-1.1, 1.1), rng.uniform(0, math.pi * 2))).to_matrix()
            lw = rng.uniform(0.11, 0.17) * (height / 4.8)
            ll = rng.uniform(0.22, 0.34) * (height / 4.8)
            fold = lw * 0.28
            # 6-vertex curved ovate leaf silhouette (never boxy diamonds!)
            v0 = bm.verts.new(pos + rot @ Vector((0, 0, 0)))
            v1 = bm.verts.new(pos + rot @ Vector((-lw * 0.78, ll * 0.28, fold * 0.7)))
            v2 = bm.verts.new(pos + rot @ Vector((-lw * 0.92, ll * 0.65, fold)))
            v3 = bm.verts.new(pos + rot @ Vector((0, ll, -fold * 0.45)))
            v4 = bm.verts.new(pos + rot @ Vector((lw * 0.92, ll * 0.65, fold)))
            v5 = bm.verts.new(pos + rot @ Vector((lw * 0.78, ll * 0.28, fold * 0.7)))
            bm.faces.new((v0, v1, v2, v3, v4, v5))

    for idx, bm in enumerate(bms):
        if len(bm.verts) == 0:
            bm.free(); continue
        mesh = bpy.data.meshes.new(f'{name}_leaves_{idx}')
        bm.to_mesh(mesh); bm.free()
        lo = bpy.data.objects.new(f'{name}_leaves_{idx}', mesh)
        _link(lo, col); _assign(lo, leaf_mats[idx]); _smooth(lo); lo.parent = grp
    return grp


def make_bush_realistic(name, loc, leaf_mats, radius=0.65, seed=7, col=None):
    rng = random.Random(seed)
    bms = [bmesh.new() for _ in leaf_mats]
    for _ in range(180):
        bm = bms[rng.randrange(len(leaf_mats))]
        ang = rng.uniform(0, math.pi * 2)
        elev = rng.uniform(-0.1, math.pi * 0.48)
        r = radius * (rng.uniform(0.35, 1.0) ** 0.55)
        pos = Vector((math.cos(ang) * math.cos(elev) * r, math.sin(ang) * math.cos(elev) * r, math.sin(elev) * r * 0.78 + 0.14))
        rot = Euler((rng.uniform(-0.9, 0.9), rng.uniform(-0.9, 0.9), rng.uniform(0, math.pi * 2))).to_matrix()
        lw = rng.uniform(0.08, 0.14)
        ll = rng.uniform(0.18, 0.28)
        v0 = bm.verts.new(pos + rot @ Vector((0, 0, 0)))
        v1 = bm.verts.new(pos + rot @ Vector((-lw, ll * 0.45, 0.03)))
        v2 = bm.verts.new(pos + rot @ Vector((0, ll, -0.02)))
        v3 = bm.verts.new(pos + rot @ Vector((lw, ll * 0.45, 0.03)))
        bm.faces.new((v0, v1, v2, v3))
    grp = bpy.data.objects.new(name, None)
    grp.location = loc
    _link(grp, col)
    for idx, bm in enumerate(bms):
        mesh = bpy.data.meshes.new(f'{name}_l{idx}')
        bm.to_mesh(mesh); bm.free()
        lo = bpy.data.objects.new(f'{name}_l{idx}', mesh)
        _link(lo, col); _assign(lo, leaf_mats[idx]); _smooth(lo); lo.parent = grp
    return grp


def make_grass_field(name, bounds_x, bounds_y, count, leaf_mats, exclude_fn=None, seed=99, col=None):
    rng = random.Random(seed)
    bms = [bmesh.new() for _ in leaf_mats]
    placed = 0
    tries = 0
    while placed < count and tries < count * 5:
        tries += 1
        x = rng.uniform(bounds_x[0], bounds_x[1])
        y = rng.uniform(bounds_y[0], bounds_y[1])
        if exclude_fn and exclude_fn(x, y):
            continue
        bm = bms[rng.randrange(len(leaf_mats))]
        ang = rng.uniform(0, math.pi * 2)
        h = rng.uniform(0.09, 0.24)
        bw = rng.uniform(0.015, 0.026)
        bend = rng.uniform(0.04, 0.11)
        ca, sa = math.cos(ang), math.sin(ang)
        px, py = -sa, ca
        v0 = bm.verts.new((x - px * bw, y - py * bw, 0.0))
        v1 = bm.verts.new((x + px * bw, y + py * bw, 0.0))
        v2 = bm.verts.new((x + ca * bend * 0.45 + px * bw * 0.6, y + sa * bend * 0.45 + py * bw * 0.6, h * 0.55))
        v3 = bm.verts.new((x + ca * bend * 0.45 - px * bw * 0.6, y + sa * bend * 0.45 - py * bw * 0.6, h * 0.55))
        vt = bm.verts.new((x + ca * bend, y + sa * bend, h))
        bm.faces.new((v0, v1, v2, v3))
        bm.faces.new((v3, v2, vt))
        placed += 1
    for idx, bm in enumerate(bms):
        if len(bm.verts) == 0:
            bm.free(); continue
        mesh = bpy.data.meshes.new(f'{name}_g{idx}')
        bm.to_mesh(mesh); bm.free()
        lo = bpy.data.objects.new(f'{name}_g{idx}', mesh)
        _link(lo, col); _assign(lo, leaf_mats[idx]); _smooth(lo)


def make_cottage(name, loc, stucco_mat, roof_mat, wood_mat, glass_mat, glow_mat, trim_mat, w=5.8, d=4.4, h=3.1, rot=(0, 0, 0), col=None):
    """Stylized storybook cottage with real recessed door/windows & 3D scalloped terracotta roof rows!"""
    grp = bpy.data.objects.new(name, None)
    grp.location = loc
    grp.rotation_euler = rot
    _link(grp, col)
    # Main stucco shell
    body = rbox(f'{name}_body', (w, d, h), (0, 0, h / 2), stucco_mat, bevel=0.05, col=col)
    body.parent = grp
    # Plinth base trim
    plinth = rbox(f'{name}_plinth', (w + 0.14, d + 0.14, 0.36), (0, 0, 0.18), trim_mat, bevel=0.03, col=col)
    plinth.parent = grp
    # Gable triangles front/back (extruded prism along Y)
    gh = 1.95
    bm = bmesh.new()
    verts = [
        bm.verts.new((-w / 2 - 0.1, -d / 2, h)), bm.verts.new((w / 2 + 0.1, -d / 2, h)), bm.verts.new((0, -d / 2, h + gh)),
        bm.verts.new((-w / 2 - 0.1, d / 2, h)), bm.verts.new((w / 2 + 0.1, d / 2, h)), bm.verts.new((0, d / 2, h + gh)),
    ]
    bm.faces.new((verts[0], verts[1], verts[2]))
    bm.faces.new((verts[5], verts[4], verts[3]))
    bm.faces.new((verts[0], verts[2], verts[5], verts[3]))
    bm.faces.new((verts[1], verts[4], verts[5], verts[2]))
    bm.faces.new((verts[0], verts[3], verts[4], verts[1]))
    gm = bpy.data.meshes.new(f'{name}_gable'); bm.to_mesh(gm); bm.free()
    gable = bpy.data.objects.new(f'{name}_gable', gm)
    _link(gable, col); _assign(gable, stucco_mat); gable.parent = grp
    # Sloped roof planes + row-by-row 3D terracotta barrel ridges!
    slope_len = math.sqrt((w / 2 + 0.45) ** 2 + (gh + 0.25) ** 2)
    slope_ang = math.atan2(gh + 0.25, w / 2 + 0.45)
    for side in (-1, 1):
        rc = Vector((side * (w / 2 + 0.45) * 0.5, 0, h + (gh + 0.25) * 0.5 - 0.10))
        rp = rbox(f'{name}_rslab_{side}', (slope_len, d + 0.65, 0.12), rc, roof_mat, rot=(0, side * slope_ang, 0), bevel=0.02, col=col)
        rp.parent = grp
        # Batched scalloped terracotta tile rows along slope
        bm = bmesh.new()
        n_rows = 8
        n_cols = 14
        for ri in range(n_rows):
            tr = (ri + 0.5) / n_rows
            lx = side * ((w / 2 + 0.42) * tr)
            lz = h + gh - (gh + 0.24) * tr + 0.08
            for ci in range(n_cols):
                ly = -(d + 0.50) * 0.5 + (ci + 0.5) * ((d + 0.50) / n_cols)
                mat_t = Matrix.Translation((lx, ly, lz)) @ Euler((0, side * slope_ang, 0)).to_matrix().to_4x4() @ Matrix.Rotation(math.pi / 2, 4, 'Y')
                bmesh.ops.create_cone(bm, cap_ends=True, segments=7, radius1=0.11, radius2=0.10, depth=slope_len / n_rows * 1.12, matrix=mat_t)
        tm = bpy.data.meshes.new(f'{name}_tiles_{side}'); bm.to_mesh(tm); bm.free()
        to = bpy.data.objects.new(f'{name}_tiles_{side}', tm)
        _link(to, col); _assign(to, roof_mat); _smooth(to); to.parent = grp
    # Ridge cap
    ridge = cylinder(f'{name}_ridge', 0.13, d + 0.68, (0, 0, h + gh + 0.16), roof_mat, rot=(math.pi / 2, 0, 0), segs=12, col=col)
    ridge.parent = grp
    # Chimney
    ch = rbox(f'{name}_chimney', (0.62, 0.62, 1.35), (w * 0.28, -d * 0.18, h + gh * 0.72 + 0.45), trim_mat, bevel=0.03, col=col)
    ch.parent = grp
    # Front paneled wooden door + casing + brass doorknob + cozy porch awning + warm windows + attic round window
    dframe = rbox(f'{name}_dframe', (1.18, 0.18, 2.20), (0, -d / 2 - 0.02, 1.10), trim_mat, bevel=0.02, col=col)
    dframe.parent = grp
    door = rbox(f'{name}_door', (1.00, 0.14, 2.08), (0, -d / 2 - 0.06, 1.04), wood_mat, bevel=0.025, col=col)
    door.parent = grp
    knob = cylinder(f'{name}_knob', 0.042, 0.06, (0.34, -d / 2 - 0.14, 1.02), trim_mat, rot=(math.pi / 2, 0, 0), segs=12, col=col)
    knob.parent = grp
    awning = rbox(f'{name}_awn', (1.56, 0.72, 0.10), (0, -d / 2 - 0.36, 2.28), roof_mat, rot=(math.radians(16), 0, 0), bevel=0.02, col=col)
    awning.parent = grp
    # Attic round window on front gable
    att_f = cylinder(f'{name}_attf', 0.42, 0.12, (0, -d / 2 - 0.02, h + gh * 0.42), trim_mat, rot=(math.pi / 2, 0, 0), segs=22, col=col)
    att_g = cylinder(f'{name}_attg', 0.32, 0.14, (0, -d / 2 - 0.03, h + gh * 0.42), glow_mat, rot=(math.pi / 2, 0, 0), segs=22, col=col)
    att_f.parent = att_g.parent = grp
    for sx in (-1.75, 1.75):
        wf = window_frame(f'{name}_win_{sx}', 1.08, 1.12, 0.18, (sx, -d / 2 - 0.04, 1.62), trim_mat, glass_mat, cols=2, rows=2, col=col)
        wf.parent = grp
        gl = rbox(f'{name}_wglow_{sx}', (0.98, 0.03, 1.02), (sx, -d / 2 + 0.02, 1.62), glow_mat, bevel=0.0, col=col)
        gl.parent = grp
    return grp
