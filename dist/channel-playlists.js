'use strict';
// Public channel playlists, shared catalogue and independent deck selectors.
(()=>{
 const channels=['@multiplelayer','@dsf-xr5tv'];
 const cache=new Map(), requests=new Map();
 let key='';try{key=localStorage.getItem('mixtape-youtube-key')||''}catch{}
 const panels=[];
 async function api(resource,params,apiKey){
  const url=new URL('https://www.googleapis.com/youtube/v3/'+resource);
  url.search=new URLSearchParams({...params,key:apiKey});
  const response=await fetch(url,{signal:AbortSignal.timeout(15000)});
  const data=await response.json();
  if(!response.ok){const reason=data.error?.errors?.[0]?.reason;throw Error(reason==='quotaExceeded'?'Quota YouTube atteint. Réessayez plus tard.':'Accès YouTube refusé. Vérifiez la clé, l’activation de YouTube Data API v3 et les restrictions autorisées pour cette adresse.');}
  return data;
 }
 async function catalogue(handle,force=false){
  const requestKey=key+handle;
  if(requests.has(requestKey))return requests.get(requestKey);
  if(!force&&cache.has(handle))return cache.get(handle);
  if(!key)throw Error('Configurez une clé YouTube une seule fois pour afficher les playlists publiques des deux chaînes.');
  const activeKey=key;
  const promise=(async()=>{
   const channel=await api('channels',{part:'id',forHandle:handle},activeKey);
   const id=channel.items?.[0]?.id;if(!id)throw Error('Chaîne introuvable.');
   let pageToken='',items=[];const seen=new Set();
   do{
    const page=await api('playlists',{part:'snippet,contentDetails',channelId:id,maxResults:'50',...(pageToken?{pageToken}:{})},activeKey);
    for(const item of page.items||[]){if(!seen.has(item.id)){seen.add(item.id);items.push({id:item.id,title:item.snippet.title,count:item.contentDetails?.itemCount||0,image:item.snippet.thumbnails?.medium?.url||item.snippet.thumbnails?.default?.url||''});}}
    pageToken=page.nextPageToken||'';
   }while(pageToken);
   if(activeKey!==key)throw Error('Configuration modifiée. Actualisez la liste.');
   items.sort((a,b)=>a.title.localeCompare(b.title,'fr'));cache.set(handle,items);return items;
  })();requests.set(requestKey,promise);
  try{return await promise}finally{requests.delete(requestKey)}
 }
 const dialog=document.createElement('dialog');dialog.className='youtube-settings';
 dialog.innerHTML='<form><h2>Accès aux playlists YouTube</h2><p>Une clé YouTube Data API v3 permet de lister les playlists publiques des deux chaînes. Elle est utilisée uniquement pour le catalogue ; aucune connexion à un compte YouTube n’est nécessaire.</p><label>Clé API<input type="password" autocomplete="off" spellcheck="false" aria-label="Clé YouTube Data API v3"></label><p>La clé est conservée dans ce navigateur. Dans Google Cloud, activez YouTube Data API v3 et limitez la clé à cette API et aux adresses utilisées, par exemple http://localhost:8000/*.</p><a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">Configurer une clé dans Google Cloud</a><p role="status"></p><div class="dialog-actions"><button type="button" data-close>Annuler</button><button type="submit">Enregistrer</button></div></form>';
 document.body.append(dialog);
 const keyInput=dialog.querySelector('input');
 dialog.querySelector('[data-close]').onclick=()=>dialog.close();
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();key=keyInput.value.trim();cache.clear();let stored=true;try{if(key)localStorage.setItem('mixtape-youtube-key',key);else localStorage.removeItem('mixtape-youtube-key')}catch{stored=false}dialog.close();panels.forEach(p=>{p.load();if(!stored)p.notice.textContent='Clé utilisable pour cette session uniquement : stockage du navigateur indisponible.';});};
 function settings(){keyInput.value=key;dialog.showModal();}
 window.initChannelPicker=(d,index)=>{
  const panel=document.createElement('details');panel.className='channel-picker';panel.setAttribute('aria-label','Playlists de la platine '+d.letter);
  panel.innerHTML='<div class="channel-picker-top"><label>Chaîne<select aria-label="Chaîne de la platine '+d.letter+'"></select></label><button type="button" data-refresh title="Actualiser les playlists" aria-label="Actualiser les playlists '+d.letter+'">↻</button><button type="button" data-settings title="Configurer l’accès YouTube">Accès YouTube</button></div><input type="search" placeholder="Rechercher une playlist…" aria-label="Rechercher une playlist pour '+d.letter+'"><div class="channel-notice" role="status" aria-live="polite"></div><label class="playlist-menu-label">Playlist<select class="channel-results" aria-label="Playlist de la platine '+d.letter+'" disabled></select></label>';
  const body=document.createElement('div');body.className='channel-picker-body';body.append(...panel.childNodes);
  const summary=document.createElement('summary');summary.textContent='Playlists';summary.setAttribute('aria-label','Afficher ou masquer les playlists de la platine '+d.letter);
  panel.append(summary,body);
  const foldKey='mixtape-playlists-open-'+d.letter;
  try{panel.open=localStorage.getItem(foldKey)==='true'}catch{}
  panel.addEventListener('toggle',()=>{try{localStorage.setItem(foldKey,String(panel.open))}catch{}});
  d.root.querySelector('.deck-top').after(panel);
  const select=panel.querySelector('select'),search=panel.querySelector('input'),notice=panel.querySelector('.channel-notice'),results=panel.querySelector('.channel-results');
  channels.forEach(handle=>{const option=document.createElement('option');option.value=handle;option.textContent=handle;select.append(option)});
  select.value=channels[index%channels.length];let items=[],generation=0;
  function placeholder(text){
   results.replaceChildren();const option=document.createElement('option');option.value='';option.textContent=text;results.append(option);results.disabled=true;
  }
  function draw(){
   const query=search.value.trim().toLocaleLowerCase('fr');const visible=items.filter(p=>p.title.toLocaleLowerCase('fr').includes(query));
   placeholder(visible.length?'Choisir une playlist…':'Aucune playlist disponible');
   visible.forEach(p=>{const option=document.createElement('option');option.value=p.id;option.textContent=p.title+' · '+p.count+' vidéos';results.append(option)});
   results.disabled=!visible.length;
   results.value=visible.some(p=>p.id===d.list)?d.list:'';
   notice.textContent=items.length?(visible.length+' / '+items.length+' playlists · sélection pour charger sur '+d.letter):'Aucune playlist publique trouvée.';
  }
  results.onchange=()=>{
   const p=items.find(p=>p.id===results.value);if(!p)return;
   const form=d.root.querySelector('.urlform');form.querySelector('input').value='https://www.youtube.com/playlist?list='+encodeURIComponent(p.id);form.requestSubmit();
   notice.textContent='Playlist sélectionnée sur '+d.letter+' : '+p.title;
  };
  async function load(force=false){
   const ticket=++generation;items=[];placeholder('Chargement…');notice.textContent='Chargement des playlists…';
   try{const found=await catalogue(select.value,force);if(ticket!==generation)return;items=found;draw()}catch(error){if(ticket!==generation)return;placeholder(key?'Catalogue indisponible':'Configurer Accès YouTube');notice.textContent=error.name==='TimeoutError'?'YouTube ne répond pas. Réessayez avec ↻.':error.message;}
  }
  select.onchange=()=>{search.value='';load()};search.oninput=()=>{if(items.length)draw()};panel.querySelector('[data-refresh]').onclick=()=>load(true);panel.querySelector('[data-settings]').onclick=settings;
  const entry={load,notice};panels.push(entry);d.disposePicker=()=>{generation++;const at=panels.indexOf(entry);if(at>=0)panels.splice(at,1)};load();
 };
 decks.forEach(window.initChannelPicker);
})();
