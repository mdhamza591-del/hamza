#!/usr/bin/env python3
"""engine3d/render3d.py — Headless Chrome WebGL2 renderer for Three.js toi-style engine3d.

Modes:
  bench <out_still.png> [gl_scale]             Benchmark 5 representative shots & save opening PNG
  still <sec> <out.png> [gl_scale]             Render a single frame at timestamp <sec>
  sheet <out.jpg> [--scale=0.67] <t1> <t2>...  Render labeled contact sheet grid
  chunk <proj> <f0> <f1> <out.mp4> [sc] [crf]  Render frame range [f0, f1) to resumable H.264 chunk
  concat <proj> <chunk1.mp4> <chunk2.mp4>...   Concatenate chunks -> <proj>/out/picture.mp4
  video <project_dir> [workers=1] [gl_scale]   Render all frames -> <project_dir>/out/picture.mp4
"""
import base64
import functools
import http.server
import io
import math
import os
import socket
import subprocess
import sys
import threading
import time
from concurrent.futures import ProcessPoolExecutor

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CHROME_PATH = '/usr/bin/google-chrome'
LAUNCH_ARGS = [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu-sandbox',
    '--disable-background-timer-throttling',
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server(root=ROOT):
    sock = socket.socket()
    sock.bind(('127.0.0.1', 0))
    port = sock.getsockname()[1]
    sock.close()
    handler = functools.partial(QuietHandler, directory=root)
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', port), handler)
    th = threading.Thread(target=httpd.serve_forever, daemon=True)
    th.start()
    return httpd, port


def open_page(p, port, page_path='/engine3d/index.html', w=1920, h=1080, gl_scale=0.67, extra_qs=''):
    browser = p.chromium.launch(executable_path=CHROME_PATH if os.path.exists(CHROME_PATH) else None, headless=True, args=LAUNCH_ARGS)
    ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(f'PAGEERROR: {e}'))
    page.on('console', lambda m: errors.append(f'CONSOLE[{m.type}]: {m.text}') if m.type == 'error' else None)
    qs = f'?scale={gl_scale}' + (f'&{extra_qs}' if extra_qs else '')
    page.goto(f'http://127.0.0.1:{port}{page_path}{qs}', wait_until='domcontentloaded', timeout=60000)
    page.wait_for_function('() => window.__READY === true || window.__ERR', timeout=90000)
    err = page.evaluate('() => window.__ERR || null')
    if err:
        raise RuntimeError(f'Page init error: {err}\n' + '\n'.join(errors))
    return browser, page, errors


def grab_frame_bytes(page, f, fmt='image/jpeg', q=0.94):
    data_url = page.evaluate('([f, fmt, q]) => window.frameDataURL(f, fmt, q)', [int(f), fmt, float(q)])
    return base64.b64decode(data_url.split(',', 1)[1])


def _parse_flags(argv):
    page_path = '/engine3d/index.html'
    do_validate = False
    extra_qs = ''
    rest = []
    for a in argv:
        if a.startswith('--page='):
            page_path = a.split('=', 1)[1]
        elif a.startswith('--qs='):
            extra_qs = a.split('=', 1)[1]
        elif a == '--validate':
            do_validate = True
        else:
            rest.append(a)
    return page_path, do_validate, extra_qs, rest


def cmd_bench(out_png, sec=0.6, gl_scale=0.67, page_path='/engine3d/index.html', extra_qs=''):
    httpd, port = start_server()
    try:
        with sync_playwright() as p:
            t0 = time.time()
            browser, page, errors = open_page(p, port, page_path=page_path, gl_scale=gl_scale, extra_qs=extra_qs)
            t_load = time.time() - t0
            fps = page.evaluate('() => window.FPS')
            grab_frame_bytes(page, int(round(sec * fps)), 'image/jpeg', 0.92)
            samples = [('open', 0.6), ('kitchen', 5.6), ('classroom', 25.4), ('canteen', 32.2), ('mirror', 52.0)]
            times = []
            for label, ts in samples:
                ff = int(round(ts * fps))
                ta = time.time()
                raw = grab_frame_bytes(page, ff, 'image/png', 1.0) if label == 'open' else grab_frame_bytes(page, ff, 'image/jpeg', 0.94)
                dt = time.time() - ta
                times.append((label, dt, len(raw)))
                if label == 'open':
                    with open(out_png, 'wb') as fp:
                        fp.write(raw)
            browser.close()
        avg = sum(x[1] for x in times) / len(times)
        print(f'Load: {t_load:.2f}s | gl_scale={gl_scale} | Avg/frame: {avg:.3f}s | Est 1857 fr (1 worker): {avg * 1857 / 60:.1f} min')
        for label, dt, sz in times:
            print(f'  {label:10s}: {dt:.3f}s ({sz//1024} KB)')
        if errors:
            print('Errors:', '\n'.join(errors[:10]))
    finally:
        httpd.shutdown()


def cmd_still(sec, out_path, gl_scale=0.67, page_path='/engine3d/index.html', extra_qs=''):
    httpd, port = start_server()
    try:
        with sync_playwright() as p:
            browser, page, errors = open_page(p, port, page_path=page_path, gl_scale=gl_scale, extra_qs=extra_qs)
            fps = page.evaluate('() => window.FPS')
            f = int(round(float(sec) * fps))
            fmt = 'image/png' if out_path.lower().endswith('.png') else 'image/jpeg'
            raw = grab_frame_bytes(page, f, fmt, 0.95)
            with open(out_path, 'wb') as fp:
                fp.write(raw)
            browser.close()
        print(f'Saved {out_path} ({len(raw)} bytes)')
        if errors:
            print('Errors:', '\n'.join(errors[:10]))
    finally:
        httpd.shutdown()


def cmd_sheet(out_path, secs, gl_scale=0.67, page_path='/engine3d/index.html', do_validate=False, extra_qs=''):
    httpd, port = start_server()
    try:
        with sync_playwright() as p:
            browser, page, errors = open_page(p, port, page_path=page_path, gl_scale=gl_scale, extra_qs=extra_qs)
            fps = page.evaluate('() => window.FPS')
            if do_validate:
                rep = page.evaluate('() => window.runValidation ? window.runValidation() : {ok:true,count:0,issues:[]}')
                print(f'Validator: ok={rep["ok"]} count={rep["count"]}')
                for iss in rep.get('issues', []):
                    print('  ISSUE:', iss)
            tiles = []
            for s in secs:
                ts = float(s)
                f = int(round(ts * fps))
                raw = grab_frame_bytes(page, f, 'image/jpeg', 0.92)
                im = Image.open(io.BytesIO(raw)).convert('RGB').resize((640, 360), Image.Resampling.LANCZOS)
                dr = ImageDraw.Draw(im)
                dr.rectangle([6, 6, 128, 34], fill=(16, 16, 40))
                dr.text((14, 12), f'{ts:.2f}s (f{f})', fill=(255, 240, 190))
                tiles.append(im)
            browser.close()
        cols = 4 if len(tiles) >= 4 else len(tiles)
        rows = math.ceil(len(tiles) / cols)
        sheet = Image.new('RGB', (cols * 640, rows * 360), (10, 10, 24))
        for i, im in enumerate(tiles):
            sheet.paste(im, ((i % cols) * 640, (i // cols) * 360))
        sheet.save(out_path, quality=92)
        print(f'Saved sheet {out_path} ({len(tiles)} tiles, {cols}x{rows})')
        if errors:
            print('Errors:', '\n'.join(errors[:10]))
        else:
            print('Console errors: 0')
    finally:
        httpd.shutdown()


def _render_chunk(args):
    label, port, f0, f1, fps, out_mp4, gl_scale, crf, page_path, extra_qs = args
    os.makedirs(os.path.dirname(os.path.abspath(out_mp4)), exist_ok=True)
    tmp_mp4 = out_mp4 + '.tmp.mp4'
    t0 = time.time()
    cmd = [
        'ffmpeg', '-y', '-loglevel', 'error',
        '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', str(fps), '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', str(crf),
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
        tmp_mp4,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with sync_playwright() as p:
        browser, page, errors = open_page(p, port, page_path=page_path, gl_scale=gl_scale, extra_qs=extra_qs)
        n = f1 - f0
        for i, f in enumerate(range(f0, f1)):
            raw = grab_frame_bytes(page, f, 'image/jpeg', 0.94)
            proc.stdin.write(raw)
            if (i + 1) % 30 == 0 or i + 1 == n:
                dt = time.time() - t0
                rate = (i + 1) / max(dt, 1e-3)
                print(f'  [{label}] {i+1}/{n} (f{f}/{f1-1}) | {rate:.2f} fps | {dt:.1f}s', flush=True)
        browser.close()
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f'ffmpeg {label} exited {rc}')
    os.replace(tmp_mp4, out_mp4)
    return label, out_mp4, time.time() - t0, errors


def cmd_chunk(proj_dir, f0, f1, out_mp4, gl_scale=0.67, crf=17, page_path='/engine3d/index.html', extra_qs=''):
    httpd, port = start_server()
    try:
        lbl = os.path.basename(out_mp4)
        _, path, dt, errors = _render_chunk((lbl, port, int(f0), int(f1), 30, out_mp4, float(gl_scale), int(crf), page_path, extra_qs))
        print(f'Chunk OK: {path} ({os.path.getsize(path)/1e6:.2f} MB) in {dt:.1f}s', flush=True)
        if errors:
            print('Errors:', '\n'.join(errors[:5]))
    finally:
        httpd.shutdown()


def cmd_concat(proj_dir, chunk_paths):
    out_dir = os.path.join(proj_dir, 'out')
    os.makedirs(out_dir, exist_ok=True)
    lst = os.path.join(out_dir, 'concat3d.txt')
    with open(lst, 'w') as fp:
        for p in chunk_paths:
            fp.write(f"file '{os.path.abspath(p)}'\n")
    pic = os.path.join(out_dir, 'picture.mp4')
    subprocess.check_call([
        'ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst,
        '-c', 'copy', '-movflags', '+faststart', pic,
    ])
    print(f'Concat OK: {pic} ({os.path.getsize(pic)/1e6:.2f} MB)', flush=True)


def cmd_video(proj_dir, workers=1, gl_scale=0.67, crf=17, page_path='/engine3d/index.html', extra_qs=''):
    out_dir = os.path.join(proj_dir, 'out')
    parts_dir = os.path.join(out_dir, 'parts3d')
    os.makedirs(parts_dir, exist_ok=True)
    httpd, port = start_server()
    try:
        with sync_playwright() as p:
            browser, page, _ = open_page(p, port, page_path=page_path, gl_scale=gl_scale, extra_qs=extra_qs)
            dur = page.evaluate('() => window.DURATION')
            fps = page.evaluate('() => window.FPS')
            browser.close()
        total = int(round(dur * fps))
        print(f'Rendering {total} frames ({dur:.2f}s @ {fps} fps) with {workers} workers, gl_scale={gl_scale}, crf={crf}', flush=True)
        t0 = time.time()
        chunk = math.ceil(total / workers)
        jobs = []
        for w in range(workers):
            f0 = w * chunk
            f1 = min(total, f0 + chunk)
            if f0 < f1:
                jobs.append((f'w{w}', port, f0, f1, fps, os.path.join(parts_dir, f'p{w}.mp4'), gl_scale, crf, page_path, extra_qs))
        if workers <= 1:
            results = [_render_chunk(jobs[0])]
        else:
            with ProcessPoolExecutor(max_workers=len(jobs)) as ex:
                results = list(ex.map(_render_chunk, jobs))
        results.sort(key=lambda r: r[0])
        cmd_concat(proj_dir, [r[1] for r in results])
        dt = time.time() - t0
        print(f'Total elapsed: {dt:.1f}s ({total/dt:.2f} fps effective)', flush=True)
    finally:
        httpd.shutdown()


if __name__ == '__main__':
    mode = sys.argv[1]
    page_path, do_validate, extra_qs, args = _parse_flags(sys.argv[2:])
    if mode == 'bench':
        cmd_bench(args[0], gl_scale=float(args[1]) if len(args) > 1 else 0.67, page_path=page_path, extra_qs=extra_qs)
    elif mode == 'still':
        cmd_still(args[0], args[1], gl_scale=float(args[2]) if len(args) > 2 else 0.67, page_path=page_path, extra_qs=extra_qs)
    elif mode == 'sheet':
        out = args[0]
        sc = 0.67
        rest = args[1:]
        if rest and rest[0].startswith('--scale='):
            sc = float(rest[0].split('=', 1)[1])
            rest = rest[1:]
        cmd_sheet(out, rest, gl_scale=sc, page_path=page_path, do_validate=do_validate, extra_qs=extra_qs)
    elif mode == 'chunk':
        cmd_chunk(
            args[0], args[1], args[2], args[3],
            gl_scale=float(args[4]) if len(args) > 4 else 0.67,
            crf=int(args[5]) if len(args) > 5 else 17,
            page_path=page_path, extra_qs=extra_qs,
        )
    elif mode == 'concat':
        cmd_concat(args[0], args[1:])
    elif mode == 'video':
        cmd_video(
            args[0],
            workers=int(args[1]) if len(args) > 1 else 1,
            gl_scale=float(args[2]) if len(args) > 2 else 0.67,
            page_path=page_path, extra_qs=extra_qs,
        )
    else:
        print(__doc__)
        sys.exit(2)
