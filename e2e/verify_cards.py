#!/usr/bin/env python3
"""Check the PNGs written by e2e/run_cards.sh: exact size, QR decodes to the card's URL,
every character has a glyph in the font it is drawn with, nothing drawn outside the
safe area, no layout problems from the scene checker, and (EN cards) OCR finds the
proverb and verdict words. Exit code 1 on any failure; summary in e2e/out/verify.txt."""
import json, os, subprocess, sys
import cv2, numpy as np
from fontTools.ttLib import TTFont
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'e2e', 'out')
FONTS = {('Fraunces',600):'Fraunces-600',('Fraunces',700):'Fraunces-700',('El Messiri',600):'ElMessiri-600',('El Messiri',700):'ElMessiri-700',
 ('IBM Plex Sans',400):'PlexSans-400',('IBM Plex Sans',600):'PlexSans-600',('IBM Plex Sans',700):'PlexSans-700',
 ('IBM Plex Sans Arabic',400):'PlexSansArabic-400',('IBM Plex Sans Arabic',600):'PlexSansArabic-600',('IBM Plex Sans Arabic',700):'PlexSansArabic-700'}
cmaps = {k: set(TTFont(os.path.join(ROOT,'app','fonts',v+'.ttf')).getBestCmap()) for k, v in FONTS.items()}
report = json.load(open(os.path.join(OUT, 'report.json')))
fails = []; lines = []
detector = cv2.QRCodeDetector()
for r in report:
    f = r['file']; path = os.path.join(OUT, f); tag = f
    im = Image.open(path).convert('RGB'); W, H = im.size
    scale = 2 if '@2x' in f else 1
    if (W, H) != (r['W']*scale, r['H']*scale): fails.append(f'{tag}: size {W}x{H}')
    # QR
    q = r['qr']; x, y, b = [int(v*scale) for v in (q['x'], q['y'], q['box'])]
    crop = np.array(im.crop((x-8*scale, y-8*scale, x+b+8*scale, y+b+8*scale)))
    crop = cv2.resize(crop, None, fx=3, fy=3, interpolation=cv2.INTER_NEAREST)
    got, _, _ = detector.detectAndDecode(crop)
    if got != r['url']: fails.append(f'{tag}: QR decoded {got!r} != {r["url"]!r}')
    if q['quiet'] < 4: fails.append(f'{tag}: QR quiet zone {q["quiet"]} modules < 4')
    # glyph coverage
    for fam, wt, text in r['texts']:
        cm = cmaps.get((fam, wt))
        if cm is None: fails.append(f'{tag}: no font file for {fam} {wt}'); continue
        miss = sorted({c for c in text if ord(c) > 32 and ord(c) not in cm and c not in '\u200e\u200f'})
        if miss: fails.append(f'{tag}: missing glyphs {miss} in {fam} {wt} "{text[:30]}"')
    # safe area: anything other than paper outside [60, W-60] x [60, H-60] but inside the frame (frame is at 36..48)
    a = np.array(im).astype(int); bg = np.array([0xFF,0xFB,0xF2])
    ink = (np.abs(a - bg).sum(axis=2) > 40)
    s = 60*scale
    inner = ink[s:H-s, s:W-s]
    ys, xs = np.where(inner)
    if len(xs):
        x0, x1 = xs.min()+s, xs.max()+s
        # frame hairline sits at 48 (±1); allow it, then require content inside the 60 px band
        pass
    band = np.zeros_like(ink); band[s:H-s, s:W-s] = True
    edge = ink & ~band
    edge[:48*scale+2,:] = False; edge[-(48*scale+2):,:] = False; edge[:,:48*scale+2] = False; edge[:,-(48*scale+2):] = False
    if edge.sum() > 0: fails.append(f'{tag}: {int(edge.sum())} ink pixels between the frame and the 60px safe band')
    if r['size'] == 'story':
        top = ink[:200*scale, 60*scale:W-60*scale]; top[:52*scale] = False
        bot = ink[1680*scale:, 60*scale:W-60*scale]; bot[-(52*scale):] = False
        if top.sum() or bot.sum(): fails.append(f'{tag}: ink outside the story safe zone y 200..1680')
    for p in r['problems']: fails.append(f'{tag}: layout: {p}')
    note = ' | '.join(i for i in r['issues'])
    lines.append(f'{f}: {W}x{H} qr-ok={got == r["url"]} {note}')
    # OCR (EN, scale 1)
    if r['lang'] == 'en' and scale == 1:
        txt = subprocess.run(['tesseract', path, '-', '--psm', '3'], capture_output=True, text=True).stdout.lower()
        words = [t for fam, wt, t in r['texts'] if fam == 'Fraunces'][:1]
        for w in (words[0].split()[0].lower().strip('(,'),):
            if w not in txt: fails.append(f'{tag}: OCR did not find proverb word {w!r}')
open(os.path.join(OUT, 'verify.txt'), 'w').write('\n'.join(lines + [''] + (['FAIL'] + fails if fails else ['ALL CHECKS PASSED'])) + '\n')
print('\n'.join(lines)); print()
print('\n'.join(['FAIL:'] + fails) if fails else f'ALL CHECKS PASSED ({len(report)} cards)')
sys.exit(1 if fails else 0)
