# Panduan Lengkap Setup & Deployment (Untuk Pemula)

Ikuti 5 langkah berurutan ini untuk menjalankan **SSP Management System (Phase 1)**.

---

## LANGKAH 1: Siapkan Database Google Sheets & Google Drive (Apps Script)
1. Buka [script.google.com](https://script.google.com) menggunakan akun Google perusahaan/dev.
2. Klik **New Project** (Proyek Baru), beri nama `SSP-Backend-DEV`.
3. Buat file-file `.gs` di editor Apps Script sesuai isi folder `backend/src/` pada arsip ini:
   - `Config.gs`
   - `IdGenerator.gs`
   - `ResponseHelper.gs`
   - `SecurityMiddleware.gs`
   - `DatabaseEngine.gs`
   - `SchemaInitializer.gs`
   - `AuditService.gs`
   - `AuthService.gs`
   - `BackupService.gs`
   - `ProjectService.gs`
   - `ApiRouter.gs`
4. Klik ikon **Gerigi (Project Settings)** di menu kiri Apps Script -> scroll ke bawah ke bagian **Script Properties** -> klik **Add script property**:
   - Property: `ENV` | Value: `DEV`
   - Property: `HMAC_SECRET` | Value: buat password acak panjang (contoh: `ssp_rahasia_hmac_2026_kunci_panjang_sekali_998877`) — **catat kunci ini untuk Langkah 3**.
5. Kembali ke editor kode, pilih file `SchemaInitializer.gs`, pilih fungsi `runFullInitialization` di dropdown atas, lalu klik **Run**.
   - Saat diminta izin akses Google Drive & Sheets, klik **Review Permissions -> Allow**.
   - Script otomatis membuat folder `SSP_MANAGEMENT_DEV` di Google Drive Anda beserta 8 file Google Spreadsheets lengkap dengan seluruh tabel & kolomnya.
6. Klik tombol biru **Deploy -> New deployment** di kanan atas:
   - Select type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Klik **Deploy**, lalu **salin Web App URL** (`https://script.google.com/macros/s/.../exec`).

---

## LANGKAH 2: Siapkan Login (Firebase Authentication)
1. Buka [console.firebase.google.com](https://console.firebase.google.com) -> klik **Add project** -> beri nama `ssp-management-dev`.
2. Di menu kiri, pilih **Build -> Authentication -> Get started**.
3. Pilih tab **Sign-in method -> Email/Password -> Enable -> Save**.
4. Pindah ke tab **Users -> Add user**: masukkan email & password Anda sendiri (akun pertama yang login otomatis menjadi **Super Admin**).
5. Klik ikon gerigi di sebelah *Project Overview* -> **Project settings**:
   - Salin **Project ID** (untuk Langkah 3).
   - Scroll ke bawah ke *Your apps* -> klik ikon web `</>` -> beri nama `ssp-web` -> salin konfigurasi `firebaseConfig` (`apiKey`, `authDomain`, `projectId`, `appId`).

---

## LANGKAH 3: Deploy API Gateway (Cloudflare Workers)
1. Buka [dash.cloudflare.com](https://dash.cloudflare.com) -> daftar/login gratis.
2. Masuk ke menu **Workers & Pages -> Create -> Create Worker** -> beri nama `ssp-api-gateway-dev` -> klik **Deploy**.
3. Klik **Edit code**, ganti seluruh isinya dengan kode dari file `cloudflare/src/index.js`, lalu klik **Deploy**.
4. Masuk ke tab **Settings -> Variables and Secrets** pada Worker tersebut, tambahkan:
   - Variable (Plaintext): `FIREBASE_PROJECT_ID` = *(Project ID dari Langkah 2)*
   - Variable (Plaintext): `ALLOWED_ORIGINS` = `https://USERNAME_GITHUB_ANDA.github.io`
   - Secret (Encrypt): `GAS_WEBAPP_URL` = *(Web App URL dari Langkah 1)*
   - Secret (Encrypt): `HMAC_SECRET` = *(Kunci HMAC yang sama persis dengan Langkah 1)*
5. Salin alamat Worker Anda (contoh: `https://ssp-api-gateway-dev.akunanda.workers.dev`).

---

## LANGKAH 4: Konfigurasi Frontend & Push ke GitHub
1. Buka folder `frontend/assets/js/config.js` di komputer Anda.
2. Isi `API_GATEWAY_URL` dengan URL Worker dari Langkah 3, dan isi objek `FIREBASE` dengan konfigurasi dari Langkah 2.
3. Buat repository baru di GitHub bernama `ssp-management-system`.
4. Buka terminal/Command Prompt di dalam folder `ssp-management-system`, lalu jalankan:
   ```bash
   git init
   git add .
   git commit -m "Phase 1: Core System dan Master Proyek"
   git branch -M main
   git remote add origin https://github.com/USERNAME_ANDA/ssp-management-system.git
   git push -u origin main
   ```

---

## LANGKAH 5: Aktifkan Website di GitHub Pages
1. Di repository GitHub Anda, klik **Settings -> Pages**.
2. Pada bagian **Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: `main` | Folder: `/frontend` (atau `/ (root)` jika file dipindah ke root) -> klik **Save**.
3. Tunggu 1–2 menit, refresh halaman, dan klik link website Anda! Login menggunakan email & password yang dibuat di Firebase.
