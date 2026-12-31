#!/usr/bin/env python3
"""Encrypted off-site Supabase database + Storage backup."""
from __future__ import annotations
import datetime as dt, hashlib, json, os, pathlib, subprocess, sys, tarfile, tempfile, time, re
import urllib.error, urllib.parse, urllib.request, http.client

PROJECT_REF = "mtelrdfxpwokijvbijot"
BUCKET = "ad-images"
RETENTION = 7
MAX_SOURCE_BYTES = 8_500_000_000
PAGE_SIZE = 100

def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def quote_ident(value):
    return '"' + value.replace('"', '""') + '"'

def managed_column_catalog_query():
    return r"""
    SELECT COALESCE(json_agg(json_build_object(
      'schema', n.nspname,
      'table', c.relname,
      'column', a.attname,
      'type', format_type(a.atttypid, a.atttypmod),
      'not_null', a.attnotnull,
      'default', pg_get_expr(ad.adbin, ad.adrelid),
      'identity', a.attidentity,
      'generated', a.attgenerated,
      'collation_schema', CASE WHEN a.attcollation <> ty.typcollation THEN cn.nspname END,
      'collation_name', CASE WHEN a.attcollation <> ty.typcollation THEN co.collname END
    ) ORDER BY n.nspname, c.relname, a.attnum), '[]'::json)::text
    FROM pg_attribute a
    JOIN pg_class c ON c.oid = a.attrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_type ty ON ty.oid = a.atttypid
    LEFT JOIN pg_attrdef ad ON ad.adrelid = c.oid AND ad.adnum = a.attnum
    LEFT JOIN pg_collation co ON co.oid = a.attcollation
    LEFT JOIN pg_namespace cn ON cn.oid = co.collnamespace
    WHERE n.nspname IN ('auth', 'storage')
      AND c.relkind IN ('r', 'p')
      AND a.attnum > 0
      AND NOT a.attisdropped;
    """

def managed_catalog_from_local():
    sql = managed_column_catalog_query()
    return run([
        "docker", "exec", "-e", "PGPASSWORD=postgres", "marvdasht-restore-db",
        "psql", "-U", "supabase_admin", "-d", "postgres", "-X", "-A", "-t",
        "-v", "ON_ERROR_STOP=1", "-c", sql
    ], os.environ.copy()).strip()

def prepare_managed_restore_columns(dburl, env):
    """Align only missing auth/storage table columns for a faithful data COPY test.

    Never drops or excludes source data. Missing tables, incompatible existing
    types, identity columns, and generated columns fail closed.
    """
    sql = managed_column_catalog_query()
    remote_raw = run([
        "psql", dburl, "-X", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-c", sql
    ], env, dburl).strip()
    local_raw = managed_catalog_from_local()
    source = json.loads(remote_raw)
    local = json.loads(local_raw)
    source_tables = {(x["schema"], x["table"]) for x in source}
    local_tables = {(x["schema"], x["table"]) for x in local}
    missing_tables = sorted(source_tables - local_tables)
    if missing_tables:
        first = ", ".join(schema + "." + table for schema, table in missing_tables[:8])
        raise RuntimeError("Isolated restore image is missing managed source tables: " + first)
    local_by_key = {(x["schema"], x["table"], x["column"]): x for x in local}
    additions = []
    for col in source:
        key = (col["schema"], col["table"], col["column"])
        existing = local_by_key.get(key)
        if existing:
            if existing["type"] != col["type"]:
                raise RuntimeError("Managed column type mismatch: " + ".".join(key) +
                                   " (source " + col["type"] + ", restore " + existing["type"] + ")")
            if existing["identity"] != col["identity"] or existing["generated"] != col["generated"]:
                raise RuntimeError("Managed column identity/generated mismatch: " + ".".join(key))
            continue
        if col["identity"] or col["generated"]:
            raise RuntimeError("Cannot safely synthesize missing identity/generated column: " + ".".join(key))
        additions.append(col)

    if additions:
        ddl = []
        for col in additions:
            table = quote_ident(col["schema"]) + "." + quote_ident(col["table"])
            column = quote_ident(col["column"])
            statement = "ALTER TABLE " + table + " ADD COLUMN " + column + " " + col["type"]
            if col.get("collation_schema") and col.get("collation_name"):
                statement += " COLLATE " + quote_ident(col["collation_schema"]) + "." + quote_ident(col["collation_name"])
            ddl.append(statement + ";")
        with tempfile.NamedTemporaryFile("w", encoding="utf-8", delete=False) as handle:
            handle.write("\n".join(ddl) + "\n")
            ddl_path = pathlib.Path(handle.name)
        try:
            with ddl_path.open("rb") as source_file:
                result = subprocess.run([
                    "docker", "exec", "-e", "PGPASSWORD=postgres", "-i", "marvdasht-restore-db",
                    "psql", "-U", "supabase_admin", "-d", "postgres", "-X",
                    "--single-transaction", "-v", "ON_ERROR_STOP=1", "-f", "-"
                ], env=env, stdin=source_file, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
            if result.returncode:
                raise RuntimeError("Could not align managed restore columns: " +
                                   (result.stderr or b"").decode("utf-8", "replace").splitlines()[-1][:250])
        finally:
            ddl_path.unlink(missing_ok=True)
    print("Managed restore compatibility: added " + str(len(additions)) +
          " missing auth/storage columns; no source data was excluded.", flush=True)
    return additions

def finalize_managed_restore_columns(additions, env):
    ddl = []
    for col in additions:
        table = quote_ident(col["schema"]) + "." + quote_ident(col["table"])
        column = quote_ident(col["column"])
        if col.get("default") is not None:
            ddl.append("ALTER TABLE " + table + " ALTER COLUMN " + column +
                       " SET DEFAULT " + col["default"] + ";")
        if col.get("not_null"):
            ddl.append("ALTER TABLE " + table + " ALTER COLUMN " + column + " SET NOT NULL;")
    if not ddl:
        return
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", delete=False) as handle:
        handle.write("\n".join(ddl) + "\n")
        ddl_path = pathlib.Path(handle.name)
    try:
        with ddl_path.open("rb") as source_file:
            result = subprocess.run([
                "docker", "exec", "-e", "PGPASSWORD=postgres", "-i", "marvdasht-restore-db",
                "psql", "-U", "supabase_admin", "-d", "postgres", "-X",
                "--single-transaction", "-v", "ON_ERROR_STOP=1", "-f", "-"
            ], env=env, stdin=source_file, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        if result.returncode:
            raise RuntimeError("Could not finalize managed restore column constraints: " +
                               (result.stderr or b"").decode("utf-8", "replace").splitlines()[-1][:250])
    finally:
        ddl_path.unlink(missing_ok=True)

def need(name):
    value = os.environ.get(name, "").strip()
    if not value:
        raise RuntimeError("Missing required secret/environment variable: " + name)
    return value

def normalize_postgres_url(value):
    """Percent-encode PostgreSQL URL credentials, including raw reserved characters."""
    if "://" not in value or "@" not in value:
        raise RuntimeError("SUPABASE_DB_URL must be a PostgreSQL connection URL")
    scheme, rest = value.split("://", 1)
    userinfo, hostpath = rest.rsplit("@", 1)
    username, sep, password = userinfo.partition(":")
    if not sep or not username or not password or not hostpath:
        raise RuntimeError("SUPABASE_DB_URL has an invalid credential/host structure")
    username = urllib.parse.quote(urllib.parse.unquote(username), safe="")
    password = urllib.parse.quote(urllib.parse.unquote(password), safe="")
    normalized = scheme + "://" + username + ":" + password + "@" + hostpath
    try:
        parsed = urllib.parse.urlsplit(normalized)
        if not parsed.hostname or parsed.port is None:
            raise ValueError("missing host or port")
    except ValueError as exc:
        raise RuntimeError("SUPABASE_DB_URL is malformed after credential encoding") from exc
    return normalized

def run(args, env, secret=None):
    p = subprocess.run(args, env=env, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    out = p.stdout or ""
    secrets = [secret, env.get("SUPABASE_SERVICE_ROLE_KEY"), env.get("GITHUB_TOKEN"),
               env.get("LOCAL_RESTORE_DB_URL")]
    for value in secrets:
        if value:
            out = out.replace(value, "[REDACTED]")
    out = re.sub(r"postgres(?:ql)?://[^\\s\\\"']+", "[REDACTED_DATABASE_URL]", out)
    if p.returncode:
        patterns = re.compile(r"(error|failed|fatal|denied|permission|password|connect|refused|timeout|unknown flag|unsupported|not found|invalid)", re.I)
        diagnostics = [line.strip() for line in out.splitlines() if patterns.search(line)]
        safe = " | ".join(diagnostics[-8:])[:3000] or "No safe diagnostic line was available."
        raise RuntimeError("Command failed (" + pathlib.Path(args[0]).name + ", exit " +
                           str(p.returncode) + "). Safe diagnostics: " + safe)
    return out

def api_json(url, method, headers, payload=None):
    data = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=120) as res:
                raw = res.read()
                return json.loads(raw.decode()) if raw else None
        except urllib.error.HTTPError as e:
            if e.code not in (408,425,429,500,502,503,504) or attempt == 5:
                raise RuntimeError("Supabase API returned HTTP " + str(e.code) + "; response body suppressed") from e
        except (urllib.error.URLError, TimeoutError):
            if attempt == 5:
                raise
        time.sleep(min(2 ** attempt, 30))
    raise RuntimeError("Supabase API retry limit exceeded")

def list_objects(base, key):
    url = base.rstrip("/") + "/storage/v1/object/list/" + BUCKET
    headers = {"apikey":key, "Authorization":"Bearer " + key, "Content-Type":"application/json"}
    found = {}
    def scan(prefix):
        offset = 0
        while True:
            items = api_json(url, "POST", headers, {"prefix":prefix,"limit":PAGE_SIZE,"offset":offset,"sortBy":{"column":"name","order":"asc"}})
            if not isinstance(items, list):
                raise RuntimeError("Invalid Storage listing response")
            for item in items:
                name = item.get("name")
                if not isinstance(name,str) or not name:
                    raise RuntimeError("Storage returned an invalid object name")
                full = prefix + name
                if item.get("id") is None and not item.get("metadata"):
                    scan(full.rstrip("/") + "/")
                else:
                    if full in found:
                        raise RuntimeError("Duplicate Storage path detected")
                    found[full] = item
            if len(items) < PAGE_SIZE:
                break
            offset += len(items)
    scan("")
    return [found[k] for k in sorted(found)]

def safe_path(key):
    p = pathlib.PurePosixPath(key)
    if p.is_absolute() or not p.parts or any(x in ("", ".", "..") for x in p.parts) or "\\" in key or "\x00" in key:
        raise RuntimeError("Unsafe Storage object path rejected")
    return p

def download(base, key, object_key, target):
    url = base.rstrip("/") + "/storage/v1/object/authenticated/" + BUCKET + "/" + urllib.parse.quote(object_key, safe="/")
    headers = {"apikey":key, "Authorization":"Bearer " + key}
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_name(target.name + ".partial")
    for attempt in range(6):
        try:
            h, size = hashlib.sha256(), 0
            req = urllib.request.Request(url, headers=headers)
            with urllib.request.urlopen(req, timeout=180) as res, tmp.open("wb") as out:
                while True:
                    chunk = res.read(1024 * 1024)
                    if not chunk: break
                    out.write(chunk); h.update(chunk); size += len(chunk)
            tmp.replace(target)
            return size, h.hexdigest()
        except urllib.error.HTTPError as e:
            tmp.unlink(missing_ok=True)
            if e.code not in (408,425,429,500,502,503,504) or attempt == 5:
                raise RuntimeError("Storage download HTTP " + str(e.code)) from e
        except (urllib.error.URLError, TimeoutError, OSError):
            tmp.unlink(missing_ok=True)
            if attempt == 5: raise
        time.sleep(min(2 ** attempt, 30))
    raise RuntimeError("Storage download retry limit exceeded")

def github_json(url, method, token, payload=None):
    headers={"Accept":"application/vnd.github+json","Authorization":"Bearer "+token,
             "X-GitHub-Api-Version":"2026-03-10","User-Agent":"MarvdashtEncryptedBackup"}
    data=None if payload is None else json.dumps(payload).encode()
    req=urllib.request.Request(url,data=data,headers=headers,method=method)
    try:
        with urllib.request.urlopen(req,timeout=120) as res:
            raw=res.read()
            return json.loads(raw.decode()) if raw else None
    except urllib.error.HTTPError as e:
        raise RuntimeError("GitHub API returned HTTP "+str(e.code)+"; response body suppressed") from e

def upload_release_asset(upload_url, name, path, token):
    parsed=urllib.parse.urlsplit(upload_url.split("{",1)[0])
    url=parsed.scheme+"://"+parsed.netloc+parsed.path+"?"+urllib.parse.urlencode({"name":name})
    target=urllib.parse.urlsplit(url)
    conn=http.client.HTTPSConnection(target.hostname,timeout=900)
    size=path.stat().st_size
    conn.putrequest("POST",target.path+"?"+target.query)
    conn.putheader("Authorization","Bearer "+token)
    conn.putheader("Accept","application/vnd.github+json")
    conn.putheader("Content-Type","application/octet-stream")
    conn.putheader("Content-Length",str(size))
    conn.putheader("User-Agent","MarvdashtEncryptedBackup")
    conn.endheaders()
    try:
        with path.open("rb") as source:
            while True:
                chunk=source.read(1024*1024)
                if not chunk: break
                conn.send(chunk)
        response=conn.getresponse()
        raw=response.read()
        if response.status!=201:
            raise RuntimeError("GitHub release asset upload failed with HTTP "+str(response.status))
        return json.loads(raw.decode())
    finally:
        conn.close()

def verify_release_asset(asset, expected_size, expected_digest):
    if asset.get("state")!="uploaded" or int(asset.get("size",-1))!=expected_size:
        raise RuntimeError("GitHub release asset size/state verification failed")
    server_digest=asset.get("digest")
    if server_digest and server_digest.lower()!="sha256:"+expected_digest:
        raise RuntimeError("GitHub server SHA-256 digest mismatch")
    url=asset.get("browser_download_url")
    if not url: raise RuntimeError("GitHub release asset download URL missing")
    h=hashlib.sha256(); total=0
    with urllib.request.urlopen(url,timeout=900) as response:
        while True:
            chunk=response.read(1024*1024)
            if not chunk: break
            h.update(chunk); total+=len(chunk)
    if total!=expected_size or h.hexdigest()!=expected_digest:
        raise RuntimeError("GitHub release read-back SHA-256 verification failed")
    return server_digest or ("sha256:"+h.hexdigest())

def prune_backup_releases(token, current_tag):
    base="https://api.github.com/repos/"+os.environ["GITHUB_REPOSITORY"]
    releases=[]; page=1
    while True:
        batch=github_json(base+"/releases?per_page=100&page="+str(page),"GET",token) or []
        releases.extend(batch)
        if len(batch)<100: break
        page+=1
    backups=[r for r in releases if str(r.get("tag_name","")).startswith("supabase-backup-")]
    backups.sort(key=lambda r:r.get("created_at",""),reverse=True)
    for old in backups[RETENTION:]:
        tag=old.get("tag_name","")
        if tag==current_tag: continue
        github_json(base+"/releases/"+str(old["id"]),"DELETE",token)
        try:
            github_json(base+"/git/refs/tags/"+urllib.parse.quote(tag,safe=""),"DELETE",token)
        except Exception:
            print("WARNING: old backup release deleted but its tag cleanup needs review.")

def main():
    dburl=normalize_postgres_url(need("SUPABASE_DB_URL")); service=need("SUPABASE_SERVICE_ROLE_KEY")
    base=need("SUPABASE_URL"); token=need("GITHUB_TOKEN")
    repository=need("GITHUB_REPOSITORY")
    if repository.lower()!="marv7280728-lang/niazmandi-marvdasht": raise RuntimeError("Unexpected GitHub repository; refusing backup destination")
    fingerprint=need("BACKUP_GPG_FINGERPRINT").replace(" ","").upper()
    if len(fingerprint)!=40 or any(c not in "0123456789ABCDEF" for c in fingerprint): raise RuntimeError("Invalid GPG fingerprint")
    if PROJECT_REF not in base: raise RuntimeError("Supabase URL does not match the configured production project")
    env=os.environ.copy()
    env.update({"SUPABASE_TELEMETRY_DISABLED":"1","DO_NOT_TRACK":"1"})
    now=dt.datetime.now(dt.timezone.utc); date=now.strftime("%Y-%m-%d")
    stamp=now.strftime("%Y%m%d-%H%M%S")
    run_id=need("GITHUB_RUN_ID")
    tag="supabase-backup-"+stamp+"-"+run_id
    asset_name="supabase-backup-"+stamp+"-"+run_id+".tar.gz.gpg"
    api_base="https://api.github.com/repos/"+repository

    with tempfile.TemporaryDirectory(prefix="marvdasht-backup-") as temp:
        root=pathlib.Path(temp); stage=root/"payload"; db=stage/"database"; images=stage/"storage"/BUCKET
        db.mkdir(parents=True); images.mkdir(parents=True)
        dump_cmds=[
          ["supabase","db","dump",f"--db-url={dburl}","-f",str(db/"roles.sql"),"--role-only"],
          ["supabase","db","dump",f"--db-url={dburl}","-f",str(db/"schema.sql")],
          ["supabase","db","dump",f"--db-url={dburl}","-f",str(db/"data.sql"),"--data-only","--use-copy","-x","storage.buckets_vectors","-x","storage.vector_indexes"]]
        dump_labels = ["database roles dump", "database schema dump", "database data dump"]
        for label, cmd in zip(dump_labels, dump_cmds):
            print("Starting " + label + ".", flush=True)
            run(cmd, env, dburl)
            print("Completed " + label + ".", flush=True)
        print("Database roles, schema and data dumps completed.", flush=True)

        # Supabase's standard dump omits custom DDL inside managed auth/storage schemas.
        catalog_sql=r"""
        SELECT jsonb_pretty(jsonb_build_object(
          'policies',COALESCE((SELECT jsonb_agg(to_jsonb(p) ORDER BY schemaname,tablename,policyname)
            FROM pg_policies p WHERE schemaname IN ('auth','storage')),'[]'::jsonb),
          'triggers',COALESCE((SELECT jsonb_agg(jsonb_build_object('schema',n.nspname,'table',c.relname,
            'name',t.tgname,'definition',pg_get_triggerdef(t.oid),'function_definition',pg_get_functiondef(t.tgfoid))
            ORDER BY n.nspname,c.relname,t.tgname)
            FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
            WHERE NOT t.tgisinternal AND n.nspname IN ('auth','storage')),'[]'::jsonb)));
        """
        cat=subprocess.run(["psql",dburl,"-X","-A","-t","-v","ON_ERROR_STOP=1","-c",catalog_sql],
          env=env,text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
        if cat.returncode: raise RuntimeError("Could not export managed-schema supplement: "+cat.stderr.replace(dburl,"[REDACTED]")[-6000:])
        (db/"managed-schema-supplement.json").write_text(cat.stdout.strip()+"\n",encoding="utf-8")

        # Restore against the same Supabase PostgreSQL build as production.
        # The base dump intentionally excludes platform-managed auth/storage DDL;
        # align any missing managed columns from the live catalog before COPY.
        restore_stages=[
          ("roles", db/"roles.sql"),
          ("schema", db/"schema.sql"),
        ]
        for stage_name, sql_path in restore_stages:
            with sql_path.open("rb") as source:
                restore=subprocess.run(["docker","exec","-e","PGPASSWORD=postgres","-i","marvdasht-restore-db",
                  "psql","-U","supabase_admin","-d","postgres","-X","--single-transaction",
                  "--set","ON_ERROR_STOP=1","--file","-"],
                  env=env,stdin=source,text=False,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
            if restore.returncode:
                diagnostic=(restore.stderr or b"").decode("utf-8","replace")
                first=next((line for line in diagnostic.splitlines() if "ERROR:" in line),
                  "PostgreSQL reported an unspecified restore error")
                unknown_parameter=re.search(r'unrecognized parameter "([^"]+)"',first,re.I)
                if unknown_parameter:
                    first="PostgreSQL restore references unsupported parameter: "+unknown_parameter.group(1)
                missing_role=re.search(r'role "([^"]+)" does not exist',first,re.I)
                if missing_role:
                    first="PostgreSQL restore references missing role: "+missing_role.group(1)
                else:
                    missing_role=re.search(r'role "([^"]+)" does not exist',first)
                if missing_role:
                    first='ERROR: required role "'+missing_role.group(1)+'" does not exist'
                else:
                    first=re.sub(r'"[^"]*"','"[identifier]"',first)
                first=re.sub(r"'[^']*'","'[value]'",first)
                first=re.sub(r"\\b[0-9]{4,}\\b","[number]",first)
                first=re.sub(r"\\b[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}\\b","[uuid]",first)
                raise RuntimeError("Local database restore test failed during "+stage_name+
                  " stage: "+first[:300])
            print("Local database restore "+stage_name+" stage passed.",flush=True)

        managed_additions = prepare_managed_restore_columns(dburl, env)
        data_restore=db/"data-restore.sql"
        with data_restore.open("wb") as out, (db/"data.sql").open("rb") as source:
            out.write(b"SET session_replication_role = replica;\n")
            for chunk in iter(lambda: source.read(1024*1024),b""):
                out.write(chunk)
        with data_restore.open("rb") as source:
            restore=subprocess.run(["docker","exec","-e","PGPASSWORD=postgres","-i","marvdasht-restore-db",
              "psql","-U","supabase_admin","-d","postgres","-X","--single-transaction",
              "--set","ON_ERROR_STOP=1","--file","-"],
              env=env,stdin=source,text=False,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
        if restore.returncode:
            diagnostic=(restore.stderr or b"").decode("utf-8","replace")
            first=next((line for line in diagnostic.splitlines() if "ERROR:" in line),
              "PostgreSQL reported an unspecified restore error")
            unknown_parameter=re.search(r'unrecognized parameter "([^"]+)"',first,re.I)
            if unknown_parameter:
                first="PostgreSQL restore references unsupported parameter: "+unknown_parameter.group(1)
            missing_role=re.search(r'role "([^"]+)" does not exist',first,re.I)
            if missing_role:
                first="PostgreSQL restore references missing role: "+missing_role.group(1)
            # Preserve quoted relation/column identifiers; they are schema metadata, not row data.
            first=re.sub(r"'[^']*'","'[value]'",first)
            first=re.sub(r"\\b[0-9]{4,}\\b","[number]",first)
            first=re.sub(r"\\b[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}\\b","[uuid]",first)
            raise RuntimeError("Local database restore test failed during data stage: "+first[:300])
        print("Local database restore data stage passed.",flush=True)
        finalize_managed_restore_columns(managed_additions, env)
        print("Managed restore column constraints finalized.",flush=True)
        print("Local database restore test passed.")


        bucket_info=api_json(base.rstrip("/")+"/storage/v1/bucket","GET",{"apikey":service,"Authorization":"Bearer "+service})
        if not isinstance(bucket_info,list): raise RuntimeError("Could not read Storage bucket configuration")
        selected=[b for b in bucket_info if b.get("id")==BUCKET or b.get("name")==BUCKET]
        if not selected: raise RuntimeError("Required ad-images bucket was not found")
        (stage/"storage-bucket-config.json").write_text(json.dumps(selected[0],ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

        items=list_objects(base,service)
        if not items: raise RuntimeError("Storage listing returned zero objects; refusing empty image backup")
        manifest=[]; total=0
        for item in items:
            object_key=item["name"]; rel=safe_path(object_key)
            target=images.joinpath(*rel.parts)
            size,digest=download(base,service,object_key,target)
            expected=(item.get("metadata") or {}).get("size")
            if expected is not None and int(expected)!=size: raise RuntimeError("Storage object size mismatch")
            total+=size
            if total>MAX_SOURCE_BYTES: raise RuntimeError("Storage snapshot exceeded safety size ceiling")
            manifest.append({"path":object_key,"size":size,"sha256":digest})
        (stage/"storage-manifest.json").write_text(json.dumps({"bucket":BUCKET,"object_count":len(manifest),
          "total_bytes":total,"objects":manifest},ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        meta={"project_ref":PROJECT_REF,"created_at_utc":now.isoformat(),
          "database_dump_files":["database/roles.sql","database/schema.sql","database/data.sql","database/managed-schema-supplement.json"],
          "storage_bucket":BUCKET,"storage_object_count":len(manifest),"storage_bytes":total,
          "retention_successful_snapshots":RETENTION,"encryption":"GPG public-key encryption; private key remains offline"}
        (stage/"backup-meta.json").write_text(json.dumps(meta,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")

        archive=root/"backup.tar.gz"
        with tarfile.open(archive,"w:gz",compresslevel=1) as tar: tar.add(stage,arcname="marvdasht-backup")
        encrypted=root/"backup.tar.gz.gpg"
        run(["gpg","--batch","--yes","--trust-model","always","--recipient",fingerprint,
             "--output",str(encrypted),"--encrypt",str(archive)],env)
        size=encrypted.stat().st_size; digest=sha256_file(encrypted)
        if size>=2*1024*1024*1024:
            raise RuntimeError("Encrypted backup exceeds GitHub's 2 GiB per-release-asset limit")

        release=github_json(api_base+"/releases","POST",token,{
          "tag_name":tag,"target_commitish":"main","name":"Encrypted Supabase Backup "+now.strftime("%Y-%m-%d %H:%M UTC"),
          "body":"Automated encrypted Supabase database and Storage snapshot.\n\nOnly the encrypted asset is attached; the decryption private key is kept offline."
        })
        asset=upload_release_asset(release["upload_url"],asset_name,encrypted,token)
        server_digest=verify_release_asset(asset,size,digest)
        prune_backup_releases(token,tag)
        print(json.dumps({"status":"success","release_url":release.get("html_url"),"tag":tag,
          "asset_name":asset_name,"encrypted_bytes":size,"sha256":digest,"server_digest":server_digest,
          "storage_objects":len(manifest),"storage_bytes":total,"retention":RETENTION,
          "database_restore_test":"passed","github_readback_verified":True},ensure_ascii=False))

if __name__=="__main__":
    try: main()
    except Exception as exc:
        print("BACKUP FAILED: "+str(exc),file=sys.stderr)
        sys.exit(1)
