// PREVIEW ONLY, never merged: ?tunedemo=1 on a *.pages.dev preview fills this browser with an example taste (Rob's styles) so the Tune panel has something to show.
if(/\.pages\.dev$/.test(location.hostname)&&new URLSearchParams(location.search).get('tunedemo')==='1'){const m=flipMem();
  m.s={...m.s,'post-hardcore':9,'emo':8,'hardcore':6.5,'pop punk':4,'indie rock':3,'screamo':2.4,'alternative rock':1.6};m.e={...m.e,'00s':6,'90s':3};m.g={...m.g,punk:6,indie:2};flipKeep(m);
  SAFE.set(TSK,{g:['punk','indie','hip-hop'],s:[],e:[],skip:0,r2:'done',at:Date.now()});
  SAFE.set(TUK,{more:[{t:'g',v:'hip-hop',l:'Hip-hop'},{t:'s',v:'country|Bluegrass',l:'Bluegrass',st:['bluegrass']},{t:'g',v:'reggae',l:'Reggae'}],less:[{t:'s',v:'pop|K-pop',l:'K-pop',st:['k-pop']}],at:Date.now()});
  sessionStorage.setItem(FD_HINT,'1');history.replaceState(history.state,'',location.pathname)}
