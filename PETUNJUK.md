# Sketsa coating SWCNT pada sensing pad sensor hujan

Sumber: Proposal Penelitian LPPM "Pengembangan Coating SWCNT pada Sensing Pad Raindrop Sensor Module dan Aplikasinya pada Smart Cloth Hanger", ditambah draf artikel revisi 2 (29 Nov 2026) yang mengganti metode ke SWCNT + dip coating.

## Isi folder

| File | Kegunaan |
|---|---|
| `sensing_pad_swcnt.dae` | Model 3D untuk SketchUp: File > Import > pilih COLLADA (*.dae). Satuan mm, sumbu Z ke atas. |
| `sensing_pad_swcnt.obj` + `.mtl` | Model yang sama untuk Blender, Fusion, SketchUp Pro, dll. Simpan kedua file di folder yang sama. |
| `render_iso.png` | Render bergaya SketchUp: pad utuh dengan tetes 10 µL, tampilan terurai (FR-4, elektroda, film SWCNT), dan gelas kimia dispersi. |
| `render_top.png` | Tampak atas pola elektroda interdigitated. |
| `animasi_swcnt_sensor_hujan.mp4` | Video animasi 6 bab (±64 detik, 1280×720). |
| `animasi_swcnt_sensor_hujan.gif` | Versi GIF ringan untuk slide. |
| `animasi/` | Halaman animasi interaktif (buka `index.html` di browser, perlu internet untuk Three.js). |

## Objek di dalam model (nama grup di SketchUp)

- `Papan_FR4_54x40x1.6mm`: substrat FR-4.
- `Bus_A`, `Bus_B`, `Jari_A01..09`, `Jari_B01..08`: elektroda interdigitated Cu/Ni, tebal 35 µm, lebar jari 1 mm, celah 1 mm.
- `Pad_A`, `Pad_B`, `Header_2pin`, `Pin_A`, `Pin_B`: konektor (area ini dimasker saat dip coating).
- `Film_SWCNT_celah`, `Film_SWCNT_jari01..17`: film SWCNT konformal (tebal di model 0,05 mm, DIPERBESAR; tebal nyata sekitar puluhan nm).
- `Tetes_air_10uL`: tetes air yang menjembatani dua jari.
- `X_...`: salinan tampilan terurai (exploded), lapisan dinaikkan 10 mm per tingkat.
- `Gelas_kimia_dip`, `Dispersi_SWCNT_SDBS`: ilustrasi bak dip coating.

## Yang perlu diganti dengan data asli

Draf artikel masih berisi [XX] untuk ukuran pad, lebar jari, celah, tebal film, dan nilai ΔR/R₀. Ukuran di model adalah perkiraan modul FC-37/YL-83. Ubah parameter di bagian atas `make_model.py` lalu jalankan `python3 make_model.py <folder_keluaran>` untuk membuat ulang .dae/.obj.

Kurva R/R₀ di animasi hanya ilustrasi. Proposal (subbab 2.1.3) menyebut R turun karena air menjembatani celah; draf artikel menyerahkan arah dan besar ΔR pada hasil uji.

Catatan: subbab 3.1.1.1 proposal masih menulis "serbuk MWCNT dalam IPA + spray coating", sedangkan judul dan draf artikel memakai SWCNT + dip coating. Gambar ini mengikuti versi SWCNT + dip coating.
