#!/usr/bin/env python3
"""Membangun ulang data situs dari repo publik achedon12/mlbb (lisensi MIT).

Pakai:
    git clone --depth 1 https://github.com/achedon12/mlbb /tmp/mlbb
    pip install pillow
    python3 -I galurlab/alat/bangun-data.py /tmp/mlbb

Cerita dan tips hero diambil dari catatan-hero.txt (ditulis manual). Hero baru
yang belum punya catatan tetap masuk, hanya tanpa cerita.

Dijalankan otomatis tiap minggu oleh .github/workflows/perbarui-statistik-ml.yml.
"""
import json, re, sys, shutil
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

SUMBER = Path(sys.argv[1]); G = SUMBER / 'src/data/game'
ML = Path(__file__).resolve().parent.parent
RANK = ['all', 'epic', 'legend', 'mythic', 'honor', 'glory']
baca = lambda n: json.loads((G / n).read_text())

def tulis(rel, o):
    f = ML / 'data' / rel; f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(json.dumps(o, ensure_ascii=False, separators=(',', ':')))

# --- merapikan terjemahan: pakai istilah yang muncul di dalam game ----------
ISTILAH = [
    (r'(\d)\s*(?:d|dtk)\b', r'\1 detik'), (r'(\d)\s*unit\b', r'\1 unit'),
    (r'Serangan Dasar', 'Basic Attack'), (r'Kecepatan (?:Per)?[Gg]erakan?|Kecepatan Gerak', 'Movement Speed'),
    (r'Kecepatan Serangan?', 'Attack Speed'), (r'(?:Damage|Kerusakan) (?:Serangan )?Fisik', 'Physical Damage'),
    (r'(?:Damage|Kerusakan) (?:Sihir|Magis|Ajaib)', 'Magic Damage'), (r'(?:Damage|Kerusakan) (?:Sejati|Murni)', 'True Damage'),
    (r'Serangan Fisik', 'Physical Attack'), (r'(?:Kekuatan|Daya) (?:Sihir|Magis|Ajaib)', 'Magic Power'),
    (r'Pertahanan Fisik', 'Physical Defense'), (r'Pertahanan (?:Sihir|Magis|Ajaib)', 'Magic Defense'),
    (r'Pertahanan (?:Hibrid|Hybrid|Hibrida)', 'Hybrid Defense'), (r'Penetrasi Fisik', 'Physical Penetration'),
    (r'Penetrasi (?:Sihir|Magis|Ajaib)', 'Magic Penetration'), (r'Pengurangan Cooldown', 'Cooldown Reduction'),
    (r'(?:Peluang|Tingkat|Kemungkinan) (?:Kritis|Kritikal|Kritik|Crit)', 'Crit Chance'), (r'Damage (?:Kritis|Kritikal|Kritik)', 'Crit Damage'),
    (r'(?:Regen|Regenerasi) (HP|Mana)', r'\1 Regen'), (r'Gaya Hidup Hibrid', 'Hybrid Lifesteal'),
    (r'(?:HP Maks(?:imum|imal)?|Maks HP)\b\.?', 'Max HP'), (r'\bTumpukan\b', 'Stack'), (r'\btumpukan\b', 'stack'),
    (r'\b[Mm]emberi(?:kan)? damage kepada\b', 'mengenai'), (r'\bmembuat pingsan\b', 'memberi stun'), (r'\s{2,}', ' '),
]
def rapi(t):
    if not t: return t
    for a, b in ISTILAH: t = re.sub(a, b, t)
    return re.sub(r'(\d)\(\+', r'\1 (+', t).strip()

antrean = {}
def gambar(jalur, tujuan, lebar):
    s = SUMBER / 'public' / jalur.lstrip('/')
    if not jalur.startswith('/') or not s.is_file(): return False
    d = ML / 'gambar' / tujuan; d.parent.mkdir(parents=True, exist_ok=True)
    antrean[d] = (s, lebar)
    return True

def kompres(x):
    d, (s, lebar) = x
    im = Image.open(s).convert('RGBA'); im.thumbnail((lebar, lebar)); im.save(d, 'WEBP', quality=80, method=4)

for d in ('hero', 'skill', 'item', 'lain'): shutil.rmtree(ML / 'gambar' / d, ignore_errors=True)
shutil.rmtree(ML / 'data/hero', ignore_errors=True)

hero, stat, evo = baca('heroes.json'), baca('statistics.json'), baca('evolution.json')
skill, combo, vis = baca('skills/id.json'), baca('combos/id.json'), baca('visuals.json')
skill_en = baca('skills.json')
item, item_id = baca('items.json'), {i['slug']: i for i in baca('items/id.json')}
patch = baca('patches.json')['list']; patch = patch if isinstance(patch, list) else list(patch.values())
stabil = [p for p in patch if 'Advanced' not in (p.get('title') or '')]

catatan = {}
for b in (Path(__file__).parent / 'catatan-hero.txt').read_text().splitlines():
    if b and b[0] != '#':
        k = b.split('|'); catatan[k[0]] = k[1:]

urut = [h['slug'] for h in hero]; no = {s: i for i, s in enumerate(urut)}
# selisih di atas 15 poin hanya muncul pada pasangan hero yang sangat jarang bertemu, jadi dibuang
rel = lambda l: [[no[x['slug']], x['advantage']] for x in l if x['slug'] in no and abs(x['advantage']) <= 15]
angka = lambda v: float((re.match(r'[\d.]+', str(v or '')) or ['0'])[0])

# item yang sudah dihapus dari game tidak ditampilkan di mana pun
catat = {b.strip() for b in (Path(__file__).parent / 'item-dihapus.txt').read_text().splitlines() if b and b[0] != '#'}
mati = lambda i: i.get('removed') or i['slug'] in catat
dihapus = [i['name'] for i in item if mati(i)]
item = [i for i in item if not mati(i)]
slug_item = {i['name'].lower(): i['slug'] for i in item}
# nama lama -> nama sekarang, misalnya Athena's Shield -> Valkyrie's Shield
f_nama = SUMBER / 'src/data/item-names.json'
KUNO = {a.lower(): slug_item[b.lower()] for a, b in json.loads(f_nama.read_text())['renamed'].items() if b.lower() in slug_item}
asing = set()
def ke_item(n):
    """'Swift Boots - Dire Hit' -> [slug, keterangan sepatu]"""
    m = re.match(r"(?:(\w+ Hunter)'s )?(.+?)\s*(?:-\s*(\w[\w ]*))?$", n)
    berkah, dasar, roam = m.groups()
    k = dasar.lower().strip()
    s = slug_item.get(n.lower()) or slug_item.get(k) or KUNO.get(k)
    return [s, None if n.lower() in slug_item else (berkah or roam)] if s else [None, n]
def build(b):
    i = [ke_item(x) for x in b['items']]; asing.update(n for s, n in i if not s); ada = [x for x in i if x[0]]
    return {'i': ada, 'x': len(i) - len(ada), 'e': b['emblem'], 't': b['talents'], 's': b['spell'], 'w': b.get('winRate'), 'p': b.get('pickRate')}

daftar = []
for h in hero:
    s = h['slug']; c = stat['counters'].get(s, {}); d = stat['teammates'].get(s, {})
    st = {k: angka(v) for k, v in h['stats'].items()}
    gambar(vis['heroes'][s]['icon'], f'hero/{s}.webp', 96)
    gambar(vis['heroes'][s]['portrait'], f'hero/{s}-p.webp', 360)
    r, lawan, kalah, kawan = {}, {}, {}, {}
    for k in RANK:
        x = stat['rankings']['byRank'][k].get(s)
        if x: r[k] = [x['winRate'], x['pickRate'], x['banRate']]
        lawan[k] = rel(c.get(k, {}).get('strong', [])); kalah[k] = rel(c.get(k, {}).get('weak', []))
        kawan[k] = rel(d.get(k, []))
    daftar.append({'s': s, 'n': h['name'], 'r': h['roles'], 'l': h['lanes'], 'd': 'Physical' if h['damageType'].startswith('Ph') else h['damageType'],
        'u': [h['ratings'][k] for k in ('durability', 'offense', 'abilityEffects', 'difficulty')], 'y': h['year'], 'g': h['region'],
        'st': [st.get(k, 0) for k in ('hp1','hp15','physical_atk1','physical_atk15','physical_def1','physical_def15','magic_def1','magic_def15','movement_spd')],
        'k': r, 'nk': {k: round(v['winRate'][-1] - v['winRate'][0], 1) for k, v in evo['trends'].get(s, {}).items()}, 'lwn': lawan, 'klh': kalah, 'kwn': kawan})
    sk = []
    for i, x in enumerate(skill.get(s) or skill_en[s]):
        ik = vis['skills'].get(s, {}).get(x['name']); ada = ik and gambar(ik, f'skill/{Path(ik).name}', 64)
        sk.append({'n': x['name'], 'd': rapi(x['description']), 'cd': x.get('cooldown'), 'ik': Path(ik).name if ada else None})
    cat = catatan.get(s)
    if not cat: print('belum ada catatan:', s)
    tulis(f'hero/{s}.json', {'c': cat, 'sk': sk,
        'b': {ln: {k: [y for y in map(build, v) if not y.pop('x')] for k, v in x.items()} for ln, x in stat['builds'].get(s, {}).items()},
        'pg': {ln: {k: build(v) for k, v in x.items()} for ln, x in stat['guides'].get(s, {}).items()},
        'cb': [{'t': x['type'], 'l': [y['name'] or 'Basic Attack' for y in x['skills']]} for x in combo.get(s, [])],
        'du': {k: [x['winRate'] for x in v] for k, v in evo['duration'].get(s, {}).items()},
        'tr': {k: {'m': v['start'], 'w': v['winRate'], 'b': v['banRate'], 'p': v['pickRate']} for k, v in evo['trends'].get(s, {}).items()}})

tulis('inti.json', {'diukur': stat['rankings']['measuredAt'][:10], 'patch': stabil[0]['version'], 'hero': daftar})

its = []
for i in item:
    t = item_id.get(i['slug'], i); p = vis['items'].get(i['slug'])
    if p: gambar(p, f"item/{i['slug']}.webp", 72)
    its.append({'s': i['slug'], 'n': i['name'], 'c': i['category'], 'h': i['price'] or 0, 'b': i['bonus'], 'u': i['unique'],
        'p': rapi(t.get('passive')), 'a': rapi(t.get('active')), 'r': i['recipe'] or []})
tulis('item.json', its)
for k in ('emblems', 'spells', 'talents'):
    for n, p in vis[k].items(): gambar(p, f"lain/{'spell-' if k == 'spells' else ''}{n}.webp", 64)
for n in ('exp', 'gold', 'jungle', 'mid', 'roam'): gambar(f'/visuels/lanes/{n}.webp', f'lain/lane-{n}.webp', 64)
with ThreadPoolExecutor(4) as kolam: list(kolam.map(kompres, antrean.items()))
print('item dihapus dari game:', ', '.join(dihapus) or '-'); print('nama item di build yang tidak ada di toko:', ', '.join(sorted(asing)) or '-')
print(len(daftar), 'hero,', len(its), 'item, diukur', stat['rankings']['measuredAt'][:10], 'patch', stabil[0]['version'])
