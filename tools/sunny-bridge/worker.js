/*
 * Hadash Academy · Sunny bridge (Azure OpenAI in Microsoft Foundry)
 * Runs on Cloudflare Workers (free plan). It keeps the Azure key secret: the web page never
 * sees it. Study Island sends the conversation here, the bridge asks Azure and returns
 * Sunny's answer. It never stores conversations or personal data.
 *
 * If anything fails (no credit, Azure down, wrong code), the bridge answers with an error
 * and Study Island switches by itself to the free guided-practice mode.
 *
 * Settings in Cloudflare (Worker → Settings → Variables and Secrets):
 *   AZURE_KEY      (Secret)  API key from Microsoft Foundry — NEVER put it in the web page
 *   STUDENT_CODES  (Secret)  student codes (matrículas) separated by commas (HADASH-000000,...)
 *   TEACHER_CODE   (Secret)  the teacher's code: works on any device and can free student codes
 *   CLASS_CODE     (Secret)  the Study Island class code, so a personal code also opens the lessons
 * KV namespace binding:
 *   DEVICES        each student code is tied to the first device where it is typed
 *                  (key "dev:CODE" → {"device":"…","since":"2026-11-20"}). The teacher frees a
 *                  code from hadashacademy.github.io/maestra so the student can use another device.
 *                  The same namespace keeps the DELF simulator results of each student
 *                  (key "delf:CODE" → list of the last 50 results: scores only, no names).
 *                  English Lab exams made by the teacher: "exam:ID" (settings), "exams" (index),
 *                  "examres:ID" (results: scores, writing text and speaking transcript; no names).
 */

const AZURE_ENDPOINT = "https://mercedes-moronta22-1910-resource.openai.azure.com/openai/v1/chat/completions";
const MODEL = "gpt-4.1-mini";
const ALLOWED_ORIGIN = "https://hadashacademy.github.io";

const SAFETY = `You work for Hadash Academy, an English academy for Spanish-speaking children, teens and adults (levels A1 to C1). Follow the teacher instructions given in the first message of the conversation. If there are none, act as Sunny: a friendly English tutor who adapts to the student's level, gently corrects mistakes (show the correct sentence, explain briefly why) and ends with a short question. Never discuss romantic, sexual, violent or adult topics; if the student brings them up, kindly change the subject.`;

const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Cache-Control": "no-store",
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return new Response("Sunny is awake ☀️", { headers: cors });
    if ((request.headers.get("Origin") || "") !== ALLOWED_ORIGIN) return json({ error: "forbidden" }, 403);
    if (!env.AZURE_KEY) return json({ error: "not_configured" }, 503);

    let body;
    try { body = await request.json(); } catch { return json({ error: "bad_request" }, 400); }

    // ---- Matrícula: a student code works on ONE device; the teacher code works anywhere ----
    const up = v => String(v || "").trim().toUpperCase();
    const teacher = up(env.TEACHER_CODE);
    const studentCodes = String(env.STUDENT_CODES || "").split(",").map(up).filter(Boolean);
    const code = up(body.code).slice(0, 40);
    const device = String(body.device || "").trim().slice(0, 64);
    const isTeacher = !!teacher && code === teacher;

    // Teacher: DELF simulator results of every student (page /french-lab/delf/resultados.html)
    if (body.action === "delf_list") {
      if (!isTeacher) return json({ error: "invalid_code" }, 401);
      if (!env.DEVICES) return json({ error: "not_configured" }, 503);
      const students = await Promise.all(studentCodes.map(async c => ({ code: c, results: (await env.DEVICES.get("delf:" + c, "json")) || [] })));
      return json({ students }, 200);
    }

    // Teacher: English Lab exam generator (page /english-lab/exam/crear/)
    if (body.action === "exam_create" || body.action === "exam_list") {
      if (!isTeacher) return json({ error: "invalid_code" }, 401);
      if (!env.DEVICES) return json({ error: "not_configured" }, 503);
      const index = (await env.DEVICES.get("exams", "json")) || [];
      if (body.action === "exam_create") {
        const e = body.exam || {};
        const int = (v, a, b, d) => { const n = parseInt(v, 10); return isNaN(n) ? d : Math.max(a, Math.min(b, n)); };
        const BOOKS = ["junior-a1", "junior-a2", "junior-b1", "teen-a1", "teen-a2", "teen-b1"];
        const from = int(e.from, 1, 25, 1);
        const cfg = {
          title: String(e.title || "English exam").replace(/[<>]/g, "").slice(0, 80),
          book: BOOKS.includes(e.book) ? e.book : "teen-a1",
          from, to: int(e.to, from, 25, from), per: int(e.per, 2, 8, 5), min: int(e.min, 5, 120, 40),
          mode: e.mode === "practice" ? "practice" : "exam", date: new Date().toISOString(),
        };
        const abc = "abcdefghjkmnpqrstuvwxyz23456789";
        let id = ""; const rnd = crypto.getRandomValues(new Uint8Array(8));
        for (const b of rnd) id += abc[b % abc.length];
        await env.DEVICES.put("exam:" + id, JSON.stringify(cfg));
        index.push({ id, title: cfg.title, book: cfg.book, from: cfg.from, to: cfg.to, mode: cfg.mode, date: cfg.date });
        await env.DEVICES.put("exams", JSON.stringify(index.slice(-200)));
        return json({ id }, 200);
      }
      const exams = await Promise.all(index.map(async x => {
        const res = (await env.DEVICES.get("examres:" + x.id, "json")) || [];
        return body.full ? { ...x, results: res } : { ...x, results: res.length };
      }));
      return json({ exams }, 200);
    }

    // Teacher tools (page /maestra): list codes and free a code
    if (body.action === "status" || body.action === "release") {
      if (!isTeacher) return json({ error: "invalid_code" }, 401);
      if (!env.DEVICES) return json({ error: "not_configured" }, 503);
      if (body.action === "release") {
        const target = up(body.target);
        if (!studentCodes.includes(target)) return json({ error: "unknown_code" }, 404);
        await env.DEVICES.delete("dev:" + target);
        return json({ ok: true, released: target }, 200);
      }
      const list = await Promise.all(studentCodes.map(async c => {
        const v = await env.DEVICES.get("dev:" + c, "json");
        return { code: c, active: !!v, since: v ? v.since : null };
      }));
      return json({ codes: list }, 200);
    }

    if (!code || (!isTeacher && !studentCodes.includes(code))) return json({ error: "invalid_code" }, 401);
    if (!isTeacher) {
      if (!env.DEVICES) return json({ error: "not_configured" }, 503);
      if (!/^[a-z0-9-]{16,64}$/i.test(device)) return json({ error: "no_device" }, 400);
      const key = "dev:" + code;
      const saved = await env.DEVICES.get(key, "json");
      if (!saved) {
        // First use: tie the code to this device
        await env.DEVICES.put(key, JSON.stringify({ device, since: new Date().toISOString().slice(0, 10) }));
      } else if (saved.device !== device) {
        return json({ error: "other_device" }, 409);
      }
    }

    // Is this device still allowed? (pages ask this when they open)
    // Nombres de los estudiantes (los pone la maestra en su panel): así la matrícula trae el nombre sola
    if (body.action === "names_set") {
      if (!isTeacher) return json({ error: "invalid_code" }, 401);
      const src = body.names && typeof body.names === "object" ? body.names : {};
      const clean = {};
      Object.keys(src).slice(0, 500).forEach(k => { const c = up(k), n = String(src[k] || "").replace(/[<>]/g, "").trim().slice(0, 60); if (c && n) clean[c] = n; });
      await env.DEVICES.put("names", JSON.stringify(clean));
      return json({ ok: true, n: Object.keys(clean).length }, 200);
    }
    if (body.action === "check") {
      const names = (await env.DEVICES.get("names", "json")) || {};
      return json({ ok: true, role: isTeacher ? "teacher" : "student", name: names[code] || "" }, 200);
    }

    // English Lab exam: open the settings of one exam (student link …/english-lab/exam/?id=ID)
    if (body.action === "exam_get") {
      const id = String(body.id || "").replace(/[^a-z0-9]/g, "").slice(0, 12);
      const cfg = id ? await env.DEVICES.get("exam:" + id, "json") : null;
      if (!cfg) return json({ error: "not_found" }, 404);
      return json({ exam: cfg }, 200);
    }
    // English Lab exam: save one student's result (scores, writing text, speaking transcript)
    if (body.action === "exam_save") {
      const r = body.result || {};
      const id = String(r.exam || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 12);
      if (!id) return json({ error: "bad_request" }, 400);
      const sc = v => v === null || v === undefined ? null : Math.max(0, Math.min(25, Math.round(Number(v) * 2) / 2 || 0));
      const txt = (v, n) => String(v || "").replace(/[<>]/g, "").slice(0, n);
      const conv = (Array.isArray(r.conv) ? r.conv : []).slice(0, 30).map(c => ({ who: txt(c && c.who, 8), t: txt(c && c.t, 300) }));
      const crit = r.crit && typeof r.crit === "object" ? Object.fromEntries(["fluency", "vocabulary", "grammar", "pronunciation"].map(k => [k, Math.max(0, Math.min(5, Math.round(Number(r.crit[k]) * 2) / 2 || 0))])) : null;
      const clean = {
        rid: txt(r.id, 20), code, name: txt(r.name, 60), date: txt(r.date, 30), title: txt(r.title, 80), book: txt(r.book, 12), mode: r.mode === "practice" ? "practice" : "exam",
        l: sc(r.l), r: sc(r.r), w: sc(r.w), s: sc(r.s), total: Math.max(0, Math.min(100, parseInt(r.total, 10) || 0)),
        review: (Array.isArray(r.review) ? r.review : []).map(Number).filter(n => n >= 1 && n <= 25).slice(0, 6),
        leaves: Math.max(0, Math.min(999, parseInt(r.leaves, 10) || 0)),
        leaveTimes: (Array.isArray(r.leaveTimes) ? r.leaveTimes : []).map(t => txt(t, 8)).slice(0, 20),
        mins: Math.max(0, Math.min(600, parseInt(r.mins, 10) || 0)), noMic: !!r.noMic,
        texts: (Array.isArray(r.texts) ? r.texts : []).slice(0, 6).map(t => ({ k: t && t.k === "s" ? "s" : "w", q: txt(t && t.q, 200), a: txt(t && t.a, 700) })),
        conv, crit, note: txt(r.note, 400),
        wrong: (Array.isArray(r.wrong) ? r.wrong : []).slice(0, 40).map(x => ({ k: ["l", "r", "w", "s"].includes(x && x.k) ? x.k : "", q: txt(x && x.q, 200), a: txt(x && x.a, 160), c: txt(x && x.c, 160) })),
      };
      const key = "examres:" + id;
      const list = (await env.DEVICES.get(key, "json")) || [];
      if (!list.some(x => x.rid === clean.rid)) list.push(clean);
      await env.DEVICES.put(key, JSON.stringify(list.slice(-300)));
      return json({ ok: true }, 200);
    }

    // DELF simulator (French Lab): save one practice result for the teacher (scores only)
    if (body.action === "delf_save") {
      const r = body.result || {};
      const num = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) * 2) / 2 || 0));
      const txt = (v, n) => String(v || "").replace(/[<>]/g, "").slice(0, n);
      const conv = (Array.isArray(r.conv) ? r.conv : []).slice(0, 30).map(c => ({ who: txt(c && c.who, 8), t: txt(c && c.t, 300) }));
      const crit = r.crit && typeof r.crit === "object" ? Object.fromEntries(["fluency", "vocabulary", "grammar", "pronunciation"].map(k => [k, Math.max(0, Math.min(5, Math.round(Number(r.crit[k]) * 2) / 2 || 0))])) : null;
      const clean = {
        id: txt(r.id, 20), date: txt(r.date, 30), kind: /^(full|unit-[1-6])$/.test(r.kind) ? r.kind : "full",
        mode: r.mode === "exam" ? "exam" : "practice",
        co: num(r.co, 25), ce: num(r.ce, 25), pe: num(r.pe, 25), po: num(r.po, 25), total: num(r.total, 100),
        pass: !!r.pass, level: txt(r.level, 60),
        review: (Array.isArray(r.review) ? r.review : []).map(Number).filter(n => n >= 1 && n <= 6).slice(0, 6),
        leaves: Math.max(0, Math.min(999, parseInt(r.leaves, 10) || 0)),
        leaveTimes: (Array.isArray(r.leaveTimes) ? r.leaveTimes : []).map(t => txt(t, 8)).slice(0, 20),
        mins: Math.max(0, Math.min(600, parseInt(r.mins, 10) || 0)),
        conv, crit, note: txt(r.note, 400),
      };
      const key = "delf:" + code;
      const list = (await env.DEVICES.get(key, "json")) || [];
      if (!list.some(x => x.id === clean.id)) list.push(clean);
      await env.DEVICES.put(key, JSON.stringify(list.slice(-50)));
      return json({ ok: true }, 200);
    }

    // Study Island: a valid personal code also opens the lessons (returns the class code)
    if (body.action === "unlock") {
      if (!env.CLASS_CODE) return json({ error: "not_configured" }, 503);
      return json({ classCode: env.CLASS_CODE, role: isTeacher ? "teacher" : "student" }, 200);
    }

    // Only plain text turns, limited in number and size, so nobody can run up the bill
    const history = (Array.isArray(body.messages) ? body.messages : [])
      .filter(m => m && (m.role === "user" || m.role === "assistant"))
      .map(m => ({ role: m.role, content: String(m.content || "").slice(0, 6000) }));
    if (!history.length || history.length > 40) return json({ error: "bad_request" }, 400);

    let r;
    try {
      r = await fetch(AZURE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "api-key": env.AZURE_KEY },
        body: JSON.stringify({
          model: MODEL,
          messages: [{ role: "system", content: SAFETY }, ...history],
          max_tokens: 400,
          temperature: 0.7,
        }),
      });
    } catch {
      return json({ error: "azure_unreachable" }, 502);
    }
    if (!r.ok) return json({ error: "azure_" + r.status }, r.status === 429 ? 503 : 502);
    const data = await r.json().catch(() => null);
    const text = String(data?.choices?.[0]?.message?.content || "").trim();
    if (!text) return json({ error: "empty" }, 502);
    return json({ text, reply: text }, 200);
  },
};

function json(obj, status) {
  return new Response(JSON.stringify(obj), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
