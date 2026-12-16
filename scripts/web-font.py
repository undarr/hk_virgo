"""Refresh the committed WOFF2 files when copy changes. Run from the project root.
Requires fonttools==4.69.1 and brotli==1.2.1. Vercel only needs the results.
"""
from pathlib import Path
import argparse
import json

from fontTools import subset
from fontTools.ttLib import TTFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--check', action='store_true', help='Check coverage without rewriting the font')
args = parser.parse_args()
src = Path('src')
original = src / 'assets/f.ttf'
with TTFont(original) as font:
    available = set(font.getBestCmap())
text = Path('index.html').read_text(encoding='utf-8')
for path in sorted(src.rglob('*')):
    if path.suffix in {'.js', '.jsx', '.css', '.html'}:
        text += path.read_text(encoding='utf-8')
    elif path.suffix == '.json':
        # Include street names, even if saved as JSON Unicode escapes.
        text += json.dumps(json.loads(path.read_text(encoding='utf-8')), ensure_ascii=False)

chars = set(map(ord, text + '，。、；：「」『』（）—…·《》？！～')) | set(range(32, 127)) | set(range(0xff01, 0xff5f))
game = chars & available
# Keep current copy and street names in the preload. Split the remaining
# Big5 characters by code point for text input. Ranges match src/index.css.
common = {ord(bytes([hi, lo]).decode('big5'))
          for hi in range(0xa4, 0xc7)
          for lo in (*range(0x40, 0x7f), *range(0xa1, 0xff))}
extra = common - game
if not extra <= available:
    raise SystemExit('The source font is missing Big5 characters')
parts = {'': game}
for start in (0x3000, 0x6000, 0x7000, 0x8000, 0x9000):
    stop = 0x6000 if start == 0x3000 else start + 0x1000
    parts[f'-{start:x}'] = {code for code in extra if start <= code < stop}
assert set.union(*parts.values()) == game | common


def check_coverage(output, expected):
    with TTFont(output) as font:
        coverage = set(font.getBestCmap())
    missing = sorted(expected.difference(coverage))
    if missing:
        raise SystemExit(f'{output.name} missing glyphs: ' + ''.join(map(chr, missing)))
    print(output.name, len(expected), 'characters covered,', output.stat().st_size, 'bytes')


def build(output, expected):
    options = subset.Options()
    options.name_IDs += [13, 14]
    options.layout_features = ['*']
    options.recalc_timestamp = False
    options.hinting = False
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=expected)
    with TTFont(original, recalcTimestamp=False) as font:
        subsetter.subset(font)
        rename(font)
        font.flavor = 'woff2'
        font.save(output)

def rename(font):
    # Respect the reserved family name in the original SIL OFL.
    names = {1: 'HKVIRGO Ming', 3: 'HKVIRGO Ming Web', 4: 'HKVIRGO Ming',
             6: 'HKVIRGOMing', 16: 'HKVIRGO Ming', 25: 'HKVIRGOMing'}
    for entry in font['name'].names:
        if entry.nameID in names:
            entry.string = names[entry.nameID].encode(entry.getEncoding())
        elif entry.nameID >= 256 and 'SourceHanSerif' in entry.toUnicode():
            entry.string = ('HKVIRGOMing-' + str(entry.nameID)).encode(entry.getEncoding())
    if 'CFF2' in font:
        font['CFF2'].cff.fontNames = ['HKVIRGOMing']


for suffix, expected in parts.items():
    output = src / f'assets/hkvirgo-ming{suffix}.woff2'
    if not args.check:
        build(output, expected)
    check_coverage(output, expected)
