// One anonymous ID per browser, shared by everything that saves something for a visitor who hasn't signed in
// (Home's swipes, shopping-mode scans). It's random, made here, and never your Discogs name or anything else about you.
// anonId() gives it (making it the first time); anonNew() drops it and the next anonId() makes a fresh one (Taste profile > Start over).
// Shape: 22 letters and digits, A-Z a-z 0-9. Kept in this browser under going-gold.anon.
const ANON_KEY='going-gold.anon';
function anonId(){let v=SAFE.get(ANON_KEY);if(!/^[A-Za-z0-9]{22}$/.test(v||'')){const c='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',r=crypto.getRandomValues(new Uint8Array(22));v=[...r].map(x=>c[x%62]).join('');SAFE.set(ANON_KEY,v)}return v}
function anonNew(){const old=SAFE.get(ANON_KEY)||'';SAFE.set(ANON_KEY,null);return old}
