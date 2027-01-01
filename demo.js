/* Vorschau ohne Konten: spielt den Server auf diesem Gerät nach, mit den gleichen Regeln wie datenbank/schema.sql */
function demoApi(){
  const K='taefer.vorschau';let d=null,ich='chef';try{d=JSON.parse(localStorage.getItem(K)||'null');ich=localStorage.getItem(K+'.ich')||'chef'}catch(e){}
  const sp=()=>{try{localStorage.setItem(K,JSON.stringify(d));localStorage.setItem(K+'.ich',ich)}catch(e){}};
  if(!d){d={stand:1,logo:null,profile:[{id:'chef',name:'Chef (Beispiel)',rolle:'chef',aktiv:true},{id:'kollege',name:'Kollege (Beispiel)',rolle:'kollege',aktiv:true},{id:'neu',name:'Neuer Kollege (Beispiel)',rolle:'kollege',aktiv:false}],projekte:{}};
    const p=sample();p.id='pbeispiel';p.messVon='Kollege (Beispiel)';p.messAm=today();d.projekte[p.id]={id:p.id,daten:Merge.norm(p),erledigt:{},version:1,stand:1,status:'offen',freigegeben_von:null,freigegeben_am:null,geloescht:false,geaendert_am:new Date().toISOString()}}
  let aus=false;const netz=async()=>{await new Promise(r=>setTimeout(r,60));if(aus)throw new ApiFehler('netz','Keine Verbindung')};
  const me=()=>d.profile.find(p=>p.id===ich),c=Merge.clone,nein=t=>{throw new ApiFehler('server',t)};
  const ok=z=>{z.stand=++d.stand;sp();return {ok:true,zeile:c(z)}};
  const F={
    projekt_speichern({p_id,p_daten,p_version}){const z=d.projekte[p_id];if(!z&&p_version===0){return ok(d.projekte[p_id]={id:p_id,daten:c(p_daten),erledigt:{},version:1,status:'offen',freigegeben_von:null,freigegeben_am:null,geloescht:false,geaendert_am:new Date().toISOString()})}
      if(!z)return {ok:false,grund:'fehlt'};const g=z.geloescht?'geloescht':z.status==='freigegeben'?'gesperrt':z.version!==p_version?'version':'';if(g)return {ok:false,grund:g,zeile:c(z)};z.daten=c(p_daten);z.version++;z.geaendert_am=new Date().toISOString();return ok(z)},
    projekt_freigeben({p_id,p_version,p_frei}){if(me().rolle!=='chef')nein('Nur der Chef kann freigeben');const z=d.projekte[p_id];if(!z)return {ok:false,grund:'fehlt'};if(z.version!==p_version)return {ok:false,grund:'version',zeile:c(z)};z.status=p_frei?'freigegeben':'offen';z.freigegeben_von=p_frei?me().name:null;z.freigegeben_am=p_frei?new Date().toISOString():null;return ok(z)},
    projekt_haken({p_id,p_an,p_aus}){const z=d.projekte[p_id];if(!z||z.status!=='freigegeben')return {ok:false,grund:'nicht_frei'};for(const k of p_aus)delete z.erledigt[k];for(const k of p_an)z.erledigt[k]=1;return ok(z)},
    projekt_loeschen({p_id}){if(me().rolle!=='chef')nein('Nur der Chef kann löschen');d.projekte[p_id].geloescht=true;return ok(d.projekte[p_id])},
    mitglied_setzen({p_id,p_aktiv,p_rolle}){if(me().rolle!=='chef'||p_id===ich)nein('Nicht erlaubt');Object.assign(d.profile.find(p=>p.id===p_id),{aktiv:p_aktiv,rolle:p_rolle});sp();return {ok:true}},
    firma_logo({p_logo}){if(me().rolle!=='chef')nein('Nur der Chef');d.logo=p_logo;sp();return {ok:true}}};
  return {demo:true,wer:()=>({id:ich,email:''}),wechseln(x){ich=x;sp()},offline(v){aus=v},istOffline:()=>aus,
    async abmelden(){},async passwort(){},
    async profil(){await netz();return c(me())},async profile(){await netz();return c(d.profile)},
    async liste(){await netz();return Object.values(d.projekte).map(z=>({id:z.id,stand:z.stand,geloescht:z.geloescht}))},
    async holen(ids){await netz();return ids.map(i=>c(d.projekte[i])).filter(Boolean)},
    async logo(){await netz();return d.logo},
    async rpc(f,a){await netz();return F[f](a)}}}
