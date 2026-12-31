#!/usr/bin/env python3
"""Checksum-verified restore of the ad-images bucket into a separate Supabase project."""
from __future__ import annotations
import argparse, hashlib, json, mimetypes, os, pathlib, urllib.error, urllib.parse, urllib.request

SOURCE_REF = "mtelrdfxpwokijvbijot"

def call(url, method, key, data=None, content_type="application/json", extra=None):
    headers={"apikey":key,"Authorization":"Bearer "+key}
    if content_type: headers["Content-Type"]=content_type
    if extra: headers.update(extra)
    req=urllib.request.Request(url,data=data,headers=headers,method=method)
    with urllib.request.urlopen(req,timeout=180) as res:
        return res.read(), dict(res.headers)

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--backup-dir",required=True,help="Extracted marvdasht-backup directory")
    p.add_argument("--target-project-ref",required=True)
    p.add_argument("--confirm",required=True,help="Must be RESTORE-TO-NEW-PROJECT")
    a=p.parse_args()
    if a.confirm!="RESTORE-TO-NEW-PROJECT" or a.target_project_ref==SOURCE_REF:
        raise SystemExit("Refusing restore: explicit confirmation and a non-production project are required.")
    base=os.environ["RESTORE_SUPABASE_URL"].rstrip("/")
    key=os.environ["RESTORE_SUPABASE_SERVICE_ROLE_KEY"]
    if a.target_project_ref not in base:
        raise SystemExit("RESTORE_SUPABASE_URL does not match --target-project-ref")
    root=pathlib.Path(a.backup_dir)
    manifest=json.loads((root/"storage-manifest.json").read_text(encoding="utf-8"))
    config=json.loads((root/"storage-bucket-config.json").read_text(encoding="utf-8"))
    bucket=manifest.get("bucket")
    if bucket!="ad-images": raise SystemExit("Unexpected bucket in backup manifest")
    bucket_url=base+"/storage/v1/bucket/"+urllib.parse.quote(bucket,safe="")
    try:
        call(bucket_url,"GET",key)
    except urllib.error.HTTPError as e:
        if e.code!=404: raise
        payload=json.dumps({"id":bucket,"name":bucket,"public":bool(config.get("public",True)),
          "file_size_limit":config.get("file_size_limit",config.get("fileSizeLimit",5242880)),
          "allowed_mime_types":config.get("allowed_mime_types",config.get("allowedMimeTypes",["image/jpeg","image/png","image/webp"]))}).encode()
        call(base+"/storage/v1/bucket","POST",key,payload)
    total=0
    for item in manifest["objects"]:
        keypath=item["path"]
        rel=pathlib.PurePosixPath(keypath)
        if rel.is_absolute() or any(x in ("",".","..") for x in rel.parts) or "\\" in keypath:
            raise SystemExit("Unsafe path in backup manifest")
        src=root/"storage"/bucket/pathlib.Path(*rel.parts)
        if not src.is_file(): raise SystemExit("Missing backed-up image: "+keypath)
        digest=hashlib.sha256()
        with src.open("rb") as f:
            for chunk in iter(lambda:f.read(1024*1024),b""): digest.update(chunk)
        if digest.hexdigest()!=item["sha256"] or src.stat().st_size!=int(item["size"]):
            raise SystemExit("Image checksum or size mismatch: "+keypath)
        url=base+"/storage/v1/object/"+bucket+"/"+urllib.parse.quote(keypath,safe="/")
        mime=mimetypes.guess_type(keypath)[0] or "application/octet-stream"
        data=src.read_bytes()
        call(url,"POST",key,data,content_type=mime,extra={"x-upsert":"true"})
        # Read-after-write size verification, without downloading the whole object again.
        _,headers=call(base+"/storage/v1/object/authenticated/"+bucket+"/"+urllib.parse.quote(keypath,safe="/"),
                       "HEAD",key,content_type=None)
        if int(headers.get("Content-Length","-1"))!=len(data):
            raise SystemExit("Uploaded image size verification failed: "+keypath)
        total+=len(data)
    if len(manifest["objects"])!=int(manifest["object_count"]) or total!=int(manifest["total_bytes"]):
        raise SystemExit("Restored count/byte total does not match manifest")
    print(json.dumps({"status":"success","target_project_ref":a.target_project_ref,"bucket":bucket,
      "objects_restored":len(manifest["objects"]),"bytes_restored":total},ensure_ascii=False))

if __name__=="__main__": main()
