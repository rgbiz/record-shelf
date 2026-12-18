// /grail (and the older /platinum): the rare pressings worth hunting. Its own link card.
import {pageCard} from '../lib/page-card.js';
export const onRequestGet=({request,env})=>pageCard(env,new URL(request.url),{path:'/grail',title:'Chase the grails | Going Gold Vinyl',
  desc:'The rare pressings worth hunting: scarce runs and novelty pressings, how many were made, and who owns one.',
  img:'/img/grail-card.png?v=1',alt:'A record with a rainbow ring and a Scarce pressing tag'});
