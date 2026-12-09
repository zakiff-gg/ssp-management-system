# SSP Management System — Phase 1 (Core System + Master Proyek)

Sistem Informasi Manajemen Terpadu **PT Sirla Sirli Puteri**.
Dibangun secara modular menggunakan arsitektur:
- **Frontend:** HTML5, Tailwind CSS (CDN), Vanilla JavaScript (ES Modules) — GitHub Pages
- **Auth:** Firebase Authentication (Email/Password)
- **API Gateway:** Cloudflare Workers (JWT Verification, Rate Limit, HMAC-SHA256 Signing)
- **Backend:** Google Apps Script (HMAC Verification, Replay Protection, RBAC, Repository Pattern, Audit Log)
- **Database:** 8 Terpisah Google Spreadsheets (`SSP_SYS_DB`, `SSP_PROJECT_DB`, dst.)
- **File Storage & Backup:** Google Drive (`SSP_MANAGEMENT/`)

## Panduan Cepat Instalasi
Baca panduan lengkap pemula di [`docs/deployment.md`](docs/deployment.md) untuk langkah-langkah:
1. Membuat akun & project Firebase
2. Menjalankan script inisialisasi Google Sheets & Drive di Apps Script
3. Deploy Cloudflare Worker
4. Push folder ke GitHub & aktifkan GitHub Pages
