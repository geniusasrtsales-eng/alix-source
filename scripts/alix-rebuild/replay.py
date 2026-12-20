#!/usr/bin/env python3
"""Replay the recorded bundle mutations in a sandbox and compare to the deployed bundle."""
import os, re, shutil, subprocess, sys, hashlib

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
STEPS = os.path.join(os.path.dirname(__file__), 'steps')
SB = '/tmp/rebuild3'

def sh(c, cwd=None, t=40):
    return subprocess.run(['bash', '-c', c], cwd=cwd or SB, capture_output=True, text=True, timeout=t)

BASE = '/tmp/rebuild/alix-patched.js'

def prep():
    shutil.rmtree(SB, ignore_errors=True)
    os.makedirs(SB)
    shutil.copy(BASE, os.path.join(SB, 'index-ALIX.js'))
    os.link(os.path.join(SB, 'index-ALIX.js'), os.path.join(SB, 'alix-patched.js'))
    assets = os.path.join(REPO, 'frontend-deployed/public/assets')
    for f in ['index-CAT.js', 'index-BXDBDGEl.css', 'index-BxDBDGEl.css', 'alix-thumbs.js',
              'alix-features.css', 'alix-features.js', 'create-1vncM6Oe.js',
              'index-DDhFdx2e.css', 'alix-ui.js']:
        p = os.path.join(assets, f)
        if os.path.exists(p):
            shutil.copy(p, os.path.join(SB, f))

def rewrite(src):
    src = src.replace('/tmp/alix-patched.js', 'alix-patched.js')
    src = src.replace('/tmp/alix-pretty.js', 'alix-pretty.js')
    src = src.replace('/home/geraldmariba/alix/frontend-deployed/public/assets/', '')
    src = src.replace('/home/geraldmariba/alix/frontend-deployed/public/', '')
    return src

def run_step(path):
    body = rewrite(open(path).read())
    if 'index-ALIX.js' not in body and 'alix-patched.js' not in body:
        return None
    if path.endswith('.py'):
        try:
            compile(body, path, 'exec')
        except SyntaxError:
            return None
        open(os.path.join(SB, '_step.py'), 'w').write(body)
        return sh('python3 _step.py')
    if re.search(r'wrangler|curl |git |npm i|npx --yes wrangler', body):
        return None
    body = re.sub(r'^(\s*cd\s+\S+\s*(&&|;)\s*)+', '', body, flags=re.M)
    return sh(body)

def main():
    prep()
    fails = []
    for name in sorted(os.listdir(STEPS)):
        if name == '000.sh':
            continue
        p = os.path.join(STEPS, name)
        try:
            r = run_step(p)
        except subprocess.TimeoutExpired:
            fails.append((name, 'timeout')); continue
        if r is None:
            continue
        if r.returncode != 0:
            msg = (r.stdout + r.stderr).strip().splitlines()
            fails.append((name, msg[-1][:120] if msg else f'rc={r.returncode}'))
        # keep the two names aliased to one file
        if os.path.exists(os.path.join(SB, 'index-ALIX.js')) and not os.path.exists(os.path.join(SB, 'alix-patched.js')):
            os.link(os.path.join(SB, 'index-ALIX.js'), os.path.join(SB, 'alix-patched.js'))
    out = os.path.join(SB, 'index-ALIX.js')
    if os.path.exists(out):
        h = hashlib.sha256(open(out, 'rb').read()).hexdigest()
        print('size:', os.path.getsize(out), 'sha256:', h)
    else:
        print('no output bundle produced')
    print('failures:', len(fails))
    for n, m in fails:
        print(' ', n, '|', m)

main()
