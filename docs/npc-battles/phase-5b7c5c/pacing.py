"""Summarize DOM timing markers captured by the two uninterrupted browser journeys."""
import json
import sys
from pathlib import Path

for line in Path(sys.argv[1]).read_text(encoding='utf8').splitlines():
    if not line.startswith(('Combined [[', 'Learned [[')):
        continue
    name, raw = line.split(' ', 1)
    rows = json.loads(raw)
    banners = []
    scoring = 0
    first = end = None
    for (t, stage, owner, frame, seq), nxt in zip(rows, rows[1:]):
        if stage == 'banner':
            if first is None:
                first = t
            if not banners or banners[-1][1] != seq:
                banners.append([0, seq])
            banners[-1][0] += nxt[0] - t
        if stage == 'live' and frame:
            scoring += nxt[0] - t
        if stage in ('impact','reaction') and end is None:
            end = t
    start = rows[0][0]
    print(name, 'ms from interjection', round(rows[-1][0]-start),
          'entry', round(first-start), 'banners', [round(b[0]) for b in banners],
          'action frames', round(scoring), 'finish', round(rows[-1][0]-end))
