"""One local, read-only snapshot for the Herdr overview. No transcript storage."""
import json
import os
import re
import sqlite3
import time
from datetime import datetime
from pathlib import Path

HOME = Path.home()
NOW = int(time.time() * 1000)
TOOLS = {"read":"Read", "edit":"Edited", "write":"Wrote", "multiedit":"Edited",
         "glob":"Found files", "grep":"Searched code", "bash":"Shell command",
         "exec_command":"Shell command", "apply_patch":"Patch", "websearch":"Web search",
         "webfetch":"Web request", "task":"Delegated task", "agent":"Delegated task",
         "spawn_agent":"Delegated task", "update_plan":"Updated plan",
         "write_stdin":"Checked command", "view_image":"Image review",
         "exec":"Tool call", "wait":"Checked task", "wait_agent":"Waited for agents"}


def unique(items):
    return items[0] if len(items) == 1 else None


def safe(text):
    if not isinstance(text, str) or re.search(
            r'(?i)authorization|bearer|password|token|secret|api.?key|private.key|\.env\b|'
            r'://|[\\/]\w+[\\/]|@|[A-Za-z0-9_+-]{28,}|[=\x00-\x08\x1b]', text):
        return ""
    clean = " ".join(text.replace("**","").replace(chr(96),"").split())
    return clean if len(clean)<=180 else clean[:177].rsplit(" ",1)[0]+"…"


def read_json(path):
    try:
        with path.open('rb') as f:
            obj = json.loads(f.readline(262144))
        return obj if isinstance(obj, dict) else {}
    except (OSError, ValueError):
        return {}


def tail(path):
    try:
        with path.open('rb') as f:
            start = max(0, os.fstat(f.fileno()).st_size - 524288)
            f.seek(start)
            if start:
                f.readline()
            for line in f:
                try:
                    d = json.loads(line)
                    if isinstance(d, dict):
                        yield d
                except ValueError:
                    continue
    except OSError:
        return


def stamp(value):
    try:
        return int(datetime.fromisoformat(str(value).replace('Z','+00:00')).timestamp()*1000)
    except (ValueError, OverflowError, OSError):
        return 0


def tool(name, args):
    key = str(name).lower().split('.')[-1]
    title = TOOLS.get(key, "Tool call")
    if key in ("read","edit","write","multiedit") and isinstance(args, dict):
        base = re.split(r'[\\/]', str(args.get('file_path') or ''))[-1]
        if safe(base) and re.fullmatch(r'[\w.-]{1,72}',base):
            title += " · " + base
    return title


def activity(path):
    items = []
    for d in tail(path):
        at = stamp(d.get("timestamp"))
        if not at:
            continue
        kind = d.get("type")
        payload = d.get("payload")
        if not isinstance(payload, dict):
            payload = {}
        def add(text, category="tool"):
            if category=="update" and items and items[-1]["title"]==text and abs(items[-1]["at"]-at)<2000:
                return
            if text:
                items.append(dict(at=at,title=text,kind=category))
        if kind == "assistant" and isinstance(d.get("message"),dict):
            content = d["message"].get("content")
            for part in content if isinstance(content,list) else []:
                if not isinstance(part,dict):
                    continue
                if part.get("type") == "tool_use":
                    add(tool(part.get("name"),part.get("input")))
                elif part.get("type") == "text":
                    add(safe(part.get("text")), "update")
        elif kind == "event_msg" and payload.get("type") == "agent_message" and payload.get("phase") == "commentary":
            add(safe(payload.get("message")), "update")
        elif kind == "response_item" and payload.get("type") in ("function_call","custom_tool_call"):
            add(tool(payload.get("name"),None))
        elif kind == "response_item" and payload.get("type") == "message" and payload.get("role") == "assistant" and payload.get("phase") == "commentary":
            for part in payload.get("content") or []:
                if isinstance(part,dict) and part.get("type") == "output_text":
                    add(safe(part.get("text")), "update")
    return items[-60:][::-1]


def mtime(path):
    try:
        return int(path.stat().st_mtime*1000)
    except OSError:
        return 0


def claude(proc):
    info = read_json(HOME/'.claude/sessions'/(proc.name+'.json'))
    sid = info.get('sessionId','')
    if not re.fullmatch('[a-f0-9-]{36}',sid):
        return
    address = next((v[15:].decode() for v in (proc/'environ').read_bytes().split(b'\0')
                    if v.startswith(b'HC_TERMINAL_ID=')),None)
    if not address:
        return
    path = unique(list((HOME/'.claude/projects').glob('*/'+sid+'.jsonl')))
    if not path:
        return
    yield dict(provider="claude",address=address,id=sid,activity=activity(path))
    for f in path.with_suffix('').glob('subagents/agent-*.meta.json'):
        log = f.with_name(f.name[:-10]+'.jsonl')
        at = max(mtime(log),mtime(f))
        if NOW-at > 2700000:
            continue
        meta = read_json(f)
        done = meta.get("finished")
        if done and NOW-at > 90000:
            continue
        yield dict(provider='claude',id=sid+'/'+log.stem,parentId=sid,at=at,
                   status='done' if done else 'working' if NOW-at<120000 else 'unknown',
                   title=safe(meta.get('description')) or safe(meta.get('agentType')) or 'Claude subagent',
                   model=safe(meta.get('model')),activity=activity(log))


def codex(paths):
    if not paths:
        return
    db = sqlite3.connect((HOME/'.codex/state_5.sqlite').as_uri()+'?mode=ro',uri=True,timeout=.1)
    for path in paths:
        m = read_json(path).get('payload') or {}
        sid = m.get('id')
        if not sid:
            continue
        row = db.execute('select name,model from threads where id=?',(sid,)).fetchone()
        if not row:
            continue
        parent = m.get('parent_thread_id')
        at = mtime(path)
        status = 'working' if NOW-at<120000 else 'unknown'
        if parent:
            if NOW-at>2700000:
                continue
            for d in tail(path):
                p = d.get('payload')
                if d.get('type')=='event_msg' and isinstance(p,dict):
                    if p.get('type') in ('task_complete','turn_aborted'):
                        status='done'
                    if p.get('type')=='task_started':
                        status='working' if NOW-at<120000 else 'unknown'
            if status=='done' and NOW-at>90000:
                continue
        task = safe((m.get('agent_path') or '').split('/')[-1].replace('_',' '))
        nickname = safe(m.get("agent_nickname"))
        yield dict(id=sid,parentId=parent,provider='codex',name=safe(row[0]),model=safe(row[1]),
                   title=' · '.join(filter(None,[nickname,task])) or 'Codex subagent',
                   cwd=m.get('cwd'),at=at,status=status,activity=activity(path))
    db.close()


def antigravity():
    for path in (HOME/'.gemini/antigravity-cli/brain').glob('*/.system_generated/logs/transcript.jsonl'):
        if NOW-mtime(path)>180000:
            continue
        pending = {}
        for d in tail(path):
            for call in d.get('tool_calls') or []:
                if not isinstance(call,dict) or call.get('name')!='invoke_subagent':
                    continue
                args = call.get('args') or {}
                at = stamp(d.get('timestamp'))
                if call.get('id') and at and NOW-at<180000:
                    pending[call['id']] = dict(id='agy/'+str(call['id']),parentId='agy/'+path.parents[2].name,
                       title=safe(args.get('Role')) or 'Antigravity subagent',at=at,status='unknown',activity=[])
            pending.pop(d.get('tool_call_id'),None)
        yield from pending.values()


def snapshot():
    paths, records, unavailable = set(), [], set()
    agy = False
    for proc in Path('/proc').glob('[0-9]*'):
        try:
            if proc.stat().st_uid != os.getuid():
                continue
            name = (proc/'comm').read_text().strip()
            if name in ('agy','antigravity','antigravity-cli'):
                agy = True
            elif name == 'claude':
                records.extend(claude(proc))
            elif name == 'codex':
                for fd in (proc/'fd').iterdir():
                    try:
                        path = fd.readlink()
                        if path.is_relative_to(HOME/'.codex/sessions') and path.suffix=='.jsonl':
                            paths.add(path)
                    except OSError:
                        continue
        except (OSError,ValueError,TypeError):
            continue
    for name,source in [('codex',codex(paths)),('antigravity',antigravity() if agy else [])]:
        try:
            records.extend(source)
        except (OSError,ValueError,TypeError,AttributeError,sqlite3.Error):
            unavailable.add(name)
    return dict(events=records,unavailable=sorted(unavailable))


if __name__ == '__main__':
    print(json.dumps(snapshot()))
