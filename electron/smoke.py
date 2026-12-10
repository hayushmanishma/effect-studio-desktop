"""Run against staged embedded Windows Python before creating a release ZIP."""
import argparse
from pathlib import Path
import subprocess
import json
import sys

parser = argparse.ArgumentParser()
parser.add_argument('stage', type=Path)
parser.add_argument('--runner', nargs='+', default=[])
args = parser.parse_args()
stage = args.stage.resolve()
result = subprocess.run([*args.runner, str(stage / 'python/python.exe'), '-c',
    "import worker; from mediapipe.tasks.python import vision; print('VANISHCAM_WORKER_IMPORT_OK', file=worker.PROTOCOL)"],
    cwd=stage, capture_output=True, text=True, timeout=120)
if result.returncode or 'VANISHCAM_WORKER_IMPORT_OK' not in result.stdout:
    print(result.stdout[-2000:], result.stderr[-4000:], file=sys.stderr)
    raise SystemExit('Bundled Windows worker import failed; do not ship this package.')
html = (stage / 'dist/index.html').read_text()
import re
styles = re.findall(r'href="([^"]+\.css)"', html)
if not styles:
    raise SystemExit('Packaged CSS link is missing.')
for style in styles:
    css = (stage / 'dist' / style.lstrip('/')).read_text()
    if '.workspace-shell' not in css or '.preview-frame' not in css:
        raise SystemExit('Workspace styling is missing from the packaged CSS.')
(stage / 'SMOKE-RESULT.json').write_text(json.dumps({'workerImport': 'passed', 'packagedCss': 'passed',
    'runtime': 'Wine compatibility environment' if args.runner else 'Windows',
    'physicalCameraAndCalls': 'not tested'}, indent=2))
print('Bundled Windows worker import and packaged CSS passed.')
