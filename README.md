# CheckSkin

Aplikasi web analisis kulit wajah, rutinitas skincare, cek bahan produk, dan konsultasi AI.

Setelah analisis wajah, pengguna dapat memilih untuk menambahkan rekomendasi rutinitas AI pagi dan malam ke halaman Rutinitas. Langkah AI dan manual diberi label terpisah.

Konsultasi video-suara Live memerlukan izin kamera dan mikrofon; audio/video dikirim ke Gemini selama panggilan. CheckSkin tidak merekam panggilan.

## Menjalankan Lokal

Prasyarat: Node.js

1. Install dependencies:
   `npm install`
2. Atur `GEMINI_API_KEY` di `.env.local`.
3. Jalankan aplikasi:
   `npm run dev`
