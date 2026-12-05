#!/usr/bin/env python3
"""Inline terrain-runtime.js into self-contained HTML deliverables.
Usage: python3 branding/evolution-v1.5/scripts/inline-runtime.py <file.html> [...]
Replaces everything between /* TERRAIN-RUNTIME:BEGIN */ and /* TERRAIN-RUNTIME:END */."""
import re, sys, pathlib
src = (pathlib.Path(__file__).parent / 'terrain-runtime.js').read_text()
pat = re.compile(r'/\* TERRAIN-RUNTIME:BEGIN \*/.*?/\* TERRAIN-RUNTIME:END \*/', re.S)
for f in sys.argv[1:]:
    p = pathlib.Path(f); s = p.read_text()
    n, c = pat.subn(lambda m: src.strip(), s)
    if not c: sys.exit(f'no runtime markers in {f}')
    p.write_text(n); print('inlined →', f)
