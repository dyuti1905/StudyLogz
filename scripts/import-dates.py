"""Regenerate the offline calendar from a saved public Holidays in India .ics file."""
import json
import re
import sys
from pathlib import Path

if len(sys.argv) != 2:
    raise SystemExit('Usage: python3 scripts/import-dates.py holidays.ics')
calendar = Path(sys.argv[1]).read_text(encoding='utf-8')
if 'X-WR-CALNAME:Holidays in India' not in calendar:
    raise SystemExit('Expected the public Holidays in India feed.')
events = re.findall(r'DTSTART[^:]*:(\d{8}).*?\nSUMMARY:(.*?)\n',calendar,re.S)
events = [[k[:4]+'-'+k[4:6]+'-'+k[6:],v] for k,v in sorted(events) if k[:4]>='2025']
if len(events)<20:
    raise SystemExit('Calendar looks incomplete.')
Path('ui/dates.js').write_text("const builtInHolidays="+json.dumps(events),encoding='utf-8')
print(f'Saved {len(events)} dates.')
