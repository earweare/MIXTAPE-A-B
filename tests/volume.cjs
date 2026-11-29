const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/app.js','utf8');
const ui={'#cross':{value:0},'#master':{value:80},'#audio-cross-link':{checked:false},'#mixread':{},'#masterread':{}};
function deck(group){return {group,ready:true,volume:{value:50},player:{value:100,muted:false,calls:0,setVolume(v){this.calls++;if(this.fail)throw Error('not ready');this.value=v},isMuted(){return this.muted},unMute(){this.muted=false}}}}
const decks=[deck('X'),deck('Y')];let persisted=0;
const ctx={decks,$:s=>ui[s],clamp:(n,f)=>Number.isFinite(+n)?Math.max(0,Math.min(100,+n)):f,paintTrackSwitches(){},persist(){persisted++},status(d,msg){d.error=msg}};
vm.createContext(ctx);vm.runInContext(source.slice(source.indexOf('function applyDeckVolume'),source.indexOf('\nfunction metadata')),ctx);
ctx.mix();assert.deepEqual(decks.map(d=>d.player.value),[40,40]);
ui['#cross'].value=100;ctx.mix(false);assert.deepEqual(decks.map(d=>d.player.value),[40,40]);assert.equal(decks[0].player.calls,1,'video LFO does not flood audio');
decks[0].player.value=100;decks[0].player.muted=true;ctx.mix();assert.equal(decks[0].player.value,40,'manual action resends unchanged cached value');assert.equal(decks[0].player.muted,false);
decks[0].volume.value=20;ctx.mix();assert.equal(decks[0].player.value,16);
ui['#master'].value=0;ctx.mix();assert.deepEqual(decks.map(d=>d.player.value),[0,0]);
ui['#master'].value=50;ctx.mix();assert.deepEqual(decks.map(d=>d.player.value),[10,25]);
decks[0].player.fail=true;decks[1].volume.value=80;ctx.mix();assert.equal(decks[1].player.value,40);assert.equal(decks[0].lastVolume,null);assert(decks[0].error);decks[0].player.fail=false;ctx.mix(false);assert.equal(decks[0].player.value,10);
decks[0].solo=true;ctx.mix();assert.equal(decks[1].player.value,0);decks[0].muted=true;ctx.mix();assert.equal(decks[0].player.value,0);decks[0].solo=false;decks[0].muted=false;
ui['#audio-cross-link'].checked=true;ctx.mix();assert.equal(decks[0].player.value,0);assert.equal(decks[1].player.value,40);
console.log('PASS: track/master, independent video LFO, cached command retry, YouTube mute, failed player isolation, solo/mute, linked fade');
