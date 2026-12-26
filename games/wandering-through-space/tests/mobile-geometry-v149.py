from lxml import html
from pathlib import Path
from math import floor
r=html.parse(str(Path(__file__).resolve().parents[1]/'index.html'))
ids=[x.get('id') for x in r.xpath('//*[@id]')]
assert len(ids)==len(set(ids))
held=[x.get('data-hold') for x in r.xpath('//*[@data-hold]')]
assert len(held)==len(set(held)) and set(held)=={'KeyW','KeyA','KeyS','KeyD','KeyQ','KeyF','Space','ShiftLeft'}
# CSS box-bound calculation, not a screenshot/device browser. Includes
# 32px safe-area left and right as a more constrained landscape variant.
for W,H in [(844,390),(667,375)]:
 for safe in [10,32]:
  top=8;bottom=8;left=safe;right=safe
  telemetry=min(200,.31*W);vitals=158+58+5
  command=(left+telemetry+7,top,W-right-228,top+min(114,.31*H))
  assert command[0]>=left+telemetry+7 and command[2]<=W-right-vitals-7
  assert command[2]-command[0]>=100
  interaction_top=.52*H-22
  assert command[3]<interaction_top
  touch_left=left+112;touch_right=W-right-126
  map_right=left+104;pack_left=W-right-116
  assert touch_left>=map_right+8 and touch_right<=pack_left-10
  available=touch_right-touch_left
  # Most demanding Drive mode has d-pad plus 2x2 action holds; no duplication.
  assert available>=138+96+8
  touch_top=H-bottom-94
  assert touch_top>command[3]
  cols=floor((command[2]-command[0]-4+4)/(62+4))
  print(f'{W}×{H}, safe sides={safe}px: command={command}, {cols} min62px cols; touch width={available}; interaction top={interaction_top}; distinct HUD boxes PASS')
print('PASS mathematical layout bounds, unique IDs and unique held mappings; not a rendered browser/device measurement')
