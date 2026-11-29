'use strict';
// Passive stereo metering: no input audio is ever monitored to the speakers.
const masterMeters=document.createElement('section');masterMeters.className='master-meters';
masterMeters.innerHTML='<div class="master-meter-heading"><strong>Master stéréo</strong><button id="meter-reset" title="Effacer les crêtes mémorisées">Crêtes</button></div><div id="stereo-bars"></div><details><summary>Source du vumètre</summary><select id="meter-source" aria-label="Source du vumètre"><option value="local">Mix local · hors YouTube</option><option value="input">Retour audio · YouTube inclus</option></select><select id="meter-input" aria-label="Entrée de retour audio" hidden><option value="">Choisir le retour stéréo…</option></select><button id="meter-enable" hidden>Autoriser les entrées</button><button id="meter-stop" hidden>Arrêter la mesure</button><small>Pour YouTube : sélectionner un retour/loopback qui reçoit la sortie du navigateur.</small></details><small id="meter-state" role="status">Mix local uniquement · YouTube non mesuré</small>';
$('.crossfade-lfo').after(masterMeters);
const meterChannels=['L','R'].map(label=>{const row=document.createElement('div');row.className='stereo-meter';row.innerHTML='<span>'+label+'</span><div class="stereo-meter-well" role="meter" aria-label="Niveau '+label+' en dBFS" aria-valuemin="-60" aria-valuemax="0"><i></i><b></b></div><output>—</output>';$('#stereo-bars').append(row);return {row,well:row.querySelector('.stereo-meter-well'),fill:row.querySelector('i'),hold:row.querySelector('b'),out:row.querySelector('output'),buffer:new Float32Array(4096),peak:-Infinity,until:0,clip:false}});
let stereoGraph=null,meterStream=null,meterInputContext=null,meterGeneration=0;
function meterStats(samples){let sum=0,peak=0;for(let i=0;i<samples.length;i++){const v=samples[i];sum+=v*v;peak=Math.max(peak,Math.abs(v))}return {rms:sum>0?10*Math.log10(sum/samples.length):-Infinity,peak:peak>0?20*Math.log10(peak):-Infinity}}
function meterScale(db){return Math.max(0,Math.min(1,(db+60)/60))}
function buildStereoMeter(context,sources){
 const sum=context.createGain(),split=context.createChannelSplitter(2),silent=context.createGain();silent.gain.value=0;silent.connect(context.destination);sum.connect(split);
 const analysers=[0,1].map(channel=>{const a=context.createAnalyser();a.fftSize=4096;split.connect(a,channel,0);a.connect(silent);return a});sources.forEach(source=>source.connect(sum));
 return {context,analysers,dispose(){sources.forEach(source=>{try{source.disconnect(sum)}catch{}});sum.disconnect();split.disconnect();analysers.forEach(a=>a.disconnect());silent.disconnect()}};
}
function resetMeterPeaks(){meterChannels.forEach(c=>{c.peak=-Infinity;c.until=0;c.clip=false})}
$('#meter-reset').onclick=resetMeterPeaks;
function releaseMeter(){meterGeneration++;if(stereoGraph)stereoGraph.dispose();stereoGraph=null;if(meterStream)meterStream.getTracks().forEach(track=>track.stop());meterStream=null;if(meterInputContext)meterInputContext.close().catch(()=>{});meterInputContext=null;$('#meter-stop').hidden=true;resetMeterPeaks()}
async function enumerateMeterInputs(){
 const menu=$('#meter-input'),selected=menu.value,devices=await navigator.mediaDevices.enumerateDevices();menu.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent='Choisir le retour stéréo…';menu.append(empty);
 devices.filter(d=>d.kind==='audioinput').forEach((device,index)=>{const o=document.createElement('option');o.value=device.deviceId;o.textContent=device.label||'Entrée audio '+(index+1);menu.append(o)});menu.value=Array.from(menu.options).some(o=>o.value===selected)?selected:'';
}
$('#meter-source').onchange=()=>{releaseMeter();const input=$('#meter-source').value==='input';$('#meter-input').hidden=!input;$('#meter-enable').hidden=!input;$('#meter-state').textContent=input?'Sélectionnez le retour stéréo de la sortie navigateur.':'Mix local uniquement · YouTube non mesuré';if(input&&navigator.mediaDevices?.enumerateDevices)enumerateMeterInputs().catch(()=>{})};
$('#meter-enable').onclick=async()=>{
 if(!navigator.mediaDevices?.getUserMedia){$('#meter-state').textContent='Entrées audio indisponibles dans ce navigateur.';return}
 const generation=++meterGeneration;$('#meter-enable').disabled=true;
 try{const permission=await navigator.mediaDevices.getUserMedia({audio:true});permission.getTracks().forEach(t=>t.stop());if(generation!==meterGeneration)return;await enumerateMeterInputs();$('#meter-state').textContent='Choisissez le retour/loopback stéréo, pas le microphone.'}
 catch(e){if(generation===meterGeneration)$('#meter-state').textContent=e.name==='NotAllowedError'?'Accès audio refusé. Autorisez les entrées pour mesurer le retour.':'Aucune entrée audio accessible.'}
 finally{$('#meter-enable').disabled=false}
};
$('#meter-input').onchange=async()=>{
 releaseMeter();const id=$('#meter-input').value;if(!id)return;
 const generation=meterGeneration;$('#meter-state').textContent='Connexion au retour audio…';
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:{deviceId:{exact:id},channelCount:{ideal:2},echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
  if(generation!==meterGeneration){stream.getTracks().forEach(t=>t.stop());return}
  meterStream=stream;const Context=window.AudioContext||window.webkitAudioContext;meterInputContext=new Context();await meterInputContext.resume();if(generation!==meterGeneration)return;
  stereoGraph=buildStereoMeter(meterInputContext,[meterInputContext.createMediaStreamSource(stream)]);const track=stream.getAudioTracks()[0],channels=track.getSettings().channelCount;
  $('#meter-state').textContent=(track.label||'Retour audio')+(channels===1?' · entrée mono':' · L/R');$('#meter-stop').hidden=false;
  track.onended=()=>{if(generation===meterGeneration){releaseMeter();$('#meter-state').textContent='Retour audio déconnecté.'}};
 }catch(e){if(generation===meterGeneration){releaseMeter();$('#meter-state').textContent='Retour indisponible : sélectionnez une autre entrée ou autorisez son accès.'}}
};
$('#meter-stop').onclick=()=>{releaseMeter();$('#meter-state').textContent='Mesure arrêtée.'};
function updateMasterMeters(){
 if($('#meter-source').value==='local'&&localAudio&&!stereoGraph)stereoGraph=buildStereoMeter(localAudio.context,Object.values(localAudio.buses));
 const active=stereoGraph?.context.state==='running',now=performance.now();
 for(let i=0;i<2;i++){const c=meterChannels[i];let stats={rms:-Infinity,peak:-Infinity};if(active){stereoGraph.analysers[i].getFloatTimeDomainData(c.buffer);stats=meterStats(c.buffer)}
  if(stats.peak>=c.peak||now>c.until){c.peak=stats.peak;c.until=now+1000}if(stats.peak>=0)c.clip=true;
  c.fill.style.transform='scaleX('+meterScale(stats.rms)+')';c.hold.style.left=(meterScale(c.peak)*100)+'%';c.row.classList.toggle('clipped',c.clip);c.out.textContent=!active?'—':Number.isFinite(c.peak)&&c.peak>-60?c.peak.toFixed(1):'−∞';c.well.setAttribute('aria-valuenow',String(Math.max(-60,Math.min(0,stats.rms))));
 }
}
const masterMeterTimer=setInterval(updateMasterMeters,50);
window.addEventListener('pagehide',()=>{releaseMeter()});
