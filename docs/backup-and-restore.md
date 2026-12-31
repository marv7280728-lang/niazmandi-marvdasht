# Encrypted off-site backups and disaster recovery

Automated daily backup for Supabase project `mtelrdfxpwokijvbijot`.

## What is protected

- PostgreSQL custom roles, schema and table data through `pg_dump` / `pg_dumpall` tools inside a PostgreSQL image matching the live Supabase version. The data dump includes sensitive account records such as `auth.users`; it is encrypted before upload.
- Every object in the **private** Storage bucket `ad-images`, including nested paths. Each image is size-checked and SHA-256 hashed. The backup refuses to run if the bucket is accidentally made public; the bucket's private/public setting is preserved in the encrypted archive and restored as part of bucket configuration. If another Storage bucket is added, the workflow fails closed instead of silently omitting it; extend the backup/restore implementation before relying on it.
- Bucket configuration plus custom RLS policies and non-internal triggers in managed `auth` / `storage` schemas as a recovery supplement.
- A manifest containing project ref, timestamp, object count, byte totals and per-object checksums.

The workflow restores the database dumps into an isolated temporary PostgreSQL container matching the live major/minor image first. A failed restore test prevents upload. It then encrypts the package with GPG, uploads the ciphertext as a GitHub Release asset, downloads it again and verifies SHA-256. Old backup releases are removed only after the new asset passes read-back verification. The release notes and GitHub Actions job summary include the Storage object count and byte total.

## Storage destination and privacy

- Destination: GitHub Releases in this repository. The repository is public, so release assets are publicly downloadable.
- **Only the GPG-encrypted archive is uploaded.** The archive contains personal/account data and images, but the contents remain encrypted using the public key in `backup/backup-public-key.asc`.
- The private key and its passphrase stay offline and outside GitHub, Supabase and the repository. Public availability of ciphertext is not equivalent to private storage; protect the private key rigorously.
- GitHub documents a maximum of 2 GiB per release asset and no stated aggregate size or bandwidth limit for release assets. The workflow stops before upload if one encrypted snapshot reaches 2 GiB. GitHub Releases are not a dedicated backup-storage SLA; service terms and platform policies still apply.
- Retention: latest 7 successful backup releases. Older backup releases and their tags are deleted only after the new asset is downloaded and its SHA-256 is verified.
- GitHub Actions artifacts are not used for durable backup storage because the GitHub Free storage allowance is only 500 MB.

## Security

- The production `ad-images` bucket is private. Public visitors receive short-lived signed URLs only for images linked to approved ads; the owner and authenticated administrators can view linked images for moderation. Direct public object URLs are blocked. The Edge Function validates the ad status, ownership/admin claim and exact image-path membership before issuing a one-hour signed URL.
- Workflow triggers are the daily schedule, manual dispatch, and a narrowly scoped push to `main` when the backup script or its workflow changes. There is no pull-request trigger, so untrusted pull requests do not receive production secrets.
- The workflow has only `contents: write` permission, required to create and rotate backup releases. Checkout credentials are not persisted.
- Supabase `service_role` is required to list and download Storage objects because the current bucket does not grant anonymous SELECT on `storage.objects`. It is a powerful project-wide credential; keep it only in GitHub Actions secrets.
- The backup is not considered successful until the local database restore test passes, the encrypted asset is uploaded, and a complete read-back hash matches the local SHA-256.

## One-time setup

### 1. Add two GitHub Actions secrets

Repository Settings → Secrets and variables → Actions → New repository secret. Add exactly:

| Secret | Value |
| --- | --- |
| `SUPABASE_DB_URL` | Supabase Session Pooler connection string (Session mode) from the Connect panel, using the database password. URL-encode special characters. Use the pooler rather than direct DB host because GitHub runners support IPv4. |
| `SUPABASE_SERVICE_ROLE_KEY` | Legacy service_role key from Supabase API Keys. Treat as project-wide admin access. |

The GitHub token is supplied automatically by Actions. Project URL and GPG public-key fingerprint are already configured in the workflow. Never send credentials in chat or commit them.

### 2. Preserve the private decryption key

The private key and its passphrase are delivered separately to the project owner. Save the two files in secure, separate locations (for example, an offline encrypted drive and a password manager). Losing either the private key or its passphrase makes every encrypted backup unrecoverable. Never add them to repository files or Actions secrets.

### 3. Run the first backup

After adding both secrets, open Actions → Encrypted Supabase Off-site Backup → Run workflow. A successful run must report `status: success`, `database_restore_test: passed`, `github_readback_verified: true` and a non-zero image count. Schedule: daily at 03:23 UTC (GitHub can delay scheduled jobs).

## Recovery procedure — restore only to a new project

1. Open the repository's Releases page and download the encrypted asset from the desired `supabase-backup-*` release.
2. Import the private GPG key and decrypt the archive:
   ```bash
   gpg --import backup-private-key.asc
   gpg --output backup.tar.gz --decrypt supabase-backup-YYYYMMDD-HHMMSS.tar.gz.gpg
   tar -xzf backup.tar.gz
   ```
3. Create a separate, empty Supabase project. Never restore over the live production project.
4. Set `BACKUP_DIR` to the extracted `marvdasht-backup` directory and set `RESTORE_DB_URL` to the new project's Session Pooler URL. Run `scripts/restore_supabase_database.sh` with `RESTORE_TARGET_PROJECT_REF` set to the new ref and `RESTORE_CONFIRM=YES-I-UNDERSTAND-THIS-RESTORES-DATA`.
5. Restore images after the database using:
   ```bash
   RESTORE_SUPABASE_URL="https://NEW_PROJECT_REF.supabase.co" \
   RESTORE_SUPABASE_SERVICE_ROLE_KEY="NEW_PROJECT_SERVICE_ROLE_KEY" \
   python3 scripts/restore_supabase_storage.py \
     --backup-dir ./marvdasht-backup \
     --target-project-ref NEW_PROJECT_REF \
     --confirm RESTORE-TO-NEW-PROJECT
   ```
6. Reapply project-level settings not represented in SQL dumps: Auth providers/redirect URLs, SMTP, Edge Function secrets, Vault secrets, webhooks, scheduled jobs, custom domains and dashboard settings. Keep a separate secure inventory of those values.
7. Test sign-in, admin access, ad listing, images, owner edit, reports and messaging before switching traffic.

The standard Supabase CLI dump does not include Vault secrets, migration history or DDL changes inside managed `auth` / `storage` schemas. `managed-schema-supplement.json` records current RLS policies and non-internal triggers for review/recreation; it is not a fully automated substitute for platform settings. The database dump includes table data, including Auth account records, but Auth configuration and password reset may need attention on the recovery project.

## Operational limitations

- This is a daily logical backup, not point-in-time recovery. Expected RPO is up to about 24 hours.
- GitHub Release assets are publicly downloadable, though their contents are GPG-encrypted. Anyone can download or delete the ciphertext if they can access the public repo; repository ownership and account security remain important.
- One encrypted snapshot must remain below 2 GiB. If the database and images grow beyond that, the workflow safely fails and a different storage design will be needed.
- GitHub may delay scheduled runs; inspect Actions history after setup and periodically.
- A backup is not operational until the first complete successful run is visible in Actions and the asset's SHA-256 read-back verification has passed.
