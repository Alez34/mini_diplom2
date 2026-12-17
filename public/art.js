import {layers} from './catalog.js';
let serial=0;
const dot=(x,y,rx,ry,c,o=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" opacity="'+o+'"/>';
function random(seed){
  return ()=>{seed=seed*16807%2147483647;return seed/2147483647};
}
function grad(id,stops,vertical=false){
 return '<linearGradient id="'+id+'" '+(vertical?'x2="0" y2="1"':'')+'>'+stops.map(([offset,color,opacity=1])=>'<stop offset="'+offset+'" stop-color="'+color+'" stop-opacity="'+opacity+'"/>').join('')+'</linearGradient>';
}
function path(d,color,opacity=1){return '<path d="'+d+'" fill="'+color+'" opacity="'+opacity+'"/>'}
function line(d,c,width=1,opacity=1){return '<path d="'+d+'" stroke="'+c+'" stroke-width="'+width+'" stroke-linecap="round" opacity="'+opacity+'" fill="none"/>'}
function group(content,x,y,scale=1,rot=0){return '<g transform="translate('+x+' '+y+') rotate('+rot+') scale('+scale+')">'+content+'</g>'}
const pink='#bc2e4c';
function berry(id){
 let out=path('M-29 -6 C-32 -30 -9 -34 1 -30 C19 -33 34 -24 31 -6 C28 17 8 41 1 42 C-10 42 -26 16 -29 -6Z','url(#'+id+'red)');
 for(let i=0;i<6;i++)for(let j=0;j<5-i*.45;j++){
  const x=(j-(Math.ceil(5-i*.45)-1)/2)*(10-i*.55)+(i%2?2:-2), y=i*9-17+Math.abs(x)*.12;
  out+=group(dot(1,1,2,3.2,'#8c0c2c',.42)+dot(0,0,1.25,2.3,'#ffe5ac',.92),x,y,.9,x/2);
 }
 return out+path('M-2 -25 Q-30 -37 -35 -21 Q-23 -25 -12 -20 Q-23 -16 -20 -9 Q-8 -11 0 -18 Q11 -6 15 -9 L10 -20 Q28 -18 33 -26 Q21 -33 5 -28 L0 -36Z','#547445')+path('M-26 -22 Q-11 -27 1 -23 Q-17 -23 -17 -13Z','#a1bb65')+line('M0 -24Q-2 -36 7 -42','#416b39',4);
}
function rosette(){
 let out=dot(0,5,34,10,'#93402f',.18);
 const petals=['#efc8ae','#fff4de','#efcdb4','#fffbee','#f5dfc9','#fffff6'];
 out+=path('M-31 0 Q-34 -9 -22 -17 Q-22 -27 -8 -34 Q4 -41 -3 -52 Q14 -47 15 -36 Q34 -23 29 -11 Q44 0 27 7 Q-12 19 -31 0Z',petals[0]);
 out+=path('M-31 0 Q-34 -9 -22 -17 Q-22 -27 -8 -34 Q4 -41 -3 -52 Q11 -37 -4 -25 Q-24 -13 -25 5Z',petals[5]);
 out+=path('M-24 5 Q-22 -7 -7 -14 Q10 -24 8 -38 Q21 -17 4 -7 Q-2 -3 -1 11 Q-16 14 -24 5Z',petals[3]);
 out+=path('M4 11 Q2 3 15 -6 Q28 -15 20 -29 Q33 -19 29 -11 Q44 0 27 7Z',petals[1]);return out;
}
function leaf(){
 return path('M0 0Q-5 -29 52 -33Q48 2 0 0Z','#567742')+path('M0 0Q-5 -29 52 -33Q28 -24 0 0Z','#93ac59')+line('M-6 4Q17 -8 44 -29','#d0d877',1.6);
}
function decorations(id){
 const cream=rosette(),fruit=berry(id),mint=leaf();
 let out='';
 for(let i=0;i<9;i++){const angle=i*Math.PI/8;out+=group(cream,Math.round(158*Math.cos(angle)),Math.round(-Math.sin(angle)*40)-2,.72);}
 out+=group(mint,-110,-24,1.1,-100)+group(mint,-104,-35,1.2,-145)+group(mint,91,-25,1.12,-5)+group(mint,100,-25,.89,24);
 out+=group(fruit,-67,-39,.95,-22)+group(fruit,51,-40,.9,25);
 out+=group(cream,-12,-14,1.2,-8)+group(cream,99,5,1.12,6)+group(cream,-103,4,1.06,-12);
 out+=group(fruit,-47,0,1.0,-34)+group(fruit,51,0,1.1,32);
 out+=group(mint,4,20,.82,33)+group(mint,2,18,.85,178)+group(cream,0,31,.91,0);
 for(const [x,y,k] of [[-148,4,1],[-84,20,.8],[89,23,.81],[146,1,.94],[8,-18,.8],[-15,26,.65]]){
  out+=group(dot(0,2,13,12,'#333049')+dot(-3,-1,9,8,'#514b78')+dot(-4,-4,4,3,'#9290ad')+path('M-6 -7L-2 -9L1 -7L3 -9L3 -5L-2 -4Z','#302639'),x,y,k);
 }
 return out;
}
function paints(uid){
 return grad(uid+'shade',[[0,'#7d362d',.37],[.08,'#bc713a',.11],[.27,'#fff5dc',.19],[.53,'#ffe4bb',.04],[.78,'#9b462d',.08],[.94,'#762731',.18],[1,'#763522',.41]])+
 grad(uid+'red',[[0,'#ca123b'],[.24,'#ff564c'],[.58,'#e3293b'],[.96,'#960b32']])+
 grad(uid+'icing',[[0,'#f4ccad'],[.19,'#fffaec'],[.48,'#fffef1'],[.82,'#fff3de'],[1,'#ebc7b0']])+
 grad(uid+'plate',[[0,'#d7a5a4'],[.17,'#eed0c6'],[.46,'#fff2e5'],[.85,'#d8abc1'],[1,'#bb7b88']]);
}
// All layers share one curved boundary so their edges meet after any reorder.
export function cakeArt(cake,label='Разрез торта'){
 const uid='cake'+(++serial), colors=n=>'url(#'+uid+n+')';
 const len=cake.layers.length, factors=cake.layers.map(key=>({'Бисквиты':1.5,'Кремы':.96,'Начинки':.72})[layers[key][2]]);
 const sum=factors.reduce((a,b)=>a+b,0),height=Math.min(257,122+len*19);
 const y0=366-height;
 let base=dot(327,418,222,55,'#a25058',.13)+dot(319,414,204,50,'#7c3244',.15)+dot(309,428,176,32,colors('plate'))+dot(308,420,175,27,'#b37586');
 base+=path('M43 363A267 72 0 0 0 577 363L577 378C546 477 71 477 43 378Z',colors('plate'));
 base+=dot(310,363,267,76,'#fff8eb')+dot(310,363,245,67,'#eac2b5')+dot(310,360,244,66,'#fffcf5')+dot(312,367,207,56,'#8d4742',.19);
 const surface=()=> 'M-188 0 C-188 72 188 72 188 0';
 let offset=0, stack='';
 for(let i=len-1;i>=0;i--){
  const key=cake.layers[i], [, ,kind,fc,dark]=layers[key],h=height*factors[i]/sum,seed=random((i+2)*101+key.charCodeAt(0)*103);
  const d=surface()+'v'+(h+1)+'c0 72 -376 72 -376 0Z';
  const clip=uid+'clip'+i; let tex='';
  if(kind==='Бисквиты'){
   for(let k=0;k<Math.ceil(h*10);k++){
    let x=seed()*376-188,y=seed()*h+54*Math.sqrt(1-(x/188)**2),r=seed()**3*2.6+.55;
    tex+=dot(x.toFixed(1),y.toFixed(1),r.toFixed(1),(r*(.5+seed()*.7)).toFixed(1),seed()>.35?dark:'#fff3d7',(.12+seed()*.36).toFixed(2));
   }
  }else if(kind==='Начинки'){
   for(let k=0;k<110;k++){
    let x=Math.round(seed()*374-187),y=Math.round(seed()*h+54*Math.sqrt(1-(x/188)**2));
    tex+=dot(x,y,(.6+seed()*3).toFixed(1),1+Math.round(seed()*2),seed()>.3?dark:'#ffe0a2',.46);
   }
   tex+=group(line(surface(),'#fff3d9',3,.4),0,4);
  }else {
   tex+=group(line(surface(),dark,2,.14),0,h*.65)+group(line(surface(),'#fff9ee',3,.36),0,3);
  }
  const content='<defs><clipPath id="'+clip+'"><path d="'+d+'"/></clipPath></defs>'+path(d,fc)+
   '<g clip-path="url(#'+clip+')">'+tex+path(d,colors('shade'))+line(surface(),dark,5,.27)+'</g>';
  stack+=group(content,310,366-offset-h);offset+=h;
 }
 const drip='M-190 0 C-190 72 190 72 190 0 L190 12 Q186 46 177 36 Q166 32 165 58 Q160 75 151 51 Q146 40 132 51 Q118 60 97 58 Q83 57 79 83 Q74 102 67 81 Q65 63 47 68 Q30 73 12 69 Q-4 65 -18 73 Q-34 80 -43 68 Q-57 56 -68 69 Q-76 85 -85 67 Q-93 53 -107 56 Q-120 59 -129 78 Q-137 87 -141 56 Q-142 40 -155 40 Q-164 40 -172 29 Q-183 24 -190 13Z';
 const icing=group(group(path(drip,'#834533',.2),0,3)+path(drip,colors('icing'))+dot(0,0,190,55,'#fff6e6')+dot(-3,-1,177,47,'#fffaf1')+decorations(uid),310,y0);
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 484" role="img" aria-label="'+label+'"><defs>'+paints(uid)+'</defs>'+base+stack+icing+'</svg>';
}
export function thumb(id){
 const [,,type,col,tone]=layers[id],rng=random(id.length*1234);
 let body='';
 if(type==='Бисквиты'){
  body=path('M5 19L27 9L44 16L44 33L23 41L5 34Z',col)+path('M5 19L23 26V41L5 34Z',tone,.36)+path('M23 26L44 16V33L23 41Z',tone,.15)+line('M5 19L23 26L44 16',tone,2,.5);
  for(let i=0;i<45;i++){let x=Math.round(8+rng()*33), y=Math.round(28-Math.abs(23-x)*.44+rng()*10);body+=dot(x,y,.95,.9,tone,.56)}
 }else if(type==='Кремы'){
  body=group(rosette().replaceAll('#fffbee',col).replaceAll('#efc8ae',tone).replaceAll('#fff4de',col).replaceAll('#fffff6',col),24,36,.63);
 }else{
  body=dot(24,30,20,11,tone)+dot(24,27,20,11,col)+dot(22,21,14,9,col)+dot(24,17,10,7,col);
  for(let i=0;i<13;i++)body+=dot(12+Math.round(rng()*24),17+Math.round(rng()*15),1.6,1.2,tone,.6);
  body+=line('M12 23Q15 15 22 15','#fff',2.5,.7);
 }
 return '<svg aria-hidden="true" viewBox="0 0 48 48">'+body+'</svg>';
}
