'use strict';
let projectionWindow=null,projectionMode='fade',projectionBlack=false;
const projectionBox=document.createElement('details');projectionBox.className='projection-panel';
projectionBox.innerHTML='<summary>Projection locale</summary><label for="projection-mode">Image</label><select id="projection-mode"><option value="fade">Fondu X / Y</option><option value="mosaic">Mosaïque</option></select><button id="open-projection">Ouvrir la projection</button><button id="projection-black" aria-pressed="false">Noir</button><small>Vidéos locales · son dans la régie</small><p id="projection-notice" role="status"></p>';
$('.mixer').append(projectionBox);
const projectionHeaderButton=document.createElement('button');projectionHeaderButton.textContent='Projection';projectionHeaderButton.onclick=openProjection;document.querySelector('header .top').prepend(projectionHeaderButton);
function updateProjectionOptions(){
 const menu=$('#projection-mode'),old=menu.value;
 const existing=Array.from(menu.options).filter(o=>o.value.startsWith('deck:')).map(o=>o.value).join();
 const wanted=decks.map(d=>'deck:'+d.letter).join();if(existing===wanted)return;
 Array.from(menu.options).filter(o=>o.value.startsWith('deck:')).forEach(o=>o.remove());
 decks.forEach(d=>{const option=document.createElement('option');option.value='deck:'+d.letter;option.textContent='Piste '+d.letter;menu.append(option)});
 menu.value=Array.from(menu.options).some(o=>o.value===old)?old:'fade';projectionMode=menu.value;
}
$('#projection-mode').onchange=e=>projectionMode=e.target.value;
$('#projection-black').onclick=()=>{projectionBlack=!projectionBlack;$('#projection-black').setAttribute('aria-pressed',String(projectionBlack));$('#projection-black').textContent=projectionBlack?'Rétablir l’image':'Noir'};
$('#open-projection').onclick=openProjection;
function openProjection(){
 projectionBox.open=true;
 if(projectionWindow&&!projectionWindow.closed){projectionWindow.focus();return}
 projectionWindow=window.open('projection.html?v=0.4.2','mixtape-projection','popup,width=1280,height=720');
 $('#projection-notice').textContent=projectionWindow?'Déplacez la fenêtre sur le second écran, puis cliquez sur Plein écran.':'Autorisez les fenêtres surgissantes pour ouvrir la projection.';
}
function fitVideo(ctx,video,x,y,w,h){
 if(video.readyState<2||!video.videoWidth||!video.videoHeight)return;
 const scale=Math.min(w/video.videoWidth,h/video.videoHeight),dw=video.videoWidth*scale,dh=video.videoHeight*scale;
 ctx.drawImage(video,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
}
function drawGrid(ctx,items,w,h){
 ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);if(!items.length)return;
 const columns=items.length===1?1:Math.ceil(Math.sqrt(items.length)),rows=Math.ceil(items.length/columns);
 items.forEach((d,i)=>fitVideo(ctx,d.localVideo,(i%columns)*w/columns,Math.floor(i/columns)*h/rows,w/columns,h/rows));
}
const projectionLayers=[document.createElement('canvas'),document.createElement('canvas')];
function projectionStatus(){
 if(projectionBlack)return '';
 const local=decks.filter(d=>d.sourceType==='local'&&d.localVideo&&d.ready);
 if(!local.length)return 'Chargez une vidéo avec « Vidéos locales » dans la régie. Les lecteurs YouTube ne peuvent pas être projetés ici.';
 if(projectionMode.startsWith('deck:')&&!local.some(d=>d.letter===projectionMode.slice(5)))return 'La piste sélectionnée ne contient pas de vidéo locale prête. Choisissez une autre piste ou Mosaïque.';
 if(projectionMode==='fade'){
  const cross=Number($('#cross').value)/100;
  if(!local.some(d=>(d.group==='X'&&cross<1)||(d.group==='Y'&&cross>0)))return 'Aucune vidéo locale du côté audible du crossfade. Déplacez le crossfade, affectez une vidéo à X/Y ou choisissez Mosaïque.';
 }
 return '';
}
window.MixtapeProjection={getStatus:projectionStatus,render(canvas){
 const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
 if(projectionBlack)return;
 const local=decks.filter(d=>d.sourceType==='local'&&d.localVideo&&d.ready);
 if(projectionMode==='mosaic'){drawGrid(ctx,local,w,h);return}
 if(projectionMode.startsWith('deck:')){drawGrid(ctx,local.filter(d=>d.letter===projectionMode.slice(5)),w,h);return}
 ['X','Y'].forEach((group,i)=>{const layer=projectionLayers[i];if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}drawGrid(layer.getContext('2d'),local.filter(d=>d.group===group),w,h)});
 ctx.drawImage(projectionLayers[0],0,0);ctx.globalAlpha=Number($('#cross').value)/100;ctx.drawImage(projectionLayers[1],0,0);ctx.globalAlpha=1;
}};
window.addEventListener('beforeunload',()=>{try{if(projectionWindow&&!projectionWindow.closed)projectionWindow.close()}catch{}});
// Actual summed audio from the local-media group buses, after all gain controls.
const meters=document.createElement('section');meters.className='sum-meters';meters.innerHTML='<strong>Niveaux audio locaux</strong><div class="meter-pair"></div><small>YouTube non mesuré · crêtes dBFS</small><small id=meters-notice></small>';
$('.crossfade-lfo').after(meters);
const meterNodes={};
for(const group of ['X','Y']){const node=document.createElement('div');node.className='sum-meter';node.innerHTML='<span class="meter-name"></span><div class="meter-well" role="meter" aria-valuemin="-60" aria-valuemax="0"><i></i></div><output>−∞</output>';node.querySelector('.meter-name').textContent=group;node.querySelector('[role=meter]').setAttribute('aria-label','Crête des vidéos locales du groupe '+group);meters.querySelector('.meter-pair').append(node);meterNodes[group]={node,well:node.querySelector('.meter-well'),bar:node.querySelector('i'),out:node.querySelector('output'),samples:new Float32Array(2048)}}
let lastMeterTime=0;
function meterFrame(now){
 if(now-lastMeterTime>=66){lastMeterTime=now;updateProjectionOptions();
 const localReady=decks.filter(d=>d.sourceType==='local'&&d.ready);
 $('#meters-notice').textContent=!localReady.length?'Chargez une vidéo locale pour mesurer le son.':localAudio?.context.state!=='running'?'Cliquez sur Lecture pour activer l’audio local.':!localReady.some(d=>d.group==='X'||d.group==='Y')?'Affectez une piste locale à X ou Y pour mesurer sa somme.':'';
 for(const group of ['X','Y']){const meter=meterNodes[group];let peak=0;
 if(localAudio&&localAudio.context.state==='running'){localAudio.buses[group].getFloatTimeDomainData(meter.samples);for(const sample of meter.samples)peak=Math.max(peak,Math.abs(sample))}
 const db=peak>0?20*Math.log10(peak):-Infinity,level=Math.max(0,Math.min(1,(db+60)/60));
 meter.bar.style.transform='scaleY('+level+')';meter.out.textContent=decks.some(d=>d.sourceType==='local'&&d.ready&&d.group===group)?(db>-60?db.toFixed(1):'−∞'):'—';meter.well.setAttribute('aria-valuenow',String(Math.max(-60,Math.min(0,db))));meter.node.classList.toggle('over',db>=0);
 const members=decks.filter(d=>d.group===group).map(d=>d.letter).join('');meter.node.querySelector('.meter-name').textContent=group+' · '+(members||'—');
 }}requestAnimationFrame(meterFrame);
}
updateProjectionOptions();requestAnimationFrame(meterFrame);
