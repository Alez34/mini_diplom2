import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes, scrypt, timingSafeEqual, createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {mkdirSync,readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {spawn} from 'node:child_process';
import {validate,total} from './public/catalog.js';

const dir=dirname(fileURLToPath(import.meta.url));
const derive=promisify(scrypt);
const hash=value=>createHash('sha256').update(value).digest('hex');
const mime={'html':'text/html','css':'text/css','js':'text/javascript','svg':'image/svg+xml'};
const assets=['index.html','app.js','catalog.js','art.js','style.css','logo.svg'];
const week=7*24*3600;
const tokenCookie=(token,age)=>'biskvit='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age;
function fail(status,message){throw Object.assign(new Error(message),{status});}
async function json(req){
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))fail(415,'Нужен формат JSON.');
  const chunks=[]; let size=0;
  for await (const part of req){size+=part.length;if(size>16384)fail(413,'Слишком большой запрос.');chunks.push(part);}
  try{const b=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!b||Array.isArray(b)||typeof b!=='object')throw Error();return b;}
  catch{fail(400,'Некорректные данные.');}
}
export function createApp(file=join(dir,'data','biskvit.sqlite')){
  if(file!==':memory:')mkdirSync(dirname(file),{recursive:true});
  const db=new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=2000;'+
    'CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,login TEXT UNIQUE NOT NULL,display TEXT NOT NULL,salt TEXT NOT NULL,digest TEXT NOT NULL);'+
    'CREATE TABLE IF NOT EXISTS sessions(digest TEXT PRIMARY KEY,uid INTEGER NOT NULL REFERENCES users(id),expires INTEGER NOT NULL);'+
    'CREATE TABLE IF NOT EXISTS cakes(id INTEGER PRIMARY KEY AUTOINCREMENT,uid INTEGER NOT NULL REFERENCES users(id),name TEXT NOT NULL,weight REAL NOT NULL,layers TEXT NOT NULL,edited INTEGER NOT NULL);'+
    'CREATE INDEX IF NOT EXISTS owned ON cakes(uid,edited DESC);');
  const stmt=sql=>db.prepare(sql);
  const publicCake=r=>{const c={id:r.id,name:r.name,weight:r.weight,layers:JSON.parse(r.layers),edited:r.edited};return {...c,price:total(c)}};
  let attempts=[];
  const server=createServer(async(req,res)=>{
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'");
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','no-store');
    const send=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value))};
    try{
      const host=req.headers.host||'';
      if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(host))fail(403,'Используйте локальный адрес.');
      if(req.method!=='GET' && req.headers.origin && req.headers.origin!=='http://'+host)fail(403,'Неверный источник запроса.');
      const path=new URL(req.url,'http://'+host).pathname;
      if(!path.startsWith('/api/')){
        const asset=path==='/'?'index.html':path.slice(1);
        if(req.method!=='GET'||!assets.includes(asset))fail(404,'Страница не найдена.');
        const data=readFileSync(join(dir,'public',asset));
        res.writeHead(200,{'Content-Type':mime[asset.split('.').pop()]+'; charset=utf-8'});return res.end(data);
      }
      const token=hash(/(?:^|;\s*)biskvit=([0-9a-f]{64})(?:;|$)/.exec(req.headers.cookie||'')?.[1]||'');
      const user=stmt('SELECT u.id,u.display FROM users u JOIN sessions s ON s.uid=u.id WHERE s.digest=? AND expires>?').get(token,Date.now());
      const route=req.method+' '+path;
      if(route==='GET /api/me')return send(200,{user:user?.display||null});
      if(route==='POST /api/register'||route==='POST /api/login'){
        const {login,password}=await json(req);
        const display=typeof login==='string'?login.trim().normalize('NFC'):'';
        if(!/^[а-яёa-z0-9_-]{3,24}$/i.test(display)||typeof password!=='string'||password.length<8||password.length>100)
          fail(400,'Логин от 3 до 24 символов, пароль от 8 до 100.');
        attempts=attempts.filter(t=>t>Date.now()-60000);
        if(attempts.length>=30)fail(429,'Слишком много попыток. Подождите минуту.');
        attempts.push(Date.now());
        const key=display.toLowerCase();
        let u=stmt('SELECT * FROM users WHERE login=?').get(key);
        if(path==='/api/register'){
          if(u)fail(409,'Этот логин уже занят.');
          const salt=randomBytes(16).toString('hex');
          const digest=(await derive(password,salt,64)).toString('hex');
          const row=stmt('INSERT OR IGNORE INTO users(login,display,salt,digest) VALUES(?,?,?,?)').run(key,display,salt,digest);
          if(!row.changes)fail(409,'Этот логин уже занят.');
          u={id:row.lastInsertRowid,display};
        } else {
          const check=await derive(password,u?.salt||'unknown-login',64);
          if(!u||!timingSafeEqual(check,Buffer.from(u.digest,'hex')))fail(401,'Проверьте логин и пароль.');
        }
        const value=randomBytes(32).toString('hex');
        stmt('DELETE FROM sessions WHERE digest=? OR expires<=?').run(token,Date.now());
        stmt('INSERT INTO sessions VALUES(?,?,?)').run(hash(value),u.id,Date.now()+week*1000);
        res.setHeader('Set-Cookie',tokenCookie(value,week));return send(200,{user:u.display});
      }
      if(route==='POST /api/logout'){
        stmt('DELETE FROM sessions WHERE digest=?').run(token);
        res.setHeader('Set-Cookie',tokenCookie('',0));return send(200,{user:null});
      }
      if(!user)fail(401,'Войдите в личный кабинет.');
      if(route==='GET /api/cakes')return send(200,stmt('SELECT * FROM cakes WHERE uid=? ORDER BY edited DESC,id DESC').all(user.id).map(publicCake));
      const match=/^\/api\/cakes\/([1-9]\d{0,9})$/.exec(path);
      const id=match?Number(match[1]):null;
      if(match&&!stmt('SELECT id FROM cakes WHERE id=? AND uid=?').get(id,user.id))fail(404,'Торт не найден.');
      if(req.method==='DELETE'&&match){
        stmt('DELETE FROM cakes WHERE id=? AND uid=?').run(id,user.id);return send(200,{deleted:true});
      }
      if(route==='POST /api/cakes'||(req.method==='PUT'&&match)){
        const cake=await json(req);const error=validate(cake);
        if(error)fail(400,error);
        const values=[cake.name.trim(),cake.weight,JSON.stringify(cake.layers),Date.now(),user.id];
        let saved=id;
        if(match){
          if(!stmt('UPDATE cakes SET name=?,weight=?,layers=?,edited=? WHERE uid=? AND id=?').run(...values,id).changes)fail(404,'Торт не найден.');
        }else saved=stmt('INSERT INTO cakes(name,weight,layers,edited,uid) VALUES(?,?,?,?,?)').run(...values).lastInsertRowid;
        return send(match?200:201,publicCake(stmt('SELECT * FROM cakes WHERE id=? AND uid=?').get(saved,user.id)));
      }
      fail(404,'Запрос не найден.');
    }catch(e){
      if(!e.status)console.error(e.message);
      send(e.status||500,{error:e.status?e.message:'Не удалось выполнить запрос.'});
    }
  });
  server.on('close',()=>db.close());
  return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const app=createApp();
  app.on('error',err=>{console.error(err.code==='EADDRINUSE'?'Порт занят. Закройте предыдущий сервер или задайте PORT.':err.message);process.exitCode=1;});
  app.listen(Number(process.env.PORT||3180),'127.0.0.1',()=>{
    const url='http://127.0.0.1:'+app.address().port;
    console.log('Бисквит   '+url+'\nДля остановки нажмите Ctrl+C.');
    if(process.platform==='win32'&&process.argv.includes('--open'))spawn('explorer.exe',[url],{stdio:'ignore'}).unref();
  });
}
