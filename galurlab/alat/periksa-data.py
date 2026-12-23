#!/usr/bin/env python3
"""Memeriksa data hasil bangun-data.py sebelum diterbitkan. Keluar dengan kode 1 kalau ada yang janggal.

Pakai: python3 -I galurlab/alat/periksa-data.py [inti.json lama]
"""
import json, re, sys
from pathlib import Path

ML = Path(__file__).resolve().parent.parent
RANK = ['all', 'epic', 'legend', 'mythic', 'honor', 'glory']
ROLE = {'Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'}; LANE = {'Exp', 'Gold', 'Mid', 'Jungle', 'Roam'}
salah = []
def cek(ok, pesan):
    if not ok: salah.append(pesan)
slug = lambda s: isinstance(s, str) and re.fullmatch(r'[a-z0-9-]+', s) is not None
angka = lambda v, a, b: isinstance(v, (int, float)) and not isinstance(v, bool) and a <= v <= b
baca = lambda f: json.loads(Path(f).read_text())

inti, item = baca(ML / 'data/inti.json'), baca(ML / 'data/item.json')
H = inti['hero']; lama = baca(sys.argv[1]) if len(sys.argv) > 1 else inti
cek(re.fullmatch(r'\d{4}-\d\d-\d\d', inti['diukur']), 'tanggal ukur tidak wajar')
cek(re.fullmatch(r'[\d.]+[a-z]?', inti['patch']), 'nomor patch tidak wajar')
cek(inti['diukur'] >= lama['diukur'], f"data mundur: {lama['diukur']} -> {inti['diukur']}")
hilang = {h['s'] for h in lama['hero']} - {h['s'] for h in H}
cek(not hilang, f'hero hilang: {sorted(hilang)}')
cek(len({h['s'] for h in H}) == len(H), 'slug hero dobel')
cek(len(item) >= 90, f'item hanya {len(item)}')
for i in item: cek(slug(i['s']) and angka(i['h'], 0, 9999) and set(i['c'].split()) and '<' not in i['c'], f"item janggal: {i['s']}")

SLUG_ITEM = {i['s'] for i in item}

for h in H:
    s = h['s']
    if not slug(s): salah.append(f'slug hero janggal: {s!r}'); continue
    cek(h['r'] and set(h['r']) <= ROLE and h['l'] and set(h['l']) <= LANE, f'{s}: role atau lane tidak dikenal')
    cek(h['d'] in ('Physical', 'Magic', 'Mixed'), f'{s}: jenis damage tidak dikenal')
    cek(len(h['u']) == 4 and all(v is None or angka(v, 0, 10) for v in h['u']) and len(h['st']) == 9 and all(angka(v, 0, 1e5) for v in h['st']), f'{s}: stat dasar janggal')
    cek(angka(h['st'][1], 2000, 20000), f'{s}: HP level 15 janggal')
    for k, v in h['k'].items(): cek(k in RANK and len(v) == 3 and all(angka(x, 0, 100) for x in v), f'{s}: angka rank {k} janggal')
    for g in ('lwn', 'klh', 'kwn'):
        for k in RANK: cek(all(isinstance(i, int) and 0 <= i < len(H) and angka(v, -15, 15) for i, v in h[g][k]), f'{s}: relasi {g} {k} janggal')
    for x in (f'{s}.webp', f'{s}-p.webp'): cek((ML / 'gambar/hero' / x).is_file(), f'{s}: gambar {x} tidak ada')
    f = ML / f'data/hero/{s}.json'
    if not f.is_file(): salah.append(f'{s}: berkas detail tidak ada'); continue
    d = baca(f)
    cek(d['sk'], f'{s}: tidak ada skill'); cek(set(d['b']) <= LANE, f'{s}: lane build tidak dikenal')
    for x in d['sk']: cek(all(angka(v, 0, 1000) for v in x['cd'] or []), f'{s}: cooldown janggal')
    for ln in d['b'].values():
        for daftar in ln.values():
            for b in daftar: cek(angka(b['w'], 0, 100) and angka(b['p'], 0, 100) and b['i'], f'{s}: build janggal')
    for v in [b for x in d['b'].values() for y in x.values() for b in y] + [b for x in d['pg'].values() for b in x.values()]:
        cek(all(k in SLUG_ITEM for k, _ in v['i']), f"{s}: build memuat item yang tidak ada di game: {v['i']}")
    for v in d['du'].values(): cek(all(angka(x, 0, 100) for x in v), f'{s}: win rate per durasi janggal')

for k in RANK:
    ada = [h['k'][k] for h in H if k in h['k']]
    cek(len(ada) >= len(H) * .95, f'rank {k}: hanya {len(ada)} hero punya angka')
    cek(abs(sum(v[1] for v in ada) - 100) < 5, f'rank {k}: total pick rate {sum(v[1] for v in ada):.1f}, seharusnya sekitar 100')
tanpa = sum(1 for h in H if not baca(ML / f"data/hero/{h['s']}.json")['b']) if not salah else 0
cek(tanpa <= len(H) * .05, f'{tanpa} hero tanpa build')

if salah:
    print(f'GAGAL, {len(salah)} masalah:', *salah[:30], sep='\n- '); sys.exit(1)
print(f"Lolos: {len(H)} hero, {len(item)} item, diukur {inti['diukur']}, patch {inti['patch']}")
