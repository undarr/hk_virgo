"""Refresh the committed WOFF2 when copy changes. Run from the project root.
Requires fonttools==4.69.1 and brotli==1.2.1. Vercel only needs the result.
"""
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

src = Path('src')
font = TTFont(src / 'assets/f.ttf', recalcTimestamp=False)
options = subset.Options()
options.name_IDs += [13, 14]
options.layout_features = ['*']
options.recalc_timestamp = False
text = Path('index.html').read_text(encoding='utf-8')
for path in sorted(src.rglob('*')):
    if path.suffix in {'.js', '.jsx', '.css'}:
        text += path.read_text(encoding='utf-8')

chars = set(map(ord, text)) | set(range(32, 127)) | set(range(0xff01, 0xff5f))
expected = chars.intersection(font.getBestCmap())
subsetter = subset.Subsetter(options=options)
subsetter.populate(unicodes=chars)
subsetter.subset(font)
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
font.flavor = 'woff2'
output = src / 'assets/hkvirgo-ming.woff2'
font.save(output)
assert expected <= set(TTFont(output).getBestCmap())
print(len(expected), 'characters,', output.stat().st_size, 'bytes')
