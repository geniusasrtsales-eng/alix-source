#!/usr/bin/env python3
"""Extract every recorded command that touches the ALIX bundle, in order."""
import json, os, re

LOG = os.path.expanduser('~/.config/manicode/projects/geraldmariba/chats/2026-11-20T07-04-32.435Z/log.jsonl')
OUT = os.path.join(os.path.dirname(__file__), 'steps')
os.makedirs(OUT, exist_ok=True)

cmds = []
for line in open(LOG, encoding='utf-8', errors='replace'):
    try: obj = json.loads(line)
    except Exception: continue
    stack = [obj]
    while stack:
        cur = stack.pop()
        if isinstance(cur, dict):
            if cur.get('toolName') == 'run_terminal_command':
                c = (cur.get('input') or {}).get('command') or ''
                if re.search(r'alix-prett|alix-patched|index-ALIX|alix-features\.(css|js)', c):
                    if c not in cmds:
                        cmds.append(c)
            stack.extend(cur.values())
        elif isinstance(cur, list):
            stack.extend(cur)

WRITE = re.compile(r"open\([^)]*['\"](?:w|a)['\"]|writeFileSync|writeFile\(|sed -i|cat >>|cat >|>\s*[^\s|&;]*\.(?:js|css)|cp\s+\S+\s+\S*(?:index-|alix-)")

kept = 0
for i, c in enumerate(cmds):
    body = c
    m = re.search(r"<<'?(PY|PYEOF|EOF|CSSEOF|JS)'?\n(.*?)\n(?:PY|PYEOF|EOF|CSSEOF|JS)\b", c, re.S)
    if m: body = m.group(2)
    if not WRITE.search(body) and not WRITE.search(c):
        continue
    ext = 'py' if m and m.group(1) in ('PY', 'PYEOF', 'EOF') else 'sh'
    open(os.path.join(OUT, f"{i:03d}.{ext}"), 'w').write(body)
    kept += 1
print(f"bundle-touching commands: {len(cmds)}  mutations kept: {kept}")
