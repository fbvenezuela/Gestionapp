// The three mailboxes (20261203000100_buzones.sql, spec of 03/12/2026 «Tests»): only the complaints operator reads a
// denuncia and what hangs from it (every other role, 360 and anon: 0 rows); every coordinator-only function refuses a
// denuncia's id for the coordinator; a corruption send writes no rate-limit row; a canary frase clave sent through every
// corruption path (send, files, consult, answer) appears in no text or jsonb column, storage key, outbox or captured
// server output; the code has 80 bits and the phrase check works; the public road map gives only cell centres with 3 or
// more vías reports, never a denuncia, another mailbox or anything finer than the cell; «Casos atendidos» refuses a
// denuncia. Invented data only.
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { asUser, type Sql } from '@/lib/db/core';
import { JPEG } from '../unit/fixtures/photos';
import { TEAM, makeWebTestDb, rateKey, receipt, sealed, submit, type WebTestDb, type Who } from './web-setup';

const h = vi.hoisted(() => ({
  trust: (process.env.TRUST_PROXY_HEADERS = 'true'),
  jar: new Map<string, { value: string; opts?: Record<string, unknown> }>(),
  ip: '198.51.100.7',
  afters: [] as (() => unknown)[],
}));
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'x-real-ip': h.ip }),
  cookies: async () => ({
    get: (n: string) => (h.jar.has(n) ? { name: n, value: h.jar.get(n)!.value } : undefined),
    set: (n: string, v: string, o?: Record<string, unknown>) => (o?.maxAge === 0 ? h.jar.delete(n) : h.jar.set(n, { value: v, opts: o })),
    delete: (n: string) => h.jar.delete(n),
  }),
}));
vi.mock('next/server', async (orig) => ({
  ...(await orig<typeof import('next/server')>()),
  after: (fn: () => unknown) => {
    h.afters.push(fn);
  },
}));

let t: WebTestDb;
let den: Awaited<ReturnType<typeof submit>>;
let denMessage: string;
let denFile: string;
let other: Awaited<ReturnType<typeof submit>>;

const call = (who: Who, fn: string, args: unknown[]) =>
  t.asWho(who, (sql) => sql.query(`select public.${fn}(${args.map((_, i) => `$${i + 1}`).join(', ')}) as v`, args));
const asAssistant = <T>(who: Who, fn: (sql: Sql) => Promise<T>) =>
  t.asWho(who, async (sql) => {
    await sql.query(`select set_config('app.caller', 'assistant', true)`);
    return fn(sql);
  });

beforeAll(async () => {
  t = await makeWebTestDb();
  (globalThis as { __fbBackend?: Promise<unknown> }).__fbBackend = Promise.resolve(t.backend);
  den = await submit(t, { type: 'denuncia', category: 'corrupcion-cobros-indebidos', contact: true, sector: 'Sector del hecho (prueba)', description: 'Lo que pasó, privado de punta a punta (prueba).' });
  other = await submit(t, { category: 'via-huecos', sector: 'Sector de la vía (prueba)', lat: 7.7, lng: -72.3 });
  const r = den.receipt;
  const m = await t.anon((sql) =>
    sql.one<{ v: { id: string } }>(`select citizen.add_citizen_message($1, $2, $3, $4, $5) as v`, [den.reference, r.digest, rateKey(), rateKey(), 'Un dato más del hecho (prueba).']),
  );
  denMessage = m!.v.id;
  const f = await t.anon((sql) =>
    sql.one<{ v: { id: string } }>(`select citizen.add_request_attachment($1, $2, $3, $4, $5, 'image/jpeg', 1000, 'sin_analizar', null) as v`, [
      den.reference, r.digest, rateKey(), rateKey(), `${crypto.randomUUID()}.jpg`,
    ]),
  );
  denFile = f!.v.id;
}, 120_000);

afterAll(() => {
  delete (globalThis as { __fbBackend?: unknown }).__fbBackend;
});

const AROUND = ['request_events', 'request_messages', 'request_attachments', 'request_supports'] as const;

describe('una denuncia: solo el operador de denuncias (decisión 2)', () => {
  it('el operador la lee, con su historia, sus mensajes, sus archivos y su contacto', async () => {
    expect(await t.asWho('complaints', (sql) => sql.query(`select id from public.requests where id = $1`, [den.id]))).toHaveLength(1);
    expect((await t.asWho('complaints', (sql) => sql.query(`select id from public.request_events where request_id = $1`, [den.id]))).length).toBeGreaterThan(0);
    expect(await t.asWho('complaints', (sql) => sql.query(`select id from public.request_messages where id = $1`, [denMessage]))).toHaveLength(1);
    expect(await t.asWho('complaints', (sql) => sql.query(`select id from public.request_attachments where id = $1`, [denFile]))).toHaveLength(1);
    expect(await t.asWho('complaints', (sql) => sql.query(`select * from public.request_contact($1)`, [den.id]))).toHaveLength(1);
  });

  it('nadie más lee ninguna fila: coordinación, jefe, administración, auditoría, responsables de área, la web y el equipo', async () => {
    const others: Who[] = ['coordinator', 'boss', 'admin', 'auditor', 'areaA', 'areaB', 'writer', 'publisher', ...TEAM.filter((w) => w !== 'boss')];
    for (const who of others) {
      expect(await t.asWho(who, (sql) => sql.query(`select 1 from public.requests where id = $1`, [den.id])), who).toEqual([]);
      for (const table of AROUND) {
        expect(await t.asWho(who, (sql) => sql.query(`select 1 from public.${table} where request_id = $1`, [den.id])), `${who} ${table}`).toEqual([]);
      }
      expect(await t.asWho(who, (sql) => sql.query(`select 1 from public.attended_publications where request_id = $1`, [den.id])), who).toEqual([]);
      await expect(t.asWho(who, (sql) => sql.query(`select * from public.request_contact($1)`, [den.id])), who).rejects.toThrow(/No puedes ver el contacto/);
      // Its trail is not in the one Administración and the auditor read.
      const trail = await t.asWho(who, (sql) => sql.query(`select 1 from public.audit_log where row_id = $1 or new_data ->> 'request_id' = $1`, [den.id]));
      expect(trail, who).toEqual([]);
      expect(await t.asWho(who, (sql) => sql.query(`select 1 from public.complaint_audit_log`)), who).toEqual([]);
    }
  });

  it('el asistente 360 tampoco, ni siquiera con el rol del operador; y la base escribe su rastro aparte', async () => {
    for (const who of ['complaints', 'coordinator', 'boss', 'admin'] as Who[]) {
      expect(await asAssistant(who, (sql) => sql.query(`select 1 from public.requests where id = $1`, [den.id])), who).toEqual([]);
      for (const table of AROUND) expect(await asAssistant(who, (sql) => sql.query(`select 1 from public.${table} where request_id = $1`, [den.id])), `${who} ${table}`).toEqual([]);
      expect(await asAssistant(who, (sql) => sql.query(`select 1 from public.complaint_audit_log`)), who).toEqual([]);
    }
    const all = await t.system((sql) => sql.query<{ n: number }>(`select count(*)::int as n from public.audit_log where row_id = $1 or new_data ->> 'request_id' = $1`, [den.id]));
    expect(all[0].n).toBe(0);
    expect((await t.asWho('complaints', (sql) => sql.query(`select 1 from public.complaint_audit_log where row_id = $1 or new_data ->> 'request_id' = $1`, [den.id]))).length).toBeGreaterThan(0);
  });

  it('anon no lee nada de las tablas', async () => {
    for (const table of ['requests', ...AROUND, 'request_contacts', 'complaint_audit_log', 'request_after_photos']) {
      await expect(t.anon((sql) => sql.query(`select 1 from public.${table} limit 1`)), table).rejects.toThrow(/permission denied/);
    }
  });

  it('cada función de la coordinación rechaza el id de una denuncia, con las mismas palabras que un caso que no existe', async () => {
    const id = den.id;
    const refusals: [string, unknown[]][] = [
      ['set_request_state', [id, 'en_revision', null, null]],
      ['assign_request', [id, null, t.idOf('coordinator'), null]],
      ['set_request_priority', [id, 'alta', null]],
      ['set_request_due', [id, new Date(Date.now() + 86_400_000), null]],
      ['reclassify_request', [id, 'reporte', t.category('agua'), 'Un motivo (prueba).']],
      ['add_request_message', [id, 'internal_note', 'Una nota (prueba).']],
      ['redact_request', [id, 'description', 'Un motivo (prueba).']],
      ['mark_request_spam', [id, 'Un motivo (prueba).']],
      ['erase_request_contact', [id, 'Un motivo (prueba).', null]],
      ['merge_request', [id, other.id, 'Un motivo (prueba).']],
      ['publish_attended', [id, 'Un resumen de lo atendido (prueba).', null]],
      ['withdraw_attended', [id, 'Un motivo (prueba).']],
      ['add_after_photo', [id, `${crypto.randomUUID()}.jpg`, 1000, 10, 10, true]],
    ];
    for (const [fn, args] of refusals) await expect(call('coordinator', fn, args), fn).rejects.toThrow();
    // The same words as for an id that does not exist.
    const ghost = crypto.randomUUID();
    for (const fn of ['set_request_state', 'add_request_message'] as const) {
      const a = await call('coordinator', fn, fn === 'set_request_state' ? [id, 'en_revision', null, null] : [id, 'internal_note', 'x']).catch((e: Error) => e.message);
      const b = await call('coordinator', fn, fn === 'set_request_state' ? [ghost, 'en_revision', null, null] : [ghost, 'internal_note', 'x']).catch((e: Error) => e.message);
      expect(a).toBe(b);
    }
    for (const fn of ['publish_attended'] as const) {
      const a = await call('coordinator', fn, [id, 'Un resumen de lo atendido (prueba).', null]).catch((e: Error) => e.message);
      const b = await call('coordinator', fn, [ghost, 'Un resumen de lo atendido (prueba).', null]).catch((e: Error) => e.message);
      expect(a).toBe(b);
    }
  });

  it('los avisos: una denuncia solo al operador de denuncias y sin su código', async () => {
    const { alertNotice, alertRecipients } = await import('@/lib/domain/attention');
    const staff = [
      { id: 'c1', coordinator: true, complaints: false, reports: false, areaIds: [] },
      { id: 'd1', coordinator: false, complaints: true, reports: false, areaIds: [] },
      { id: 'r1', coordinator: false, complaints: false, reports: true, areaIds: ['a'] },
    ];
    expect(alertRecipients({ type: 'denuncia', assigneeId: null, areaId: null }, staff)).toEqual(['d1']);
    const words = alertNotice({ reference: den.reference, reason: 'overdue', staleDays: 5, type: 'denuncia' });
    expect(JSON.stringify(words)).not.toContain(den.reference);
    expect(JSON.stringify(words)).not.toMatch(/AC-/);
  });
});

describe('enviar una denuncia no deja fila de límite (decisión 6)', () => {
  it('sin llaves de dispositivo ni de red, y la base no cuenta nada', async () => {
    const count = async () => (await t.system((sql) => sql.one<{ n: number }>(`select count(*)::int as n from public.rate_limits`)))!.n;
    const before = await count();
    const r = receipt();
    const out = await t.anon((sql) =>
      sql.one<{ v: { status: string } }>(
        `select citizen.submit_request(p_submission_key => $1, p_secret_digest => $2, p_device_key => null, p_ip_key => null, p_type => 'denuncia',
           p_category_id => $3, p_title => 'Otro hecho', p_description => 'Un hecho de corrupción contado sin datos de nadie (prueba).',
           p_municipality_id => $4) as v`,
        [r.submissionKey, r.digest, t.category('corrupcion-otro-hecho'), t.municipality('Junín')],
      ),
    );
    expect(out!.v.status).toBe('ok');
    expect(await count()).toBe(before);
    // Any other kind still needs its keys.
    await expect(submit(t, { device: '', ip: '' })).rejects.toThrow();
  });

  it('una petición no entra con una categoría de otro buzón, y la de vías vieja ya no se ofrece', async () => {
    await expect(submit(t, { type: 'peticion', category: 'agua' })).rejects.toThrow(/categoría/);
    await expect(submit(t, { type: 'denuncia', category: 'ayuda-otra' })).rejects.toThrow(/categoría/);
    await expect(submit(t, { category: 'vialidad' })).rejects.toThrow(/categoría/);
    expect((await submit(t, { category: 'via-derrumbes' })).status).toBe('ok');
  });
});

describe('el código y la frase clave (decisión 4)', () => {
  it('el código tiene 80 bits al azar y otro patrón que el viejo; la frase se compara sin mayúsculas, acentos ni signos', async () => {
    const { newCaseCode, phraseDigest, receiptGrantFor, generatePhraseText } = await import('@/lib/participation/codes');
    const { CASE_CODE_PATTERN, CROCKFORD } = await import('@/lib/participation/receipt-code');
    const codes = new Set(Array.from({ length: 500 }, () => newCaseCode()));
    expect(codes.size).toBe(500);
    for (const c of codes) expect(c).toMatch(CASE_CODE_PATTERN);
    // 16 characters of a 32-letter alphabet: 80 bits; every position takes every value over many codes.
    expect(16 * Math.log2(CROCKFORD.length)).toBe(80);
    const seen = new Set([...codes].map((c) => c.slice(3, 4)));
    expect(seen.size).toBeGreaterThan(20);
    const code = newCaseCode();
    const d = await phraseDigest(code, 'Caballo  verde, LUNA río');
    expect(d).toMatch(/^[0-9a-f]{64}$/);
    expect(await phraseDigest(code, 'caballo verde luna rio')).toBe(d);
    expect(await phraseDigest(code, 'caballo verde luna mar')).not.toBe(d);
    expect(await phraseDigest(newCaseCode(), 'caballo verde luna rio')).not.toBe(d);
    expect(await receiptGrantFor(code.toLowerCase().replace(/-/g, ' '), 'caballo verde luna río')).toEqual({ reference: code, digest: d });
    expect(await receiptGrantFor('AC-XXXX', 'caballo verde luna rio')).toBeNull();
    expect(generatePhraseText().split(' ')).toHaveLength(4);
  });
});

describe('la frase canario por todos los caminos de una denuncia no queda en ninguna parte', () => {
  it('ni en una columna de texto o jsonb, ni en el almacenamiento, ni en el buzón de salida, ni en lo que escribe el servidor', async () => {
    const CANARY = 'canariozq';
    const phrase = `${CANARY} montana rio verde azul`;
    const logged: string[] = [];
    const spies = (['log', 'error', 'warn', 'info'] as const).map((k) =>
      vi.spyOn(console, k).mockImplementation((...a: unknown[]) => {
        logged.push(a.map(String).join(' '));
      }),
    );
    try {
      const mb = await import('@/lib/actions/participation-mailbox');
      const { openUpload } = await import('@/lib/participation/codes');
      const start = mb.startStep(Date.now() - 10_000);
      if (!start.ok) throw new Error(start.error);
      const sent = await mb.sendStep(
        {
          paso: 'enviar', buzon: 'corrupcion', key: start.key, fillToken: start.fillToken, proof: null, turnstile: null,
          phrase: { kind: 'own', text: phrase }, sumarse: false,
          request: {
            type: 'denuncia', categoryId: t.category('corrupcion-cobros-indebidos'), title: 'Cobros indebidos',
            description: 'Me cobraron por un trámite gratuito (prueba).', municipalityId: t.municipality('Junín'), privacyAccepted: true,
            anonymous: true,
          },
        },
        { ip: h.ip, demo: false },
      );
      if (!sent.ok) throw new Error(sent.error);
      expect(sent.reference).toMatch(/^AC-[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/);
      // A photo with the upload token.
      const core = await import('@/lib/actions/participation-core');
      const grant = openUpload(sent.uploadToken)!;
      const keys = await core.rateKeys(`caso:${grant.reference}`);
      const up = await core.attachFile(grant, keys, { name: `${CANARY}.jpg`, bytes: JPEG }, null, { photosOnly: true });
      expect(up.status).toBe(200);
      // Consult with code + phrase, then a message and a file from the consultation.
      const actions = await import('@/lib/actions/participation');
      const fd = new FormData();
      fd.set('reference', sent.reference);
      fd.set('secret', phrase);
      expect(await actions.openCase(null, fd)).toBeNull();
      const msg = new FormData();
      msg.set('body', 'Agrego un dato del hecho (prueba).');
      const added = await actions.addCaseInfo(null, msg);
      expect(added).toMatchObject({ status: 'ok' });
      // A wrong phrase: the same «not found».
      const bad = new FormData();
      bad.set('reference', sent.reference);
      bad.set('secret', `${CANARY} otra frase distinta mala`);
      expect(await actions.openCase(null, bad)).toMatchObject({ status: 'error', error: 'No hay ninguna solicitud con esos datos.' });
      for (const fn of h.afters.splice(0)) await fn();

      // Every text, varchar and jsonb column of every table of the app.
      const cols = await t.system((sql) =>
        sql.query<{ s: string; tb: string; c: string }>(
          `select table_schema as s, table_name as tb, column_name as c from information_schema.columns
            where table_schema in ('public', 'citizen', 'auth', 'storage') and data_type in ('text', 'character varying', 'jsonb', 'json', 'ARRAY')
              and table_name in (select table_name from information_schema.tables where table_type = 'BASE TABLE' and table_schema = columns.table_schema)`,
        ),
      );
      expect(cols.length).toBeGreaterThan(100);
      const hits: string[] = [];
      for (const c of cols) {
        const r = await t.system((sql) => sql.one<{ n: number }>(`select count(*)::int as n from "${c.s}"."${c.tb}" where "${c.c}"::text ilike $1`, [`%${CANARY}%`]));
        if (r!.n) hits.push(`${c.s}.${c.tb}.${c.c}`);
      }
      expect(hits).toEqual([]);
      // Nor the phrase's words together in the outbox, the stored file names or the server's output.
      const { localFilesRoot } = await import('@/lib/storage/local-files');
      const root = localFilesRoot();
      const names = fs.existsSync(root) ? fs.readdirSync(root, { recursive: true }).map(String) : [];
      expect(names.filter((n) => n.includes(CANARY))).toEqual([]);
      expect(logged.filter((l) => l.includes(CANARY) || l.includes(sent.reference))).toEqual([]);
    } finally {
      for (const s of spies) s.mockRestore();
    }
  });
});

describe('el mapa público de vías (decisión 10)', () => {
  it('solo centros de celda con 3 o más reportes de vías; nunca una denuncia, otro buzón ni nada más fino que la celda', async () => {
    const mk = async (category: string, lat: number | null, lng: number | null, municipality = 'Bolívar') => {
      const s = await submit(t, { category, lat, lng, municipality, sector: `Sector del mapa ${crypto.randomUUID().slice(0, 6)} (prueba)` });
      // Counted once the team looked at it or 48 hours after it arrived.
      await t.system((sql) => sql.query(`update public.requests set first_response_at = now() where id = $1`, [s.id]));
      return s;
    };
    // Cell 7.83 / -72.18 (Bolívar): three vías reports (different categories, a few hundred metres apart).
    const a = [await mk('via-huecos', 7.8312, -72.1855), await mk('via-alumbrado', 7.8347, -72.1821), await mk('via-drenajes', 7.8389, -72.1872)];
    // Cell 7.85 / -72.15: only two (counted in the table, never drawn).
    await mk('via-huecos', 7.8512, -72.1555);
    await mk('via-puentes', 7.8544, -72.1511);
    // In the first cell too, but not vías: a water report (another mailbox) and a merged duplicate.
    await mk('agua', 7.8333, -72.1833);
    const dup = await mk('via-huecos', 7.8301, -72.1801);
    await t.system(async (sql) => {
      await sql.query(`select set_config('app.trusted_update', 'on', true)`);
      await sql.query(`update public.requests set duplicate_of = $2, state = 'cerrado' where id = $1`, [dup.id, a[0].id]);
    });
    // A fresh report (under 48 hours, nobody looked at it): not yet.
    await submit(t, { category: 'via-huecos', lat: 7.8355, lng: -72.1866, municipality: 'Bolívar', sector: 'Sector reciente (prueba)' });
    // The photo of the «después» makes one «arreglado».
    await t.system((sql) =>
      sql.query(`insert into public.request_after_photos (request_id, storage_key, bytes, width, height, reviewed) values ($1, $2, 1000, 10, 10, true)`, [
        a[2].id, `${crypto.randomUUID()}.jpg`,
      ]),
    );
    const map = await t.anon(async (sql) => (await sql.one<{ v: { cells: Record<string, number>[]; municipalities: Record<string, unknown>[]; totals: Record<string, number> } }>(`select citizen.road_map(null) as v`))!.v);
    const cell = map.cells.find((c) => c.lat === 7.835 && c.lng === -72.185);
    expect(cell).toEqual({ lat: 7.835, lng: -72.185, recibido: 2, enCamino: 0, arreglado: 1 });
    expect(map.cells.find((c) => c.lat === 7.855)).toBeUndefined();
    for (const c of map.cells) {
      expect(c.recibido + c.enCamino + c.arreglado).toBeGreaterThanOrEqual(3);
      // The centre of a cell of 0.01°: three decimals ending in 5.
      expect(Math.round(c.lat * 1000) % 10).toBe(5);
      expect(Math.round(Math.abs(c.lng) * 1000) % 10).toBe(5);
      expect(Object.keys(c).sort()).toEqual(['arreglado', 'enCamino', 'lat', 'lng', 'recibido']);
    }
    const bolivar = map.municipalities.find((m) => m.name === 'Bolívar') as Record<string, number> | undefined;
    expect(bolivar).toMatchObject({ recibido: 4, enCamino: 0, arreglado: 1 });
    const text = JSON.stringify(map);
    expect(text).not.toMatch(/AC-|prueba|Sector|7\.83\d\d|denuncia/i);
    // A denuncia never counts (it never has a point either): the totals equal the vías alone.
    expect(map.totals.recibido + map.totals.enCamino + map.totals.arreglado).toBe(map.municipalities.reduce((n, m) => n + Number(m.recibido) + Number(m.enCamino) + Number(m.arreglado), 0));
  });

  it('el asistente no lo lee y nadie fuera de anon lo llama', async () => {
    await expect(asAssistant('admin', (sql) => sql.query(`select citizen.road_map(null)`))).rejects.toThrow();
    await expect(t.asWho('coordinator', (sql) => sql.query(`select citizen.road_map(null)`))).rejects.toThrow(/permission denied/);
    const priv = await t.system((sql) =>
      sql.one<{ pub: boolean; anon: boolean }>(
        `select has_function_privilege('public', 'citizen.road_map(date)', 'execute') as pub, has_function_privilege('anon', 'citizen.road_map(date)', 'execute') as anon`,
      ),
    );
    expect(priv).toEqual({ pub: false, anon: true });
  });
});

describe('«¿Se suma?» del Reporte de vías (decisión 12)', () => {
  it('cuenta los abiertos de la misma categoría a 100 m con punto guardado; sumarse da un comprobante propio; nunca un id', async () => {
    const at = { lat: 7.9001, lng: -72.4001 };
    const a = await submit(t, { category: 'via-puentes', lat: at.lat, lng: at.lng, municipality: 'Junín', sector: 'Sector del puente (prueba)' });
    // About 60 m away, same category: counts; another category or 300 m away: does not.
    await submit(t, { category: 'via-puentes', lat: 7.9006, lng: -72.4001, municipality: 'Junín', sector: 'Otro sector del puente (prueba)' });
    await submit(t, { category: 'via-drenajes', lat: 7.9001, lng: -72.4002, municipality: 'Junín', sector: 'Sector del drenaje (prueba)' });
    const similar = (lat: number, lng: number, category = 'via-puentes') =>
      t.anon(async (sql) => (await sql.one<{ v: Record<string, unknown> }>(`select citizen.similar_road($1, $2, $3, $4, $5) as v`, [rateKey(), rateKey(), t.category(category), lat, lng]))!.v);
    expect(await similar(at.lat, at.lng)).toEqual({ status: 'ok', count: 2 });
    expect(await similar(7.9028, -72.4001)).toEqual({ status: 'ok', count: 0 });
    expect(await similar(at.lat, at.lng, 'via-senalizacion')).toEqual({ status: 'ok', count: 0 });
    const r = receipt();
    const joined = await t.anon(async (sql) =>
      (await sql.one<{ v: { status: string; kind: string; reference: string } }>(
        `select citizen.join_road($1, $2, $3, $4, $5, $6, $7, $8) as v`,
        [r.submissionKey, r.digest, rateKey(), rateKey(), 'AC-SVMA-7Q2K-4BNE-W8RT', t.category('via-puentes'), at.lat, at.lng],
      ))!.v);
    expect(joined).toMatchObject({ status: 'ok', kind: 'support', reference: 'AC-SVMA-7Q2K-4BNE-W8RT' });
    expect(JSON.stringify(joined)).not.toContain(a.id);
    expect((await t.system((sql) => sql.one<{ n: number }>(`select support_count as n from public.requests where id = $1`, [a.id])))!.n).toBe(1);
    // Nothing open there: «none», and the app files the person's own report.
    const r2 = receipt();
    const none = await t.anon(async (sql) =>
      (await sql.one<{ v: { status: string } }>(`select citizen.join_road($1, $2, $3, $4, $5, $6, $7, $8) as v`, [
        r2.submissionKey, r2.digest, rateKey(), rateKey(), 'AC-SVMA-9QXP-4BNE-W8RT', t.category('via-puentes'), 8.5, -71.5,
      ]))!.v);
    expect(none).toEqual({ status: 'none' });
  });
});

describe('«Casos atendidos» y la foto del después', () => {
  it('una denuncia nunca se publica, ni con el operador', async () => {
    await expect(call('coordinator', 'publish_attended', [den.id, 'Un resumen de lo atendido (prueba).', null])).rejects.toThrow(/No encontramos/);
    await expect(call('complaints', 'publish_attended', [den.id, 'Un resumen de lo atendido (prueba).', null])).rejects.toThrow(/coordinación/);
  });

  it('la foto del después: Administración, la coordinación o el responsable del área, con la revisión marcada; solo en vías', async () => {
    const via = await submit(t, { category: 'via-huecos', sector: 'Sector de la foto (prueba)' });
    const key = () => `${crypto.randomUUID()}.jpg`;
    await expect(call('admin', 'add_after_photo', [via.id, key(), 1000, 10, 10, false])).rejects.toThrow(/Marque que revisó/);
    await call('admin', 'add_after_photo', [via.id, key(), 1000, 10, 10, true]);
    await call('coordinator', 'add_after_photo', [via.id, key(), 1000, 10, 10, true]);
    await expect(call('areaA', 'add_after_photo', [via.id, key(), 1000, 10, 10, true])).rejects.toThrow(/que usted atiende/);
    await call('areaB', 'add_after_photo', [via.id, key(), 1000, 10, 10, true]);
    for (const who of ['writer', 'auditor', 'boss', 'social'] as Who[]) await expect(call(who, 'add_after_photo', [via.id, key(), 1000, 10, 10, true]), who).rejects.toThrow();
    const water = await submit(t, { category: 'agua', sector: 'Sector del agua (prueba)' });
    await expect(call('coordinator', 'add_after_photo', [water.id, key(), 1000, 10, 10, true])).rejects.toThrow(/reporte de vías/);
    // Who reads the row.
    for (const who of ['admin', 'coordinator', 'areaB'] as Who[]) expect(await t.asWho(who, (sql) => sql.query(`select 1 from public.request_after_photos where request_id = $1`, [via.id])), who).toHaveLength(1);
    for (const who of ['areaA', 'writer', 'auditor', 'complaints'] as Who[]) expect(await t.asWho(who, (sql) => sql.query(`select 1 from public.request_after_photos where request_id = $1`, [via.id])), who).toEqual([]);
    expect(await asUser(t.backend, { sub: t.idOf('admin'), aal: 'aal1' }, (sql) => sql.query(`select 1 from public.request_after_photos`))).toEqual([]);
  });

  it('el contacto sellado de las pruebas sigue con su forma', () => {
    expect(sealed()).toMatch(/^demo:/);
    expect(path.sep).toBeTruthy();
  });
});
