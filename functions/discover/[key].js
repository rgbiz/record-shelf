// /discover/artist-title: one record in Home's feed. Opening it lands on that record; its link card shows the cover, title and artist.
import {albumPage} from '../a/[key].js';
export const onRequestGet=c=>albumPage(c,'discover');
