// Vercel: GET /api/daily, run once a day by the schedule in ../vercel.json. See ../daily.js.
import {daily} from '../daily.js';
export const GET=req=>daily(req,process.env.IDENTITY_KEY||'',process.env.VERCEL_ENV||'');
