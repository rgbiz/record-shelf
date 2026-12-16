// Short party links: /p/ABC234 opens the party page.
export const onRequestGet=({params,request})=>{const id=String(params.id).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);return new Response(null,{status:302,headers:{location:new URL('/?party='+id,request.url).href,'cache-control':'no-store'}})};
