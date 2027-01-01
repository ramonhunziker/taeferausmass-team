/* Verbindung zu Supabase, ohne Zusatzbibliothek */
class ApiFehler extends Error{constructor(art,text){super(text);this.art=art}} // art: netz | anmelden | server
function supabaseApi({url,key}){
  url=url.replace(/\/+$/,'');const LSK='taefer.login';let ses=null;try{ses=JSON.parse(localStorage.getItem(LSK)||'null')}catch(e){}
  const merke=s=>{ses=s;try{s?localStorage.setItem(LSK,JSON.stringify(s)):localStorage.removeItem(LSK)}catch(e){}};
  async function roh(path,opt={},token){let r;const ac=new AbortController(),t=setTimeout(()=>ac.abort(),25000);
    try{r=await fetch(url+path,{...opt,signal:ac.signal,cache:'no-store',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(opt.headers||{})}});
      const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null}catch(e){if(r.ok)throw new ApiFehler('netz','Unerwartete Antwort')}
      if(!r.ok){const f=new ApiFehler(r.status>=500||r.status===429?'netz':r.status===401?'anmelden':'server',(j&&(j.msg||j.message||j.error_description))||'Fehler '+r.status);f.status=r.status;f.code=j&&(j.error_code||j.code);throw f}
      return j}
    catch(e){if(e instanceof ApiFehler)throw e;throw new ApiFehler('netz','Keine Verbindung')}finally{clearTimeout(t)}}
  const ausToken=j=>({access:j.access_token,refresh:j.refresh_token,bis:Date.now()+(j.expires_in||3600)*1000,id:j.user.id,email:j.user.email});
  let erneuert=null;
  const erneuern=()=>erneuert||(erneuert=(async()=>{const wer=ses&&ses.id;try{const j=await roh('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:ses.refresh})});if(ses&&ses.id===wer)merke(ausToken(j))}
    catch(e){if(e.art!=='netz')throw new ApiFehler('anmelden','Bitte neu anmelden');throw e}finally{erneuert=null}})());
  async function mit(path,opt){if(!ses)throw new ApiFehler('anmelden','Nicht angemeldet');if(ses.bis-Date.now()<60000)await erneuern();
    try{return await roh(path,opt,ses.access)}catch(e){if(e.art!=='anmelden'||!ses)throw e;await erneuern();return roh(path,opt,ses.access)}}
  return {
    wer:()=>ses?{id:ses.id,email:ses.email}:null,
    async anmelden(email,pw){merke(ausToken(await roh('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password:pw})})))},
    async registrieren(name,email,pw){const j=await roh('/auth/v1/signup',{method:'POST',body:JSON.stringify({email,password:pw,data:{name}})});if(!j.access_token)return false;merke(ausToken(j));return true},
    async abmelden(){const t=ses&&ses.access;merke(null);if(t)roh('/auth/v1/logout?scope=local',{method:'POST'},t).catch(()=>{})},
    async passwort(pw){await mit('/auth/v1/user',{method:'PUT',body:JSON.stringify({password:pw})})},
    async profil(){const r=await mit('/rest/v1/profile?select=*&id=eq.'+ses.id);return r[0]||null},
    profile:()=>mit('/rest/v1/profile?select=*&order=erstellt'),
    async liste(){const a=[];for(let o=0;;o+=500){const r=await mit(`/rest/v1/projekte?select=id,stand,geloescht&order=id&limit=500&offset=${o}`);a.push(...r);if(r.length<500)return a}},
    holen:ids=>mit('/rest/v1/projekte?select=*&id=in.('+ids.map(encodeURIComponent).join(',')+')'),
    async logo(){const r=await mit('/rest/v1/firma?select=logo');return r[0]?r[0].logo:null},
    rpc:(fn,args)=>mit('/rest/v1/rpc/'+fn,{method:'POST',body:JSON.stringify(args)})
  }}
