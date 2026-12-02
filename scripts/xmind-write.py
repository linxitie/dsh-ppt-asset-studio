#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""把 Node 生成的 content/metadata/manifest 写成 .xmind（zip 容器）。

为什么不直接写 zip：Windows 下 Node 没有内置 zip 写能力，装第三方包会破坏插件的零依赖约定。
这个脚本只用标准库，输入输出都是显式路径，方便在插件里被 subprocess 调用。
"""
import json
import os
import sys
import zipfile


def main():
    if len(sys.argv) < 3:
        print(json.dumps({"ok": False, "reason": "usage: xmind-write.py <payload.json> <out.xmind>"}))
        return 2
    src, out = sys.argv[1], sys.argv[2]
    with open(src, "r", encoding="utf-8") as f:
        payload = json.load(f)
    content = payload.get("content")
    if not isinstance(content, list) or not content:
        print(json.dumps({"ok": False, "reason": "content must be a non-empty array"}))
        return 2
    metadata = payload.get("metadata") or {"dataStructureVersion": "2"}
    manifest = payload.get("manifest") or {
        "file-entries": {"content.json": {}, "metadata.json": {}}
    }
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    # XMind 读取的是 UTF-8 JSON，不能压缩成 UTF-16，也不能写 BOM。
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("content.json", json.dumps(content, ensure_ascii=False).encode("utf-8"))
        z.writestr("metadata.json", json.dumps(metadata, ensure_ascii=False).encode("utf-8"))
        z.writestr("manifest.json", json.dumps(manifest, ensure_ascii=False).encode("utf-8"))
    print(json.dumps({"ok": True, "path": out, "bytes": os.path.getsize(out)}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
