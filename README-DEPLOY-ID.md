# Ido Kece Bos — versi HTTP standalone (tanpa Perchance)

Hasil riset GitHub: proyek ini memakai pola standar
**Node.js + Express + Socket.io** (server: [`socketio/socket.io`](https://github.com/socketio/socket.io) v4.8.4, MIT;
[`expressjs/express`](https://github.com/expressjs/express) v4, MIT;
client CDN: `https://cdn.socket.io/4.8.4/socket.io.min.js`).
Isi paket ini 1:1 dengan versi Perchance (tampilan, transcript, voice chat),
hanya lapisan socket-nya diganti dari `server-plugin` ke `socket.io`.

```
standalone-ido-kece-bos/
├── server.js          # backend (pengganti server-plugin)
├── package.json
├── public/
│   └── index.html     # frontend (tampilan sama persis)
└── README-DEPLOY-ID.md (file ini)
```

## 1. Coba di komputer sendiri (localhost)

Butuh **Node.js 18+** (cek: `node -v`).

```bash
cd standalone-ido-kece-bos
npm install
node server.js
```

Buka `http://localhost:3000` di 2 tab/2 HP (satu WiFi) → masuk room yang sama.
HP lain buka `http://<IP-komputer>:3000`, mis. `http://192.168.1.5:3000`.

## 2. Upload ke GitHub

```bash
cd standalone-ido-kece-bos
git init
git add .
git commit -m "Ido Kece Bos standalone"
git branch -M main
git remote add origin https://github.com/USERNAME/ido-kece-bos.git
git push -u origin main
```

## 3. Hosting backend (PILIH SALAH SATU)

GitHub Pages **hanya bisa hosting file statis** (frontend), tidak bisa
menjalankan `server.js`. Jadi backend Node butuh host terpisah.
Yang paling gampang: **satu host untuk semuanya** (frontend + backend),
lalu buka URL-nya langsung — tidak perlu GitHub Pages.

### Opsi A (termudah): Render — 1 host untuk semuanya
1. Buka dashboard Render → New → Web Service → pilih repo GitHub ini.
2. Build Command: `npm install` · Start Command: `node server.js`.
3. Deploy → dapat URL mis. `https://ido-kece-bos.onrender.com`.
4. Bagikan URL itu + kode room ke teman. Selesai.
   Catatan: paket gratis Render "tidur" kalau 15 menit tidak dibuka,
   bukaan pertama setelah tidur butuh ±30–60 detik (tulisan "Server tidak
   terjangkau" akan hilang sendiri lalu tersambung; atau mode offline
   tersedia untuk nonton sendiri).

### Opsi B: Railway / Fly.io / Glitch
Sama:ekspos repo, start `node server.js`, host otomatis memberi PORT
lewat `process.env.PORT` (sudah didukung `server.js` ini).

### Opsi C: frontend di GitHub Pages + backend di Render
1. Repo Settings → Pages → Deploy from branch → folder `/public`.
2. Dapat URL mis. `https://USERNAME.github.io/ido-kece-bos/`.
3. Buka `public/index.html`, isi di paling atas:
   `var SIGNAL_URL = "https://ido-kece-bos.onrender.com";`
4. Commit + push. Frontend Pages akan tersambung ke backend Render.

## 4. Cara undang teman (semua opsi)

- Semua buka **URL yang sama** (mis. dari Render).
- Masukkan **kode room yang sama persis** (`ido-kece-1`).
- Atau tekan **tombol Undang** di dalam room → link berisi `#room=...`
  tersalin → kirim via WA. Teman buka link, isi nama, Masuk.

## 5. Catatan teknis

- Voice chat = WebRTC mesh (peer-to-peer), server hanya meneruskan sinyal.
  Wajib **HTTPS** (atau localhost) agar browser memberi izin mic.
- Video YouTube ikut aturan embed pemilik video (sebagian video musik
  diblokir untuk embed oleh YouTube — itu batasan YouTube, bukan bug).
- Data room tersimpan di RAM server (sama seperti rancangan awal).
  Restart server = room hilang. Untuk produksi besar, ganti dengan Redis/DB.
