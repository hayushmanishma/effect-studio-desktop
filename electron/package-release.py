"""Mandatory smoke gate before cross-packaging the staged Windows application."""
import argparse
from pathlib import Path
import shutil
import subprocess
import sys

parser = argparse.ArgumentParser()
parser.add_argument('stage', type=Path)
parser.add_argument('output', type=Path)
parser.add_argument('--runner', nargs='+', default=[])
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
stage, output = args.stage.resolve(), args.output.resolve()
smoke = [sys.executable, str(root / 'electron/smoke.py'), str(stage)]
if args.runner:
    smoke += ['--runner', *args.runner]
subprocess.run(smoke, check=True)
subprocess.run(['bunx', '--yes', '@electron/packager', str(stage), 'VanishCam',
    '--platform=win32', '--arch=x64', '--electron-version=45.7.0',
    f'--out={output}', '--overwrite', '--no-asar'], check=True)
release = output / 'VanishCam-win32-x64'
for directory in list(release.rglob('.github')):
    if directory.is_dir():
        shutil.rmtree(directory)
for directory in list(release.rglob('__pycache__')):
    if directory.is_dir():
        shutil.rmtree(directory)
shutil.copy2(root / 'electron/QUICKSTART.txt', release / 'QUICKSTART.txt')
print(f'Windows application packaged after smoke gate: {release}')