'use strict';
const canvas=document.querySelector('#screen'),notice=document.querySelector('#screen-notice');
function resize(){const ratio=Math.min(devicePixelRatio||1,2),scale=Math.min(1,1920/(innerWidth*ratio),1080/(innerHeight*ratio));canvas.width=Math.max(1,Math.round(innerWidth*ratio*scale));canvas.height=Math.max(1,Math.round(innerHeight*ratio*scale))}
window.addEventListener('resize',resize);resize();
function fullscreen(){if(!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{notice.textContent='Le plein écran a été refusé. Utilisez le mode plein écran du navigateur.'});else document.exitFullscreen()}
document.querySelector('#fullscreen').onclick=fullscreen;canvas.ondblclick=fullscreen;
let disconnected=false;
function frame(){
 try{if(!window.opener||window.opener.closed||!window.opener.MixtapeProjection)throw Error('closed');window.opener.MixtapeProjection.render(canvas);if(disconnected){document.body.classList.remove('disconnected');disconnected=false}}
 catch{if(!disconnected){canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);document.body.classList.add('disconnected');notice.textContent='Régie fermée ou rechargée. Rouvrez la projection depuis MIXTAPE.';disconnected=true}}
 requestAnimationFrame(frame);
}requestAnimationFrame(frame);
