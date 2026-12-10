#!/usr/bin/env python3
"""Print accepted (not yet pushed) replies as JSON, oldest decision first.
Usage: python3 scripts/queue.py"""
import json,_sb
rows=_sb.call('GET','select=id,post_id,post_url,author_handle,author_name,post_text,reply_text,decided_at,push_error&status=eq.accepted&order=decided_at.asc.nullslast')
print(json.dumps(rows,indent=1,ensure_ascii=False))
