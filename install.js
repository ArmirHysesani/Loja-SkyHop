'use strict';
// Install signals can arrive before the game finishes loading its artwork.
const installation=(()=>{
 const button=document.getElementById('installApp')
 const standalone=matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)')
 const apple=/iPad|iPhone|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
 const android=/Android/i.test(navigator.userAgent)
 const key='skyhop.installed.'+new URL('./',location.href).pathname
 let installed=false,promptEvent=null,asking=false
 function known(){
  try{return localStorage.getItem(key)==='1'}catch{return false}
 }
 function remember(){
  installed=true
  button.hidden=true
  promptEvent=null
  try{localStorage.setItem(key,'1')}catch{}
 }
 function sync(){
  if(standalone.matches||navigator.standalone===true){remember();return}
  button.hidden=installed||known()
 }
 function confirmed(){
  remember()
  if(document.getElementById('installSteps')&&state==='panel')returnHome()
 }
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  if(!installed&&!known())promptEvent=event
 })
 window.addEventListener('appinstalled',confirmed)
 window.addEventListener('pageshow',sync)
 window.addEventListener('storage',e=>{if(e.key===key)sync()})
 standalone.addEventListener?.('change',sync)
 sync()
 if(navigator.getInstalledRelatedApps){
  const manifest=new URL('manifest.webmanifest',location.href).href
  const app=new URL('./',location.href).href
  navigator.getInstalledRelatedApps().then(apps=>{
   if(apps.some(a=>a.platform==='webapp'&&(a.url===manifest||a.id===app)))confirmed()
  }).catch(()=>{})
 }
 function guide(){
  if(button.hidden)return
  let steps
  if(location.protocol==='file:'){
   steps=['Hap adresën e lojës në shfletues. Instalimi kërkon një lidhje HTTPS.']
  }else if(apple){
   steps=['Hape SkyHop në <b>Safari</b>.','Prek <b>Share</b> dhe zgjidh <b>Add to Home Screen</b>.','Aktivizo <b>Open as Web App</b> nëse shfaqet, pastaj prek <b>Add</b>.']
  }else if(android){
   steps=['Hape SkyHop në <b>Chrome</b>.','Prek menunë <b>⋮</b> dhe zgjidh <b>Add to Home screen</b> ose <b>Install app</b>.','Zgjidh <b>Install</b> dhe konfirmo.']
  }else{
   steps=['Hape SkyHop në <b>Chrome</b> ose <b>Edge</b>.','Zgjidh ikonën e instalimit në shiritin e adresës ose <b>Install SkyHop</b> nga menuja e shfletuesit.','Në Safari në Mac zgjidh <b>File → Add to Dock</b>.']
  }
  const manual=location.protocol!=='file:'
  panel('Instalo SkyHop','<ol id="installSteps">'+steps.map(s=>'<li>'+s+'</li>').join('')+'</ol>'+
   (manual?'<p class="installNote">Nëse e ke instaluar, zgjidh «E instalova» për ta fshehur këtë opsion.</p><button class="primary" data-do="installed">E instalova</button>':'<button class="primary" data-do="close">Mbyll</button>'))
 }
 async function open(native=true){
  if(button.hidden||asking)return
  asking=true
  try{
   if(native&&promptEvent){
    const request=promptEvent
    promptEvent=null
    await request.prompt()
    const decision=await request.userChoice
    if(decision.outcome==='accepted')confirmed()
    else returnHome()
   }else if(native&&!apple&&typeof navigator.install==='function'&&window.isSecureContext){
    await navigator.install()
    confirmed()
   }else guide()
  }catch(e){
   if(e.name==='AbortError')returnHome()
   else guide()
  }finally{
   asking=false
   if(button.hidden&&state==='menu'&&routeAtLocation()==='install')returnHome()
  }
 }
 return {open,confirmed,hidden:()=>button.hidden}
})()
