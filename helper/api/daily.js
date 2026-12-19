// Vercel: GET /api/daily, run once a day by the schedule in ../vercel.json. See ../daily.js.
import {daily} from '../daily.js';
const E=process.env;
export const GET=req=>daily(req,E.IDENTITY_KEY||'',E.VERCEL_ENV||'',undefined,{key:E.DAILY_DISCOGS_KEY||'',secret:E.DAILY_DISCOGS_SECRET||''});
