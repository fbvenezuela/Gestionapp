import type { NextRequest } from 'next/server';
import { handleUpload, isUuid, lookupGrant, rateKeys } from '@/lib/actions/participation-core';
import { withAnon } from '@/lib/db';
import { lookupRequest, type ReceiptGrant } from '@/lib/web/participation';

// The files of «Agregar información o pruebas» (design §4): one per POST (multipart «file», and «messageId», the message
// they go with), only while the consultation cookie is valid (it lives under /atencion/consultar, so this route sits
// there too). Photos are re-encoded on the server; a document is refused for a denuncia (decision 7 of 03/12/2026:
// «Tómele fotos a las páginas y envíe las fotos.»).
async function isDenuncia(g: ReceiptGrant): Promise<boolean> {
  const keys = await rateKeys(`caso:${g.reference}`);
  const view = await withAnon((sql) => lookupRequest(sql, g, keys));
  return view.status !== 'ok' || view.request.type === 'denuncia';
}

export async function POST(req: NextRequest) {
  return handleUpload(
    req,
    () => lookupGrant(),
    (form) => {
      const id = form.get('messageId');
      return isUuid(id) ? id : null;
    },
    { photosOnly: isDenuncia },
  );
}
