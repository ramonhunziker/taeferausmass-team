/* Zusammenführen von Änderungen. Reine Funktionen ohne Bildschirm, getestet in test/merge.test.mjs */
const Merge=(()=>{
  const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
  // gleiche Inhalte ergeben immer den gleichen Text, egal in welcher Reihenfolge die Datenbank die Felder liefert
  const canon=v=>v===undefined?'null':Array.isArray(v)?'['+v.map(canon).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canon(v[k])).join(',')+'}':JSON.stringify(v);
  const gleich=(a,b)=>canon(a)===canon(b);
  // nur was alle betrifft: gewählte Fläche, Häkchen und Anzeige bleiben auf dem Gerät
  function norm(p){const n=clone(p);for(const k of['sel','upd','done','sample'])delete n[k];if(n.g)delete n.g.saw;for(const s of n.surfaces||[])delete s.opSel;return n}
  // Kennungen landen im HTML, darum nur harmlose Zeichen zulassen
  const rein=v=>String(v??'').replace(/[^\w-]/g,'_');
  function sauber(d){const n=clone(d)||{};n.surfaces=(Array.isArray(n.surfaces)?n.surfaces:[]).filter(s=>s&&typeof s==='object');n.mats=(Array.isArray(n.mats)?n.mats:[]).filter(s=>s&&typeof s==='object');if(!n.g||typeof n.g!=='object')n.g={};if(!n.g.leisten)n.g.leisten={};n.id=rein(n.id);
    for(const s of n.surfaces){s.id=rein(s.id);s.mat=rein(s.mat);s.ops=Array.isArray(s.ops)?s.ops:[];for(const o of s.ops)o.id=rein(o.id)}for(const m of n.mats)m.id=rein(m.id);return n}
  const LABEL=['gesch','raum','rname','name','mat'];
  const ohne=(o,ks)=>{const r={...o};for(const k of ks)delete r[k];return r};
  /* base = letzter gemeinsamer Stand, m = meine, t = vom Server.
     wahl: {konfliktschlüssel:'m'|'t'} für schon entschiedene Konflikte.
     Wandmasse werden nie gemischt: entweder alle Masse einer Fläche von mir oder alle vom anderen. */
  function merge3(base,m,t,wahl={}){base=base||{};const konflikte=[];
    const pick=(key,b,x,y,info)=>{if(gleich(x,y)||gleich(b,y))return clone(x);if(gleich(b,x))return clone(y);if(wahl[key])return clone(wahl[key]==='m'?x:y);konflikte.push({key,meine:clone(x),andere:clone(y),...info});return clone(y)};
    const out={};
    for(const k of new Set([...Object.keys(t),...Object.keys(m)])){if(k==='surfaces'||k==='mats'||k==='g')continue;const v=pick('p:'+k,base[k],m[k],t[k],{art:'feld',feld:k});if(v!==undefined)out[k]=v}
    out.g={};for(const k of new Set([...Object.keys(t.g||{}),...Object.keys(m.g||{})])){const v=pick('g:'+k,(base.g||{})[k],(m.g||{})[k],(t.g||{})[k],{art:'einstellung',feld:k});if(v!==undefined)out.g[k]=v}
    const liste=(art,teil)=>{const by=a=>new Map((a||[]).map(x=>[x.id,x]));const B=by(base[art]),M=by(m[art]),T=by(t[art]);const ids=[...T.keys()];
      // meine neuen Einträge hinter ihren Vorgänger setzen
      let vor=null;for(const id of M.keys()){if(!T.has(id)){const i=vor===null?-1:ids.indexOf(vor);ids.splice(vor===null&&ids.length?ids.length:i+1,0,id)}vor=id}
      const r=[];for(const id of ids){const b=B.get(id),x=M.get(id),y=T.get(id);
        if(x&&y)r.push(teil(id,b||{},x,y));
        else if(b){const da=x||y;if(!gleich(da,b))r.push(clone(da))}  // einer hat gelöscht: nur weg, wenn der andere nichts geändert hat
        else r.push(clone(x||y))}
      return r};
    out.surfaces=liste('surfaces',(id,b,x,y)=>{const r=pick('s:'+id,ohne(b,LABEL),ohne(x,LABEL),ohne(y,LABEL),{art:'flaeche',id,name:y.name,raum:[y.gesch,y.raum,y.rname].filter(Boolean).join(' ')});for(const k of LABEL){const v=pick('sl:'+id+':'+k,b[k],x[k],y[k],{art:'beschriftung',feld:k,name:y.name});if(v!==undefined)r[k]=v}return r});
    out.mats=liste('mats',(id,b,x,y)=>{const r={};for(const k of new Set([...Object.keys(y),...Object.keys(x)])){const v=pick('m:'+id+':'+k,b[k],x[k],y[k],{art:'material',feld:k,name:y.name});if(v!==undefined)r[k]=v}return r});
    // ein Material bleibt, solange eine Fläche es braucht
    for(const s of out.surfaces)if(s.mat&&!out.mats.some(x=>x.id===s.mat)){const q=[...(m.mats||[]),...(t.mats||[]),...(base.mats||[])].find(x=>x.id===s.mat);if(q)out.mats.push(clone(q))}
    return {daten:out,konflikte}}
  // Häkchen einzeln zusammenführen
  function haken(b,m,t){const r={...t};for(const k in m)if(!b[k])r[k]=1;for(const k in b)if(!m[k])delete r[k];return r}
  const hakenDiff=(b,m)=>({an:Object.keys(m).filter(k=>!b[k]),aus:Object.keys(b).filter(k=>!m[k])});
  return {clone,canon,gleich,norm,sauber,merge3,haken,hakenDiff}})();
if(typeof module!=='undefined')module.exports=Merge;
