// /now-playing/artist-title: the record on the turntable, shared from its Share button. The same record look-up as /album/,
// but the link's card shows a turntable and the page opens on the player (functions/a/[key].js).
import {albumPage} from '../a/[key].js';
export const onRequestGet=c=>albumPage(c,'now');
