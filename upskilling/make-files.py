#!/usr/bin/env python3
"""Makes files/: what students download for each game, as zips, from the course project's
`Student Files/` (the repo beside this one, or the one in COURSE_REPO). Run it again when
those files change, then build, commit and push. They're public: free art and sound only,
each pack's licence inside, and never an Asset Store pack.

    python3 upskilling/make-files.py
"""
import os, shutil, zipfile
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, 'files')
FROM = os.path.join(os.environ.get('COURSE_REPO', os.path.join(HERE, '..', '..', 'unity-programmer-curriculum-levels')), 'Student Files')
FOLDERS = {'tank-arena-files.zip': ('Level 2 - Tank Arena/Before Chapter 1', 'Tank Arena files'),
           'gate-guard-files.zip': ('Level 3 - Gate Guard/Before Chapter 1', 'Gate Guard files')}
os.makedirs(OUT, exist_ok=True)
for name, (source, top) in FOLDERS.items():
    source = os.path.join(FROM, source)
    with zipfile.ZipFile(os.path.join(OUT, name), 'w', zipfile.ZIP_DEFLATED) as z:
        for root, dirs, files in os.walk(source):
            dirs.sort()
            for f in sorted(files):
                if f == '.DS_Store': continue
                path = os.path.join(root, f)
                with open(path, 'rb') as data: content = data.read()
                assert not content.startswith(b'version https://git-lfs'), path + ': run git lfs pull first'
                info = zipfile.ZipInfo(os.path.join(top, os.path.relpath(path, source)), (2026, 1, 1, 0, 0, 0))
                info.compress_type = zipfile.ZIP_DEFLATED; info.external_attr = 0o644 << 16
                z.writestr(info, content)
shutil.copyfile(os.path.join(FROM, 'Upskilling - Juice Tycoon', 'Juice Tycoon - Start.zip'), os.path.join(OUT, 'juice-tycoon-start.zip'))
shutil.copyfile(os.path.join(FROM, 'Upskilling - Build a World', 'build-a-world.unitypackage'), os.path.join(OUT, 'build-a-world.unitypackage'))
shutil.copyfile(os.path.join(FROM, 'Upskilling - Speed and Android', 'busy-island.unitypackage'), os.path.join(OUT, 'busy-island.unitypackage'))
for f in sorted(os.listdir(OUT)): print(f, round(os.path.getsize(os.path.join(OUT, f)) / 1e6, 1), 'MB')
