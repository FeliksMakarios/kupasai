"""Regenerate lessons without retraining datasets. Run from any directory."""
from pathlib import Path
import subprocess
import sys

if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    for task in ('build_new_lessons', 'build_lessons', 'build_catalog', 'build_topic_previews', 'build_seo'):
        args = ['--missing'] if task == 'build_topic_previews' else []
        subprocess.run([sys.executable, str(root/'scripts'/f'{task}.py'), *args], cwd=root, check=True)
