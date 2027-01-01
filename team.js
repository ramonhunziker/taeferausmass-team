/* Täferausmass Team: Login, Speichern auf dem Gerät, Abgleich, Freigabe */
const Team=(()=>{
  const cfg=window.TAEFER||{},api=cfg.url?supabaseApi(cfg):demoApi();
  /* M[id]: {base, version, stand, status, von, am, bdone, sent, hang, remote}
     base = letzter gemeinsamer Stand mit dem Server (Text). hang = 'konflikt' | 'frei' wenn jemand entscheiden muss */
  let ich=null,M={},zustand='start',laeuft=false,nochmal=false,letzter=0,geraetFehler=false,timer=0,kv=null,gen=0,spaeter=false;
  const el=s=>document.querySelector(s);
  const istChef=()=>!!ich&&ich.rolle==='chef';
  const meta=()=>P?M[P.id]:null;
  const frei=id=>M[id]?.status==='freigegeben';
  const merkOffen=new WeakMap();
  const offenDaten=id=>{const p=store.projects[id],m=M[id];if(!p||p.sample)return false;if(!m)return true;const c=merkOffen.get(p);if(c&&!(P&&P.id===id)&&c.upd===p.upd&&c.base===m.base)return c.v;
    const v=Merge.canon(Merge.norm(p))!==m.base;merkOffen.set(p,{upd:p.upd,base:m.base,v});return v};
  const offenHaken=id=>{const p=store.projects[id],m=M[id];if(!p||!m||m.status!=='freigegeben')return false;const d=Merge.hakenDiff(m.bdone||{},p.done||{});return d.an.length+d.aus.length>0};
  const wartend=()=>Object.keys(store.projects).filter(id=>offenDaten(id)||offenHaken(id));
  const wann=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleDateString('de-CH')+' '+d.toLocaleTimeString('de-CH',{hour:'2-digit',minute:'2-digit'})};
  const tag=t=>/^\d{4}-\d\d-\d\d$/.test(t||'')?t.split('-').reverse().join('.'):(t||'');

  /* ---- Speicher auf dem Gerät (IndexedDB, pro Login getrennt) ---- */
  function oeffne(uid){return new Promise((ok,ko)=>{const r=indexedDB.open('taefer-team-'+uid,1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)})}
  const warteDB=rq=>new Promise((ok,ko)=>{rq.onsuccess=()=>ok(rq.result);rq.onerror=()=>ko(rq.error)});
  async function laden(){const t=kv.transaction('kv').objectStore('kv');const[ks,vs]=await Promise.all([warteDB(t.getAllKeys()),warteDB(t.getAll())]);ks.forEach((k,i)=>{if(k.startsWith('p:')){const id=k.slice(2);if(vs[i].p.sample)return;store.projects[id]=vs[i].p;if(vs[i].m)M[id]=vs[i].m}else if(k==='profil')ich=vs[i];else if(k==='logo')store.logo=vs[i]})}
  function schreib(k,v){if(!kv||kv.nurSpeicher)return;const fehler=()=>{geraetFehler=true;zeigeStatus()};try{const t=kv.transaction('kv','readwrite');v===undefined?t.objectStore('kv').delete(k):t.objectStore('kv').put(v,k);t.oncomplete=()=>{if(geraetFehler){geraetFehler=false;zeigeStatus()}};t.onerror=t.onabort=fehler}catch(e){fehler()}}
  function merken(id){const p=store.projects[id];if(!p)schreib('p:'+id);else if(!p.sample)schreib('p:'+id,{p:Merge.clone(p),m:M[id]||null})}
  function gespeichert(){merken(P.id);try{localStorage.setItem('taefer.zuletzt.'+api.wer()?.id,P.id)}catch(e){}plan(1500);zeigeStatus()}
  function plan(ms){clearTimeout(timer);timer=setTimeout(abgleich,ms)}

  /* ---- Abgleich ---- */
  const tippt=id=>P&&P.id===id&&!!document.activeElement?.dataset?.b;
  function neuLaden(id){if(P&&P.id===id){hist=[];pre=null;P=store.projects[id];renderAll()}}
  function ausServer(row,lokal,daten){const d=Merge.sauber(daten);const p=mig({...d,id:row.id,unit:d.unit||'mm',sel:lokal&&d.surfaces.some(s=>s.id===lokal.sel)?lokal.sel:d.surfaces[0]?.id,upd:Date.parse(row.geaendert_am)||Date.now(),sample:false,done:{}});if(lokal?.g?.saw)p.g.saw=true;for(const s of p.surfaces){const l=lokal?.surfaces?.find(x=>x.id===s.id);if(l&&l.opSel!=null)s.opSel=l.opSel}return p}
  const statusVon=row=>({status:row.status,von:row.freigegeben_von,am:row.freigegeben_am,stand:row.stand});
  const holeBase=m=>m&&m.base?JSON.parse(m.base):null;
  // Zeile vom Server mit dem Stand auf dem Gerät zusammenbringen. Gibt false zurück, wenn es warten muss.
  function empfangen(row,wahl){const id=row.id,p=store.projects[id],m=M[id];const srv=Merge.norm(Merge.sauber(row.daten)),sc=Merge.canon(srv);
    if(tippt(id)&&!wahl){spaeter=true;return false}
    const setze=(daten,done)=>{const n=ausServer(row,p,daten);n.done=done;store.projects[id]=n;M[id]={...statusVon(row),version:row.version,base:sc,bdone:row.erledigt||{}};merken(id);neuLaden(id)};
    if(!p){setze(srv,{...(row.erledigt||{})});return true}
    if(m&&m.sent===sc)m.base=sc; // mein letztes Speichern kam an, nur die Antwort fehlte
    const mine=Merge.norm(p),geaendert=!m||Merge.canon(mine)!==m.base;
    const done=m&&m.status==='freigegeben'&&row.status==='freigegeben'?Merge.haken(m.bdone||{},p.done||{},row.erledigt||{}):{...(row.erledigt||{})};
    if(geaendert&&row.status==='freigegeben'&&Merge.canon(mine)!==sc){M[id]={...(m||{version:0,base:null}),...statusVon(row),hang:'frei',remote:row,bdone:row.erledigt||{}};merken(id);neuLaden(id);return true}
    const r=Merge.merge3(holeBase(m),mine,srv,wahl);
    if(r.konflikte.length){M[id]={...(m||{version:0,base:null}),...statusVon(row),hang:'konflikt',remote:row};merken(id);zeigeStatus();return true}
    setze(r.daten,done);return true}
  function geloescht(id){const p=store.projects[id],m=M[id];if(!p||tippt(id))return;const ge=offenDaten(id);delete store.projects[id];delete M[id];merken(id);
    if(ge){const n=Merge.clone(p);n.id='p'+uid();n.name+=' (gerettet, Original wurde gelöscht)';n.done={};store.projects[n.id]=n;merken(n.id);if(P.id===id){P=n;neuLaden(n.id)}}
    else if(P.id===id){waehle();neuLaden(P.id);melde('Dieses Projekt wurde gelöscht.')}}
  function waehle(){const ps=Object.values(store.projects).sort((a,b)=>(b.upd||0)-(a.upd||0));P=ps[0]||blank();store.projects[P.id]=P;store.current=P.id}
  async function senden(id){for(let i=0;i<4;i++){const p=store.projects[id],m=M[id];if(!p||p.sample||m?.hang)return;
      if(offenDaten(id)&&m?.status!=='freigegeben'){const d=Merge.norm(p),c=Merge.canon(d);if(m){m.sent=c;merken(id)}
        const r=await api.rpc('projekt_speichern',{p_id:id,p_daten:d,p_version:m?.version||0});
        if(r.ok){M[id]={...statusVon(r.zeile),version:r.zeile.version,base:c,bdone:r.zeile.erledigt||{}};merken(id);if(offenDaten(id))continue;return}
        if(r.grund==='geloescht'){geloescht(id);return}
        if(r.zeile){if(!empfangen(r.zeile))return;continue}
        throw new ApiFehler('server','Speichern nicht möglich')}
      if(offenHaken(id)){const q=Merge.hakenDiff(m.bdone||{},p.done||{});const r=await api.rpc('projekt_haken',{p_id:id,p_an:q.an,p_aus:q.aus});if(r.ok){m.bdone=r.zeile.erledigt||{};if(r.zeile.version===m.version)m.stand=r.zeile.stand;const now=store.projects[id];now.done=Merge.haken(Object.fromEntries([...Object.keys(m.bdone)].map(k=>[k,1])),now.done||{},m.bdone);merken(id)}return}
      return}}
  async function abgleich(){clearTimeout(timer);if(!kv||zustand==='anmelden')return;if(laeuft){nochmal=true;return}laeuft=true;spaeter=false;const g=gen;let fehler=null;
    const raus=()=>{if(g!==gen)throw new ApiFehler('abbruch','')};
    try{const pr=await api.profil();raus();const vorher=ich?.aktiv;ich=pr;schreib('profil',pr);
      if(!pr||!pr.aktiv){zustand='warten';schirm();return}
      if(P.sample&&!P.messVon)P.messVon=pr.name;
      if(!vorher&&el('#schirm').hidden)renderAll();
      const L=await api.liste();raus();
      for(const r of L)if(r.geloescht)geloescht(r.id);
      const ids=L.filter(r=>!r.geloescht&&M[r.id]?.stand!==r.stand).map(r=>r.id);
      for(let i=0;i<ids.length;i+=20){const rows=await api.holen(ids.slice(i,i+20));raus();for(const row of rows)if(!row.geloescht)empfangen(row)}
      for(const id of Object.keys(store.projects)){try{await senden(id)}catch(e){if(e.art==='server')fehler=e;else throw e}raus()}
      if(!abgleich.logo){const l=await api.logo();raus();store.logo=l;schreib('logo',l);abgleich.logo=true}
      zustand=fehler?'fehler':'ok';if(!fehler)letzter=Date.now();
      if(P.sample&&!abgleich.erst&&!tippt(P.id)){const a=Object.values(store.projects).filter(p=>!p.sample);if(a.length){delete store.projects[P.id];waehle();renderAll()}}abgleich.erst=true}
    catch(e){if(e.art==='abbruch')return;if(e.art!=='anmelden')plan(10000);zustand=e.art==='anmelden'?'abgelaufen':e.art==='netz'?'offline':'fehler';if(!(e instanceof ApiFehler))console.error(e)}
    finally{laeuft=false;if(ich?.aktiv&&!el('#schirm').hidden&&['ok','offline','fehler'].includes(zustand)){el('#schirm').hidden=true;renderAll()}if(!ich&&(zustand==='offline'||zustand==='fehler'))schirm();zeigeStatus();if(nochmal){nochmal=false;plan(200)}}}

  /* ---- Anzeige ---- */
  function melde(t){const m=el('#meldung');m.textContent=t;m.classList.add('on');clearTimeout(melde.t);melde.t=setTimeout(()=>m.classList.remove('on'),4500)}
  function zeigeStatus(){if(!P||!kv)return;const m=meta(),w=wartend(),f=frei(P.id);document.body.classList.toggle('gesperrt',f);document.body.classList.toggle('chef',istChef());
    let t;if(geraetFehler)t='⚠ Speichern auf diesem Gerät nicht möglich. Seite nicht schliessen, Speicherplatz prüfen.';
    else if(zustand==='abgelaufen')t='Anmeldung abgelaufen. Alles bleibt auf dem Gerät gespeichert. <button class="btn sm" data-act="t-neuan">Neu anmelden</button>';
    else if(zustand==='offline')t='Ohne Internet. Auf dem Gerät gespeichert'+(w.length?', '+w.length+(w.length>1?' Projekte werden':' Projekt wird')+' später übertragen.':'.');
    else if(zustand==='fehler')t='⚠ Übertragen hat nicht geklappt. Auf dem Gerät gespeichert, wird erneut versucht.';
    else if(w.length)t='Auf dem Gerät gespeichert, wird übertragen …';else t=zustand==='ok'?'✓ Für alle gespeichert':'Wird geladen …';
    el('#save').innerHTML=t;el('#save').className='save z-'+(geraetFehler?'fehler':zustand);
    let b='';if(m?.hang==='konflikt')b='<div class="band rot"><span><b>Zwei haben gleichzeitig geändert.</b> Bitte entscheiden, welche Masse gelten.</span><button class="btn sm go" data-act="t-konflikt">Anschauen</button></div>';
    else if(m?.hang==='frei')b='<div class="band rot"><span><b>Inzwischen freigegeben.</b> Deine Änderungen sind nur auf diesem Gerät und gelten nicht.</span><button class="btn sm" data-act="t-alskopie">Als neues Projekt behalten</button><button class="btn sm del" data-act="t-verwerfen">Meine verwerfen</button></div>';
    else if(f)b=`<div class="band gruen"><span><b>Freigegeben</b> von ${esc(m.von||'')}, ${esc(wann(m.am))}. Masse sind gesperrt.</span>${istChef()?'<button class="btn sm" data-act="t-aufheben">Freigabe aufheben</button>':''}</div>`;
    else b=`<div class="band"><span><b>Noch nicht freigegeben.</b> Bestellen und Zuschneiden geht erst nach der Freigabe.</span>${istChef()?'<button class="btn sm go" data-act="t-pruefen">Kontrollieren und freigeben</button>':''}</div>`;
    const bd=el('#band');if(bd.innerHTML!==b&&bd.dataset.h!==b){bd.innerHTML=b;bd.dataset.h=b}
    for(const x of document.querySelectorAll('[data-b],.resin,.plin'))if(x.disabled!==f)x.disabled=f;
    for(const x of document.querySelectorAll('.tick'))x.disabled=!f||!!m?.hang;
    if(f)el('#undoBtn').disabled=true}
  function dlg(h){el('#dlgBox').innerHTML=h;el('#dlg').classList.add('on')}
  const kopf=t=>`<div class="edhead"><h2>${t}</h2><button class="btn sm" data-act="close">Schliessen</button></div>`;

  function projekte(){const ps=Object.values(store.projects).filter(p=>!p.sample||p.id===P.id).sort((a,b)=>(b.upd||0)-(a.upd||0));
    dlg(kopf('Projekte')+`<div class="addrow" style="margin:0 0 8px"><button class="btn go" data-act="new">+ Neues Projekt</button><button class="btn" data-act="copyP">Aktuelles kopieren</button></div>`+ps.map(p=>{const m=M[p.id],nur=!m;
      return `<div class="prow"><div><b>${esc((p.nr?p.nr+' · ':'')+(p.name||'Ohne Name'))}</b> <span class="marke ${m?.hang?'rot':frei(p.id)?'gruen':''}">${m?.hang?'Entscheid nötig':frei(p.id)?'freigegeben':'offen'}</span><br><span class="u">${p.kom?esc(p.kom)+' · ':''}${(p.surfaces||[]).length} Flächen${p.messVon||p.messAm?' · gemessen '+esc([p.messVon,tag(p.messAm)].filter(Boolean).join(', ')):''}${offenDaten(p.id)?' · noch nicht übertragen':''}${p.id===P.id?' · geöffnet':''}</span></div><button class="btn sm" data-act="open" data-id="${esc(p.id)}">Öffnen</button>${istChef()||nur?`<button class="btn sm del" data-act="delP" data-id="${esc(p.id)}">Löschen</button>`:''}</div>`}).join('')+
      `<h3 style="margin:14px 0 4px">Sicherung</h3><p class="note">Eine Sicherung aus dem bisherigen Täferausmass kannst du hier laden. Schon vorhandene Projekte werden dabei nicht verändert.</p><div class="addrow"><label class="btn sm">Sicherung laden<input type="file" id="bkIn" accept=".json,application/json" hidden></label><button class="btn sm" data-act="backup">Sicherung speichern</button></div><p class="note" id="bkMsg"></p>`)}

  async function pruefen(){if(!await bereit())return;const R=last,w=[];for(const s of P.surfaces)for(const t of opIssues(s))w.push(rlab(s)+' · '+s.name+': '+t);
    dlg(kopf('Kontrollieren und freigeben')+`<p><b>${esc([P.nr,P.name].filter(Boolean).join(' · '))}</b><br><span class="u">${esc(messTxt()||'Massaufnahme: nicht eingetragen')}</span></p>
      <div class="scroll"><table><tr><th>Fläche</th><th>Breite</th><th>Höhe</th><th>Öffn.</th><th>Netto m²</th></tr>${[...rooms()].flatMap(([k,a])=>a.map(s=>{const r=R.surf[s.id];return `<tr><td>${esc(k+' · '+s.name)}</td><td>${r?fm(r.g.B*10):''}</td><td>${r?fm(r.g.H*10):''}</td><td>${(s.ops||[]).length}</td><td>${r?fx(r.net,2):''}</td></tr>`})).join('')}<tr class="sum"><td>Total</td><td></td><td></td><td></td><td>${fx(R.tot.net,2)}</td></tr></table></div>
      ${w.length?`<div class="lw"><b>⚠ Bitte prüfen</b><ul>${w.map(t=>'<li>'+esc(t)+'</li>').join('')}</ul></div>`:''}
      <p class="note">Nach der Freigabe sind die Masse für alle gesperrt, und Bestellung und Zuschnitt können gespeichert werden. Du kannst die Freigabe wieder aufheben.</p><div class="addrow"><button class="btn go" data-act="t-frei" data-id="${esc(P.id)}" data-v="${M[P.id].version}">Freigeben</button></div>`)}
  // vor einer Freigabe muss alles übertragen und aktuell sein
  async function bereit(){document.activeElement?.blur?.();while(laeuft)await new Promise(r=>setTimeout(r,80));await abgleich();while(laeuft)await new Promise(r=>setTimeout(r,80));if(zustand!=='ok'){melde('Dafür braucht es Internet.');return false}if(P.sample||!M[P.id]){melde('Dieses Projekt ist noch leer.');return false}if(meta().hang||offenDaten(P.id)){melde('Zuerst müssen alle Änderungen übertragen sein.');return false}return true}
  async function freigabe(id,version,an){const r=await api.rpc('projekt_freigeben',{p_id:id,p_version:version,p_frei:an});if(r.ok){const m=M[id];Object.assign(m,statusVon(r.zeile),{bdone:r.zeile.erledigt||{}});merken(id);closeDlg();if(P.id===id)renderAll();melde(an?'Freigegeben.':'Freigabe aufgehoben. Masse können wieder geändert werden.')}else if(r.zeile){empfangen(r.zeile);closeDlg();melde('Gerade hat jemand etwas geändert. Bitte nochmals kontrollieren.')}else melde('Das hat nicht geklappt.')}

  const FELD={name:'Projektname',nr:'Projektnummer',kom:'Kommission',pl:'Projektleiter',messVon:'Gemessen von',messAm:'Gemessen am',datum:'Datum'};
  const BES={gesch:'Geschoss',raum:'Raum-Nr.',rname:'Raumname',name:'Bezeichnung',mat:'Material'};
  function kurz(k,v){if(v===undefined||v===null||v==='')return '(leer)';if(k.art==='flaeche'){const g=`${rv(v.B)} × ${rv(Math.max(num(v.hL),v.form==='rect'||v.kind==='decke'||v.kind==='boden'?0:num(v.hR),v.form==='knick'?num(v.kh):0))} mm`;return g+((v.ops||[]).length?'<br>'+v.ops.map(o=>`${esc(o.name||OPT[o.typ])}: ${rv(o.b)} × ${rv(o.h)}, ab links ${rv(o.x)}, ab Boden ${rv(o.y)}`).join('<br>'):'<br>keine Öffnungen')}
    if(k.feld==='mat'){const q=[...P.mats,...(M[P.id].remote.daten.mats||[])].find(x=>x.id===v);return esc(q?q.name:v)}if(k.feld==='lager'&&Array.isArray(v))return esc(v.map(l=>l.l+(l.q?' ('+l.q+' Stk)':'')).join(', '));return esc(typeof v==='object'?JSON.stringify(v):k.feld==='messAm'?tag(v):v)}
  function konflikt(){const m=meta();if(!m?.remote)return;const r=Merge.merge3(holeBase(m),Merge.norm(P),Merge.norm(Merge.sauber(m.remote.daten)));if(!r.konflikte.length){empfangen(m.remote,{});plan(100);return}
    dlg(kopf('Was gilt?')+`<p>Diese Angaben wurden auf zwei Geräten verschieden geändert. Alles andere wurde schon zusammengeführt.</p>`+r.konflikte.map((k,i)=>`<fieldset class="konf"><legend>${esc(k.art==='flaeche'?[k.raum,k.name].filter(Boolean).join(' · '):k.art==='beschriftung'?k.name+': '+BES[k.feld]:k.art==='material'?k.name+': '+k.feld:k.art==='feld'?FELD[k.feld]||k.feld:k.feld)}</legend>
      <label><input type="radio" name="k${i}" value="m" data-k="${esc(k.key)}"><span><b>Meine</b><br>${kurz(k,k.meine)}</span></label><label><input type="radio" name="k${i}" value="t" data-k="${esc(k.key)}"><span><b>Vom anderen Gerät</b><br>${kurz(k,k.andere)}</span></label></fieldset>`).join('')+`<div class="addrow"><button class="btn go" data-act="t-loesen" data-n="${r.konflikte.length}">Übernehmen</button></div><p class="note" id="kMsg"></p>`)}

  async function team(){dlg(kopf('Konto und Team')+`<p><b>${esc(ich?.name||'')}</b> · ${istChef()?'Chef':'Kollege'}</p>${api.demo?'':'<div class="addrow"><button class="btn sm" data-act="t-pw">Passwort ändern</button><button class="btn sm" data-act="t-ab">Abmelden</button></div>'}<p class="note" id="tMsg"></p><div id="tListe"></div>`);if(!istChef())return;
    try{const ps=await api.profile();const L=el('#tListe');if(!L)return;L.innerHTML=`<h3>Kollegen</h3><p class="note">Neue Kollegen öffnen die Adresse dieses Programms und registrieren sich selber. Danach schaltest du sie hier frei.</p>`+ps.map(p=>`<div class="prow"><div><b>${esc(p.name)}</b><br><span class="u">${p.rolle==='chef'?'Chef':'Kollege'} · ${p.aktiv?'freigeschaltet':'wartet oder gesperrt'}</span></div>${p.id===ich.id?'<span class="u">du</span><span></span>':`<button class="btn sm${p.aktiv?' del':' go'}" data-act="t-mit" data-id="${esc(p.id)}" data-a="${p.aktiv?0:1}" data-r="${esc(p.rolle)}">${p.aktiv?'Sperren':'Freischalten'}</button><button class="btn sm" data-act="t-mit" data-id="${esc(p.id)}" data-a="${p.aktiv?1:0}" data-r="${p.rolle==='chef'?'kollege':'chef'}">${p.rolle==='chef'?'Zum Kollegen machen':'Zum Chef machen'}</button>`}</div>`).join('')+`<h3 style="margin-top:14px">Logo</h3><p class="note">Erscheint auf der Excel-Bestellung, für alle gleich.</p><div class="addrow"><label class="btn sm">Logo wählen<input type="file" id="logoIn" accept="image/*" hidden></label>${store.logo?'<button class="btn sm" data-act="t-logoweg">Entfernen</button>':''}</div>`}
    catch(e){const L=el('#tListe');if(L)L.innerHTML='<p class="note">Das Team wird nur mit Internet angezeigt.</p>'}}
  async function logo(l){await api.rpc('firma_logo',{p_logo:l});store.logo=l;schreib('logo',l);melde(l?'Logo gespeichert.':'Logo entfernt.');team()}

  /* ---- Anmelden ---- */
  function schirm(msg='',neu=false){const s=el('#schirm');s.hidden=false;
    if(zustand==='warten'){s.innerHTML=`<div class="box"><h2>Fast geschafft</h2><p>Dein Konto ${ich?'«'+esc(ich.name)+'» ':''}muss noch freigeschaltet werden. Sag kurz Bescheid, dann geht es hier automatisch weiter.</p><div class="addrow"><button class="btn go" data-act="t-nochmal">Nochmals prüfen</button><button class="btn" data-act="t-ab">Abmelden</button></div></div>`;return}
    if(!ich&&api.wer()&&(zustand==='offline'||zustand==='fehler')){s.innerHTML='<div class="box"><h2>Keine Verbindung</h2><p>Beim ersten Mal braucht es auf diesem Gerät Internet. Es wird automatisch weiter versucht.</p><button class="btn go" data-act="t-nochmal">Nochmals versuchen</button></div>';return}
    s.innerHTML=`<form class="box" id="loginF" data-neu="${neu?1:''}"><h1>Täferausmass</h1><h2>${neu?'Neues Konto':'Anmelden'}</h2>${neu?'<label>Vor- und Nachname<input name="name" autocomplete="name" required maxlength="80"></label>':''}<label>E-Mail<input name="email" type="email" autocomplete="username" required></label><label>Passwort${neu?' (mindestens 8 Zeichen)':''}<input name="pw" type="password" autocomplete="${neu?'new':'current'}-password" required ${neu?'minlength="8"':''}></label><p class="warn" id="lMsg">${esc(msg)}</p><button class="btn go" type="submit">${neu?'Konto erstellen':'Anmelden'}</button><button class="btn" type="button" data-act="${neu?'t-login':'t-reg'}">${neu?'Ich habe schon ein Konto':'Neues Konto erstellen'}</button>${neu?'':'<p class="note">Passwort vergessen? Melde dich beim Chef.</p>'}</form>`}
  async function einloggen(f){const d=new FormData(f),neu=!!f.dataset.neu,b=f.querySelector('[type=submit]');b.disabled=true;const alt=api.wer()?.id;
    try{const email=String(d.get('email')).trim(),pw=String(d.get('pw'));if(neu){if(!await api.registrieren(String(d.get('name')).trim(),email,pw)){zustand='anmelden';schirm('Konto erstellt. Bitte zuerst die E-Mail bestätigen und dann anmelden.');return}}else await api.anmelden(email,pw);
      if(alt&&alt===api.wer().id&&kv){zustand='start';el('#schirm').hidden=true;abgleich()}else await oeffnen()}
    catch(e){const m=el('#lMsg');if(m)m.textContent=e.art==='netz'?'Keine Verbindung. Zum Anmelden braucht es Internet.':e.code==='invalid_credentials'||/invalid login/i.test(e.message)?'E-Mail oder Passwort stimmt nicht.':e.code==='user_already_exists'?'Für diese E-Mail gibt es schon ein Konto.':e.code==='email_not_confirmed'?'Diese E-Mail ist noch nicht bestätigt.':e.code==='weak_password'?'Das Passwort ist zu einfach.':'Hat nicht geklappt: '+e.message;if(!(e instanceof ApiFehler))console.error(e)}finally{b.disabled=false}}
  async function oeffnen(){gen++;const wer=api.wer();store={projects:{},current:null,logo:null};M={};ich=null;hist=[];P=null;letzter=0;abgleich.logo=abgleich.erst=false;if(kv)kv.close();kv=null;
    if(!wer){zustand='anmelden';schirm();return}
    try{try{kv=await oeffne(wer.id)}catch(e){if(!api.demo)throw e;kv={nurSpeicher:true,close(){}}}if(!kv.nurSpeicher)await laden()}catch(e){console.error(e);zustand='anmelden';el('#schirm').hidden=false;el('#schirm').innerHTML='<div class="box"><h2>Speicher nicht verfügbar</h2><p>Dieser Browser lässt kein Speichern auf dem Gerät zu (zum Beispiel im privaten Modus). Bitte normal öffnen.</p></div>';return}
    let z=null;try{z=localStorage.getItem('taefer.zuletzt.'+wer.id)}catch(e){}if(z&&store.projects[z])P=store.projects[z];else waehle();
    zustand=ich&&!ich.aktiv?'warten':'start';const leer=!Object.keys(M).length;el('#schirm').hidden=zustand!=='warten'&&!leer;if(zustand==='warten')schirm();else if(leer)el('#schirm').innerHTML='<div class="box"><h2>Wird geladen …</h2></div>';renderAll();zeigeStatus();navigator.storage?.persist?.().catch(()=>{});abgleich()}

  /* ---- Bedienung: Sperre und Team-Knöpfe, vor allen anderen ---- */
  const EXPORT=new Set(['pdfCut','pdfAll','pdfOrd','xlsOrd','dlHtml','dlCsv','copyTxt']);
  const IMMER=new Set(['projects','new','open','close','sel','prevS','nextS','togRoom','togInfo','sawTog','export','opSel','copyP','backup','delP','clrDone','kopfTog']);
  const halt=e=>{e.stopPropagation();e.preventDefault()};
  const T={
    't-pruefen':pruefen,'t-konflikt':konflikt,'t-team':team,'t-nochmal':abgleich,'t-login':()=>schirm(),'t-reg':()=>schirm('',true),'t-neuan':()=>{schirm()},
    't-frei':x=>freigabe(x.dataset.id,+x.dataset.v,true),
    't-aufheben':async x=>{if(!sicher(x,'Wirklich aufheben?'))return;const id=P.id;if(M[id].hang||zustand==='offline'){melde('Dafür braucht es Internet.');return}await freigabe(id,M[id].version,false)},
    't-alskopie':()=>{const m=meta(),n=Merge.clone(P),id=P.id;n.id='p'+uid();n.name+=' (meine Änderungen)';n.done={};store.projects[id]=ausServer(m.remote,P,m.remote.daten);const d=Merge.canon(Merge.norm(Merge.sauber(m.remote.daten)));M[id]={...statusVon(m.remote),version:m.remote.version,base:d,bdone:m.remote.erledigt||{}};store.projects[id].done={...(m.remote.erledigt||{})};merken(id);store.projects[n.id]=n;P=n;hist=[];saveLocal();renderAll()},
    't-verwerfen':x=>{if(!sicher(x,'Wirklich verwerfen?'))return;const m=meta(),id=P.id,row=m.remote;delete store.projects[id];delete M[id];empfangen(row);hist=[];P=store.projects[id];renderAll()},
    't-loesen':x=>{const w={};for(const r of document.querySelectorAll('.konf input:checked'))w[r.dataset.k]=r.value;if(Object.keys(w).length<+x.dataset.n){el('#kMsg').textContent='Bitte bei jeder Angabe etwas wählen.';return}const row=meta().remote;closeDlg();hist=[];empfangen(row,w);renderAll();plan(50)},
    't-mit':async x=>{await api.rpc('mitglied_setzen',{p_id:x.dataset.id,p_aktiv:x.dataset.a==='1',p_rolle:x.dataset.r});await team()},
    't-logoweg':()=>logo(null),
    't-pw':()=>{el('#tMsg').innerHTML='<form id="pwF" class="addrow"><input name="pw" type="password" autocomplete="new-password" minlength="8" required placeholder="Neues Passwort, mindestens 8 Zeichen"><button class="btn sm go">Speichern</button></form>'},
    't-ab':async x=>{const w=wartend().length;if(w&&!sicher(x,w+' Projekt(e) noch nicht übertragen. Trotzdem abmelden?'))return;const wid=api.wer()?.id;closeDlg();gen++;await api.abmelden();if(kv)kv.close();kv=null;if(!w&&wid)indexedDB.deleteDatabase('taefer-team-'+wid);await oeffnen()},
    't-als':async x=>{api.wechseln(x.dataset.v);await oeffnen();vorschau()},
    't-off':()=>{api.offline(!api.istOffline());vorschau();abgleich()},
    'kopfTog':()=>el('.top').classList.toggle('auf')};
  function sicher(x,t){if(x.dataset.ok==='1')return true;x.dataset.ok='1';x.textContent=t;setTimeout(()=>{if(x.isConnected)delete x.dataset.ok},6000);return false}
  function exportOk(){const m=meta();if(frei(P.id)&&!m.hang)return true;melde('Erst nach der Freigabe möglich, damit nichts Ungeprüftes bestellt oder zugeschnitten wird.');return false}
  document.addEventListener('click',e=>{const pk=e.target.closest?.('[data-pk]');if(pk){if(!exportOk())halt(e);return}
    const b=e.target.closest?.('[data-act]');if(!b){const l=e.target.closest?.('label');if(l&&l.querySelector('#ifcIn')&&frei(P.id)){halt(e);melde('Das Projekt ist freigegeben und gesperrt.')}return}const a=b.dataset.act;
    if(T[a]){halt(e);Promise.resolve().then(()=>T[a](b)).catch(f=>{melde(f.art==='netz'?'Dafür braucht es Internet.':f.message||'Hat nicht geklappt.');if(!(f instanceof ApiFehler))console.error(f)});return}
    if(!P)return halt(e);
    if(EXPORT.has(a)||a==='clrDone'){if(!exportOk())halt(e);return}
    if(a==='delP'&&M[b.dataset.id]){halt(e);if(!sicher(b,'Wirklich löschen?'))return;const id=b.dataset.id;api.rpc('projekt_loeschen',{p_id:id}).then(()=>{delete store.projects[id];delete M[id];merken(id);if(P.id===id){waehle();hist=[];renderAll()}projekte()}).catch(f=>melde(f.art==='netz'?'Löschen geht nur mit Internet.':f.message));return}
    if(frei(P.id)&&!IMMER.has(a)){halt(e);melde('Das Projekt ist freigegeben und gesperrt.')}},true);
  document.addEventListener('change',e=>{const t=e.target;if(t.id==='logoIn'&&t.files[0]){e.stopPropagation();const im=new Image(),u=URL.createObjectURL(t.files[0]);im.onload=()=>{const k=Math.min(1,600/im.width,300/im.height),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);logo({d:c.toDataURL('image/png'),w:c.width,h:c.height}).catch(f=>melde(f.message))};im.onerror=()=>melde('Dieses Bild kann nicht gelesen werden.');im.src=u}},true);
  document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='loginF')einloggen(e.target);if(e.target.id==='pwF')api.passwort(new FormData(e.target).get('pw')).then(()=>{el('#tMsg').textContent='Passwort geändert.'}).catch(f=>melde(f.message))});
  document.addEventListener('focusout',()=>{if(spaeter)plan(300)});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')abgleich()});
  addEventListener('online',()=>abgleich());addEventListener('offline',()=>{if(zustand==='ok'){zustand='offline';zeigeStatus()}});
  setInterval(()=>{if(document.visibilityState==='visible'&&zustand!=='anmelden'&&zustand!=='abgelaufen')abgleich()},30000);

  function vorschau(){const v=el('#vorschau');if(!api.demo){v.hidden=true;return}v.hidden=false;const w=api.wer().id,k=(id,t)=>`<button class="btn sm${w===id?' go':''}" data-act="t-als" data-v="${id}">${t}</button>`;v.innerHTML=`<b>Vorschau</b> <span>nur auf diesem Gerät, ansehen als</span> ${k('chef','Chef')}${k('kollege','Kollege')}<button class="btn sm${api.istOffline()?' go':''}" data-act="t-off">${api.istOffline()?'✓ ohne Internet':'ohne Internet testen'}</button>`}
  /* Nur ein Fenster auf einmal, sonst überschreiben sich zwei Fenster auf demselben Gerät */
  async function start(){vorschau();const los=()=>oeffnen();if(!navigator.locks)return los();
    const versuch=()=>navigator.locks.request('taefer-team',{ifAvailable:true},l=>{if(!l){const s=el('#schirm');s.hidden=false;s.innerHTML='<div class="box"><h2>Schon offen</h2><p>Täferausmass ist auf diesem Gerät bereits in einem anderen Fenster offen. Bitte dort weiterarbeiten oder es schliessen.</p><button class="btn go" id="nochmalF">Nochmals versuchen</button></div>';el('#nochmalF').onclick=versuch;return}los();return new Promise(()=>{})}).catch(los);versuch()}
  return {start,gespeichert,merken,projekte,zeigeStatus,abgleich,name:()=>ich?.name||'',_t:{M:()=>M,zustand:()=>zustand,laeuft:()=>laeuft,wartend,api}}})();

/* Status nach jedem Neuzeichnen auffrischen */
{const a=renderAll,l=renderLive,e=renderEditor,m=renderMats;const rl=renderList;renderList=R=>{rl(R);const n=document.querySelector('#list .navadd'),b=document.querySelector('#addbar');if(handy()&&n)b.replaceChildren(n);else b.replaceChildren()};renderAll=()=>{a();Team.zeigeStatus()};renderLive=()=>{l();Team.zeigeStatus()};renderEditor=()=>{e();Team.zeigeStatus()};renderMats=()=>{m();Team.zeigeStatus()}}
let warHandy=handy();addEventListener('resize',()=>{if(handy()!==warHandy){warHandy=handy();if(P)renderAll()}else if(P&&handy())drawBig()});
Team.start();
if('serviceWorker' in navigator&&location.protocol!=='file:'&&!window.TAEFER?.ohneSW){const hatte=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hatte){const b=document.querySelector('#neu');if(b)b.hidden=false}});document.querySelector('#neu button').addEventListener('click',()=>location.reload())}
