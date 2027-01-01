/* Täferausmass: Rechnen, Zeichnen, Listen. Speichern und Abgleich: team.js */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return isFinite(n)?n:0};
const fx=(n,d=1)=>(isFinite(n)?n:0).toLocaleString('de-CH',{minimumFractionDigits:d,maximumFractionDigits:d});
const uid=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>(b%36).toString(36)).join('');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const TYP={nk:'Nut + Kamm',fase:'Fastäfer (Fase)',profil:'Profiltäfer',schatten:'Schattennut-Täfer',stuelp:'Stülpschalung',bodendeckel:'Boden-Deckel-Schalung',riemen:'Bodenriemen',diele:'Landhausdiele / Parkett'};
const GCOL=['#8ecae6','#ffc94d','#9ccf7a','#f4a3c0','#b9a3e3','#7fd1c3','#f6a96b','#c5d86d','#9fb4ef','#e8b4a0','#d4a5e8','#a8d8a0'];
const gcol=ci=>GCOL[(ci||0)%GCOL.length];
const gRGB=ci=>{const h=gcol(ci);return [1,3,5].map(i=>parseInt(h.substr(i,2),16))};
const chip=(ci,t)=>`<span class="gchip" style="background:${gcol(ci)}">${esc(t)}</span>`;
const gLet=n=>'P'+(n+1);
const typT=m=>TYP[m&&m.typ]||(m&&m.typ)||'';
const typList=()=>{const a=Object.values(TYP),seen=new Set(a);for(const pr of Object.values(store.projects||{}))for(const m of pr.mats||[]){const t=String(m.typ||'').trim();if(t&&!TYP[t]&&!seen.has(t)){seen.add(t);a.push(t)}}return a};
const flat=s=>s.kind==='decke'||s.kind==='boden';
const behT=m=>BEH[m.beh]?BEH[m.beh][0]:(m.beh||'');
const BEH={roh:['Roh',0,0],geoelt:['Geölt',0.08,2],lasiert:['Lasiert',0.10,2],gestrichen:['Gestrichen (deckend)',0.12,2],werk:['Ab Werk behandelt',0,0]};
const BEF={klammer:['Täferklammern (verdeckt)',1,250],nagel:['Nägel sichtbar',2,500],schraube:['Schrauben',2,200]};
const OPT={fenster:'Fenster',tuere:'Türe',aussp:'Aussparung'};
const COL=['#e3b46a','#8fbfdf','#a5d28f','#eba08a','#bfa8e0','#e6d067','#88d1c2','#f0a8c8'];

function mat(o){return Object.assign({id:'m'+uid(),name:'Material',typ:'nk',holz:'Fichte/Tanne',beh:'roh',deck:115,breite:125,dicke:15,lager:[{l:400,q:''},{l:450,q:''},{l:500,q:''}],verbr:0,anstr:0,bef:'klammer',lattA:50,lattQ:'24 × 48 mm'},o)}
function surf(o){return Object.assign({id:'s'+uid(),gesch:'',raum:'',rname:'',name:'Wand',kind:'wand',mat:'',dir:'v',form:'rect',B:400,hL:250,hR:250,kx:200,kh:250,neig:0,ops:[]},o)}
function glob(){return {kapp:2,kerf:4,minRest:40,ueber:0.5,zuschlag:10,leisten:{sockel:1,decke:1,ecken:1,oeff:1,rand:0},leistLen:250}}
const t10=v=>v===''||v==null?v:Math.round(num(v)*100)/10;
function migS(s){for(const k of['B','hL','hR','kx','kh'])s[k]=t10(s[k]);for(const o of s.ops||[])for(const k of['b','h','x','y','leib'])o[k]=t10(o[k]);return s}
function migM(m){m.lattA=t10(m.lattA);for(const l of m.lager||[])l.l=t10(l.l);return m}
function mig(p){if(!p||p.unit==='mm')return p;(p.surfaces||[]).forEach(migS);(p.mats||[]).forEach(migM);if(p.g)for(const k of['kapp','minRest','leistLen'])p.g[k]=t10(p.g[k]);p.unit='mm';return p}
function cmView(P){const C=JSON.parse(JSON.stringify(P));const d=v=>v===''||v==null?v:num(v)/10;
  for(const s of C.surfaces){for(const k of['B','hL','hR','kx','kh','sockAbz'])s[k]=d(s[k]);for(const o of s.ops||[])for(const k of['b','h','x','y','leib'])o[k]=d(o[k]);if(s.poly)s.poly=s.poly.map(S=>S.map(r=>r.map(p=>[p[0]/10,p[1]/10])))}
  for(const m of C.mats){m.lattA=d(m.lattA);m.lager=(m.lager||[]).map(l=>({l:d(l.l),q:l.q}))}for(const k of['kapp','minRest','leistLen'])C.g[k]=d(C.g[k]);return C}
function sample(){
  const m1=mat({id:'m1',name:'Wände Fichte N+K',beh:'geoelt',deck:115,breite:125,dicke:15,lager:[{l:300,q:''},{l:400,q:''},{l:450,q:''},{l:500,q:''}],verbr:.08,anstr:2});
  const m2=mat({id:'m2',name:'Decke Fastäfer',typ:'fase',beh:'lasiert',deck:130,breite:140,dicke:19,lager:[{l:400,q:''},{l:450,q:''},{l:500,q:'40'}],verbr:.1,anstr:2,lattA:45});
  const s=[
    surf({gesch:'OG',raum:'104',rname:'Zimmer',name:'Fensterfront',mat:'m1',B:540,hL:245,hR:245,ops:[{id:uid(),name:'Fenster 1',typ:'fenster',b:125,h:150,x:60,y:80,leib:0},{id:uid(),name:'Fenster 2',typ:'fenster',b:125,h:150,x:355,y:80,leib:0}]}),
    surf({gesch:'OG',raum:'104',rname:'Zimmer',name:'Längswand',mat:'m1',B:600,hL:240,hR:240}),
    surf({gesch:'DG',raum:'201',rname:'Giebelzimmer',name:'Giebelwand mit Schräge',mat:'m1',form:'knick',preset:'schraeg',B:360,hL:120,kx:250,kh:270,hR:270,ops:[{id:uid(),name:'Fenster',typ:'fenster',b:85,h:115,x:125,y:100,leib:12}]}),
    surf({gesch:'OG',raum:'104',rname:'Zimmer',name:'Decke',kind:'decke',mat:'m2',dir:'h',B:540,hL:380,hR:380})
  ];
  return mig({id:'p'+uid(),name:'Beispiel Dachgeschoss',nr:'2026-118',kom:'Muster, Dachausbau',datum:today(),sample:true,upd:Date.now(),sel:s[0].id,mats:[m1,m2],surfaces:s,g:glob()});
}
function blank(){const m1=mat({id:'m1',name:'Wände'}),m2=mat({id:'m2',name:'Decke',dir:'h'});const s=surf({gesch:'EG',raum:'001',name:'Wand 1',mat:'m1'});return mig({id:'p'+uid(),name:'Neues Projekt',datum:today(),messVon:Team.name(),messAm:today(),sample:true,upd:Date.now(),sel:s.id,mats:[m1,m2],surfaces:[s],g:glob()})}

/* storage */
let store={projects:{},current:null,logo:null};
let P=null;
let hist=[],pre=null,tab='flaechen';
function saveLocal(){P.upd=Date.now();store.projects[P.id]=P;store.current=P.id;Team.gespeichert()}
function snapHist(){hist.push(JSON.stringify(P));if(hist.length>60)hist.shift()}
function commit(){P.sample=false;saveLocal();renderLive()}

/* geometry */
function geo(s){
  if(s.form==='frei'&&s.poly&&s.poly.length){const fg=freeGeo(s.poly);if(fg)return fg}
  const B=Math.max(1,num(s.B));let top;
  if(flat(s)){const t=num(s.hL)/Math.cos(s.kind==='boden'?0:Math.min(80,num(s.neig))*Math.PI/180);top=[[0,t],[B,t]]}
  else if(s.form==='rect')top=[[0,num(s.hL)],[B,num(s.hL)]];
  else if(s.form==='pult')top=[[0,num(s.hL)],[B,num(s.hR)]];
  else{const kx=Math.min(B,Math.max(0,num(s.kx)));top=[[0,num(s.hL)],[kx,num(s.kh)],[B,num(s.hR)]]}
  const H=Math.max(1,...top.map(p=>p[1]));let A=0,edge=0;
  for(let i=1;i<top.length;i++){const[a,b]=top[i-1],[c,d]=top[i];A+=(c-a)*(b+d)/2;edge+=Math.hypot(c-a,d-b)}
  return {B,H,top,A,edge,at:x=>{for(let i=1;i<top.length;i++){const[a,b]=top[i-1],[c,d]=top[i];if(x<=c||i===top.length-1)return c===a?Math.max(b,d):b+(d-b)*Math.min(1,Math.max(0,(x-a)/(c-a)))}return top[0][1]}};
}
function maxTop(g,a,b){let m=Math.max(g.at(a),g.at(b));for(const p of g.top)if(p[0]>a&&p[0]<b)m=Math.max(m,p[1]);return m}
function spans(g,y,step=1){const out=[];let st=null;for(let x=0;x<=g.B+1e-9;x+=step){const xx=Math.min(x,g.B);const ins=g.at(xx)>y+0.05;if(ins&&st===null)st=xx;if(!ins&&st!==null){out.push([st,xx]);st=null}if(xx===g.B)break}if(st!==null)out.push([st,g.B]);return out}
function cut(iv,a,b){const r=[];for(const[s,e]of iv){if(b<=s||a>=e){r.push([s,e]);continue}if(a>s)r.push([s,a]);if(b<e)r.push([b,e])}return r}
/* Einteilung: Anfangs- und Endbrett gleich breit */
function strips(L,d){const n=Math.floor(L/d+1e-6),r=L-n*d;if(r<0.05||n<1)return Array.from({length:Math.max(1,Math.ceil(L/d-1e-6))},(_,i)=>[i*d,Math.min(L,(i+1)*d)]);
  const e=(r+d)/2,out=[[0,e]];for(let i=0;i<n-1;i++)out.push([e+i*d,e+(i+1)*d]);out.push([L-e,L]);return out}
function calcSurf(s,m,G){
  const g=geo(s),d=Math.max(2,num(m.deck)/10),ops=s.ops||[];const pcs=[];
  let opA=0,abr=g.A,leibA=0;
  for(const o of ops){const a=num(o.b)*num(o.h);opA+=a;if(a/1e4>num(G.ueber))abr-=a;const t=num(o.leib);if(t>0){const run=2*num(o.h)+num(o.b);leibA+=run*t;const n=Math.ceil(t/d);for(let i=0;i<n;i++){const nt='Leibung '+(o.name||'');pcs.push({len:num(o.h),lb:1,note:nt+' links'},{len:num(o.h),lb:1,note:nt+' rechts'},{len:num(o.b),lb:1,note:nt+(o.typ==='tuere'?' oben':' oben/unten')})}}}
  const OP=ops.map(o=>({o,x:num(o.x),y:num(o.y),b:num(o.b),h:num(o.h)})),near=(a,b)=>Math.abs(a-b)<0.06;
  if(s.dir==='h'){let pos=0;for(const[y0,y1]of strips(g.H,d)){pos++;let iv=g.fillH?g.fillH(y0,y1):spans(g,y0);const part=[];for(const q of OP){if(q.y<=y0+0.01&&q.y+q.h>=y1-0.01)iv=cut(iv,q.x,q.x+q.b);else if(q.y<y1-0.01&&q.y+q.h>y0+0.01)part.push(q)}
      const w=y1-y0<d-0.05?y1-y0:0;const ok=iv.filter(([a,b])=>b-a>0.5);
      ok.forEach(([a,b],i)=>{const nt=[];for(const q of OP){if(q.y<=y0+0.01&&q.y+q.h>=y1-0.01){if(near(b,q.x))nt.push('links von '+q.o.name);if(near(a,q.x+q.b))nt.push('rechts von '+q.o.name)}}for(const q of part)if(q.x<b-0.05&&q.x+q.b>a+0.05)nt.push('ausklinken '+q.o.name);
        const edge=x=>OP.some(q=>near(x,q.x)||near(x,q.x+q.b));if((a>0.05&&!edge(a))||(b<g.B-0.05&&!edge(b))||g.at(Math.min(g.B,b))<y1-0.05&&!edge(b))nt.push('schräg');
        pcs.push({len:b-a,pos,sub:ok.length>1?'abcdefgh'[i]:'',w,note:nt.join(', '),gx0:a,gx1:b,gy0:y0,gy1:y1})})}}
  else{let pos=0;for(const[x0,x1]of strips(g.B,d)){pos++;const L=maxTop(g,x0,x1);let iv=g.fillV?g.fillV(x0,x1):[[0,L]];const part=[];for(const q of OP){if(q.x<=x0+0.01&&q.x+q.b>=x1-0.01)iv=cut(iv,q.y,q.y+q.h);else if(q.x<x1-0.01&&q.x+q.b>x0+0.01)part.push(q)}
      const w=x1-x0<d-0.05?x1-x0:0;const sl=!near(g.at(x0),g.at(x1))||g.top.some(t=>t[0]>x0&&t[0]<x1);const ok=iv.filter(([a,b])=>b-a>0.5);
      ok.forEach(([a,b],i)=>{const nt=[];for(const q of OP){if(q.x<=x0+0.01&&q.x+q.b>=x1-0.01){if(near(b,q.y))nt.push('unter '+q.o.name);if(near(a,q.y+q.h))nt.push('über '+q.o.name)}}for(const q of part)if(q.y<b-0.05&&q.y+q.h>a+0.05)nt.push('ausklinken '+q.o.name);
        if(sl&&b>=L-0.05)nt.push('schräg');pcs.push({len:b-a,pos,sub:ok.length>1?'abcdefgh'[i]:'',w,note:nt.join(', '),gx0:x0,gx1:x1,gy0:a,gy1:b})})}}
  /* Lattung quer zur Täferrichtung */
  const la=Math.max(10,num(m.lattA)),lpos=[];let latt=0;
  if(s.dir==='v'){for(let y=3;y<g.H-3;y+=la)lpos.push(y);if(g.H-3-(lpos.at(-1)??0)>la*.3)lpos.push(g.H-3);
    for(const y of lpos){let iv=spans(g,y,2);for(const o of ops){if(y>num(o.y)&&y<num(o.y)+num(o.h))iv=cut(iv,num(o.x),num(o.x)+num(o.b))}latt+=iv.reduce((t,[a,b])=>t+b-a,0)}
    for(const o of ops)latt+=2*num(o.b);if(g.top.some(p=>p[1]!==g.H))latt+=g.edge}
  else{for(let x=3;x<g.B-3;x+=la)lpos.push(x);if(g.B-3-(lpos.at(-1)??0)>la*.3)lpos.push(g.B-3);
    for(const x of lpos){let iv=[[0,g.at(x)]];for(const o of ops){if(x>num(o.x)&&x<num(o.x)+num(o.b))iv=cut(iv,num(o.y),num(o.y)+num(o.h))}latt+=iv.reduce((t,[a,b])=>t+b-a,0)}
    for(const o of ops)latt+=2*num(o.h)}
  const cross=pcs.reduce((t,p)=>t+(p.lb?2:Math.round(p.len/la)+1),0);
  const L={sockel:0,decke:0,ecken:0,oeff:0,rand:0};
  if(s.kind==='boden'&&s.sockel)L.sockel=Math.max(0,2*(g.B+g.H)-num(s.sockAbz));
  return {g,d,A:g.A/1e4,opA:opA/1e4,net:(g.A-opA+leibA)/1e4,abr:abr/1e4,leibA:leibA/1e4,pcs,latt:latt/100,cross,L,lpos};
}
/* Zuschnittoptimierung: Best-Fit-Decreasing, je Startlänge, danach Bretter auf kürzeste passende Lagerlänge kürzen */
function optimizeFFD(pieces,stock,kerf){
  const st=stock.filter(s=>num(s.l)>0).map(s=>({l:num(s.l),q:String(s.q).trim()===''?Infinity:num(s.q)})).sort((a,b)=>a.l-b.l);
  if(!st.length||!pieces.length)return {bins:[],total:0,short:false};
  const ps=[...pieces].sort((a,b)=>b.len-a.len);let best=null;
  for(const open of st){
    const av=new Map(st.map(s=>[s.l,s.q]));const bins=[];let short=false;
    const take=need=>{let c=av.get(open.l)>0&&open.l>=need?open.l:null;if(c===null){for(let i=st.length-1;i>=0;i--)if(av.get(st[i].l)>0&&st[i].l>=need){c=st[i].l;break}}if(c===null){c=st.at(-1).l;short=true}av.set(c,av.get(c)-1);return c};
    for(const p of ps){const need=p.len+kerf;let bb=null;for(const b of bins){const r=b.cap-b.used;if(r>=need&&(!bb||r<bb.cap-bb.used))bb=b}if(!bb){bb={cap:take(need),used:0,it:[]};bins.push(bb)}bb.it.push(p);bb.used+=need}
    for(const b of bins)av.set(b.cap,av.get(b.cap)+1);
    bins.sort((a,b)=>b.used-a.used);short=false;
    for(const b of bins){let c=null;for(const s of st)if(s.l>=b.used-1e-6&&av.get(s.l)>0){c=s.l;break}if(c===null){c=b.cap;if(!(av.get(c)>0))short=true}b.cap=c;av.set(c,av.get(c)-1)}
    const total=bins.reduce((t,b)=>t+b.cap,0);
    if(!best||total<best.total-1e-6||(Math.abs(total-best.total)<1e-6&&bins.length<best.bins.length))best={bins,total,short};
  }
  return best;
}
/* Muster-Heuristik: jedes Brett wird mit der bestmöglichen Kombination der restlichen Stücke gefüllt (Rucksack in 1-cm-Schritten) */
function optimizePat(pieces,stock,kerf){
  const st=stock.filter(s=>num(s.l)>0).map(s=>({l:num(s.l),q:String(s.q).trim()===''?Infinity:num(s.q)})).sort((a,b)=>a.l-b.l);
  if(!st.length||!pieces.length)return {bins:[],total:0,short:false};
  const pool=new Map();for(const p of pieces){const w=Math.ceil(p.len+kerf-1e-9);if(!pool.has(w))pool.set(w,[]);pool.get(w).push(p)}
  const av=new Map(st.map(s=>[s.l,s.q]));const bins=[];let short=false,guard=0;
  while([...pool.values()].some(a=>a.length)&&guard++<5000){
    const ws=[...pool.entries()].filter(e=>e[1].length).map(e=>[e[0],e[1].length]);let best=null;
    const maxW=Math.max(...ws.map(x=>x[0]));
    for(const s of st){if(!(av.get(s.l)>0)||s.l<maxW&&!ws.some(x=>x[0]<=s.l))continue;const L=Math.floor(s.l);if(ws.every(x=>x[0]>L))continue;
      const items=[];for(const[w,c]of ws){if(w>L)continue;let k=1,rem=c;while(rem>0){const t=Math.min(k,rem);items.push([w*t,w,t]);rem-=t;k*=2}}
      const from=new Int32Array(L+1).fill(-1);const reach=new Uint8Array(L+1);reach[0]=1;
      items.forEach(([W],i)=>{for(let c=L;c>=W;c--)if(!reach[c]&&reach[c-W]){reach[c]=1;from[c]=i}});
      let c=L;while(c>0&&!reach[c])c--;const r=c/s.l;
      if(c>0&&(!best||r>best.r+1e-9||(Math.abs(r-best.r)<1e-9&&c>best.c)))best={r,c,s,items,from}}
    if(!best){const s=st.at(-1);short=true;const ws2=ws.filter(x=>x[0]<=s.l);if(!ws2.length)break;const it=pool.get(ws2[0][0]).pop();bins.push({cap:s.l,used:it.len+kerf,it:[it]});continue}
    const take=new Map();let c=best.c;while(c>0){const i=best.from[c];const[W,w,t]=best.items[i];take.set(w,(take.get(w)||0)+t);c-=W}
    const it=[];for(const[w,t]of take)for(let k=0;k<t;k++)it.push(pool.get(w).pop());
    it.sort((a,b)=>b.len-a.len);bins.push({cap:best.s.l,used:it.reduce((t,p)=>t+p.len+kerf,0),it});av.set(best.s.l,av.get(best.s.l)-1)}
  bins.sort((a,b)=>b.used-a.used);
  return {bins,total:bins.reduce((t,b)=>t+b.cap,0),short};
}
function optimize(pieces,stock,kerf){
  const a=optimizeFFD(pieces,stock,kerf);let b=null;try{b=optimizePat(pieces,stock,kerf)}catch(e){}
  if(b&&b.bins.length&&b.total<a.total-1e-6&&b.bins.reduce((t,x)=>t+x.it.length,0)===pieces.length&&!(b.short&&!a.short))return b;return a}
function calcAll(){
  const C=cmView(P),G=C.g,R={C,wl:{},surf:{},mat:{},tot:{A:0,opA:0,net:0,abr:0,lm:0,boards:0}};
  const cm={};C.surfaces.forEach((s,i)=>cm[s.id]=COL[i%COL.length]);R.col=cm;
  for(const m of C.mats)R.mat[m.id]={m,pcs:[],net:0,abr:0,A:0,latt:0,cross:0,L:{sockel:0,decke:0,ecken:0,oeff:0,rand:0},joints:0};
  for(const s of C.surfaces){const mr=R.mat[s.mat]||R.mat[C.mats[0]?.id];if(!mr)continue;const r=calcSurf(s,mr.m,G);R.surf[s.id]=r;
    mr.net+=r.net;mr.abr+=r.abr;mr.A+=r.A;mr.latt+=r.latt;mr.cross+=r.cross;for(const k in r.L)mr.L[k]+=r.L[k];
    const mx=Math.max(...(mr.m.lager||[]).map(x=>num(x.l)),0)||500;
    const sc=scode(s,C.surfaces);let lbn=0;
    {const st=(P.g.schrStep==null||P.g.schrStep==='')?500:num(P.g.schrStep),kp1=num(G.kapp);if(st>0)for(const p of r.pcs)if(!p.lb&&/schräg/.test(p.note||'')){const raw=(p.len+kp1)*10;let L=Math.ceil((raw-0.5)/st)*st;if(L>mx*10&&raw<=mx*10)L=mx*10;p.len=L/10-kp1;p.note=(p.note||'').replace('schräg','schräg, Rohlänge')}}
    {for(const p of r.pcs)p.w=0;const kp0=num(G.kapp),gl=[];for(const p of r.pcs){if(!p.lb&&p.len+kp0>mx){p.wild=1;continue}const len=Math.round((p.len+kp0)*10),w=Math.round((p.w||0)*10),lb=!!p.lb;let e=gl.find(e=>e.len===len&&e.lb===lb&&(w>0)===(e.w>0)&&Math.abs(e.w-w)<=2);if(!e){e={len,w,lb,n:0,ps:[]};gl.push(e)}e.w=Math.max(e.w,w);e.n++;e.ps.push(p)}
      const ga=gl.sort((a,b)=>(a.lb-b.lb)||((a.w>0)-(b.w>0))||b.len-a.len||a.w-b.w);let gi=0,li=0;r.grps=ga.map((e,i)=>{const g=e.lb?'L'+(++li):gLet(gi++);for(const p of e.ps){p.grp=g;p.ci=i;if(e.w>0)p.w=e.w/10}return {g,ci:i,len:e.len,w:e.w,lb:e.lb,n:e.n,note:e.lb?'Leibung':''}});r.sc=sc}
    r.wild=r.pcs.some(p=>p.wild);r.wildLm=0;
    for(const p of r.pcs){p.code=sc+'-'+(p.lb?'L'+(++lbn):String(p.pos).padStart(2,'0')+(p.sub||''));const base={sid:s.id,lb:p.lb,w:p.w||0,note:p.note||'',code:p.code,grp:p.grp,ci:p.ci,lbl:sc+'-'+p.grp};
      const kp=num(G.kapp),len=p.len+kp;if(p.wild){{const w=R.wl[s.id]||(R.wl[s.id]={need:0,mx,n:0,codes:[]});w.need=Math.max(w.need,len);w.n++;w.codes.push(p.code)}r.wildLm+=p.len;/* zu lange Stücke: nach Laufmeter, Laufmeter ÷ Lagerlänge */mr.longLm=(mr.longLm||0)+p.len;mr.longMx=mx;mr.longPcs=(mr.longPcs||0)+1;mr.pcs.push({...base,len,net:p.len,long:1});mr.joints+=Math.ceil(len/mx-1e-9)-1}
      else mr.pcs.push({...base,len,net:p.len})}
    if(r.wild&&r.wildLm>0){const wp=r.pcs.filter(p=>p.wild&&p.gx0!=null),V=s.dir!=='h',par=wp.map((_,i)=>i),fd=i=>par[i]===i?i:(par[i]=fd(par[i]));
      for(let i=0;i<wp.length;i++)for(let j=i+1;j<wp.length;j++){const a=wp[i],b=wp[j];const adj=V?(Math.abs(a.gx1-b.gx0)<0.5||Math.abs(b.gx1-a.gx0)<0.5)&&a.gy0<b.gy1&&b.gy0<a.gy1:(Math.abs(a.gy1-b.gy0)<0.5||Math.abs(b.gy1-a.gy0)<0.5)&&a.gx0<b.gx1&&b.gx0<a.gx1;if(adj)par[fd(i)]=fd(j)}
      const cl=new Map();wp.forEach((p,i)=>{const k=fd(i);if(!cl.has(k))cl.set(k,[]);cl.get(k).push(p)});
      r.wildReg=[...cl.values()].map(ps=>{const lm=ps.reduce((t,p)=>t+p.len,0),x0=Math.min(...ps.map(p=>p.gx0)),x1=Math.max(...ps.map(p=>p.gx1)),y0=Math.min(...ps.map(p=>p.gy0)),y1=Math.max(...ps.map(p=>p.gy1));return {lm,n:Math.ceil(lm/mx-1e-9),x0,x1,y0,y1}});
      r.wildN=r.wildReg.reduce((t,q)=>t+q.n,0)||Math.ceil(r.wildLm/mx-1e-9);mr.longN=(mr.longN||0)+r.wildN}
    R.tot.A+=r.A;R.tot.opA+=r.opA;R.tot.net+=r.net;R.tot.abr+=r.abr}
  const by=P.g.optBy||'proj',RO=new Map();[...rooms()].forEach(([k,arr],i)=>arr.forEach((x,j)=>RO.set(x.id,by==='flaeche'?i*1000+j:i)));
  for(const mr of Object.values(R.mat)){const m=mr.m;if(by==='proj'){mr.opt=optimize(mr.pcs.filter(p=>!p.long),m.lager||[],num(G.kerf)/10);mr.opt.bins.forEach(b=>b.grp=0)}
    else{const gm=new Map();for(const p of mr.pcs){if(p.long)continue;const k=RO.get(p.sid)??0;if(!gm.has(k))gm.set(k,[]);gm.get(k).push(p)}const bins=[];let short=false;
      for(const[k,ps]of gm){const o=optimize(ps,m.lager||[],num(G.kerf)/10);o.bins.forEach(b=>b.grp=k);bins.push(...o.bins);short=short||o.short}
      mr.opt={bins,total:bins.reduce((t,b)=>t+b.cap,0),short}}
    if(mr.longN)mr.opt.total+=mr.longN*mr.longMx;
    const dm=num(m.deck)/1000;mr.lm=mr.opt.total/100;mr.buyA=mr.lm*dm;mr.cnt=mr.opt.bins.length+(mr.longN||0);mr.waste=mr.buyA>0?Math.max(0,1-mr.net/mr.buyA):0;
    mr.pausch=mr.net*(1+num(G.zuschlag)/100);
    mr.byLen={};for(const b of mr.opt.bins)mr.byLen[b.cap]=(mr.byLen[b.cap]||0)+1;if(mr.longN)mr.byLen[mr.longMx]=(mr.byLen[mr.longMx]||0)+mr.longN;
    {const rf=1+num(P.g.reserve)/100;mr.ord=Object.entries(mr.byLen).sort((a,b)=>b[0]-a[0]).map(([l,n])=>[l,Math.ceil(n*rf-1e-9)]);mr.ordCnt=mr.ord.reduce((t,e)=>t+e[1],0);mr.ordLm=mr.ord.reduce((t,e)=>t+e[1]*e[0],0)/100;mr.ordA=mr.ordLm*dm}
    const bf=BEF[m.bef]||BEF.klammer;mr.befStk=Math.ceil(mr.cross*bf[1]*1.05);mr.befPack=Math.ceil(mr.befStk/bf[2]);
    mr.liter=mr.net*num(m.verbr)*num(m.anstr);
    R.tot.lm+=mr.lm;R.tot.boards+=mr.cnt;
  }
  const LL={sockel:0,decke:0,ecken:0,oeff:0,rand:0};for(const mr of Object.values(R.mat))for(const k in LL)LL[k]+=mr.L[k];
  let lm=LL.sockel/100;R.LL=LL;R.leistLm=lm;R.leistStk=Math.ceil(lm*1.05/(Math.max(50,num(G.leistLen))/100));
  const buy=Object.values(R.mat).reduce((t,m)=>t+m.buyA,0);R.tot.waste=buy>0?1-R.tot.net/buy:0;
  return R;
}

/* drawing */
let lay=null;
const mmT=v=>String(Math.round(v*10));
const fm=v=>String(Math.round(v));
function svgSurf(s,r,W,H,big,m,live){
  const g=r.g;const SO=live?opSel(s):-1,hasR=live&&!flat(s)&&s.form!=='rect';const pl=live?(W<600?60:96):big?60:3,pr=live?((W<600?60:96)+(SO>=0?(hasR?175:105):0)):big?60:3,pt=live?(topCh(s)>=0?100:58):big?40:3,pb=live?((s.ops||[]).length?172:122):big?50:3;
  const sc=Math.max(.01,Math.min((W-pl-pr)/g.B,(H-pt-pb)/g.H));const ox=pl+((W-pl-pr)-g.B*sc)/2,oy=H-pb-((H-pt-pb)-g.H*sc)/2;
  const X=x=>ox+x*sc,Y=y=>oy-y*sc;if(live)lay={X,Y,oy,g,vx:0};const id='c'+s.id+(big?'b':'t');
  const poly=[[0,0],...g.top,[g.B,0]].map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ');
  const shp=g.shapes?g.shapes.map(S=>S.map(r=>'M'+r.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join('L')+'Z').join('')):null;
  let o=`<defs><clipPath id="${id}">${shp?shp.map(d=>`<path clip-rule="evenodd" d="${d}"/>`).join(''):`<polygon points="${poly}"/>`}</clipPath></defs><g clip-path="url(#${id})">`;
  const d=r.d;let i=0;
  if(s.dir==='v'){for(const[x,x2]of strips(g.B,d)){i++;o+=`<rect x="${X(x).toFixed(1)}" y="${Y(g.H).toFixed(1)}" width="${((x2-x)*sc).toFixed(1)}" height="${(g.H*sc).toFixed(1)}" fill="var(--${i%2?'wood2':'wood'})" stroke="var(--seam)" stroke-width="${big?.8:.3}"/>`}}
  else{for(const[y,y2]of strips(g.H,d)){i++;o+=`<rect x="${X(0).toFixed(1)}" y="${Y(y2).toFixed(1)}" width="${(g.B*sc).toFixed(1)}" height="${((y2-y)*sc).toFixed(1)}" fill="var(--${i%2?'wood2':'wood'})" stroke="var(--seam)" stroke-width="${big?.8:.3}"/>`}}
  o+='</g>';if(shp)o+=shp.map(d=>`<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="${big||live?1.2:.4}"/>`).join('');
  const tick=(x,y)=>`<line x1="${(x-6).toFixed(1)}" y1="${(y+6).toFixed(1)}" x2="${(x+6).toFixed(1)}" y2="${(y-6).toFixed(1)}" stroke="var(--ink)" stroke-width="2"/>`;
  for(const op of s.ops||[]){const x=X(num(op.x)),y=Y(num(op.y)+num(op.h)),w=num(op.b)*sc,h=num(op.h)*sc;
    const oi=(s.ops||[]).indexOf(op),isS=live?oi===SO:big&&handy()&&oi===opSel(s);o+=`<rect${live||big?` data-opsel="${oi}" style="cursor:pointer"`:''} x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${op.typ==='aussp'?'var(--panel)':'var(--glass)'}" stroke="${isS?'var(--go)':'var(--ink)'}" stroke-width="${isS?4:big?1.5:.6}"/>`;
    if(num(op.leib)>0)o+=`<rect x="${(x+3).toFixed(1)}" y="${(y+3).toFixed(1)}" width="${Math.max(0,w-6).toFixed(1)}" height="${Math.max(0,h-(op.typ==='tuere'?3:6)).toFixed(1)}" fill="none" stroke="var(--seam)" stroke-width="${big?3:1}"/>`;
    if(live){if(isS){const cxv=num(op.x)+num(op.b)/2,top=g.at(cxv),vx=lay.vx=X(g.B)+(hasR?(W<600?36:52)+70:30);
        const TI=topCh(s);if(TI===SO){const ly=Y(Math.max(...g.top.map(t=>t[1])))-30,xs=[0,num(op.x),num(op.x)+num(op.b),g.B];o+=`<line x1="${X(0)}" x2="${X(g.B)}" y1="${ly}" y2="${ly}" stroke="var(--go)" stroke-width="1.5"/>`+xs.map(v=>tick(X(v),ly)).join('')+[num(op.x),num(op.x)+num(op.b)].map(v=>`<line x1="${X(v)}" x2="${X(v)}" y1="${ly}" y2="${y}" stroke="var(--go)" stroke-width="1" stroke-dasharray="3 3"/>`).join('')}
        const VC=vCol(s,SO),bnd=[...new Set([0,...VC.segs.map(t=>t.b)])];
        o+=`<line x1="${vx}" x2="${vx}" y1="${Y(0)}" y2="${Y(top)}" stroke="var(--go)" stroke-width="2"/>`+bnd.map(v=>tick(vx,Y(v))).join('')+VC.col.flatMap(({q})=>[num(q.y),num(q.y)+num(q.h)].map(v=>`<line x1="${X(num(q.x)+num(q.b))}" x2="${vx}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--go)" stroke-width="1" stroke-dasharray="3 3"/>`)).join('')+`<line x1="${X(cxv)}" x2="${vx}" y1="${Y(top)}" y2="${Y(top)}" stroke="var(--go)" stroke-width="1" stroke-dasharray="3 3" opacity=".6"/>`}
      o+=`<text x="${x+w/2}" y="${y+h/2}" text-anchor="middle" dominant-baseline="central" style="font-size:${w>90?14:11}px;font-weight:700;pointer-events:none;fill:${isS?'var(--go)':'var(--ink)'}">${esc(op.name||OPT[op.typ])}</text>`}
    else if(big&&w>54&&h>40)o+=`<text x="${x+w/2}" y="${y+h/2-4}" text-anchor="middle">${esc(op.name||OPT[op.typ])}</text><text x="${x+w/2}" y="${y+h/2+14}" text-anchor="middle">${mmT(num(op.b))} × ${mmT(num(op.h))}</text>`}
  o+=`<polygon points="${poly}" fill="none" stroke="var(--ink)" stroke-width="${big?2.2:1}"/>`;
  if(live){const yc=oy+34,yt=oy+((s.ops||[]).length?142:92);const bp=new Set([0,g.B]);for(const op of s.ops||[]){bp.add(num(op.x));bp.add(num(op.x)+num(op.b))}
    if((s.ops||[]).length){o+=`<line x1="${X(0)}" x2="${X(g.B)}" y1="${yc}" y2="${yc}" stroke="var(--ink)" stroke-width="1.2"/>`+[...bp].filter(v=>v>=0&&v<=g.B).map(v=>tick(X(v),yc)+`<line x1="${X(v)}" x2="${X(v)}" y1="${oy}" y2="${yc}" stroke="var(--ink)" stroke-width=".8" stroke-dasharray="2 3" opacity=".6"/>`).join('')}
    o+=`<line x1="${X(0)}" x2="${X(g.B)}" y1="${yt}" y2="${yt}" stroke="var(--ink)" stroke-width="1.2"/>`+tick(X(0),yt)+tick(X(g.B),yt);
    const hl=g.top[0][1],hr=g.top.at(-1)[1];o+=`<line x1="${X(0)-14}" x2="${X(0)-14}" y1="${Y(0)}" y2="${Y(hl)}" stroke="var(--ink)" stroke-width="1.2"/>`+tick(X(0)-14,Y(0))+tick(X(0)-14,Y(hl));
    if(!flat(s)&&s.form!=='rect')o+=`<line x1="${X(g.B)+14}" x2="${X(g.B)+14}" y1="${Y(0)}" y2="${Y(hr)}" stroke="var(--ink)" stroke-width="1.2"/>`+tick(X(g.B)+14,Y(0))+tick(X(g.B)+14,Y(hr));
    if(!flat(s)&&s.form==='knick'){const k=g.top[1];o+=`<line x1="${X(k[0])}" x2="${X(k[0])}" y1="${Y(0)}" y2="${Y(k[1])}" stroke="var(--ink)" stroke-dasharray="3 4" opacity=".6"/>`}}
  else if(big){const yb=oy+26;o+=`<line x1="${X(0)}" x2="${X(g.B)}" y1="${yb}" y2="${yb}" stroke="var(--ink)"/>`+tick(X(0),yb)+tick(X(g.B),yb)+`<text x="${(X(0)+X(g.B))/2}" y="${yb+18}" text-anchor="middle">${mmT(g.B)} mm</text>`;
    const hl=g.top[0][1],hr=g.top.at(-1)[1];
    o+=`<text x="${X(0)-8}" y="${Y(hl/2)}" text-anchor="end">${mmT(hl)}</text>`;
    if(s.kind==='decke'){if(num(s.neig))o+=`<text x="${X(g.B)+8}" y="${Y(g.H/2)}">${fx(num(s.neig),0)}°</text>`}
    else if(!flat(s)&&s.form!=='rect')o+=`<text x="${X(g.B)+8}" y="${Y(hr/2)}">${mmT(hr)}</text>`;
    if(!flat(s)&&s.form==='knick'){const k=g.top[1];o+=`<line x1="${X(k[0])}" x2="${X(k[0])}" y1="${Y(0)}" y2="${Y(k[1])}" stroke="var(--ink)" stroke-dasharray="3 4" opacity=".6"/><text x="${X(k[0])}" y="${Y(k[1])-8}" text-anchor="middle">${mmT(k[1])}</text><text x="${X(k[0])}" y="${oy+16}" text-anchor="middle" opacity=".8">${mmT(k[0])}</text>`}}
  if((live||big)&&g.shapes){const yb=live?oy+((s.ops||[]).length?142:92):oy+26,ych=live&&(s.ops||[]).length?oy+60:oy+(live?40:50),fs=live?13:11;const pts=[];for(const S of g.shapes)for(const rr of S)for(const p of rr)pts.push(p);
    const xs=[...new Set(pts.map(p=>Math.round(p[0]*10)/10))].sort((a,b)=>a-b);
    if(live)o+=`<text x="${(X(0)+X(g.B))/2}" y="${yb+18}" text-anchor="middle" style="font-size:14px;font-weight:700">${mmT(g.B)}</text>`;
    if(xs.length>2&&!(s.ops||[]).length){o+=`<line x1="${X(0)}" x2="${X(g.B)}" y1="${ych}" y2="${ych}" stroke="var(--ink)" stroke-width="1"/>`;for(let i=0;i<xs.length;i++){o+=tick(X(xs[i]),ych);if(i){const w=(xs[i]-xs[i-1])*sc;if(w>fs*2.6)o+=`<text x="${(X(xs[i])+X(xs[i-1]))/2}" y="${ych-5}" text-anchor="middle" style="font-size:${fs}px">${mmT(xs[i]-xs[i-1])}</text>`}}}
    const hl=g.top[0][1],hr=g.top.at(-1)[1];o+=`<text x="${X(0)-(live?20:8)}" y="${Y(hl/2)}" text-anchor="end" dominant-baseline="central" style="font-size:${fs+1}px;font-weight:700">${mmT(hl)}</text><text x="${X(g.B)+(live?20:8)}" y="${Y(hr/2)}" dominant-baseline="central" style="font-size:${fs+1}px;font-weight:700">${mmT(hr)}</text>`;
    if(live)o+=`<line x1="${X(g.B)+14}" x2="${X(g.B)+14}" y1="${Y(0)}" y2="${Y(hr)}" stroke="var(--ink)" stroke-width="1.2"/>`+tick(X(g.B)+14,Y(0))+tick(X(g.B)+14,Y(hr));
    const done=[],oc=(s.ops||[]).flatMap(q=>[[num(q.x),num(q.y)],[num(q.x)+num(q.b),num(q.y)],[num(q.x),num(q.y)+num(q.h)],[num(q.x)+num(q.b),num(q.y)+num(q.h)]]);for(const p of pts){if(p[1]<=0.5||oc.some(c=>Math.abs(c[0]-p[0])<1&&Math.abs(c[1]-p[1])<1))continue;if((p[0]<=0.5&&Math.abs(p[1]-hl)<0.5)||(p[0]>=g.B-0.5&&Math.abs(p[1]-hr)<0.5))continue;const px=X(p[0]),py=Y(p[1]);if(done.some(q=>Math.abs(q[0]-px)<fs*3&&Math.abs(q[1]-py)<fs*1.4))continue;done.push([px,py]);
      o+=`<circle cx="${px}" cy="${py}" r="2.5" fill="var(--go)"/><text x="${px+5}" y="${py-6}" style="font-size:${fs}px;fill:var(--go);font-weight:700;paint-order:stroke;stroke:var(--panel,#fff);stroke-width:3px">${mmT(p[1])}</text>`}}
  if(big){const lbl=s.dir==='v'?'Täfer senkrecht':'Täfer waagrecht';o+=`<text x="${pl}" y="18" style="font-size:13px" opacity=".75">${s.kind==='boden'?(s.dir==='v'?'Boden quer':'Boden längs'):s.kind==='decke'?(s.dir==='v'?'Täfer quer':'Täfer längs'):lbl} · Deckbreite ${fx(num(m.deck),0)} mm · Masse in mm</text>`}
  return o;
}
let roD=null;
const cview=(R,s)=>R&&s?R.C.surfaces.find(x=>x.id===s.id):null;
function drawBig(){const el=$('#draw');if(!el)return;const s=cur();const R=last;const cs=cview(R,s);if(!cs||!R.surf[s.id])return;cs.opSel=s.opSel;const svg=el.querySelector('svg');
  if(handy()){lay=null;const g=R.surf[s.id].g,W=el.clientWidth;if(!W)return;el.style.height=Math.round(Math.min(Math.max((W-120)*g.H/g.B+90,190),innerHeight*.42))+'px';svg.innerHTML=svgSurf(cs,R.surf[s.id],W,el.clientHeight,true,matOf(s),false);return}
  el.style.height='';svg.innerHTML=svgSurf(cs,R.surf[s.id],el.clientWidth,el.clientHeight,true,matOf(s),true);placeDims()}
/* Kettenmass waagrecht: Wand | Lücke | Öffnung | Lücke | Öffnung | Rest (mm, Originalwerte) */
function opIssues(s){const out=[],g=geo(s),ops=s.ops||[],B=num(s.B),nm=o=>o.name||OPT[o.typ];
  for(const o of ops){const x=num(o.x),b=num(o.b),y=num(o.y),h=num(o.h);if(x<-0.5)out.push(nm(o)+' beginnt links ausserhalb der Wand.');if(x+b>B+0.5)out.push(nm(o)+' ragt rechts '+fm(x+b-B)+' mm über die Wand hinaus. Breite total oder Abstände prüfen.');
    const top=Math.min(g.at(x),g.at(Math.min(B,x+b)));if(y+h>top+0.5)out.push(nm(o)+' ragt oben '+fm(y+h-top)+' mm über die Wand hinaus. Höhe oder Brüstung prüfen.');if(b<=0||h<=0)out.push(nm(o)+' hat keine Breite oder Höhe.')}
  for(let i=0;i<ops.length;i++)for(let j=i+1;j<ops.length;j++){const a=ops[i],c=ops[j];if(num(a.x)<num(c.x)+num(c.b)-0.5&&num(c.x)<num(a.x)+num(a.b)-0.5&&num(a.y)<num(c.y)+num(c.h)-0.5&&num(c.y)<num(a.y)+num(a.h)-0.5)out.push(nm(a)+' und '+nm(c)+' überlappen sich.')}
  return out}
function showIssues(s){const el=$('#opWarn');if(!el)return;const l=s?opIssues(s):[];el.hidden=!l.length;el.innerHTML=l.length?'<b>⚠ Bitte prüfen</b><ul>'+l.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':''}
const topCh=s=>{const i=opSel(s);return i>=0&&hChain(s).skip.includes(i)?i:-1};
const opSel=s=>{const n=(s.ops||[]).length;if(!n)return -1;const i=s.opSel;return Number.isInteger(i)&&i>=0&&i<n?i:n-1};
/* senkrechte Kette der gewählten Öffnung inkl. Öffnungen darüber/darunter */
function vCol(s,i){const ops=s.ops||[],o=ops[i];if(!o)return {segs:[],col:[]};const xa=num(o.x),xb=xa+num(o.b),g=geo(s),top=g.at((xa+xb)/2);
  const col=ops.map((q,j)=>({q,j})).filter(({q,j})=>j===i||(num(q.x)<xb-0.5&&num(q.x)+num(q.b)>xa+0.5)).sort((a,b)=>num(a.q.y)-num(b.q.y));
  const segs=[];const f=col[0];if(!(f.q.typ==='tuere'&&num(f.q.y)<0.5))segs.push({t:'below',a:0,b:num(f.q.y),j:f.j});
  col.forEach(({q,j},n)=>{if(n>0){const pv=col[n-1].q;segs.push({t:'gap',a:num(pv.y)+num(pv.h),b:num(q.y),j})}segs.push({t:'op',a:num(q.y),b:num(q.y)+num(q.h),j})});
  const l=col.at(-1).q;segs.push({t:'above',a:num(l.y)+num(l.h),b:top,j:col.at(-1).j});return {segs,col,top}}
function fitH(s){const g=geo(s);for(const o of s.ops||[]){const xs=[num(o.x),num(o.x)+num(o.b)/2,num(o.x)+num(o.b)];const top=Math.min(...xs.map(x=>g.at(Math.min(Math.max(x,0),num(s.B)))));const over=num(o.y)+num(o.h)-top;if(over>0.5){o.y=Math.max(0,num(o.y)-over);if(num(o.y)+num(o.h)>top)o.h=Math.max(1,Math.round(top-num(o.y)))}}}
function fitW(s){const B=num(s.B);for(const o of s.ops||[]){const over=num(o.x)+num(o.b)-B;if(over>0.5){o.x=Math.max(0,num(o.x)-over);if(num(o.x)+num(o.b)>B)o.b=Math.max(1,B-num(o.x))}}}
function setVert(s,i,k,v){const{segs,col}=vCol(s,i),sg=segs[k];if(!sg)return;const ops=s.ops,delta=v-(sg.b-sg.a);
  if(sg.t==='below'){const o=ops[sg.j],t=num(o.y)+num(o.h);o.y=v;o.h=Math.max(1,t-v)}
  else if(sg.t==='above'){const o=ops[sg.j];o.h=Math.max(1,sg.b-num(o.y)-v)}
  else{if(sg.t==='op'){if(v<1)return;ops[sg.j].h=v}for(const{q,j}of col)if((sg.t==='gap'||j!==sg.j)&&num(q.y)>=sg.b-0.5)q.y=num(q.y)+delta}}
function hChain(s){const ops=(s.ops||[]).map((o,i)=>({o,i})).sort((a,b)=>num(a.o.x)-num(b.o.x));const segs=[],skip=[];let pos=0;
  for(const{o,i}of ops){const x=num(o.x),b=num(o.b);if(o.over){skip.push(i);continue}if(x>=pos-0.01){segs.push({t:'gap',i,a:pos,b:x});segs.push({t:'op',i,a:x,b:x+b});pos=x+b}else skip.push(i)}
  segs.push({t:'rest',a:pos,b:num(s.B)});return {segs,skip}}
function setChain(p,v,s){v=num(v);
  if(cBase&&cBase.sid===s.id&&cBase.b===p.join(':')&&cBase.ops.length===(s.ops||[]).length){s.B=cBase.B;s.hL=cBase.hL;s.hR=cBase.hR;if(cBase.kh!==undefined)s.kh=cBase.kh;cBase.ops.forEach((q,i)=>{const o=s.ops[i];o.x=q.x;o.y=q.y;o.b=q.b;o.h=q.h})}
  if(p[1]==='B'){s.B=v;return}
  if(p[1]==='h'){const{segs}=hChain(s),k=+p[2],sg=segs[k];if(!sg)return;
    if(sg.t==='rest'){const lo=[...segs].reverse().find(t=>t.t==='op');if(!lo){s.B=v;return}const o=s.ops[lo.i],ox=num(o.x),ob=num(o.b),nb=num(s.B)-v-ox;if(nb<1)return;for(const q of s.ops)if(Math.abs(num(q.x)-ox)<0.5&&Math.abs(num(q.b)-ob)<0.5)q.b=nb;return}
    const delta=v-(sg.b-sg.a);
    if(sg.t==='op'){if(v<1)return;const o=s.ops[sg.i],ox=num(o.x),ob=num(o.b);for(const q of s.ops)if(Math.abs(num(q.x)-ox)<0.5&&Math.abs(num(q.b)-ob)<0.5)q.b=v;for(const q of s.ops)if(num(q.x)>=ox+ob-0.5)q.x=num(q.x)+delta}
    else{for(const q of s.ops)if(num(q.x)>=sg.b-0.5)q.x=num(q.x)+delta}
    fitW(s);return}
  if(p[1]==='w'){setVert(s,+p[2],+p[3],v);fitH(s);return}
  if(p[1]==='t'){const o=s.ops[+p[2]];if(!o)return;if(p[3]==='0')o.x=v;else if(p[3]==='1'){if(v<1)return;o.b=v}else{const nb=num(s.B)-num(o.x)-v;if(nb>=1)o.b=nb}return}
  if(p[1]==='v'){const o=s.ops[+p[2]];if(!o)return;const g=geo(s),top=g.at(num(o.x)+num(o.b)/2),y=num(o.y),h=num(o.h),above=top-y-h;
    if(p[3]==='below'){o.y=v;o.h=Math.max(1,top-v-above)}else if(p[3]==='above'){o.h=Math.max(1,top-y-v)}else o.h=v}
}
function placeDims(){if(!lay)return;const{X,Y,oy,g}=lay;const s=cur();const ops=s.ops||[];const placed=[];const ch=hChain(s);const SI=opSel(s);
  const off=$('#draw').clientWidth<600?36:52;
  const put=(sp,q)=>{const w=sp.offsetWidth+4,hh=sp.offsetHeight+2;sp.style.left=q[0].toFixed(0)+'px';sp.style.top=q[1].toFixed(0)+'px';placed.push([q[0]-w/2,q[1]-hh/2,q[0]+w/2,q[1]+hh/2])};
  for(const bt of document.querySelectorAll('#draw .odel')){const i=+bt.dataset.o,o=ops[i];if(!o||i!==SI){bt.hidden=true;continue}bt.hidden=false;const xr=X((num(o.x)+num(o.b))/10),yt=Y((num(o.y)+num(o.h))/10);const q=[xr+4,yt-14];bt.style.left=q[0].toFixed(0)+'px';bt.style.top=q[1].toFixed(0)+'px';placed.push([q[0]-20,q[1]-20,q[0]+20,q[1]+20])}
  const all=[...document.querySelectorAll('#draw .dim')];
  /* Kette: Abstände auf der Masslinie, Öffnungsbreiten eine Zeile tiefer, nie überlappend */
  const hs=all.filter(sp=>sp.dataset.pos.startsWith('h:')).map(sp=>({sp,sg:ch.segs[+sp.dataset.pos.split(':')[1]]}));
  for(const row of['gap','op']){let right=-1e9;for(const{sp,sg}of hs){if(!sg){sp.hidden=true;continue}if((sg.t==='op')!==(row==='op'))continue;sp.hidden=false;const w=sp.offsetWidth+4;let cx=X((sg.a+sg.b)/20);if(cx-w/2<right+2)cx=right+2+w/2;right=cx+w/2;put(sp,[cx,oy+(row==='op'?86:34)])}}
  let topLim=22;{const ti=topCh(s),o=ops[ti];if(o){const x=num(o.x)/10,b=num(o.b)/10,yT=Y(Math.max(...g.top.map(t=>t[1])))-30;let right=-1e9;
    [[0,x],[x,x+b],[x+b,g.B]].forEach(([a,c],n)=>{const sp=all.find(z=>z.dataset.pos==='tc:'+n);if(!sp)return;sp.hidden=false;const w=sp.offsetWidth+4;let cx=X((a+c)/2);if(cx-w/2<right+2)cx=right+2+w/2;right=cx+w/2;put(sp,[cx,yT]);topLim=yT+sp.offsetHeight/2+20})}}
  /* Höhen der gewählten Öffnung: rechts neben der Wand, von unten nach oben gestapelt */
  {const o=ops[SI];if(o){const V=vCol(s,SI),vx=(lay.vx||X(g.B)+40)+48;let lim=1e9;
    const L=[];for(const[k,c]of V.segs.map((sg,n)=>['vc:'+n,(Y(sg.a/10)+Y(sg.b/10))/2])){const sp=all.find(z=>z.dataset.pos===k);if(!sp)continue;sp.hidden=false;const hh=sp.offsetHeight+2;let cy=Math.min(c,lim-hh/2-2);lim=cy-hh/2;L.push([sp,cy])}
    const sh=Math.max(0,topLim-lim);for(const[sp,cy]of L)put(sp,[vx,cy+sh])}}
  for(const sp of all){const k=sp.dataset.pos.split(':');if(k[0]==='h'||k[0]==='vc'||k[0]==='tc')continue;let p=null;
    if(k[0]==='B')p=[X(g.B/2),oy+(ops.length?142:92)];
    else if(k[0]==='hL')p=[X(0)-off,Y(g.top[0][1]/2)];else if(k[0]==='hR'||k[0]==='neig')p=[X(g.B)+off,Y((k[0]==='neig'?g.H:g.top.at(-1)[1])/2)];
    else if(k[0]==='kh'&&g.top[1])p=[X(g.top[1][0]),Y(g.top[1][1])-26];else if(k[0]==='kx'&&g.top[1])p=[X(g.top[1][0]/2),Y(0)-28];
    else if(k[0]==='ox'){const o=ops[+k[1]];if(o){const x=num(o.x)/10,b=num(o.b)/10,y=num(o.y)/10,h=num(o.h)/10;p=[(X(0)+X(x))/2,Y(y+h/2)]}}
    sp.hidden=!p;if(!p)continue;
    const w=sp.offsetWidth+4,hh=sp.offsetHeight+2;let best=null;
    for(const[dx,dy]of[[0,0],[0,-hh],[0,hh],[-w,0],[w,0],[0,-2*hh],[0,2*hh],[-w,-hh],[w,hh]]){const q=[p[0]+dx,p[1]+dy];const r=[q[0]-w/2,q[1]-hh/2,q[0]+w/2,q[1]+hh/2];if(!placed.some(z=>r[0]<z[2]&&r[2]>z[0]&&r[1]<z[3]&&r[3]>z[1])){best=[q,r];break}}
    if(!best)best=[p,[p[0]-w/2,p[1]-hh/2,p[0]+w/2,p[1]+hh/2]];
    sp.style.left=best[0][0].toFixed(0)+'px';sp.style.top=best[0][1].toFixed(0)+'px';placed.push(best[1])}}
const rv=v=>v===''||v==null?'':Math.round(num(v));
const handy=()=>innerWidth<=700;
function refreshDims(){const s=cur();if(!s||!$('#draw'))return;showIssues(s);let keys=dimKeys(s);if(handy()){const p=k=>/^h:/.test(k[0])?2:/^(vc|tc):/.test(k[0])?3:k[0]==='B'?0:1;keys=keys.map((k,i)=>[k,i]).sort((a,b)=>p(a[0])-p(b[0])||a[1]-b[1]).map(x=>x[0])}const have=[...document.querySelectorAll(handy()?'#mlist .mrow':'#draw .dim')].map(x=>x.dataset.pos).join();
  if(have!==keys.map(k=>k[0]).join()){const f=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.b:null;renderEditor();drawBig();if(f){const e=document.querySelector(`#draw [data-b="${f}"],#mlist [data-b="${f}"]`);if(e){refocus=true;e.focus();refocus=false;const v=e.value;e.value='';e.value=v;const L=v.length;try{e.setSelectionRange(L,L)}catch(_){}}}return}
  const m=new Map(keys.map(k=>[k[1],k[3]]));for(const inp of document.querySelectorAll('#draw .dim input,#mlist .mrow input'))if(inp!==document.activeElement&&m.has(inp.dataset.b))inp.value=rv(m.get(inp.dataset.b))}

/* render */
const cur=()=>P?P.surfaces.find(s=>s.id===P.sel)||P.surfaces[0]:undefined;
const matOf=s=>P.mats.find(m=>m.id===s.mat)||P.mats[0]||mat({});
let last=null;
function figs(R){const t=R.tot;$('#figs').innerHTML=[[fx(t.net,2)+' m²','Fläche netto'],[fx(t.abr,2)+' m²','Abrechnung'],[fx(t.lm,1)+' lm','Täfer einkaufen'],[t.boards+' Stk','Bretter'],[fx(t.waste*100,1)+' %','Verschnitt']].map(a=>`<div><b>${a[0]}</b><span>${a[1]}</span></div>`).join('')}
const FL=['UG','EG','OG','2.OG','DG'];
const fOrd=f=>{const i=['UG','EG','OG','1.OG','2.OG','3.OG','DG'].indexOf(f||'');return i<0?(f?50:99):i};
const rlab=s=>[s.gesch,[s.raum,s.rname].filter(Boolean).join(' ')].filter(Boolean).join(' · ')||'Ohne Raum';
const sameRoom=(a,b)=>(a.gesch||'')===(b.gesch||'')&&(a.raum||'')===(b.raum||'');
function rooms(){const m=new Map();const arr=[...P.surfaces].map((s,i)=>({s,i})).sort((a,b)=>fOrd(a.s.gesch)-fOrd(b.s.gesch)||String(a.s.gesch||'').localeCompare(String(b.s.gesch||''))||String(a.s.raum||'').localeCompare(String(b.s.raum||''),'de',{numeric:true})||a.i-b.i);
  for(const{s}of arr){const k=rlab(s);if(!m.has(k))m.set(k,[]);m.get(k).push(s)}return m}
function nextNr(f){const nums=P.surfaces.filter(x=>(x.gesch||'')===f).map(x=>parseInt(String(x.raum).replace(/\D/g,''),10)).filter(n=>isFinite(n));
  if(nums.length){const n=Math.max(...nums)+1;const pre=f==='UG'?'U':'';return pre+String(n).padStart(f==='UG'?2:3,'0')}
  return {UG:'U01',EG:'001',OG:'101','1.OG':'101','2.OG':'201','3.OG':'301',DG:'301'}[f]||'001'}
const fld=(lab,b,v,u,attr='')=>`<label>${lab}${u?` <span class="u">${u}</span>`:''}<input type="number" inputmode="decimal" step="any" data-b="${b}" value="${esc(v)}" ${attr}></label>`;
let openR=new Set(),infoOpen=false,lastSel=null;
function renderList(R){const cs0=cur(),selK=cs0?roomKey(cs0):null;if(P.sel!==lastSel){if(selK)openR.add(selK);lastSel=P.sel}
  let h=`<div class="navadd"><button class="btn sm go" data-act="addRoom">+ Raum</button><button class="btn sm" data-act="addWall">+ Wand</button><button class="btn sm" data-act="addCeil">+ Decke</button><button class="btn sm" data-act="addFloor">+ Boden</button><label class="btn sm" style="cursor:pointer">IFC laden<input type="file" id="ifcIn" accept=".ifc,.IFC" hidden></label></div>`,lastF=null;
  for(const[k,arr]of rooms()){const f=arr[0].gesch||'Ohne Geschoss';if(f!==lastF){h+=`<div class="floor">${esc(f)}</div>`;lastF=f}
    const rk=roomKey(arr[0]),op=openR.has(rk),a=arr.reduce((t,x)=>t+(R.surf[x.id]?R.surf[x.id].net:0),0),hasSel=arr.some(x=>x.id===P.sel);
    h+=`<button class="room${op?' open':''}${hasSel?' has':''}" data-act="togRoom" data-k="${esc(rk)}"><span class="car">${op?'▾':'▸'}</span><span class="rn">${esc([arr[0].raum,arr[0].rname].filter(Boolean).join(' ')||'Ohne Raum')}</span><span class="rc">${arr.length} · ${fx(a,1)} m²</span></button>`;
    for(const x of arr){const r=R.surf[x.id],cs=cview(R,x);h+=`<button class="card${x.id===P.sel?' on':''}${op?'':' cl'}" data-act="sel" data-id="${x.id}"><svg viewBox="0 0 64 48">${r&&cs?svgSurf(cs,r,64,48,false,matOf(x)):''}</svg><span><b>${esc(x.name||'Fläche')}</b><small>${esc(rlab(x))} · ${r?fx(r.net,2):'0'} m²</small></span></button>`}
    if(op)h+=`<div class="radd"><button class="btn xs" data-act="addIn" data-v="addWall" data-id="${arr[0].id}">+ Wand</button><button class="btn xs" data-act="addIn" data-v="addCeil" data-id="${arr[0].id}">+ Decke</button></div>`}
  $('#list').innerHTML=h;const on=$('#list .card.on');if(on&&innerWidth>900){const L=$('#list'),t=on.offsetTop-L.offsetTop,bt=t+on.offsetHeight;if(t<L.scrollTop+40||bt>L.scrollTop+L.clientHeight)L.scrollTop=Math.max(0,t-120)}else if(on){const L=$('#list');L.scrollLeft=Math.max(0,on.offsetLeft-L.offsetLeft-L.clientWidth/2+on.offsetWidth/2)}}
const roomKey=x=>(x.gesch||'')+'|'+(x.raum||'')+'|'+(x.rname||'');
function surfOrder(){return [...rooms()].flatMap(([k,arr])=>arr)}
function dimKeys(s){const d=flat(s);const k=[];const g=geo(s);const fr=s.form==='frei'&&s.poly;
  if(!fr)k.push(['hL','s:hL',d?'Breite':s.form==='rect'?'Höhe':'H links',s.hL]);
  if(fr){}else if(s.kind==='decke')k.push(['neig','s:neig','Neigung °',s.neig]);else if(d){}else{if(s.form!=='rect')k.push(['hR','s:hR','H rechts',s.hR]);if(s.form==='knick')k.push(['kh','s:kh','H Knick',s.kh],['kx','s:kx','Knick ab links',s.kx])}
  const ch=hChain(s);if((s.ops||[]).length)ch.segs.forEach((sg,i)=>k.push(['h:'+i,'c:h:'+i,sg.t==='op'?(s.ops[sg.i].name||OPT[s.ops[sg.i].typ]):sg.t==='rest'?'Rest':'',sg.b-sg.a]));
  if(!fr)k.push(['B','c:B',d?'Länge total':'Breite total',s.B]);
  {const i=opSel(s),o=(s.ops||[])[i];if(o){const V=vCol(s,i),multi=V.col.length>1;
    V.segs.forEach((sg,n)=>k.push(['vc:'+n,`c:w:${i}:${n}`,sg.t==='below'?(d?'Abstand':'Brüstung'):sg.t==='above'?(d?'Rest':'bis oben'):sg.t==='gap'?'Zwischen':(multi?(s.ops[sg.j].name||OPT[s.ops[sg.j].typ])+' Höhe':(d?'Tiefe':'Höhe')),sg.b-sg.a]));
    if(ch.skip.includes(i)){const nm=o.name||OPT[o.typ];k.push(['tc:0',`c:t:${i}:0`,nm+' ab links',o.x],['tc:1',`c:t:${i}:1`,nm+' Breite',o.b],['tc:2',`c:t:${i}:2`,'Rest',num(s.B)-num(o.x)-num(o.b)])}}}
  return k}
/* Handy: alle Masse als Liste unter der Zeichnung, gleiche Felder wie in der Zeichnung */
function massListe(s){const ks=dimKeys(s),ops=s.ops||[],si=opSel(s);
  const ch=hChain(s).segs,nm=o=>o.name||OPT[o.typ];
  const row=k=>{let t=k[2];if(k[0].startsWith('h:')){const i=+k[0].slice(2),g=ch[i];if(g&&g.t==='gap')t=i===0?'Wand links bis '+nm(ops[g.i]):'Zwischenstück bis '+nm(ops[g.i]);else if(g&&g.t==='op')t=nm(ops[g.i])+' Breite';else if(g)t='Rest bis Wand rechts'}
    return `<label class="mrow" data-pos="${k[0]}"><span>${esc(t)}</span><input type="number" inputmode="decimal" step="any" data-b="${k[1]}" value="${esc(rv(k[3]))}"><i>${k[0]==='neig'?'°':'mm'}</i></label>`};
  const A=ks.filter(k=>!/^(h|vc|tc):/.test(k[0])),H=ks.filter(k=>/^h:/.test(k[0])),V=ks.filter(k=>/^(vc|tc):/.test(k[0]));
  let h='<div id="mlist">';if(A.length)h+=`<h3>Ganze Fläche</h3>${[...A].sort((a,b)=>(b[0]==='B')-(a[0]==='B')).map(row).join('')}`;
  if(H.length)h+='<h3>Von links nach rechts</h3>'+H.map(row).join('');
  if(V.length)h+=`<h3>Höhen von unten nach oben</h3>${ops.length>1?`<div class="mops">${ops.map((o,i)=>`<button class="btn sm${i===si?' go':''}" data-act="opSel" data-i="${i}">${esc(nm(o))}</button>`).join('')}</div>`:`<p class="note">${esc(nm(ops[si]))}</p>`}`+V.map(row).join('');
  return h+'</div>'}
function renderEditor(){
  const s=cur();const ed=$('#editor');if(!s){ed.innerHTML='<div class="empty">Noch keine Fläche. Mit «+ Wand» oder «+ Decke» beginnen.</div>';return}
  const isD=flat(s),isB=s.kind==='boden';
  const ord=surfOrder(),oi=ord.findIndex(x=>x.id===s.id),mt=P.mats.find(m=>m.id===s.mat),showInfo=infoOpen||!s.raum;
  let h=`<div class="edhead"><div class="edtit"><button class="btn sm nav" data-act="prevS" aria-label="Vorherige Fläche" title="Vorherige Fläche">◀</button><h2>${esc(s.name||'Fläche')}</h2><button class="btn sm nav" data-act="nextS" aria-label="Nächste Fläche" title="Nächste Fläche">▶</button><span class="u">${oi+1} von ${ord.length}</span></div><div class="addrow" style="margin:0"><button class="btn sm" data-act="dup">Duplizieren</button><button class="btn sm del" data-act="delSurf">Löschen</button></div></div>
  <button class="infobar" data-act="togInfo" aria-expanded="${showInfo}"><span><b>${esc(s.gesch||'–')}</b> · Raum <b>${esc([s.raum,s.rname].filter(Boolean).join(' ')||'–')}</b> · ${esc(s.name||'')} · Material <b>${esc(mt?mt.name:'–')}</b></span><span class="u">${showInfo?'▴ schliessen':'✎ ändern'}</span></button>
  <div class="sec grid" style="margin:0 0 12px${showInfo?'':';display:none'}">
   <div class="wide" style="grid-column:1/-1"><div class="lbl" style="font-size:14px;color:var(--mut);font-weight:400;margin:0">Geschoss</div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><div class="seg">${FL.map(f=>`<button data-act="gesch" data-v="${f}" class="${s.gesch===f?'on':''}">${f}</button>`).join('')}</div><input data-b="r:gesch" value="${FL.includes(s.gesch)?'':esc(s.gesch)}" aria-label="Geschoss frei" placeholder="anderes" style="width:110px"></div></div>
   <label>Raum-Nr.<input data-b="r:raum" inputmode="numeric" value="${esc(s.raum)}" placeholder="z.B. 104"></label>
   <label>Raumname<input data-b="r:rname" list="rnames" value="${esc(s.rname)}" placeholder="z.B. Zimmer"></label><datalist id="rnames"><option value="Zimmer"><option value="Wohnen"><option value="Essen"><option value="Küche"><option value="Bad"><option value="Dusche/WC"><option value="Korridor"><option value="Treppenhaus"><option value="Büro"><option value="Reduit"></datalist>
   <label class="wide">Bezeichnung<input data-b="s:name" value="${esc(s.name)}"></label>
   <label class="wide">Material<select data-b="s:mat">${P.mats.map(m=>`<option value="${m.id}"${m.id===s.mat?' selected':''}>${esc(m.name)}</option>`).join('')}</select></label>
  </div>
  <div class="edhead">${!isD?`<div class="forms">${s.poly?`<button class="btn sm${s.form==='frei'?' go':''}" data-act="form" data-v="frei">Aus IFC</button>`:''}<button class="btn sm" data-act="mirror" title="Fläche links/rechts spiegeln">⇋ Spiegeln</button>${[['rect','Rechteck'],['pult','Pultschräge'],['giebel','Giebel'],['knie','Kniestock + Giebel'],['schraeg','Schräge + flach']].map(([v,t])=>`<button class="btn sm${(s.form===v||(s.preset===v))?' go':''}" data-act="form" data-v="${v}">${t}</button>`).join('')}</div>`:'<div></div>'}
   <div class="lbl" style="display:flex;gap:8px;align-items:center">${isB?'Riemen':'Täfer'}<div class="seg">${(isD?[['h','Längs'],['v','Quer']]:[['v','Senkrecht'],['h','Waagrecht']]).map(([v,t])=>`<button data-act="dir" data-v="${v}" class="${s.dir===v?'on':''}">${t}</button>`).join('')}</div></div></div>
  <div class="addrow" style="margin:0 0 10px">${isB?'':`<button class="btn sm" data-act="addOp" data-v="fenster">+ Fenster</button><button class="btn sm" data-act="addOp" data-v="tuere">+ Türe</button>`}<button class="btn sm" data-act="addOp" data-v="aussp">+ Aussparung</button>${!isB&&(s.ops||[]).length?`<button class="btn sm" data-act="addAbove">+ Fenster über ${esc((s.ops[opSel(s)]||{}).name||'')}</button>`:''}${isB?`<label style="display:flex;gap:8px;align-items:center;color:var(--ink);min-height:44px;margin-left:12px"><input type="checkbox" data-b="s:sockel" ${s.sockel?'checked':''} style="width:24px;min-height:24px">Sockelleiste</label>${s.sockel?`<label style="display:flex;gap:6px;align-items:center">Abzug Türen<input type="number" inputmode="decimal" data-b="s:sockAbz" value="${esc(rv(s.sockAbz))}" style="width:100px"><span class="u">mm</span></label>`:''}`:''}</div>
  <div class="figwrap"><div class="fig" id="draw"><svg role="img" aria-label="Zeichnung der Fläche"></svg>${handy()?'':dimKeys(s).map(k=>`<span class="dim" data-pos="${k[0]}" hidden><small>${esc(k[2])}</small><input type="number" inputmode="decimal" step="any" data-b="${k[1]}" value="${esc(rv(k[3]))}" aria-label="${esc(k[2]||'Mass')}"></span>`).join('')}${handy()?'':(s.ops||[]).map((o,i)=>`<button class="odel" data-act="delOp" data-i="${i}" data-o="${i}" title="${esc(o.name||OPT[o.typ])} löschen" aria-label="${esc(o.name||OPT[o.typ])} löschen" hidden>✕</button>`).join('')}</div></div>${handy()?massListe(s):''}
  <div class="lw" id="opWarn" hidden></div>
  <details class="help"><summary>? Hilfe zur Masseingabe</summary><p class="note">Alle Masse in mm, direkt in der Zeichnung eingeben. Unten die Kette von links nach rechts, das letzte Stück bis zur Wand rechnet sich aus. Senkrecht (Brüstung, Höhe, bis oben) gibst du rechts neben der Wand ein, für die grün markierte Öffnung. Andere Öffnung antippen, um ihre Höhen einzugeben. Fenster übereinander: Öffnung wählen und «+ Fenster über …» tippen, dann steht rechts die ganze Kette (Brüstung, Höhe unten, Zwischen, Höhe oben, bis oben). Breite und Abstand unten gelten für beide. Ist das obere Fenster seitlich verschoben, gibst du seine Lage oben an der Wand ein (ab links, Breite, Rest). Wer Brüstung und «bis oben» eingibt, bekommt die Höhe automatisch.${s.kind==='decke'?' Decke: Breite im Grundriss und Dachneigung, die wahre Breite wird berechnet.':''}${isB?' Boden: Länge und Breite eingeben, Aussparungen (z.B. Treppe) abziehen. Sockelleiste = Umfang minus Türen.':''}</p></details>`;
  if((s.ops||[]).length){h+=`<div class="sec"><div class="lbl">Öffnungen</div><div class="ops">`;
    const SI=opSel(s);(s.ops||[]).forEach((o,i)=>{h+=`<div class="op${i===SI?' sel':''}"><button class="btn sm${i===SI?' go':''}" data-act="opSel" data-i="${i}">${i===SI?'Höhen rechts ✓':'Höhen eingeben'}</button><label class="nm">${OPT[o.typ]||'Öffnung'}<input data-b="o:${i}:name" value="${esc(o.name)}"></label>${s.kind!=='boden'?`<label class="lb">Leibung <span class="u">mm</span><input type="number" inputmode="decimal" data-b="o:${i}:leib" value="${esc(rv(o.leib))}"></label>`:''}<span class="u">${fm(num(o.b))} × ${fm(num(o.h))}</span><button class="btn sm del" data-act="delOp" data-i="${i}" aria-label="Öffnung löschen">✕</button></div>`});
    h+=`</div><p class="note">Öffnungen bis ${fx(num(P.g.ueber),2)} m² werden in der Abrechnung übermessen (Einstellung unter Material). Leibung grösser 0: Leibungsbretter werden zusätzlich gerechnet.</p></div>`}
  const r=last.surf[s.id];if(r)h+=`<div class="sec scroll"><table><tr><th>Diese Fläche</th><th>Brutto</th><th>Öffnungen</th><th>Leibungen</th><th>Netto</th><th>Stücke</th></tr><tr><td>m² / Stk</td><td>${fx(r.A,2)}</td><td>−${fx(r.opA,2)}</td><td>+${fx(r.leibA,2)}</td><td><b>${fx(r.net,2)}</b></td><td>${r.pcs.length}</td></tr></table></div>`;
  ed.innerHTML=h;showIssues(s);
  if(roD)roD.disconnect();roD=new ResizeObserver(drawBig);roD.observe($('#draw'));
}
function sel(opts,v){return Object.entries(opts).map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${esc(Array.isArray(t)?t[0]:t)}</option>`).join('')}
function renderMats(){
  $('#mats').innerHTML=P.mats.map(m=>{const b=`m:${m.id}:`;return `<div class="box"><h3><input data-b="${b}name" value="${esc(m.name)}" aria-label="Materialname" style="font:700 22px 'Barlow Condensed',sans-serif">${P.mats.length>1?`<button class="btn sm del" data-act="delMat" data-id="${m.id}" aria-label="Material löschen">✕</button>`:''}</h3>
   <div class="grid"><label class="wide">Täfertyp<select data-b="${b}typsel">${(()=>{const own=!!m._own,cur=own?'__own':typT(m);return typList().filter(t=>!own||TYP[m.typ]||t!==m.typ).map(t=>`<option${t===cur?' selected':''}>${esc(t)}</option>`).join('')+`<option value="__own"${own?' selected':''}>Eigener Typ …</option>`})()}</select>${m._own?`<input class="owntyp" data-b="${b}typ" value="${esc(m.typ)}" placeholder="eigenen Täfertyp schreiben" style="margin-top:6px">`:''}</label><label>Holzart<input data-b="${b}holz" value="${esc(m.holz)}" list="holz"></label><label class="wide">Behandlung<input data-b="${b}beh" value="${esc(behT(m))}" placeholder="frei eingeben, z.B. geölt"></label>
   ${fld('Deckbreite','m:'+m.id+':deck',m.deck,'mm')}${fld('Dicke','m:'+m.id+':dicke',m.dicke,'mm')}</div>
   <div class="sec"><div class="lbl">Lagerlängen <span class="u">Länge in mm, Bestand leer = beliebig verfügbar</span></div><div class="chips">${(m.lager||[]).map((l,i)=>`<div class="chip">${fld('Länge',`l:${m.id}:${i}:l`,l.l,'mm')}${fld('Bestand',`l:${m.id}:${i}:q`,l.q,'Stk','placeholder="∞"')}<button class="btn sm del" data-act="delLen" data-id="${m.id}" data-i="${i}" aria-label="Länge löschen">✕</button></div>`).join('')}<button class="btn sm" data-act="addLen" data-id="${m.id}">+ Länge</button></div><div class="addrow" style="margin-top:8px"><span class="u">Vorlage:</span><button class="btn sm" data-act="preset" data-v="nord" data-id="${m.id}">Nordisch (300er-Schritte)</button><button class="btn sm" data-act="preset" data-v="ch" data-id="${m.id}">Schweiz (500er-Schritte)</button></div></div>
   </div>`}).join('')+'<datalist id="holz"><option value="Fichte/Tanne"><option value="Lärche"><option value="Arve"><option value="Douglasie"><option value="Eiche"><option value="Weisstanne astrein"></datalist>';
  const G=P.g;const ck=(k,t)=>`<label style="display:flex;gap:8px;align-items:center;color:var(--ink);min-height:44px"><input type="checkbox" data-b="L:${k}" ${G.leisten[k]?'checked':''} style="width:22px;min-height:22px">${t}</label>`;
  $('#glob').innerHTML=`<h3>Zuschnitt und Sockelleisten</h3><div class="grid">${fld('Kappzugabe','g:kapp',G.kapp,'mm je Stück')}${fld('Schnittfuge','g:kerf',G.kerf,'mm')}${fld('Reststück verwendbar ab','g:minRest',G.minRest,'mm')}${fld('Übermessen bis','g:ueber',G.ueber,'m² je Öffnung')}${fld('Pauschal-Zuschlag','g:zuschlag',G.zuschlag,'% zum Vergleich')}${fld('Schräge Bretter runden auf','g:schrStep',G.schrStep??500,'mm, 0 = genau')}</div>
   <div class="sec"><div class="lbl">Sockelleisten (bei Böden)</div><div class="grid">${fld('Leistenlänge','g:leistLen',G.leistLen,'mm')}</div></div>`;
}
function resHTML(R){
  let h=`<div class="cols" style="margin-top:0"><div><h2>Ausmass ${esc(P.name)}</h2>${P.nr||P.kom?`<p class="u" style="margin:-8px 0 6px">${P.nr?'Projekt-Nr. '+esc(P.nr):''}${P.nr&&P.kom?' · ':''}${P.kom?'Kommission '+esc(P.kom):''}</p>`:''}<div class="big">${fx(R.tot.net,2)} m²</div><p class="note">Täferfläche netto inkl. Leibungen. Brutto ${fx(R.tot.A,2)} m², Öffnungen −${fx(R.tot.opA,2)} m², Abrechnungsfläche ${fx(R.tot.abr,2)} m².</p></div>
   <div><div class="edhead"><h2 style="margin:0">Material bestellen</h2><div class="addrow" style="margin:0"><button class="btn sm go" data-act="pdfOrd">Als PDF</button><button class="btn sm go" data-act="xlsOrd">Als Excel</button></div></div><div class="resrow"><span>Zuschlag Verschnitt</span><div class="seg">${[0,5,10,15].map(v=>`<button data-act="reserve" data-v="${v}" class="${num(P.g.reserve)===v?'on':''}">${v?'+'+v:'0'} %</button>`).join('')}</div><label class="u" style="display:flex;gap:6px;align-items:center">eigener<input type="number" inputmode="decimal" class="resin" value="${esc(P.g.reserve??'')}" placeholder="0" style="width:80px"> %</label></div><div class="resrow"><label class="u" style="display:flex;gap:6px;align-items:center">Projektleiter<input class="plin" value="${esc(P.pl||'')}" placeholder="Kürzel" style="width:110px"></label></div><p class="note pdfmsg"></p>${dupMats().length?`<p class="dupw">Gleiches Material ist mehrfach erfasst und wird darum getrennt optimiert. <button class="btn sm go" data-act="mergeMat">Zusammenlegen</button></p>`:''}${Object.values(R.mat).filter(m=>m.pcs.length).map(mr=>`<table class="ord"><tr><th>Material</th><td><b>${esc(mr.m.name)}</b></td></tr><tr><th>Verwendet für</th><td>${esc(matUse(mr).txt)}<br><span class="u">Räume ${esc(matUse(mr).rooms)}</span></td></tr><tr><th>Täfertyp</th><td>${esc(typT(mr.m))}</td></tr><tr><th>Holzart</th><td>${esc(mr.m.holz)}</td></tr><tr><th>Behandlung</th><td>${esc(behT(mr.m))}</td></tr><tr><th>Dicke / Deckbreite</th><td>${fx(num(mr.m.dicke),0)} mm / ${fx(num(mr.m.deck),0)} mm</td></tr><tr><th>Bestellen</th><td>${mr.ord.map(([l,n])=>`<b class="num" style="font-size:22px">${n} × ${fm(l*10)} mm</b>`).join(' &nbsp; ')}</td></tr><tr><th>Total</th><td>${mr.ordCnt} Bretter · ${fx(mr.ordLm,1)} lm = ${fx(mr.ordA,2)} m² Deckfläche${num(P.g.reserve)>0?` <span class="u">(Optimierung ${mr.cnt} Bretter, Verschnitt ${fx(mr.waste*100,1)} %, plus ${fx(num(P.g.reserve),0)} % Zuschlag)</span>`:` · Verschnitt ${fx(mr.waste*100,1)} %`}${mr.opt.short?'<br><span class="warn">Lagerbestand reicht nicht: zusätzliche Bretter nötig.</span>':''}</td></tr></table>`).join('')||'<p class="note">Noch keine Flächen.</p>'}</div></div>`;
  h+=`<h3 class="sec">Flächen nach Geschoss und Raum</h3><div class="scroll"><table><tr><th>Fläche</th><th>Material</th><th>Richtung</th><th>Brutto m²</th><th>Öffnungen m²</th><th>Leibung m²</th><th>Netto m²</th><th>Abrechnung m²</th></tr>`;
  for(const[k,arr]of rooms()){h+=`<tr class="rm"><td colspan="8">${esc(k)}</td></tr>`;for(const s of arr){const r=R.surf[s.id];if(!r)continue;h+=`<tr><td>${esc(s.name)}</td><td>${esc(matOf(s).name)}</td><td>${s.dir==='v'?(flat(s)?'quer':'senkrecht'):(flat(s)?'längs':'waagrecht')}</td><td>${fx(r.A,2)}</td><td>${fx(r.opA,2)}</td><td>${fx(r.leibA,2)}</td><td><b>${fx(r.net,2)}</b></td><td>${fx(r.abr,2)}</td></tr>`}if(arr.length>1){const rs=arr.map(x=>R.surf[x.id]).filter(Boolean),S=k=>rs.reduce((t,r)=>t+r[k],0);h+=`<tr><td><i>Summe Raum</i></td><td></td><td></td><td>${fx(S('A'),2)}</td><td>${fx(S('opA'),2)}</td><td>${fx(S('leibA'),2)}</td><td><b>${fx(S('net'),2)}</b></td><td>${fx(S('abr'),2)}</td></tr>`}}
  h+=`<tr class="sum"><td>Total</td><td></td><td></td><td>${fx(R.tot.A,2)}</td><td>${fx(R.tot.opA,2)}</td><td></td><td>${fx(R.tot.net,2)}</td><td>${fx(R.tot.abr,2)}</td></tr></table></div>`;
  h+=`<div class="cols">
   <div>${R.leistLm>0?`<h3>Sockelleisten</h3><div class="scroll"><table><tr><th>Boden</th><th>lm</th></tr>${P.surfaces.filter(x=>x.kind==='boden'&&x.sockel).map(x=>`<tr><td>${esc(rlab(x)+' · '+x.name)}</td><td>${fx((R.surf[x.id]?.L.sockel||0)/100,1)}</td></tr>`).join('')}<tr class="sum"><td>${R.leistStk} Stk à ${fm(num(P.g.leistLen))} mm</td><td>${fx(R.leistLm,1)}</td></tr></table></div>`:''}</div></div>`;
  return h;
}
function scode(s,all){const L={wand:'W',decke:'D',boden:'B'}[s.kind||'wand']||'F';const same=all.filter(x=>(x.kind||'wand')===(s.kind||'wand')&&sameRoom(x,s));const n=same.indexOf(s)+1;
  return (s.raum||s.gesch||'')+(s.raum||s.gesch?'-':'')+L+(L==='W'||same.length>1?n:'')}
function rng(ns,f=String){ns=[...ns].sort((a,b)=>a-b);const r=[];let i=0;while(i<ns.length){let j=i;while(j+1<ns.length&&ns[j+1]===ns[j]+1)j++;r.push(j>i+1?f(ns[i])+' bis '+f(ns[j]):j>i?f(ns[i])+', '+f(ns[j]):f(ns[i]));i=j+1}return r.join(', ')}
function ranges(codes){const by=new Map(),out=[];for(const c of codes){const m=/^(.*-)(\d+)$/.exec(c);if(!m){out.push(c);continue}if(!by.has(m[1]))by.set(m[1],[]);by.get(m[1]).push(+m[2])}
  for(const[pre,ns]of [...by].sort((x,y)=>x[0].localeCompare(y[0],'de',{numeric:true})))out.push(pre+rng(ns,n=>String(n).padStart(2,'0')));return out}
function matUse(mr){const ss=P.surfaces.filter(x=>x.mat===mr.m.id||(!P.mats.some(m=>m.id===x.mat)&&P.mats[0]&&mr.m.id===P.mats[0].id));const c={wand:0,decke:0,boden:0};for(const x of ss)c[x.kind||'wand']++;
  const t=[c.wand?c.wand+(c.wand>1?' Wände':' Wand'):'',c.decke?c.decke+(c.decke>1?' Decken':' Decke'):'',c.boden?c.boden+(c.boden>1?' Böden':' Boden'):''].filter(Boolean).join(', ');
  const r=[...new Set(ss.map(x=>x.raum||x.gesch||'').filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de',{numeric:true}));return {txt:t,rooms:r.join(', ')}}
function dupMats(){const g=new Map();for(const m of P.mats){const k=[String(m.name||'').trim().toLowerCase(),m.typ,String(m.holz||'').trim().toLowerCase(),String(behT(m)).trim().toLowerCase(),num(m.deck),num(m.dicke)].join('|');if(!g.has(k))g.set(k,[]);g.get(k).push(m)}return [...g.values()].filter(a=>a.length>1)}
function cutData(R){if(R._cd)return R._cd;const out=[];R.brdOf={};for(const mr of Object.values(R.mat)){if(!mr.pcs.length)continue;
    const sig=b=>b.cap+'|'+b.it.map(p=>Math.round(p.len*10)+'w'+Math.round(p.w*10)).join(',');
    const bins=[...mr.opt.bins].sort((a,b)=>(a.grp||0)-(b.grp||0)||b.cap-a.cap||sig(a).localeCompare(sig(b)));
    const boards=bins.map((b,i)=>({no:i+1,sids:[...new Set(b.it.map(p=>p.sid))],cap:Math.round(b.cap*10),it:[...b.it].sort((x,y)=>y.len-x.len).map(p=>({sid:p.sid,len:Math.round(p.len*10),w:Math.round(p.w*10),code:p.code,note:p.note,lb:p.lb,grp:p.grp,ci:p.ci,lbl:p.lbl})),rest:Math.round((b.cap-b.used)*10)}));
    for(const bd of boards){bd.key='B|'+mr.m.id+'|'+bd.no+'|'+bd.cap+'|'+bd.it.map(p=>p.code).join(',');bd.mat=mr.m.name;for(const p of bd.it){const c=(p.code||'').replace(/\/\d+$/,'');(R.brdOf[c]=R.brdOf[c]||[]).push(bd.no)}}
    const lm=new Map();for(const bd of boards)for(const p of bd.it){const nt=(p.note||'').split(', ').filter(x=>x&&!/^Stoss/.test(x)).join(', ');const k=p.len+'|'+p.w+'|'+nt;if(!lm.has(k))lm.set(k,{len:p.len,w:p.w,n:0,codes:[],gl:new Map(),notes:nt?[nt]:[]});const e=lm.get(k);e.n++;e.codes.push(p.code);const gk=p.lbl;if(!e.gl.has(gk))e.gl.set(gk,{lbl:p.lbl,ci:p.ci,n:0});e.gl.get(gk).n++}
    const byLen=[...lm.values()].sort((a,b)=>b.len-a.len||b.w-a.w||a.notes.length-b.notes.length).map(e=>({...e,codes:ranges(e.codes),gl:[...e.gl.values()],key:'L|'+mr.m.id+'|'+e.len+'|'+e.w+'|'+e.n+'|'+e.notes.join()}));
    const rm=new Map();for(const b of boards)if(b.rest>=num(P.g.minRest)){if(!rm.has(b.rest))rm.set(b.rest,[]);rm.get(b.rest).push(b.no)}
    const rests=[...rm.entries()].sort((a,b)=>b[0]-a[0]).map(([len,nos])=>({len,n:nos.length,nos:rng(nos)}));
    out.push({mr,boards,byLen,rests})}R._cd=out;return out}
const isDone=k=>String(k).split('~').every(x=>!!(P.done&&P.done[x]));
function mergeB(bs){const m=new Map();for(const b of bs){const sig=b.cap+'|'+b.rest+'|'+b.it.map(p=>p.sid+':'+p.lbl+':'+p.len+':'+p.w).join(',');if(!m.has(sig))m.set(sig,{b,nos:[],keys:[]});const e=m.get(sig);e.nos.push(b.no);e.keys.push(b.key)}return [...m.values()].map(e=>({...e.b,no:e.nos.length+' ×',cnt:e.nos.length,key:e.keys.join('~')}))}
const tick=k=>`<input type="checkbox" class="tick" data-k="${esc(k)}"${isDone(k)?' checked':''}>`;
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()==='z'&&!/INPUT|TEXTAREA|SELECT/.test((e.target.tagName||''))){const u=$('#undoBtn');if(u&&!u.disabled){e.preventDefault();u.click()}}});
document.addEventListener('change',e=>{const el=e.target;if(!el.classList||!el.classList.contains('tick'))return;P.done=P.done||{};for(const k of el.dataset.k.split('~')){if(el.checked)P.done[k]=1;else delete P.done[k]}for(const x of document.querySelectorAll('.tick'))if(x!==el){x.checked=isDone(x.dataset.k);x.closest('tr')?.classList.toggle('done',x.checked)}el.closest('tr')?.classList.toggle('done',el.checked);P.sample=false;saveLocal()});
/* Verlegeplan */
function clipPoly(sub,clip){let out=sub;for(let i=0;i<clip.length;i++){const A=clip[i],B=clip[(i+1)%clip.length];const inp=out;out=[];if(!inp.length)break;
  const side=P=>(B[0]-A[0])*(P[1]-A[1])-(B[1]-A[1])*(P[0]-A[0]);const X=(P,Q)=>{const a=side(P),b=side(Q),t=a/(a-b);return[P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t]};
  for(let j=0;j<inp.length;j++){const P=inp[j],Q=inp[(j+1)%inp.length];const ip=side(P)>=-1e-9,iq=side(Q)>=-1e-9;if(ip){out.push(P);if(!iq)out.push(X(P,Q))}else if(iq)out.push(X(P,Q))}}return out}
function planData(cs,r){const g=r.g,kp=num(P.g.kapp);let outl=[[0,0],[g.B,0],...[...g.top].reverse()];
  {let a=0;for(let i=0;i<outl.length;i++){const p=outl[i],q=outl[(i+1)%outl.length];a+=p[0]*q[1]-q[0]*p[1]}if(a<0)outl.reverse()}
  const pcs=[],lbs=[];for(const p of r.pcs){if(p.gx0==null){lbs.push(p);continue}const rect=[[p.gx0,p.gy0],[p.gx1,p.gy0],[p.gx1,p.gy1],[p.gx0,p.gy1]];let poly;if(g.shapes){const ar=r=>{let t=0;for(let i=0;i<r.length;i++){const u=r[i],v=r[(i+1)%r.length];t+=u[0]*v[1]-v[0]*u[1]}return Math.abs(t)/2};const rs=g.shapes.map(S=>clipPoly(S.reduce((x,y)=>ar(y)>ar(x)?y:x),rect)).filter(q=>q.length>=3&&ar(q)>0.01);poly=rs.length===1?rs[0]:rect}else poly=clipPoly(rect,outl);if(poly.length<3)continue;
    const V=cs.dir!=='h';let iv=[[V?p.gy0:p.gx0,V?Math.min(p.gy1,g.at((p.gx0+p.gx1)/2)):p.gx1]];for(const o of cs.ops||[]){const ox=num(o.x),oy=num(o.y),ob=num(o.b),oh=num(o.h);if(V&&ox<p.gx1&&ox+ob>p.gx0)iv=cut(iv,oy,oy+oh);if(!V&&oy<p.gy1&&oy+oh>p.gy0)iv=cut(iv,ox,ox+ob)}
    const fr=iv.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0]||[0,0];const mid=(fr[0]+fr[1])/2;
    const bn=[...new Set((last&&last.brdOf||{})[p.code]||[])];pcs.push({poly,p,br:bn.join('+'),done:isDone('P|'+p.code),free:fr[1]-fr[0],cx:V?(p.gx0+p.gx1)/2:mid,cy:V?mid:(p.gy0+p.gy1)/2,lab:p.grp||(p.code||'').split('-').pop(),ci:p.ci,len:fm(p.len*10+kp),w:p.w?Math.round(p.w*10):0})}
  return {g,shapes:g.shapes||null,outl:[[0,0],...g.top,[g.B,0]],wildP:pcs.filter(q=>q.p.wild).map(q=>q.poly),pcs:pcs.filter(q=>!q.p.wild),lbs:lbs.map(p=>(p.grp||(p.code||'').split('-').pop())+' '+fm(p.len*10+kp)+(p.note?' ('+p.note+')':'')),ops:(cs.ops||[]).map(o=>({x:num(o.x),y:num(o.y),b:num(o.b),h:num(o.h),name:o.name||'',aussp:o.typ==='aussp'})),vert:cs.dir!=='h'}}
function planBoards(R,sid){const out=[];for(const d of cutData(R))for(const b of d.boards)if(b.sids.includes(sid))out.push(b);return out.sort((a,b)=>(a.sids.length>1)-(b.sids.length>1)||a.no-b.no)}
const sLab=sid=>{const x=P.surfaces.find(q=>q.id===sid);return x?[x.raum||x.gesch,x.name].filter(Boolean).join(' '):''};
const posOf=c=>(c||'').split('-').pop();
function hatchSegs(D){const g=D.g,sh=D.wildP.map(p=>[p]),st=Math.max(g.B,g.H)/45,segs=[];for(let c=-g.H;c<g.B;c+=st){for(const S of sh){const ts=[];for(const r of S)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];const fa=a[0]-a[1]-c,fb=b[0]-b[1]-c;if((fa<0)!==(fb<0)){const k=fa/(fa-fb);ts.push(a[1]+(b[1]-a[1])*k)}}ts.sort((p,q)=>p-q);for(let i=0;i+1<ts.length;i+=2)segs.push([[ts[i]+c,ts[i]],[ts[i+1]+c,ts[i+1]]])}}return segs}
function planSVG(cs,r){const D=planData(cs,r);const g=D.g,W=1000,pad=10,sc=Math.min((W-2*pad)/g.B,640/g.H),H=g.H*sc+2*pad+26,ox=(W-g.B*sc)/2;const X=x=>(ox+x*sc).toFixed(1),Y=y=>(pad+(g.H-y)*sc).toFixed(1);
  let o='<defs><pattern id="hatchR" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="9" stroke="#b3261e" stroke-width="2.5"/></pattern></defs>',tx='';for(const q of D.pcs){const nar=q.w>0,pts=q.poly.map(t=>X(t[0])+','+Y(t[1])).join(' ');o+=`<polygon data-pk="P|${esc(q.p.code)}" style="cursor:pointer" points="${pts}" fill="${q.done?'#d9d9d9':gcol(q.ci)}" stroke="#5a4020" stroke-width="1"/>`+(nar&&!q.done?`<polygon pointer-events="none" points="${pts}" fill="url(#hatchR)" opacity=".55"/>`:'');
    const span=q.free*sc,th=D.vert?(q.p.gx1-q.p.gx0)*sc:(q.p.gy1-q.p.gy0)*sc;const fs=Math.max(7,Math.min(22,th*.5));
    const ck=q.done?'✓ ':'',bb='';let t=ck+q.lab+' · '+q.len+(nar?' · Breite '+q.w:'')+bb;const fit=v=>v.length*fs*.58<=span-6;if(!fit(t))t=ck+q.lab+' '+q.len+(nar?' · Breite '+q.w:'');if(!fit(t))t=ck+q.lab+(nar?' Breite '+q.w:' '+q.len);if(!fit(t))t=ck+q.lab;if(t.length*fs*.58>span-2)t='';
    if(t){const cy=q.cy;tx+=`<text pointer-events="none" transform="translate(${X(q.cx)},${Y(cy)})${D.vert?' rotate(-90)':''}" text-anchor="middle" dominant-baseline="central" style="font:600 ${fs.toFixed(1)}px Arial,sans-serif;fill:#1c1914;stroke:none">${esc(t)}</text>`}}
  if(r.wild){o+=hatchSegs(D).map(([a,b])=>`<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="#8a6230" stroke-width="1.3"/>`).join('');
    for(const q of r.wildReg||[]){const w=(q.x1-q.x0)*sc,h=(q.y1-q.y0)*sc,cx=+X((q.x0+q.x1)/2),cy=+Y((q.y0+q.y1)/2),fs=Math.max(10,Math.min(20,w/7)),t1=q.n+' Bretter',t2='wild gestossen · '+fx(q.lm/100,1)+' lm';const bw=Math.min(w-4,Math.max(t1.length*fs*.62,t2.length*fs*.38)+14);if(w<40||h<30)continue;
      o+=`<rect x="${(cx-bw/2).toFixed(1)}" y="${(cy-fs*1.2).toFixed(1)}" width="${bw.toFixed(1)}" height="${(fs*2.3).toFixed(1)}" rx="4" fill="#fff" stroke="#8a6230" stroke-width="1.2"/><text x="${cx}" y="${(cy+fs*0.05).toFixed(1)}" text-anchor="middle" style="font:700 ${fs.toFixed(1)}px Arial;fill:#1c1914;stroke:none">${t1}</text><text x="${cx}" y="${(cy+fs*0.95).toFixed(1)}" text-anchor="middle" style="font:500 ${(fs*.62).toFixed(1)}px Arial;fill:#1c1914;stroke:none">${t2}</text>`}}
  for(const op of D.ops){o+=`<rect x="${X(op.x)}" y="${Y(op.y+op.h)}" width="${(op.b*sc).toFixed(1)}" height="${(op.h*sc).toFixed(1)}" fill="${op.aussp?'#ffffff':'#d6ecf7'}" stroke="#1c1914" stroke-width="1.5"/>`;if(op.b*sc>60&&op.h*sc>24)o+=`<text x="${X(op.x+op.b/2)}" y="${Y(op.y+op.h/2)}" text-anchor="middle" dominant-baseline="central" style="font:600 14px Arial;fill:#1c1914;stroke:none">${esc(op.name)}</text>`}
  o+=tx+`<polygon points="${D.outl.map(t=>X(t[0])+','+Y(t[1])).join(' ')}" fill="none" stroke="#1c1914" stroke-width="2.5"/>`;if(D.shapes)for(const S of D.shapes)for(const r of S)o+=`<polygon points="${r.map(t=>X(t[0])+','+Y(t[1])).join(' ')}" fill="none" stroke="#1c1914" stroke-width="1.2"/>`;
  o+=`<text x="${W/2}" y="${H-6}" text-anchor="middle" style="font:600 15px Arial;fill:#1c1914;stroke:none">${fm(g.B*10)} mm · gleiche Pos.-Nr. und Farbe = gleiche Länge${r.wild?' · schraffiert = wild gestossen, '+fx(r.wildLm/100,2)+' lm = '+r.wildN+' Bretter (aufgerundet)':''}</text>`;
  return `<svg viewBox="0 0 ${W} ${H.toFixed(0)}" width="100%" style="display:block">${o}</svg>`+(D.lbs.length?`<p class="note">Leibungen: ${esc(D.lbs.join(' · '))}</p>`:'')}
function planPDF(doc,cs,r,x0,y0,Wmm,Hmax){const D=planData(cs,r);const g=D.g;const sc=Math.min(Wmm/g.B,Hmax/g.H);const X=x=>x0+x*sc,Y=y=>y0+(g.H-y)*sc;
  const poly=(pts,style)=>{const d=[];for(let i=1;i<pts.length;i++)d.push([(pts[i][0]-pts[i-1][0])*sc,-(pts[i][1]-pts[i-1][1])*sc]);doc.lines(d,X(pts[0][0]),Y(pts[0][1]),[1,1],style,true)};
  doc.setLineWidth(0.15);doc.setDrawColor(138,98,48);
  for(const q of D.pcs){doc.setFillColor(...gRGB(q.ci));poly(q.poly,'FD')}
  doc.setDrawColor(179,38,30);doc.setLineWidth(0.5);for(const q of D.pcs)if(q.w>0){const xs=q.poly.map(t=>t[0]),ys=q.poly.map(t=>t[1]);const ins=[[Math.min(...xs),Math.min(...ys)],[Math.max(...xs),Math.max(...ys)]];const e=0.6/sc;poly([[ins[0][0]+e,ins[0][1]+e],[ins[1][0]-e,ins[0][1]+e],[ins[1][0]-e,ins[1][1]-e],[ins[0][0]+e,ins[1][1]-e],[ins[0][0]+e,ins[0][1]+e]],'S')}
  doc.setDrawColor(28,25,20);doc.setLineWidth(0.4);
  if(r.wild){doc.setDrawColor(138,98,48);doc.setLineWidth(0.25);for(const[a,b]of hatchSegs(D))doc.line(X(a[0]),Y(a[1]),X(b[0]),Y(b[1]));
    for(const q of r.wildReg||[]){const w=(q.x1-q.x0)*sc,h=(q.y1-q.y0)*sc;if(w<8||h<7)continue;const cx=X((q.x0+q.x1)/2),cy=Y((q.y0+q.y1)/2),t1=q.n+' Bretter',t2='wild · '+fx(q.lm/100,1)+' lm';doc.setFontSize(8);const bw=Math.min(w-1,Math.max(doc.getTextWidth(t1),doc.getTextWidth(t2)*0.75)+4);doc.setFillColor(255,255,255);doc.setLineWidth(0.3);doc.rect(cx-bw/2,cy-3.6,bw,7,'FD');doc.setTextColor(28,25,20);doc.text(t1,cx,cy-0.4,{align:'center'});doc.setFontSize(6);doc.text(t2,cx,cy+2.4,{align:'center'})}
    doc.setDrawColor(28,25,20);doc.setLineWidth(0.4)}
  for(const op of D.ops){doc.setFillColor(...(op.aussp?[255,255,255]:[214,236,247]));doc.rect(X(op.x),Y(op.y+op.h),op.b*sc,op.h*sc,'FD');if(op.b*sc>14&&op.h*sc>5){doc.setFontSize(7);doc.text(op.name,X(op.x+op.b/2),Y(op.y+op.h/2)+1,{align:'center'})}}
  for(const q of D.pcs){const nar=q.w>0;
    const span=q.free*sc,th=D.vert?(q.p.gx1-q.p.gx0)*sc:(q.p.gy1-q.p.gy0)*sc;const fs=Math.max(4,Math.min(8,th*.55/0.353));doc.setFontSize(fs);doc.setTextColor(28,25,20);
    const bb='';let t=q.lab+' · '+q.len+(nar?' · Breite '+q.w:'')+bb;const tw=v=>doc.getTextWidth(v);if(tw(t)>span-1.5)t=q.lab+' '+q.len+(nar?' Breite '+q.w:'');if(tw(t)>span-1.5)t=q.lab+(nar?' Br.'+q.w:' '+q.len);if(tw(t)>span-1.5)t=q.lab;if(tw(t)>span-0.5)t='';
    if(t){const tw0=doc.getTextWidth(t),bl=fs*0.353*0.35;if(D.vert)doc.text(t,X(q.cx)+bl,Y(q.cy)+tw0/2,{angle:90});else doc.text(t,X(q.cx)-tw0/2,Y(q.cy)+bl)}}
  doc.setLineWidth(0.6);poly(D.outl,'S');if(D.shapes){doc.setLineWidth(0.3);for(const S of D.shapes)for(const r of S)poly([...r,r[0]],'S')}doc.setLineWidth(0.2);
  const h=g.H*sc;doc.setFontSize(7);doc.text(fm(g.B*10)+' mm · '+'gleiche Pos.-Nr. = gleiche Länge'+(r.wild?' · schraffiert = wild gestossen, '+fx(r.wildLm/100,2)+' lm = '+r.wildN+' Bretter (aufgerundet)':'')+(D.lbs.length?' · Leibungen: '+D.lbs.join(' · '):''),x0,y0+h+4,{maxWidth:Wmm});
  return h+(D.lbs.length?10:6)}
function groups(mr){const gmap=new Map();for(const b of mr.opt.bins){const key=b.cap+'|'+b.it.map(p=>p.len.toFixed(1)+p.sid).join(',');if(!gmap.has(key))gmap.set(key,{b,n:0});gmap.get(key).n++}return [...gmap.values()]}
const gIt=it=>{const m=new Map();for(const p of it){const k=p.lbl+'|'+p.len+'|'+p.w;if(!m.has(k))m.set(k,{p,n:0});m.get(k).n++}return [...m.values()]};
const stk=n=>'<b>'+n+' Stk.</b> ';
function gHTML(gs){return gs.map(g=>`<span class="gi">${g.n} Stk. ${chip(g.ci,g.g)} <b>${fm(g.len)} mm</b>${g.w?` <span class="wtag">Breite ${fm(g.w)}</span>`:''}${g.lb?' <span class="u">Leibung</span>':''}</span>`).join(' ')}
const gTxt=gs=>gs.map(g=>g.n+' Stk. '+g.g+' '+fm(g.len)+' mm'+(g.w?' [Breite '+fm(g.w)+']':'')).join('    ');
function cutHTML(R){
  const kp=num(P.g.kapp),D=cutData(R);
  const wtag=w=>w?` <span class="wtag">Breite ${fm(w)}</span>`:'';
  let h='<div class="edhead"><h2 style="margin:0">Zuschnitt</h2><button class="btn go" data-act="pdfCut">Zuschnittliste als PDF</button></div><p class="note pdfmsg"></p>';
  h+=`<p class="note">Alle Längen in mm inkl. Kappzugabe ${fx(kp,0)} mm, Schnittfuge ${fx(num(P.g.kerf),0)} mm. Gleiche Länge auf einer Fläche = gleiche Positionsnummer und gleiche Farbe, z.B. ${chip(0,'003-W2-P1')} = Raum 003, Wand 2, Position 1. P1 ist die längste Länge. L1, L2 = Leibungen.</p>`;
  const ob=P.g.optBy||'proj';h+=`<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0"><span>Optimieren:</span><div class="seg">${[['proj','Ganzes Projekt'],['raum','Pro Raum'],['flaeche','Pro Fläche']].map(([v,t])=>`<button data-act="optBy" data-v="${v}" class="${ob===v?'on':''}">${t}</button>`).join('')}</div><span class="u">${ob==='proj'?'am wenigsten Verschnitt, Bretter werden über Räume hinweg gemischt':ob==='raum'?'jeder Raum hat eigene Bretter, gut zum Zuschneiden nach Plan':'jede Wand und Decke hat eigene Bretter, am einfachsten nach Plan, etwas mehr Verschnitt'}</span></div>`;
  h+=`<p><button class="btn sm${P.g.saw?' go':''}" data-act="sawTog">${P.g.saw?'✓ ':''}Sägeliste nach Länge ${P.g.saw?'anzeigen':'einschalten'}</button> <span class="u">alle gleich langen Stücke eines Materials auf einmal schneiden</span></p>`;
  if(P.done&&Object.keys(P.done).length)h+='<p><button class="btn sm" data-act="clrDone">Alle Häkchen entfernen</button></p>';
  for(const{mr,boards,byLen,rests}of D){
    h+=`<div class="cutmat"><h3 class="sec">${esc(mr.m.name)} <span class="u">${mr.cnt} Bretter · ${Object.entries(mr.byLen).sort((a,b)=>b[0]-a[0]).map(([l,n])=>`${n} × ${fm(l*10)}`).join(' · ')} · Verschnitt ${fx(mr.waste*100,1)} %</span></h3>`;
    if(P.g.saw){h+=`<h4>Sägeliste nach Länge <span class="u">Anschlag einstellen, alle Stücke dieser Länge schneiden, abhaken</span></h4><div class="scroll"><table class="cl"><tr><th></th><th>Länge</th><th>Stk</th><th style="text-align:left">Für</th><th style="text-align:left">Hinweis</th></tr>`;
    for(const e of byLen)h+=`<tr${isDone(e.key)?' class="done"':''}><td class="tk">${tick(e.key)}</td><td><b>${fm(e.len)}</b>${wtag(e.w)}</td><td><b>${e.n}</b></td><td class="pl">${e.gl.map(g=>chip(g.ci,g.lbl)+(g.n>1?' ×'+g.n:'')).join(' ')}</td><td class="pl u">${esc(e.notes.join(', '))}</td></tr>`;
    h+=`</table></div>`}
    h+=`<h4>Reste ab ${fm(num(P.g.minRest))} mm <span class="u">beschriften und aufbewahren</span></h4>`+(rests.length?`<p class="pl">${rests.map(r=>`<span class="rest"><b>${r.n} ×</b> ${fm(r.len)}</span>`).join(' ')}</p>`:'<p class="note">Keine verwendbaren Reste.</p>');
    h+='</div>'}
  h+='<h3 class="sec">Verlegepläne <span class="u">Position · Länge mm · Paneel antippen = zugeschnitten</span></h3><div class="plans">';
  for(const[k,arr]of rooms())for(const s of arr){const r=R.surf[s.id],cs=cview(R,s);if(!r||!cs||!r.pcs.length)continue;const bs=mergeB(planBoards(R,s.id)),sc=scode(cs,R.C.surfaces)+'-';
    h+=`<div class="plan"><h4>${esc(k+' · '+s.name)} <span class="u">${esc(r.sc||'')}</span></h4>${planSVG(cs,r)}<div class="glist">${gHTML(r.grps||[])}</div><table class="cl pb"><tr><th></th><th>Anzahl</th><th>Lagerlänge</th><th style="text-align:left">Für diese Fläche</th><th style="text-align:left">Mitschneiden für andere Fläche</th><th>Rest</th></tr>${bs.map(b=>{const own=b.it.filter(p=>p.sid===s.id),oth=b.it.filter(p=>p.sid!==s.id);return `<tr class="${isDone(b.key)?'done':''}${oth.length?' shr':''}"><td class="tk">${tick(b.key)}</td><td><b>${b.no}</b></td><td>${fm(b.cap)}</td><td class="pl">${gIt(own).map(({p,n})=>`<span class="pp">${stk(n)}${chip(p.ci,p.grp)} <b>${fm(p.len)} mm</b>${p.w?` <span class="wtag">Breite ${fm(p.w)}</span>`:''}</span>`).join('')}</td><td class="pl">${gIt(oth).map(({p,n})=>`<span class="oth">${n} Stk. ${fm(p.len)} mm${p.w?' Breite '+fm(p.w):''} → <b>${esc(sLab(p.sid))}</b> ${chip(p.ci,p.grp)}</span>`).join('<br>')}</td><td>${fm(b.rest)}</td></tr>`}).join('')}</table></div>`}
  h+='</div>';
  h+='<details class="sec"><summary><b>Schnittbild</b> <span class="u">Bretter gleicher Aufteilung zusammengefasst, Schraffur = Rest</span></summary>';
  h+=`<div class="leg">${P.surfaces.map(s=>`<span><i style="background:${R.col[s.id]}"></i>${esc(rlab(s)+' · '+s.name)}</span>`).join('')}</div>`;
  for(const mr of Object.values(R.mat)){if(!mr.pcs.length)continue;const mx=Math.max(...mr.opt.bins.map(b=>b.cap));
    h+=`<div class="cut"><h3>${esc(mr.m.name)}</h3>`;
    for(const{b,n}of groups(mr)){h+=`<div class="bar"><div class="k">${n} × ${fm(b.cap*10)}</div><div class="track" style="width:${(b.cap/mx*100).toFixed(2)}%">${b.it.map(p=>`<div class="pc" style="width:${(p.len/b.cap*100).toFixed(2)}%;background:${R.col[p.sid]}" title="${fm(p.len*10)} mm">${fm(p.len*10)}${p.lb?'<small>Leibung</small>':''}</div>`).join('')}</div></div>`}
    h+='</div>'}
  return h+'</details>';
}
const warnZu=()=>{try{return localStorage.getItem('taefer.warnZu')}catch(e){return null}};
function warnHTML(R){const ks=Object.keys(R.wl);const short=Object.values(R.mat).filter(m=>m.pcs.length&&m.opt.short);if(!ks.length&&!short.length)return '';
  const cnt=ks.length+short.length;let h=`<details class="lw" id="lwDet"${warnZu()?'':' open'}><summary style="cursor:pointer;min-height:32px"><b>⚠ Lagerlänge reicht nicht</b> <span class="u">(${cnt} ${cnt>1?'Hinweise':'Hinweis'}, antippen zum ${warnZu()?'Aufklappen':'Zuklappen'})</span></summary><ul>`;for(const sid of ks){const w=R.wl[sid];h+=`<li><b>${esc(sLab(sid))}</b> braucht ${fm(w.need*10)} mm, längste Lagerlänge ${fm(w.mx*10)} mm. ${w.n} zu lange Bretter werden wild gestossen: ${fx(R.surf[sid].wildLm/100,2)} lm = ${R.surf[sid].wildN} Bretter à ${fm(w.mx*10)} mm (pro schraffierte Fläche aufgerundet).</li>`}
  for(const m of Object.values(R.mat))if(m.longN)h+=`<li><b>${esc(m.m.name)}</b>: ${fx(m.longLm/100,2)} lm wild gestossen = <b>${m.longN} Bretter</b> (in der Bestellung enthalten).</li>`;
  for(const m of short)h+=`<li><b>${esc(m.m.name)}</b>: Der erfasste Bestand reicht nicht, es braucht zusätzliche Bretter.</li>`;
  return h+'</ul><span class="u">Im Verlegeplan sind diese Flächen schraffiert. Oder längere Lagerlänge unter Material erfassen.</span></details>'}
function renderLive(){last=calcAll();const lw=$('#lenWarn');if(lw)lw.innerHTML=warnHTML(last);figs(last);renderList(last);drawBig();$('#res').innerHTML=resHTML(last);$('#cut').innerHTML=cutHTML(last);$('#undoBtn').disabled=!hist.length}
const setKH=()=>{const k=$('.kpi');if(k)document.documentElement.style.setProperty('--kh',k.offsetHeight+'px')};addEventListener('resize',setKH);
function renderAll(){setKH();$('#pname').value=P.name||'';$('#pnr').value=P.nr||'';$('#pkom').value=P.kom||'';$('#pmvon').value=P.messVon||'';$('#pmam').value=P.messAm||'';last=calcAll();renderEditor();renderMats();renderLive();showTab()}
function showTab(){const t=(location.hash||'').slice(1);if(['flaechen','material','auswertung','zuschnitt'].includes(t))tab=t;document.querySelectorAll('.pane').forEach(p=>p.classList.toggle('on',p.id==='p-'+tab));document.querySelectorAll('.tabs a').forEach(a=>a.classList.toggle('on',a.dataset.t===tab));if(tab==='flaechen')drawBig()}

/* input binding */
function setB(b,v,el){const p=b.split(':');const s=cur();
  if(p[0]==='p')P[p[1]]=v;
  if(el&&el.type==='checkbox')v=el.checked;
  if(p[0]==='s'&&s){s[p[1]]=v;if(s.form==='rect'&&p[1]==='hL'){s.hR=v;s.kh=v}}
  else if(p[0]==='o'&&s)s.ops[+p[1]][p[2]]=v;
  else if(p[0]==='c'&&s)setChain(p,v,s);
  else if(p[0]==='r'&&s){const o={gesch:s.gesch,raum:s.raum};for(const x of P.surfaces)if(sameRoom(x,o))x[p[1]]=v}
  else if(p[0]==='m'){const m=P.mats.find(x=>x.id===p[1]);if(m){if(p[2]==='typ'){m.typ=String(v);m._own=1}else if(p[2]==='typsel'){if(v==='__own'){if(TYP[m.typ])m.typ='';m._own=1;setTimeout(()=>{const i=document.querySelector(`[data-b="m:${m.id}:typ"]`);if(i)i.focus()},0)}else{const k=Object.keys(TYP).find(k=>TYP[k]===v);m.typ=k||v;delete m._own}return 'mats'}else m[p[2]]=v;}}
  else if(p[0]==='l'){const m=P.mats.find(x=>x.id===p[1]);if(m)m.lager[+p[2]][p[3]]=v}
  else if(p[0]==='g')P.g[p[1]]=v;
}
let cBase=null,refocus=false;
document.addEventListener('change',e=>{const cl=e.target.classList;if(!cl)return;if(cl.contains('resin')){snapHist();P.g.reserve=num(e.target.value);commit()}else if(cl.contains('plin')){P.pl=e.target.value;P.sample=false;saveLocal()}else if(cl.contains('logoin'))pickLogo(e.target.files[0])});
document.addEventListener('focusout',e=>{if(!refocus&&e.target.closest&&e.target.closest('#draw .dim,#mlist .mrow'))setTimeout(refreshDims,0)});
document.addEventListener('focusin',e=>{const b=e.target.dataset&&e.target.dataset.b;if(!b||refocus)return;pre=JSON.stringify(P);const s=cur();cBase=b.startsWith('c:')&&s?{b,sid:s.id,B:s.B,hL:s.hL,hR:s.hR,kh:s.kh,ops:JSON.parse(JSON.stringify(s.ops||[]))}:null});
document.addEventListener('input',e=>{const el=e.target,b=el.dataset&&el.dataset.b;if(!b||el.type==='checkbox'||el.tagName==='SELECT')return;setB(b,el.value,el);for(const x of document.querySelectorAll('[data-b]'))if(x!==el&&x.dataset.b===b)x.value=el.value;P.sample=false;saveLocal();renderLive();refreshDims();if(b.startsWith('s:name')||b.startsWith('s:raum')){const h=$('#editor h2');if(h&&b==='s:name')h.textContent=el.value}});
document.addEventListener('change',e=>{const el=e.target,b=el.dataset&&el.dataset.b;if(!b)return;if(pre&&pre!==JSON.stringify(P))hist.push(pre);else if(el.type==='checkbox'||el.tagName==='SELECT')hist.push(JSON.stringify(P));pre=JSON.stringify(P);
  if(el.type==='checkbox'||el.tagName==='SELECT'){const r=setB(b,el.value,el);if(r==='mats')renderMats()}commit();if(b.startsWith('r:')||b.startsWith('s:mat')||b==='s:sockel')renderEditor();if(b.startsWith('m:')&&b.endsWith(':name'))renderEditor()});
function act(a,el){const s=cur();const id=el.dataset.id;
  if(a==='togRoom'){const k=el.dataset.k;if(openR.has(k))openR.delete(k);else openR.add(k);renderList(last);return}
  if(a==='addIn'){P.sel=id;act(el.dataset.v,el);return}
  if(a==='prevS'||a==='nextS'){const o=surfOrder(),i=o.findIndex(x=>x.id===P.sel),n=o[(i+(a==='nextS'?1:-1)+o.length)%o.length];if(n){P.sel=n.id;saveLocal();renderEditor();renderLive()}return}
  if(a==='togInfo'){infoOpen=!infoOpen;renderEditor();return}
  if(a==='sel'){P.sel=id;saveLocal();renderEditor();renderLive();if(innerWidth<900)$('#editor').scrollIntoView({behavior:'smooth',block:'start'});return}
  if(a==='projects')return projDlg();
  if(a==='export')return exportDlg();
  if(a==='undo'){if(!hist.length)return;P=JSON.parse(hist.pop());store.projects[P.id]=P;saveLocal();renderAll();return}
  if(a==='new'){closeDlg();P=blank();store.projects[P.id]=P;saveLocal();hist=[];renderAll();location.hash='flaechen';return}
  if(a==='open'){P=store.projects[id];hist=[];closeDlg();saveLocal();renderAll();return}
  if(a==='delP'){if(el.dataset.ok!=='1'){el.dataset.ok='1';el.textContent='Wirklich löschen?';return}delete store.projects[id];if(P.id===id){P=Object.values(store.projects)[0]||blank();store.projects[P.id]=P;hist=[]}saveLocal();renderAll();projDlg();return}
  if(a==='backup'){saveBackup();return}
  if(a==='sawTog'){P.g.saw=!P.g.saw;commit();return}
  if(a==='optBy'){P.g.optBy=el.dataset.v;commit();return}
  if(a==='clrDone'){if(el.dataset.ok!=='1'){el.dataset.ok='1';el.textContent='Wirklich alle entfernen?';return}P.done={};saveLocal();renderLive();return}
  if(a==='copyP'){const n=JSON.parse(JSON.stringify(P));n.id='p'+uid();n.name+=' (Kopie)';n.sample=false;n.done={};P=n;store.projects[n.id]=n;hist=[];saveLocal();renderAll();closeDlg();return}
  if(a==='close')return closeDlg();
  if(a==='ifcGo'){ifcApply();return}
  if(a==='dlHtml')return download('html');
  if(a==='dlCsv')return download('csv');
  if(a==='copyTxt')return copyTxt(el);
  if(a==='pdfCut')return savePDF(false,el);
  if(a==='pdfAll')return savePDF(true,el);
  if(a==='pdfOrd')return savePDF('order',el);
  if(a==='xlsOrd')return saveXLS(el);
  if(a==='logoDel'){store.logo=null;saveLocal();renderLive();return}
  if(a==='reserve'){P.g.reserve=+el.dataset.v;commit();return}
  snapHist();
  if(a==='gesch'&&s){const o={gesch:s.gesch,raum:s.raum};for(const x of P.surfaces)if(sameRoom(x,o))x.gesch=el.dataset.v}
  else if(a==='addRoom'){const f=s?.gesch||'EG',nr=nextNr(f);const base={gesch:f,raum:nr,rname:''};const ns=[migS(surf({...base,name:'Wand 1',mat:(P.mats[0]||{}).id,B:400,hL:250,hR:250}))];P.surfaces.push(...ns);P.sel=ns[0].id}
  else if(a==='addFloor'){let m=P.mats.find(x=>x.typ==='riemen'||x.typ==='diele');if(!m){m=migM(mat({name:'Boden Riemen',typ:'riemen',deck:140,dicke:21}));P.mats.push(m)}
    const n=migS(surf({gesch:s?s.gesch:'',raum:s?s.raum:'',rname:s?s.rname:'',name:'Boden',kind:'boden',dir:'h',mat:m.id,B:400,hL:300,hR:300}));n.sockel=true;n.sockAbz=0;P.surfaces.push(n);P.sel=n.id}
  else if(a==='addWall'||a==='addCeil'){const d=a==='addCeil';const n=surf({gesch:s?s.gesch:'',raum:s?s.raum:'',rname:s?s.rname:'',name:d?'Decke':'Wand '+(P.surfaces.filter(x=>x.kind==='wand'&&s&&sameRoom(x,s)).length+1),kind:d?'decke':'wand',dir:d?'h':'v',mat:(P.mats[d&&P.mats[1]?1:0]||{}).id,hL:d?400:250,hR:d?400:250});migS(n);P.surfaces.push(n);P.sel=n.id}
  else if(a==='dup'&&s){const n=JSON.parse(JSON.stringify(s));n.id='s'+uid();n.name+=' (Kopie)';n.ops.forEach(o=>o.id=uid());P.surfaces.splice(P.surfaces.indexOf(s)+1,0,n);P.sel=n.id}
  else if(a==='delSurf'&&s){P.surfaces=P.surfaces.filter(x=>x!==s);P.sel=P.surfaces[0]?.id}
  else if(a==='dir'&&s)s.dir=el.dataset.v;
  else if(a==='form'&&s){const v=el.dataset.v,B=num(s.B),H=Math.max(num(s.hL),num(s.hR),num(s.kh))||2500;s.preset=v;
    if(v==='frei'){if(s.poly)s.form='frei'}else if(v==='rect'){s.form='rect';s.hR=s.hL}else if(v==='pult'){s.form='pult';if(num(s.hR)===num(s.hL))s.hR=Math.round(num(s.hL)*0.5)}
    else if(v==='giebel'){s.form='knick';s.hL=0;s.hR=0;s.kx=B/2;s.kh=H}else if(v==='knie'){s.form='knick';s.hL=1000;s.hR=1000;s.kx=B/2;s.kh=H}
    else if(v==='schraeg'){s.form='knick';s.hL=1200;s.kx=Math.round(B*0.65);s.kh=H;s.hR=H}}
  else if(a==='mirror'&&s){const B=num(s.B);if(s.poly){const mx=Math.max(...s.poly.flat(2).map(p=>p[0]));s.poly=s.poly.map(S=>S.map(r=>r.map(p=>[mx-p[0],p[1]]).reverse()))}if(!flat(s)){const t=s.hL;s.hL=s.hR;s.hR=t;s.kx=B-num(s.kx)}for(const o of s.ops||[])o.x=B-num(o.x)-num(o.b)}
  else if(a==='addOp'&&s){const t=el.dataset.v;let b=t==='tuere'?900:t==='fenster'?1200:400,h=t==='tuere'?2050:t==='fenster'?1400:400,y=t==='tuere'?0:t==='fenster'?900:1000,leib=0;const B=num(s.B);
    const prev=[...(s.ops||[])].reverse().find(o=>o.typ===t&&!o.over)||P.surfaces.flatMap(x=>x.ops||[]).reverse().find(o=>o.typ===t&&!o.over);if(prev){b=num(prev.b)||b;h=num(prev.h)||h;y=num(prev.y);leib=num(prev.leib)}
    const ed=(s.ops||[]).map(o=>[num(o.x),num(o.x)+num(o.b)]).sort((p,q)=>p[0]-q[0]);const gaps=[];let pos=0;for(const[a1,b1]of ed){if(a1>pos)gaps.push([pos,a1]);pos=Math.max(pos,b1)}if(B>pos)gaps.push([pos,B]);
    const best=gaps.sort((p,q)=>(q[1]-q[0])-(p[1]-p[0]))[0];let x;
    if(best&&best[1]-best[0]>=b+200)x=Math.round(best[0]+(best[1]-best[0]-b)/2);else if(best&&best[1]-best[0]>=400){b=Math.round(best[1]-best[0]-200);x=best[0]+100}else{x=Math.max(0,Math.round(B-b-100))}
    const top=geo(s).at(x+b/2);h=Math.max(300,Math.min(h,top-y-(prev?0:t==='tuere'?100:200)));
    s.ops.push({id:uid(),name:OPT[t]+' '+(s.ops.filter(o=>o.typ===t).length+1),typ:t,b,h,x,y,leib});s.opSel=s.ops.length-1}
  else if(a==='delOp'&&s){s.ops.splice(+el.dataset.i,1);s.opSel=Math.min(opSel(s),s.ops.length-1)}
  else if(a==='addAbove'&&s){const i=opSel(s),o=s.ops[i];if(!o)return;const V=vCol(s,i),l=V.col.at(-1).q,y=num(l.y)+num(l.h)+100,h=Math.max(200,Math.round(V.top-y-100));
    s.ops.push({id:uid(),name:'Fenster '+(s.ops.filter(q=>q.typ==='fenster').length+1),typ:'fenster',b:num(o.b),h,x:num(o.x),y,leib:num(o.leib),over:1});s.opSel=s.ops.length-1}
  else if(a==='opSel'&&s){s.opSel=+el.dataset.i;P.sample=false;saveLocal();renderEditor();return}
  else if(a==='addMat'){const m=migM(mat({name:'Material '+(P.mats.length+1)}));P.mats.push(m)}
  else if(a==='mergeMat'){for(const[k,...ds]of dupMats()){for(const d of ds){P.surfaces.forEach(x=>{if(x.mat===d.id)x.mat=k.id});for(const l of d.lager||[])if(!(k.lager||[]).some(x=>num(x.l)===num(l.l)))(k.lager=k.lager||[]).push({...l})}P.mats=P.mats.filter(m=>!ds.includes(m))}}
  else if(a==='delMat'){if(P.mats.length<2)return;P.mats=P.mats.filter(m=>m.id!==id);P.surfaces.forEach(x=>{if(x.mat===id)x.mat=P.mats[0].id})}
  else if(a==='preset'){const m=P.mats.find(x=>x.id===id);const L=el.dataset.v==='nord'?[3000,3300,3600,3900,4200,4500,4800,5100,5400,5700,6000]:[3000,3500,4000,4500,5000,6000];m.lager=L.map(l=>({l,q:''}))}
  else if(a==='addLen'){const m=P.mats.find(x=>x.id===id);m.lager.push({l:'',q:''})}
  else if(a==='delLen'){const m=P.mats.find(x=>x.id===id);m.lager.splice(+el.dataset.i,1)}
  else{hist.pop();return}
  commit();renderEditor();renderMats();renderLive();
}
document.addEventListener('click',e=>{const pk=e.target.closest&&e.target.closest('[data-pk]');if(pk){P.done=P.done||{};const k=pk.getAttribute('data-pk');if(P.done[k])delete P.done[k];else P.done[k]=1;P.sample=false;saveLocal();const y=scrollY;$('#cut').innerHTML=cutHTML(last);scrollTo(0,y);return}});
document.addEventListener('click',e=>{const os=e.target.closest&&e.target.closest('[data-opsel]');if(os){const s=cur();if(s){s.opSel=+os.getAttribute('data-opsel');P.sample=false;saveLocal();renderEditor()}}});
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(el){e.preventDefault();act(el.dataset.act,el)}});
window.addEventListener('hashchange',showTab);
$('#dlg').addEventListener('click',e=>{if(e.target.id==='dlg')closeDlg()});
const closeDlg=()=>$('#dlg').classList.remove('on');
function projDlg(){Team.projekte()}
function exportDlg(){$('#dlgBox').innerHTML=`<div class="edhead"><h2>Export und Druck</h2><button class="btn sm" data-act="close">Schliessen</button></div><p>Das PDF öffnest du und druckst es direkt aus. Der HTML-Bericht enthält zusätzlich die Zeichnungen.</p><div class="addrow"><button class="btn go" data-act="pdfAll">Ausmass + Zuschnitt als PDF</button><button class="btn go" data-act="pdfOrd">Materialbestellung als PDF</button><button class="btn go" data-act="pdfCut">Nur Zuschnittliste als PDF</button><button class="btn" data-act="dlHtml">Bericht (HTML)</button><button class="btn go" data-act="xlsOrd">Bestellung + Flächen als Excel</button><button class="btn" data-act="dlCsv">Zuschnittliste (CSV)</button><button class="btn" data-act="copyTxt">Bestellliste kopieren</button></div><p class="note" id="dlMsg"></p>`;$('#dlg').classList.add('on')}
function report(){const R=last;let draws='';for(const s of R.C.surfaces){const r=R.surf[s.id];if(!r)continue;draws+=`<div class="dw"><h3>${esc(rlab(s)+' · '+s.name)} <small>${fx(r.net,2)} m²</small></h3><svg viewBox="0 0 520 300" width="100%">${svgSurf(s,r,520,300,true,matOf(s))}</svg></div>`}
  const css=`:root{--bg:#fff;--ink:#1c1914;--mut:#6a5f52;--line:#ccc;--panel:#f7f2ea;--wood:#e6bd7c;--wood2:#efcd93;--seam:#b98c4a;--lath:#7a5a26;--glass:#c3e2f3;--warn:#b3261e}body{font:13px/1.45 Arial,sans-serif;color:#1c1914;margin:18mm 14mm}h1{font-size:24px;margin:0}h2{font-size:18px;margin:18px 0 6px}h3{font-size:14px;margin:10px 0 4px}table{border-collapse:collapse;width:100%;margin:6px 0}th,td{border-bottom:1px solid #ccc;padding:4px 6px;text-align:right}th:first-child,td:first-child{text-align:left}tr.sum td{font-weight:bold;border-top:2px solid #000}tr.rm td{background:#f3eee6;font-weight:bold}.note,.u{color:#6a5f52;font-size:12px}.big{font-size:30px;font-weight:bold}.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}.dws{display:grid;grid-template-columns:1fr 1fr;gap:10px}.dw{break-inside:avoid;border:1px solid #ddd;padding:6px}svg text{font:600 12px Arial;fill:#1c1914;paint-order:stroke;stroke:#fff;stroke-width:3px}.bar{display:grid;grid-template-columns:70px 1fr;gap:6px;align-items:center;margin:3px 0;break-inside:avoid}.track{display:flex;height:26px;background:repeating-linear-gradient(135deg,#eee 0 5px,#ccc 5px 7px)}.pc{display:flex;flex-direction:column;justify-content:center;padding:0 3px;border-right:2px solid #fff;font-size:11px;overflow:hidden;white-space:nowrap;-webkit-print-color-adjust:exact;print-color-adjust:exact}.leg{display:flex;flex-wrap:wrap;gap:4px 12px}.leg i{display:inline-block;width:11px;height:11px;margin-right:4px;-webkit-print-color-adjust:exact;print-color-adjust:exact}button{font-size:16px;padding:8px 16px;margin-bottom:12px}.warn{color:#b3261e}.pl{white-space:normal;text-align:left!important}.tick{width:14px;height:14px}.wtag{background:#b3261e;color:#fff;padding:0 4px;font-weight:bold;font-size:11px}.pp{display:inline-block;margin-right:12px}.rest{display:inline-block;border:1px solid #999;padding:1px 6px;margin:2px}details{display:block}.plans{display:grid;grid-template-columns:1fr 1fr;gap:10px}.plan{border:1px solid #ddd;padding:6px;break-inside:avoid}.plan h4{margin:0 0 4px}details>summary{list-style:none}@media print{button{display:none}body{margin:0}}`;
  return `<!DOCTYPE html><html lang="de-CH"><head><meta charset="utf-8"><title>Täferausmass ${esc(P.name)}</title><style>${css}</style></head><body><button onclick="print()">Drucken / als PDF speichern</button><h1>Täferausmass: ${esc(P.name)}</h1><p class="u">Stand ${esc(new Date().toLocaleDateString('de-CH'))}${P.nr?' · Projekt-Nr. '+esc(P.nr):''}${P.kom?' · Kommission '+esc(P.kom):''}${messTxt()?' · '+esc(messTxt()):''}</p>${resHTML(R)}<h2>Zeichnungen</h2><div class="dws">${draws}</div>${cutHTML(R)}</body></html>`}
const messTxt=()=>P.messVon||P.messAm?'Massaufnahme: '+[P.messVon,P.messAm?P.messAm.split('-').reverse().join('.'):''].filter(Boolean).join(', '):'';
function csv(){const R=last;const q=v=>'"'+String(v).replace(/"/g,'""')+'"';let o=['Material;Brett;Brettlänge mm;Zuschnitt mm (Position);Rest mm'];
  for(const{mr,boards}of cutData(R))for(const b of boards)o.push([q(mr.m.name),b.no,b.cap,q(b.it.map(p=>p.len+(p.w?' Breite '+p.w:'')+' ('+p.lbl+(p.note?', '+p.note:'')+')').join(' | ')),b.rest].join(';'));
  return '﻿'+o.join('\r\n')}
function orderTxt(){const R=last;let t=`Täferausmass ${P.name}\n`+(P.nr?`Projekt-Nr. ${P.nr}\n`:'')+(P.kom?`Kommission ${P.kom}\n`:'')+`Netto ${fx(R.tot.net,2)} m², Abrechnung ${fx(R.tot.abr,2)} m²\n`;for(const mr of Object.values(R.mat)){if(!mr.pcs.length)continue;const m=mr.m;const u=matUse(mr);t+=`\n${m.name}\n  Verwendet für: ${u.txt}${u.rooms?' (Räume '+u.rooms+')':''}\n  ${typT(m)}, ${m.holz}, ${behT(m)}, Dicke ${m.dicke} mm, Deckbreite ${m.deck} mm\n  Bestellen:\n`+mr.ord.map(([l,n])=>`    ${n} Stk à ${fm(l*10)} mm`).join('\n')+`\n  Total ${fx(mr.ordLm,1)} lm / ${fx(mr.ordA,2)} m², Verschnitt Optimierung ${fx(mr.waste*100,1)} %\n`}if(R.leistLm)t+=`\nSockelleisten: ${R.leistStk} Stk à ${fx(num(P.g.leistLen),0)} mm (${fx(R.leistLm,1)} lm)\n`;return t}
async function saveFile(filename,data){const c=window.claude;let d=null;try{d=c&&c.use?await c.use('downloads'):null}catch(e){d=null}
  if(d){await d.save({filename,data});return true}
  if(c)return false;
  const blob=data instanceof Blob?data:new Blob([data],{type:/\.json$/.test(filename)?'application/json':/\.csv$/.test(filename)?'text/csv':/\.html$/.test(filename)?'text/html':'application/octet-stream'});
  const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);return true}
async function saveBackup(){const m=$('#bkMsg');const set=t=>{if(m)m.textContent=t};saveLocal();
  const ps={};for(const[k,p]of Object.entries(store.projects))if(!p.sample)ps[k]=p;const n=Object.keys(ps).length;
  if(!n){set('Keine eigenen Projekte zum Sichern.');return}
  const fn='Taeferausmass_Sicherung_'+new Date().toISOString().slice(0,10)+'.json';
  try{const ok=await saveFile(fn,JSON.stringify({app:'taeferausmass',version:1,saved:new Date().toISOString(),projects:ps},null,1));set(ok?n+' Projekt'+(n>1?'e':'')+' gesichert in «'+fn+'».':'Speichern ist in dieser Ansicht nicht möglich.')}
  catch(e){set(DLMSG[e&&e.code]||'Sicherung nicht möglich.')}}
async function loadBackup(file){const set=t=>{const m=$('#bkMsg');if(m)m.textContent=t};
  try{const d=JSON.parse(await file.text());let list=d&&d.projects?Object.values(d.projects):(d&&d.surfaces?[d]:null);
    if(!list||!list.length){set('Diese Datei ist keine Täferausmass-Sicherung.');return}
    let neu=0,alt=0;
    for(let p of list){if(!p||!p.id||!Array.isArray(p.surfaces))continue;p=mig(p);p.sample=false;const ex=store.projects[p.id];
      if(!ex){store.projects[p.id]=p;neu++;Team.merken(p.id)}else{alt++;continue}}
    if(P.sample&&neu){const alt0=P.id;const f=list.find(p=>store.projects[p.id]);if(f){delete store.projects[alt0];P=store.projects[f.id]}}else P=store.projects[P.id]||P;
    const keepUpd=P.upd;saveLocal();P.upd=Math.max(P.upd,keepUpd||0);renderAll();projDlg();
    set('Geladen: '+neu+' neu'+(alt?', '+alt+' schon vorhanden und nicht verändert':'')+'.')}
  catch(e){set('Datei konnte nicht gelesen werden.')}}
document.addEventListener('toggle',e=>{if(e.target.id==='lwDet'){try{e.target.open?localStorage.removeItem('taefer.warnZu'):localStorage.setItem('taefer.warnZu','1')}catch(x){}const u=e.target.querySelector('summary .u');if(u)u.textContent=u.textContent.replace(/Aufklappen|Zuklappen/,e.target.open?'Zuklappen':'Aufklappen')}},true);
document.addEventListener('change',e=>{if(e.target.id==='bkIn'&&e.target.files[0])loadBackup(e.target.files[0])});
async function download(kind){const msg=$('#dlMsg');const fn=((P.nr?P.nr+' ':'')+(P.name||'Taeferausmass')).replace(/[^\wäöüÄÖÜ -]/g,'').trim().replace(/\s+/g,'_');
  try{const ok=await (kind==='html'?saveFile(fn+'_Ausmass.html',report()):saveFile(fn+'_Zuschnitt.csv',csv()));msg.textContent=ok?'Datei gespeichert.':'Herunterladen ist hier nicht verfügbar. Nutze «Bestellliste kopieren».'}catch(e){msg.textContent='Herunterladen abgebrochen oder nicht möglich.'}}
async function copyTxt(el){try{await navigator.clipboard.writeText(orderTxt());el.textContent='Kopiert'}catch(e){$('#dlMsg').textContent='Kopieren nicht möglich.'}}

/* PDF (jsPDF + AutoTable, bei Bedarf geladen) */
let libP=null;
function loadLibs(){if(libP)return libP;const add=src=>new Promise((ok,ko)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>ko(new Error('load'));document.head.appendChild(e)});
  libP=add('vendor/jspdf.umd.min.js').then(()=>add('vendor/jspdf.plugin.autotable.min.js')).then(()=>window.jspdf.jsPDF).catch(e=>{libP=null;throw e});return libP}
async function makePDF(full){const jsPDF=await loadLibs();const R=last;const doc=new jsPDF({unit:'mm',format:'a4'});const kp=num(P.g.kapp);
  const short=sid=>{const x=P.surfaces.find(q=>q.id===sid);return x?(x.raum||x.gesch||x.name):''};
  const head=[P.nr?'Projekt-Nr. '+P.nr:'',P.kom?'Kommission '+P.kom:'',messTxt(),'Stand '+new Date().toLocaleDateString('de-CH')].filter(Boolean).join('   ');
  doc.setFontSize(16);doc.text((full==='order'?'Materialbestellung: ':full?'Täferausmass: ':'Zuschnittliste: ')+(P.name||''),14,16);doc.setFontSize(9);doc.text(head,14,22);let y=28;
  const tbl=(o)=>{doc.autoTable(Object.assign({startY:y,theme:'grid',styles:{fontSize:9,cellPadding:1.6},headStyles:{fillColor:[40,34,26]},margin:{left:14,right:14}},o));y=doc.lastAutoTable.finalY+6};
  const h2=t=>{if(y>265){doc.addPage();y=16}doc.setFontSize(12);doc.text(t,14,y);y+=3};
  {const ks=Object.keys(R.wl||{});if(ks.length){doc.setTextColor(179,38,30);doc.setFontSize(9);doc.text('Achtung, Lagerlänge reicht nicht: '+ks.map(k=>sLab(k)+' braucht '+fm(R.wl[k].need*10)+' mm (wird gestossen)').join('; '),14,y,{maxWidth:182});y+=4+4*Math.ceil(ks.length/2);doc.setTextColor(0)}}
  const orderSec=()=>{if(full!=='order'){doc.addPage();y=16;doc.setFontSize(16);doc.text('Materialbestellung: '+(P.name||''),14,y);doc.setFontSize(9);doc.text(head,14,y+6);y+=14}
    for(const mr of Object.values(R.mat).filter(m=>m.pcs.length)){const u=matUse(mr);tbl({body:[['Material',mr.m.name],['Verwendet für',u.txt+(u.rooms?' (Räume '+u.rooms+')':'')],['Täfertyp',typT(mr.m)||''],['Holzart',mr.m.holz||''],['Behandlung',behT(mr.m)],['Dicke / Deckbreite',fm(num(mr.m.dicke))+' mm / '+fm(num(mr.m.deck))+' mm'],['Bestellen',mr.ord.map(([l,n])=>n+' × '+fm(l*10)+' mm').join('   ')],['Total',mr.ordCnt+' Bretter · '+fx(mr.ordLm,1)+' lm = '+fx(mr.ordA,2)+' m²'+' · Verschnitt Optimierung '+fx(mr.waste*100,1)+' %']],columnStyles:{0:{cellWidth:36,textColor:[100,90,80]},1:{}},didParseCell:d=>{if(d.row.index===0||d.row.index===6)d.cell.styles.fontStyle='bold'}})}
    if(R.leistLm>0){h2('Sockelleisten');tbl({body:[[R.leistStk+' Stk à '+fm(num(P.g.leistLen))+' mm',fx(R.leistLm,1)+' lm']]})}
    };
  if(full==='order'){orderSec();return doc.output('blob')}
  if(full){h2('Flächen nach Geschoss und Raum');const body=[];for(const[k,arr]of rooms()){body.push([{content:k,colSpan:6,styles:{fontStyle:'bold',fillColor:[243,238,230]}}]);for(const s of arr){const r=R.surf[s.id];if(r)body.push([s.name,matOf(s).name,fx(r.A,2),fx(r.opA,2),fx(r.net,2),fx(r.abr,2)])}}
    body.push([{content:'Total',styles:{fontStyle:'bold'}},'',fx(R.tot.A,2),fx(R.tot.opA,2),{content:fx(R.tot.net,2),styles:{fontStyle:'bold'}},fx(R.tot.abr,2)]);
    tbl({head:[['Fläche','Material','Brutto m²','Öffn. m²','Netto m²','Abrechn. m²']],body,columnStyles:{2:{halign:'right'},3:{halign:'right'},4:{halign:'right'},5:{halign:'right'}}});
    orderSec();doc.addPage();y=16}
  const box=(keys)=>({didDrawCell:d=>{if(d.section==='body'&&d.column.index===0&&keys[d.row.index]!==undefined){const k=keys[d.row.index];const x=d.cell.x+d.cell.width/2-2,yy=d.cell.y+d.cell.height/2-2;doc.setDrawColor(0);doc.setLineWidth(0.3);doc.rect(x,yy,4,4);if(isDone(k)){doc.line(x+0.7,yy+2,x+1.7,yy+3.3);doc.line(x+1.7,yy+3.3,x+3.4,yy+0.6)}}}});
  const W=w=>w?' [Breite '+fm(w)+']':'';
  doc.setFontSize(8);doc.text('Längen in mm inkl. Kappzugabe '+fm(kp)+' mm. Gleiche Länge auf einer Fläche = gleiche Pos.-Nr. und Farbe (z.B. 003-W2-P1 = Raum 003, Wand 2, Position 1; P1 = längste). L1, L2 = Leibungen.',14,y,{maxWidth:182});y+=8;
  for(const{mr,boards,byLen,rests}of cutData(R)){
    h2(mr.m.name+'  ('+mr.cnt+' Bretter: '+Object.entries(mr.byLen).sort((a,b)=>b[0]-a[0]).map(([l,n])=>n+' × '+fm(l*10)).join(', ')+')');y+=2;
    if(P.g.saw){doc.setFontSize(10);doc.text('Sägeliste nach Länge',14,y);y+=2;
    tbl(Object.assign({head:[['','Länge','Breite','Stk','Für','Hinweis']],body:byLen.map(e=>['',fm(e.len),e.w?fm(e.w):'',String(e.n),e.gl.map(g=>g.lbl+(g.n>1?' ×'+g.n:'')).join('   '),e.notes.join(', ')]),columnStyles:{0:{cellWidth:8},1:{halign:'right',cellWidth:14,fontStyle:'bold'},2:{halign:'right',cellWidth:14,fontStyle:'bold',textColor:[179,38,30]},3:{halign:'right',cellWidth:10,fontStyle:'bold'},5:{cellWidth:44,fontSize:8}}},box(byLen.map(e=>e.key))));}
    if(rests.length){h2('');doc.setFontSize(10);doc.text('Reste ab '+fm(num(P.g.minRest))+' mm',14,y-3);tbl({body:[[rests.map(r=>r.n+' × '+fm(r.len)).join('   ')]]})}}
  if(y>150){doc.addPage();y=16}else y+=8;doc.setFontSize(12);doc.setTextColor(0);doc.text('Verlegepläne (Position · Länge mm)',14,y);y+=6;
  for(const[k,arr]of rooms())for(const s of arr){const r=R.surf[s.id],cs=cview(R,s);if(!r||!cs||!r.pcs.length)continue;const g=r.g;const sc=Math.min(182/g.B,110/g.H);const need=g.H*sc+16;
    if(y+need>287){doc.addPage();y=16}doc.setFontSize(10);doc.setTextColor(0);doc.text(k+' · '+s.name,14,y);y+=3;y+=planPDF(doc,cs,r,14,y,182,110)+2;if(r.grps&&r.grps.length){doc.setFontSize(8);doc.setTextColor(0);let gx=14;for(const g of r.grps){const t=g.n+' Stk. '+g.g+' '+fm(g.len)+' mm'+(g.w?' Breite '+fm(g.w):'');const tw=doc.getTextWidth(t)+8;if(gx+tw>196){gx=14;y+=4.5}doc.setFillColor(...gRGB(g.ci));doc.setDrawColor(90,64,32);doc.setLineWidth(0.2);doc.rect(gx,y-2.8,3.2,3.2,'FD');doc.text(t,gx+4.2,y);gx+=tw}y+=5}
    const bs=mergeB(planBoards(R,s.id)),pre=scode(cs,R.C.surfaces)+'-';if(bs.length)tbl(Object.assign({head:[['','Anzahl','Lagerlänge','Für diese Fläche','Mitschneiden für andere Fläche','Rest']],body:bs.map(b=>{const own=b.it.filter(p=>p.sid===s.id),oth=b.it.filter(p=>p.sid!==s.id);return ['',String(b.no),fm(b.cap),gIt(own).map(({p,n})=>n+' Stk. '+p.grp+' '+fm(p.len)+' mm'+(p.w?' [Breite '+fm(p.w)+']':'')).join('\n'),gIt(oth).map(({p,n})=>n+' Stk. '+fm(p.len)+' mm'+(p.w?' [Breite '+fm(p.w)+']':'')+'  für  '+sLab(p.sid)+' '+p.grp).join('\n'),fm(b.rest)]}),styles:{fontSize:8,cellPadding:1.2},columnStyles:{0:{cellWidth:7},1:{halign:'right',cellWidth:20,fontStyle:'bold'},2:{halign:'right',cellWidth:18},4:{cellWidth:58,fillColor:[255,243,205]},5:{halign:'right',cellWidth:13}}},box(bs.map(b=>b.key))))}
  return doc.output('blob')}
const DLMSG={declined:'Abgebrochen.',host_unavailable:'Diese App kann keine Dateien speichern. Bitte das Programm im Browser oder am Computer öffnen.',rate_limited:'Bitte kurz warten und nochmals tippen.'};
async function savePDF(full,el){const msg=el.closest('.box,section')?.querySelector('.pdfmsg')||$('#dlMsg');const set=t=>{if(msg)msg.textContent=t};const old=el.textContent;el.disabled=true;el.textContent='PDF wird erstellt …';
  try{let blob;try{blob=await makePDF(full)}catch(e){set('PDF konnte nicht erstellt werden (Internetverbindung?).');return}
    const fn=((P.nr?P.nr+' ':'')+(P.name||'Taefer')).replace(/[^\wäöüÄÖÜ -]/g,'').trim().replace(/\s+/g,'_')+(full==='order'?'_Materialbestellung.pdf':full?'_Ausmass.pdf':'_Zuschnitt.pdf');
    const ok=await saveFile(fn,blob);set(ok?'PDF gespeichert. Öffnen und drucken.':'Speichern ist in dieser Ansicht nicht möglich. Bitte das Programm über claude.ai im Browser öffnen.')}
  catch(e){set(DLMSG[e&&e.code]||'Speichern nicht möglich ('+(e&&e.code||'Fehler')+').')}finally{el.disabled=false;el.textContent=old}}

/* Excel (ExcelJS, bei Bedarf geladen) */
let xlP=null;
function loadXL(){if(xlP)return xlP;xlP=new Promise((ok,ko)=>{const e=document.createElement('script');e.src='vendor/exceljs.min.js';e.onload=()=>ok(window.ExcelJS);e.onerror=()=>{xlP=null;ko(new Error('load'))};document.head.appendChild(e)});return xlP}
async function makeXLS(){const EJ=await loadXL();const R=last,r2=v=>Math.round(v*100)/100;const BR='FF7A3B2E',LN={style:'thin',color:{argb:'FF9C7B70'}},BX={top:LN,left:LN,bottom:LN,right:LN},ALT='FFF5ECE8';
  const wb=new EJ.Workbook();const ft=[(P.nr||''),(P.name||'')].filter(Boolean).join(' ').replace(/&/g,'&&');
  const ws=wb.addWorksheet('Materialliste',{pageSetup:{paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:0.5,right:0.4,top:0.5,bottom:0.7,header:0.3,footer:0.3}},headerFooter:{oddFooter:'&L&8'+ft+'&R&8Seite &P / &N'},views:[{showGridLines:false}]});
  const mats=Object.values(last.mat).filter(m=>m.pcs.length).map(x=>x.m),cw=(f,mn)=>Math.min(34,Math.max(mn,...mats.map(m=>String(f(m)||'').length*1.05+2)));
  ws.columns=[5,cw(typT,14),cw(m=>m.holz,14),cw(behT,14),8,10,9,7,12].map(w=>({width:w}));
  const F=(o={})=>Object.assign({name:'Arial',size:10,color:{argb:BR}},o);
  const set=(addr,v,o={})=>{const c=ws.getCell(addr);c.value=v;c.font=F(o.font);if(o.al)c.alignment=o.al;if(o.b)c.border=o.b;if(o.fmt)c.numFmt=o.fmt;if(o.fill)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:o.fill}};return c};
  set('A1','Materialliste',{font:{size:16}});ws.getRow(1).height=24;
  if(store.logo&&store.logo.d){try{const id=wb.addImage({base64:store.logo.d,extension:'png'});const h=70,w=Math.min(190,h*store.logo.w/store.logo.h);ws.addImage(id,{tl:{col:9-w/64,row:0},ext:{width:w,height:h}})}catch(e){}}
  set('A6','Bestellung/Offerte',{font:{size:9}});
  const ul={bottom:LN};const kv=(r,l1,v1,l2,v2)=>{ws.mergeCells(`A${r}:B${r}`);set('A'+r,l1,{font:{size:9}});ws.mergeCells(`C${r}:D${r}`);set('C'+r,v1,{font:{size:9},b:ul,al:{horizontal:'center'}});ws.getCell('D'+r).border=ul;if(!l2)return;ws.mergeCells(`E${r}:F${r}`);set('E'+r,l2,{font:{size:9}});ws.mergeCells(`G${r}:I${r}`);set('G'+r,v2,{font:{size:9},b:ul,al:{horizontal:'center'}});ws.getCell('H'+r).border=ul;ws.getCell('I'+r).border=ul};
  kv(7,'Projekt',P.name||'','Projekt-Nr.',P.nr||'');kv(8,'Projektleiter',P.pl||'','Datum',new Date().toLocaleDateString('de-CH'));kv(9,'Kommission',P.kom||'','','');
  let r=11,nr=0;const HD=['Nr.','Täfertyp','Holzart','Behandlung','Dicke (mm)','Deckbreite (mm)','Länge (m)','Stk.','Gesamt (m²)'];
  const table=(title,rows,totLabel,tot,totFmt)=>{ws.mergeCells(`A${r}:I${r}`);set('A'+r,title,{font:{bold:true,size:10}});r++;
    const hr=ws.getRow(r);HD.forEach((t,k)=>{const c=hr.getCell(k+1);c.value=t;c.font=F({size:9});c.border=BX;c.alignment={horizontal:k===1||k===2?'center':'center',vertical:'top',wrapText:true}});hr.height=30;r++;
    rows.forEach((v,ix)=>{const row=ws.getRow(r);v.forEach((x,k)=>{const c=row.getCell(k+1);c.value=x;c.font=F({size:9});c.border=BX;c.alignment={vertical:'middle',wrapText:k>=1&&k<=3,horizontal:k>=1&&k<=3?'left':'center'};if(ix%2)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:ALT}};if(k===6)c.numFmt='0.00';if(k===8)c.numFmt='0.00'});row.height=Math.max(17,13*Math.max(...[1,2,3].map(k=>Math.ceil(String(v[k]||'').length*1.05/(ws.getColumn(k+1).width-1))))+4);r++});
    ws.mergeCells(`E${r}:H${r}`);set('E'+r,totLabel,{font:{bold:true,size:8},al:{horizontal:'right',vertical:'middle'}});set('I'+r,tot,{font:{bold:true,size:11},b:BX,fmt:totFmt,al:{horizontal:'right'}});ws.getRow(r).height=20;r+=3};
  for(const mr of Object.values(R.mat).filter(m=>m.pcs.length)){const m=mr.m,dk=num(m.deck);
    const rows=mr.ord.map(([l,n])=>{const L=l/100;return [++nr,typT(m)||'',m.holz||'',behT(m)||'',num(m.dicke),dk,r2(L),n,r2(n*L*dk/1000)]});
    table(m.name,rows,'Total '+m.name+' ('+fx(mr.ordLm,1)+' lm, '+mr.ordCnt+' Stk.)',r2(mr.ordA),'0.00 "m²"')}
  if(R.leistLm>0)table('Sockelleisten',[[++nr,'Sockelleiste','','',null,null,r2(num(P.g.leistLen)/1000),R.leistStk,null]],'Total Sockelleisten',r2(R.leistLm),'0.0 "lm"');
  const buf=await wb.xlsx.writeBuffer();return new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
/* ===== IFC-Import ===== */
function stepStr(s){return s.replace(/\\X2\\([0-9A-F]+)\\X0\\/gi,(m,h)=>{let o='';for(let i=0;i+3<h.length;i+=4)o+=String.fromCharCode(parseInt(h.substr(i,4),16));return o}).replace(/\\S\\(.)/g,(m,c)=>String.fromCharCode(c.charCodeAt(0)+128)).replace(/\\X\\([0-9A-F]{2})/gi,(m,h)=>String.fromCharCode(parseInt(h,16)))}
function stepArgs(s){let i=0;const n=s.length;
  const ws=()=>{while(i<n&&(s[i]===' '||s[i]==='\n'||s[i]==='\r'||s[i]==='\t'))i++};
  const rNum=/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/y,rId=/[A-Z0-9_]+/y,rRef=/#(\d+)/y;
  const val=()=>{ws();const c=s[i];
    if(c==='('){i++;const L=[];ws();if(s[i]===')'){i++;return L}for(;;){L.push(val());ws();if(s[i]===','){i++;continue}if(s[i]===')')i++;return L}}
    if(c==="'"){let j=i+1,o='';for(;j<n;){if(s[j]==="'"){if(s[j+1]==="'"){o+="'";j+=2;continue}break}o+=s[j++]}i=j+1;return stepStr(o)}
    if(c==='#'){rRef.lastIndex=i;const m=rRef.exec(s);i=rRef.lastIndex;return {r:+m[1]}}
    if(c==='$'||c==='*'){i++;return null}
    if(c==='.'&&/[A-Z_]/i.test(s[i+1]||'')){const j=s.indexOf('.',i+1);const v=s.slice(i,j+1);i=j+1;return v}
    rNum.lastIndex=i;let m=rNum.exec(s);if(m&&m.index===i){i=rNum.lastIndex;return parseFloat(m[0])}
    rId.lastIndex=i;m=rId.exec(s);if(m&&m.index===i){i=rId.lastIndex;ws();if(s[i]==='('){const v=val();return {f:m[0],v}}return m[0]}
    i++;return null};
  const L=[];ws();if(i>=n)return L;for(;;){L.push(val());ws();if(s[i]===','){i++;continue}break}return L}
function parseIFC(txt){
  const raw=new Map(),re=/#(\d+)\s*=\s*([A-Z0-9_]+)\s*\(([\s\S]*?)\)\s*;(?=\s*(?:#\d+\s*=|ENDSEC))/g;let m;
  while((m=re.exec(txt)))raw.set(+m[1],{t:m[2],s:m[3]});
  const cache=new Map();const E=id=>{if(id&&typeof id==='object')id=id.r;const r=raw.get(id);if(!r)return null;let e=cache.get(id);if(!e){e={id,t:r.t,a:stepArgs(r.s)};cache.set(id,e)}return e};
  const ofType=re2=>{const o=[];for(const[id,r]of raw)if(re2.test(r.t))o.push(id);return o};
  /* Einheit */
  let sc=1;for(const id of ofType(/^IFCSIUNIT$/)){const a=E(id).a;if(a[1]==='.LENGTHUNIT.'){sc=a[2]==='.MILLI.'?0.001:a[2]==='.CENTI.'?0.01:a[2]==='.DECI.'?0.1:1}}
  /* Vektoren */
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
    crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return mul(a,1/l)};
  const p3=r=>{const e=E(r);const c=(e&&e.a[0])||[];return [c[0]||0,c[1]||0,c[2]||0]};
  const d3=(r,def)=>{const e=r&&E(r);if(!e)return def;const c=e.a[0]||[];return nrm([c[0]||0,c[1]||0,c[2]||0])};
  const I={o:[0,0,0],x:[1,0,0],y:[0,1,0],z:[0,0,1]};
  const ap3=r=>{const e=r&&E(r);if(!e)return I;if(e.t==='IFCAXIS2PLACEMENT2D'){const o=p3(e.a[0]);const x=d3(e.a[1],[1,0,0]);return {o,x,y:crs([0,0,1],x),z:[0,0,1]}}
    const o=p3(e.a[0]),z=d3(e.a[1],[0,0,1]);let x=d3(e.a[2],Math.abs(z[0])>0.9?[0,1,0]:[1,0,0]);x=nrm(sub(x,mul(z,dot(x,z))));return {o,x,y:crs(z,x),z}};
  const app=(T,p)=>add(T.o,add(mul(T.x,p[0]),add(mul(T.y,p[1]),mul(T.z,p[2]))));
  const comp=(A,B)=>({o:app(A,B.o),x:add(mul(A.x,B.x[0]),add(mul(A.y,B.x[1]),mul(A.z,B.x[2]))),y:add(mul(A.x,B.y[0]),add(mul(A.y,B.y[1]),mul(A.z,B.y[2]))),z:add(mul(A.x,B.z[0]),add(mul(A.y,B.z[1]),mul(A.z,B.z[2])))});
  const pc=new Map();const plc=r=>{if(!r)return I;const id=r.r;if(pc.has(id))return pc.get(id);const e=E(r);let T=I;if(e&&e.t==='IFCLOCALPLACEMENT')T=comp(plc(e.a[0]),ap3(e.a[1]));pc.set(id,T);return T};
  /* Geometrie -> Flächen (Ringe in lokalen Koordinaten) */
  const ptsOf=r=>{const e=E(r);if(!e)return[];if(e.t==='IFCPOLYLINE')return (e.a[0]||[]).map(p3);if(e.t==='IFCINDEXEDPOLYCURVE'){const pl=E(e.a[0]);return ((pl&&pl.a[0])||[]).map(c=>[c[0]||0,c[1]||0,c[2]||0])}return []};
  const ring2=(pts)=>{if(pts.length>1&&len(sub(pts[0],pts.at(-1)))<1e-9)pts=pts.slice(0,-1);return pts};
  const geomOf=(r,T,depth=0)=>{const e=E(r);if(!e||depth>6)return [];const F=[];
    if(e.t==='IFCPOLYGONALFACESET'){const C=(E(e.a[0])||{a:[[]]}).a[0]||[];const P=C.map(c=>app(T,[c[0]||0,c[1]||0,c[2]||0]));
      for(const fr of e.a[2]||[]){const f=E(fr);if(!f)continue;const rs=[(f.a[0]||[]).map(k=>P[k-1])];if(f.t==='IFCINDEXEDPOLYGONALFACEWITHVOIDS')for(const h of f.a[1]||[])rs.push(h.map(k=>P[k-1]));F.push(rs.filter(x=>x.every(Boolean)))}}
    else if(e.t==='IFCTRIANGULATEDFACESET'){const C=(E(e.a[0])||{a:[[]]}).a[0]||[];const P=C.map(c=>app(T,[c[0]||0,c[1]||0,c[2]||0]));for(const t of e.a[3]||[])F.push([t.map(k=>P[k-1])].filter(x=>x.every(Boolean)))}
    else if(e.t==='IFCFACETEDBREP'||e.t==='IFCFACETEDBREPWITHVOIDS'){const sh=E(e.a[0]);for(const fr of (sh&&sh.a[0])||[]){const f=E(fr);if(!f)continue;const rs=[];for(const br of f.a[0]||[]){const b=E(br);const lp=b&&E(b.a[0]);if(!lp||lp.t!=='IFCPOLYLOOP')continue;const ring=(lp.a[0]||[]).map(p=>app(T,p3(p)));if(b.t==='IFCFACEOUTERBOUND')rs.unshift(ring);else rs.push(ring)}if(rs.length)F.push(rs)}}
    else if(e.t==='IFCEXTRUDEDAREASOLID'){const pr=E(e.a[0]);if(!pr)return F;const Tp=comp(T,ap3(e.a[1]));let rs=[];
      if(pr.t==='IFCRECTANGLEPROFILEDEF'){const T2=ap3(pr.a[2]),x=(pr.a[3]||0)/2,y=(pr.a[4]||0)/2;rs=[[[-x,-y,0],[x,-y,0],[x,y,0],[-x,y,0]].map(p=>app(T2,p))]}
      else if(pr.t==='IFCARBITRARYCLOSEDPROFILEDEF')rs=[ring2(ptsOf(pr.a[2]))];
      else if(pr.t==='IFCARBITRARYPROFILEDEFWITHVOIDS')rs=[ring2(ptsOf(pr.a[2])),...(pr.a[3]||[]).map(c=>ring2(ptsOf(c)))];
      rs=rs.filter(x=>x.length>2).map(x=>x.map(p=>[p[0],p[1],p[2]||0]));if(!rs.length)return F;
      const dir=d3(e.a[2],[0,0,1]),dp=e.a[3]||0;const dl=[dir[0]*dp,dir[1]*dp,dir[2]*dp];
      F.push(rs.map(x=>x.map(p=>app(Tp,p))));F.push(rs.map(x=>x.map(p=>app(Tp,add(p,dl)))))}
    else if(e.t==='IFCBOOLEANCLIPPINGRESULT'||e.t==='IFCBOOLEANRESULT')F.push(...geomOf(e.a[1],T,depth+1));
    else if(e.t==='IFCMAPPEDITEM'){const map=E(e.a[0]),tg=E(e.a[1]);if(!map)return F;let Tm=comp(T,ap3(map.a[0]));if(tg){const o=p3(tg.a[2]),x=d3(tg.a[0],[1,0,0]),y=d3(tg.a[1],[0,1,0]),z=tg.a[4]?d3(tg.a[4],[0,0,1]):crs(x,y);Tm=comp(comp(T,{o,x,y,z}),ap3(map.a[0]))}
      const rep=E(map.a[1]);for(const it of (rep&&rep.a[3])||[])F.push(...geomOf(it,Tm,depth+1))}
    return F};
  /* Material und Geschoss */
  const matName=(r,d=0)=>{const e=E(r);if(!e||d>5)return '';if(e.t==='IFCMATERIAL')return e.a[0]||'';
    for(const v of e.a.flat(3))if(v&&typeof v==='object'&&v.r){const n=matName(v,d+1);if(n)return n}return ''};
  const matOfEl=new Map(),stOf=new Map();
  for(const id of ofType(/^IFCRELASSOCIATESMATERIAL$/)){const a=E(id).a;const n=matName(a[5]);for(const o of a[4]||[])if(o&&o.r&&!matOfEl.has(o.r))matOfEl.set(o.r,n)}
  for(const id of ofType(/^IFCRELCONTAINEDINSPATIALSTRUCTURE$/)){const a=E(id).a;const st=E(a[5]);const n=st?(st.a[2]||''):'';for(const o of a[4]||[])if(o&&o.r)stOf.set(o.r,n)}
  for(const id of ofType(/^IFCRELAGGREGATES$/)){const a=E(id).a;const par=a[4]&&a[4].r;for(const o of a[5]||[])if(o&&o.r){if(!stOf.has(o.r)&&stOf.has(par))stOf.set(o.r,stOf.get(par));if(!matOfEl.has(o.r)&&matOfEl.has(par))matOfEl.set(o.r,matOfEl.get(par))}}
  /* Elemente */
  const els=[];let skipped=0;
  for(const id of ofType(/^(IFCPLATE|IFCPLATESTANDARDCASE|IFCCOVERING|IFCBUILDINGELEMENTPART|IFCBUILDINGELEMENTPROXY)$/)){const e=E(id),a=e.a;const T=plc(a[5]);const sh=E(a[6]);if(!sh){skipped++;continue}
    const reps=(sh.a[2]||[]).map(E).filter(Boolean);const rep=reps.find(x=>x.a[1]==='Body')||reps[0];if(!rep){skipped++;continue}
    const faces=[];for(const it of rep.a[3]||[])faces.push(...geomOf(it,T));
    const all=faces.flat(2);if(all.length<3){skipped++;continue}
    /* Hauptebene: koplanare Flächen gruppieren, grösste Gruppe */
    const grp=[];for(const f of faces){const o=f[0];if(!o||o.length<3)continue;let s=[0,0,0];for(let i=0;i<o.length;i++)s=add(s,crs(o[i],o[(i+1)%o.length]));const A0=len(s)/2;if(A0<1e-9)continue;const nn=mul(s,1/(2*A0));let A=A0;for(const h of f.slice(1)){let t=[0,0,0];for(let i=0;i<h.length;i++)t=add(t,crs(h[i],h[(i+1)%h.length]));A-=len(t)/2}const off=dot(nn,o[0]);
      let g=grp.find(g=>Math.abs(Math.abs(dot(g.n,nn))-1)<2e-3&&Math.abs(dot(g.n,nn)*off-g.off)<0.002/sc);if(!g){g={n:nn,off,A:0,f:[]};grp.push(g)}g.A+=A;g.f.push(f)}
    if(!grp.length){skipped++;continue}grp.sort((p,q)=>q.A-p.A);const G=grp[0];
    const ds=all.map(p=>dot(G.n,p));const thick=(Math.max(...ds)-Math.min(...ds))*sc;const Am=G.A*sc*sc;
    if(thick>0.08||Am<0.02){skipped++;continue}
    let c=[0,0,0];for(const p of all)c=add(c,p);c=mul(c,sc/all.length);
    els.push({id,name:a[2]||'',mat:matOfEl.get(id)||a[2]||'Ohne Material',st:stOf.get(id)||'',n:G.n,c,thick,A:Am,f:G.f.map(f=>f.map(r=>r.map(p=>mul(p,sc))))})}
  if(!els.length)return {groups:[],skipped,count:0};
  let BC=[0,0,0];for(const x of els)BC=add(BC,x.c);BC=mul(BC,1/els.length);
  /* Normalen nach aussen, Art */
  for(const x of els){let n=x.n;if(Math.abs(n[2])<0.35){n=nrm([n[0],n[1],0]);if(dot(n,sub(x.c,BC))<0)n=mul(n,-1);x.kind='wand'}else{if(n[2]<0)n=mul(n,-1);x.kind='decke'}x.n=n;x.off=dot(n,x.c)}
  /* Gruppieren: gleiche Art, Material, Ebene */
  const planes=[];for(const x of els){let p=planes.find(p=>p.kind===x.kind&&p.mat===x.mat&&dot(p.n,x.n)>0.9995&&Math.abs(p.off-x.off)<0.015);if(!p){p={kind:x.kind,mat:x.mat,n:x.n,off:x.off,els:[]};planes.push(p)}p.els.push(x)}
  for(const p of planes){let c=[0,0,0];for(const x of p.els)c=add(c,x.c);p.c=mul(c,1/p.els.length);p.dc=dot(p.n,sub(p.c,BC))}
  for(const p of planes)for(const q of planes)if(p!==q&&p.kind==='wand'&&q.kind==='wand'&&dot(p.n,q.n)<-0.9995&&Math.abs(p.off+q.off)<0.6){const f=Math.abs(p.dc)<Math.abs(q.dc)?p:q;f.n=mul(f.n,-1);f.off=-f.off;f.dc=-f.dc}
  const groups=[];
  for(const p of planes){const n=p.n;let h,w;if(p.kind==='wand'){h=nrm(crs([0,0,1],n));w=[0,0,1]}else if(Math.abs(n[2])>0.999){h=[1,0,0];w=[0,1,0]}else{h=nrm(crs([0,0,1],n));w=nrm(crs(n,h))}
    const to2=q=>[dot(h,q)*1000,dot(w,q)*1000];
    const items=p.els.map(x=>{const shapes=x.f.map(f=>f.map(r=>r.map(to2)));const ps=shapes.flat(2);return {x,shapes,bb:[Math.min(...ps.map(q=>q[0])),Math.min(...ps.map(q=>q[1])),Math.max(...ps.map(q=>q[0])),Math.max(...ps.map(q=>q[1]))]}});
    /* Zusammenhang über Abstand der Umrisse */
    const par=items.map((_,i)=>i),fd=i=>par[i]===i?i:(par[i]=fd(par[i]));
    for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const a=items[i].bb,b=items[j].bb;if(a[0]<=b[2]+100&&b[0]<=a[2]+100&&a[1]<=b[3]+100&&b[1]<=a[3]+100)par[fd(i)]=fd(j)}
    const cl=new Map();items.forEach((it,i)=>{const k=fd(i);if(!cl.has(k))cl.set(k,[]);cl.get(k).push(it)});
    for(const its of cl.values()){const u0=Math.min(...its.map(t=>t.bb[0])),v0=Math.min(...its.map(t=>t.bb[1]));
      const poly=its.flatMap(t=>t.shapes).map(S=>S.map(r=>r.map(q=>[Math.round(q[0]-u0),Math.round(q[1]-v0)])));
      const B=Math.max(...its.map(t=>t.bb[2]))-u0,H=Math.max(...its.map(t=>t.bb[3]))-v0;
      const st=its.map(t=>t.x.st).find(Boolean)||'';const thick=Math.round(Math.max(...its.map(t=>t.x.thick))*1000);const A=its.reduce((s,t)=>s+t.x.A,0);
      let cc=[0,0,0];for(const t of its)cc=add(cc,t.x.c);cc=mul(cc,1/its.length);
      groups.push({kind:p.kind,mat:p.mat,st,n,off:p.off,B:Math.round(B),H:Math.round(H),poly,thick,A,cnt:its.length,d:dot(n,sub(cc,BC)),u0,u1:u0+B})}}
  /* innen / aussen bei parallelen Ebenen */
  for(const g of groups)if(g.kind==='wand'){const pr=groups.filter(o=>o!==g&&o.kind==='wand'&&dot(o.n,g.n)>0.999&&Math.abs(o.off-g.off)<0.6&&o.u0<g.u1&&g.u0<o.u1);if(pr.length)g.side=pr.every(o=>o.d<g.d)?'aussen':pr.every(o=>o.d>g.d)?'innen':''}
  const cmp=n=>{const a=(Math.atan2(n[0],n[1])*180/Math.PI+360)%360;return ['Nord','Nordost','Ost','Südost','Süd','Südwest','West','Nordwest'][Math.round(a/45)%8]};
  groups.sort((a,b)=>(a.kind>b.kind?-1:a.kind<b.kind?1:0)||a.st.localeCompare(b.st)||(Math.atan2(a.n[0],a.n[1])-Math.atan2(b.n[0],b.n[1]))||b.d-a.d);
  for(const g of groups)g.label=g.kind==='wand'?'Wand '+cmp(g.n)+(g.side?' '+g.side:''):(Math.abs(g.n[2])>0.999?'Decke':'Dachschräge '+cmp([g.n[0],g.n[1],0]));
  const seen={};for(const g of groups){seen[g.label]=(seen[g.label]||0)+1}const k2={};for(const g of groups)if(seen[g.label]>1){k2[g.label]=(k2[g.label]||0)+1;g.label+=' '+k2[g.label]}
  return {groups,skipped,count:els.length}}

function ifcOps(poly,B,H){const st=10,nx=Math.max(1,Math.ceil(B/st)),ny=Math.max(1,Math.ceil(H/st));if(nx*ny>4e6)return [];
  const g=new Uint8Array(nx*ny),tp=new Int32Array(nx).fill(-1);
  for(let i=0;i<nx;i++){const x=(i+0.5)*st;for(const S of poly){const ys=[];for(const r of S)for(let k=0;k<r.length;k++){const a=r[k],b=r[(k+1)%r.length];if((a[0]<=x&&x<b[0])||(b[0]<=x&&x<a[0]))ys.push(a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))}ys.sort((p,q)=>p-q);
    for(let k=0;k+1<ys.length;k+=2){const j0=Math.max(0,Math.round(ys[k]/st)),j1=Math.min(ny,Math.round(ys[k+1]/st));for(let j=j0;j<j1;j++){g[j*nx+i]=1;if(j>tp[i])tp[i]=j}}}}
  const seen=new Uint8Array(nx*ny),ops=[];const vx=[...new Set(poly.flat(2).map(p=>p[0]))],vy=[...new Set(poly.flat(2).map(p=>p[1]))];
  const snap=(v,arr)=>{let b=v,d=16;for(const a of arr){const e=Math.abs(a-v);if(e<d){d=e;b=a}}return b};
  for(let i=1;i<nx-1;i++)for(let j=0;j<tp[i];j++){const k=j*nx+i;if(g[k]||seen[k])continue;
    let ok=true,cnt=0,x0=i,x1=i,y0=j,y1=j;const q=[k];seen[k]=1;
    while(q.length){const c=q.pop(),ci=c%nx,cj=(c-ci)/nx;cnt++;if(ci<x0)x0=ci;if(ci>x1)x1=ci;if(cj<y0)y0=cj;if(cj>y1)y1=cj;if(ci===0||ci===nx-1||cj>=tp[ci])ok=false;
      for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const ni=ci+di,nj=cj+dj;if(ni<0||ni>=nx||nj<0||nj>=ny)continue;const n=nj*nx+ni;if(g[n]||seen[n])continue;if(nj>tp[ni]){ok=false;continue}seen[n]=1;q.push(n)}}
    const w=(x1-x0+1)*st,h=(y1-y0+1)*st;if(!ok||w<200||h<200||cnt<0.9*(x1-x0+1)*(y1-y0+1))continue;
    const X0=snap(x0*st,vx),X1=snap((x1+1)*st,vx),Y0=y0===0?0:snap(y0*st,vy),Y1=snap((y1+1)*st,vy);ops.push({x:Math.round(X0),y:Math.round(Y0),b:Math.round(X1-X0),h:Math.round(Y1-Y0)})}
  ops.sort((a,b)=>a.x-b.x||a.y-b.y);let nf=0,nt=0;
  return ops.map(o=>{const t=o.y<=20?'tuere':'fenster';return {id:uid(),typ:t,name:t==='tuere'?'Türe '+(++nt):'Fenster '+(++nf),x:o.x,y:o.y,b:o.b,h:o.h,leib:0}})}
let ifcPend=null;
async function loadIFC(file){let res;try{res=parseIFC(await file.text())}catch(e){res=null}
  const mats=new Map();if(res)for(const g of res.groups){const m=mats.get(g.mat)||{n:0,cnt:0,thick:g.thick};m.n++;m.cnt+=g.cnt;m.thick=Math.max(m.thick,g.thick);mats.set(g.mat,m)}
  ifcPend=res&&res.groups.length?{res,file:file.name.replace(/\.ifc$/i,'')}:null;
  $('#dlgBox').innerHTML=`<div class="edhead"><h2>IFC laden</h2><button class="btn sm" data-act="close">Schliessen</button></div>`+(!ifcPend?`<p>In dieser Datei wurden keine Schalungs- oder Verkleidungsplatten gefunden. Gesucht werden Platten (IfcPlate, IfcCovering) bis 80 mm Dicke.</p>`:
    `<p>«${esc(file.name)}»: ${res.count} Platten gefunden, daraus ${res.groups.length} Flächen.${res.skipped?` ${res.skipped} andere Bauteile übersprungen.`:''}</p>
    <p class="note">Wähle, welche Materialien du übernehmen willst, und wem sie im Täferausmass entsprechen.</p>
    <div class="ifcm">${[...mats].map(([k,m],i)=>`<div class="prow" style="gap:10px;flex-wrap:wrap"><label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" class="ifcOn" data-i="${i}" checked style="width:24px;min-height:24px"><span><b>${esc(k)}</b><br><span class="u">${m.n} Flächen · ${m.cnt} Platten · ${m.thick} mm</span></span></label><select class="ifcMat" data-i="${i}"><option value="">Neues Material «${esc(k)}»</option>${P.mats.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></div>`).join('')}</div>
    <div class="ifcl" style="margin:10px 0"><span class="u">Flächen: ${res.groups.map(g=>esc(g.label)+' ('+fx(g.A,1)+' m²)').join(', ')}</span></div>
    <div class="addrow"><button class="btn go" data-act="ifcGo">Übernehmen</button></div>
    <p class="note">Wände kommen senkrecht, Decken und Dachschrägen waagrecht. Rechteckige Öffnungen in den Platten werden als Fenster und Türen mit Massen übernommen. Kontrolliere die Flächen nach dem Import.</p>`);
  ifcPend&&(ifcPend.mats=[...mats.keys()]);$('#dlg').classList.add('on')}
function ifcApply(){if(!ifcPend)return;const{res,file,mats}=ifcPend;snapHist();const map={};
  document.querySelectorAll('.ifcOn').forEach(c=>{const i=+c.dataset.i,k=mats[i];if(!c.checked)return;const sel=document.querySelector(`.ifcMat[data-i="${i}"]`);let id=sel&&sel.value;
    if(!id){const g=res.groups.find(g=>g.mat===k);const m=migM(mat({name:k,dicke:g?g.thick:20}));P.mats.push(m);id=m.id}map[k]=id});
  const rm={};let first=null,n=0;
  for(const g of res.groups){const mid=map[g.mat];if(!mid)continue;const f=g.st||'EG';if(!rm[f])rm[f]=nextNr(f);
    const s={id:'s'+uid(),gesch:f,raum:rm[f],rname:'IFC '+file,name:g.label,kind:g.kind,mat:mid,dir:g.kind==='wand'?'v':'h',form:'frei',preset:'frei',poly:g.poly,B:g.B,hL:g.H,hR:g.H,kx:Math.round(g.B/2),kh:g.H,neig:0,ops:[]};if(g.kind==='wand'){s.ops=ifcOps(g.poly,g.B,g.H);for(const o of s.ops)s.poly.push([[[o.x,o.y],[o.x+o.b,o.y],[o.x+o.b,o.y+o.h],[o.x,o.y+o.h]]])}
    P.surfaces.push(s);first=first||s.id;n++}
  ifcPend=null;closeDlg();if(first)P.sel=first;commit();renderAll();location.hash='flaechen'}
document.addEventListener('change',e=>{if(e.target.id==='ifcIn'&&e.target.files[0]){loadIFC(e.target.files[0]);e.target.value=''}});
/* freie Form (aus IFC) */
function freeGeo(sh){const pts=sh.flat(2);if(!pts.length)return null;const xs=[...new Set(pts.map(p=>p[0]))].sort((a,b)=>a-b);const B=Math.max(1,xs.at(-1));const eps=Math.max(1e-4,B*1e-6);
  const cx=(x,vert)=>{const out=[];for(const S of sh){const ys=[];for(const r of S)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];const a0=vert?a[0]:a[1],a1=vert?a[1]:a[0],b0=vert?b[0]:b[1],b1=vert?b[1]:b[0];if((a0<=x&&x<b0)||(b0<=x&&x<a0))ys.push(a1+(b1-a1)*(x-a0)/(b0-a0))}ys.sort((p,q)=>p-q);for(let i=0;i+1<ys.length;i+=2)out.push([ys[i],ys[i+1]])}return out};
  const uni=(iv,gap)=>{iv=iv.filter(v=>v[1]-v[0]>1e-6).sort((p,q)=>p[0]-q[0]);const o=[];for(const v of iv){const l=o[o.length-1];if(l&&v[0]<=l[1]+gap)l[1]=Math.max(l[1],v[1]);else o.push([v[0],v[1]])}return o};
  const maxY=x=>Math.max(0,...cx(x,true).map(v=>v[1]));
  let top=[];for(const x of xs){const l=x<=xs[0]?null:maxY(x-eps),r=x>=B?null:maxY(x+eps);if(l!=null)top.push([x,l]);if(r!=null&&(l==null||Math.abs(r-l)>1e-6))top.push([x,r])}
  if(top[0][0]>0)top.unshift([0,0]);
  top=top.filter((p,i,a)=>{if(i===0||i===a.length-1)return true;const q=a[i-1],r=a[i+1];return Math.abs((p[0]-q[0])*(r[1]-q[1])-(p[1]-q[1])*(r[0]-q[0]))>1e-6*Math.max(1,B)});
  const H=Math.max(1,...top.map(p=>p[1]));let A=0;for(const S of sh){let mx=0,sum=0;for(const r of S){let a=0;for(let i=0;i<r.length;i++){const p=r[i],q=r[(i+1)%r.length];a+=p[0]*q[1]-q[0]*p[1]}a=Math.abs(a)/2;sum+=a;mx=Math.max(mx,a)}A+=2*mx-sum}
  let edge=0;for(let i=1;i<top.length;i++){const[a,b]=top[i-1],[c,d]=top[i];if(Math.abs(d-b)>1e-6)edge+=Math.hypot(c-a,d-b)}
  const samp=(a,b,v)=>{const s=new Set([a+0.05,b-0.05,(a+b)/2]);for(const p of pts){const c=v?p[0]:p[1];if(c>a+0.05&&c<b-0.05)s.add(c)}return [...s]};
  return {B,H,top,A,edge,shapes:sh,
    at:x=>{for(let i=1;i<top.length;i++){const[a,b]=top[i-1],[c,d]=top[i];if(x<=c||i===top.length-1)return c===a?Math.max(b,d):b+(d-b)*Math.min(1,Math.max(0,(x-a)/(c-a)))}return top[0][1]},
    fillV:(x0,x1)=>uni(samp(x0,x1,true).flatMap(x=>cx(x,true)),1),fillH:(y0,y1)=>uni(samp(y0,y1,false).flatMap(y=>cx(y,false)),1)}}
function pickLogo(f){if(!f)return;const rd=new FileReader();rd.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,600/im.width,300/im.height),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);store.logo={d:c.toDataURL('image/png'),w:c.width,h:c.height};saveLocal();renderLive()};im.src=rd.result};rd.readAsDataURL(f)}
async function saveXLS(el){const msg=el.closest('.box,section')?.querySelector('.pdfmsg')||$('#dlMsg');const set=t=>{if(msg)msg.textContent=t};const old=el.textContent;el.disabled=true;el.textContent='Excel wird erstellt …';
  try{let blob;try{blob=await makeXLS()}catch(e){set('Excel konnte nicht erstellt werden (Internetverbindung?).');return}
    const fn=((P.nr?P.nr+' ':'')+(P.name||'Taefer')).replace(/[^\wäöüÄÖÜ -]/g,'').trim().replace(/\s+/g,'_')+'_Materialbestellung.xlsx';
    const ok=await saveFile(fn,blob);set(ok?'Excel-Datei gespeichert.':'Speichern ist in dieser Ansicht nicht möglich. Bitte das Programm über claude.ai im Browser öffnen.')}
  catch(e){set(DLMSG[e&&e.code]||'Speichern nicht möglich ('+(e&&e.code||'Fehler')+').')}finally{el.disabled=false;el.textContent=old}}
