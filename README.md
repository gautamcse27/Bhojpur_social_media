# भोजपुर जिला – सोशल मीडिया पोस्ट मॉनिटरिंग पोर्टल

React + Vite frontend, Node.js + Express REST API, **MySQL 8.0+** database.

## Features
- Self-registration with `pending` status; no access until District Admin approval.
- JWT login and bcrypt password hashing.
- Roles: `district_admin`, `district_officer`, `sdo`, `bdo`, `block_officer`.
- Hierarchical visibility for district, subdivision, block and department scopes.
- Facebook URL validation and duplicate URL prevention using a SHA-256 unique key.
- Optional photo/video upload (up to 5 files; JPG/PNG/WEBP/MP4/MOV).
- Dashboard, recent posts, officer list, approval queue and CSV report export.
- Bhojpur subdivision/block and department seed data.

## Requirements
- Node.js 20 LTS recommended
- MySQL 8.0+
- npm

## 1. Create MySQL database and user
Login to MySQL as an administrator and run:

```sql
CREATE DATABASE bhojpur_social_media CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'bhojpur_app'@'localhost' IDENTIFIED BY 'Use-A-Strong-Unique-Password';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES ON bhojpur_social_media.* TO 'bhojpur_app'@'localhost';
FLUSH PRIVILEGES;
```

Import schema and seed data (run from the project root):

```bash
mysql -u root -p < backend/sql/schema.sql
mysql -u root -p < backend/sql/seed.sql
```

The schema creates the database if it does not already exist. The seed script inserts Bhojpur subdivision, block and department master records.

## 2. Backend setup

```bash
cd backend
cp .env.example .env
```

Edit `.env` with your MySQL credentials and a unique JWT secret of at least 32 random characters. Then:

```bash
npm install
npm run admin:create -- "District Admin" 9876543210 "ReplaceWithStrong12CharPassword!"
npm run dev
```

API default: `http://localhost:8002/api`

Create the first admin only after importing schema and seed data. Keep credentials private and never commit `.env`.

## 3. Frontend setup
In another terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

## 4. First use
1. Login using the District Admin account created above.
2. Officers register and their accounts remain pending.
3. Admin verifies designation, department and territorial jurisdiction, then approves with the correct role.
4. Approved users log in and submit Facebook post URL, date, category, description and optional media.

## API overview
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/admin/masters`
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `GET /api/admin/pending-users` (District Admin)
- `PATCH /api/admin/users/:id/decision` (District Admin; body `{ "decision":"approve", "role":"bdo" }`)
- `GET /api/posts?page=1&limit=20`
- `POST /api/posts` (multipart/form-data: `category`, `postDate`, `description`, `facebookUrl`, optional `media` files)
- `GET /api/admin/reports/posts.csv?from=YYYY-MM-DD&to=YYYY-MM-DD`
- `GET /api/health`

## Production notes
- Serve the frontend over HTTPS and set `CLIENT_ORIGIN` to the exact production origin.
- Use a dedicated least-privilege MySQL account; do not expose MySQL publicly.
- Keep MySQL and uploads on persistent storage and configure automated backups.
- Set `NODE_ENV=production`, a strong unique `JWT_SECRET`, and `TRUST_PROXY=true` only behind a trusted reverse proxy.
- Restrict uploaded media access if it contains sensitive material. Add malware scanning and server-side file-content validation before official deployment.
- Configure PM2/systemd and Nginx, log retention, monitoring, password reset, OTP/MFA, and a formal privacy/retention policy before production use.

## Important
This is an initial full-stack starter and has not been security-audited or tested against your live MySQL server. Verify the current official territorial mapping and all user permissions before official use. Facebook URLs are stored and opened directly; the portal does not scrape Facebook or automatically verify post visibility.
