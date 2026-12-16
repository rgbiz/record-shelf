// Where the tests put things: a throwaway folder, or SHOTS=folder/ to keep the screenshots. FONTS can point at @fontsource packages.
import fs from'node:fs';import os from'node:os';import path from'node:path';
export const TMP=fs.mkdtempSync(path.join(os.tmpdir(),'gold-'))+'/',SHOTS=process.env.SHOTS||TMP,FP=process.env.FONTS||'';
fs.writeFileSync(TMP+'package.json','{"type":"module"}');process.on('exit',()=>fs.rmSync(TMP,{recursive:true,force:true}));
