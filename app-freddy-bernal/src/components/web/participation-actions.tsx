import { DoorExtras, Doors } from './doors';
import { Band, SectionHead } from './ui';

// Citizen attention as a block of a page (the «participation» block; the home draws the same doors in its first band):
// the three mailboxes first, in their order (Buzón de ayudas, Reporte de vías, Buzón de corrupción), then «Consultar mi
// solicitud», «Reportar otro problema» and «Dejar una acotación», «Otros trámites» and the emergency notice (the one
// legal text of src/lib/participation/notices.ts). No registration; each door goes to the one neutral address.

export function ParticipationActions({ title, as = 'h2', tone = 'paper' }: { title: string; as?: 'h1' | 'h2'; tone?: 'paper' | 'band' }) {
  return (
    <Band tone={tone}>
      <SectionHead title={title} as={as} intro="No necesita registrarse. Al enviar recibirá un código para consultar el estado de su solicitud." />
      <Doors tone="paper" panels />
      <DoorExtras tone="paper" className="mt-6" />
    </Band>
  );
}
