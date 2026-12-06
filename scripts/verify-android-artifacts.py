#!/usr/bin/env python3
"""Verify exact packaged game payload and reject INTERNET in the merged APK manifest."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "android/app/build"
MANIFEST = (BUILD / "generated/arcadeAssets/catalog.json").read_bytes()
DATA = json.loads(MANIFEST)
assert len(DATA["games"]) == 100, "Incorrect catalogue size"
assert len({g["id"] for g in DATA["games"]}) == 100, "Duplicate game IDs"
expected = {f["path"]: f for f in DATA["files"]}

def verify(path, prefix):
    with zipfile.ZipFile(path) as archive:
        entries = [n for n in archive.namelist() if n.startswith(prefix) and not n.endswith("/")]
        assert len(entries) == len(set(entries)), f"{path}: duplicate ZIP entries"
        assert archive.read(prefix + "catalog.json") == MANIFEST, f"{path}: wrong catalogue"
        for rel, item in expected.items():
            content = archive.read(prefix + rel)
            assert len(content) == item["size"], f"{path}: size mismatch {rel}"
            assert hashlib.sha256(content).hexdigest() == item["sha256"], f"{path}: digest mismatch {rel}"
        assert {prefix + x for x in expected}.issubset(entries)
        assert not any("node_modules/" in x or x.endswith(".keystore") for x in entries)
        print(f"{path.name}: all {len(expected)} source asset digests verified; {path.stat().st_size:,} bytes total")

apk, = (BUILD / "outputs/apk/debug").glob("*.apk")
bundle, = (BUILD / "outputs/bundle/release").glob("*.aab")
verify(apk, "assets/")
verify(bundle, "base/assets/")
tool = shutil.which("apkanalyzer")
if not tool:
    for path in sorted(Path(os.environ["ANDROID_HOME"]).glob("cmdline-tools/*/bin/apkanalyzer")):
        tool = str(path)
        break
assert tool, "apkanalyzer is required"
permissions = subprocess.check_output([tool, "manifest", "permissions", str(apk)], text=True)
assert "android.permission.INTERNET" not in permissions, "APK unexpectedly requests Internet access"
print("Merged APK manifest verified: no INTERNET permission")
