import {initial,weights,layers,basics,total,validate,minCount,maxCount} from './catalog.js';
import {thumb,cakeArt} from './art.js';
const $=q=>document.querySelector(q);
const main=$('#main'),dialog=$('#dialog'),bar=$('#account');
const symbols={
 user:'M20 21v-2a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 reset:'M3 4v6h6 M3 10a9 9 0 1 1 2 8',plus:'M12 5v14M5 12h14',up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
 heart:'M12 21 3.6 12.4C-2 6.4 6 .1 12 6.2 18 .1 26 6.4 20.4 12.4Z',
 x:'M6 6l12 12M18 6 6 18', zoom:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
 stack:'M2 7 12 2l10 5-10 5Z M2 12l10 5 10-5M2 17l10 5 10-5',
 copy:'M8 8h13v13H8ZM16 5V3H3v13h2',check:'M4 12l5 5L20 6',edit:'M4 20l4-1L21 6l-3-3L5 16Z M14 7l3 3'
};
const icon=k=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[k]+'"/></svg>';
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const money=n=>n.toLocaleString('ru-RU')+' ₽';
const kg=n=>n.toLocaleString('ru-RU')+' кг';
const cnt=n=>n+' '+(n<5?'слоя':'слоёв');
const tint=id=>'<span class="swatch" style="--tint:'+layers[id][3]+'31">'+thumb(id)+'</span>';
const btn=(key,action,label,disabled=false)=>'<button type="button" class="iconbtn" data-act="'+action+'" title="'+label+'" aria-label="'+label+'" '+(disabled?'disabled':'')+'>'+icon(key)+'</button>';
let user=null,cake=structuredClone(initial),saved=[],pending=false,dirty=false,toastTimer,routeCounter=0;
function notify(msg){
 const node=$('#toast');node.textContent=msg;node.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.hidden=true,2800);
}
async function api(path,method='GET',body){
 const res=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 const result=await res.json();
 if(!res.ok){
  if(res.status===401&&user){user=null;saved=[];delete cake.id;header();if(collection())route()}
  throw Error(result.error);
 }
 return result;
}
function header(){
 bar.innerHTML=icon('user')+'<span>'+esc(user||'Войти')+'</span>';
 bar.title=user?'Личный кабинет':'Войти или зарегистрироваться';
 $('#navBuilder').classList.toggle('active',!collection());$('#navCakes').classList.toggle('active',collection());
}
const collection=()=>location.hash==='#collection';
function modal(title,html,extra=''){
 dialog.className=extra;
 dialog.innerHTML='<button type="button" class="iconbtn close" aria-label="Закрыть" data-act="close">'+icon('x')+'</button><h2 id="dialog-title">'+title+'</h2>'+html;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function ask(title,body,yes,action){
 modal(title,'<p>'+esc(body)+'</p><button class="primary" id="yes">'+yes+'</button><button data-act="close" class="secondary">Отмена</button>');
 $('#yes').onclick=async()=>{if(pending)return;pending=true;try{dialog.close();await action()}catch(e){notify(e.message)}finally{pending=false}};
}
function submit(fn){
 const f=$('#dialog form');f.onsubmit=async event=>{
  event.preventDefault();if(pending)return;
  const b=f.querySelector('.primary'),error=f.querySelector('.error');error.textContent='';pending=true;b.disabled=true;
  try{await fn(Object.fromEntries(new FormData(f)))}catch(e){error.textContent=e.message}finally{b.disabled=false;pending=false}
 };
}
function auth(register=false,after=null){
 modal(register?'Создать аккаунт':'Личный кабинет',
  '<div class="seg"><button id="signin" class="'+(!register?'chosen':'')+'">Вход</button><button id="signup" class="'+(register?'chosen':'')+'">Регистрация</button></div>'+
  '<form><label for="login">Логин</label><input id="login" name="login" autocomplete="username" minlength="3" maxlength="24" required placeholder="От 3 символов">'+
  '<label for="password">Пароль</label><input type="password" autocomplete="'+(register?'new-password':'current-password')+'" id="password" name="password" minlength="8" maxlength="100" placeholder="Не менее 8 символов" required>'+
  '<p class="error" role="alert"></p><button class="primary">'+(register?'Зарегистрироваться':'Войти')+'</button></form>'+
  '<p class="hint">Учебный аккаунт на этом компьютере. Используйте отдельный пароль для демонстрации.</p>');
 $('#signin').onclick=()=>auth(false,after);$('#signup').onclick=()=>auth(true,after);
 $('#login').focus();
 submit(async data=>{
  user=(await api(register?'register':'login','POST',data)).user;
  dialog.close();header();
  if(after)after();else{await route();notify('Добро пожаловать, '+user+'!')}
 });
}
bar.onclick=()=>{
 if(!user)return auth();
 modal('Личный кабинет','<p>Ваш логин <strong>'+esc(user)+'</strong></p><button class="primary" data-act="collection">Мои торты</button><button class="secondary" id="logout">Выйти из аккаунта</button>');
 $('#logout').onclick=async()=>{
  try{await api('logout','POST');user=null;saved=[];dirty=false;cake=structuredClone(initial);dialog.close();go('builder');notify('Вы вышли из аккаунта.')}catch(e){notify(e.message)}
 };
};
function builder(){
 const n=cake.layers.length;
 main.innerHTML='<div class="head"><h1>Соберите <em>свой торт</em></h1><button class="text-btn" data-act="reset" aria-label="Сбросить состав">'+icon('reset')+'Сбросить</button></div>'+
 '<div class="builder"><div class="left"><section class="stage" aria-label="Предпросмотр торта"><div class="meta">'+icon('stack')+cnt(n)+'</div>'+btn('zoom','zoom','Увеличить торт')+
 '<span class="spark s1">✦</span><span class="spark s2">✦</span><span class="spark s3">✦</span><div class="art">'+cakeArt(cake)+'</div></section>'+
 '<div class="weight"><div><h3>Вес торта</h3><p>Примерно '+Math.round(cake.weight*8)+' порций</p></div><div class="sizes">'+
 weights.map(w=>'<button data-act="weight:'+w+'" class="'+(w===cake.weight?'chosen':'')+'" aria-pressed="'+(w===cake.weight)+'">'+kg(w)+'</button>').join('')+'</div></div></div>'+
 '<section class="right"><div class="toolbar"><h2>Состав торта</h2><span class="small">Сверху вниз</span></div>'+
 '<div class="list">'+cake.layers.map((id,i)=>'<div class="row"><button class="layer" data-act="swap:'+i+'" aria-label="Заменить слой '+(i+1)+'. '+layers[id][0]+'">'+tint(id)+'<span class="lname">'+layers[id][0]+'</span>'+icon('right')+'</button><span class="price">'+money(layers[id][1]*cake.weight)+'</span><div class="actions">'+btn('up','up:'+i,'Поднять слой '+(i+1),i===0)+btn('down','down:'+i,'Опустить слой '+(i+1),i===n-1)+btn('trash','remove:'+i,'Удалить слой '+(i+1),n<=minCount)+'</div></div>').join('')+
 '</div><button data-act="add" class="add" '+(n>=maxCount?'disabled':'')+'>'+(n>=maxCount?'Максимум 8 слоёв':icon('plus')+'Добавить слой')+'</button>'+
 '<div class="summary"><span>Оформление и сборка</span><span>'+money(basics*cake.weight)+'</span></div>'+
 '<div class="total"><div class="amount">Итого <strong id="sum" aria-live="polite">'+money(total(cake))+'</strong></div><button class="primary" data-act="save">'+icon('heart')+(cake.id?'Сохранить изменения':'Сохранить торт')+'</button></div></section></div>';
}
function pick(i=-1,category=i<0?'Бисквиты':layers[cake.layers[i]][2]){
 const groups=['Бисквиты','Кремы','Начинки'];
 modal(i<0?'Добавить слой':'Заменить слой '+(i+1),'<div class="seg">'+groups.map(g=>'<button class="'+(category===g?'chosen':'')+'" data-kind="'+g+'">'+g+'</button>').join('')+'</div>'+
 Object.entries(layers).filter(([,v])=>v[2]===category).map(([id,v])=>'<button class="row '+(cake.layers[i]===id?'selected':'')+'" data-choice="'+id+'">'+tint(id)+'<strong>'+v[0]+'</strong><span class="price">'+money(v[1]*cake.weight)+'</span>'+(cake.layers[i]===id?icon('check'):icon('plus'))+'</button>').join('')+
 '<p class="hint">'+(i<0?'Новый слой появится снизу. ':'')+'Цена для торта весом '+kg(cake.weight)+'.</p>');
 for(const el of dialog.querySelectorAll('[data-kind]'))el.onclick=()=>pick(i,el.dataset.kind);
 for(const el of dialog.querySelectorAll('[data-choice]'))el.onclick=()=>{
  if(i<0)cake.layers.push(el.dataset.choice);else cake.layers[i]=el.dataset.choice;
  dialog.close();dirty=true;builder();
 };
}
function save(){
 if(!user)return auth(true,save);
 modal(cake.id?'Сохранить изменения':'Сохранить торт','<form><label for="cakeName">Название торта</label><input name="name" id="cakeName" value="'+esc(cake.name)+'" maxlength="45" required><p>'+cnt(cake.layers.length)+' · '+kg(cake.weight)+' · '+money(total(cake))+'</p><p class="error" role="alert"></p><button class="primary">'+(cake.id?'Сохранить изменения':'Сохранить в «Мои торты»')+'</button></form>'+(cake.id?'<button class="secondary" id="asCopy">Сохранить как новый</button>':''));
 $('#cakeName').select();
 async function write(name,copy){
  const next={name:name.trim(),weight:cake.weight,layers:cake.layers},e=validate(next);
  if(e)throw Error(e);
  const update=cake.id&&!copy;
  cake=await api(update?'cakes/'+cake.id:'cakes',update?'PUT':'POST',next);
  dirty=false;dialog.close();go('collection');notify('Торт «'+cake.name+'» сохранён.');
 }
 submit(data=>write(data.name,false));
 if($('#asCopy'))$('#asCopy').onclick=async()=>{if(pending)return;pending=true;try{await write($('#cakeName').value,true)}catch(e){$('.error').textContent=e.message}finally{pending=false}};
}
function go(where){if(location.hash==='#'+where)route();else location.hash=where;}
function showCards(){
 const landing='<div class="head"><h1>Мои <em>торты</em></h1>'+(user?'<button class="primary" data-act="new">'+icon('plus')+'Новый торт</button>':'')+'</div>';
 if(!user||!saved.length){
  main.innerHTML=landing+'<section class="blank"><div class="art">'+cakeArt(initial)+'</div><h2>'+(user?'Здесь появятся ваши торты':'Сохраните любимые сочетания')+'</h2><p>'+(user?'Соберите первый торт и сохраните его в личном кабинете.':'Войдите или зарегистрируйтесь, чтобы хранить рецепты и менять состав в любое время.')+'</p><button class="primary" data-act="'+(user?'builder':'login')+'">'+(user?'В конструктор':'Войти в кабинет')+'</button></section>';return;
 }
 main.innerHTML=landing+'<p class="userline">Личный кабинет · '+esc(user)+'</p><div class="collection">'+saved.map(c=>'<article class="card"><button class="thumb" data-act="open:'+c.id+'" aria-label="Открыть '+esc(c.name)+'">'+cakeArt(c)+'</button><div class="record-top"><h3>'+esc(c.name)+'</h3><strong>'+money(c.price)+'</strong></div><p>'+kg(c.weight)+' · '+cnt(c.layers.length)+' · '+new Date(c.edited).toLocaleDateString('ru-RU')+'</p><div class="buttons"><button class="text-btn" data-act="open:'+c.id+'">'+icon('edit')+'Изменить</button>'+btn('copy','copy:'+c.id,'Создать копию')+btn('trash','delete:'+c.id,'Удалить торт')+'</div></article>').join('')+'</div>';
}
async function route(){
 const tick=++routeCounter;header();dialog.close();
 if(!collection()){builder();return}
 if(user){
  main.innerHTML='<p class="head">Загружаем торты…</p>';
  try{const data=await api('cakes');if(tick!==routeCounter)return;saved=data}
  catch(e){if(tick!==routeCounter)return;main.innerHTML='<p class="head">Не удалось открыть коллекцию.</p><button class="secondary" data-act="collection">Повторить</button>';return}
 }
 showCards();
}
function replaceDraft(value,change=false){
 const run=()=>{cake=structuredClone(value);dirty=change;go('builder')};
 if(dirty)ask('Заменить текущий состав?','Изменения, которые вы не сохранили, будут потеряны.','Заменить',run);else run();
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
 const [a,raw]=el.dataset.act.split(':'),i=Number(raw),l=cake.layers,record=saved.find(c=>c.id===i);
 if(a==='close')return dialog.close();
 if(a==='builder'||a==='collection')return go(a);
 if(a==='login')return auth();
 if(a==='save')return save();
 if(a==='new'||a==='reset')return replaceDraft(initial);
 if(a==='zoom')return modal('Разрез торта','<div class="art">'+cakeArt(cake)+'</div><div class="hint">'+kg(cake.weight)+' · '+cnt(l.length)+' · '+money(total(cake))+'</div>','zoom');
 if(a==='add'||a==='swap')return pick(a==='add'?-1:i);
 if(a==='open'&&record)return replaceDraft(record);
 if(a==='copy'&&record)return replaceDraft({...record,name:record.name.slice(0,36)+' (копия)',id:undefined},true);
 if(a==='delete'&&record)return ask('Удалить торт?','Торт «'+record.name+'» исчезнет из коллекции.','Удалить',async()=>{
  await api('cakes/'+i,'DELETE');if(cake.id===i){if(dirty)delete cake.id;else cake=structuredClone(initial)}
  await route();notify('Торт удалён.');
 });
 if(a==='weight')cake.weight=i;
 else if(a==='remove'&&l.length>minCount)l.splice(i,1);
 else if(a==='up'||a==='down'){
  const j=i+(a==='up'?-1:1);if(j<0||j>=l.length)return;[l[i],l[j]]=[l[j],l[i]];
 }else return;
 dirty=true;builder();
});
dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX!==0){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
window.addEventListener('hashchange',route);
try{user=(await api('me')).user}catch{notify('Сервер недоступен. Проверьте подключение.')}
await route();
