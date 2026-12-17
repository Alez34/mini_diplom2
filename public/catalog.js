// Цены учебные, указаны в рублях за основу 1 кг. Слои перечислены сверху вниз.
export const layers = {
  vanilla: ['Ванильный бисквит', 290, 'Бисквиты', '#f1bd74', '#a26426'],
  cocoa: ['Шоколадный бисквит', 330, 'Бисквиты', '#885139', '#432013'],
  nut: ['Фисташковый бисквит', 390, 'Бисквиты', '#bbcb79', '#607432'],
  cheese: ['Сливочный крем', 200, 'Кремы', '#fff2d9', '#cd9965'],
  ganache: ['Шоколадный ганаш', 220, 'Кремы', '#834534', '#401824'],
  yogurt: ['Йогуртовый крем', 180, 'Кремы', '#ffcfce', '#c87982'],
  berry: ['Малиновое конфи', 180, 'Начинки', '#d93859', '#850e39'],
  mango: ['Манго и маракуйя', 210, 'Начинки', '#ffa92f', '#c65409'],
  blueberry: ['Черничное конфи', 190, 'Начинки', '#875292', '#492149']
};
export const basics = 440;
export const weights = [1, 1.5, 2];
export const initial = { name: 'Ягодное облако', weight: 1.5, layers: ['vanilla','cheese','berry','cheese','vanilla'] };
export const minCount = 2, maxCount = 8;
export function total(cake) {
  return Math.round((basics + cake.layers.reduce((sum,id)=>sum+layers[id][1],0))*cake.weight);
}
export function validate(cake){
  if(!cake || typeof cake.name !== 'string' || !cake.name.trim() || cake.name.trim().length > 45)
    return 'Укажите название от 1 до 45 символов.';
  if(!weights.includes(cake.weight)) return 'Выберите вес из списка.';
  if(!Array.isArray(cake.layers) || cake.layers.length<minCount || cake.layers.length>maxCount ||
     !cake.layers.every(id=>typeof id==='string' && Object.hasOwn(layers,id)))
    return 'Выберите от 2 до 8 слоёв из каталога.';
  return '';
}
