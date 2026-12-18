// Vercel: POST /api/identity. The site sends one signed Discogs request; see ../identity.js.
import {handle} from '../identity.js';
export const POST=req=>handle(req,process.env.IDENTITY_KEY||'');
