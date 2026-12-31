# Encrypted off-site backups and disaster recovery

Automated daily backup for Supabase project `mtelrdfxpwokijvbijot`.

## What is protected

- PostgreSQL custom roles, schema and table data through the official Supabase CLI backup sequence. The data dump includes sensitive account records such as `auth.users`; it is encrypted before upload.
- Every object in Storage bucket `ad-images`, including nested paths. Each image is size-checked and SHA-256 hashed.
- Bucket configuration plus custom RLS policies and non-internal triggers in managed `auth` / `storage` schemas as a recovery supplement.
- A manifest containing project ref, timestamp, object count, byte totals and per-object checksums.

The workflow restores the database dumps into a temporary local Supabase stack first. A failed restore test prevents upload. It then encrypts the package with GPG, uploads it to private Cloudflare R2, downloads it again and checks SHA-256. Old snapshots are deleted only after the new upload passes read-back verification.

## Security

- No backup data is committed to this public GitHub repository or uploaded as a public release/artifact.
- Keep the R2 bucket private; do not enable public access or a public custom domain.
- Encryption uses the public key in `backup/backup-public-key.asc`. The private key is delivered separately and must remain offline/outside GitHub, Supabase and R2.
- Workflow triggers are schedule and manual dispatch only. There is no PR, push or release trigger, so untrusted pull requests do not receive production secrets.
- GitHub Actions permissions are read-only for repository contents.
- Supabase service_role is required to list and download Storage objects because the current bucket does not grant anonymous SELECT on `storage.objects`. It is a powerful project-wide credential; keep it only in GitHub Actions secrets.
- The R2 token should be scoped to the single backup bucket with Object Read, Write and Delete permissions.
- Retention: latest 7 successful daily archives. The workflow enforces an 8.5 GB ceiling and fails safely without deleting old backups if the projected retained set exceeds it.
- Cloudflare R2 Free includes 10 GB-month Standard storage, 1 million Class A and 10 million Class B operations. The allowance is shared across the Cloudflare account, so other R2 buckets also consume it.

## One-time setup

### 1. Create a private R2 bucket

In Cloudflare Dashboard → R2 Object Storage:

1. Create a bucket named `marvdasht-backups`.
2. Leave public access disabled; do not add a public custom domain.
3. Create an R2 API token scoped only to this bucket with Object Read & Write and Delete permission.
4. Save Account ID, Access Key ID and Secret Access Key.

### 2. Add GitHub Actions secrets

Repository Settings → Secrets and variables → Actions → New repository secret. Add exactly:

| Secret | Value |
| --- | --- |
| `SUPABASE_DB_URL` | Supabase Session Pooler connection string (Session mode) from the Connect panel, using the database password. URL-encode special characters. Use the pooler rather than direct DB host because GitHub runners support IPv4. |
| `SUPABASE_SERVICE_ROLE_KEY` | Legacy service_role key from Supabase API Keys. Treat as project-wide admin access. |
| `R2_ACCOUNT_ID` | Cloudflare Account ID. |
| `R2_ACCESS_KEY_ID` | R2 Access Key ID. |
| `R2_SECRET_ACCESS_KEY` | R2 Secret Access Key. |

Project URL, bucket name and GPG public-key fingerprint are already configured in the workflow. Never send credentials in chat or commit them.

### 3. Preserve the private decryption key

The private key and its passphrase are delivered separately to the project owner. Save the two files in secure, separate locations (for example, an offline encrypted drive and a password manager). Losing either the private key or its passphrase makes every encrypted backup unrecoverable. Never add them to repository files or Actions secrets.

### 4. Run the first backup

After adding all five secrets, open Actions → Encrypted Supabase Off-site Backup → Run workflow. A successful run must report `status: success`, `database_restore_test: passed`, `r2_roundtrip_verified: true` and a non-zero image count. Schedule: daily at 03:23 UTC (GitHub can delay scheduled jobs).

## Recovery procedure — restore only to a new project

1. Create a separate, empty Supabase project. Never restore over the live production project.
2. Download the desired encrypted archive from the private R2 bucket. Import the private GPG key and decrypt the archive:
   ```bash
   gpg --import backup-private-key.asc
   gpg --output backup.tar.gz --decrypt backup.tar.gz.gpg
   tar -xzf backup.tar.gz
   ```
3. Set `BACKUP_DIR` to the extracted `marvdasht-backup` directory and set `RESTORE_DB_URL` to the new project's Session Pooler URL. Run `scripts/restore_supabase_database.sh` with `RESTORE_TARGET_PROJECT_REF` set to the new ref and `RESTORE_CONFIRM=YES-I-UNDERSTAND-THIS-RESTORES-DATA`.
4. Restore images after the database using:
   ```bash
   RESTORE_SUPABASE_URL="https://NEW_PROJECT_REF.supabase.co" \
   RESTORE_SUPABASE_SERVICE_ROLE_KEY="NEW_PROJECT_SERVICE_ROLE_KEY" \
   python3 scripts/restore_supabase_storage.py \
     --backup-dir ./marvdasht-backup \
     --target-project-ref NEW_PROJECT_REF \
     --confirm RESTORE-TO-NEW-PROJECT
   ```
5. Reapply project-level settings not represented in SQL dumps: Auth providers/redirect URLs, SMTP, Edge Function secrets, Vault secrets, webhooks, scheduled jobs, custom domains and dashboard settings. Keep a separate secure inventory of those values.
6. Test sign-in, admin access, ad listing, images, owner edit, reports and messaging before switching traffic.

The standard Supabase CLI dump does not include Vault secrets, migration history or DDL changes inside managed `auth` / `storage` schemas. `managed-schema-supplement.json` records current RLS policies and non-internal triggers for review/recreation; it is not a fully automated substitute for platform settings. The database dump includes table data, including Auth account records, but Auth configuration and password reset may need attention on the recovery project.

## Operational limitations

- This is a daily logical backup, not point-in-time recovery. Expected RPO is up to about 24 hours.
- The free R2 allowance is shared across the Cloudflare account and is not guaranteed if data grows or other buckets consume the quota. The workflow stops before its own 8.5 GB safety cap rather than silently using paid storage.
- GitHub may delay scheduled runs; inspect Actions history after setup and periodically.
- A backup is not considered operational until the first complete successful run is visible in Actions and the encrypted archive exists in the private R2 bucket.
