"""Static CSS/DOM rule/geometry contract, not a rendered browser or hardware."""
from pathlib import Path
import re,sys
from lxml import html
p=Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).resolve().parents[1]); css=(p/'styles-mobile-controls-v149.css').read_text(); htmlroot=html.parse(str(p/'index.html'))
sel=htmlroot.xpath('//*[@id="astra-speed-select"]'); assert len(sel)==1
assert sel[0].attrib['aria-label']=='Astra horizontal game speed multiplier'; assert [x.attrib['value'] for x in sel[0].xpath('option')]==[str(i) for i in range(1,11)]
assert len(htmlroot.xpath('//*[@id="astra-cruise-hold"]'))==1; assert len(htmlroot.xpath('//*[@id="astra-warning-live" and @role="status" and @aria-live="polite"]'))==1
rules=[]
for selector,body in re.findall(r'([^{}]+)\{([^{}]+)\}',css):
 rules.append((selector.strip(),dict((k.strip(),v.strip()) for k,v in re.findall(r'([^;:]+):([^;]+);?',body))))
assert any(k=='#astra-speed-select' and v.get('pointer-events')=='auto' and v.get('min-height')=='44px' and v.get('min-width')=='44px' for k,v in rules)
assert any('#mobile-command-rail #astra-speed-select' in k and v.get('min-height')=='44px' and v.get('min-width')=='44px' for k,v in rules)
# Actual CSS rail width model: min flex-basis values and fixed safe margins.
# Small-screen two rows fit normal and 32px notch insets at 667×375.
def check(w,h,safe):
 narrow=h<=330 and w<=580; left=safe+(162 if narrow else min(200,.31*w)+7); right=safe+(200 if narrow else 228); avail=w-left-right-4; top=8
 if w<=700: widths=[80,74,50,50,50]; heights=[46,44,44,44,44]
 else: widths=[80,74,62,62,62]; heights=[46,44,44,44,44]
 rows=[]; current=[]; used=0
 for width,height in zip(widths,heights):
  if current and used+4+width>avail:rows.append(current);current=[];used=0
  used+=width+(4 if current else 0);current.append((width,height))
 if current:rows.append(current)
 total=sum(max(h for _,h in r) for r in rows)+4*(len(rows)-1)+4; rail_max=98 if narrow else min(114,.31*h)
 assert left>=safe+(162 if narrow else min(200,.31*w)); assert right>=safe+200
 assert top+min(total,rail_max)<h*.52-25,'command rail overlaps center interaction'
 assert total<=rail_max,(w,h,safe,total,rail_max,rows)
 print(f'{w}×{h} safe {safe}px: rail content {avail:.0f}px, {len(rows)} rows, {total:.0f}px within {rail_max:.0f}px; ≥44px native selector.')
for w,h,safe in [(844,390,10),(844,390,32),(667,375,10),(667,375,32),(568,320,10)]:check(w,h,safe)
print('PASS static CSS rule + actual markup + bounded rail geometry; actual browser rendering not verified.')
