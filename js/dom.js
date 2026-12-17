export function element(tag, classes = '', text) {
  const node = document.createElement(tag);
  if (classes) node.classList.add(...classes.split(' '));
  if (text !== undefined) node.textContent = text;
  return node;
}

export function readIds(key, allowed) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return new Set(Array.isArray(value) ? value.filter(id => allowed.has(id)) : []);
  } catch {
    return new Set();
  }
}

export function saveIds(key, ids) {
  try { localStorage.setItem(key, JSON.stringify([...ids])); } catch {}
}

export function normalize(text) {
  return text.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
}

const rubles = new Intl.NumberFormat('ru-RU');
export const money = amount => rubles.format(amount) + ' ₽';
export const priceText = product => product.price ? 'от ' + money(product.price) + (product.monthly ? '/мес' : '') : 'По запросу';
