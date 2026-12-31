"""engine_cycles/materials_bpy.py — 100% Pure-Code Procedural PBR Materials for Blender 4.0+ Cycles.
Zero external images, zero AI image generators: every surface uses mathematical shader nodes
(Noise, Voronoi, Wave, Brick, AmbientOcclusion, Bump, Coat, Sheen, Subsurface, ColorRamp).
"""
import math
import bpy


def _set_in(node, names, value):
    for n in (names if isinstance(names, (list, tuple)) else (names,)):
        if n in node.inputs:
            node.inputs[n].default_value = value
            return node.inputs[n]
    return None


def _get_in(node, names):
    for n in (names if isinstance(names, (list, tuple)) else (names,)):
        if n in node.inputs:
            return node.inputs[n]
    return None


def _hex(h):
    h = h.lstrip('#')
    def srgb_to_lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0
    return (srgb_to_lin(r), srgb_to_lin(g), srgb_to_lin(b), 1.0)


def _new_mat(name):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    out.location = (600, 0)
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.location = (250, 0)
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat


def _obj_coords(nt, scale=(1.0, 1.0, 1.0)):
    tc = nt.nodes.new('ShaderNodeTexCoord')
    tc.location = (-900, 0)
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.location = (-700, 0)
    mp.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    return mp.outputs['Vector']


def _mix_ao(nt, base_socket, bsdf, dark_tint='#1a1238', dist=0.45, strength=0.32):
    """Subtle physically grounded crease AO tinted with sky-indigo (samples=1 keeps Cycles 4x faster!)."""
    ao = nt.nodes.new('ShaderNodeAmbientOcclusion')
    ao.samples = 1
    ao.inputs['Distance'].default_value = dist
    ao.location = (-100, 260)
    ramp = nt.nodes.new('ShaderNodeMapRange')
    ramp.inputs['From Min'].default_value = 0.0
    ramp.inputs['From Max'].default_value = 1.0
    ramp.inputs['To Min'].default_value = 1.0 - strength
    ramp.inputs['To Max'].default_value = 1.0
    ramp.location = (60, 260)
    nt.links.new(ao.outputs['AO'], ramp.inputs['Value'])
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MIX'
    mix.location = (100, 110)
    mix.inputs['A'].default_value = _hex(dark_tint)
    nt.links.new(ramp.outputs['Result'], mix.inputs['Factor'])
    if isinstance(base_socket, tuple):
        mix.inputs['B'].default_value = base_socket
    else:
        nt.links.new(base_socket, mix.inputs['B'])
    nt.links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])


def mat_plaster(name, col_a='#9c88c4', col_b='#8470ac', rough=0.82, bump=0.06, ao_dist=0.55):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vec = _obj_coords(nt, (1.2, 1.2, 1.2))
    n1 = nt.nodes.new('ShaderNodeTexNoise')
    n1.inputs['Scale'].default_value = 3.2
    n1.inputs['Detail'].default_value = 7.0
    n1.inputs['Roughness'].default_value = 0.58
    nt.links.new(vec, n1.inputs['Vector'])
    n2 = nt.nodes.new('ShaderNodeTexNoise')
    n2.inputs['Scale'].default_value = 26.0
    n2.inputs['Detail'].default_value = 5.0
    nt.links.new(vec, n2.inputs['Vector'])
    mixc = nt.nodes.new('ShaderNodeMix')
    mixc.data_type = 'RGBA'
    mixc.inputs['A'].default_value = _hex(col_a)
    mixc.inputs['B'].default_value = _hex(col_b)
    nt.links.new(n1.outputs['Fac'], mixc.inputs['Factor'])
    _mix_ao(nt, mixc.outputs['Result'], bsdf, '#241848', dist=ao_dist, strength=0.30)
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = max(0.35, rough - 0.14)
    mr.inputs['To Max'].default_value = min(0.98, rough + 0.12)
    nt.links.new(n1.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], bsdf.inputs['Roughness'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = bump
    bp.inputs['Distance'].default_value = 0.015
    nt.links.new(n2.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def mat_wood(name, col_light='#d89c62', col_dark='#a46838', plank_scale=1.6, rough=0.34, coat=0.35, grain=10.0, seams=True):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vec = _obj_coords(nt, (plank_scale, plank_scale * 0.28, plank_scale))
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'Y'
    wave.wave_profile = 'SIN'
    wave.inputs['Scale'].default_value = grain
    wave.inputs['Distortion'].default_value = 5.5
    wave.inputs['Detail'].default_value = 6.0
    nt.links.new(vec, wave.inputs['Vector'])

    if seams:
        brick = nt.nodes.new('ShaderNodeTexBrick')
        brick.offset = 0.5
        brick.inputs['Scale'].default_value = 2.8
        brick.inputs['Mortar Size'].default_value = 0.012
        brick.inputs['Mortar Smooth'].default_value = 0.2
        brick.inputs['Brick Width'].default_value = 2.2
        brick.inputs['Row Height'].default_value = 0.36
        brick.inputs['Color1'].default_value = _hex(col_light)
        brick.inputs['Color2'].default_value = _hex(col_dark)
        brick.inputs['Mortar'].default_value = _hex('#422616')
        nt.links.new(vec, brick.inputs['Vector'])
        base_out = brick.outputs['Color']
    else:
        mixg = nt.nodes.new('ShaderNodeMix')
        mixg.data_type = 'RGBA'
        mixg.inputs['A'].default_value = _hex(col_dark)
        mixg.inputs['B'].default_value = _hex(col_light)
        nt.links.new(wave.outputs['Fac'], mixg.inputs['Factor'])
        base_out = mixg.outputs['Result']

    mixc = nt.nodes.new('ShaderNodeMix')
    mixc.data_type = 'RGBA'
    mixc.blend_type = 'MULTIPLY'
    mixc.inputs['Factor'].default_value = 0.28
    nt.links.new(base_out, mixc.inputs['A'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = _hex('#a88062')
    ramp.color_ramp.elements[1].color = (1.0, 0.98, 0.94, 1.0)
    nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], mixc.inputs['B'])
    _mix_ao(nt, mixc.outputs['Result'], bsdf, '#261420', dist=0.5, strength=0.30)

    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = max(0.16, rough - 0.10)
    mr.inputs['To Max'].default_value = min(0.82, rough + 0.18)
    nt.links.new(wave.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], bsdf.inputs['Roughness'])
    _set_in(bsdf, ['Coat Weight', 'Clearcoat'], coat)
    _set_in(bsdf, ['Coat Roughness', 'Clearcoat Roughness'], 0.18)

    bp2 = nt.nodes.new('ShaderNodeBump')
    bp2.inputs['Strength'].default_value = 0.06
    bp2.inputs['Distance'].default_value = 0.008
    nt.links.new(wave.outputs['Fac'], bp2.inputs['Height'])
    if seams:
        bp1 = nt.nodes.new('ShaderNodeBump')
        bp1.inputs['Strength'].default_value = 0.14
        bp1.inputs['Distance'].default_value = 0.01
        nt.links.new(brick.outputs['Fac'], bp1.inputs['Height'])
        nt.links.new(bp1.outputs['Normal'], bp2.inputs['Normal'])
    nt.links.new(bp2.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def mat_check_tile(name, col1='#243b68', col2='#192a4c', grout='#0e172c', scale=3.2, rough=0.18, coat=0.65, bump=0.20):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vec = _obj_coords(nt, (1.0, 1.0, 1.0))
    brk = nt.nodes.new('ShaderNodeTexBrick')
    brk.offset = 0.0
    brk.inputs['Scale'].default_value = scale
    brk.inputs['Mortar Size'].default_value = 0.025
    brk.inputs['Mortar Smooth'].default_value = 0.25
    brk.inputs['Brick Width'].default_value = 1.0
    brk.inputs['Row Height'].default_value = 1.0
    brk.inputs['Color1'].default_value = _hex(col1)
    brk.inputs['Color2'].default_value = _hex(col2)
    brk.inputs['Mortar'].default_value = _hex(grout)
    nt.links.new(vec, brk.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 12.0
    nt.links.new(vec, n.inputs['Vector'])
    _mix_ao(nt, brk.outputs['Color'], bsdf, '#0e1030', dist=0.45, strength=0.42)
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = rough
    mr.inputs['To Max'].default_value = min(0.95, rough + 0.55)
    nt.links.new(brk.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], bsdf.inputs['Roughness'])
    _set_in(bsdf, ['Coat Weight', 'Clearcoat'], coat)
    _set_in(bsdf, ['Coat Roughness', 'Clearcoat Roughness'], 0.09)
    bp = nt.nodes.new('ShaderNodeBump')
    bp.invert = True
    bp.inputs['Strength'].default_value = bump
    bp.inputs['Distance'].default_value = 0.015
    nt.links.new(brk.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def mat_terrazzo(name, base='#e8dfd4', speck_a='#d69062', speck_b='#6c8cc2', rough=0.14, coat=0.72):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vec = _obj_coords(nt, (2.2, 2.2, 2.2))
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.feature = 'F1'
    vor.inputs['Scale'].default_value = 14.0
    nt.links.new(vec, vor.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.0, _hex(speck_a)
    e[1].position, e[1].color = 0.16, _hex(base)
    e2 = ramp.color_ramp.elements.new(0.86)
    e2.color = _hex(base)
    e3 = ramp.color_ramp.elements.new(0.92)
    e3.color = _hex(speck_b)
    nt.links.new(vor.outputs['Distance'], ramp.inputs['Fac'])

    brk = nt.nodes.new('ShaderNodeTexBrick')
    brk.offset = 0.0
    brk.inputs['Scale'].default_value = 1.6
    brk.inputs['Mortar Size'].default_value = 0.008
    brk.inputs['Brick Width'].default_value = 1.0
    brk.inputs['Row Height'].default_value = 1.0
    brk.inputs['Color1'].default_value = (1, 1, 1, 1)
    brk.inputs['Color2'].default_value = (0.93, 0.90, 0.94, 1)
    brk.inputs['Mortar'].default_value = _hex('#78687a')
    nt.links.new(vec, brk.inputs['Vector'])

    mixc = nt.nodes.new('ShaderNodeMix')
    mixc.data_type = 'RGBA'
    mixc.blend_type = 'MULTIPLY'
    mixc.inputs['Factor'].default_value = 0.95
    nt.links.new(ramp.outputs['Color'], mixc.inputs['A'])
    nt.links.new(brk.outputs['Color'], mixc.inputs['B'])
    _mix_ao(nt, mixc.outputs['Result'], bsdf, '#261a44', dist=0.6, strength=0.38)
    _set_in(bsdf, 'Roughness', rough)
    _set_in(bsdf, ['Coat Weight', 'Clearcoat'], coat)
    _set_in(bsdf, ['Coat Roughness', 'Clearcoat Roughness'], 0.08)
    bp = nt.nodes.new('ShaderNodeBump')
    bp.invert = True
    bp.inputs['Strength'].default_value = 0.08
    nt.links.new(brk.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def mat_concrete(name, col_a='#3c4a6e', col_b='#283454', rough=0.68, bump=0.22):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vec = _obj_coords(nt, (1.1, 1.1, 1.1))
    n1 = nt.nodes.new('ShaderNodeTexNoise')
    n1.inputs['Scale'].default_value = 2.6
    n1.inputs['Detail'].default_value = 10.0
    n1.inputs['Roughness'].default_value = 0.68
    nt.links.new(vec, n1.inputs['Vector'])
    n2 = nt.nodes.new('ShaderNodeTexNoise')
    n2.inputs['Scale'].default_value = 18.0
    n2.inputs['Detail'].default_value = 8.0
    nt.links.new(vec, n2.inputs['Vector'])
    mixc = nt.nodes.new('ShaderNodeMix')
    mixc.data_type = 'RGBA'
    mixc.inputs['A'].default_value = _hex(col_a)
    mixc.inputs['B'].default_value = _hex(col_b)
    nt.links.new(n1.outputs['Fac'], mixc.inputs['Factor'])
    _mix_ao(nt, mixc.outputs['Result'], bsdf, '#101432', dist=0.75, strength=0.50)
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = rough - 0.16
    mr.inputs['To Max'].default_value = min(0.95, rough + 0.22)
    nt.links.new(n1.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], bsdf.inputs['Roughness'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = bump
    bp.inputs['Distance'].default_value = 0.025
    nt.links.new(n2.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def mat_cobblestone(name='cobblestone', col1='#b8a898', col2='#8e7f74', mortar='#4b5c34', scale=4.2):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vec = _obj_coords(nt, (1.0, 1.0, 1.0))
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value = scale
    vor.inputs['Randomness'].default_value = 0.65
    nt.links.new(vec, vor.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 12.0
    n.inputs['Detail'].default_value = 7.0
    nt.links.new(vec, n.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.02, _hex(mortar)
    e[1].position, e[1].color = 0.09, _hex(col2)
    e2 = ramp.color_ramp.elements.new(0.42)
    e2.color = _hex(col1)
    nt.links.new(vor.outputs['Distance'], ramp.inputs['Fac'])
    _mix_ao(nt, ramp.outputs['Color'], bsdf, '#262038', dist=0.5, strength=0.35)
    _set_in(bsdf, 'Roughness', 0.68)
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.45
    bp.inputs['Distance'].default_value = 0.04
    nt.links.new(vor.outputs['Distance'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def mat_fabric(name, col='#e8765e', dark='#b84d3a', rough=0.86, sheen=0.75, scale=28.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vec = _obj_coords(nt, (1.0, 1.0, 1.0))
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.inputs['Scale'].default_value = scale
    wave.inputs['Distortion'].default_value = 1.6
    nt.links.new(vec, wave.inputs['Vector'])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 4.5
    nt.links.new(vec, n.inputs['Vector'])
    mixc = nt.nodes.new('ShaderNodeMix')
    mixc.data_type = 'RGBA'
    mixc.inputs['A'].default_value = _hex(col)
    mixc.inputs['B'].default_value = _hex(dark)
    nt.links.new(n.outputs['Fac'], mixc.inputs['Factor'])
    _mix_ao(nt, mixc.outputs['Result'], bsdf, '#241438', dist=0.35, strength=0.36)
    _set_in(bsdf, 'Roughness', rough)
    _set_in(bsdf, ['Sheen Weight', 'Sheen'], sheen)
    _set_in(bsdf, 'Sheen Roughness', 0.45)
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.09
    bp.inputs['Distance'].default_value = 0.008
    nt.links.new(wave.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def mat_metal(name, col='#c4ccd8', metal=0.92, rough=0.26, coat=0.15):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vec = _obj_coords(nt, (8.0, 2.0, 2.0))
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 18.0
    n.inputs['Detail'].default_value = 6.0
    nt.links.new(vec, n.inputs['Vector'])
    _set_in(bsdf, 'Base Color', _hex(col))
    _set_in(bsdf, 'Metallic', metal)
    mr = nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = max(0.04, rough - 0.09)
    mr.inputs['To Max'].default_value = min(0.75, rough + 0.14)
    nt.links.new(n.outputs['Fac'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], bsdf.inputs['Roughness'])
    _set_in(bsdf, ['Coat Weight', 'Clearcoat'], coat)
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.05
    nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def mat_painted_enamel(name, col='#d62d3c', rough=0.24, metal=0.18, coat=0.72):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    _mix_ao(nt, _hex(col), bsdf, '#240c2c', dist=0.4, strength=0.35)
    _set_in(bsdf, 'Metallic', metal)
    _set_in(bsdf, 'Roughness', rough)
    _set_in(bsdf, ['Coat Weight', 'Clearcoat'], coat)
    _set_in(bsdf, ['Coat Roughness', 'Clearcoat Roughness'], 0.09)
    return m


def mat_solid(name, col='#ffffff', rough=0.45, metal=0.0, coat=0.0, sss=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    _set_in(bsdf, 'Base Color', _hex(col))
    _set_in(bsdf, 'Roughness', rough)
    _set_in(bsdf, 'Metallic', metal)
    _set_in(bsdf, ['Coat Weight', 'Clearcoat'], coat)
    _set_in(bsdf, ['Subsurface Weight', 'Subsurface'], sss)
    return m


def mat_emissive(name, col='#ffdca0', strength=8.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    _set_in(bsdf, 'Base Color', _hex(col))
    _set_in(bsdf, ['Emission Color', 'Emission'], _hex(col))
    _set_in(bsdf, 'Emission Strength', strength)
    _set_in(bsdf, 'Roughness', 0.15)
    return m


def mat_glass_arch(name='glass_arch', tint='#eef6ff', rough=0.03):
    """Architectural thin glass: passes Cycles shadow/sunlight cleanly while keeping glossy sky reflections!"""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    lp = nt.nodes.new('ShaderNodeLightPath')
    transp = nt.nodes.new('ShaderNodeBsdfTransparent')
    transp.inputs['Color'].default_value = _hex(tint)
    glossy = nt.nodes.new('ShaderNodeBsdfGlossy')
    glossy.inputs['Color'].default_value = (1, 1, 1, 1)
    glossy.inputs['Roughness'].default_value = rough
    fres = nt.nodes.new('ShaderNodeLayerWeight')
    fres.inputs['Blend'].default_value = 0.08
    mix_vis = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(fres.outputs['Fresnel'], mix_vis.inputs['Fac'])
    nt.links.new(transp.outputs['BSDF'], mix_vis.inputs[1])
    nt.links.new(glossy.outputs['BSDF'], mix_vis.inputs[2])
    mix_sh = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Shadow Ray'], mix_sh.inputs['Fac'])
    nt.links.new(mix_vis.outputs['Shader'], mix_sh.inputs[1])
    nt.links.new(transp.outputs['BSDF'], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs['Shader'], out.inputs['Surface'])
    return m


def mat_mirror(name='real_mirror', tint='#e6eef8', rough=0.015):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    _set_in(bsdf, 'Base Color', _hex(tint))
    _set_in(bsdf, 'Metallic', 0.98)
    _set_in(bsdf, 'Roughness', rough)
    return m


def mat_grass_ground(name='grass_ground', col1='#54a436', col2='#327a24'):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vec = _obj_coords(nt, (1.4, 1.4, 1.4))
    n1 = nt.nodes.new('ShaderNodeTexNoise')
    n1.inputs['Scale'].default_value = 4.2
    n1.inputs['Detail'].default_value = 8.0
    nt.links.new(vec, n1.inputs['Vector'])
    n2 = nt.nodes.new('ShaderNodeTexNoise')
    n2.inputs['Scale'].default_value = 32.0
    n2.inputs['Detail'].default_value = 6.0
    nt.links.new(vec, n2.inputs['Vector'])
    mixc = nt.nodes.new('ShaderNodeMix')
    mixc.data_type = 'RGBA'
    mixc.inputs['A'].default_value = _hex(col1)
    mixc.inputs['B'].default_value = _hex(col2)
    nt.links.new(n1.outputs['Fac'], mixc.inputs['Factor'])
    _mix_ao(nt, mixc.outputs['Result'], bsdf, '#162820', dist=0.6, strength=0.35)
    _set_in(bsdf, 'Roughness', 0.78)
    _set_in(bsdf, ['Subsurface Weight', 'Subsurface'], 0.14)
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.25
    nt.links.new(n2.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def mat_leaf(name, col='#4cb236', rough=0.42, sss=0.32):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    _set_in(bsdf, 'Base Color', _hex(col))
    _set_in(bsdf, 'Roughness', rough)
    _set_in(bsdf, ['Coat Weight', 'Clearcoat'], 0.20)
    _set_in(bsdf, ['Subsurface Weight', 'Subsurface'], sss)
    _set_in(bsdf, 'Subsurface Scale', 0.04)
    return m


def mat_bark(name='tree_bark', col1='#6a4832', col2='#3e281a'):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vec = _obj_coords(nt, (3.2, 3.2, 0.9))
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 7.0
    n.inputs['Detail'].default_value = 9.0
    n.inputs['Roughness'].default_value = 0.72
    nt.links.new(vec, n.inputs['Vector'])
    mixc = nt.nodes.new('ShaderNodeMix')
    mixc.data_type = 'RGBA'
    mixc.inputs['A'].default_value = _hex(col1)
    mixc.inputs['B'].default_value = _hex(col2)
    nt.links.new(n.outputs['Fac'], mixc.inputs['Factor'])
    _mix_ao(nt, mixc.outputs['Result'], bsdf, '#1a1020', dist=0.4, strength=0.45)
    _set_in(bsdf, 'Roughness', 0.88)
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.45
    bp.inputs['Distance'].default_value = 0.03
    nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def mat_terracotta_roof(name='terracotta', col1='#d46238', col2='#a84024'):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    vec = _obj_coords(nt, (1.5, 1.5, 1.5))
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 6.0
    n.inputs['Detail'].default_value = 6.0
    nt.links.new(vec, n.inputs['Vector'])
    mixc = nt.nodes.new('ShaderNodeMix')
    mixc.data_type = 'RGBA'
    mixc.inputs['A'].default_value = _hex(col1)
    mixc.inputs['B'].default_value = _hex(col2)
    nt.links.new(n.outputs['Fac'], mixc.inputs['Factor'])
    _mix_ao(nt, mixc.outputs['Result'], bsdf, '#2c1018', dist=0.35, strength=0.42)
    _set_in(bsdf, 'Roughness', 0.62)
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.14
    nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def mat_procedural_art(name, kind='rocket'):
    """100% pure-math Python pixel texture packed into Blender (no external files / no AI!)."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    W, H = 256, 320
    img = bpy.data.images.new(name=f'{name}_img', width=W, height=H, alpha=False)
    px = [0.0] * (W * H * 4)
    for y in range(H):
        v = y / (H - 1)  # 0 bottom, 1 top
        for x in range(W):
            u = x / (W - 1)
            if kind == 'rocket':
                # Warm sunset sky gradient + fluffy cloud + sleek stylized rocket + flame
                r = 0.36 + 0.56 * (1.0 - v)
                g = 0.28 + 0.34 * (1.0 - v)
                b = 0.68 - 0.16 * (1.0 - v)
                if v > 0.65:
                    for sx, sy, sr in [(0.18, 0.86, 0.012), (0.34, 0.78, 0.009), (0.68, 0.88, 0.013), (0.82, 0.74, 0.010), (0.24, 0.70, 0.008), (0.76, 0.92, 0.009), (0.50, 0.92, 0.011), (0.14, 0.76, 0.008), (0.86, 0.84, 0.008)]:
                        if ((u - sx) ** 2 + ((v - sy) * 1.25) ** 2) < sr ** 2:
                            r = g = b = 1.0
                # Plume clouds
                for cx, cy, rad in [(0.5, 0.14, 0.24), (0.30, 0.10, 0.16), (0.70, 0.10, 0.16), (0.20, 0.04, 0.15), (0.80, 0.04, 0.15)]:
                    if ((u - cx) ** 2 + ((v - cy) * 1.25) ** 2) < rad ** 2:
                        r, g, b = 1.0, 0.86, 0.72
                # Exhaust cone
                if 0.14 < v < 0.38 and abs(u - 0.5) < (0.38 - v) * 0.36:
                    r, g, b = 1.0, 0.62 + (v - 0.14) * 1.4, 0.18
                # Fins
                if 0.36 < v < 0.50:
                    d = abs(u - 0.5)
                    if 0.075 < d < 0.095 + (0.50 - v) * 0.55:
                        r, g, b = 0.86, 0.22, 0.26
                # Body
                if 0.38 < v < 0.76:
                    hw = 0.095 if v < 0.60 else 0.095 * math.sqrt(max(0.0, 1.0 - ((v - 0.60) / 0.16) ** 2))
                    if abs(u - 0.5) < hw:
                        shade = 0.84 + 0.16 * (0.5 - u) / max(0.01, hw)
                        if v > 0.64:
                            r, g, b = 0.88 * shade, 0.22 * shade, 0.24 * shade
                        else:
                            r, g, b = 0.96 * shade, 0.94 * shade, 0.92 * shade
                        # Porthole window
                        if ((u - 0.5) ** 2 + ((v - 0.54) * 1.25) ** 2) < 0.042 ** 2:
                            r, g, b = 0.22, 0.62, 0.95
                        elif ((u - 0.5) ** 2 + ((v - 0.54) * 1.25) ** 2) < 0.056 ** 2:
                            r, g, b = 0.28, 0.32, 0.44
            elif kind == 'radar':
                dx, dy = (u - 0.5) * 2.0, (v - 0.5) * 2.0
                dist = math.sqrt(dx * dx + dy * dy)
                r, g, b = 0.04, 0.14, 0.16
                if abs(dist - 0.82) < 0.03 or abs(dist - 0.52) < 0.025 or abs(dist - 0.24) < 0.02:
                    r, g, b = 0.16, 0.88, 0.62
                if abs(dx) < 0.015 or abs(dy) < 0.015:
                    r, g, b = 0.10, 0.55, 0.42
                ang = math.atan2(dy, dx)
                sweep = (ang + math.pi * 0.35) % (math.pi * 2)
                if dist < 0.82 and sweep < 0.7:
                    f = 1.0 - sweep / 0.7
                    g += 0.65 * f
                    r += 0.12 * f
            else:  # oscilloscope / wave
                r, g, b = 0.05, 0.10, 0.18
                if abs((u * 8) % 1.0) < 0.04 or abs((v * 6) % 1.0) < 0.04:
                    r, g, b = 0.08, 0.22, 0.32
                wave_y = 0.5 + 0.26 * math.sin(u * 14.0) * (0.65 + 0.35 * math.cos(u * 5.0))
                if abs(v - wave_y) < 0.032:
                    r, g, b = 0.18, 0.96, 0.78
                if abs(v - (0.5 + 0.16 * math.sin(u * 9.0 + 1.4))) < 0.02:
                    r, g, b = 0.98, 0.64, 0.18
            idx = (y * W + x) * 4
            px[idx] = max(0.0, min(1.0, r))
            px[idx + 1] = max(0.0, min(1.0, g))
            px[idx + 2] = max(0.0, min(1.0, b))
            px[idx + 3] = 1.0
    img.pixels.foreach_set(px)
    img.pack()

    m = _new_mat(name)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    if kind in ('radar', 'scope'):
        nt.links.new(tex.outputs['Color'], _get_in(bsdf, ['Emission Color', 'Emission']))
        _set_in(bsdf, 'Emission Strength', 3.4)
        _set_in(bsdf, 'Roughness', 0.14)
    else:
        _set_in(bsdf, 'Roughness', 0.58)
    return m
