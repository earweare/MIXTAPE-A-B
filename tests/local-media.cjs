const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.attributes={};this.listeners={};this.paused=true;this.currentTime=0;this.duration=20;this.playbackRate=1;this.readyState=3;this.videoWidth=1280;this.videoHeight=720;this.style={};this.classList={toggle(){}};this.value=0}
 append(...els){this.children.push(...els)}replaceChildren(...els){this.children=els}setAttribute(k,v){this.attributes[k]=v}removeAttribute(k){delete this.attributes[k]}load(){}play(){this.paused=false;return Promise.resolve()}pause(){this.paused=true}querySelector(){return new Element('div')}querySelectorAll(){return []}before(){}after(){}
}
let revoked=[],connections=[],gainChanges=[];
class AudioNode{constructor(){this.gain={value:0,setTargetAtTime:(...v)=>gainChanges.push(v)}}connect(n){connections.push(n)}disconnect(){this.disconnected=true}}
class AudioContext{constructor(){this.destination={};this.state='running';this.currentTime=4}createAnalyser(){const n=new AudioNode();n.getFloatTimeDomainData=b=>b.fill(0);return n}createGain(){return new AudioNode()}createMediaElementSource(){return new AudioNode()}resume(){return Promise.resolve()}}
const root=new Element('section'),videoBox=new Element('div'),title=new Element('span');root.querySelector=s=>s==='.video'?videoBox:s==='.playlist-title'?title:new Element('div');
const c={window:{AudioContext},document:{createElement:tag=>new Element(tag)},URL:{createObjectURL:f=>'blob:'+f.name,revokeObjectURL:u=>revoked.push(u)},decks:[],status:(d,s)=>d.statusText=s,resetLoop:d=>d.loop={enabled:false},restoreLoop:(d,l)=>d.loop=l,updateTransport(){},paintTransport(){},mix(){},persist(){},rates(){},highlight(){},loopTick(){},console};
vm.createContext(c);vm.runInContext(fs.readFileSync('dist/local-media.js','utf8')+'\nthis.api={loadLocalFiles,restoreLocalSource,localFileBank,localAudioGraph};',c);
const d={root,letter:'A',group:'X',volume:{value:80},tracks:new Element('div'),count:new Element('span'),localUI:{youtube:{},timeline:{},seek:{},time:{}}};
const files=[{name:'one.mp4',type:'video/mp4',size:10,lastModified:1},{name:'two.webm',type:'video/webm',size:20,lastModified:2}];
c.api.loadLocalFiles(d,files,{index:0,rate:1.5});assert.equal(d.ready,false);assert.equal(d.sourceType,'local');assert.equal(d.tracks.children.length,2);d.localVideo.onloadedmetadata();assert.equal(d.ready,true);assert.equal(d.player.getPlaybackRate(),1.5);
d.player.setVolume(35.75);assert.equal(gainChanges.at(-1)[0],.3575);d.player.setVolume(0);assert.equal(gainChanges.at(-1)[0],0);d.group='Y';d.player.setVolume(25);assert.equal(connections.at(-1),c.api.localAudioGraph().buses.Y);
d.player.seekTo(99);assert.equal(d.player.getCurrentTime(),20);d.player.nextVideo();assert.equal(d.player.getPlaylistIndex(),1);assert.equal(d.ready,false);d.localVideo.onloadedmetadata();assert.equal(d.ready,true);
const config={localFiles:d.localFiles,index:1,rate:1,loop:{enabled:false}};c.api.restoreLocalSource(d,config);assert.equal(d.player.getPlaylistIndex(),1);assert.equal(revoked.length,2);d.localVideo.onloadedmetadata();
c.api.localFileBank.clear();c.api.restoreLocalSource(d,config);assert.equal(d.localWaiting,true);assert.equal(d.ready,false);assert.equal(d.player,null);assert.equal(revoked.length,4);
assert.throws(()=>c.api.loadLocalFiles(d,[{name:'text.txt',type:'text/plain'}]),/vidéo/);
// Composition uses the existing video elements; YouTube is excluded.
const drawCalls=[];function canvas(){const ctx={globalAlpha:1,fillRect(){},drawImage(...args){drawCalls.push({alpha:this.globalAlpha,args})}};return {width:640,height:360,getContext:()=>ctx}}
const projection=fs.readFileSync('dist/projection.js','utf8');const drawing=projection.slice(projection.indexOf('function fitVideo'),projection.indexOf("window.addEventListener('beforeunload'"));
const v=new Element('video'),cross={value:0};const pc={window:{},document:{createElement:()=>canvas()},decks:[{letter:'A',sourceType:'local',ready:true,group:'X',localVideo:v},{letter:'C',sourceType:'local',ready:true,group:'Y',localVideo:v},{letter:'B',sourceType:'youtube',ready:true}],$:()=>cross,projectionMode:'fade',projectionBlack:false};vm.createContext(pc);vm.runInContext(drawing,pc);
pc.window.MixtapeProjection.render(canvas());assert.equal(drawCalls.at(-1).alpha,0);cross.value=100;pc.window.MixtapeProjection.render(canvas());assert.equal(drawCalls.at(-1).alpha,1);
pc.projectionMode='mosaic';drawCalls.length=0;pc.window.MixtapeProjection.render(canvas());assert.equal(drawCalls.length,2);pc.projectionBlack=true;drawCalls.length=0;pc.window.MixtapeProjection.render(canvas());assert.equal(drawCalls.length,0);
console.log('PASS: local loading, gain/master zero, routing, seeking, playlist, recall/relink, URL cleanup, projection endpoints/mosaic/blackout.');
