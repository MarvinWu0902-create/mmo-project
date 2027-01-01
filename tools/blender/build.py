"""產生全部素材：python3 tools/blender/build.py [名稱 ...]"""
import importlib
import json
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from forge.glb import Glb  # noqa: E402
from forge.mesh import bake_ao, simplify  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'apps/client/public/assets'


def static(name):
    mod = importlib.import_module('models.' + name)
    a = bake_ao(mod.build().arrays(), **mod.OPTIONS['ao'])
    tris = []
    for i, (ratio, size) in enumerate(zip(mod.OPTIONS["lod"], mod.OPTIONS['size'])):
        b = a if i == 0 else simplify(a, int(len(a['T']) * ratio), size)
        g = Glb()
        g.mesh(name, b)
        g.save(OUT / f'{name}{"" if i == 0 else f"-lod{i}"}.glb')
        tris.append(len(b['T']))
    return tris


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = {'sword': lambda: static('sword'), 'tavern': lambda: static('tavern')}
    try:
        from models import city, people, street, wolf
        jobs['wolf'] = lambda: wolf.export(OUT)
        jobs['street'] = lambda: street.export(OUT)
        jobs['city'] = lambda: city.export(OUT)
        jobs['people'] = lambda: people.export(OUT)
    except ImportError:
        pass
    path = OUT / 'manifest.json'
    info = json.loads(path.read_text()) if path.exists() else {}
    for n in sys.argv[1:] or jobs:
        t = time.time()
        info[n] = jobs[n]()
        print(n, info[n], f'{time.time() - t:.1f}s', flush=True)
    path.write_text(json.dumps(info, ensure_ascii=False, indent=1) + '\n')


if __name__ == '__main__':
    main()
