'use strict';
const MAX_DECKS=8;
const defaults=[{list:'PLS7NuVuIPeHjj_XgaQVAWhBbMpQKkR35L',video:'dokLwszdUgY',index:1},{list:'PLS7NuVuIPeHh3ND9y6EnpMqTlGuVAMwF1',video:'8sC0zvwSF50',index:0}];
let saved={};try{saved=JSON.parse(localStorage.getItem('interval-v1'))||{}}catch{}
const $=s=>document.querySelector(s), decks=[], titles=new Map(), pending=new Set();let metadataQueue=[],activeRequests=0;
const clamp=(x,def)=>Number.isFinite(Number(x))?Math.max(0,Math.min(100,Number(x))):def;
$('#audio-cross-link').checked=saved.audioCrossLinked===true;
$('#audio-cross-link').onchange=()=>mix();
$('#cross').value=clamp(saved.cross??50,50);$('#master').value=clamp(saved.master??80,80);
function persist(){try{localStorage.setItem('interval-v1',JSON.stringify({layoutVersion:3,audioCrossLinked:$('#audio-cross-link').checked,cross:+$('#cross').value,master:+$('#master').value,decks:decks.map(d=>({muted:!!d.muted,solo:!!d.solo,sourceType:d.sourceType||'youtube',localFiles:d.localFiles||[],list:d.list,video:d.video,index:d.ready?Math.max(0,d.player.getPlaylistIndex()):d.index,group:d.group,volume:+d.volume.value}))}))}catch{}}
function status(d,s){d.status.textContent=s}
function paintTrackSwitches(d,hasSolo=decks.some(track=>track.solo)){
 if(!d.soloButton)return;
 d.soloButton.setAttribute('aria-pressed',String(!!d.solo));d.muteButton.setAttribute('aria-pressed',String(!!d.muted));
 d.root.classList.toggle('track-muted',!!d.muted);d.root.classList.toggle('solo-excluded',hasSolo&&!d.solo);
}
function deckAudioGain(d,hasSolo){
 const x=clamp($('#cross').value,50)/100;
 const balance=!$('#audio-cross-link').checked||d.group==='I'?1:d.group==='X'?Math.cos(x*Math.PI/2):Math.sin(x*Math.PI/2);
 return (!hasSolo||d.solo)?clamp($('#master').value,80)/100*balance:0;
}
function paintDeckVolume(d){
 if(d.volume.nextElementSibling)d.volume.nextElementSibling.textContent=d.volume.value+'%';
 d.volume.title='Volume de piste · sortie après master : '+(d.lastVolume??0)+'%';
}
function verifyDeckVolume(d,player,value,generation){
 if(d.player!==player||!d.ready||d.removed||d.audioGeneration!==generation)return;
 try{
  const muted=player.isMuted?.(),actual=player.getVolume?.();
  d.volume.title=`Volume de piste · demandé ${value}% · YouTube ${actual??'—'}%${muted?' · muet':''}`;
  // A nonzero volume does not clear YouTube's separate mute flag.
  // Repair once, after this command settles. Never retry in a polling loop.
  if(value>0&&muted){
   player.unMute();
   d.audioVerify=setTimeout(()=>{
    if(d.player!==player||!d.ready||d.audioGeneration!==generation)return;
    if(player.isMuted?.())status(d,'YouTube reste muet : cliquez sur Activer le son.');
    paintSoundUnlock(d);
   },180);
  }
 }catch{}
}
function sendDeckVolume(d,value,group){
 if(!d.ready||!d.player||d.removed)return;
 try{
  const player=d.player,generation=d.audioGeneration;
  player.setVolume(value);d.lastVolume=value;d.lastGroup=group;d.audioSentAt=Date.now();paintDeckVolume(d);
  if(d.sourceType!=='local')d.audioVerify=setTimeout(()=>verifyDeckVolume(d,player,value,generation),150);
 }catch(error){d.lastVolume=null;status(d,'Volume non transmis : relancez la lecture de cette piste.');}
}
function applyDeckVolume(d,hasSolo,force=false){
 if(!d.ready||!d.player)return;
 const target=(d.muted?0:deckAudioGain(d,hasSolo))*clamp(d.volume.value,85);
 const value=d.sourceType==='local'?target:Math.round(target);
 if(!force&&d.lastVolume===value&&d.lastGroup===d.group&&!d.audioTimer)return;
 clearTimeout(d.audioTimer);clearTimeout(d.audioVerify);d.audioTimer=null;
 d.audioGeneration=(d.audioGeneration||0)+1;
 const delay=d.sourceType==='local'||force||value===0?0:Math.max(0,50-(Date.now()-(d.audioSentAt||0)));
 if(delay){const player=d.player,generation=d.audioGeneration;d.audioTimer=setTimeout(()=>{d.audioTimer=null;if(d.player===player&&d.audioGeneration===generation)sendDeckVolume(d,value,d.group)},delay);}
 else sendDeckVolume(d,value,d.group);
}
function prepareDeckAudio(d){
 if(!d.ready)return;
 const hasSolo=decks.some(track=>track.solo);
 if(d.sourceType!=='local'&&!d.muted&&deckAudioGain(d,hasSolo)*Number(d.volume.value)>=.5)d.player.unMute?.();
 applyDeckVolume(d,hasSolo,true);
}
function startDeck(d){
 if(!d.ready)return;
 prepareDeckAudio(d);
 d.player.playVideo();
}
function paintSoundUnlock(d){
 if(!d.soundUnlock)return;
 let blocked=false;
 try{blocked=d.ready&&d.sourceType!=='local'&&!d.muted&&deckAudioGain(d,decks.some(t=>t.solo))*Number(d.volume.value)>=.5&&d.player.isMuted?.();}catch{}
 d.soundUnlock.hidden=!blocked;
}
function mix(save=true){
 const hasSolo=decks.some(d=>d.solo),x=+$('#cross').value/100,m=+$('#master').value/100;
 decks.forEach(d=>{paintTrackSwitches(d,hasSolo);applyDeckVolume(d,hasSolo)});
 $('#mixread').textContent=$('#audio-cross-link').checked?`Son X ${Math.round(Math.cos(x*Math.PI/2)*100)}% · Y ${Math.round(Math.sin(x*Math.PI/2)*100)}%`:`Image X ${Math.round((1-x)*100)}% · Y ${Math.round(x*100)}%`;
 $('#masterread').textContent=Math.round(m*100)+'%';if(save)persist();
}
function metadata(id){if(titles.has(id)||pending.has(id))return;pending.add(id);metadataQueue.push(id);pump()}
function pump(){while(activeRequests<4&&metadataQueue.length){const id=metadataQueue.shift();activeRequests++;fetch('https://www.youtube.com/oembed?url='+encodeURIComponent('https://www.youtube.com/watch?v='+id)+'&format=json',{signal:AbortSignal.timeout(6000)}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(j=>{titles.set(id,{title:j.title,author:j.author_name});document.querySelectorAll('[data-video="'+id+'"]').forEach(row=>{row.querySelector('strong').textContent=j.title;row.querySelector('small').textContent=j.author_name})}).catch(()=>{}).finally(()=>{activeRequests--;pump()})}}
function render(d,ids){d.ids=ids;d.tracks.replaceChildren();d.count.textContent=ids.length+' titres';ids.forEach((id,i)=>{const row=document.createElement('button');row.className='track';row.dataset.video=id;const num=document.createElement('span');num.className='num';num.textContent=String(i+1).padStart(2,'0');const img=document.createElement('img');img.src='https://i.ytimg.com/vi/'+id+'/default.jpg';img.alt='';img.loading='lazy';const text=document.createElement('span');text.className='text';const title=document.createElement('strong');title.textContent=titles.get(id)?.title||'Vidéo · '+id;const sub=document.createElement('small');sub.textContent=titles.get(id)?.author||'YouTube';text.append(title,sub);row.append(num,img,text);row.onclick=()=>{if(d.ready){resetLoop(d);if(d.sourceType!=='local'&&!d.muted&&deckAudioGain(d,decks.some(t=>t.solo))*Number(d.volume.value)>=.5)d.player.unMute?.();d.player.playVideoAt(i);d.index=i;persist()}};d.tracks.append(row);metadata(id)});highlight(d)}
function highlight(d){if(!d.ready)return;const i=d.player.getPlaylistIndex();Array.from(d.tracks.children).forEach((row,n)=>{row.classList.toggle('active',n===i);row.setAttribute('aria-current',n===i?'true':'false')})}
function rates(d){const values=d.player.getAvailablePlaybackRates()||[1];const signature=values.join();if(d.rate.dataset.rates!==signature){d.rate.replaceChildren();values.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v+'×';d.rate.append(o)});d.rate.dataset.rates=signature}d.rate.value=String(d.player.getPlaybackRate()||1)}
function sync(d){if(!d.ready)return;if(d.sourceType==='local'){highlight(d);rates(d);return;}const ids=d.player.getPlaylist();if(d.pendingRate!=null&&[1,2,5].includes(d.player.getPlayerState())){const v=d.player.getVideoData();if(v?.video_id===d.restoreVideo||(ids?.join()!==d.previousIds&&ids?.length)){const target=d.pendingRate;d.pendingRate=null;d.player.setPlaybackRate(target);}}if(ids?.length&&ids.join()!==d.ids.join())render(d,ids);highlight(d);rates(d);const data=d.player.getVideoData();if(data?.title){const id=data.video_id;titles.set(id,{title:data.title,author:data.author});d.tracks.querySelectorAll('[data-video="'+id+'"]').forEach(row=>{row.querySelector('strong').textContent=data.title;row.querySelector('small').textContent=data.author||'YouTube'})}}
function parse(raw){let u;try{u=new URL(raw.replaceAll('\\',''))}catch{throw Error('Collez un lien YouTube contenant une playlist.')}if(!['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(u.hostname))throw Error('Ce lien ne provient pas de YouTube.');const list=u.searchParams.get('list');if(!list||!/^[-\w]+$/.test(list))throw Error('Le lien doit contenir une playlist (list=…).');return {list,video:u.searchParams.get('v')||'',index:Math.max(0,(parseInt(u.searchParams.get('index'))||1)-1)}}
function addDeck(config=null,boot=false){
 if(decks.length>=MAX_DECKS)return null;
 const i=decks.length,letter=String.fromCharCode(65+i);
 const initial=config&&/^[-\w]+$/.test(config.list)?config:defaults[i%2];
 let root=$('#deck'+letter);if(!root){root=document.createElement('section');root.id='deck'+letter;root.className='deck';$('.workspace').append(root)}
 root.classList.toggle('b',i%2===1);
root.innerHTML=`<div class="deck-top"><div class="deck-head"><span class="badge">${letter}</span><div><h2>Playlist ${letter}</h2><div class="sub">PLATINE ${String(i+1).padStart(2,'0')}</div></div><a class="external" target="_blank" rel="noopener" aria-label="Ouvrir la playlist ${letter} sur YouTube">↗</a></div><span class="playlist-title" title="Nom de la playlist">Chargement…</span><form class="urlform"><input aria-label="Lien de la playlist ${letter}" type="url" required><button type="submit">Charger</button></form></div><div class="video"><div id="player${letter}"></div></div><div class="status" aria-live="polite">Connexion à YouTube…</div><div class="controls"><button data-action="prev" aria-label="Morceau précédent ${letter}" disabled>⏮</button><button class="play" data-action="play" aria-label="Lecture ${letter}" disabled>▶</button><button data-action="next" aria-label="Morceau suivant ${letter}" disabled>⏭</button></div><div class="volume-speed"><div class="volume"><label for="volume${letter}">Volume</label><input id="volume${letter}" type="range" min="0" max="100" value="85"><output>85%</output></div><div class="speed"><label for="rate${letter}">Vitesse</label><select id="rate${letter}" title="Vitesses disponibles selon la vidéo" disabled><option value="1">1×</option></select></div></div><div class="listhead"><span>COLLECTION ${letter}</span><span class="count">En attente</span></div><div class="tracks"><p class="empty">La liste apparaîtra dès que le lecteur YouTube l’aura chargée. Si nécessaire, lancez la lecture dans la vidéo.</p></div>`;
const d={...initial,letter,root,ids:[],ready:false,volume:root.querySelector('input[type=range]'),rate:root.querySelector('select'),status:root.querySelector('.status'),tracks:root.querySelector('.tracks'),count:root.querySelector('.count')};decks.push(d);d.muted=config?.muted===true;d.solo=config?.solo===true;d.group=['X','Y','I'].includes(config?.group)?config.group:(i===0?'X':i===1?'Y':'I');refreshPlaylistTitle(d);d.volume.value=clamp(config?.volume??85,85);d.volume.nextElementSibling.textContent=d.volume.value+'%';const input=root.querySelector('input[type=url]');input.value='https://www.youtube.com/playlist?list='+d.list;root.querySelector('a').href=input.value;
root.querySelector('form').onsubmit=e=>{e.preventDefault();try{const next=parse(input.value);d.pendingRate=null;resetLoop(d);Object.assign(d,next);refreshPlaylistTitle(d);d.ids=[];d.tracks.replaceChildren();d.count.textContent='Chargement…';root.querySelector('a').href='https://www.youtube.com/playlist?list='+d.list;status(d,'Chargement de la playlist…');reloadDeck(d);persist()}catch(err){status(d,err.message)}};
d.volume.oninput=d.volume.onchange=()=>{d.volume.nextElementSibling.textContent=d.volume.value+'%';mix()};d.rate.onchange=()=>{if(d.ready)d.player.setPlaybackRate(Number(d.rate.value))};root.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{if(!d.ready)return;const action=b.dataset.action;if(action==='play'){if(deckPlaying(d))d.player.pauseVideo();else startDeck(d);}if(action==='next'){resetLoop(d);d.player.nextVideo()}if(action==='prev'){resetLoop(d);d.player.previousVideo()}});
 const route=document.createElement('label');route.className='deck-routing';route.textContent='Mix ';const group=document.createElement('select');group.setAttribute('aria-label','Groupe de mixage '+letter);
 [['X','X'],['Y','Y'],['I','Indépendant']].forEach(([value,text])=>{const option=document.createElement('option');option.value=value;option.textContent=text;group.append(option)});group.value=d.group;route.append(group);root.querySelector('.volume-speed').append(route);d.groupSelect=group;group.onchange=()=>{d.group=group.value;mix()};
 const switches=document.createElement('div');switches.className='track-switches';
 for(const [key,label] of [['solo','Solo'],['muted','Mute']]){const button=document.createElement('button');button.type='button';button.textContent=label;button.className=key==='solo'?'solo-button':'mute-button';button.setAttribute('aria-label',label+' '+letter);button.title=key==='solo'?'Écouter cette piste en solo (solos cumulables)':'Couper le son de cette piste';button.onclick=()=>{d[key]=!d[key];mix()};switches.append(button);if(key==='solo')d.soloButton=button;else d.muteButton=button;}
 root.querySelector('.deck-head').append(switches);paintTrackSwitches(d);
 const unlock=document.createElement('button');unlock.type='button';unlock.textContent='Activer le son';unlock.hidden=true;unlock.className='sound-unlock';unlock.setAttribute('aria-label','Activer le son YouTube '+letter);unlock.onclick=()=>startDeck(d);d.soundUnlock=unlock;root.querySelector('.status').after(unlock);
 const transport=root.querySelector('.controls');transport.append(root.querySelector('.speed'),route);route.firstChild.textContent='';d.rate.setAttribute('aria-label','Vitesse de lecture '+letter);
 if(typeof initLoop==='function')initLoop(d);
 if(window.initChannelPicker)window.initChannelPicker(d,i);
 if(window.initLocalControls)window.initLocalControls(d);
 if(!boot&&window.YT?.Player)createDeckPlayer(d);
 updateDeckCount();updateTransport();return d;
}
function removeDeck(save=true){
 if(decks.length<=2)return;
 const d=decks.pop();d.removed=true;d.generation=(d.generation||0)+1;d.ready=false;
 if(d.player){d.player.destroy();d.player=null}if(d.disposePicker)d.disposePicker();d.root.remove();updateDeckCount();updateTransport();if(save)mix();
}
function updateDeckCount(){
 const workspace=document.querySelector('.workspace');workspace.dataset.count=decks.length;
 const split=Math.ceil(decks.length/2),right=decks.length-split;workspace.style.gridTemplateColumns=`repeat(${split},minmax(0,${right||1}fr)) var(--mixer-width,220px) repeat(${right},minmax(0,${split}fr))`;decks.forEach((d,i)=>{d.root.style.gridColumn=String(i<split?i+1:i+2);d.root.style.gridRow='1'});document.querySelector('.mixer').style.gridColumn=String(split+1);
 const label=$('#deck-count');if(label)label.textContent=decks.map(d=>d.letter).join(' · ');
 if($('#add-deck'))$('#add-deck').disabled=decks.length>=MAX_DECKS;
 if($('#remove-deck'))$('#remove-deck').disabled=decks.length<=2;
}
const workspace=document.querySelector('.workspace');

const initialCount=saved.layoutVersion===3&&Array.isArray(saved.decks)?Math.max(2,Math.min(MAX_DECKS,saved.decks.length)):4;
for(let i=0;i<initialCount;i++){const config={...(saved.decks?.[i]||defaults[i%2])};if(saved.layoutVersion!==3)config.group=i<2?'X':'Y';addDeck(config,true);}
$('#add-deck').onclick=()=>{addDeck();mix()};$('#remove-deck').onclick=()=>removeDeck();
function deckPlaying(d){return !!(d.ready&&d.player&&[1,3].includes(d.player.getPlayerState()))}
function paintTransport(){
 decks.forEach(d=>{paintSoundUnlock(d);const playing=deckPlaying(d),button=d.root.querySelector('[data-action=play]');button.classList.toggle('is-playing',playing);button.textContent=playing?'Ⅱ':'▶';button.setAttribute('aria-label',(playing?'Pause ':'Lecture ')+d.letter);button.title=(playing?'Pause ':'Lecture ')+d.letter;});
 const playing=decks.some(deckPlaying),button=$('#playall');button.setAttribute('aria-label',playing?'Pause générale':'Lecture générale');button.title=playing?'Pause générale':'Lecture générale';button.querySelector('path').setAttribute('d',playing?'M6 5h4v14H6zm8 0h4v14h-4z':'M8 5v14l11-7z');
}
function toggleAll(){const pause=decks.some(deckPlaying);if(!pause)mix();decks.forEach(d=>{if(d.ready){if(pause)d.player.pauseVideo();else startDeck(d)}})}
function updateTransport(){
 paintTransport();
 const ready=decks.every(d=>d.ready);
 document.querySelectorAll('#save-mixtape').forEach(b=>b.disabled=!ready);$('#mixtape-menu').disabled=false;document.querySelectorAll('.global-transport button').forEach(b=>b.disabled=!decks.some(d=>d.ready));
}
function reloadDeck(d){
 d.sourceType='youtube';d.localFiles=[];d.localWaiting=false;d.lastVolume=null;if(typeof paintSource==='function')paintSource(d);
 d.ready=false;
 d.generation=(d.generation||0)+1;
 d.root.querySelectorAll('[data-action],.speed select').forEach(b=>b.disabled=true);
 updateTransport();
 if(d.player){d.player.destroy();d.player=null;}
 const mount=document.createElement('div');mount.id='player'+d.letter;
 d.root.querySelector('.video').replaceChildren(mount);
 // Before the API is ready, the latest requested playlist is kept on the deck.
 if(window.YT?.Player)createDeckPlayer(d);
}
function createDeckPlayer(d){
 if(d.sourceType==='local')return;d.lastVolume=null;
 const generation=d.generation||0;
 const current=()=>!d.removed&&generation===(d.generation||0);
 // Set the referrer policy before navigation, including when rebuilding a deck.
 if(!/^https?:$/.test(location.protocol)){
  status(d,'Ouvrez MIXTAPE via http://localhost:8000 ou son adresse HTTPS. L’ouverture directe du fichier HTML ne permet pas d’identifier la page auprès de YouTube.');
  return;
 }
 const frame=document.createElement('iframe');
 frame.id='player'+d.letter;
 frame.title='Lecteur YouTube — platine '+d.letter;
 frame.width='100%';frame.height='100%';
 frame.referrerPolicy='strict-origin-when-cross-origin';
 frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
 frame.allowFullscreen=true;
 const params=new URLSearchParams({enablejsapi:'1',listType:'playlist',list:d.list,index:String(d.index),autoplay:'0',playsinline:'1',origin:location.origin});
 frame.src='https://www.youtube.com/embed/videoseries?'+params;
 d.root.querySelector('.video').replaceChildren(frame);
 d.player=new YT.Player(frame,{events:{onReady:()=>{if(!current())return;d.ready=true;updateTransport();d.root.querySelectorAll('[data-action],.speed select').forEach(b=>b.disabled=false);if(d.pendingLoop){restoreLoop(d,d.pendingLoop);d.pendingLoop=null}status(d,'Prêt · cliquez sur Lecture pour commencer.');prepareDeckAudio(d);mix();sync(d)},onStateChange:e=>{if(!current())return;if(e.data===1)applyDeckVolume(d,decks.some(track=>track.solo),true);const labels={'1':'Lecture en cours','2':'En pause','3':'Chargement…','0':'Morceau terminé','5':'Prêt à lire','-1':'Prêt à lire'};status(d,labels[e.data]||'Prêt');paintTransport();if(typeof loopTick==='function')loopTick(d);sync(d)},onPlaybackRateChange:()=>{if(current())rates(d)},onAutoplayBlocked:()=>{if(current())status(d,'Cliquez sur Lecture directement dans le lecteur YouTube.')},onError:e=>{if(!current())return;if(e.data===153){status(d,'Erreur YouTube 153 : identification de la page bloquée. Ouvrez le site directement dans un onglet, puis vérifiez les extensions ou réglages de confidentialité qui suppriment le référent pour ce site.');return;}const errors={2:'Lien ou identifiant non valide.',5:'Le navigateur ne peut pas lire cette vidéo.',100:'Vidéo supprimée ou privée.',101:'Intégration refusée par cette vidéo.',150:'Intégration refusée par cette vidéo.',153:'YouTube ne reconnaît pas l’origine de la page.'};status(d,(errors[e.data]||'Lecture indisponible.')+' Essayez le titre suivant ou ouvrez YouTube.')}}});
}
window.onYouTubeIframeAPIReady=()=>decks.forEach(createDeckPlayer);
$('#cross').oninput=mix;$('#master').oninput=$('#master').onchange=()=>mix();$('#center').onclick=()=>{$('#cross').value=50;mix()};$('#playall').onclick=toggleAll;$('#stopall').onclick=()=>{if(typeof cancelFade==='function')cancelFade();decks.forEach(d=>{if(d.ready){if(d.loop){d.loop.enabled=false;paintLoop(d)}d.player.pauseVideo();d.player.seekTo(0,true);d.player.pauseVideo()}})};$('#help').onclick=()=>$('#guide').showModal();$('#closehelp').onclick=()=>$('#guide').close();mix();
setInterval(()=>{decks.forEach(sync);paintTransport()},1500);const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.onerror=()=>decks.filter(d=>d.sourceType!=='local').forEach(d=>status(d,'YouTube est inaccessible. Vérifiez la connexion et les autorisations du navigateur.'));document.head.append(script);setTimeout(()=>decks.filter(d=>d.sourceType!=='local'&&!d.ready&&/^https?:$/.test(location.protocol)).forEach(d=>status(d,'YouTube tarde à répondre. Vérifiez la connexion ou rechargez la page.')),15000);
