# Rencana deploy: getunfoldia.com/whatif

Ditulis 3 Des 2026. Belum ada yang dideploy. Semua yang menyentuh domain atau secret menunggu persetujuan Bryan.

## Yang sudah ada (diperiksa langsung)

| Hal | Kondisi |
|---|---|
| getunfoldia.com | GitHub Pages, repo `bryan273/unfoldia-site` (publik, branch main, file `CNAME`). Statis: tidak bisa menjalankan Flask. |
| Akses saya | `gh` login sebagai `bryan273`: bisa push repo, buat repo, set secret, jalankan workflow, atur Pages. |
| Supabase | Proyek Unfoldia (ref `wzdkroxbfrlqijbeiwpk`) dengan Edge Functions. Secret diisi lewat GitHub Secrets lalu workflow `set-supabase-secrets.yml` (nilai tidak pernah tercetak). Saya tidak bisa membaca nilai secret, tapi bisa menjalankan workflow yang memakainya. |
| Cloudflare | Domain di Cloudflare (Turnstile, Email Routing). Saya tidak punya token API-nya. |
| App What If? | Flask stateless, tanpa DB. Sesi disimpan di browser. Butuh: RKAPI_KEY, DEEPSEEK_KEY, ZHIHU_ACCESS_SECRET. |

## Arsitektur yang diusulkan

```
Browser -> getunfoldia.com/whatif/   (statis, GitHub Pages, folder whatif/ di unfoldia-site)
        -> API What If?               (backend, lihat opsi di bawah)
              -> RKAPI / DeepSeek     (LLM)
              -> developer.zhihu.com  (zhihu_search, pakai Access Secret)
              -> Supabase (opsional)  (cache hasil Zhihu, jumlah pemakaian, link berbagi)
```

Frontend hanya perlu satu perubahan kecil: alamat API jadi variabel (`window.WHATIF_API`) dan Flask menambah CORS untuk `https://getunfoldia.com`.

## Pilihan backend

| | A. Flask di Render | B. Supabase Edge Function | C. Cloud Run (GCP) |
|---|---|---|---|
| Kode | Sama persis dengan yang sudah diuji | Port Python ke TypeScript (agen, validasi). Risiko regresi, tes ulang penuh | Sama persis |
| Biaya | Gratis. Tidur setelah 15 menit, bisa dijaga dengan ping tiap 10 menit | Gratis di tier yang ada | Gratis dalam kuota, perlu billing aktif |
| Kecepatan bangun | ~50 detik saat tidur, kecuali dijaga ping | Instan | 2-5 detik |
| Yang kamu lakukan | Buat akun Render, sambungkan repo GitHub | Persetujuan menyentuh proyek Supabase produksi | Aktifkan billing di proyek `unfoldia` |
| Risiko | Layanan gratis, tidak ada jaminan uptime | Menyentuh infrastruktur produksi Unfoldia; deploy memakai workflow `main` yang auto-deploy | Perlu kartu |
| Database | Terpisah, tambah Supabase lewat REST | Sudah ada, pakai skema `whatif` terpisah | Terpisah |

**Rekomendasi: A sekarang.** Paling cepat, kode yang sama yang sudah lulus 17 tes dan browser e2e. Pindah ke B nanti kalau mau semuanya di satu tempat. Alasan tidak langsung B: porting 600+ baris logika agen dalam satu malam menambah risiko bug tepat sebelum pengumpulan (5 sampai 7 Des), dan sentuhan ke proyek produksi Unfoldia sebaiknya tidak dilakukan tanpa kamu mengawasi.

## Soal akses dari Tiongkok

Juri kemungkinan membuka dari Tiongkok. GitHub Pages dan Render (AS) biasanya terbuka tapi bisa lambat atau putus-putus. Penyelenggara menyarankan CloudBase (Tencent) yang ramah Tiongkok. Kalau keandalan dari Tiongkok lebih penting daripada kemudahan, pertimbangkan menaruh salinan di CloudBase (butuh akun Tencent). Saya belum bisa mengukur ini dari sini.

## Database (kalau dipakai)

Bukan kebutuhan wajib. Gunanya: (1) cache hasil pencarian Zhihu lintas instance supaya kuota 5000/hari tidak habis, (2) hitungan pemakaian untuk membatasi biaya LLM, (3) link berbagi hasil blueprint. Kalau dipakai: proyek Supabase baru yang terpisah (gratis) lebih aman daripada mencampur ke produksi Unfoldia. Tabel: `cache(query, items, fetched_at)`, `usage(day, n)`, `shares(id, payload, created_at)` dengan RLS aktif.

## Langkah, siapa yang mengerjakan

| # | Langkah | Siapa | Butuh persetujuan? |
|---|---|---|---|
| 1 | Access Secret Zhihu di `.env` | Bryan | - |
| 2 | Buat repo privat `bryan273/zhihu-what-if`, push kode (tanpa `.env`) | Saya | Ya, sebelum push |
| 3 | Buat akun Render dan hubungkan repo, isi env: RKAPI_KEY, DEEPSEEK_KEY, ZHIHU_ACCESS_SECRET | Bryan (isi secret sendiri) | - |
| 4 | Tambah CORS dan `WHATIF_API`, build frontend ke `unfoldia-site/whatif/` | Saya | - |
| 5 | Push ke `unfoldia-site` (sudah auto-deploy ke getunfoldia.com) | Saya | **Ya**, ini domain produksi |
| 6 | Tes dari luar: health, satu alur penuh, bahasa 3x, ukur dari jaringan lain | Saya | - |
| 7 | Pasang ping 10 menit (UptimeRobot) agar tidak tidur | Bryan | - |
| 8 | Isi link demo di post, 产品说明计划书, dan form pengumpulan | Bryan | - |

## Batas biaya dan keamanan

- Key LLM yang dipakai adalah key perusahaan. Batas yang sudah ada: 80 request per IP per jam, 4000 per hari. Sebelum publik, putuskan: tetap key perusahaan, atau key khusus dengan batas dolar.
- Access Secret Zhihu hanya di server, tidak pernah ke browser, log, atau screenshot (syarat resmi pengumpulan).
- Kuota Zhihu per akun per hari: cache 6 jam dan anggaran harian 3000 sudah ada di kode.
- Opsional: Turnstile (sudah ada di akun Cloudflare) di tombol "Analyse" supaya bot tidak menghabiskan kuota.

## Yang saya butuhkan dari Bryan

1. Access Secret Zhihu (taruh di `.env`, jangan di chat).
2. Pilihan backend: A (rekomendasi), B, atau C.
3. Izin untuk push ke `unfoldia-site` dan membuat repo privat.
4. Putusan key LLM: key perusahaan atau yang lain.
5. Akun Render (kalau pilih A) atau Supabase baru (kalau mau database).
