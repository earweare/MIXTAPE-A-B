const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/app.js','utf8');let now=10000,id=0;const timers=new Map();
function advance(ms){const end=now+ms;while(true){const next=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;timers.delete(next[0]);now=next[1].at;next[1].fn()}now=end;}
const ui={'#cross':{value:0},'#master':{value:80},'#audio-cross-link':{checked:false},'#mixread':{},'#masterread':{}};
function deck(group){return {group,ready:true,volume:{value:50},player:{value:100,muted:false,calls:[],setVolume(v){this.calls.push(v);if(this.fail)throw Error('not ready');this.value=v;if(this.muteOnVolume)this.muted=true},getVolume(){return this.value},isMuted(){return this.muted},unMute(){this.muted=false;this.unlocks=(this.unlocks||0)+1},playVideo(){this.played=true}}}}
const decks=[deck('X'),deck('Y')];const ctx={decks,$:s=>ui[s],Date:{now:()=>now},setTimeout:(fn,ms)=>{timers.set(++id,{fn,at:now+ms});return id},clearTimeout:n=>timers.delete(n),clamp:(n,f)=>Number.isFinite(+n)?Math.max(0,Math.min(100,+n)):f,paintTrackSwitches(){},persist(){},status(d,msg){d.error=msg}};
vm.createContext(ctx);vm.runInContext(source.slice(source.indexOf('function deckAudioGain'),source.indexOf('\nfunction metadata')),ctx);
ctx.mix();assert.deepEqual(decks.map(d=>d.player.value),[40,40]);advance(200);
const otherCalls=decks[1].player.calls.length;
decks[0].player.muteOnVolume=true;
for(const level of [45,40,35,30,25]){decks[0].volume.value=level;ctx.mix();advance(5)}
advance(300);assert.equal(decks[0].player.value,20);assert.equal(decks[0].player.muted,false,'repair mute caused by volume command');assert.equal(decks[0].player.unlocks,1);assert.equal(decks[1].player.calls.length,otherCalls,'other decks untouched');
assert(decks[0].player.calls.length<=3,'coalesce slider burst');
decks[0].volume.value=0;ctx.mix();assert.equal(decks[0].player.value,0);advance(300);assert.equal(decks[0].player.unlocks,1,'zero stays silent');
decks[0].volume.value=50;ctx.mix();advance(300);assert.equal(decks[0].player.value,40);assert.equal(decks[0].player.muted,false);
ui['#cross'].value=100;ctx.mix(false);advance(300);assert.equal(decks[0].player.value,40,'video independent');
ui['#audio-cross-link'].checked=true;ctx.mix();advance(300);assert.equal(decks[0].player.value,0);assert.equal(decks[1].player.value,40);
ui['#audio-cross-link'].checked=false;decks[0].solo=true;ctx.mix();advance(300);assert.equal(decks[1].player.value,0);
decks[0].muted=true;ctx.mix();advance(300);assert.equal(decks[0].player.value,0);
decks[0].muted=false;decks[0].solo=false;ui['#master'].value=0;ctx.mix();advance(300);assert.deepEqual(decks.map(d=>d.player.value),[0,0]);
ui['#master'].value=50;decks[0].player.fail=true;ctx.mix();advance(300);assert.equal(decks[1].player.value,25);assert.equal(decks[0].lastVolume,null);decks[0].player.fail=false;
ctx.startDeck(decks[0]);assert.equal(decks[0].player.played,true);advance(300);assert.equal(decks[0].player.value,25);assert.equal(decks[0].player.muted,false);
// Pending verification must never touch a retired source.
decks[0].volume.value=80;ctx.mix();const old=decks[0].player,unlocks=old.unlocks;decks[0].player=deck('X').player;advance(400);assert.equal(old.unlocks,unlocks);assert.equal(decks[0].player.calls.length,0);
console.log('PASS: rate-limited per-track volume, asynchronous mute recovery once, zero/master/solo priority, independent/linked crossfade, failed and replaced players');
// Every ready track starts with sound enabled, without autoplay.
for(const group of ['X','X','Y']){
 const d=deck(group);d.player.muted=true;ctx.prepareDeckAudio(d);
 assert.equal(d.player.muted,false);assert.equal(d.player.value,25);assert.equal(d.player.played,undefined);
}
const silent=deck('X');silent.muted=true;silent.player.muted=true;ctx.prepareDeckAudio(silent);assert.equal(silent.player.muted,true);assert.equal(silent.player.value,0);
assert(source.includes("prepareDeckAudio(d);mix();sync(d)"));
console.log('PASS: ready tracks 1/2/3 explicitly unmuted without autoplay; intentional Mute preserved');
