"""engine_cycles/sets_bpy.py — 6 Pure-Code Hero Benchmark Sets + JSON build_custom_set(spec).
Uses Blender 4.2 Cycles + AgX - Punchy + OpenImageDenoise (falls back gracefully on Blender 4.0!).
Zero external images, zero AI image generators, zero .blend files.
"""
import math
import bpy
from mathutils import Vector, Euler
from .materials_bpy import (
    mat_plaster, mat_wood, mat_check_tile, mat_terrazzo, mat_concrete,
    mat_cobblestone, mat_fabric, mat_metal, mat_painted_enamel, mat_solid,
    mat_emissive, mat_glass_arch, mat_grass_ground, mat_leaf, mat_bark,
    mat_terracotta_roof, _hex,
)
from .assets_bpy import (
    _link, _assign, rbox, cylinder, wall_with_opening, window_frame,
    make_curtain_pair, make_bed, make_desk_set, make_bunting, make_potted_plant,
    make_tree_realistic, make_bush_realistic, make_grass_field, make_cottage,
)
from .props_bpy import (
    make_framed_art, make_chair, make_desk_lamp, make_rug,
    make_locker_bank, make_bunker_console, make_bunker_blast_door,
    make_bathroom_vanity, make_rooftop_skyline,
)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_cycles(res=(1280, 720), samples=32, exposure=0.0, look='AgX - Punchy'):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.025
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 3
    sc.cycles.glossy_bounces = 3
    sc.cycles.transmission_bounces = 4
    sc.cycles.transparent_max_bounces = 6
    sc.cycles.sample_clamp_direct = 12.0
    sc.cycles.sample_clamp_indirect = 6.0

    # OpenImageDenoise (available in official Blender 4.2 LTS; gracefully skipped if apt build lacks it)
    try:
        sc.cycles.use_denoising = True
        sc.cycles.denoiser = 'OPENIMAGEDENOISE'
        sc.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    except Exception:
        sc.cycles.use_denoising = False

    sc.render.resolution_x = res[0]
    sc.render.resolution_y = res[1]
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'

    # AgX Color Management (keeps bright golden-yellow hoodie vibrant without ACES orange shift!)
    sc.view_settings.view_transform = 'AgX'
    for candidate in (look, 'AgX - Medium High Contrast', 'Medium High Contrast', 'None'):
        try:
            sc.view_settings.look = candidate
            break
        except Exception:
            continue
    sc.view_settings.exposure = exposure
    sc.view_settings.gamma = 1.0


def set_camera(loc, target, lens=28.0, fstop=4.0, focus_dist=None):
    cam_data = bpy.data.cameras.new('MainCam')
    cam_data.lens = lens
    cam_data.clip_start = 0.08
    cam_data.clip_end = 150.0
    cam_obj = bpy.data.objects.new('MainCam', cam_data)
    _link(cam_obj)
    cam_obj.location = Vector(loc)
    direction = Vector(target) - Vector(loc)
    cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    if fstop is not None:
        cam_data.dof.use_dof = True
        cam_data.dof.focus_distance = focus_dist if focus_dist else direction.length
        cam_data.dof.aperture_fstop = fstop
    bpy.context.scene.camera = cam_obj
    return cam_obj


def add_sun(loc, target, energy=5.0, col='#fff1d8', angle_deg=1.8):
    ld = bpy.data.lights.new('Sun', 'SUN')
    ld.energy = energy
    ld.color = _hex(col)[:3]
    ld.angle = math.radians(angle_deg)
    lo = bpy.data.objects.new('Sun', ld)
    _link(lo)
    lo.location = loc
    d = Vector(target) - Vector(loc)
    lo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return lo


def add_area(name, loc, target, energy=80.0, size_x=1.5, size_y=1.5, col='#ffeed4', spread_deg=110.0):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.shape = 'RECTANGLE'
    ld.size = size_x
    ld.size_y = size_y
    ld.energy = energy
    ld.color = _hex(col)[:3]
    if hasattr(ld, 'spread'):
        ld.spread = math.radians(spread_deg)
    lo = bpy.data.objects.new(name, ld)
    _link(lo)
    lo.location = loc
    d = Vector(target) - Vector(loc)
    lo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return lo


def add_point(name, loc, energy=45.0, radius=0.18, col='#ffd69a'):
    ld = bpy.data.lights.new(name, 'POINT')
    ld.energy = energy
    ld.shadow_soft_size = radius
    ld.color = _hex(col)[:3]
    lo = bpy.data.objects.new(name, ld)
    _link(lo)
    lo.location = loc
    return lo


def setup_world_sky(preset='daylight', strength=0.65, sun_elev_deg=26.0, sun_rot_deg=140.0):
    """Physical Nishita sky OR dramatic gradient sunset/night world dome — 100% pure shader nodes!"""
    w = bpy.data.worlds.new('World')
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    bg = nt.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value = strength
    nt.links.new(bg.outputs['Background'], out.inputs['Surface'])

    if preset in ('daylight', 'morning'):
        sky = nt.nodes.new('ShaderNodeTexSky')
        sky.sky_type = 'NISHITA'
        sky.sun_disc = True
        sky.sun_elevation = math.radians(sun_elev_deg)
        sky.sun_rotation = math.radians(sun_rot_deg)
        sky.air_density = 1.15
        sky.dust_density = 1.25 if preset == 'morning' else 0.85
        sky.ozone_density = 1.4
        nt.links.new(sky.outputs['Color'], bg.inputs['Color'])
    elif preset == 'sunset':
        tc = nt.nodes.new('ShaderNodeTexCoord')
        sep = nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        el = ramp.color_ramp.elements
        el[0].position, el[0].color = 0.0, _hex('#ff8c3a')
        el[1].position, el[1].color = 0.24, _hex('#e84a7c')
        e2 = ramp.color_ramp.elements.new(0.55)
        e2.color = _hex('#4a2c7c')
        e3 = ramp.color_ramp.elements.new(0.88)
        e3.color = _hex('#16164a')
        nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
        nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
    elif preset == 'night':
        bg.inputs['Color'].default_value = _hex('#101a3e')
    else:  # interior moody fill
        bg.inputs['Color'].default_value = _hex('#1a2248')


def leaf_palette():
    return [
        mat_leaf('leaf_bright', '#68cc3a', sss=0.38),
        mat_leaf('leaf_mid', '#42a82e', sss=0.32),
        mat_leaf('leaf_deep', '#2c8226', sss=0.26),
        mat_leaf('leaf_warm', '#7ed446', sss=0.40),
    ]


# ─── SCENE 01: BEDROOM (golden morning + CSG window + pleated curtains + oak bed + rocket poster)
def build_bedroom():
    reset_scene()
    setup_world_sky('morning', strength=0.45, sun_elev_deg=21.0, sun_rot_deg=-68.0)

    wall_m = mat_plaster('bed_wall', '#a894ce', '#8d78b6', rough=0.80, bump=0.05)
    trim_m = mat_painted_enamel('bed_trim', '#f2ecf6', rough=0.30, coat=0.40)
    ceil_m = mat_plaster('bed_ceil', '#eae2f2', '#dcd2e8', rough=0.90, bump=0.03)
    floor_m = mat_wood('bed_floor', '#d49a62', '#a86e3c', plank_scale=1.5, rough=0.30, coat=0.48, seams=True)
    oak_m = mat_wood('bed_oak', '#be7e46', '#9a6032', plank_scale=1.2, rough=0.34, coat=0.38, grain=7.5, seams=False)
    sheet_m = mat_fabric('bed_sheet', '#faf6f2', '#e4dcd6', sheen=0.6)
    quilt_m = mat_fabric('bed_quilt', '#e85d46', '#bc3e2c', sheen=0.82)
    curt_m = mat_fabric('bed_curt', '#dca84a', '#ae7c2e', sheen=0.78)
    brass_m = mat_metal('bed_brass', '#d8b058', metal=0.94, rough=0.24)
    glass_m = mat_glass_arch('bed_glass')
    pot_m = mat_painted_enamel('bed_pot', '#d26a46', rough=0.42, coat=0.35)
    soil_m = mat_solid('bed_soil', '#3a261c', rough=0.95)
    bulb_m = mat_emissive('bed_bulb', '#ffe2a2', 14.0)

    # Room shell (interior x in [-3.4, +3.4], y in [-2.6, +3.4], z in [0, 3.05])
    rbox('floor', (7.2, 6.6, 0.14), (0, 0.4, -0.07), floor_m, bevel=0.01)
    rbox('ceil', (7.2, 6.6, 0.14), (0, 0.4, 3.12), ceil_m, bevel=0.01)
    rbox('wall_back', (7.2, 0.22, 3.2), (0, 3.4, 1.55), wall_m, bevel=0.01)
    rbox('wall_left', (0.22, 6.6, 3.2), (-3.45, 0.4, 1.55), wall_m, bevel=0.01)
    # Real Boolean cutout RIGHT wall (placed at y=1.85 so whole sunlit window + curtains frame the shot!)
    wall_with_opening('wall_right', (6.6, 0.24, 3.2), (3.4, 0.4, 1.55), wall_m, openings=[(1.45, 0.10, 2.05, 1.72)], rot=(0, 0, math.pi / 2))
    window_frame('bed_win', 2.05, 1.72, 0.24, (3.4, 1.85, 1.65), trim_m, glass_m, rot=(0, 0, math.pi / 2), cols=2, rows=2)
    make_curtain_pair('bed_curtains', 2.05, 1.72, (3.13, 1.85, 1.65), curt_m, brass_m, rot=(0, 0, math.pi / 2))

    # Baseboards & crown molding
    rbox('bb_back', (6.9, 0.05, 0.16), (0, 3.27, 0.08), trim_m, bevel=0.012)
    rbox('bb_left', (0.05, 6.2, 0.16), (-3.32, 0.4, 0.08), trim_m, bevel=0.012)
    rbox('bb_right', (0.05, 6.2, 0.16), (3.26, 0.4, 0.08), trim_m, bevel=0.012)
    rbox('chair_rail', (6.9, 0.04, 0.08), (0, 3.28, 1.05), trim_m, bevel=0.01)
    rbox('cr_back', (6.9, 0.09, 0.10), (0, 3.26, 3.00), trim_m, bevel=0.012)

    # Exterior stylized backdrop house + sunlit leafy tree visible OUTSIDE the window!
    lp = leaf_palette()
    bark_m = mat_bark()
    make_tree_realistic('ext_tree', (7.2, 4.4, -0.4), bark_m, lp, height=5.4, seed=11)
    make_cottage('ext_house', (12.2, 3.6, -0.5), mat_plaster('eh_s', '#f6e8d4', '#e4d2bc'), mat_terracotta_roof(), oak_m, glass_m, bulb_m, trim_m, rot=(0, 0, -math.pi * 0.42))

    # Furniture & lived-in dressing
    make_rug('bed_rug', 2.55, 1.90, (-0.1, 1.35, 0.005), mat_fabric('rug_in', '#e8d8c8', '#cab4a2'), mat_fabric('rug_tr', '#c87262', '#9e4c40'))
    make_bed('bed', (-1.85, 2.25, 0.0), oak_m, sheet_m, quilt_m, sheet_m)
    make_desk_set('desk', (1.92, 2.58, 0.0), oak_m, brass_m)
    make_chair('chair', (1.88, 1.82, 0.0), oak_m, quilt_m, rot=(0, 0, math.radians(-18)))
    make_desk_lamp('lamp', (2.38, 2.62, 0.79), curt_m, brass_m, bulb_m)
    make_potted_plant('win_plant', (3.18, 2.55, 0.78), pot_m, soil_m, lp, scale=0.82, seed=5)
    make_framed_art('rocket_poster', 0.88, 1.12, (-1.88, 3.26, 1.78), oak_m, 'rocket')
    # Floating wooden shelf + colorful book spines on back wall for cozy lived-in depth!
    rbox('shelf', (1.35, 0.24, 0.06), (0.35, 3.16, 1.88), oak_m, bevel=0.012)
    bcols = ['#d84c52', '#3c8cd4', '#4cb078', '#ebb038', '#8a58c8', '#e67844']
    for bi, bc in enumerate(bcols):
        bh = 0.24 + (bi % 3) * 0.04
        rbox(f'bk_{bi}', (0.085, 0.18, bh), (-0.14 + bi * 0.10, 3.16, 1.91 + bh / 2), mat_solid(f'bkc_{bi}', bc, rough=0.65), bevel=0.008)
    make_bunting('bed_bunt', (-3.25, 3.20, 2.94), (2.40, 3.20, 2.96), ['#e06a78', '#f2cc54', '#58b4cc', '#88c882', '#e89660'], brass_m, sag=0.22, n=9)

    # Golden morning key sunlight slicing from RIGHT window + soft lavender bounce!
    add_sun((10, -0.8, 5.2), (-1.4, 2.2, 0.5), energy=6.8, col='#ffe4ae', angle_deg=1.8)
    add_area('win_portal', (3.15, 1.85, 1.65), (-0.8, 1.9, 0.8), energy=175.0, size_x=1.85, size_y=1.55, col='#fff0cc', spread_deg=85.0)
    add_area('warm_bounce', (-0.4, 0.6, 0.25), (0.0, 2.4, 1.9), energy=26.0, size_x=2.6, size_y=2.2, col='#f0c4a8', spread_deg=150.0)
    add_point('lamp_glow', (2.38, 2.62, 1.12), energy=32.0, radius=0.14, col='#ffcf86')

    set_camera((-1.10, -1.78, 1.48), (0.78, 2.55, 1.44), lens=21.0, fstop=2.4, focus_dist=2.7)
    return {'name': 'bedroom', 'keySide': 1, 'rimColor': '#ffe4a2', 'tint': '#ffcb7e', 'tintAmt': 0.04, 'exposure': 0.15, 'look': 'AgX - Punchy'}


# ─── SCENE 02: BACKYARD (crisp Nishita daylight + branching 3D leaf-card trees + scalloped roof cottage)
def build_backyard():
    reset_scene()
    setup_world_sky('daylight', strength=0.38, sun_elev_deg=26.0, sun_rot_deg=-128.0)
    grass_m = mat_grass_ground('by_grass', '#46962a', '#24661a')
    cobble_m = mat_cobblestone('by_cob', '#b89e86', '#8a7262', '#3c5228', scale=4.2)
    stucco_m = mat_plaster('cot_stucco', '#f4e2c6', '#dfc8a8', rough=0.82, bump=0.08)
    roof_m = mat_terracotta_roof('by_roof', '#c84e28', '#98321a')
    wood_m = mat_wood('cot_wood', '#9c6236', '#6c3e1e', rough=0.45, coat=0.25, seams=False)
    trim_m = mat_plaster('cot_trim', '#ebe0d2', '#d2c4b4', rough=0.72)
    glass_m = mat_glass_arch('cot_glass')
    glow_m = mat_emissive('cot_glow', '#ffc870', 4.5)
    bark_m = mat_bark()
    lp = leaf_palette()

    # Rolling meadow ground + smooth rounded distant hills (kills flat horizon!) + cobblestone walkway
    rbox('lawn', (48, 48, 0.2), (0, 10, -0.1), grass_m, bevel=0.0)
    for idx, (hx, hy, sx, sy, sz, c1, c2) in enumerate([
        (-11.0, 22.0, 14.0, 6.0, 3.2, '#3d882a', '#286420'),
        (10.0, 24.0, 16.0, 6.5, 3.8, '#367e28', '#22581c'),
    ]):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=14, radius=1.0, location=(hx, hy, -0.8))
        hl = bpy.context.active_object
        hl.name = f'hill_{idx}'; hl.scale = (sx, sy, sz)
        hl.data.materials.append(mat_grass_ground(f'hl_g{idx}', c1, c2))
        for p in hl.data.polygons: p.use_smooth = True
    rbox('walk', (2.3, 18, 0.045), (0, 4.5, 0.015), cobble_m, bevel=0.025)
    for sy in range(-2, 12):
        for sx in (-1.22, 1.22):
            rbox(f'edge_{sx}_{sy}', (0.16, 0.72, 0.10), (sx, sy * 0.85, 0.04), trim_m, bevel=0.025)

    # Low wooden picket fence (pickets offset forward to y=6.12 -> ZERO Z-fighting!)
    for side_x in (-5.6, 5.6):
        rbox(f'rail_t_{side_x}', (6.6, 0.08, 0.08), (side_x, 6.22, 0.88), wood_m, bevel=0.012)
        rbox(f'rail_b_{side_x}', (6.6, 0.08, 0.08), (side_x, 6.22, 0.36), wood_m, bevel=0.012)
        for pi in range(11):
            px = side_x - 3.0 + pi * 0.60
            rbox(f'pk_{side_x}_{pi}', (0.12, 0.045, 1.12), (px, 6.13, 0.56), wood_m, bevel=0.014)

    # Storybook cottages (angled -36° & +30° so 3D scalloped terracotta roof rows shine!)
    make_cottage('cottage_main', (3.6, 10.6, 0.0), stucco_m, roof_m, wood_m, glass_m, glow_m, trim_m, rot=(0, 0, math.radians(-36)))
    make_cottage('cottage_left', (-7.2, 13.0, 0.0), mat_plaster('cl_s', '#dce4f0', '#c0cadc'), mat_terracotta_roof('tr_b', '#526486', '#3a4a68'), wood_m, glass_m, glow_m, trim_m, rot=(0, 0, math.radians(32)))

    # REAL BRANCHING TREES WITH LUSH 6-VERTEX 3D LEAF BLADES (dappled shadows!)
    make_tree_realistic('tree_L', (-3.4, 3.8, 0.0), bark_m, lp, height=5.2, seed=21)
    make_tree_realistic('tree_R', (4.6, 5.2, 0.0), bark_m, lp, height=4.6, seed=37)
    make_tree_realistic('tree_back', (-1.8, 14.2, 0.0), bark_m, lp, height=6.4, seed=77)
    make_bush_realistic('bush_1', (-2.05, 5.4, 0.0), lp, radius=0.78, seed=4)
    make_bush_realistic('bush_2', (2.15, 5.6, 0.0), lp, radius=0.74, seed=9)
    make_bush_realistic('bush_3', (-4.2, 7.6, 0.0), lp, radius=0.92, seed=13)
    make_grass_field('lawn_grass', (-7.5, 7.5), (-1.8, 7.8), 3200, lp, exclude_fn=lambda x, y: abs(x) < 1.25 and y < 13.5, seed=108)

    add_sun((-8.0, -4.0, 8.8), (0.0, 4.0, 0.0), energy=3.8, col='#ffeec8', angle_deg=1.5)
    set_camera((0.0, -3.6, 1.55), (0.2, 6.2, 1.55), lens=26.0, fstop=4.0, focus_dist=6.0)
    return {'name': 'backyard', 'keySide': -1, 'rimColor': '#fff0b8', 'tint': '#ffffff', 'tintAmt': 0.0, 'exposure': -1.55, 'look': 'AgX - Punchy'}


# ─── SCENE 03: BUNKER (concrete ribs + blast door + CRT radar/oscilloscope console + teal/amber split)
def build_bunker():
    reset_scene()
    setup_world_sky('interior', strength=0.08)
    conc_m = mat_concrete('bunk_conc', '#405076', '#2a3656', rough=0.62, bump=0.26)
    dado_m = mat_check_tile('bunk_dado', '#284a70', '#1c385a', '#101d34', scale=3.6, rough=0.38, coat=0.4)
    floor_m = mat_check_tile('bunk_fl', '#566c92', '#3a4c70', '#1a243c', scale=2.4, rough=0.24, coat=0.58)
    steel_m = mat_metal('bunk_rib', '#3c4c68', metal=0.78, rough=0.36)
    amber_l = mat_emissive('bunk_cage_a', '#ffbe58', 11.0)
    cyan_l = mat_emissive('bunk_strip_c', '#38d6ff', 7.5)

    rbox('floor', (9.2, 9.2, 0.2), (0, 2.2, -0.1), floor_m, bevel=0.0)
    rbox('ceil', (9.2, 9.2, 0.2), (0, 2.2, 3.65), conc_m, bevel=0.0)
    rbox('w_back', (9.2, 0.28, 3.8), (0, 5.4, 1.8), conc_m, bevel=0.01)
    rbox('w_left', (0.28, 9.2, 3.8), (-4.4, 2.2, 1.8), conc_m, bevel=0.01)
    rbox('w_right', (0.28, 9.2, 3.8), (4.4, 2.2, 1.8), conc_m, bevel=0.01)
    rbox('dado_b', (8.9, 0.08, 1.18), (0, 5.22, 0.59), dado_m, bevel=0.015)

    # Heavy steel wall ribs & ceiling conduits (pushed back to y=5.20 so blast door clears cleanly!)
    for rx in (-3.6, -1.8, 1.4, 3.6):
        rbox(f'rib_{rx}', (0.24, 0.26, 3.6), (rx, 5.20, 1.8), steel_m, bevel=0.025)
    for ry in (0.4, 2.6, 4.6):
        rbox(f'beam_{ry}', (9.0, 0.28, 0.26), (0, ry, 3.42), steel_m, bevel=0.025)
    for pz in (2.82, 3.04):
        cylinder(f'pipe_{pz}', 0.065, 8.8, (0, 5.05, pz), steel_m, rot=(0, math.pi / 2, 0), segs=16)
    # Ceiling caged amber light & cool cyan side strips
    rbox('lamp_top', (1.2, 0.28, 0.08), (0, 2.8, 3.48), amber_l, bevel=0.02)
    rbox('strip_L', (0.08, 3.8, 0.06), (-4.18, 2.6, 2.65), cyan_l, bevel=0.01)
    rbox('strip_R', (0.08, 3.8, 0.06), (4.18, 2.6, 2.65), cyan_l, bevel=0.01)

    make_bunker_blast_door('blast_door', (2.50, 5.06, 0.0))
    make_bunker_console('console', (-1.15, 3.72, 0.0), rot=(0, 0, math.radians(-16)))

    # Cinematic amber overhead + cyan rim balance + subtle front fill so console & pipes read cleanly!
    add_area('key_top', (0.0, 2.6, 3.32), (0.0, 3.6, 0.6), energy=195.0, size_x=2.0, size_y=1.0, col='#ffdca2', spread_deg=110.0)
    add_area('cyan_L', (-3.95, 2.5, 2.45), (0.5, 3.6, 1.0), energy=115.0, size_x=0.4, size_y=3.2, col='#50dcff', spread_deg=115.0)
    add_area('cyan_R', (3.95, 2.8, 2.45), (-0.4, 3.6, 1.0), energy=95.0, size_x=0.4, size_y=3.2, col='#64a6ff', spread_deg=115.0)
    add_area('front_fill', (0.0, 0.2, 2.1), (0.0, 4.4, 1.4), energy=42.0, size_x=3.2, size_y=1.8, col='#7896d8', spread_deg=140.0)
    add_point('crt_bounce', (-1.15, 3.25, 1.32), energy=26.0, radius=0.25, col='#36f0b2')
    add_point('door_rim', (2.50, 4.35, 2.1), energy=28.0, radius=0.25, col='#ff9c54')

    set_camera((0.32, -0.95, 1.52), (-0.10, 4.2, 1.42), lens=24.0, fstop=3.5, focus_dist=3.6)
    return {'name': 'bunker', 'keySide': -1, 'rimColor': '#68dcff', 'tint': '#1a2058', 'tintAmt': 0.04, 'exposure': 0.85, 'look': 'AgX - Punchy'}


# ─── SCENE 04: CORRIDOR (glossy terrazzo floor reflections + crimson lockers + golden window shafts!)
def build_corridor():
    reset_scene()
    setup_world_sky('morning', strength=0.42, sun_elev_deg=22.0, sun_rot_deg=85.0)
    floor_m = mat_terrazzo('cor_ter', '#e6d8c6', '#d8885a', '#4e78bc', rough=0.11, coat=0.85)
    wall_m = mat_plaster('cor_wall', '#f0dfc6', '#e0cab0', rough=0.78, bump=0.04)
    dado_m = mat_plaster('cor_dado', '#6ca490', '#548c78', rough=0.52, bump=0.05)
    ceil_m = mat_plaster('cor_ceil', '#eaecf4', '#d4d8e2', rough=0.88)
    trim_m = mat_painted_enamel('cor_trim', '#f4efe6', rough=0.28, coat=0.45)
    glass_m = mat_glass_arch('cor_glass')
    panel_l = mat_emissive('cor_panel', '#fff2dc', 7.5)

    rbox('floor', (5.4, 24.0, 0.16), (0, 8.0, -0.08), floor_m, bevel=0.0)
    rbox('ceil', (5.4, 24.0, 0.16), (0, 8.0, 3.38), ceil_m, bevel=0.0)
    rbox('wall_R', (0.24, 24.0, 3.5), (2.55, 8.0, 1.7), wall_m, bevel=0.01)
    rbox('dado_R', (0.06, 24.0, 1.15), (2.41, 8.0, 0.575), dado_m, bevel=0.01)
    # 3 real Boolean cutout windows along LEFT wall pouring sunlight stripes onto terrazzo!
    win_ys = [2.2, 6.2, 10.2]
    wall_with_opening('wall_L_seg', (24.0, 0.24, 3.5), (-2.55, 8.0, 1.7), wall_m, openings=[(wy - 8.0, 0.15, 2.35, 1.62) for wy in win_ys], rot=(0, 0, math.pi / 2))
    for i, wy in enumerate(win_ys):
        window_frame(f'cwin_{i}', 2.35, 1.62, 0.24, (-2.55, wy, 1.85), trim_m, glass_m, rot=(0, 0, math.pi / 2), cols=3, rows=2)

    # Far sunlit exit wall with open glass doorway
    wall_with_opening('wall_far', (5.4, 0.24, 3.5), (0, 18.8, 1.7), wall_m, openings=[(0.0, -0.42, 2.1, 2.35)])
    window_frame('far_door', 2.1, 2.35, 0.24, (0, 18.8, 1.28), trim_m, glass_m, cols=2, rows=2)

    # Glossy crimson lockers along right wall
    make_locker_bank('lockers_a', (2.14, 1.2, 0.0), count=8, locker_col='#cc2434', rot=(0, 0, -math.pi / 2))
    make_locker_bank('lockers_b', (2.14, 7.6, 0.0), count=9, locker_col='#cc2434', rot=(0, 0, -math.pi / 2))

    # Exterior sunlit greenery right outside windows
    lp = leaf_palette()
    bark_m = mat_bark()
    make_tree_realistic('hall_tree1', (-6.2, 4.4, -0.1), bark_m, lp, height=5.0, seed=6)
    make_tree_realistic('hall_tree2', (-6.8, 9.8, -0.1), bark_m, lp, height=5.4, seed=18)

    # Ceiling recessed light panels
    for py in (1.8, 5.8, 9.8, 13.8):
        rbox(f'lp_{py}', (1.25, 0.55, 0.05), (0, py, 3.29), panel_l, bevel=0.01)

    add_sun((-10.0, 2.0, 5.8), (2.2, 4.8, 0.0), energy=5.2, col='#ffe6b4', angle_deg=1.4)
    for wy in (2.2, 6.2):
        add_area(f'wp_{wy}', (-2.30, wy, 1.85), (1.8, wy + 0.8, 0.5), energy=95.0, size_x=2.2, size_y=1.45, col='#ffeed0', spread_deg=85.0)
    set_camera((-0.45, -1.65, 1.48), (0.28, 7.6, 1.38), lens=24.0, fstop=4.0, focus_dist=4.5)
    return {'name': 'corridor', 'keySide': -1, 'rimColor': '#ffe8b4', 'tint': '#ffffff', 'tintAmt': 0.0, 'exposure': -0.55, 'look': 'AgX - Punchy'}


# ─── SCENE 05: ROOFTOP SUNSET (city skyline + glowing windows + warm golden/magenta sunset dome!)
def build_rooftop():
    reset_scene()
    setup_world_sky('sunset', strength=0.95)
    deck_m = mat_concrete('roof_deck', '#4c4668', '#383252', rough=0.72, bump=0.22)
    parapet_m = mat_plaster('roof_par', '#5c527a', '#463e64', rough=0.75, bump=0.14)
    steel_m = mat_metal('roof_rail', '#363254', metal=0.82, rough=0.35)
    cap_m = mat_plaster('roof_cap', '#887ca2', '#6c6288', rough=0.62)

    rbox('deck', (14.0, 10.0, 0.4), (0, 2.0, -0.2), deck_m, bevel=0.02)
    rbox('parapet', (14.0, 0.36, 1.05), (0, 6.2, 0.525), parapet_m, bevel=0.02)
    rbox('coping', (14.2, 0.48, 0.12), (0, 6.2, 1.08), cap_m, bevel=0.02)
    # Metal safety railing above parapet
    rbox('rail_top', (14.0, 0.05, 0.05), (0, 6.2, 1.48), steel_m, bevel=0.01)
    for rx in range(-6, 7, 2):
        rbox(f'rp_{rx}', (0.05, 0.05, 0.38), (rx, 6.2, 1.29), steel_m, bevel=0.01)
    # Rooftop AC unit & water tower silhouette on left
    rbox('ac_unit', (1.45, 0.96, 0.92), (-3.8, 4.6, 0.46), steel_m, bevel=0.04)
    make_rooftop_skyline('skyline')

    add_sun((-6.0, 16.0, 2.6), (0.0, 1.5, 0.8), energy=4.8, col='#ff9e52', angle_deg=3.0)
    add_area('sky_bounce', (0.0, -2.5, 3.2), (0.0, 6.0, 1.4), energy=290.0, size_x=7.0, size_y=4.0, col='#f092c8', spread_deg=140.0)
    add_area('city_fill', (0.0, 6.0, 5.5), (0.0, 20.0, 3.5), energy=520.0, size_x=14.0, size_y=6.0, col='#c47ce8', spread_deg=150.0)
    set_camera((0.35, -1.65, 1.48), (0.0, 6.2, 2.05), lens=25.0, fstop=3.2, focus_dist=3.6)
    return {'name': 'rooftop', 'keySide': -1, 'rimColor': '#ffaa62', 'tint': '#ff9468', 'tintAmt': 0.04, 'exposure': 0.45, 'look': 'AgX - Punchy'}


# ─── SCENE 06: BATHROOM MIRROR (REAL metallic Cycles mirror + beveled dark tiles + warm sconces!)
def build_bathroom():
    reset_scene()
    setup_world_sky('night', strength=0.14)
    tile_w = mat_check_tile('bath_tw', '#345492', '#264278', '#142442', scale=3.8, rough=0.16, coat=0.72, bump=0.22)
    tile_f = mat_check_tile('bath_tf', '#28406e', '#1c3056', '#101a32', scale=2.8, rough=0.14, coat=0.78, bump=0.18)
    ceil_m = mat_plaster('bath_ceil', '#344872', '#243458', rough=0.88)
    door_m = mat_wood('bath_door', '#7e5e4c', '#584032', rough=0.38, coat=0.32, seams=False)
    brass_m = mat_metal('bath_brass', '#cfa456', metal=0.92, rough=0.26)
    sconce_l = mat_emissive('bath_sl_e', '#ffd494', 12.0)

    rbox('floor', (4.8, 5.2, 0.16), (0, 1.0, -0.08), tile_f, bevel=0.0)
    rbox('ceil', (4.8, 5.2, 0.16), (0, 1.0, 2.86), ceil_m, bevel=0.0)
    rbox('w_front', (4.8, 0.22, 2.95), (0, 3.45, 1.45), tile_w, bevel=0.0)
    rbox('w_back', (4.8, 0.22, 2.95), (0, -1.55, 1.45), tile_w, bevel=0.0)
    rbox('w_left', (0.22, 5.2, 2.95), (-2.3, 1.0, 1.45), tile_w, bevel=0.0)
    rbox('w_right', (0.22, 5.2, 2.95), (2.3, 1.0, 1.45), tile_w, bevel=0.0)

    # Opposite door reflected cleanly in the REAL flat Cycles mirror!
    rbox('rear_door', (1.02, 0.10, 2.22), (0.35, -1.40, 1.11), door_m, bevel=0.02)
    cylinder('door_knob', 0.036, 0.08, (-0.02, -1.32, 1.02), brass_m, rot=(math.pi / 2, 0, 0))
    # Overhead teal fixture
    rbox('ceil_bar', (0.85, 0.18, 0.05), (0, 1.35, 2.76), mat_emissive('bath_ceil_c', '#8cc8ff', 6.5), bevel=0.015)

    make_bathroom_vanity('vanity', (0.0, 3.04, 0.0), tile_w)

    add_point('sconce_L', (-0.86, 3.02, 1.78), energy=48.0, radius=0.16, col='#ffd08e')
    add_point('sconce_R', (0.86, 3.02, 1.78), energy=48.0, radius=0.16, col='#ffd08e')
    ct = add_area('cool_top', (0.0, 1.25, 2.66), (0.0, 2.6, 1.0), energy=115.0, size_x=1.8, size_y=1.4, col='#80beff', spread_deg=135.0)
    ff = add_area('front_wall_fill', (0.0, 0.2, 1.65), (0.0, 3.2, 1.5), energy=65.0, size_x=3.0, size_y=2.0, col='#6a98e8', spread_deg=145.0)
    fb = add_point('fill_back', (0.0, -0.5, 1.85), energy=48.0, radius=0.6, col='#7498e2')
    for _l in (ct, ff, fb):
        _l.visible_glossy = False

    set_camera((-0.18, 0.18, 1.44), (0.0, 3.2, 1.42), lens=26.0, fstop=2.8, focus_dist=2.8)
    return {'name': 'bathroom', 'keySide': 1, 'rimColor': '#92ccff', 'tint': '#141e4c', 'tintAmt': 0.04, 'exposure': 0.95, 'look': 'AgX - Punchy'}


SETS = {
    'bedroom': build_bedroom,
    'backyard': build_backyard,
    'bunker': build_bunker,
    'corridor': build_corridor,
    'rooftop': build_rooftop,
    'bathroom': build_bathroom,
}


def build_custom_set(spec):
    """JSON-driven pure-code Cycles set builder for ANY future 'What If' location!
    spec = { width, depth, height, floorCol, wallCol, sky, openings, furniture: [...] }
    """
    reset_scene()
    setup_world_sky(spec.get('sky', 'daylight'), strength=spec.get('skyStrength', 0.6))
    w, d, h = spec.get('width', 7.2), spec.get('depth', 6.8), spec.get('height', 3.2)
    fl_m = mat_wood('cus_fl', spec.get('floorCol', '#c89260'), spec.get('floorDark', '#8e5c34')) if spec.get('floorType') == 'wood' else mat_terrazzo('cus_fl', spec.get('floorCol', '#dfd8cc'))
    wl_m = mat_plaster('cus_wl', spec.get('wallCol', '#e8dfd4'), spec.get('wallDark', '#cfc4b8'))
    tr_m = mat_painted_enamel('cus_tr', '#f0ece6', rough=0.35)
    gl_m = mat_glass_arch('cus_gl')

    rbox('floor', (w + 0.4, d + 0.4, 0.16), (0, d * 0.4, -0.08), fl_m, bevel=0.0)
    rbox('ceil', (w + 0.4, d + 0.4, 0.16), (0, d * 0.4, h + 0.08), wl_m, bevel=0.0)
    rbox('back', (w + 0.4, 0.22, h + 0.2), (0, d * 0.9, h / 2), wl_m, bevel=0.01)
    rbox('left', (0.22, d + 0.4, h + 0.2), (-w / 2, d * 0.4, h / 2), wl_m, bevel=0.01)
    wall_with_opening('right', (d + 0.4, 0.24, h + 0.2), (w / 2, d * 0.4, h / 2), wl_m, openings=[(0.0, 0.1, 2.0, 1.6)], rot=(0, 0, math.pi / 2))
    window_frame('cwin', 2.0, 1.6, 0.24, (w / 2, d * 0.4, h / 2 + 0.1), tr_m, gl_m, rot=(0, 0, math.pi / 2))
    add_sun((10, -2, 7), (0, d * 0.4, 0.5), energy=4.8)
    add_area('portal', (w / 2 - 0.2, d * 0.4, h / 2 + 0.1), (0, d * 0.4, 0.8), energy=120.0, size_x=1.8, size_y=1.4)
    set_camera(spec.get('cam', (0.0, -1.6, 1.5)), spec.get('target', (0.0, d * 0.6, 1.4)), lens=spec.get('lens', 26.0), fstop=3.5)
    return {'name': spec.get('name', 'custom'), 'keySide': 1, 'rimColor': '#ffe8b8', 'tint': '#ffffff', 'tintAmt': 0.0, 'exposure': 0.0, 'look': 'AgX - Punchy'}
