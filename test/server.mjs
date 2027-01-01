/* Testserver: liefert das Programm aus und spielt Supabase nach (echte Postgres + PostgREST dahinter). */
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';
const ROOT=path.resolve(import.meta.dirname,'..'),SECRET='geheimgeheimgeheimgeheimgeheim1234',PGRST=process.env.PGRST||'http://127.0.0.1:3999',DB=process.env.DB;
const b64=o=>Buffer.from(typeof o==='string'?o:JSON.stringify(o)).toString('base64url');
const jwt=(sub,ttl)=>{const h=b64({alg:'HS256',typ:'JWT'})+'.'+b64({sub,role:'authenticated',exp:Math.floor(Date.now()/1000)+ttl});return h+'.'+crypto.createHmac('sha256',SECRET).update(h).digest('base64url')};
const sql=(q,v={})=>execFileSync('psql',[DB,'-qtAX','-v','ON_ERROR_STOP=1',...Object.entries(v).flatMap(([k,x])=>['-v',k+'='+x])],{input:q}).toString().trim();
const refresh=new Map();const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const TTL=+(process.env.TTL||3600);
const tok=(id,email)=>{const r=crypto.randomUUID();refresh.set(r,{id,email});return {access_token:jwt(id,TTL),refresh_token:r,expires_in:TTL,user:{id,email}}};
http.createServer(async(q,s)=>{const u=new URL(q.url,'http://x');const body=await new Promise(r=>{const c=[];q.on('data',d=>c.push(d));q.on('end',()=>r(Buffer.concat(c)))});
  const js=(c,o)=>{s.writeHead(c,{'content-type':'application/json'});s.end(JSON.stringify(o))};
  try{
    if(u.pathname.startsWith('/auth/v1/')){const b=body.length?JSON.parse(body):{};
      if(u.pathname.endsWith('/signup')){const id=sql("insert into auth.users(email,pw,raw_user_meta_data) values(:'e',:'p',jsonb_build_object('name',:'n')) returning id;",{e:b.email,p:b.password,n:b.data.name});return js(200,tok(id,b.email))}
      if(u.searchParams.get('grant_type')==='password'){const id=sql("select id from auth.users where email=:'e' and pw=:'p';",{e:b.email,p:b.password});return id?js(200,tok(id,b.email)):js(400,{error_code:'invalid_credentials',msg:'Invalid login credentials'})}
      if(u.searchParams.get('grant_type')==='refresh_token'){const r=refresh.get(b.refresh_token);if(!r)return js(400,{msg:'Invalid Refresh Token'});refresh.delete(b.refresh_token);return js(200,tok(r.id,r.email))}
      return js(200,{})}
    if(u.pathname.startsWith('/rest/v1/')){const h={'content-type':'application/json'};if(q.headers.authorization)h.authorization=q.headers.authorization;const r=await fetch(PGRST+u.pathname.slice(8)+u.search,{method:q.method,headers:h,body:body.length?body:undefined});s.writeHead(r.status,{'content-type':'application/json'});return s.end(await r.text())}
    if(u.pathname==='/config.js'&&!process.env.DEMO){s.writeHead(200,{'content-type':'text/javascript'});return s.end("window.TAEFER={url:location.origin,key:'test'};")}
    const f=path.join(ROOT,u.pathname==='/'?'index.html':u.pathname);if(!f.startsWith(ROOT)||!fs.existsSync(f))return js(404,{});s.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream'});s.end(fs.readFileSync(f))}
  catch(e){js(500,{message:String(e.message).slice(0,300)})}}).listen(+(process.env.PORT||4000),'127.0.0.1');
