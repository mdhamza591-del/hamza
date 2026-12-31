"""engine_cycles/render_cycles.py — Run headless Blender Cycles (100% pure code) to render plates + meta.json.
Usage:
  blender42 --background --factory-startup --python-exit-code 1 --python engine_cycles/render_cycles.py -- [options]
  OR via wrapper:
  python3 engine_cycles/render_cycles.py --scenes bedroom,backyard --res 1920x1080 --samples 48 --out assets/cycles_plates
"""
import os
import sys
import json
import time
import shutil
import subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)


def find_blender():
    for cand in ('/home/antigravity/tools/blender42/blender', shutil.which('blender')):
        if cand and os.path.isfile(cand):
            return cand
    raise RuntimeError('Blender not found. Install Blender 4.2 LTS or apt-get install blender.')


def run_inside_blender():
    import bpy
    from engine_cycles.sets_bpy import SETS, setup_cycles, build_custom_set

    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    scenes = list(SETS.keys())
    res = (1280, 720)
    samples = 32
    out_dir = os.path.join(ROOT, 'assets', 'cycles_plates')
    custom_json = None

    i = 0
    while i < len(argv):
        a = argv[i]
        if a == '--scenes':
            scenes = [s.strip() for s in argv[i + 1].split(',') if s.strip()]; i += 2
        elif a == '--res':
            w, h = argv[i + 1].lower().split('x')
            res = (int(w), int(h)); i += 2
        elif a == '--samples':
            samples = int(argv[i + 1]); i += 2
        elif a == '--out':
            out_dir = os.path.abspath(argv[i + 1]); i += 2
        elif a == '--custom':
            custom_json = argv[i + 1]; i += 2
        else:
            i += 1

    os.makedirs(out_dir, exist_ok=True)
    meta_all = {}

    if custom_json:
        with open(custom_json) as f:
            spec = json.load(f)
        t0 = time.time()
        meta = build_custom_set(spec)
        setup_cycles(res=res, samples=samples, exposure=meta.get('exposure', 0.0), look=meta.get('look', 'AgX - Punchy'))
        out_path = os.path.join(out_dir, f"{meta['name']}.png")
        bpy.context.scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)
        meta['renderSec'] = round(time.time() - t0, 2)
        meta['res'] = list(res); meta['samples'] = samples
        print(f"[CYCLES] {meta['name']} -> {out_path} ({meta['renderSec']}s)")
        return

    for name in scenes:
        if name not in SETS:
            raise ValueError(f'Unknown scene: {name}. Valid: {list(SETS.keys())}')
        t0 = time.time()
        meta = SETS[name]()
        setup_cycles(res=res, samples=samples, exposure=meta.get('exposure', 0.0), look=meta.get('look', 'AgX - Punchy'))
        out_path = os.path.join(out_dir, f'{name}.png')
        bpy.context.scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)
        dt = round(time.time() - t0, 2)
        meta['renderSec'] = dt
        meta['res'] = list(res)
        meta['samples'] = samples
        meta['engine'] = f'Blender {bpy.app.version_string} Cycles AgX (100% pure code)'
        meta_all[name] = meta
        print(f'[CYCLES] {name} DONE in {dt}s -> {out_path}', flush=True)

    meta_file = os.path.join(out_dir, 'meta.json')
    existing = {}
    if os.path.isfile(meta_file):
        try:
            existing = json.load(open(meta_file))
        except Exception:
            existing = {}
    existing.update(meta_all)
    with open(meta_file, 'w') as f:
        json.dump(existing, f, indent=2)
    print(f'[CYCLES] Saved metadata -> {meta_file}', flush=True)


if __name__ == '__main__':
    try:
        import bpy  # noqa: F401
        run_inside_blender()
    except ImportError:
        bl = find_blender()
        cmd = [bl, '--background', '--factory-startup', '--python-exit-code', '1', '--python', __file__, '--'] + sys.argv[1:]
        print('Running:', ' '.join(cmd), flush=True)
        raise SystemExit(subprocess.call(cmd))
