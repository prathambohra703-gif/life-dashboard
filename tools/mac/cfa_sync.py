#!/usr/bin/env python3
"""Daily CFA notes sync: send new, changed and deleted Markdown notes from the Obsidian vault to the dashboard.
Python standard library only. Flags: --dry-run (show, send nothing), --all (resend everything)."""
import argparse, datetime, hashlib, json, os, subprocess, sys, urllib.error, urllib.request

KEYCHAIN = 'life-dashboard-cfa-sync'
MAX_NOTES, MAX_BYTES, HARD_BYTES, MAX_MD, MAX_DEL = 40, 4 * 1024 * 1024, 5 * 1024 * 1024, 1536 * 1024, 200
LOG_LIMIT = 1024 * 1024


def support_dir():
    return os.path.expanduser('~/Library/Application Support/LifeDashboard')


def log_path():
    return os.path.expanduser('~/Library/Logs/LifeDashboard/cfa_sync.log')


def get_token():
    r = subprocess.run(['security', 'find-generic-password', '-s', KEYCHAIN, '-w'], capture_output=True, text=True)
    token = r.stdout.strip()
    if r.returncode != 0 or not token:
        raise RuntimeError('sync token not found in Keychain (item %s)' % KEYCHAIN)
    return token


def units(s):
    """Length as the server counts it (UTF-16 units)."""
    return len(s.encode('utf-16-le', 'surrogatepass')) // 2


def cut(s, n):
    while units(s) > n:
        s = s[:-1]
    return s


def title_of(md, filename):
    lines = md.lstrip('\ufeff').splitlines()
    start = 0
    if lines and lines[0].strip() == '---':
        for i in range(1, len(lines)):
            if lines[i].strip() in ('---', '...'):
                for line in lines[1:i]:
                    if line.startswith('title:'):
                        t = line[6:].strip()
                        if len(t) > 1 and t[0] == t[-1] and t[0] in '"\'':
                            t = t[1:-1].strip()
                        if t and t not in ('|', '>'):
                            return cut(t, 200)
                start = i + 1
                break
    fence = False
    for line in lines[start:]:
        if line.lstrip().startswith(('```', '~~~')):
            fence = not fence
        elif not fence and line.startswith('# ') and line[2:].strip():
            return cut(line[2:].strip(), 200)
    return cut(filename[:-3], 200)


def fail_walk(err):
    # os.walk ignores errors by default; a folder we cannot read must not look like deleted notes
    raise err


def scan(vault, include):
    """Return ({id: note}, [(id, reason) for files on disk that cannot be sent])."""
    if not os.path.isdir(vault):
        raise RuntimeError('vault folder not found')
    roots = [os.path.join(vault, f) for f in include] if include else [vault]
    notes, skipped = {}, []
    for root in roots:
        if not os.path.isdir(root):
            raise RuntimeError('folder not found in vault: %s' % os.path.relpath(root, vault))
        for folder, dirs, files in os.walk(root, onerror=fail_walk):
            dirs[:] = sorted(d for d in dirs if not d.startswith(('.', '_')) and d not in ('templates', 'Templates'))
            for name in sorted(files):
                if name.startswith(('.', '_')) or not name.endswith('.md'):
                    continue
                full = os.path.join(folder, name)
                path = os.path.relpath(full, vault).replace(os.sep, '/')
                nid = 'CFA|' + path
                if units(path) > 300 or '\\' in path or any(ord(c) < 32 or 127 <= ord(c) < 160 for c in path):
                    skipped.append((nid, 'file name too long or has characters that are not allowed'))
                    continue
                try:
                    with open(full, 'rb') as f:
                        raw = f.read(MAX_MD + 1)
                    mtime = os.stat(full).st_mtime_ns // 1000000
                except OSError as e:
                    skipped.append((nid, 'could not read (%s)' % (e.strerror or 'error')))
                    continue
                md = raw.decode('utf-8', 'replace').replace('\x00', '')
                if len(raw) > MAX_MD or len(md.encode('utf-8')) > MAX_MD:
                    skipped.append((nid, 'larger than 1.5 MB'))
                    continue
                notes[nid] = {'id': nid, 'course': 'CFA', 'path': path, 'title': title_of(md, name),
                              'kind': 'cfa', 'md': md, 'updatedAt': max(1, mtime)}
    return notes, skipped


def digest(note):
    return hashlib.sha256((note['title'] + '\0' + note['md']).encode('utf-8')).hexdigest()


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode('utf-8')


def batches(puts):
    batch, size = [], 20
    for n in puts:
        s = len(encode(n)) + 1
        if batch and (len(batch) >= MAX_NOTES or size + s > MAX_BYTES):
            yield batch
            batch, size = [], 20
        batch.append(n)
        size += s
    if batch:
        yield batch


def post(url, token, body):
    req = urllib.request.Request(url, data=encode(body), method='POST',
                                 headers={'x-sync-token': token, 'content-type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            reply = json.loads(r.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        try:
            why = str(json.loads(e.read().decode('utf-8')).get('error', ''))[:400]
        except Exception:
            why = ''
        raise RuntimeError(('server said %d %s' % (e.code, why)).strip())
    if not isinstance(reply, dict) or reply.get('ok') is not True:
        raise RuntimeError('unexpected reply from server')


def load_json(path, default=None):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except FileNotFoundError:
        if default is not None:
            return default
        raise


def save_state(path, state):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path + '.tmp', 'w', encoding='utf-8') as f:
        json.dump(state, f)
    os.replace(path + '.tmp', path)


def log(line):
    path = log_path()
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'a', encoding='utf-8') as f:
        f.write('%s %s\n' % (datetime.datetime.now().isoformat(timespec='seconds'), line.replace('\n', ' ')))
    if os.path.getsize(path) > LOG_LIMIT:
        with open(path, 'rb') as f:
            data = f.read()
        tail = data[len(data) // 2:]
        with open(path, 'wb') as f:
            f.write(tail[tail.find(b'\n') + 1:])


def main(argv=None):
    ap = argparse.ArgumentParser(description='Send CFA notes to the dashboard.')
    ap.add_argument('--dry-run', action='store_true', help='show what would be sent, send nothing')
    ap.add_argument('--all', action='store_true', help='resend every note')
    args = ap.parse_args(argv)
    sent = deleted = 0
    try:
        cfg = load_json(os.path.join(support_dir(), 'cfa_sync.json'))
        state_path = os.path.join(support_dir(), 'cfa_state.json')
        state = load_json(state_path, {})
        notes, skipped = scan(os.path.expanduser(cfg['vault']), cfg.get('include') or [])
        on_disk = set(notes) | set(i for i, _ in skipped)
        if state and not on_disk:
            raise RuntimeError('no notes found in the vault, so nothing was deleted. Check the vault folder')
        puts = [n for i, n in notes.items() if args.all or state.get(i) != digest(n)]
        for n in list(puts):
            if len(encode(n)) + 20 > HARD_BYTES:
                puts.remove(n)
                skipped.append((n['id'], 'too large to send'))
        dels = sorted(i for i in state if i not in on_disk)
        for i, why in skipped:
            print('skipped %s: %s' % (i, why))
        if args.dry_run:
            for n in puts:
                print('would send   %s  (%s)' % (n['id'], n['title']))
            for i in dels:
                print('would delete %s' % i)
            print('dry run: %d to send, %d to delete' % (len(puts), len(dels)))
            return 0
        if puts or dels:
            url, token = cfg['url'], get_token()
            for batch in batches(puts):
                post(url, token, {'put': batch})
                for n in batch:
                    state[n['id']] = digest(n)
                save_state(state_path, state)
                sent += len(batch)
            for k in range(0, len(dels), MAX_DEL):
                part = dels[k:k + MAX_DEL]
                post(url, token, {'del': part})
                for i in part:
                    state.pop(i, None)
                save_state(state_path, state)
                deleted += len(part)
        log('sent=%d deleted=%d errors=0 skipped=%d%s' % (
            sent, deleted, len(skipped), ''.join(' [%s: %s]' % s for s in skipped[:5])))
        print('sent %d, deleted %d' % (sent, deleted))
        return 0
    except Exception as e:  # one line in the log, never the token or note text
        msg = '%s: %s' % (type(e).__name__, e)
        if not args.dry_run:
            log('sent=%d deleted=%d errors=1 %s' % (sent, deleted, msg))
        print('error: ' + msg, file=sys.stderr)
        return 1


if __name__ == '__main__':
    sys.exit(main())
