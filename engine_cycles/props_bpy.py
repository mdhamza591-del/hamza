"""engine_cycles/props_bpy.py — 100% Pure-Code Hero Props for School, Bunker, Rooftop, Bedroom & Bathroom.
Every prop uses chamfered bevels, recessed details, lathe/curved profiles, and metallic/clearcoat shaders.
"""
import math
import random
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix
from .assets_bpy import _link, _assign, _smooth, rbox, cylinder, add_bevel
from .materials_bpy import (
    mat_metal, mat_painted_enamel, mat_emissive, mat_solid, mat_wood,
    mat_procedural_art, mat_mirror, mat_glass_arch,
)


def make_framed_art(name, w, h, loc, frame_mat, art_kind='rocket', rot=(0, 0, 0), col=None):
    grp = bpy.data.objects.new(name, None)
    grp.location = loc
    grp.rotation_euler = rot
    _link(grp, col)
    t = 0.045
    d = 0.045
    parts = [
        rbox(f'{name}_ft', (w + t * 2, d, t), (0, 0, h / 2 + t / 2), frame_mat, bevel=0.008, col=col),
        rbox(f'{name}_fb', (w + t * 2, d, t), (0, 0, -h / 2 - t / 2), frame_mat, bevel=0.008, col=col),
        rbox(f'{name}_fl', (t, d, h), (-w / 2 - t / 2, 0, 0), frame_mat, bevel=0.008, col=col),
        rbox(f'{name}_fr', (t, d, h), (w / 2 + t / 2, 0, 0), frame_mat, bevel=0.008, col=col),
    ]
    # UV-mapped quad facing -Y
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')
    v0 = bm.verts.new((-w / 2, -0.01, -h / 2))
    v1 = bm.verts.new((w / 2, -0.01, -h / 2))
    v2 = bm.verts.new((w / 2, -0.01, h / 2))
    v3 = bm.verts.new((-w / 2, -0.01, h / 2))
    f = bm.faces.new((v0, v1, v2, v3))
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for loop, uv in zip(f.loops, uvs):
        loop[uv_layer].uv = uv
    pm = bpy.data.meshes.new(f'{name}_canvas'); bm.to_mesh(pm); bm.free()
    pic = bpy.data.objects.new(f'{name}_canvas', pm)
    _link(pic, col); _assign(pic, mat_procedural_art(f'art_{art_kind}', art_kind))
    parts.append(pic)
    for p in parts:
        p.parent = grp
    return grp


def make_screen_quad(name, w, h, loc, art_kind='radar', rot=(0, 0, 0), col=None):
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new('UVMap')
    v0 = bm.verts.new((-w / 2, 0, -h / 2))
    v1 = bm.verts.new((w / 2, 0, -h / 2))
    v2 = bm.verts.new((w / 2, 0, h / 2))
    v3 = bm.verts.new((-w / 2, 0, h / 2))
    f = bm.faces.new((v0, v1, v2, v3))
    for loop, uv in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop[uv_layer].uv = uv
    mesh = bpy.data.meshes.new(name); bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc; obj.rotation_euler = rot
    _link(obj, col); _assign(obj, mat_procedural_art(f'scr_{art_kind}', art_kind))
    return obj


def make_chair(name, loc, wood_mat, seat_mat, rot=(0, 0, 0), col=None):
    grp = bpy.data.objects.new(name, None)
    grp.location = loc; grp.rotation_euler = rot
    _link(grp, col)
    parts = [
        rbox(f'{name}_seat', (0.46, 0.44, 0.055), (0, 0, 0.46), seat_mat, bevel=0.018, col=col),
        rbox(f'{name}_back', (0.46, 0.045, 0.38), (0, 0.20, 0.72), wood_mat, bevel=0.015, col=col),
    ]
    for sx in (-0.19, 0.19):
        parts.append(rbox(f'{name}_bl_{sx}', (0.045, 0.045, 0.88), (sx, 0.20, 0.44), wood_mat, bevel=0.01, col=col))
        parts.append(rbox(f'{name}_fl_{sx}', (0.045, 0.045, 0.45), (sx, -0.18, 0.225), wood_mat, bevel=0.01, col=col))
    for p in parts:
        p.parent = grp
    return grp


def make_desk_lamp(name, loc, shade_mat, brass_mat, bulb_mat, col=None):
    grp = bpy.data.objects.new(name, None)
    grp.location = loc
    _link(grp, col)
    base = cylinder(f'{name}_base', 0.10, 0.035, (0, 0, 0.0175), brass_mat, segs=24, bevel=0.008, col=col)
    stem = cylinder(f'{name}_stem', 0.016, 0.34, (0, 0, 0.18), brass_mat, segs=16, col=col)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=26, radius1=0.145, radius2=0.065, depth=0.19)
    sm = bpy.data.meshes.new(f'{name}_shade'); bm.to_mesh(sm); bm.free()
    shade = bpy.data.objects.new(f'{name}_shade', sm)
    shade.location = (0, 0, 0.36)
    sol = shade.modifiers.new('Thick', 'SOLIDIFY'); sol.thickness = 0.01
    _link(shade, col); _assign(shade, shade_mat); _smooth(shade)
    bulb = cylinder(f'{name}_bulb', 0.045, 0.06, (0, 0, 0.32), bulb_mat, segs=16, col=col)
    for p in (base, stem, shade, bulb):
        p.parent = grp
    return grp


def make_rug(name, w, d, loc, fabric_mat, trim_mat, col=None):
    rbox(f'{name}_trim', (w, d, 0.012), (loc[0], loc[1], loc[2] + 0.006), trim_mat, bevel=0.006, col=col)
    rbox(f'{name}_in', (w - 0.22, d - 0.22, 0.014), (loc[0], loc[1], loc[2] + 0.009), fabric_mat, bevel=0.005, col=col)


def make_locker_bank(name, loc, count=7, locker_col='#d42838', rot=(0, 0, 0), col=None):
    grp = bpy.data.objects.new(name, None)
    grp.location = loc; grp.rotation_euler = rot
    _link(grp, col)
    lw, lh, ld = 0.56, 1.98, 0.48
    body_mat = mat_painted_enamel(f'lck_body_{locker_col}', locker_col, rough=0.28, metal=0.22, coat=0.68)
    door_mat = mat_painted_enamel(f'lck_door_{locker_col}', locker_col, rough=0.22, metal=0.26, coat=0.78)
    chrome = mat_metal('locker_chrome', '#d6dde8', metal=0.95, rough=0.18)
    dark = mat_solid('locker_dark', '#1c1830', rough=0.68)
    # Rubber plinth base
    plinth = rbox(f'{name}_plinth', (count * lw + 0.08, ld - 0.04, 0.14), (count * lw / 2 - lw / 2, 0, 0.07), dark, bevel=0.01, col=col)
    plinth.parent = grp
    # Top cornice
    top = rbox(f'{name}_top', (count * lw + 0.08, ld + 0.04, 0.06), (count * lw / 2 - lw / 2, 0, lh + 0.17), body_mat, bevel=0.014, col=col)
    top.parent = grp
    for i in range(count):
        lx = i * lw
        b = rbox(f'{name}_b{i}', (lw - 0.008, ld, lh), (lx, 0, 0.14 + lh / 2), body_mat, bevel=0.012, col=col)
        d = rbox(f'{name}_d{i}', (lw - 0.045, 0.035, lh - 0.06), (lx, -ld / 2 - 0.012, 0.14 + lh / 2), door_mat, bevel=0.012, col=col)
        h = rbox(f'{name}_h{i}', (0.032, 0.04, 0.16), (lx + lw * 0.34, -ld / 2 - 0.042, 1.18), chrome, bevel=0.008, col=col)
        b.parent = d.parent = h.parent = grp
        # Louver vents top & bottom
        for vz in (1.84, 1.78, 1.72, 0.42, 0.36):
            v = rbox(f'{name}_v{i}_{vz:.2f}', (0.28, 0.018, 0.022), (lx, -ld / 2 - 0.030, vz), dark, bevel=0.004, col=col)
            v.parent = grp
        # Number plate
        np_ = rbox(f'{name}_np{i}', (0.14, 0.012, 0.065), (lx, -ld / 2 - 0.032, 1.56), chrome, bevel=0.004, col=col)
        np_.parent = grp
    return grp


def make_bunker_console(name, loc, rot=(0, 0, 0), col=None):
    """High-craft recessed analog bunker desk — CRT radar, oscilloscope, 3D knobs, glowing buttons & coiled cable!"""
    grp = bpy.data.objects.new(name, None)
    grp.location = loc; grp.rotation_euler = rot
    _link(grp, col)
    steel = mat_metal('bunk_steel', '#465872', metal=0.68, rough=0.38)
    dark_st = mat_metal('bunk_dsteel', '#25324a', metal=0.72, rough=0.46)
    brass = mat_metal('bunk_brass', '#d2a24c', metal=0.92, rough=0.28)
    amber = mat_emissive('bunk_amber', '#ffaa28', 7.5)
    red_l = mat_emissive('bunk_red', '#ff3044', 8.5)
    cyan_l = mat_emissive('bunk_cyan', '#18e0ff', 7.0)
    grn_l = mat_emissive('bunk_grn', '#28f088', 6.5)

    # Heavy chassis
    base = rbox(f'{name}_base', (2.35, 0.92, 0.88), (0, 0, 0.44), dark_st, bevel=0.035, col=col)
    base.parent = grp
    # Tilted console hood facing camera (-Y)
    tilt = bpy.data.objects.new(f'{name}_tilt', None)
    tilt.location = (0, -0.06, 0.89)
    tilt.rotation_euler = (math.radians(24), 0, 0)
    _link(tilt, col); tilt.parent = grp
    panel = rbox(f'{name}_panel', (2.38, 0.82, 0.22), (0, 0, 0), steel, bevel=0.032, col=col)
    panel.parent = tilt
    # Back upright instrument bank
    upr = rbox(f'{name}_upr', (2.34, 0.46, 0.84), (0, 0.28, 1.24), steel, bevel=0.032, col=col)
    upr.parent = grp
    # Recessed CRT radar + oscilloscope screens inside thick dark bezels (flush!)
    for sx, kind in ((-0.62, 'radar'), (0.28, 'scope')):
        bz = rbox(f'{name}_bz_{kind}', (0.72, 0.08, 0.56), (sx, 0.04, 1.26), dark_st, bevel=0.022, col=col)
        bz.parent = grp
        sc = make_screen_quad(f'{name}_sc_{kind}', 0.62, 0.46, (sx, -0.005, 1.26), kind, col=col)
        sc.parent = grp
    # Analog VU meter box
    vu_bz = rbox(f'{name}_vubz', (0.38, 0.08, 0.28), (0.90, 0.04, 1.38), dark_st, bevel=0.018, col=col)
    vu_bz.parent = grp
    vu_gl = rbox(f'{name}_vugl', (0.30, 0.02, 0.20), (0.90, -0.005, 1.38), amber, bevel=0.005, col=col)
    vu_gl.parent = grp
    # Indicator lamps right row
    for li, lm in enumerate((red_l, amber, grn_l, cyan_l)):
        lp = cylinder(f'{name}_lp{li}', 0.032, 0.04, (0.78 + li * 0.085, 0.02, 1.12), lm, rot=(math.pi / 2, 0, 0), col=col)
        lp.parent = grp
    # 3D round rotary knobs & glowing push buttons on tilted top panel
    for ki in range(6):
        kx = -0.92 + ki * 0.22
        kb = cylinder(f'{name}_kb{ki}', 0.055, 0.06, (kx, -0.10, 0.13), dark_st, segs=18, bevel=0.008, col=col)
        kc = cylinder(f'{name}_kc{ki}', 0.038, 0.02, (kx, -0.10, 0.165), brass, segs=14, col=col)
        kb.parent = kc.parent = tilt
    btn_mats = [red_l, amber, grn_l, cyan_l, amber, red_l]
    for bi, bm_ in enumerate(btn_mats):
        bx = 0.44 + (bi % 3) * 0.18
        by = -0.16 if bi < 3 else 0.04
        bt = rbox(f'{name}_bt{bi}', (0.11, 0.09, 0.045), (bx, by, 0.125), bm_, bevel=0.01, col=col)
        bt.parent = tilt
    # Coiled power cable drooping cleanly to floor
    cd = bpy.data.curves.new(f'{name}_cable', 'CURVE')
    cd.dimensions = '3D'; cd.bevel_depth = 0.028; cd.bevel_resolution = 5
    sp = cd.splines.new('POLY')
    pts = [(-0.98, -0.34, 0.72), (-1.12, -0.58, 0.44), (-1.05, -0.68, 0.12), (-0.75, -0.78, 0.028), (-0.30, -0.76, 0.028)]
    sp.points.add(len(pts) - 1)
    for idx, p in enumerate(pts):
        sp.points[idx].co = (p[0], p[1], p[2], 1.0)
    cobj = bpy.data.objects.new(f'{name}_cable', cd)
    _link(cobj, col); _assign(cobj, mat_solid('cable_blk', '#181e2c', rough=0.62)); cobj.parent = grp
    return grp


def make_bunker_blast_door(name, loc, rot=(0, 0, 0), col=None):
    grp = bpy.data.objects.new(name, None)
    grp.location = loc; grp.rotation_euler = rot
    _link(grp, col)
    frame_m = mat_metal('blast_fr', '#3a4a64', metal=0.78, rough=0.40)
    door_m = mat_painted_enamel('blast_dr', '#4c6282', rough=0.38, metal=0.65, coat=0.35)
    wheel_m = mat_painted_enamel('blast_wh', '#d83834', rough=0.28, metal=0.25, coat=0.65)
    plaque_m = mat_painted_enamel('blast_pq', '#e6b838', rough=0.38, metal=0.15, coat=0.4)
    # Thick chamfered frame + steel door
    parts = [
        rbox(f'{name}_fr', (1.92, 0.28, 2.52), (0, 0, 1.26), frame_m, bevel=0.04, col=col),
        rbox(f'{name}_dr', (1.58, 0.16, 2.26), (0, -0.09, 1.18), door_m, bevel=0.045, col=col),
        rbox(f'{name}_pq', (0.72, 0.03, 0.24), (0, -0.18, 1.92), plaque_m, bevel=0.01, col=col),
    ]
    # Wheel lock (torus + 4 spokes)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.24, minor_radius=0.032, location=(0, 0, 0))
    wh = bpy.context.active_object
    wh.name = f'{name}_wheel'; wh.rotation_euler = (math.pi / 2, 0, 0); wh.location = (0, -0.22, 1.12)
    _assign(wh, wheel_m); _smooth(wh); parts.append(wh)
    for si in range(2):
        sp = cylinder(f'{name}_sp{si}', 0.022, 0.46, (0, -0.22, 1.12), wheel_m, rot=(0, si * math.pi / 2, 0), col=col)
        parts.append(sp)
    # Corner rivets
    for rx in (-0.64, 0.64):
        for rz in (0.34, 0.92, 1.50, 2.08):
            rv = cylinder(f'{name}_rv_{rx}_{rz}', 0.028, 0.04, (rx, -0.18, rz), frame_m, rot=(math.pi / 2, 0, 0), col=col)
            parts.append(rv)
    for p in parts:
        p.parent = grp
    return grp


def make_bathroom_vanity(name, loc, tile_mat, col=None):
    grp = bpy.data.objects.new(name, None)
    grp.location = loc
    _link(grp, col)
    porcelain = mat_painted_enamel('porcelain_w', '#eff2f8', rough=0.10, metal=0.0, coat=0.92)
    chrome = mat_metal('bath_chrome', '#e2e8f2', metal=0.98, rough=0.08)
    wood = mat_wood('vanity_wood', '#6c5244', '#4e382c', rough=0.38, coat=0.35)
    soap_m = mat_painted_enamel('soap_teal', '#249ca8', rough=0.18, coat=0.8)
    cup_m = mat_painted_enamel('cup_amber', '#f0b848', rough=0.22, coat=0.7)
    mirror_m = mat_mirror('bath_real_mirror', '#dce8f6', rough=0.012)
    sconce_m = mat_emissive('bath_sconce', '#ffdca8', 11.0)
    towel_m = mat_solid('bath_towel', '#5698c4', rough=0.88)

    parts = [
        # Cabinet + marble/porcelain counter + sink basin lip
        rbox(f'{name}_cab', (1.42, 0.56, 0.78), (0, 0, 0.39), wood, bevel=0.02, col=col),
        rbox(f'{name}_top', (1.50, 0.62, 0.065), (0, 0, 0.81), porcelain, bevel=0.018, col=col),
        rbox(f'{name}_rimf', (0.68, 0.08, 0.07), (0, -0.18, 0.855), porcelain, bevel=0.016, col=col),
        rbox(f'{name}_rimb', (0.68, 0.12, 0.07), (0, 0.18, 0.855), porcelain, bevel=0.016, col=col),
        rbox(f'{name}_riml', (0.10, 0.26, 0.07), (-0.29, -0.01, 0.855), porcelain, bevel=0.016, col=col),
        rbox(f'{name}_rimr', (0.10, 0.26, 0.07), (0.29, -0.01, 0.855), porcelain, bevel=0.016, col=col),
        rbox(f'{name}_drain', (0.12, 0.12, 0.01), (0, 0.0, 0.844), chrome, bevel=0.004, col=col),
        # Cabinet handles
        rbox(f'{name}_h1', (0.03, 0.03, 0.14), (-0.08, -0.295, 0.54), chrome, bevel=0.008, col=col),
        rbox(f'{name}_h2', (0.03, 0.03, 0.14), (0.08, -0.295, 0.54), chrome, bevel=0.008, col=col),
        # Curved gooseneck chrome faucet
        cylinder(f'{name}_fbase', 0.032, 0.22, (0, 0.20, 0.96), chrome, segs=18, col=col),
        cylinder(f'{name}_fspout', 0.020, 0.18, (0, 0.12, 1.07), chrome, rot=(math.pi / 2, 0, 0), segs=16, col=col),
        cylinder(f'{name}_fdown', 0.018, 0.06, (0, 0.03, 1.045), chrome, segs=16, col=col),
        # Soap pump & toothbrush cup
        cylinder(f'{name}_soap', 0.048, 0.14, (-0.48, 0.04, 0.91), soap_m, segs=18, bevel=0.01, col=col),
        cylinder(f'{name}_pump', 0.014, 0.06, (-0.48, 0.04, 1.01), chrome, segs=12, col=col),
        cylinder(f'{name}_cup', 0.042, 0.12, (0.48, 0.06, 0.90), cup_m, segs=18, bevel=0.008, col=col),
        # REAL FLAT CYCLES MIRROR (flat shaded — NO smooth normals so reflection stays 100% undistorted!)
        rbox(f'{name}_mframe', (1.42, 0.06, 1.18), (0, 0.28, 1.66), wood, bevel=0.018, col=col),
        # Left & right warm sconce globes
        cylinder(f'{name}_scL', 0.078, 0.22, (-0.86, 0.22, 1.78), sconce_m, segs=20, bevel=0.035, col=col),
        cylinder(f'{name}_scR', 0.078, 0.22, (0.86, 0.22, 1.78), sconce_m, segs=20, bevel=0.035, col=col),
        # Towel rail + folded towel
        cylinder(f'{name}_rail', 0.015, 0.56, (1.16, 0.22, 1.18), chrome, rot=(0, math.pi / 2, 0), col=col),
        rbox(f'{name}_towel', (0.32, 0.08, 0.42), (1.16, 0.21, 0.99), towel_m, bevel=0.032, col=col),
    ]
    bm_m = bmesh.new()
    v0 = bm_m.verts.new((-0.64, 0.238, 1.14)); v1 = bm_m.verts.new((0.64, 0.238, 1.14))
    v2 = bm_m.verts.new((0.64, 0.238, 2.18)); v3 = bm_m.verts.new((-0.64, 0.238, 2.18))
    bm_m.faces.new((v0, v1, v2, v3))
    mm = bpy.data.meshes.new(f'{name}_mirror'); bm_m.to_mesh(mm); bm_m.free()
    mobj = bpy.data.objects.new(f'{name}_mirror', mm)
    for p in mobj.data.polygons: p.use_smooth = False
    _link(mobj, col); _assign(mobj, mirror_m)
    parts.append(mobj)
    for p in parts:
        p.parent = grp
    return grp


def make_rooftop_skyline(name, col=None):
    rng = random.Random(2026)
    bldg_mats = [
        mat_solid('city_1', '#423a78', rough=0.68),
        mat_solid('city_2', '#52468a', rough=0.64),
        mat_solid('city_3', '#343066', rough=0.72),
    ]
    win_warm = mat_emissive('city_win_w', '#ffc46e', 5.8)
    win_cool = mat_emissive('city_win_c', '#6cd8ff', 4.8)
    for i in range(18):
        bx = -24 + i * 2.8 + rng.uniform(-0.5, 0.5)
        by = rng.uniform(15.0, 29.0)
        bw = rng.uniform(2.2, 4.2)
        bd = rng.uniform(2.4, 4.0)
        bh = rng.uniform(5.8, 12.8)
        bmat = bldg_mats[i % len(bldg_mats)]
        rbox(f'{name}_b{i}', (bw, bd, bh), (bx, by, bh / 2 - 4.0), bmat, bevel=0.06, segs=1, col=col)
        # Scattered lit window grid on front face
        bm_w, bm_c = bmesh.new(), bmesh.new()
        cols = max(2, int(bw / 0.72))
        rows = max(4, int(bh / 1.15))
        for r in range(rows):
            wz = -2.6 + r * 1.12
            if wz > bh - 4.8:
                continue
            for c_ in range(cols):
                if rng.random() > 0.36:
                    continue
                wx = bx - bw * 0.36 + c_ * (bw * 0.72 / max(1, cols - 1))
                bm_t = bm_w if rng.random() < 0.72 else bm_c
                bmesh.ops.create_cube(bm_t, size=1.0, matrix=Matrix.Translation((wx, by - bd / 2 - 0.03, wz)) @ Matrix.Diagonal((0.36, 0.04, 0.52, 1.0)))
        for idx, (bm_, m_) in enumerate(((bm_w, win_warm), (bm_c, win_cool))):
            if len(bm_.verts) > 0:
                wm = bpy.data.meshes.new(f'{name}_bw_{i}_{idx}'); bm_.to_mesh(wm); bm_.free()
                wo = bpy.data.objects.new(f'{name}_bw_{i}_{idx}', wm); _link(wo, col); _assign(wo, m_)
            else:
                bm_.free()
