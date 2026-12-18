// /friends: follow friends' crates. Its own link card, so an invite link reads as one.
import {pageCard} from '../lib/page-card.js';
export const onRequestGet=({request,env})=>pageCard(env,new URL(request.url),{path:'/friends',title:'Follow your friends | Going Gold Vinyl',
  desc:"Follow your friends' record collections, see what they're spinning, and find the records you both own."});
