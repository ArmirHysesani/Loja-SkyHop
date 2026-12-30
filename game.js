'use strict';
const $=id=>document.getElementById(id),btn=id=>document.querySelector('[data-do="'+id+'"]')
const world=$('world'), p=ctx(world),sprite=surface(300,200)
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tirane'}).format(Date.now())
const load=(k,d=0)=>{try{return Number(localStorage.getItem('skyhop.'+k))||d}catch{return d}}
const save=(k,v)=>{try{localStorage.setItem('skyhop.'+k,v)}catch{}}
let sound=!load('silent'),skin=Math.max(0,Math.min(4,Math.floor(load('skin')))),audio
function fx(a,b,d=.11,volume=.06,wave='sine'){
 if(!sound)return
 try{
 audio ||= new (window.AudioContext||window.webkitAudioContext)()
 if(audio.state==='suspended')audio.resume()
 let s=audio.createOscillator(),g=audio.createGain(),now=audio.currentTime
 s.type=wave;s.frequency.setValueAtTime(a,now);s.frequency.exponentialRampToValueAtTime(b,now+d)
 g.gain.setValueAtTime(.001,now);g.gain.linearRampToValueAtTime(volume,now+.009);g.gain.exponentialRampToValueAtTime(.0001,now+d)
 s.connect(g);g.connect(audio.destination);s.start();s.stop(now+d)
 }catch{}
}
let halfGate=15,reach=21,W,state='menu',mode='normal',key='best',seed,dateKey,run,player,gates,particles=[],T=0,last=0,acc=0,clock=0,baseSpeed,playerX,prevWidth,toastTimer,shieldTime=0
const SHIELD_STARS=10
const G=365,JUMP=-118,STEP=1/120
function resize(){
 let w=Math.max(114,Math.round(innerWidth/innerHeight*270))


 W=w
 // Keep the 270-unit playfield while drawing in physical screen pixels.
 const scale=Math.min(window.devicePixelRatio||1,2.5,Math.sqrt(4300000/(innerWidth*innerHeight)))
 world.width=Math.round(innerWidth*scale);world.height=Math.round(innerHeight*scale)
 p.setTransform(world.width/W,0,0,world.height/270,0,0);p.imageSmoothingEnabled=true

 let prevX=playerX,prevSpeed=baseSpeed
 playerX=Math.round(Math.min(W*.31,Math.max(66,W*.27)))
 baseSpeed=Math.max(48,Math.min(100,(W-playerX-12)/1.48))
 halfGate=Math.round(9+baseSpeed*.06);reach=halfGate+6
 if(run&&gates&&prevSpeed)for(let gate of gates)gate.x=playerX+(gate.x-prevX)*baseSpeed/prevSpeed
 if(state==='run'&&Math.abs(prevWidth-W)>W*.25)pause()
 prevWidth=W;if(state==='pause'||state==='over')paint()
}
function reset(which){
 historyPoints=[];tilt=0;mode=which;dateKey=today();key=mode==='daily'?'day'+dateKey:'best'
 seed=seedRand(mode==='daily'?Number(dateKey.replaceAll('-','')):Math.floor(Math.random()*4294967296))
 player={y:122,vy:0};run={score:0,stars:0,chain:0,shield:false,distance:0,best:load(key),next:0,center:119}
 particles=[];gates=[];clock=0;shieldTime=0
 populate();display('ready');updateHUD()
 $('hintTitle').textContent=mode==='daily'?'Sfida ditore':'Prek për të fluturuar'
 $('hintText').textContent=mode==='daily'?'Prek për të nisur · Rekordi i ditës '+run.best:matchMedia('(pointer:coarse)').matches?'Mblidh '+SHIELD_STARS+' yje radhazi për mburojë':'ose shtyp tastin e hapësirës'
}
function populate(){
 while(!gates.length||gates.at(-1).x<W+40){
 let i=run.next++,difficulty=Math.min(1,i/30)
 let x=gates.length?gates.at(-1).x+baseSpeed*(1.57-.13*difficulty):playerX+baseSpeed*1.49
 let gap=Math.round(91-28*difficulty)
 let y=Math.round(Math.max(66,Math.min(182,run.center+(seed()-.5)*(i===0?14:84+32*difficulty))))
 run.center=y
 let a=Math.floor(y-gap/2),b=a+gap
 gates.push({x,y,a,b,starY:y+Math.round((seed()-.5)*(i<3?6:22)),hit:false,taken:false,passed:false})
 }
}
function updateHUD(){
 $('progress').textContent=run.shield?'Mburojë':run.chain+'/'+SHIELD_STARS
 let s=$('score')
 if(s.textContent!==String(run.score)){s.textContent=run.score;s.classList.remove('pop');void s.offsetWidth;s.classList.add('pop')}
}
function flap(){player.vy=JUMP;fx(390,830,.105,.045,'triangle');spray(playerX-6,player.y+3,5,['#fff','#defaff'],16)}
function spray(x,y,n,colors,speed){
 if(reduced)return
 for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.7)*speed,vy:(Math.random()-.6)*speed,c:colors[i%colors.length],life:.22+Math.random()*.25})
}
function damage(g){
 if(shieldTime>0||g?.hit)return
 if(run.shield){
 run.shield=false;shieldTime=.85;if(g)g.hit=true
 player.y=Math.max(12,Math.min(235,player.y));player.vy=player.y>120?-76:33
 spray(playerX,player.y,25,['#fff','#5ffffe'],94);fx(780,165,.27);updateHUD()
 }else{
 state='crash';clock=0;fx(255,45,.34,.13,'triangle')
 spray(playerX,player.y,23,['#fff','#ffb638'],90);player.vy=-64
 btn('pause').hidden=true
 if(run.score>run.best)save(key,run.score)
 }
}
function step(dt){
 clock+=dt
 for(let a of particles){a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=dt*40;a.life-=dt}particles=particles.filter(a=>a.life>0)
 if(state==='crash'){
 player.vy+=dt*790;player.y=Math.min(241,player.y+player.vy*dt)
 if(clock>.54)finish()
 return
 }
 let speed=baseSpeed*(1+Math.min(.3,run.score*.01)),d=speed*dt
 if(!reduced){
 for(let a of historyPoints){a.x-=d;a.age+=dt}
 historyPoints.unshift({x:playerX-8,y:player.y+2,age:0})
 if(historyPoints.length>40)historyPoints.pop()
 }
 tilt+=(Math.min(.81,player.vy*.004)-tilt)*.14
 run.distance+=d;shieldTime=Math.max(0,shieldTime-dt)
 player.vy=Math.min(184,player.vy+G*dt);player.y+=player.vy*dt
 if(player.y<6||player.y>241){damage();if(state==='crash')return
 if(player.y<6||player.y>241){player.y=Math.max(6,Math.min(241,player.y));player.vy=player.y<10?50:-70}}
 for(let g of gates){
 g.x-=d
 let dx=g.x-playerX
 if(Math.abs(dx)<reach&&(player.y-5<g.a||player.y+5>g.b)){damage(g);if(state==='crash')return}
 if(!g.taken&&!g.passed&&Math.hypot(dx,player.y-g.starY)<13){
 g.taken=true;run.stars++;save('stars',load('stars')+1)
 if(!run.shield&&++run.chain===SHIELD_STARS){run.chain=0;run.shield=true;fx(600,1570,.32,.1);spray(playerX,player.y,20,['#baffff','#fff'],95)}
 else fx(900,1350,.16,.052)
 spray(g.x,g.starY,10,['#fff9ab','#ffbf1a'],62);updateHUD()
 }
 if(!g.passed&&dx<-reach){
 g.passed=true;run.score++
 if(!g.taken)run.chain=0
 if(run.score>run.best)save(key,run.score)
 fx(620,810,.11,.045);updateHUD()
 }
 }
 if(gates[0].x<-24)gates.shift()
 populate()
}
let renderedSkin=-1,historyPoints=[],scrollX=0,tilt=0,ready=false,queued=''
function paint(){
 if(!ready)return
 const menu=state==='menu'||state==='panel',d=menu?0:run.distance
 if(renderedSkin!==skin){
 renderedSkin=skin;drawCat($('hero'),skin);drawCat(sprite,skin)
 $('hero').setAttribute('aria-label',['Milo','Luna','Lule','Nata','Dielli'][skin])
 }
 p.clearRect(0,0,W,270)
 if(!reduced){
 const move=Math.sin(d*.0016+T*.17)*.95
 if(Math.abs(scrollX-move)>.015){$('bg').style.transform='translate3d('+move+'%,0,0)';scrollX=move}
 }
 drift(p,W,T,d,menu)
 if(menu)return
 p.fillStyle='rgba(216,248,255,.13)';p.fillRect(0,0,W,270)
 for(let g of gates){
 if(g.x<-24||g.x>W+24)continue
 p.globalAlpha=g.hit?.34:1
 tower(p,g.x,g.a,halfGate,true);tower(p,g.x,g.b,halfGate,false);p.globalAlpha=1
 if(!g.taken){
 let z=Math.sin(T*3.4+g.y)
 coin(p,g.x,g.starY,6.6+.35*z,z*.11)
 sparkle(p,g.x+3,g.starY-4,Math.max(.1,1.8*z))
 }
 }
 drawClouds(p,W,d,244)
 let y=state==='ready'?122+Math.sin(T*3)*2.4:player.y
 if(!reduced&&state!=='crash'&&state!=='over')trail(p,historyPoints)
 p.save();p.translate(playerX,y)
 if(run.shield||shieldTime>0)bubble(p,T)
 p.rotate(state==='crash'||state==='over'?Math.min(clock*3,1.25):tilt)
 if(shieldTime>0&&Math.floor(T*14)%2)p.globalAlpha=.55
 p.drawImage(sprite,-15,-8,25.5,17);p.restore()
 for(let a of particles){
 p.globalAlpha=Math.min(1,a.life*5)
 sparkle(p,a.x,a.y,Math.min(1.9,a.life*5),a.c)
 }
 p.globalAlpha=1
}

function loop(now){
 let dt=Math.min(.08,Math.max(0,(now-last)*.001));last=now
 if(state!=='pause'&&state!=='over'&&state!=='panel'){
 if(!reduced||state==='run'||state==='crash')T+=dt
 acc+=dt
 while(acc>=STEP){if(state==='run'||state==='crash')step(STEP);acc-=STEP}
 paint()
 }
 requestAnimationFrame(loop)
}

const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const button=(a,label,id)=>'<button data-do="'+a+'" '+(id?'aria-label="'+label+'" title="'+label+'">'+icon(id):'class="primary">'+label)+'</button>'
function display(next){
 $('game').scrollTop=0
 state=next
 let home=next==='menu'||next==='panel'
 $('game').classList.toggle('results',next==='over')
 $('overlay').hidden=!['panel','pause','over'].includes(next)
 $('menu').hidden=!home;$('hint').hidden=next!=='ready'
 btn('pause').hidden=home||next==='over';btn('expand').hidden=!home||(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)
 $('bank').textContent=load('stars');$('score').hidden=home||next==='over'
 $('game').classList.toggle('flying',!home)
 $('best').hidden=!home;$('chain').hidden=home;$('bestNum').textContent=load('best')
 $('menu').inert=next!=='menu'
 document.querySelector('header').inert=!$('overlay').hidden
 if(next==='menu'){run=null;gates=[]}
 if(next!=='panel')$('toast').hidden=true
}
function panel(title,body,kind='panel'){
 display(kind)
 $('content').innerHTML=(kind==='over'?'<div class="award">'+(run.score>run.best?icon('trophy'):'<canvas width="300" height="200"></canvas>')+'</div>':'')+'<h2 id="title">'+title+'</h2>'+body
 const portrait=$('content').querySelector('.award canvas')
 if(portrait)drawCat(portrait,skin)
 $('close').hidden=kind==='over';$('overlay').scrollTop=0;
 ($('content').querySelector('.primary')||$('content').querySelector('button'))?.focus({preventScroll:true})
}
function closet(){
 let total=load('stars'),prices=[0,10,30,65,100],names=['Milo','Luna','Lule','Nata','Dielli']
 panel('Personazhet','<div class="mini">'+icon('star')+total+' yje gjithsej</div><div class="choices">'+prices.map((price,i)=>'<button data-do="pick" data-id="'+i+'" aria-label="'+names[i]+(total<price?', duhen '+price+' yje':'')+'" class="'+(i===skin?'selected':total<price?'locked':'')+'"><canvas></canvas>'+(price>total?'★'+price:names[i])+'</button>').join('')+'</div><p>Mblidh yje gjatë lojës për të zhbllokuar personazhet.</p>'+button('close','Gati'))
 document.querySelectorAll('.choices canvas').forEach((c,i)=>cat(c,1,i))
}
function notice(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2200)}
function pause(){
 if(state!=='run'&&state!=='ready')return
 panel('Pauzë','<p>'+(mode==='daily'?'Sfida ditore':'SkyHop')+' · '+run.score+' pikë</p><div class="row">'+button('menu','Menuja','home')+button('resume','Vazhdo')+'</div>','pause')
}
function resume(){if(state!=='run')display('run');flap()}
function finish(){
 let best=Math.max(run.best,run.score),record=run.score>run.best
 $('game').classList.toggle('record',record)
 panel(record?'Rekord i ri!':'Loja mbaroi',(mode==='daily'?'<p>Sfida ditore · '+dateKey.split('-').reverse().join('.')+'</p>':'')+
 '<div class="scores"><div><span>Pikët</span><strong>'+run.score+'</strong></div><div><span>Rekordi</span><strong>'+best+'</strong></div><div><span>Yje</span><strong>'+run.stars+'</strong></div></div>'+
 (!run.score?'<p>Prek shkurt e shpesh për të qëndruar në ajër.</p>':'')+
 button('retry','Luaj sërish')+'<div class="row">'+button('menu','Menuja','home')+button('share','Ndaj rezultatin','share')+'</div>','over')
}
async function share(){
 let msg='Mora '+run.score+' pikë '+(mode==='daily'?'në sfidën e datës '+dateKey.split('-').reverse().join('.')+' të SkyHop':'në SkyHop')+'! A më kalon dot?'
 let url=new URL('./',location.href);if(mode==='daily')url.searchParams.set('sfida',dateKey)
 let web=/^https?:$/.test(url.protocol)
 if(navigator.share){try{await navigator.share({title:'SkyHop',text:msg,...(web?{url:url.href}:{})});return}catch(e){if(e.name==='AbortError')return}}
 let str=msg+(web?' '+url.href:'')
 try{await navigator.clipboard.writeText(str);notice('Rezultati u kopjua!')}catch{window.prompt('Kopjo rezultatin',str)}
}
function soundIcon(){
 let l=sound?'Fik zërin':'Ndiz zërin'
 btn('sound').innerHTML=icon(sound?'sound':'mute');btn('sound').title=l;btn('sound').setAttribute('aria-label',l)
}
function fullIcon(){
 let on=!!(document.fullscreenElement||document.webkitFullscreenElement),b=btn('expand')
 b.innerHTML=icon(on?'shrink':'expand');b.title=on?'Dil nga ekrani i plotë':'Ekran i plotë';b.setAttribute('aria-label',b.title)
}
// Real screens have stable URLs under the same GitHub Pages directory.
// Replays, flight taps and score changes stay inside the current screen.
const routes={play:'luaj',daily:'sfida',install:'instalo',closet:'personazhet',help:'si-luhet'}
const rootURL=new URL('./',location.href)
const canRoute=/^https?:$/.test(location.protocol)
function routeAtLocation(){
 const requested=new URLSearchParams(location.search).get('view')
 return Object.keys(routes).find(a=>location.pathname.endsWith('/'+routes[a]+'.html')||routes[a]===requested)
}
function visit(a){
 if(!canRoute||!Object.hasOwn(routes,a))return
 const dest=new URL(routes[a]+'.html',rootURL)
 if(location.pathname===dest.pathname)return
 const initial=new URLSearchParams(location.search).get('view')===routes[a]
 const method=initial?'replaceState':'pushState'
 const depth=initial?0:1+(history.state?.skyhopDepth||0)
 try{history[method]({skyhopDepth:depth},'',dest)}catch{}
}
function returnHome(){
 display('menu')
 if(!canRoute||(!routeAtLocation()&&!location.search))return
 if(history.state?.skyhopDepth&&window.top===window){history.go(-history.state.skyhopDepth);return}
 try{history.replaceState(null,'',rootURL)}catch{}
}
function restoreView(){
 const view=routeAtLocation()
 if(view==='install'&&installation.hidden()){returnHome();return}
 if(view)act(view,null,true)
 else if(new URLSearchParams(location.search).has('sfida'))act('daily',null,true)
 else display('menu')
}
window.addEventListener('popstate',()=>{if(ready)restoreView()})


function act(a,b,restore=false){
 if(!ready){queued=a;return}
 if(a==='install'&&installation.hidden())return
 if(!restore||location.search.includes('view='))visit(a)
 if(a==='sound'){sound=!sound;save('silent',+!sound);soundIcon()}
 if(!restore)fx(510,660,.065,.035)
 switch(a){
 case 'expand':
 try{let d=document,q=document.documentElement,task=(d.fullscreenElement||d.webkitFullscreenElement)?(d.exitFullscreen||d.webkitExitFullscreen).call(d):(q.requestFullscreen||q.webkitRequestFullscreen).call(q)
 task?.catch(()=>notice('Ekrani i plotë nuk mbështetet këtu.'))}catch{notice('Ekrani i plotë nuk mbështetet këtu.')}break
 case 'install':installation.open(!restore);break
 case 'installed':installation.confirmed();break
 case 'play':reset('normal');break
 case 'daily':panel('Sfida ditore','<p>'+today().split('-').reverse().join('.')+'</p><p>Sot të gjithë luajnë me të njëjtat pengesa dhe yje. Sa larg arrin?</p><div class="mini">'+icon('trophy')+'Rekordi sot · '+load('day'+today())+'</div>'+button('startDay','Nis sfidën'));break
 case 'startDay':reset('daily');break
 case 'closet':closet();break
 case 'pick':{
 let i=Number(b.dataset.id),need=[0,10,30,65,100][i]-load('stars')
 if(need>0){notice(need===1?'Të duhet edhe 1 yll':'Të duhen edhe '+need+' yje');break}
 skin=i;save('skin',skin);$('toast').hidden=true;closet();break}
 case 'help':panel('Si luhet','<p>Prek ekranin, kliko ose shtyp tastin e hapësirës për t’u ngritur. Pa prekje, Milo zbret.</p><p>Kalo mes shtyllave për të fituar nga 1 pikë. Shmang retë në fund të ekranit dhe skajin e sipërm.</p><p>Kap '+SHIELD_STARS+' yje radhazi për një mburojë që të shpëton nga një përplasje.</p>'+button('play','Luaj'));break
 case 'pause':pause();break
 case 'resume':resume();break
 case 'close':if(state==='pause')resume();else returnHome();break
 case 'menu':returnHome();break
 case 'retry':reset(mode);resume();break
 case 'share':share();break
 }
}
function tap(){
 if(state==='run'||state==='ready')resume()
 else if(state==='menu')act('play')
 else if(state==='over')act('retry')
 else if(state==='pause')resume()
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button')
 if(b){b.blur();act(b.dataset.do,b)}
 else if(e.target===$('overlay')&&state==='panel')returnHome()
})
world.addEventListener('pointerdown',e=>{if(ready&&e.button===0&&e.isPrimary&&['run','ready'].includes(state)){e.preventDefault();tap()}})
document.addEventListener('keydown',e=>{
 if(e.repeat&&["Space","ArrowUp","Enter"].includes(e.code)){e.preventDefault();return}
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 if(e.key==='Escape'||e.code==='KeyP'){
 if(state==='pause')resume();else if(state==='panel'||state==='over')returnHome();else pause()
 }else if(['Space','ArrowUp','Enter'].includes(e.code)){
 if(e.target.closest('button')&&e.code!=='ArrowUp')return
 e.preventDefault();tap()
 }else if(e.code==='KeyM')act('sound')
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='run')pause()})
window.addEventListener('blur',()=>{if(state==='run')pause()})
window.addEventListener('resize',resize);document.addEventListener('fullscreenchange',fullIcon);document.addEventListener('webkitfullscreenchange',fullIcon)
resize()
soundIcon();display('menu')
artReady.then(()=>{
 ready=true;paint();$('game').classList.remove('loading')
 if(queued)act(queued);else restoreView()
 requestAnimationFrame(loop)
}).catch(()=>notice('Figurat nuk u ngarkuan. Rifresko faqen.'))
if('serviceWorker' in navigator&&window.isSecureContext&&canRoute)navigator.serviceWorker.register('./sw.js').catch(()=>{})
