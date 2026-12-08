"""Construye el banco de preguntas del Generador de exámenes del English Lab.
Lee los datos que ya usa el lab (Student's Book, Workbook) y escribe english-lab/exam/bank/<libro>.js
Uso: python3 tools/build_exam_bank.py"""
import json, re, glob, os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EL = os.path.join(ROOT, 'english-lab')
BOOKS = [('junior-a1', 'Junior A1', 'junior/a1'), ('junior-a2', 'Junior A2', 'junior/a2'), ('junior-b1', 'Junior B1', 'junior/b1'),
         ('teen-a1', 'Teen A1', 'teen/a1'), ('teen-a2', 'Teen A2', 'teen/a2'), ('teen-b1', 'Teen B1', 'teen/b1')]

def load_js(path, var):
    out = subprocess.run(['node', '-e', f"global.window={{}};require({json.dumps(path)});process.stdout.write(JSON.stringify(window.{var}))"], capture_output=True, text=True)
    return json.loads(out.stdout) if out.stdout else None

def clean(t):
    return re.sub(r'\s+', ' ', str(t)).strip()

def gap_lines(u):
    """Diálogo con huecos → líneas completas y huecos (frase con ___ + respuesta + pista)."""
    full, gaps = [], []
    ans = u.get('ansT') or {}
    for ln in u.get('lines') or []:
        txt, gtxt, num, hint = '', '', None, ''
        for p in ln.get('parts', []):
            if isinstance(p, str): txt += p; gtxt += p
            elif 'num' in p: num = p['num']
            elif 'gap' in p:
                a = ans.get(num or '', '')
                if num and a:
                    gaps.append(None)  # marcador, se llena abajo
                    gaps[-1] = {'who': ln.get('who', ''), 'pre': gtxt, 'ans': a, 'hint': p['gap']}
                    txt += a; gtxt += '§' + str(len(gaps) - 1) + '§'
                else:
                    txt += p['gap']; gtxt += p['gap']
        full.append([ln.get('who', ''), clean(txt)])
        # convertir la línea con marcadores en una frase con ___ por cada hueco
        for m in re.finditer(r'§(\d+)§', gtxt):
            k = int(m.group(1))
            s = re.sub(r'§(\d+)§', lambda x: ' ___ ' if int(x.group(1)) == k else ' ' + gaps[int(x.group(1))]['ans'] + ' ', gtxt)
            s = re.sub(r'\s+([,.!?;:])', r'\1', re.sub(r'\s+', ' ', s))
            gaps[k]['line'] = clean(s)
            gaps[k]['full'] = clean(txt)
    return full, [g for g in gaps if g and g.get('line') and '___' in g['line']]

def reading(u):
    ans = u.get('ansR') or {}
    qs = {}
    for q in (u.get('qa') or []) + (u.get('qb') or []):
        m = re.match(r'\s*(\d+)\.\s*(.*)', q)
        if m: qs[m.group(1)] = clean(m.group(2))
    tf, qa = [], []
    for k, a in ans.items():
        q = qs.get(k)
        if not q: continue
        a = clean(a)
        if a in ('T', 'F'):
            tf.append([re.sub(r'\s*_{2,}\s*$', '', q).strip(), a == 'T'])
        elif q.endswith('?') and q[:1].isupper() and len(a) > 1 and not re.match(r'^[A-Z](\s|\(|$)', a):
            qa.append([q, a])
    return tf, qa

def sentences(paras):
    out = []
    for p in paras or []:
        p = re.sub(r'^[A-ZÁÉÍÓÚa-z][\w ,]*?\d*\s*:\s*', '', p)  # "Leo, 14: …" / "Maya: …"
        for s in re.findall(r'[^.!?]+[.!?]', p):
            s = clean(s)
            n = len(s.split())
            if 4 <= n <= 9 and not re.search(r'["“”]', s): out.append(s)
    return out

def words(u):
    m = re.search(r'Words?:\s*([^.]+)', u.get('setting', ''))
    return [clean(w) for w in m.group(1).split(',')] if m else []

def wb_units(code, path):
    """Workbook: Teen → wbdata.js (window.WB) · Junior → JSON dentro de cada página (window.LD)."""
    res = {}
    f = os.path.join(EL, path, 'workbook', 'wbdata.js')
    if os.path.exists(f):
        for w in load_js(f, 'WB') or []:
            if w.get('lines') and w.get('qs'):
                res.setdefault(w['n'], []).append({'lines': [[l.get('who', ''), clean(l.get('text', ''))] for l in w['lines']], 'qs': w['qs'], 'title': w.get('title', '')})
    for f in sorted(glob.glob(os.path.join(EL, path, 'wb', 'unit-*', 'index.html'))):
        n = int(re.search(r'unit-(\d+)', f).group(1))
        m = re.search(r'window\.LD=(\{.*?\});?</script>', open(f, encoding='utf-8').read(), re.S)
        if not m: continue
        d = json.loads(m.group(1))
        qs = []
        for t in d.get('tasks', []):
            if t.get('type') == 'mc': qs += t.get('qs', [])
        if d.get('lines') and qs:
            res.setdefault(n, []).append({'lines': [[a, clean(b)] for a, b in d['lines']], 'qs': qs, 'title': d.get('title', '')})
    return res

total = {}
for code, title, path in BOOKS:
    data = load_js(os.path.join(EL, path, 'book', 'data.js'), 'B1') or []
    wb = wb_units(code, path)
    units = []
    for u in data:
        full, gaps = gap_lines(u)
        tf, qa = reading(u)
        sents = sentences(u.get('paras'))
        sound = [clean(re.sub(r'^[^:]{0,40}:\s*', '', s)) for s in (u.get('sound') or []) if re.search(r'[a-z]{3,}', s) and '/' not in s]
        sound = [s for s in sound if 3 <= len(s.split()) <= 12 and not s.startswith('“') or 'twister' in s.lower()]
        talk = [clean(re.sub(r'^[\W\d.]+\s*', '', p)) for p in (u.get('pairs') or [])]
        w = u.get('write') or {}
        units.append({
            'n': u['n'], 't': clean(u.get('title', '')), 'sub': clean(u.get('sub', '')),
            'dlg': full, 'gaps': gaps, 'words': words(u),
            'rt': clean(u.get('rtitle', '')), 'paras': [clean(p) for p in (u.get('paras') or [])], 'tf': tf, 'qa': qa, 'sents': sents,
            'sound': [re.sub(r'^.*?(twister|Practice|Say it fast!?)[^:]*:\s*', '', s, flags=re.I).strip('“” ') for s in sound][:3],
            'talk': talk[:6],
            'wsents': [x for x in (clean(y) for y in re.findall(r'.+?[.!?](?=\s|$)', re.sub(r'\s+([.!?,])', r'\1', clean(w.get('model', ''))))) if 4 <= len(x.split()) <= 11],
            'wtask': clean(w.get('task_title', '')), 'wcells': [clean(c) for c in (w.get('cells') or [])][:4], 'wmodel': clean(w.get('model', '')),
            'wb': wb.get(u['n'], [])
        })
    os.makedirs(os.path.join(EL, 'exam', 'bank'), exist_ok=True)
    with open(os.path.join(EL, 'exam', 'bank', code + '.js'), 'w', encoding='utf-8') as f:
        f.write('/* Banco del Generador de exámenes · ' + title + ' · generado por tools/build_exam_bank.py */\n')
        f.write('window.EXBANK=' + json.dumps({'code': code, 'title': title, 'units': units}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    total[code] = {'units': len(units), 'gaps': sum(len(x['gaps']) for x in units), 'tf': sum(len(x['tf']) for x in units), 'qa': sum(len(x['qa']) for x in units),
                   'sents': sum(len(x['sents']) for x in units), 'wbq': sum(len(q['qs']) for x in units for q in x['wb']), 'sound': sum(len(x['sound']) for x in units), 'talk': sum(len(x['talk']) for x in units)}
for k, v in total.items(): print(k, v)
