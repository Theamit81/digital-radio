'use strict'
const $=s=>document.querySelector(s), el=(tag,txt,cls)=>{let x=document.createElement(tag);if(txt!=null)x.textContent=txt;if(cls)x.className=cls;return x}
const read=(k,d)=>JSON.parse(localStorage.getItem('dr:'+k)||JSON.stringify(d)),write=(k,v)=>localStorage.setItem('dr:'+k,JSON.stringify(v))
let np=read('ne',false),dark=read('dark',matchMedia('(prefers-color-scheme:dark)').matches),fav=read('fav',[]),recent=read('recent',[]),current=recent[0],queue=recent.slice(),cc='',mode='world',rows=[],shown=[],counts={},pending=false,seq=0,limit=50,audio=new Audio(),phase='paused',timer,sleep,deferred
const tr=(a,b)=>np?b:a,flag=c=>Array.from(c,l=>String.fromCodePoint(127397+l.charCodeAt(0))).join(''),country=c=>new Intl.DisplayNames([np?'ne':'en'],{type:'region'}).of(c),num=n=>n.toLocaleString(np?'ne-NP-u-nu-deva':'en-GB'),same=(a,b)=>a?.urls[0]===b?.urls[0],saved=s=>fav.some(f=>same(f,s)),title=s=>s.name,detail=s=>[flag(s.cc),country(s.cc),s.freq?s.freq+' MHz':'',s.rate?s.rate+' kbps':''].filter(Boolean).join(' · ')
for(let i=0;i<24;i++){let bar=el('i');bar.style.height=3+Math.abs(Math.sin(i*.73))*13+'px';bar.style.animationDelay=-i*.16+'s';$('#wave').append(bar)}
function labels(){
 document.documentElement.lang=np?'ne':'en';document.body.classList.toggle('dark',dark)
 $('#theme').textContent=dark?'☀':'☾';$('#language').textContent=tr('नेपाली','English')
 $('#world').textContent=tr('Explore','खोज्नुहोस्');$('#fav').textContent=tr('♥ Favourites','♥ मनपर्ने');$('#recent').textContent=tr('Recent','हालै')
 $('#privacy').textContent=tr('Your favourites and history stay in this browser. The directory and broadcasters receive network requests when you browse or play.','मनपर्ने र इतिहास यही ब्राउजरमा रहन्छ। खोज्दा र बजाउँदा रेडियो सेवा र प्रसारकसँग सम्पर्क हुन्छ।')
 $('#install').textContent=tr('Install app','इन्स्टल गर्नुहोस्');$('#sleepLabel').textContent=tr('Sleep timer','बन्द हुने समय')
 const value=$('#sleep').value||'0';$('#sleep').replaceChildren(...[0,15,30,45,60,90].map(n=>new Option(n?num(n)+tr(' min',' मिनेट'):tr('Off','बन्द'),n)));$('#sleep').value=value
 $('#swipe').textContent=tr('Swipe to tune','स्टेसन बदल्न स्वाइप गर्नुहोस्')
 render();update()
}
function render(){
 const globe=mode==='world'&&!cc, q=$('#search').value.trim().toLowerCase()
 for(let b of document.querySelectorAll('nav button'))b.classList.toggle('active',b.id===mode)
 $('#back').hidden=!cc;$('#search').placeholder=globe?tr('Search countries or codes','देश वा कोड खोज्नुहोस्'):tr('Search stations','रेडियो खोज्नुहोस्')
 $('h1').textContent=globe?tr('Choose a country','देश छान्नुहोस्'):cc?flag(cc)+' '+country(cc):$('#'+mode).textContent
 $('#hero p').textContent=globe?num(Object.values(counts).reduce((a,b)=>a+b,0))+tr(' stations · ',' रेडियो · ')+num(Object.keys(counts).length)+tr(' regions',' क्षेत्र'):tr('Digital Radio · Free forever','डिजिटल रेडियो · सधैँ निःशुल्क')
 let source=mode==='fav'?fav:mode==='recent'?recent:rows
 shown=globe?Object.keys(counts).filter(c=>(c+' '+country(c)+' '+new Intl.DisplayNames(['en'],{type:'region'}).of(c)).toLowerCase().includes(q)).sort((a,b)=>rank(a)-rank(b)||country(a).localeCompare(country(b))):source.filter(s=>(s.name+' '+s.freq+' '+s.cc).toLowerCase().includes(q))
 function rank(c){return c===read('country','NP')?-3:c==='NP'?-2:c==='GB'?-1:0}
 $('#summary').textContent=pending?tr('Loading stations…','रेडियो खोजिँदै…'):shown.length?globe?tr('Countries & regions','देश र क्षेत्र'):num(shown.length)+tr(' stations',' रेडियो'):mode==='fav'&&!q?tr('Tap ♡ beside a station to save it.','रेडियो बचत गर्न ♡ थिच्नुहोस्।'):mode==='recent'&&!q?tr('Played stations appear here.','बजाएका रेडियो यहाँ देखिन्छन्।'):tr('No matches','भेटिएन')
 $('#list').replaceChildren();$('#list').scrollTop=0;limit=0;more()
}
function more(){
 for(const s of shown.slice(limit,limit+50)){
  const c=typeof s==='string',item=el('div',null,'item'),button=el('button',null,'choice'),tile=el('div',c?flag(s):null,'tile'),label=el('span')
  label.append(el('b',c?country(s):title(s)),el('small',c?s:detail(s)));button.append(tile,label);item.append(button)
  if(c){button.append(el('em',num(counts[s])));button.onclick=()=>openCountry(s)}
  else{
   const img=el('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';img.onerror=()=>{img.onerror=null;img.src='small.png'};img.src=s.icon||'small.png';tile.append(img)
   button.classList.toggle('chosen',same(s,current));button.onclick=()=>{queue=shown.slice();start(s)}
   let save=el('button',saved(s)?'♥':'♡','save');save.ariaLabel=tr('Favourite ','मनपर्ने ')+s.name;save.onclick=()=>toggleFav(s);item.append(save)
  }
  $('#list').append(item)
 }
 limit+=50
}
$('#list').onscroll=e=>{let l=e.target;if(l.scrollTop+l.clientHeight>l.scrollHeight-250&&limit<shown.length)more()}
function toggleFav(s){fav=saved(s)?fav.filter(f=>!same(f,s)):[s,...fav];write('fav',fav);repaint();update()}
function repaint(){let y=$('#list').scrollTop,n=limit;render();while(limit<n&&limit<shown.length)more();$('#list').scrollTop=y}
function view(m){seq++;mode=m;cc='';pending=false;$('#search').value='';render()}
for(let b of document.querySelectorAll('nav button'))b.onclick=()=>view(b.id)
$('#back').onclick=()=>view('world');$('#search').oninput=render
function web(u){try{let x=new URL(u);return x.protocol==='https:'&&!x.username&&!x.password&&x.hostname.includes('.')&&!/^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.hostname)&&!x.hostname.endsWith('.local')}catch{return false}}
async function openCountry(c){
 const id=++seq;cc=c;write('country',c);rows=[];pending=true;$('#search').value='';render()
 try{
  const local=await (await fetch('stations/'+c+'.json')).json()
  if(id!==seq)return
  rows=local.map(([name,urls,freq,rate])=>({name,cc:c,urls:urls.filter(web),freq,rate})).filter(s=>s.urls.length)
  pending=false;render()
 }catch{}
 for(const host of ['de1','de2','at1']){
  if(id!==seq||!navigator.onLine)break
  try{
   let r=await fetch('https://'+host+'.api.radio-browser.info/json/stations/bycountrycodeexact/'+c+'?hidebroken=true&order=votes&reverse=true',{signal:AbortSignal.timeout(7000)})
   if(!r.ok)continue
   let data=await r.json();if(id!==seq)return
   let known=new Map(rows.map(s=>[s.urls[0],s]))
   for(let a of data){
    const urls=[...new Set([a.url_resolved,a.url].filter(web))];if(!urls.length||!a.name)continue
    let station=known.get(urls[0])||{name:a.name.trim(),urls,cc:c,rate:a.bitrate}
    if(web(a.favicon)&&!a.favicon.includes('?'))station.icon=a.favicon
    known.set(urls[0],station)
   }
   rows=[...known.values()];if(queue.length&&current?.cc===c&&queue.length>1&&!$('#search').value)queue=rows.slice();pending=false;repaint();return
  }catch{}
 }
 if(id===seq){pending=false;repaint();if(!rows.length)$('#summary').textContent=tr('Offline or directory unavailable. Try again.','इन्टरनेट वा सूची उपलब्ध छैन। फेरि प्रयास गर्नुहोस्।')}
}
function update(){
 $('footer').hidden=!current;if(!current)return
 const active=['loading','live'].includes(phase),msg={loading:tr('Connecting…','जोडिँदै…'),live:tr('On air','प्रत्यक्ष'),paused:tr('Paused','रोकिएको'),error:tr('Unavailable · Retry','उपलब्ध छैन · फेरि प्रयास')}[phase]
 document.body.classList.toggle('playing',phase==='live')
 $('#now').textContent=$('#full').textContent=current.name;$('#status').textContent=msg;$('#extra').textContent=msg+' · '+detail(current)
 $('#heart').textContent=saved(current)?'♥':'♡'
 for(let b of [$('#play'),$('#toggle')]){b.textContent=active?'Ⅱ':'▶';b.ariaLabel=active?'Pause':'Play'}
 if(navigator.mediaSession)navigator.mediaSession.playbackState=phase==='live'?'playing':'paused'
}
function stop(){clearTimeout(timer);let old=audio;audio=new Audio();old.pause();old.removeAttribute('src');old.load();phase='paused';update()}
function start(s,k=0){
 stop();current=s;let a=audio;phase='loading';update();if(!k)repaint()
 function fail(){if(a!==audio)return;if(s.urls[k+1])return start(s,k+1);stop();phase='error';update()}
 a.onerror=a.onended=fail;a.onwaiting=()=>{if(a===audio){phase='loading';update();clearTimeout(timer);timer=setTimeout(fail,22000)}}
 a.onplaying=()=>{if(a!==audio)return;clearTimeout(timer);phase='live';recent=[s,...recent.filter(x=>!same(x,s))].slice(0,50);write('recent',recent);update();if(mode==='recent')repaint()}
 a.onpause=()=>{if(a===audio&&!a.error){phase='paused';update()}}
 if('mediaSession' in navigator&&window.MediaMetadata)navigator.mediaSession.metadata=new MediaMetadata({title:s.name,artist:country(s.cc),album:'Digital Radio',artwork:[{src:new URL('logo.png',location.href).href,sizes:'512x512',type:'image/png'}]})
 timer=setTimeout(fail,18000);a.volume=Number($('#volume').value);a.src=s.urls[k];a.play().catch(fail)
}
function step(d){if(queue.length)start(queue[(queue.findIndex(s=>same(s,current))+d+queue.length)%queue.length])}
$('#expand').onclick=()=>$('#player').showModal();$('#menu').onclick=()=>$('#settings').showModal()
for(let b of document.querySelectorAll('.close'))b.onclick=()=>b.closest('dialog').close()
$('#play').onclick=$('#toggle').onclick=()=>['live','loading'].includes(phase)?stop():start(current)
$('#prev').onclick=$('#last').onclick=()=>step(-1);$('#next').onclick=$('#forward').onclick=()=>step(1)
$('#volume').oninput=e=>audio.volume=Number(e.target.value);$('#heart').onclick=()=>toggleFav(current)
let x;$('#tune').onpointerdown=e=>{x=e.clientX;e.target.setPointerCapture(e.pointerId)}
$('#tune').onpointerup=e=>{if(Math.abs(x-e.clientX)>25)step(Math.sign(x-e.clientX))}
$('#sleep').onchange=e=>{clearTimeout(sleep);if(+e.target.value)sleep=setTimeout(()=>{stop();$('#sleep').value='0'},+e.target.value*60000)}
$('#theme').onclick=()=>{write('dark',dark=!dark);labels()};$('#language').onclick=()=>{write('ne',np=!np);labels()}
if(navigator.mediaSession)for(let [action,fn] of Object.entries({play:()=>current&&start(current),pause:stop,stop,previoustrack:()=>step(-1),nexttrack:()=>step(1)}))try{navigator.mediaSession.setActionHandler(action,fn)}catch{}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e})
$('#install').onclick=async()=>{if(deferred){await deferred.prompt();deferred=null}else $('#hint').textContent=tr('Open your browser menu and choose Install app or Add to Home Screen.','ब्राउजर मेनुमा Install app वा Add to Home Screen छान्नुहोस्।')}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
labels()
fetch('countries.json').then(r=>r.json()).then(v=>{counts=v;render()}).catch(()=>$('#summary').textContent=tr('Reconnect and reload.','इन्टरनेट जोडी पुनः खोल्नुहोस्।'))
