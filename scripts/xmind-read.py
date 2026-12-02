#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""读 .xmind 的 content.json，输出可核验的树摘要。

用途不是「渲染」，而是确认生成的文件真的能被 XMind 的格式读取：
文件是不是 zip、content.json 是否存在、标题/子节点数量是否与生成时一致。
"""
import json
import sys
import zipfile


def walk(topic, depth=0, max_depth=12):
    if not isinstance(topic, dict):
        return None
    children = (topic.get("children") or {}).get("attached") or []
    return {
        "title": topic.get("title", ""),
        "children": [c for c in (walk(x, depth + 1, max_depth) for x in children[:80]) if c] if depth < max_depth else [],
        "truncated": depth >= max_depth and bool(children),
    }


def count(topic):
    if not isinstance(topic, dict):
        return 0
    return 1 + sum(count(x) for x in ((topic.get("children") or {}).get("attached") or []))


def main():
    if len(sys.argv) < 2:
        print(json.dumps({"ok": False, "reason": "usage: xmind-read.py <file.xmind>"}))
        return 2
    path = sys.argv[1]
    with zipfile.ZipFile(path) as z:
        names = set(z.namelist())
        if "content.json" not in names:
            print(json.dumps({"ok": False, "reason": "content.json missing", "files": sorted(names)}))
            return 1
        content = json.loads(z.read("content.json").decode("utf-8-sig"))
    sheet = content[0] if content else {}
    root = sheet.get("rootTopic") or {}
    print(json.dumps({
        "ok": True,
        "sheets": len(content),
        "sheetTitle": sheet.get("title", ""),
        "rootTitle": root.get("title", ""),
        "topicCount": count(root),
        "tree": walk(root),
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
