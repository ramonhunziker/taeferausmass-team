/* Rechte in der Datenbank, über die echte Schnittstelle geprüft. Vorher test/start.sh */
import test from 'node:test';import assert from 'node:assert/strict';
const U='http://127.0.0.1:4000';const J={'content-type':'application/json'};
const auf=async(n)=>{const r=await(await fetch(U+'/auth/v1/signup',{method:'POST',headers:J,body:JSON.stringify({email:n+Math.random()+'@t.ch',password:'passwort1',data:{name:n}})})).json();return {id:r.user.id,t:r.access_token}};
const get=(w,p)=>fetch(U+'/rest/v1/'+p,{headers:w?{authorization:'Bearer '+w.t}:{}}).then(async r=>({s:r.status,j:await r.json()}));
const req=(w,m,p,b)=>fetch(U+'/rest/v1/'+p,{method:m,headers:{...J,...(w?{authorization:'Bearer '+w.t}:{})},body:JSON.stringify(b)}).then(async r=>({s:r.status,j:await r.json().catch(()=>null)}));
const rpc=(w,f,b)=>req(w,'POST','rpc/'+f,b);const D={surfaces:[],name:'x'};
test('Rechte',async()=>{
  const chef=await auf('Chef'),k=await auf('Kollege'),f=await auf('Fremd');
  assert.deepEqual((await get(chef,'profile?id=eq.'+chef.id)).j.map(p=>[p.rolle,p.aktiv]),[['chef',true]]);
  assert.deepEqual((await get(k,'profile?select=*')).j.map(p=>[p.rolle,p.aktiv]),[['kollege',false]],'sieht nur sich');
  assert.equal((await rpc(chef,'projekt_speichern',{p_id:'a1',p_daten:D,p_version:0})).j.ok,true);
  assert.deepEqual((await get(k,'projekte?select=id')).j,[]);assert.equal((await rpc(k,'projekt_speichern',{p_id:'b',p_daten:D,p_version:0})).s,403);
  assert.notEqual((await get(null,'projekte?select=id')).s,200);assert.notEqual((await rpc(null,'projekt_speichern',{p_id:'b',p_daten:D,p_version:0})).s,200);
  assert.equal((await rpc(k,'mitglied_setzen',{p_id:k.id,p_aktiv:true,p_rolle:'chef'})).s,403);
  assert.equal((await rpc(chef,'mitglied_setzen',{p_id:k.id,p_aktiv:true,p_rolle:'kollege'})).j.ok,true);
  assert.equal((await get(k,'projekte?select=id')).j.length,1);
  assert.equal((await rpc(k,'projekt_speichern',{p_id:'a1',p_daten:{...D,name:'k'},p_version:1})).j.zeile.version,2);
  const v=(await rpc(chef,'projekt_speichern',{p_id:'a1',p_daten:D,p_version:1})).j;assert.equal(v.grund,'version');assert.equal(v.zeile.daten.name,'k');
  // direktes Schreiben an den Funktionen vorbei
  for(const[m,p,b]of[['PATCH','projekte?id=eq.a1',{status:'freigegeben'}],['POST','projekte',{id:'zz',daten:D}],['DELETE','projekte?id=eq.a1',{}],['PATCH','profile?id=eq.'+k.id,{rolle:'chef'}]]){const r=await req(k,m,p,b);assert.ok(r.s>=400,m+p+r.s);}
  for(const[fn,b]of[['projekt_freigeben',{p_id:'a1',p_version:2,p_frei:true}],['projekt_loeschen',{p_id:'a1'}],['firma_logo',{p_logo:{}}]])assert.equal((await rpc(k,fn,b)).s,403,fn);
  assert.equal((await rpc(chef,'projekt_freigeben',{p_id:'a1',p_version:1,p_frei:true})).j.grund,'version','nur was er gesehen hat');
  assert.equal((await rpc(k,'projekt_haken',{p_id:'a1',p_an:['x'],p_aus:[]})).j.ok,false);
  const g=(await rpc(chef,'projekt_freigeben',{p_id:'a1',p_version:2,p_frei:true})).j.zeile;assert.equal(g.freigegeben_von,'Chef');
  for(const w of[k,chef])assert.equal((await rpc(w,'projekt_speichern',{p_id:'a1',p_daten:D,p_version:2})).j.grund,'gesperrt');
  assert.deepEqual((await rpc(k,'projekt_haken',{p_id:'a1',p_an:['x','y'],p_aus:[]})).j.zeile.erledigt,{x:1,y:1});
  assert.deepEqual((await rpc(chef,'projekt_haken',{p_id:'a1',p_an:[],p_aus:['x']})).j.zeile.erledigt,{y:1});
  assert.equal((await rpc(chef,'projekt_haken',{p_id:'a1',p_an:['"><b>'],p_aus:['y']})).s,200);
  assert.notEqual((await rpc(k,'projekt_speichern',{p_id:'"><x',p_daten:D,p_version:0})).s,200,'schlechte Kennung');
  await rpc(chef,'projekt_loeschen',{p_id:'a1'});assert.equal((await rpc(k,'projekt_speichern',{p_id:'a1',p_daten:D,p_version:2})).j.grund,'geloescht');
  await rpc(chef,'mitglied_setzen',{p_id:k.id,p_aktiv:false,p_rolle:'kollege'});assert.deepEqual((await get(k,'projekte?select=id')).j,[]);
  assert.equal((await rpc(chef,'mitglied_setzen',{p_id:chef.id,p_aktiv:false,p_rolle:'kollege'})).s,403);
  // gleichzeitig gespeichert: genau einer gewinnt
  await rpc(chef,'projekt_speichern',{p_id:'c1',p_daten:D,p_version:0});const r=await Promise.all([1,2,3,4,5].map(n=>rpc(chef,'projekt_speichern',{p_id:'c1',p_daten:{...D,name:''+n},p_version:1})));assert.equal(r.filter(x=>x.j.ok).length,1);
});
