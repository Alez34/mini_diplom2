import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../server.js';
import {initial,total,validate} from '../public/catalog.js';

const temp=mkdtempSync(join(tmpdir(),'biskvit-check-'));
const file=join(temp,'test.sqlite');
let server,base;
async function start(){
 server=createApp(file);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 base='http://127.0.0.1:'+server.address().port;
}
async function stop(){await new Promise(r=>server.close(r));}
await start();
after(async()=>{await stop();rmSync(temp,{recursive:true,force:true})});
async function request(method,path,body,cookie='',status=200,extra={}){
 const r=await fetch(base+'/api/'+path,{method,headers:{'Content-Type':'application/json',cookie,...extra},body:body?JSON.stringify(body):undefined});
 const result=await r.json();assert.equal(r.status,status,JSON.stringify(result));
 return {data:result,session:(r.headers.get('set-cookie')||'').split(';')[0]};
}
const alice={login:'Тест_1',password:'demo-test-8824'};
const bob={login:'Тест_2',password:'demo-test-9041'};
const six={...initial,layers:[...initial.layers.slice(0,-1),'ganache','vanilla']};
let a,b,id;
test('Цена исходного рецепта',()=>assert.equal(total(initial),2400));
test('Добавление ганаша',()=>assert.equal(total(six),2730));
test('При перестановке цена сохраняется',()=>assert.equal(total({...six,layers:six.layers.toReversed()}),2730));
test('Переход на 2 кг',()=>assert.equal(total({...six,weight:2}),3640));
test('Допустимы 2 и 8 слоёв',()=>{for(const n of [2,8])assert.equal(validate({...six,layers:Array(n).fill('nut')}),'')});
test('Гость не видит коллекцию',async()=>{await request('GET','cakes',null,'',401)});
test('Слишком короткий пароль',async()=>{await request('POST','register',{...alice,password:'xyz'},'',400)});
test('Регистрация и сессия',async()=>{a=(await request('POST','register',alice)).session;assert.equal((await request('GET','me',null,a)).data.user,alice.login)});
test('Регистронезависимый уникальный логин',async()=>{await request('POST','register',{...alice,login:'тест_1'},'',409)});
test('Ошибка входа',async()=>{await request('POST','login',{...alice,password:'wrong-password'},'',401)});
test('Сохранение и пересчёт сервером',async()=>{
 const r=await request('POST','cakes',{...six,price:10},a,201);id=r.data.id;assert.equal(r.data.price,2730);assert.deepEqual(r.data.layers,six.layers);
});
test('Недопустимый вес',async()=>{await request('POST','cakes',{...six,weight:5},a,400)});
test('Пустое название',async()=>{await request('POST','cakes',{...six,name:'   '},a,400)});
test('Состав из одного или девяти слоёв',async()=>{for(const n of [1,9])await request('POST','cakes',{...six,layers:Array(n).fill('vanilla')},a,400)});
test('Неизвестный ингредиент',async()=>{await request('POST','cakes',{...six,layers:['nut','unknown']},a,400)});
test('Коллекция второго пользователя пуста',async()=>{b=(await request('POST','register',bob)).session;assert.deepEqual((await request('GET','cakes',null,b)).data,[])});
test('Чужую запись нельзя изменить',async()=>{await request('PUT','cakes/'+id,initial,b,404)});
test('Чужую запись нельзя удалить',async()=>{await request('DELETE','cakes/'+id,null,b,404)});
test('Изменение веса владельцем',async()=>{const r=await request('PUT','cakes/'+id,{...six,weight:2},a);assert.equal(r.data.price,3640)});
test('Выход завершает сессию',async()=>{await request('POST','logout',{},a);await request('GET','cakes',null,a,401)});
test('После перезапуска рецепт сохраняет порядок слоёв и цену',async()=>{
 await stop();await start();a=(await request('POST','login',alice)).session;
 const list=(await request('GET','cakes',null,a)).data;assert.equal(list.length,1);assert.equal(list[0].price,3640);assert.deepEqual(list[0].layers,six.layers);
});
test('Подтверждение удаления владельцем',async()=>{await request('DELETE','cakes/'+id,null,a);assert.deepEqual((await request('GET','cakes',null,a)).data,[])});
test('Сервер не отдаёт файл базы',async()=>{assert.equal((await fetch(base+'/data/biskvit.sqlite')).status,404)});
test('Браузерный запрос на изменение с постороннего сайта отклонён',async()=>{await request('POST','cakes',initial,a,403,{origin:'https://example.org'})});
