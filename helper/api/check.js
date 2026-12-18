// Vercel: GET /api/check shows whether Discogs answers this host. A made-up login should get 401.
import {handle} from '../identity.js';
export const GET=req=>handle(req,'');
