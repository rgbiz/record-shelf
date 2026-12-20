// How a record sits in a crate: o is how far it is from the front (0 faces you, 1 is next behind it, -1 has tipped toward you),
// and rise lifts the front record a little. It gives the record's transform, how dark it is and how visible.
// Shared by the crate (crate.js) and the About page's crates (js/about/about.js), so both move exactly the same way.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),tip=t=>t*t*(3-2*t);
function pose(o,rise=0){if(o>=0)return[`translateY(${-6.5*o-17*rise*Math.max(0,1-o)}%) scale(${1-o*.035})`,o*.16,clamp(4-o,0,1)];const t=clamp(-o,0,1),e=tip(t),past=clamp(-o-1,0,1);
  return[`perspective(3000px) translateY(${-14*e-17*rise*(1-t)-past}%) rotateX(${-87.3*e-1.5*past}deg)`,.5*e,1-clamp((past-.5)*2,0,1)]}
