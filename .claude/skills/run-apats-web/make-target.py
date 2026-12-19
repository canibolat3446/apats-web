#!/usr/bin/env python3
"""Synthetic target photo for driving the Analiz flow: concentric rings + 3 grey "bullet holes".
Usage: python3 make-target.py [out.png]   (default /tmp/hedef.png)
Canvas coords for the driver (image is 800x1000, the app keeps it 1:1):
  calibration: 400 500 (center), 100 200 (black top-left), 700 200 (black top-right)
  holes:       385 480, 420 510, 395 530
The current detectors do not recognise this image (mark by hand). A stronger detector (apats-web PR #9)
found all six points itself - if #msg says "otomatik bulundu", `click #rs` before marking by hand."""
import sys
from PIL import Image, ImageDraw
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/hedef.png'
im = Image.new('RGB', (800, 1000), 'white'); d = ImageDraw.Draw(im)
for r, c in [(300, 'black'), (220, 'white'), (140, 'black'), (60, 'white')]:
    d.ellipse([400 - r, 500 - r, 400 + r, 500 + r], fill=c)
for x, y in [(385, 480), (420, 510), (395, 530)]:
    d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=(90, 90, 90))
im.save(out); print(out)
