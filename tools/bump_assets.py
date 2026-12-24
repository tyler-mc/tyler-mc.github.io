#!/usr/bin/env python3
"""Refresh the ?v= cache-busting hash on the site's CSS and JS files in every HTML page
(styles.css, script.js, page.js, analytics.js, and the desktop's os.css, os.js, os-data.js, rw.css, plain.css, os-page.css).
A reference without ?v= gets one (Umami's own script.js, on cloud.umami.is, is left alone). Run it after editing or regenerating any of those files:

    python3 tools/build_os.py && python3 tools/build_shell.py && python3 tools/bump_assets.py
"""
import glob
import hashlib
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = ['styles.css', 'script.js', 'page.js', 'os.css', 'os.js', 'os-data.js', 'rw.css', 'plain.css', 'os-page.css', 'analytics.js', 'mascot/atlas.classic.js']

hashes = {}
for name in ASSETS:
    with open(os.path.join(ROOT, name), 'rb') as f:
        hashes[name] = hashlib.md5(f.read()).hexdigest()[:8]

pages = [os.path.join(ROOT, name) for name in ('index.html', 'simple.html', 'press-kit.html', '404.html', 'spin.html')]
pages += sorted(glob.glob(os.path.join(ROOT, 'projects', '*.html')))

# the game's modules import each other by plain names, so their versions go in an import map in index.html
modules = sorted(glob.glob(os.path.join(ROOT, 'game', '**', '*.js'), recursive=True)) + sorted(glob.glob(os.path.join(ROOT, 'mascot', '*.js')))
imports = []
for path in modules:
    rel = os.path.relpath(path, ROOT).replace(os.sep, '/')
    if rel.startswith('game/dev/') or rel in ('game/editor.js', 'mascot/atlas.classic.js'):   # not deployed, or not a module
        continue
    with open(path, 'rb') as f:
        imports.append(f'"/{rel}":"/{rel}?v={hashlib.md5(f.read()).hexdigest()[:8]}"')
import_map = '<!-- importmap:start -->\n  <script type="importmap">{"imports":{\n' + ',\n'.join(imports) + '\n  }}</script>\n  <!-- importmap:end -->'
index = os.path.join(ROOT, 'index.html')
with open(index, encoding='utf-8') as f:
    html = f.read()
updated = re.sub(r'<!-- importmap:start -->.*?<!-- importmap:end -->', lambda m: import_map, html, flags=re.S)
if updated != html:
    with open(index, 'w', encoding='utf-8') as f:
        f.write(updated)

changed = 0
for page in pages:
    with open(page, encoding='utf-8') as f:
        html = f.read()
    updated = html
    for name, digest in hashes.items():
        updated = re.sub(r'(?<=[/"\'])(?<!umami\.is/)' + re.escape(name) + r'(?:\?v=[0-9a-f]{8})?(?=["\'])', f'{name}?v={digest}', updated)
    if updated != html:
        with open(page, 'w', encoding='utf-8') as f:
            f.write(updated)
        changed += 1

print('hashes:', ', '.join(f'{n} {h}' for n, h in hashes.items()))
print(f'updated {changed} of {len(pages)} pages')
