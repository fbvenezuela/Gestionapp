// Reportes de comunicación (04/12/2026): a director reads and writes only his unit's reports; Redes, the boss and
// Administración read all; nobody else reads any. All data here is invented.
import { describe, it, expect, beforeAll } from 'vitest';
import { makeTestDb, type TestDb } from './setup';
import type { DemoUserKey } from '@/lib/db/seed-demo';

let t: TestDb;
beforeAll(async () => {
  t = await makeTestDb();
});

const count = async (who: DemoUserKey, where = 'true') =>
  (await t.as(who, (sql) => sql.one<{ n: number }>(`select count(*)::int as n from public.comms_reports where ${where}`)))!.n;
const total = async () => (await t.system((sql) => sql.one<{ n: number }>(`select count(*)::int as n from public.comms_reports`)))!.n;
const insertMuni = (who: DemoUserKey, municipality: string) =>
  t.as(who, (sql) =>
    sql.one<{ id: string }>(
      `insert into public.comms_reports (kind, municipality, activity_name, activity_type) values ('alcaldia', $1, 'Prueba (demo)', 'entrega') returning id`,
      [municipality],
    ),
  );

describe('reportes de comunicación', () => {
  it('el director de alcaldía ve y carga los de todas las alcaldías, no los de las instituciones', async () => {
    const all = await total();
    const mine = await count('commsMunicipal');
    expect(mine).toBeGreaterThan(0);
    expect(mine).toBeLessThan(all);
    expect(await count('commsMunicipal', `kind <> 'alcaldia'`)).toBe(0);
    expect(await insertMuni('commsMunicipal', 'San Cristóbal')).toBeTruthy();
    expect(await insertMuni('commsMunicipal', 'Cárdenas')).toBeTruthy();
    // His photo goes only to his own report.
    const r = await insertMuni('commsMunicipal', 'San Cristóbal');
    await t.as('commsMunicipal', (sql) =>
      sql.query(`insert into public.comms_report_photos (report_id, mime, bytes) values ($1, 'image/jpeg', '\\xffd8ff'::bytea)`, [r!.id]),
    );
  });

  it('el director de institución no ve los de alcaldías ni carga por un municipio', async () => {
    expect(await count('commsInstitution')).toBeGreaterThan(0);
    expect(await count('commsInstitution', `kind = 'alcaldia'`)).toBe(0);
    await expect(insertMuni('commsInstitution', 'San Cristóbal')).rejects.toThrow();
  });

  it('Redes, el jefe y administración ven todos', async () => {
    const all = await total();
    for (const who of ['social', 'boss', 'admin'] as DemoUserKey[]) expect(await count(who)).toBe(all);
    await expect(insertMuni('boss', 'San Cristóbal')).rejects.toThrow();
  });

  it('los demás roles no ven ninguno', async () => {
    for (const who of ['politics', 'camera', 'dispatch', 'ivt'] as DemoUserKey[]) {
      expect(await count(who)).toBe(0);
      const p = await t.as(who, (sql) => sql.one<{ n: number }>(`select count(*)::int as n from public.comms_report_photos`));
      expect(p!.n).toBe(0);
    }
  });

  it('el director no cambia su unidad', async () => {
    await expect(t.as('commsMunicipal', (sql) => sql.query(`update public.comms_members set municipality = 'Cárdenas'`))).resolves.toBeDefined();
    const m = await t.system((sql) => sql.one<{ municipality: string }>(`select municipality from public.comms_members where user_id = $1`, [t.ids.commsMunicipal]));
    expect(m!.municipality).toBe('San Cristóbal');
  });
});
