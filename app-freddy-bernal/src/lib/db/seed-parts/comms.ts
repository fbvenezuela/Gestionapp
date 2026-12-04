import sharp from 'sharp';
import type { SeedCtx } from './context';
import { stableId } from './web';

// Reportes de comunicación (04/12/2026), INVENTED demo data: two directors (one of the Alcaldía de San Cristóbal, one
// of an invented institution), three invented institutions «(ejemplo)», and reports of the last 7 days from the
// metropolitan municipalities and two institutions. The photos are drawn here (solid shapes, no people, faces or text).

export const COMMS_DEMO_USERS = [
  { id: '00000000-0000-4000-8000-0000000000d1', key: 'commsMunicipal', email: 'director.alcaldia@demo.test', name: 'Director de Comunicación · San Cristóbal (demo)', roles: ['comms_municipal'], label: 'Director de Comunicación · Alcaldía' },
  { id: '00000000-0000-4000-8000-0000000000d2', key: 'commsInstitution', email: 'director.institucion@demo.test', name: 'Director de Comunicación · Institución (demo)', roles: ['comms_institution'], label: 'Director de Comunicación · Institución' },
] as const;

export const COMMS_DEMO_MUNICIPALITY = 'San Cristóbal';
export const DEMO_INSTITUTIONS = ['Instituto de Deportes (ejemplo)', 'Fundación de Salud (ejemplo)', 'Instituto de Vivienda (ejemplo)'] as const;

const COLORS = ['olivedrab', 'steelblue', 'darkkhaki', 'cadetblue', 'peru', 'slategray', 'seagreen', 'sienna'];

export async function demoCommsPhoto(seed: number): Promise<Uint8Array> {
  const w = 640;
  const h = 420;
  const a = COLORS[seed % COLORS.length];
  const b = COLORS[(seed + 3) % COLORS.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <rect width="${w}" height="${h}" fill="lightsteelblue"/>
  <rect y="260" width="${w}" height="160" fill="${a}"/>
  <circle cx="${120 + (seed % 5) * 80}" cy="110" r="60" fill="khaki"/>
  <rect x="${60 + (seed % 3) * 120}" y="180" width="200" height="120" fill="${b}"/>
  <polygon points="${380 - (seed % 4) * 30},300 ${480 - (seed % 4) * 30},160 ${580 - (seed % 4) * 30},300" fill="dimgray"/>
</svg>`;
  return new Uint8Array(await sharp(Buffer.from(svg)).jpeg({ quality: 70 }).toBuffer());
}

type R = { kind: 'alcaldia' | 'institucion'; unit: string; name: string; type: string; place: string; ben: string; n: number | null; del: string; days: number };
const REPORTS: R[] = [
  { kind: 'alcaldia', unit: 'Cárdenas', name: 'Entrega de 20 bombonas (demo)', type: 'entrega', place: 'La Concordia', ben: 'Familias del sector', n: 45, del: '20 bombonas de gas', days: 0 },
  { kind: 'alcaldia', unit: 'San Cristóbal', name: 'Bacheo en la avenida principal (demo)', type: 'obra', place: 'Barrio Obrero', ben: 'Conductores y vecinos', n: 300, del: '120 m² de bacheo', days: 0 },
  { kind: 'alcaldia', unit: 'Torbes', name: 'Operativo de limpieza de quebrada (demo)', type: 'operativo', place: 'Táriba centro', ben: 'Vecinos de la quebrada', n: 80, del: '3 camiones de desechos retirados', days: 1 },
  { kind: 'alcaldia', unit: 'Guásimos', name: 'Jornada de salud integral (demo)', type: 'jornada_salud', place: 'Palmira', ben: 'Niños y adultos mayores', n: 150, del: 'Consultas, vacunas y medicinas', days: 1 },
  { kind: 'alcaldia', unit: 'Independencia', name: 'Entrega de bolsas de comida (demo)', type: 'entrega', place: 'Capacho Nuevo', ben: 'Familias inscritas', n: 200, del: '200 bolsas', days: 2 },
  { kind: 'alcaldia', unit: 'Libertad', name: 'Visita a la escuela rural (demo)', type: 'visita', place: 'Capacho Viejo', ben: 'Estudiantes', n: 60, del: 'Pupitres reparados', days: 3 },
  { kind: 'alcaldia', unit: 'San Cristóbal', name: 'Encuentro deportivo comunitario (demo)', type: 'evento', place: 'La Concordia', ben: 'Jóvenes del sector', n: 120, del: 'Balones y uniformes', days: 4 },
  { kind: 'alcaldia', unit: 'Cárdenas', name: 'Alumbrado en la plaza (demo)', type: 'obra', place: 'Táriba', ben: 'Vecinos', n: 90, del: '15 luminarias instaladas', days: 5 },
  { kind: 'alcaldia', unit: 'Torbes', name: 'Entrega de tanques de agua (demo)', type: 'entrega', place: 'San Josecito', ben: 'Familias sin servicio', n: 30, del: '30 tanques', days: 6 },
  { kind: 'institucion', unit: DEMO_INSTITUTIONS[0], name: 'Torneo de fútbol menor (demo)', type: 'evento', place: 'Polideportivo', ben: 'Niños de 8 a 12 años', n: 140, del: 'Medallas y uniformes', days: 1 },
  { kind: 'institucion', unit: DEMO_INSTITUTIONS[1], name: 'Jornada de vacunación (demo)', type: 'jornada_salud', place: 'Ambulatorio del sector', ben: 'Niños y embarazadas', n: 210, del: '210 vacunas aplicadas', days: 2 },
  { kind: 'institucion', unit: DEMO_INSTITUTIONS[0], name: 'Entrega de implementos deportivos (demo)', type: 'entrega', place: 'Escuela del sector', ben: 'Escuelas', n: 5, del: '5 kits deportivos', days: 4 },
];

export async function seedComms(ctx: SeedCtx): Promise<void> {
  const { sql, ids, today } = ctx;
  const inst: Record<string, string> = {};
  for (const name of DEMO_INSTITUTIONS) {
    inst[name] = stableId(`comms-institution:${name}`);
    await sql.query(`insert into public.institutions (id, name) values ($1, $2)`, [inst[name], name]);
  }
  for (const u of COMMS_DEMO_USERS) {
    await sql.query(`insert into public.invitations (id, email, full_name, roles, invited_by) values ($1, $2, $3, $4::public.app_role[], $5)`, [
      stableId(`invitation:${u.key}`), u.email, u.name, `{${u.roles.join(',')}}`, ids.admin,
    ]);
    await sql.query(`insert into auth.users (id, email) values ($1, $2)`, [u.id, u.email]);
    (ids as Record<string, string>)[u.key] = u.id;
  }
  const m = COMMS_DEMO_USERS[0].id;
  const i = COMMS_DEMO_USERS[1].id;
  await sql.query(`insert into public.comms_members (user_id, municipality) values ($1, $2)`, [m, COMMS_DEMO_MUNICIPALITY]);
  await sql.query(`insert into public.comms_members (user_id, institution_id) values ($1, $2)`, [i, inst[DEMO_INSTITUTIONS[0]]]);

  let k = 0;
  for (const r of REPORTS) {
    k++;
    const day = today.minus({ days: r.days });
    const createdAt = day.set({ hour: 9 + (k % 8), minute: (k * 7) % 60 }).toUTC().toISO();
    const id = stableId(`comms-report:${k}`);
    await sql.query(
      `insert into public.comms_reports (id, kind, municipality, institution_id, activity_name, activity_type, activity_date, place,
         beneficiaries, beneficiaries_count, deliveries, notes, created_by, created_at, updated_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, '', $12, $13, $13)`,
      [id, r.kind, r.kind === 'alcaldia' ? r.unit : null, r.kind === 'institucion' ? inst[r.unit] : null, r.name, r.type, day.toISODate(), r.place,
        r.ben, r.n, r.del, r.kind === 'alcaldia' ? m : i, createdAt],
    );
    for (let p = 0; p < 1 + (k % 2); p++) {
      await sql.query(`insert into public.comms_report_photos (id, report_id, mime, bytes, width, height, position, uploaded_by) values ($1, $2, 'image/jpeg', $3, 640, 420, $4, $5)`, [
        stableId(`comms-photo:${k}:${p}`), id, await demoCommsPhoto(k * 3 + p), p, r.kind === 'alcaldia' ? m : i,
      ]);
    }
  }
}
