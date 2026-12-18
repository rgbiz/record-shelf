// /unbox: snap your shelf, your AI names the records, and its link back puts them in your crate. Its own link card sells that at a glance.
import {pageCard} from '../lib/page-card.js';
export const onRequestGet=({request,env})=>pageCard(env,new URL(request.url),{path:'/unbox',
  title:'Unbox: snap your shelf | Going Gold Vinyl',
  desc:'Take a photo of your record shelf. Your AI (ChatGPT, Claude, Gemini and more) names every record and sends them back to Going Gold, ready to add to your crate.',
  img:'/img/unbox-card.png?v=1',alt:'A record shelf in a camera frame, turning into record cards marked Own it'});
