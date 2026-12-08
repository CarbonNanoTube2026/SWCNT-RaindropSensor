"""Model 3D sensing pad raindrop sensor (tipe FC-37/YL-83) + coating SWCNT.
Satuan: milimeter, sumbu Z ke atas (sesuai SketchUp).
Keluaran: COLLADA (.dae, impor langsung di SketchUp) dan OBJ+MTL.
"""
import math, os, sys

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

# ---- parameter (perkiraan modul komersial; ganti dengan hasil ukur) ----
BW, BH, BT = 54.0, 40.0, 1.6      # papan FR-4
CU = 0.035                         # tembaga 35 um (+ Ni tipis)
FW, GAP = 1.0, 1.0                 # lebar jari & celah elektroda
NF = 17                            # jumlah jari (selang-seling A/B)
FILM = 0.05                        # tebal film SWCNT DIPERBESAR (nyata ~puluhan nm)

MATS = {
    "FR4":        ((0.10, 0.30, 0.42), 1.0),
    "Cu_Ni":      ((0.80, 0.80, 0.78), 1.0),
    "Tembaga":    ((0.85, 0.50, 0.25), 1.0),
    "SWCNT_film": ((0.10, 0.10, 0.11), 0.60),
    "Header":     ((0.05, 0.05, 0.05), 1.0),
    "Pin_emas":   ((0.95, 0.75, 0.25), 1.0),
    "Air":        ((0.45, 0.75, 1.00), 0.45),
    "Gelas":      ((0.85, 0.92, 1.00), 0.25),
    "Dispersi":   ((0.06, 0.06, 0.07), 0.92),
}

objects = []  # (name, mat, verts, tris)

def box(name, mat, x0, y0, z0, x1, y1, z1, off=(0, 0, 0)):
    ox, oy, oz = off
    v = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
    v = [(a + ox, b + oy, c + oz) for a, b, c in v]
    # 0:(x0,y0,z0) 1:(x1,y0,z0) 2:(x0,y1,z0) 3:(x1,y1,z0) 4..7 same at z1
    t = [(0, 2, 1), (1, 2, 3), (4, 5, 6), (5, 7, 6), (0, 1, 4), (1, 5, 4),
         (2, 6, 3), (3, 6, 7), (0, 4, 2), (2, 4, 6), (1, 3, 5), (3, 7, 5)]
    objects.append((name, mat, v, t))

def cyl(name, mat, cx, cy, z0, z1, r, n=24, off=(0, 0, 0)):
    ox, oy, oz = off
    v, t = [], []
    for i in range(n):
        a = 2 * math.pi * i / n
        v.append((cx + r * math.cos(a) + ox, cy + r * math.sin(a) + oy, z0 + oz))
        v.append((cx + r * math.cos(a) + ox, cy + r * math.sin(a) + oy, z1 + oz))
    b0, b1 = len(v), len(v) + 1
    v += [(cx + ox, cy + oy, z0 + oz), (cx + ox, cy + oy, z1 + oz)]
    for i in range(n):
        j = (i + 1) % n
        a0, a1, c0, c1 = 2 * i, 2 * i + 1, 2 * j, 2 * j + 1
        t += [(a0, c0, a1), (c0, c1, a1), (b0, c0, a0), (b1, a1, c1)]
    objects.append((name, mat, v, t))

def cap(name, mat, cx, cy, z0, r, h, n=32, m=12, off=(0, 0, 0)):
    """Tetes: tudung bola, jari-jari kontak r, tinggi h."""
    ox, oy, oz = off
    R = (r * r + h * h) / (2 * h)
    zc = z0 + h - R
    th_max = math.asin(min(1, r / R)) if h <= R else math.pi - math.asin(r / R)
    v, t = [(cx + ox, cy + oy, z0 + h + oz)], []
    for k in range(1, m + 1):
        th = th_max * k / m
        for i in range(n):
            a = 2 * math.pi * i / n
            v.append((cx + R * math.sin(th) * math.cos(a) + ox,
                      cy + R * math.sin(th) * math.sin(a) + oy,
                      zc + R * math.cos(th) + oz))
    for i in range(n):
        t.append((0, 1 + i, 1 + (i + 1) % n))
    for k in range(m - 1):
        for i in range(n):
            a, b = 1 + k * n + i, 1 + k * n + (i + 1) % n
            c, d = a + n, b + n
            t += [(a, c, b), (b, c, d)]
    base = len(v)
    v.append((cx + ox, cy + oy, z0 + oz))
    rim = 1 + (m - 1) * n
    for i in range(n):
        t.append((base, rim + (i + 1) % n, rim + i))
    objects.append((name, mat, v, t))

def pad_assembly(prefix, off, explode=0.0):
    ex = lambda k: (off[0], off[1], off[2] + k * explode)
    box(prefix + "Papan_FR4_54x40x1.6mm", "FR4", 0, 0, 0, BW, BH, BT, ex(0))
    z0, z1 = BT, BT + CU
    o = ex(1)
    y_start = 3.0
    # bus A (kiri) dan bus B (kanan)
    box(prefix + "Bus_A", "Cu_Ni", 2, y_start, z0, 4, y_start + NF * 2 - 1, z1, o)
    box(prefix + "Bus_B", "Cu_Ni", 49, y_start, z0, 51, y_start + NF * 2 - 1, z1, o)
    for i in range(NF):
        y = y_start + i * (FW + GAP)
        if i % 2 == 0:
            box(f"{prefix}Jari_A{i//2+1:02d}", "Cu_Ni", 4, y, z0, 47, y + FW, z1, o)
        else:
            box(f"{prefix}Jari_B{i//2+1:02d}", "Cu_Ni", 6, y, z0, 49, y + FW, z1, o)
    # jalur ke pad konektor
    box(prefix + "Jalur_A_bawah", "Cu_Ni", 2, 1, z0, 53, 2, z1, o)
    box(prefix + "Jalur_A_naik", "Cu_Ni", 52, 1, z0, 53, 16, z1, o)
    box(prefix + "Jalur_A_kiri", "Cu_Ni", 2, 1, z0, 4, y_start, z1, o)
    box(prefix + "Pad_A", "Tembaga", 51.5, 15, z0, 53.5, 19, z1, o)
    box(prefix + "Jalur_B", "Cu_Ni", 51, 22, z0, 51.5, 24, z1, o)
    box(prefix + "Pad_B", "Tembaga", 51.5, 21, z0, 53.5, 25, z1, o)
    # header 2 pin
    oh = ex(1)
    box(prefix + "Header_2pin", "Header", 51.25, 15.5, z1, 53.75, 24.5, z1 + 2.5, oh)
    for k, yy in enumerate((17.0, 23.0)):
        box(f"{prefix}Pin_{'AB'[k]}", "Pin_emas", 52.2, yy - 0.32, z1 - BT - 3,
            52.84, yy + 0.32, z1 + 8.5, oh)
    # film SWCNT konformal (masker pada area konektor)
    of = ex(2)
    zf = z0 if explode == 0 else z1
    box(prefix + "Film_SWCNT_celah", "SWCNT_film", 1, 0.5, zf + 0.003, 51, 39.5, zf + FILM, of)
    for i in range(NF):
        y = y_start + i * (FW + GAP)
        xa, xb = (4, 47) if i % 2 == 0 else (6, 49)
        box(f"{prefix}Film_SWCNT_jari{i+1:02d}", "SWCNT_film", xa - 0.05, y - 0.05, z1 + 0.003,
            xb + 0.05, y + FW + 0.05, z1 + FILM, of)
    return z1 + FILM

top = pad_assembly("", (0, 0, 0))
# tetes 10 uL menjembatani dua jari (sudut kontak ~ 90 derajat)
r_drop = (3 * 10 / (2 * math.pi)) ** (1 / 3)
cap("Tetes_air_10uL", "Air", 26, 3 + 8 * 2 + 0.5, top, r_drop * 1.15, r_drop * 0.85)
# tampilan eksploded di samping
pad_assembly("X_", (0, 58, 0), explode=10.0)
# gelas kimia dip coating di sisi lain
cyl("Gelas_kimia_dip", "Gelas", -32, 20, 0, 60, 16, n=40)
cyl("Dispersi_SWCNT_SDBS", "Dispersi", -32, 20, 0.5, 42, 15.4, n=40)

# ---------- tulis OBJ ----------
with open(os.path.join(OUT, "sensing_pad_swcnt.mtl"), "w") as f:
    for n, (c, a) in MATS.items():
        f.write(f"newmtl {n}\nKd {c[0]:.3f} {c[1]:.3f} {c[2]:.3f}\nd {a:.2f}\n\n")
with open(os.path.join(OUT, "sensing_pad_swcnt.obj"), "w") as f:
    f.write("# Sensing pad sensor hujan + film SWCNT (mm, Z ke atas)\nmtllib sensing_pad_swcnt.mtl\n")
    base = 1
    for name, mat, v, t in objects:
        f.write(f"o {name}\nusemtl {mat}\n")
        for x, y, z in v:
            f.write(f"v {x:.4f} {y:.4f} {z:.4f}\n")
        for a, b, c in t:
            f.write(f"f {a+base} {b+base} {c+base}\n")
        base += len(v)

# ---------- tulis COLLADA ----------
lib_fx, lib_mat, lib_geo, nodes = [], [], [], []
for n, (c, a) in MATS.items():
    lib_fx.append(f"""<effect id="{n}-fx"><profile_COMMON><technique sid="common"><lambert>
<diffuse><color>{c[0]:.3f} {c[1]:.3f} {c[2]:.3f} 1</color></diffuse>
<transparent opaque="A_ONE"><color>1 1 1 {a:.2f}</color></transparent><transparency><float>1</float></transparency>
</lambert></technique></profile_COMMON></effect>""")
    lib_mat.append(f'<material id="{n}" name="{n}"><instance_effect url="#{n}-fx"/></material>')
for k, (name, mat, v, t) in enumerate(objects):
    gid = f"g{k}"
    pos = " ".join(f"{x:.4f} {y:.4f} {z:.4f}" for x, y, z in v)
    nrm = []
    for a, b, c in t:
        p, q, w = v[a], v[b], v[c]
        u1 = [q[i] - p[i] for i in range(3)]; u2 = [w[i] - p[i] for i in range(3)]
        n_ = [u1[1]*u2[2]-u1[2]*u2[1], u1[2]*u2[0]-u1[0]*u2[2], u1[0]*u2[1]-u1[1]*u2[0]]
        L = math.sqrt(sum(x*x for x in n_)) or 1
        nrm.append(tuple(x / L for x in n_))
    nstr = " ".join(f"{x:.4f} {y:.4f} {z:.4f}" for x, y, z in nrm)
    idx = " ".join(f"{a} {k_} {b} {k_} {c} {k_}" for k_, (a, b, c) in enumerate(t))
    lib_geo.append(f"""<geometry id="{gid}" name="{name}"><mesh>
<source id="{gid}-p"><float_array id="{gid}-pa" count="{len(v)*3}">{pos}</float_array>
<technique_common><accessor source="#{gid}-pa" count="{len(v)}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>
<source id="{gid}-n"><float_array id="{gid}-na" count="{len(t)*3}">{nstr}</float_array>
<technique_common><accessor source="#{gid}-na" count="{len(t)}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>
<vertices id="{gid}-v"><input semantic="POSITION" source="#{gid}-p"/></vertices>
<triangles material="m" count="{len(t)}"><input semantic="VERTEX" source="#{gid}-v" offset="0"/><input semantic="NORMAL" source="#{gid}-n" offset="1"/><p>{idx}</p></triangles>
</mesh></geometry>""")
    nodes.append(f"""<node id="n{k}" name="{name}"><instance_geometry url="#{gid}"><bind_material><technique_common>
<instance_material symbol="m" target="#{mat}"/></technique_common></bind_material></instance_geometry></node>""")

dae = f"""<?xml version="1.0" encoding="utf-8"?>
<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1">
<asset><contributor><authoring_tool>make_model.py</authoring_tool></contributor>
<unit name="millimeter" meter="0.001"/><up_axis>Z_UP</up_axis></asset>
<library_effects>{''.join(lib_fx)}</library_effects>
<library_materials>{''.join(lib_mat)}</library_materials>
<library_geometries>{''.join(lib_geo)}</library_geometries>
<library_visual_scenes><visual_scene id="Scene" name="Scene">{''.join(nodes)}</visual_scene></library_visual_scenes>
<scene><instance_visual_scene url="#Scene"/></scene>
</COLLADA>"""
with open(os.path.join(OUT, "sensing_pad_swcnt.dae"), "w") as f:
    f.write(dae)
print(len(objects), "objek;", "jari-jari tetes", round(r_drop, 2), "mm")
