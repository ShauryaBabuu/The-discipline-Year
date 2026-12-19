# Render Deployment & Database Backup Guide

## 1. Local Development Behavior (Unchanged)
- When `NODE_ENV` is not `production` and `DISCIPLINE_DB_PATH` is unset, the server uses:
  `./data/discipline.sqlite`
- Your existing local database and all records in `data/discipline.sqlite` remain untouched.

## 2. Render Web Service Configuration
Use either the included `render.yaml` Blueprint or configure manually in the Render Dashboard:

- **Environment:** `Node` (Node.js **>= 24.0.0** is required for built-in `node:sqlite` and native `.ts` execution)
- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Persistent Disk:**
  - **Mount Path:** `/var/data`
  - **Size:** `1 GB` (minimum)
  - *Note: Persistent Disks on Render require a paid Web Service plan (e.g., Starter). Free-tier web services do not retain filesystem data across restarts.*
- **Environment Variables:**
  - `NODE_ENV=production`
  - `DISCIPLINE_DB_PATH=/var/data/discipline.sqlite`
  - `DISCIPLINE_SESSION_SECRET=<generate-a-long-random-secret>`

## 3. Preserving / Migrating Existing Local Data
- The server initializes tables using `CREATE TABLE IF NOT EXISTS` and enables `WAL` mode, so existing records are never deleted on startup or redeploy.
- If you want to copy your existing local `data/discipline.sqlite` to Render's `/var/data/discipline.sqlite`:
  1. Deploy the service on Render with the Persistent Disk attached at `/var/data`.
  2. Open **Render Shell** for the service (or upload via SCP/SSH if enabled), or use the **Export JSON Backup** button in the app to keep an offline copy.
  3. To copy the raw SQLite file cleanly while preserving WAL data, run a local checkpoint first:
     ```bash
     node -e "import('node:sqlite').then(({DatabaseSync}) => { const db = new DatabaseSync('./data/discipline.sqlite'); db.exec('PRAGMA wal_checkpoint(TRUNCATE);'); db.close(); })"
     ```
     Then place `discipline.sqlite` at `/var/data/discipline.sqlite` on the Render disk and restart the service.

## 4. Database Backup Guidance
- **In-App Backups:** Use **Export JSON Backup** and **Export CSV** in the **Data Backup & Access Control** section regularly.
- **API Backup:** Authenticated `GET /api/export` returns a timestamped JSON snapshot of all records.
- **Render Disk Snapshots:** Enable automated disk snapshots in Render Dashboard -> Disk -> Snapshots, or run a safe online SQLite backup inside Render Shell:
  ```bash
  sqlite3 /var/data/discipline.sqlite ".backup '/var/data/discipline-backup.sqlite'"
  ```
- **Security Reminder:** Immediately set your personal passcode in **Data Backup & Access Control** after your first production deployment so your records and `/api/export` are protected.
