# WazLink Admin — Backend API

REST API backend untuk **WazLink Admin Portal** dibangun menggunakan **Node.js (ESM)**, **Express 5**, **Prisma ORM**, dan **SQLite**.

## Tech Stack
- **Runtime & Framework**: Node.js, Express `^5.2.1`
- **Database & ORM**: SQLite, Prisma `^6.19.2`
- **Auth & Security**: `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`
- **Validation & Upload**: `zod`, `multer`
- **Testing**: `vitest`, `supertest`

---

## Setup & Menjalankan Server

1. **Install dependencies** (`postinstall` otomatis menjalankan `prisma generate`):
   ```bash
   npm install
   ```
2. **Konfigurasi environment** (salin `.env.example` menjadi `.env`):
   ```env
   DATABASE_URL="file:./dev.db"
   PORT=3000
   JWT_SECRET="ganti_dengan_secret_yang_kuat"
   JWT_EXPIRES_IN="1d"
   CORS_ORIGIN="http://localhost:5173"
   MONTHLY_TARGET=2000000
   ```
   > **Catatan Production**: `NODE_ENV=production` mewajibkan `JWT_SECRET` diisi selain nilai placeholder default, jika tidak aplikasi akan menolak start.
3. **Migrasi & Seeding database**:
   ```bash
   npx prisma migrate dev
   npm run seed
   ```
   Seeder membuat 10 user dummy, 10 transaksi dummy (`public/uploads/dummy-proof.jpeg`), dan 1 akun admin default (`admin` / `admin123`).
4. **Jalankan server**:
   ```bash
   npm run dev     # Development (nodemon src/server.js)
   npm start       # Production (node src/server.js)
   ```

---

## Daftar Scripts

| Script | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development dengan `nodemon src/server.js` |
| `npm start` | Menjalankan server production (`node src/server.js`) |
| `npm test` | Menjalankan integration test API (`vitest run`) |
| `npm run prisma:generate` | Generate ulang `@prisma/client` |
| `npm run prisma:migrate` | Menjalankan `prisma migrate dev` |
| `npm run seed` | Mengisi database dengan data dummy awal |

---

## Struktur Folder

```text
prisma/
├── schema.prisma          # Model User, Transaction, Admin + index & audit fields
├── seed.js                # Seeder data awal
└── migrations/            # Riwayat migrasi SQLite
public/uploads/            # Penyimpanan file bukti transfer (diakses via route terproteksi)
src/
├── app.js                 # Konfigurasi Express app (di-export untuk server & testing)
├── server.js              # Entry point HTTP server & graceful shutdown
├── config/                # env.js & singleton prisma.js
├── constants/             # Konstanta status User & Transaction
├── controllers/           # Thin controllers (authController, adminController)
├── middlewares/           # auth, errorHandler, rateLimit, upload (multer), validate (zod)
├── routes/                # index.js, authRoutes.js, adminRoutes.js
├── services/              # Business logic & query Prisma
├── utils/                 # AppError, asyncHandler, response formatter
└── validators/            # Skema validasi Zod
tests/
└── api.test.js            # Integration test endpoint API
```

---

## Endpoint API (`/api/v1`)

### Public
| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/` | Health check API |
| `POST` | `/api/v1/auth/login` | Login admin (`username`, `password`) → mengembalikan JWT + profil (rate-limited) |

### Protected (`Authorization: Bearer <token>`)
| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/v1/auth/me` | Profil admin yang sedang login |
| `PATCH` | `/api/v1/auth/me` | Update `name` dan `username` admin |
| `PATCH` | `/api/v1/auth/me/password` | Ubah password + increment `tokenVersion` (menginvalidasi token lama) |
| `GET` | `/api/v1/dashboard/stats` | Statistik ringkas (revenue, growth, approval rate, target bulanan, user) |
| `GET` | `/api/v1/transactions` | Daftar transaksi paginated (`page`, `limit`, `status`, `search`, `sortBy`, `sortOrder`) |
| `GET` | `/api/v1/transactions/export` | Export seluruh transaksi (sesuai filter) ke CSV ber-UTF-8 BOM |
| `POST` | `/api/v1/transactions` | Buat transaksi manual (`multipart/form-data`: `userId`, `amount`, `proofImage` max 2MB) |
| `PATCH` | `/api/v1/transactions/:id/status` | Verifikasi transaksi `PENDING` (`APPROVED` atau `REJECTED` + `rejectionReason` wajib) |
| `GET` | `/api/v1/users` | Daftar user paginated (`page`, `limit`, `status`, `search`, `sortBy`, `sortOrder`) |
| `POST` | `/api/v1/users` | Tambah user baru |
| `GET` | `/api/v1/users/:id` | Detail user beserta riwayat transaksinya |
| `PATCH` | `/api/v1/users/:id` | Edit data user |
| `PATCH` | `/api/v1/users/:id/status` | Ubah status user (`ACTIVE` / `INACTIVE`) |
| `DELETE` | `/api/v1/users/:id` | Hapus user (ditolak `409` jika user sudah memiliki transaksi) |
| `GET` | `/api/v1/uploads/:filename` | Akses terautentikasi file bukti transfer |
