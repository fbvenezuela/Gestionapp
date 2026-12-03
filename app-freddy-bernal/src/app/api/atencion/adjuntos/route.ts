import type { NextRequest } from 'next/server';
import { handleUpload } from '@/lib/actions/participation-core';
import { openUpload } from '@/lib/participation/codes';
import { receiptGrant } from '@/lib/web/participation';

// The files of a request, right after «Enviar» (MAILBOX_ENDPOINTS.files): one per POST (multipart «file»). The three
// mailboxes send the short-lived upload token of their receipt («token»: the code and the digest, sealed, 30 minutes)
// and take photos only, re-encoded on the server (decision 7 of 03/12/2026); the generic form of «Otros trámites» still
// sends its receipt («reference» and «secret», in the body, never in the address) and may send a PDF. Checked, cleaned
// and stored, then registered with the receipt as anon; up to 3 with the request. The answer is JSON, so the form can
// retry a single file.
export async function POST(req: NextRequest) {
  let photosOnly = false;
  return handleUpload(
    req,
    (form) => {
      const token = form.get('token');
      if (typeof token === 'string') {
        photosOnly = true;
        return openUpload(token);
      }
      const reference = form.get('reference');
      const secret = form.get('secret');
      return typeof reference === 'string' && typeof secret === 'string' ? receiptGrant(reference, secret) : null;
    },
    () => null,
    { photosOnly: async () => photosOnly },
  );
}
