#!/usr/bin/env python3
# Bygger data/efda fra European Forest Disturbance Atlas (EFDA, Zenodo, CC BY 4.0). Se verktoy/efda.md.
# Bruk: python3 verktoy/efda-bygg.py <zenodo-post-id> <arbeidsmappe>   (krever numpy, tifffile, imagecodecs)
# Leser bare disturbance_agent_norway_*.tif fra Norway.zip (HTTP-range, ca. 80 MB), ikke hele arkivet (3,3 GB).
import sys, os, struct, zlib, gzip, json, subprocess, glob
import numpy as np, tifffile

post, mappe = sys.argv[1], sys.argv[2]; os.makedirs(mappe, exist_ok=True)
ROT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); UT = os.path.join(ROT, 'data', 'efda')
info = json.loads(subprocess.run(['curl', '-sL', f'https://zenodo.org/api/records/{post}'], capture_output=True, check=True).stdout)
fil = next(f for f in info['files'] if f['key'].lower() == 'norway.zip'); U = fil['links']['self']; SZ = fil['size']
hent = lambda a, b: subprocess.run(['curl', '-sL', '-r', f'{a}-{b}', U], capture_output=True, check=True).stdout

# 1) Innholdsfortegnelsen i zip-arkivet (zip64) og agentlaget (ett bånd per år: 1 vind/barkbiller, 2 brann, 3 hogst).
d = hent(SZ - 65536, SZ - 1); base = SZ - 65536; j = d.rfind(b'PK\x06\x06')
n = struct.unpack('<Q', d[j + 32:j + 40])[0]; cdoff = struct.unpack('<Q', d[j + 48:j + 56])[0]; p = cdoff - base; filer = {}
for _ in range(n):
    csz, usz = struct.unpack('<II', d[p + 20:p + 28]); fl, el, cl = struct.unpack('<HHH', d[p + 28:p + 34]); off, = struct.unpack('<I', d[p + 42:p + 46])
    navn = d[p + 46:p + 46 + fl].decode(); ex = d[p + 46 + fl:p + 46 + fl + el]; q = 0; v = []
    while q < len(ex):
        hid, hl = struct.unpack('<HH', ex[q:q + 4])
        if hid == 1: v = list(struct.unpack('<' + 'Q' * (hl // 8), ex[q + 4:q + 4 + hl]))
        q += 4 + hl
    if usz == 0xffffffff: v.pop(0)
    if csz == 0xffffffff: csz = v.pop(0)
    if off == 0xffffffff: off = v.pop(0)
    filer[navn] = (off, csz); p += 46 + fl + el + cl
navn = next(k for k in filer if k.startswith('disturbance_agent_norway')); off, csz = filer[navn]
h = hent(off, off + 300); fl, el = struct.unpack('<HH', h[26:30]); start = off + 30 + fl + el
tif = os.path.join(mappe, navn)
if not os.path.exists(tif):
    pr = subprocess.Popen(['curl', '-sL', '-r', f'{start}-{start + csz - 1}', U], stdout=subprocess.PIPE); dz = zlib.decompressobj(-15)
    with open(tif, 'wb') as ut:
        while (b := pr.stdout.read(1 << 20)): ut.write(dz.decompress(b))
        ut.write(dz.flush())

# 2) Per piksel: siste skade av vind/barkbiller eller brann, og om det ble hogd senere. Blokker på 2048 × 2048 piksler.
t = tifffile.TiffFile(tif); pg = t.pages[0]; f = open(tif, 'rb'); B, H, W = pg.shape; T = pg.tilewidth; K = 2048 // T
tx = (W + T - 1) // T; ty = (H + T - 1) // T; per = tx * ty; fra = 1985
assert pg.tags['ModelPixelScaleTag'].value[0] == 30 and T * K == 2048
x0, y0 = pg.tags['ModelTiepointTag'].value[3:5]
os.makedirs(UT, exist_ok=True)
for g in glob.glob(os.path.join(UT, '*.bin')): os.remove(g)
blokker = []
for bj in range((ty + K - 1) // K):
    for bi in range((tx + K - 1) // K):
        blokk = np.zeros((2048, 2048), np.uint8); noe = False
        for jj in range(K):
            for ii in range(K):
                i, j = bi * K + ii, bj * K + jj
                if i >= tx or j >= ty: continue
                st = np.full((B, T, T), 255, np.uint8)
                for b in range(B):
                    k = b * per + j * tx + i
                    if pg.databytecounts[k]: f.seek(pg.dataoffsets[k]); st[b] = pg.decode(f.read(pg.databytecounts[k]), k)[0].reshape(T, T)
                ok = (st == 1) | (st == 2)
                if not ok.any(): continue
                idx = np.where(ok, np.arange(B)[:, None, None], -1).max(0); m = idx >= 0
                ag = np.take_along_axis(st, np.clip(idx, 0, None)[None], 0)[0]
                senere = ((st == 3) & (np.arange(B)[:, None, None] > idx[None])).any(0)
                v = np.zeros((T, T), np.uint8)
                v[m] = (idx[m] + fra - 1984).astype(np.uint8) | np.where(ag[m] == 2, 64, 0).astype(np.uint8) | np.where(senere[m], 128, 0).astype(np.uint8)
                blokk[jj * T:(jj + 1) * T, ii * T:(ii + 1) * T] = v; noe = True
        if noe:
            open(os.path.join(UT, f'{bi}_{bj}.bin'), 'wb').write(gzip.compress(blokk.tobytes(), 9, mtime=0)); blokker.append(f'{bi}_{bj}')
    print('rad', bj, len(blokker), flush=True)
meta = {'navn': 'European Forest Disturbance Atlas', 'versjon': str(info['metadata']['version']).rstrip('.'), 'doi': info['doi'], 'konseptDoi': info.get('conceptdoi'), 'lisens': 'CC BY 4.0',
        'opphav': 'Viana-Soto, A. & Senf, C. (2025), Earth System Science Data 17, 2373–2404; Viana-Soto et al. (2026), Remote Sensing of Environment 347, 115670',
        'land': 'Norge', 'epsg': 3035, 'x0': x0, 'y0': y0, 'piksel': 30, 'blokk': 2048, 'fraAar': fra, 'tilAar': fra + B - 1,
        'koding': 'uint8 per piksel: 0 = ingen; bit 0–5 = år − 1984 for siste skade av vind/barkbiller eller brann; bit 6 = brann (ellers vind/barkbiller); bit 7 = hogd senere',
        'blokker': blokker}
json.dump(meta, open(os.path.join(UT, 'meta.json'), 'w'), ensure_ascii=False, indent=1)
print('ferdig:', len(blokker), 'blokker', meta['versjon'])
