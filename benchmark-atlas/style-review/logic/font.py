"""Subset the local OFL font, including existing gallery glyphs and new audit text."""
from pathlib import Path
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
base=Path(__file__).resolve().parent
old=TTFont(base/'../../collection/ui.otf')
glyphs=set(old.getBestCmap())
for path in [base/'template.html',base/'findings.txt',base/'../02-logic.html',base/'../../collection/gallery-review.html',base/'stages.json',base/'oracles.json']:
    glyphs.update(ord(c) for c in path.read_text() if ord(c)>=128)
font=TTFont(sys.argv[1])
opts=subset.Options()
opts.layout_features=[]
sub=subset.Subsetter(options=opts)
sub.populate(unicodes=glyphs)
sub.subset(font)
font.save(base/'ui.otf')
print('glyphs',len(glyphs),'missing Han',[chr(i) for i in glyphs-set(font.getBestCmap()) if 0x4e00<=i<=0x9fff])
