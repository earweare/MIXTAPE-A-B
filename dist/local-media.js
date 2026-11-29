'use strict';
// Local files stay in this browser session. Only descriptors enter saved mixtapes.
const localFileBank=new Map();
let localAudio=null;
function fileDescriptor(file){return {name:file.name,size:file.size,lastModified:file.lastModified}}
function localFileKey(file){return JSON.stringify([file.name,file.size,file.lastModified])}
function localAudioGraph(){
 if(localAudio)return localAudio;
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context)throw Error('Audio local non disponible dans ce navigateur.');
 const context=new Context(),buses={};
 for(const group of ['X','Y','I']){const analyser=context.createAnalyser();analyser.fftSize=2048;analyser.connect(context.destination);buses[group]=analyser}
 localAudio={context,buses};return localAudio;
}
function initLocalControls(d){
 if(d.localUI)return;
 const bar=document.createElement('div');bar.className='local-source';
 const pick=document.createElement('button');pick.type='button';pick.textContent='Vidéos locales';pick.setAttribute('aria-label','Charger des vidéos locales '+d.letter);
 const input=document.createElement('input');input.type='file';input.accept='video/*';input.multiple=true;input.hidden=true;
 const youtube=document.createElement('button');youtube.type='button';youtube.textContent='YouTube';youtube.hidden=d.sourceType!=='local';
 const seek=document.createElement('input');seek.type='range';seek.min=0;seek.max=0;seek.step=.05;seek.value=0;seek.setAttribute('aria-label','Position vidéo '+d.letter);
 const time=document.createElement('output');const timeline=document.createElement('div');timeline.className='local-timeline';timeline.hidden=true;timeline.append(seek,time);
 pick.onclick=()=>input.click();input.onchange=()=>{const files=Array.from(input.files||[]);if(files.length){try{loadLocalFiles(d,files,d.localWaiting?{index:d.index,rate:d.pendingRate,loop:d.pendingLoop}:{});}catch(e){status(d,e.message)}}input.value=''};
 youtube.onclick=()=>{d.root.querySelector('form').requestSubmit()};
 seek.oninput=()=>{if(d.ready&&d.sourceType==='local')d.player.seekTo(Number(seek.value))};
 bar.append(pick,youtube,input);d.root.querySelector('.video').before(bar);d.root.querySelector('.video').after(timeline);
 d.localUI={bar,pick,input,youtube,seek,time,timeline};
 if(d.sourceType==='local')restoreLocalSource(d,d);
}
function paintSource(d){
 const local=d.sourceType==='local';d.root.classList.toggle('is-local',local);
 if(d.localUI){d.localUI.youtube.hidden=!local;d.localUI.timeline.hidden=!local||!d.ready}
}
function disposeDeckSource(d){
 d.generation=(d.generation||0)+1;d.ready=false;
 if(d.player){d.player.destroy();d.player=null}
 resetLoop(d);d.root.querySelector('.video').replaceChildren();
 d.root.querySelectorAll('[data-action],.speed select').forEach(b=>b.disabled=true);
 if(d.loopUI)d.loopUI.fieldset.disabled=true;
}
function restoreLocalSource(d,config){
 const descriptors=config.localFiles||[];
 const files=descriptors.map(f=>localFileBank.get(localFileKey(f)));
 const options={index:config.index,rate:config.pendingRate??config.rate,loop:config.pendingLoop??config.loop};
 if(files.length&&files.every(Boolean)){loadLocalFiles(d,files,options);return}
 disposeDeckSource(d);d.sourceType='local';d.localWaiting=true;d.localFiles=descriptors;
 d.index=options.index||0;d.pendingRate=options.rate||1;d.pendingLoop=options.loop;
 const placeholder=document.createElement('p');placeholder.className='empty';placeholder.textContent='Resélectionnez les fichiers vidéo de cette piste.';d.root.querySelector('.video').append(placeholder);
 d.tracks.replaceChildren();descriptors.forEach(f=>{const row=document.createElement('p');row.className='empty';row.textContent=f.name;d.tracks.append(row)});
 d.count.textContent=descriptors.length+' fichiers à retrouver';d.root.querySelector('.playlist-title').textContent='Vidéos locales';
 status(d,'Fichiers locaux à resélectionner.');paintSource(d);updateTransport();
}
function loadLocalFiles(d,files,options={}){
 if(!files.length)return;
 if(files.some(f=>!f.type.startsWith('video/')&&!/\.(mp4|m4v|mov|webm|ogv|ogg|mkv)$/i.test(f.name)))throw Error('Sélectionnez des fichiers vidéo.');
 const graph=localAudioGraph();graph.context.resume().catch(()=>{});
 disposeDeckSource(d);d.sourceType='local';d.lastVolume=null;d.localWaiting=false;d.localFiles=files.map(fileDescriptor);files.forEach(f=>localFileBank.set(localFileKey(f),f));
 const video=document.createElement('video');video.playsInline=true;video.preload='auto';video.setAttribute('aria-label','Vidéo locale '+d.letter);
 d.root.querySelector('.video').append(video);d.localVideo=video;
 const source=graph.context.createMediaElementSource(video),gain=graph.context.createGain();source.connect(gain);gain.gain.value=0;
 let group=d.group||'I';gain.connect(graph.buses[group]);
 const urls=files.map(f=>URL.createObjectURL(f));let index=Math.max(0,Math.min(files.length-1,options.index||0)),destroyed=false,playOnLoad=false;
 let rate=Number.isFinite(options.rate)?options.rate:1;
 function id(){return 'local:'+localFileKey(files[index])}
 function play(){graph.context.resume().then(()=>{if(!destroyed)return video.play()}).catch(()=>{if(!destroyed)status(d,'Cliquez sur Lecture pour autoriser le son.')})}
 function choose(next,autoplay=false){
  video.pause();d.ready=false;resetLoop(d);index=(next+files.length)%files.length;d.index=index;playOnLoad=autoplay;
  video.src=urls[index];video.load();status(d,'Chargement : '+files[index].name);d.root.querySelector('.playlist-title').textContent=files[index].name;highlight(d);
 }
 d.player={
  playVideo:play,pauseVideo:()=>video.pause(),nextVideo:()=>choose(index+1,true),previousVideo:()=>choose(index-1,true),playVideoAt:i=>choose(i,true),
  getPlaylist:()=>[],getPlaylistIndex:()=>index,getVideoData:()=>({video_id:id(),title:files[index].name,author:'Fichier local'}),
  getAvailablePlaybackRates:()=>[.25,.5,.75,1,1.25,1.5,2],getPlaybackRate:()=>video.playbackRate,setPlaybackRate:r=>{rate=r;video.playbackRate=r},
  getDuration:()=>Number.isFinite(video.duration)?video.duration:0,getCurrentTime:()=>video.currentTime,
  seekTo:t=>{if(Number.isFinite(video.duration))video.currentTime=Math.max(0,Math.min(video.duration,t))},getPlayerState:()=>video.ended?0:video.paused?2:1,
  setVolume:value=>{const next=d.group||'I';if(next!==group){gain.disconnect();gain.connect(graph.buses[next]);group=next}gain.gain.setTargetAtTime(Math.max(0,Math.min(1,value/100)),graph.context.currentTime,.008)},
  destroy:()=>{destroyed=true;video.pause();video.removeAttribute('src');video.load();source.disconnect();gain.disconnect();urls.forEach(url=>URL.revokeObjectURL(url));d.localVideo=null}
 };
 video.onloadedmetadata=()=>{if(destroyed)return;d.ready=true;video.playbackRate=rate;d.pendingRate=null;d.pendingLoop=null;d.root.querySelectorAll('[data-action],.speed select').forEach(b=>b.disabled=false);if(options.loop){restoreLoop(d,options.loop);options.loop=null}if(d.loopUI)d.loopUI.fieldset.disabled=false;paintSource(d);rates(d);highlight(d);mix();updateTransport();status(d,'Prêt : '+files[index].name);if(playOnLoad)play()};
 video.onplay=()=>{paintTransport();status(d,'Lecture : '+files[index].name);highlight(d)};video.onpause=()=>{if(!destroyed){paintTransport();status(d,'En pause : '+files[index].name)}};
 video.ontimeupdate=()=>{if(destroyed||!d.localUI)return;d.localUI.seek.max=Number.isFinite(video.duration)?video.duration:0;if(document.activeElement!==d.localUI.seek)d.localUI.seek.value=video.currentTime;d.localUI.time.textContent=formatMediaTime(video.currentTime)+' / '+formatMediaTime(video.duration)};
 video.onended=()=>{paintTransport();if(d.loop?.enabled)loopTick(d);else if(index<files.length-1)choose(index+1,true);else status(d,'Fin de la collection locale')};
 video.onerror=()=>{if(destroyed)return;d.ready=false;updateTransport();status(d,'Vidéo illisible : essayez un MP4 H.264/AAC ou un WebM compatible avec votre navigateur.')};
 d.ids=[];d.tracks.replaceChildren();files.forEach((file,i)=>{const button=document.createElement('button');button.className='track';button.textContent=String(i+1).padStart(2,'0')+' · '+file.name;button.onclick=()=>choose(i,true);d.tracks.append(button)});d.count.textContent=files.length+' vidéos locales';
 choose(index);paintSource(d);updateTransport();persist();
}
function formatMediaTime(seconds){if(!Number.isFinite(seconds))return '—';return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')}
window.initLocalControls=initLocalControls;decks.forEach(initLocalControls);
