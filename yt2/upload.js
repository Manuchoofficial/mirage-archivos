// Pegar en YouTube Studio (pestaña de Contenido del canal). Define window.__up(N) y lanza la tanda: window.__run(desde, hasta)
window.__up=async function(N){ const W=ms=>new Promise(z=>setTimeout(z,ms)); const norm=s=>s.replace(/[\s  ]+/g,' ').trim(); const B='https://manuchoofficial.github.io/mirage-archivos/yt2/';
if(/límite diario de cargas/.test(document.body.innerText)) return {N, err:'limite'};
const meta=(window.__meta||(window.__meta=await (await fetch(B+'meta.json')).json())).find(m=>m.n===N);
for(const b of [...document.querySelectorAll('ytcp-button, button')].filter(b=>b.offsetParent && /^Cerrar$/.test(b.innerText.trim()))) b.click(); await W(800);
if(!document.querySelector('ytcp-uploads-dialog input[type=file]')){ [...document.querySelectorAll('ytcp-button, button')].find(b=>b.offsetParent && /^Crear$/.test(b.innerText.trim()))?.click(); await W(1000); [...document.querySelectorAll('tp-yt-paper-item, [role=menuitem]')].find(e=>e.offsetParent && /Subir videos/.test(e.innerText))?.click(); }
let inp; for(let i=0;i<25;i++){ await W(700); inp=document.querySelector('ytcp-uploads-dialog input[type=file]'); if(inp) break; }
if(!inp) return {N, err:'sin input'};
const b=await (await fetch(B+meta.file)).blob(); const dt=new DataTransfer(); dt.items.add(new File([b],meta.file,{type:'video/mp4'})); inp.files=dt.files; inp.dispatchEvent(new Event('change',{bubbles:true}));
let dlg, boxes=[]; for(let i=0;i<30;i++){ await W(800); if(/límite diario de cargas/.test(document.body.innerText)) return {N, err:'limite'}; dlg=document.querySelector('ytcp-uploads-dialog'); boxes=[...(dlg?.querySelectorAll('#textbox[contenteditable=true]')||[])]; if(boxes.length>=2) break; }
if(boxes.length<2) return {N, err:'sin cajas'};
const setBox=(el,txt)=>{ el.focus(); document.execCommand('selectAll',false,null); document.execCommand('insertText',false,txt); el.dispatchEvent(new Event('input',{bubbles:true})); };
setBox(boxes[0],meta.title); await W(400); setBox(boxes[1],meta.desc); await W(500); boxes[0].focus(); await W(300); document.querySelectorAll('tp-yt-iron-dropdown').forEach(d=>d.close?.());
dlg.querySelector('tp-yt-paper-radio-button[name=VIDEO_MADE_FOR_KIDS_NOT_MFK]').click(); await W(600);
for(let i=0;i<3;i++){ dlg.querySelector('#next-button').click(); await W(1500); }
dlg.querySelector('#second-container-expand-button')?.click(); await W(1200);
const S=dlg.querySelector('ytcp-visibility-scheduler'); const dd=String(+meta.date.slice(8));
const findDay=()=>[...document.querySelectorAll('ytcp-scrollable-calendar span.calendar-day')].find(e=>e.innerText.trim()===dd && /^DIC 2026/.test(e.closest('[class*=month]')?.innerText||''));
S.querySelector('#datepicker-trigger').click(); let day; for(let i=0;i<15;i++){ await W(400); day=findDay(); if(day) break; } day?.click(); await W(900);
const ti=S.querySelector('input'); ti.click(); let opt; const want={'12:00':'12:00 p.m.','16:00':'4:00 p.m.','20:00':'8:00 p.m.'}[meta.time];
for(let i=0;i<12;i++){ await W(400); opt=[...document.querySelectorAll('[role=option]')].find(o=>norm(o.innerText)===want); if(opt) break; }
opt?.scrollIntoView({block:'center'}); opt?.click(); await W(800);
const got={date:S.querySelector('#datepicker-trigger')?.innerText.trim(), time:norm(ti.value)};
if(!(got.date===`${dd} dic 2026` && got.time===want)) return {N, err:'schedule', got};
dlg.querySelector('#done-button').click(); let t='';
for(let i=0;i<25;i++){ await W(1500); t=document.body.innerText.replace(/\s+/g,' '); if(/programó|establecerá/.test(t)) break; }
return {N, when:(t.match(/(\d+) de diciembre de 2026 a las ([\d:]+)/)||[]).slice(1).join(' ')||'FAIL'}; };
window.__run=function(a,z){ window.__res=[]; window.__done=false; window.__job=(async()=>{ for(let n=a;n<=z;n++){ try{ const r=await window.__up(n); window.__res.push(r); if(r.err||r.when==='FAIL') break; }catch(e){ window.__res.push({N:n, err:String(e).slice(0,120)}); break; } } window.__done=true; })(); return 'started '+a+'-'+z; };
