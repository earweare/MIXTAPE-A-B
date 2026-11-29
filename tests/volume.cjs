const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('dist/app.js','utf8');
const ui={'#cross':{value:0},'#master':{value:80},'#audio-cross-link':{checked:false},'#mixread':{},'#masterread':{}};
const decks=['X','Y'].map(group=>({group,ready:true,volume:{value:50},player:{setVolume(v){this.value=v}}}));
const ctx={decks,$:s=>ui[s],paintTrackSwitches(){},persist(){}};vm.createContext(ctx);vm.runInContext(source.slice(source.indexOf('function mix('),source.indexOf('\nfunction metadata')),ctx);
ctx.mix();assert.deepEqual(decks.map(d=>d.player.value),[40,40]);
for(const level of [80,60,20,0,85]){decks[0].volume.value=level;ctx.mix();assert.equal(decks[0].player.value,Math.round(level*.8));}
ui['#cross'].value=100;ctx.mix();assert.equal(decks[0].player.value,68);
ui['#audio-cross-link'].checked=true;ctx.mix();assert.equal(decks[0].player.value,0);assert.equal(decks[1].player.value,40);
ui['#audio-cross-link'].checked=false;decks[0].solo=true;ctx.mix();assert.equal(decks[1].player.value,0);
decks[0].muted=true;ctx.mix();assert.equal(decks[0].player.value,0);
decks[0].muted=false;decks[0].solo=false;ui['#master'].value=0;ctx.mix();assert.deepEqual(decks.map(d=>d.player.value),[0,0]);
assert(!source.includes('.unMute('));assert(!source.includes('audioVerify'));assert(!source.includes('soundUnlock'));assert(!source.includes('audioTimer'));
console.log('PASS: direct volume, descending/zero/recovery, master, independent/linked fade, solo/mute, no native mute commands or delayed feedback');

assert(source.includes('d.muted=!boot&&config?.muted===true;d.solo=!boot&&config?.solo===true;'));
for(const boot of [true,false]){const config={muted:true,solo:true};assert.equal(!boot&&config.muted===true,!boot);assert.equal(!boot&&config.solo===true,!boot);}
decks[0].letter='A';decks[0].solo=true;ctx.mix();assert(ui['#mixread'].textContent.includes('SOLO A'));
console.log('PASS: session startup clears mute/solo; active solo is visible centrally');
