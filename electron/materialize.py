"""Stage offline assets and the embedded Windows Python runtime, never secrets."""
import concurrent.futures
import json
from pathlib import Path
import shutil
import subprocess
import sys
import urllib.request
import zipfile

root = Path(__file__).resolve().parents[1]
stage = Path(sys.argv[1]).resolve()
origin = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8080'
for name in ('main.cjs', 'preload.cjs', 'validation.cjs', 'package.json'):
    shutil.copy2(root / 'electron' / name, stage / name)
shutil.copytree(root / 'native', stage / 'native', ignore=shutil.ignore_patterns('__pycache__', 'test_*', 'render_samples.py'), dirs_exist_ok=True)

native_paths = {
    'selfie_segmenter_landscape.tflite': 'models/selfie_segmenter_landscape.tflite',
    'gesture_recognizer.task': 'models/gesture_recognizer.task',
    'blaze_face_short_range.tflite': 'models/blaze_face_short_range.tflite',
    'hand_landmarker.task': 'hand_landmarker.task',
    'substitution_log.png': 'assets/substitution_log.png',
    'itachi_crow_sheet.png': 'assets/itachi_crow_sheet.png',
    'sharingan.png': 'assets/sharingan.png',
    'vanish.MP3': 'assets/vanish.MP3',
    'teleport.MP3': 'assets/teleport.MP3',
}
def materialize(pointer):
    data = json.loads(pointer.read_text())
    url = data['url']
    if not url.startswith('/__l5e/assets-v1/') or '..' in url:
        raise ValueError('Unexpected asset path')
    destination = stage / 'dist' / url.lstrip('/')
    destination.parent.mkdir(parents=True, exist_ok=True)
    if not destination.exists() or destination.stat().st_size != data['size']:
        # Prefer the real file committed next to its pointer, so packaging works
        # in any project without access to this one's asset storage.
        bundled = root / 'src/assets' / pointer.name.removesuffix('.asset.json')
        if bundled.is_file() and bundled.stat().st_size == data['size']:
            shutil.copy2(bundled, destination)
        else:
            subprocess.run(['lovable-assets', 'get', '--file', str(pointer), '--output', str(destination), '--overwrite'], check=True, capture_output=True)
    if destination.stat().st_size != data['size']:
        raise ValueError(f'Incomplete asset: {pointer.name}')
    target = native_paths.get(pointer.name.removesuffix('.asset.json'))
    if target:
        local = stage / 'native' / target
        local.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(destination, local)
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(materialize, (root / 'src/assets').glob('*.asset.json')))
python = stage / 'python'
python.mkdir(exist_ok=True)
archive = stage.parent / 'python-3.12.10-embed-amd64.zip'
urllib.request.urlretrieve('https://www.python.org/ftp/python/3.12.10/python-3.12.10-embed-amd64.zip', archive)
with zipfile.ZipFile(archive) as z:
    z.extractall(python)
site = python / 'Lib/site-packages'
site.mkdir(parents=True, exist_ok=True)
for wheel in Path('/tmp/vanish-wheels').glob('*.whl'):
    with zipfile.ZipFile(wheel) as z:
        z.extractall(site)
(python / 'python312._pth').write_text('python312.zip\n.\nLib/site-packages\n../native\nimport site\n')
for target in native_paths.values():
    if not (stage / 'native' / target).is_file():
        raise ValueError(f'Missing native resource: {target}')
print('Offline assets and Windows Python staged successfully.')
