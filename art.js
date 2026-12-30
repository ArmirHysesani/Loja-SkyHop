'use strict';
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function ctx(c){return c.getContext('2d')}
function seedRand(n){return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}}
const assets={}
const artReady=Promise.all(['milo','friends','temple','clouds'].map(name=>new Promise((resolve,reject)=>{
 const img=assets[name]=new Image()
 img.onload=resolve;img.onerror=()=>reject(Error(name));img.src=name+'.webp'
})))
function drawCat(c,n){
 let p=ctx(c)
 p.clearRect(0,0,c.width,c.height)
 p.imageSmoothingQuality='high'
 if(!n)p.drawImage(assets.milo,0,0,c.width,c.height)
 else{
 let col=(n-1)%2,row=Math.floor((n-1)/2),offset=n===4?500:512*row
 p.drawImage(assets.friends,col*768,offset,768,n===4?524:n===2?500:512,0,0,c.width,c.height)
 }
}
function cat(c,phase,n){c.width=228;c.height=152;drawCat(c,n)}
function gradient(p,y,h,colors){
 const g=p.createLinearGradient(0,y,0,y+h)
 colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
 return g
}
function starTexture(){
 let canvas=surface(256,256),c=ctx(canvas)
 c.scale(4,4);c.translate(32,32);c.lineJoin='round'
 function starPath(r,inner){
 c.beginPath()
 for(let i=0;i<10;i++){let a=i*Math.PI/5-Math.PI/2,k=i%2?inner:r;c.lineTo(Math.cos(a)*k,Math.sin(a)*k)}
 c.closePath()
 }
 c.translate(0,2);starPath(27,14.6)
 c.lineWidth=8;c.strokeStyle='#ab4601';c.stroke();c.fillStyle='#ff7900';c.fill()
 c.translate(0,-3.2);c.lineWidth=6.2;c.strokeStyle='#ff9100';c.stroke()
 c.translate(0,-1.2);starPath(26,14)
 const gold=gradient(c,-27,50,['#fff955','#ffde18','#ff9600'])
 c.lineWidth=5;c.strokeStyle=gold;c.stroke();c.fillStyle=gold;c.fill()
 c.translate(0,1);starPath(23.5,13)
 c.lineWidth=2;c.strokeStyle=gradient(c,-20,40,['#ffffd1','#fff763','#ffbf20']);c.stroke()
 c.fillStyle='#fffaaa';c.beginPath();c.ellipse(-13,-6,4.8,1.65,-.27,0,Math.PI*2);c.fill()
 c.fillStyle='#fff';c.beginPath();c.ellipse(-3,-15,3.8,1.6,-1.1,0,Math.PI*2);c.fill()
 return canvas
}
const jewel=starTexture()
function sparkle(p,x,y,r,color='#fff'){
 p.save();p.translate(x,y);p.scale(r,r)
 p.fillStyle=color;p.beginPath();p.moveTo(0,-1.35)
 for(let j=0;j<4;j++){p.quadraticCurveTo(.06,-.09,1,0);p.rotate(Math.PI/2)}
 p.fill();p.restore()
}
function coin(p,x,y,r,tilt,spin=1){
 p.save();p.translate(x,y);p.rotate(tilt);p.scale(spin,1)
 p.drawImage(jewel,-r,-r,r*2,r*2);p.restore()
}
function drift(p,w,t,d,menu){
 // Movement stays independent from the simulation and its collision geometry.
 const span=w+32
 for(let i=0;i<Math.ceil(w*.14);i++){
 let x=((i*93.7-d*(.06+i%4*.048)-t*(1+i%4*.33))%span+span)%span-16
 let y=(i*139.3+Math.sin(t*.71+i)*3)%256
 let k=(Math.sin(t*1.87+i)+1)*.5
 p.globalAlpha=.12+k*.56
 if(i%5===1)sparkle(p,x,y,.65+k*1.1)
 else{p.fillStyle=i%3?'#fffdee':'#fff590';p.beginPath();p.arc(x,y,.32+i%5*.088,0,Math.PI*2);p.fill()}
 }
 p.globalAlpha=1
 if(!menu)return
 if(w>220)birds(p,w,t)
 const x=w*.5,y=w<=243?116:120
 let wide=Math.min(w*.5,111)
 // Tiny airborne coins, clear of the central pilot and wordmark.
 for(let [a,b,r,o] of [[-.78,-12,5.7,-.4],[.75,3,6.5,.31],[.54,24,3.75,-.18]]){
 coin(p,x+wide*a,y+b+Math.sin(t*1.7+a*8)*2,r,o+Math.sin(t*1.4+a)*.13)
 }
 for(let [a,b,r,i] of [[-.63,-23,2.3,0],[.49,-18,2.4,1],[-.63,14,3,2],[.72,-21,1.6,3],[-.42,26,1.6,4],[.86,16,2.3,3],[-.94,-1,1.45,6]]){
 sparkle(p,x+wide*a,y+b,r*(.8+.31*Math.sin(t*3+i)),i%2?'#fffbd0':'#fff')
 }
}
function drawClouds(p,w,dist,top){
 const tile=258,h=tile/3,offset=(dist*.81)%(tile*2)
 for(let i=-1;i<=Math.ceil(w/tile)+2;i++){
 p.save();p.translate(i*tile-offset+(i%2?tile:0),top-h*.74)
 if(i%2)p.scale(-1,1)
 p.drawImage(assets.clouds,-.15,0,tile+.3,h+4.6);p.restore()
 }
}
function tower(p,x,y,half,reverse){
 p.save();p.translate(x,y)
 if(reverse)p.scale(1,-1)
 const width=half*3.61, height=Math.max(width*3,reverse?y+3:251-y)
 p.drawImage(assets.temple,-width/2,-1,width,height)
 p.restore()
}
function bubble(p,t){
 const radius=14+.48*Math.sin(t*5)
 let g=p.createRadialGradient(0,0,5,0,0,radius)
 g.addColorStop(0,'#adffff08');g.addColorStop(.58,'#2fe2ff44');g.addColorStop(.94,'#31faffbb');g.addColorStop(1,'white')
 p.fillStyle=g;p.strokeStyle='#32adff';p.lineWidth=.56
 p.beginPath();p.arc(0,0,radius,0,Math.PI*2);p.fill();p.stroke()
 p.beginPath();p.arc(0,0,radius-1.7,3.65,4.26);p.lineCap='round';p.strokeStyle='white';p.lineWidth=.87;p.stroke()
 sparkle(p,10,-10,2.4)
}
function trail(p,history){
 if(history.length<2)return
 p.save();p.lineCap='round'
 for(let i=1;i<history.length;i++){
 const a=history[i-1],b=history[i],alpha=1-b.age/.32
 if(alpha<=0)break
 p.lineWidth=alpha*2.1;p.strokeStyle='rgba(252,255,255,'+alpha*.6+')'
 p.beginPath();p.moveTo(a.x,a.y);p.lineTo(b.x,b.y);p.stroke()
 if(i%7===0)sparkle(p,b.x,b.y+Math.sin(b.age*39)*2,1.4*alpha,'#ffffbd')
 }
 p.restore()
}

// Two distant flocks, wings sweeping with different phases.
function birds(p,w,t){
 p.save();p.lineWidth=.46;p.lineCap='round'
 p.strokeStyle='rgba(42,102,169,.58)'
 for(let [xx,y,n] of [[.19,151,3],[.8,91,2]]){
 for(let i=0;i<n;i++){
 const beat=Math.cos(4.4*t+43*i),x=w*xx-i*7+Math.sin(t*.27)*8
 const a=y+Math.sin(i+t*.86)*1.75+Math.sin(i*4)*4
 p.beginPath()
 p.moveTo(x-2.4,a-1.14*beat)
 p.quadraticCurveTo(x-1.3,a-.79*beat-.76,x,a)
 p.quadraticCurveTo(x+1.1,a-.87*beat-.65,x+2.25,a-beat)
 p.stroke()
 }
 }
 p.restore()
}
