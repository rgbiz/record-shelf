// Shared state: your records, crates, what is playing.
const all=new Map(),idx=new Map();let mine=[],crates=[],set=[],cur=null,on=null,api=null,music=null,run=0,spun=0,last=0,playing=false;
const drawer=$('#drawer'),box=$('#sleeve'),deck=$('#deck'),arm=d=>$('#arm').style.setProperty('--a',d+'deg'),REST=103,OUT=120.2,IN=139.3;
