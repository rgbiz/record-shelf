// /discover: swipe through records you don't own yet. Its own link card.
import {pageCard} from '../lib/page-card.js';
export const onRequestGet=({request,env})=>pageCard(env,new URL(request.url),{path:'/discover',title:'Find your next record | Going Gold Vinyl',
  desc:'Swipe through records you don\u2019t own yet: up to own it, right to want it, left to pass.'});
