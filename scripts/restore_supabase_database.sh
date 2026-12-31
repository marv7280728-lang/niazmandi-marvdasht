#!/usr/bin/env bash
set -euo pipefail
: "${BACKUP_DIR:?Set BACKUP_DIR to the extracted marvdasht-backup directory}"
: "${RESTORE_DB_URL:?Set RESTORE_DB_URL to the NEW project's Session Pooler connection string}"
: "${RESTORE_TARGET_PROJECT_REF:?Set RESTORE_TARGET_PROJECT_REF to the NEW project's project ref}"
: "${RESTORE_CONFIRM:?Set RESTORE_CONFIRM=YES-I-UNDERSTAND-THIS-RESTORES-DATA}"

SOURCE_REF="mtelrdfxpwokijvbijot"
if [[ "$RESTORE_CONFIRM" != "YES-I-UNDERSTAND-THIS-RESTORES-DATA" ]]; then
  echo "Refusing restore: explicit confirmation is required." >&2; exit 2
fi
if [[ "$RESTORE_TARGET_PROJECT_REF" == "$SOURCE_REF" ]]; then
  echo "Refusing restore: target is the live production project." >&2; exit 2
fi
if [[ "$RESTORE_DB_URL" != *"$RESTORE_TARGET_PROJECT_REF"* ]]; then
  echo "Refusing restore: project ref does not appear in the supplied connection URL." >&2; exit 2
fi
for file in roles.sql schema.sql data.sql; do
  [[ -s "$BACKUP_DIR/database/$file" ]] || { echo "Missing backup file: $file" >&2; exit 2; }
done
command -v psql >/dev/null
echo "Restoring database to separate project $RESTORE_TARGET_PROJECT_REF ..."
psql "$RESTORE_DB_URL" -X --single-transaction --set ON_ERROR_STOP=1 \
  --file "$BACKUP_DIR/database/roles.sql" \
  --file "$BACKUP_DIR/database/schema.sql" \
  --command 'SET session_replication_role = replica' \
  --file "$BACKUP_DIR/database/data.sql"
echo "Database restore command completed. Review warnings and complete the project-settings checklist before switching traffic."
