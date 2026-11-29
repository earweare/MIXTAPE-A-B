const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/app.js','utf8');
const ui={'#cross':{value:0},'#master':{value:80},'#audio-cross-link':{checked:false},'#mixread':{},'#masterread':{}};
function deck(group){return {group,ready:true,volume:{value:50},player:{value:100,muted:false,calls:0,setVolume(v){this.calls++;if(this.fail)throw Error('not ready');this.value=v},getVolume(){return this.value},mute(){throw Error('Automatic YouTube mute is forbidden')},isMuted(){return this.muted},unMute(){this.muted=false}}}}
const decks=[deck('X'),deck('Y')];let persisted=0;
const ctx={decks,$:s=>ui[s],clamp:(n,f)=>Number.isFinite(+n)?Math.max(0,Math.min(100,+n)):f,paintTrackSwitches(){},persist(){persisted++},status(d,msg){d.error=msg}};
vm.createContext(ctx);vm.runInContext(source.slice(source.indexOf('function deckAudioGain'),source.indexOf('\nfunction metadata')),ctx);
ctx.mix();assert.deepEqual(decks.map(d=>d.player.value),[40,40]);
ui['#cross'].value=100;ctx.mix(false);assert.deepEqual(decks.map(d=>d.player.value),[40,40]);assert.equal(decks[0].player.calls,1,'video LFO does not flood audio');
decks[0].player.value=100;decks[0].player.muted=true;ctx.mix();assert.equal(decks[0].player.value,40,'manual action resends unchanged cached value');assert.equal(decks[0].player.muted,true,'volume does not change native mute');decks[0].player.muted=false;
decks[0].volume.value=20;ctx.mix();assert.equal(decks[0].player.value,16);
ui['#master'].value=0;ctx.mix();assert.deepEqual(decks.map(d=>d.player.value),[0,0]);
ui['#master'].value=50;ctx.mix();assert.deepEqual(decks.map(d=>d.player.value),[10,25]);
decks[0].player.fail=true;decks[1].volume.value=80;ctx.mix();assert.equal(decks[1].player.value,40);assert.equal(decks[0].lastVolume,null);assert(decks[0].error);decks[0].player.fail=false;ctx.mix(false);assert.equal(decks[0].player.value,10);
decks[0].solo=true;ctx.mix();assert.equal(decks[1].player.value,0);decks[0].muted=true;ctx.mix();assert.equal(decks[0].player.value,0);decks[0].solo=false;decks[0].muted=false;
ui['#audio-cross-link'].checked=true;ctx.mix();assert.equal(decks[0].player.value,0);assert.equal(decks[1].player.value,40);
console.log('PASS: track/master, independent video LFO, cached command retry, YouTube mute, failed player isolation, solo/mute, linked fade');

// No polling/reverse synchronization: delayed iframe echoes cannot alter track gain.
assert(!source.includes('function syncYouTubeVolume'));
ui['#master'].value=50;ui['#audio-cross-link'].checked=false;
for(const level of [80,60,40,20,0,20,80]){
 decks[0].volume.value=level;ctx.mix();assert.equal(decks[0].player.value,level/2);
 assert.equal(decks[0].player.muted,false);
}
ui['#audio-cross-link'].checked=true;
for(let i=0;i<5;i++){
 ui['#cross'].value=100;ctx.mix(false);assert.equal(decks[0].player.value,0);
 ui['#cross'].value=0;ctx.mix(false);assert.equal(decks[0].player.value,40);
 assert.equal(decks[0].volume.value,80);assert.equal(decks[0].player.muted,false);
}
console.log('PASS: descending slider, zero and recovery, repeated fade without native mute or reverse feedback');
let started=0,unmuted=0;
decks[0].player.playVideo=()=>started++;
decks[0].player.unMute=()=>unmuted++;
decks[0].player.isMuted=()=>false; // stale cached state must not suppress explicit unlock
ctx.startDeck(decks[0]);assert.equal(started,1);assert.equal(unmuted,1);
decks[0].muted=true;ctx.startDeck(decks[0]);assert.equal(unmuted,1);assert.equal(decks[0].player.value,0);
decks[0].muted=false;decks[0].player.isMuted=()=>true;decks[0].soundUnlock={hidden:true};ctx.paintSoundUnlock(decks[0]);assert.equal(decks[0].soundUnlock.hidden,false);
ui['#master'].value=0;ctx.paintSoundUnlock(decks[0]);assert.equal(decks[0].soundUnlock.hidden,true);
console.log('PASS: explicit playback unlock, stale mute state, track mute and master-zero priority');

ui['#master'].value=50;decks[0].muted=false;
const calls=[];decks[0].player.unMute=()=>{calls.push('unMute');decks[0].player.value=100};decks[0].player.setVolume=v=>{calls.push('volume');decks[0].player.value=v};decks[0].player.playVideo=()=>calls.push('play');
ctx.startDeck(decks[0]);assert.deepEqual(calls,['unMute','volume','play']);assert.equal(decks[0].player.value,40);
calls.length=0;decks[0].volume.value=20;ctx.mix();assert.deepEqual(calls,['volume']);assert.equal(decks[0].player.value,10);
console.log('PASS: unlock before setting gain; slider sends volume only, no mute/unmute');
