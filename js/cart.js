import { products } from './data.js';
import { element, readIds, saveIds, money, priceText } from './dom.js';
import { demoPromo, discountAmount } from './pricing.js';

const key = 'dualstack.kr4.cart';
const promoKey = 'dualstack.kr4.promo';
const available = new Set(products.filter(product => product.isAvailable).map(product => product.id));
let ids = readIds(key, available);
let promoApplied = readPromo();

function readPromo() {
  try { return localStorage.getItem(promoKey) === demoPromo.code; } catch { return false; }
}

function setPromo(applied) {
  promoApplied = applied;
  try {
    if (applied) localStorage.setItem(promoKey, demoPromo.code);
    else localStorage.removeItem(promoKey);
  } catch {}
  renderPricing();
}


export function getCart() {
  return products.filter(product => ids.has(product.id));
}

export function cartTotal(items = getCart()) {
  return items.reduce((total, product) => total + product.price, 0);
}

export function cartPricing(items = getCart(), usePromo = true) {
  const subtotal = cartTotal(items);
  const discount = usePromo && promoApplied ? discountAmount(subtotal, demoPromo.percent) : 0;
  return { subtotal, discount, total: subtotal - discount };
}

export function clearCart() {
  ids.clear();
  update();
}

function update() {
  if (!ids.size) setPromo(false);
  saveIds(key, ids);
  refresh();
}

function refresh() {
  document.querySelectorAll('[data-cart-count]').forEach(count => {
    count.textContent = ids.size;
    count.hidden = ids.size === 0;
    count.closest('a').setAttribute('aria-label', 'Корзина, позиций: ' + ids.size);
  });
  syncCartButtons();
  renderCart();
}

export function syncCartButtons() {
  for (const button of document.querySelectorAll('[data-add-cart]')) {
    const id = button.dataset.addCart;
    button.disabled = !available.has(id);
    const added = ids.has(id);
    button.setAttribute('aria-pressed', String(added));
    button.textContent = button.disabled ? 'По запросу' : added ? 'В корзине' : 'В корзину';
    if (id) button.setAttribute('aria-label', button.textContent + ' — ' + products.find(product => product.id === id).title);
  }
}

function renderPricing() {
  const price = document.querySelector('#cartTotal');
  if (!price) return;
  const { discount, total } = cartPricing();
  price.textContent = 'от ' + money(total);
  const line = document.querySelector('#cartDiscount');
  line.textContent = 'Учебная скидка: −' + money(discount);
  line.hidden = !discount;
  document.querySelector('#removePromo').hidden = !promoApplied;
  document.querySelector('#promoCode').disabled = promoApplied;
  document.querySelector('#promoForm button[type="submit"]').disabled = promoApplied;
  if (promoApplied) document.querySelector('#promoCode').value = demoPromo.code;
}

function initPromo() {
  const form = document.querySelector('#promoForm');
  if (!form) return;
  const input = form.elements.promo;
  const status = document.querySelector('#promoStatus');
  const remove = document.querySelector('#removePromo');
  function clearError() {
    input.removeAttribute('aria-invalid');
    input.classList.remove('is-invalid');
    status.classList.remove('text-danger');
  }
  input.addEventListener('input', () => {
    clearError();
    status.textContent = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!ids.size || promoApplied) return;
    if (input.value.trim().toUpperCase() !== demoPromo.code) {
      input.setAttribute('aria-invalid', 'true');
      input.classList.add('is-invalid');
      status.classList.add('text-danger');
      status.textContent = 'Проверьте промокод. Для демо используйте DEMO10.';
      input.focus();
      return;
    }
    clearError();
    setPromo(true);
    status.textContent = 'Промокод применён. Скидка 10%.';
    remove.focus();
  });
  remove.addEventListener('click', () => {
    setPromo(false);
    input.value = '';
    status.textContent = 'Промокод убран.';
    input.focus();
  });
}

function renderCart() {
  const list = document.querySelector('#cartItems');
  if (!list) return;
  const items = getCart();
  document.querySelector('#cartQuantity').textContent = '· ' + items.length;
  renderPricing();
  document.querySelector('#cartContent').hidden = items.length === 0;
  document.querySelector('#cartEmpty').hidden = items.length > 0;
  list.replaceChildren(...items.map(product => {
    const item = element('li', 'shop-cart-item');
    const link = element('a', 'text-link', product.title);
    link.href = 'product.html?id=' + product.id;
    const remove = element('button', 'btn btn-outline-light', 'Удалить');
    remove.type = 'button';
    remove.dataset.removeCart = product.id;
    remove.setAttribute('aria-label', 'Удалить — ' + product.title);
    item.append(link, element('span', 'entry-price', priceText(product)), remove);
    return item;
  }));
}

export function initCart(notify) {
  initPromo();
  refresh();
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== promoKey && event.key !== null) return;
    ids = readIds(key, available);
    promoApplied = readPromo();
    refresh();
    document.dispatchEvent(new Event('cart:change'));
  });
  document.addEventListener('click', event => {
    const add = event.target.closest('[data-add-cart]');
    const remove = event.target.closest('[data-remove-cart]');
    if (add && available.has(add.dataset.addCart)) {
      const id = add.dataset.addCart;
      const product = products.find(item => item.id === id);
      if (ids.has(id)) {
        const scope = add.closest('dialog') || document;
        const link = scope.querySelector('[data-open-cart], .header-cart');
        if (scope === document) {
          location.href = 'cart.html';
        } else {
          link?.focus();
          const status = scope.querySelector('[data-quick-status]');
          if (status) status.textContent = 'Услуга уже в корзине.';
        }
        return;
      }
      ids.add(id);
      update();
      const status = add.closest('dialog')?.querySelector('[data-quick-status]');
      if (status) status.textContent = 'Услуга добавлена в корзину.';
      else notify('Добавлено в корзину: ' + product.title);
    }
    if (remove && ids.delete(remove.dataset.removeCart)) {
      const focusIndex = [...document.querySelectorAll('[data-remove-cart]')].indexOf(remove);
      update();
      const targets = [...document.querySelectorAll('[data-remove-cart]')];
      (targets[focusIndex] || targets.at(-1) || document.querySelector('#cartEmpty a'))?.focus();
      document.querySelector('#cartStatus').textContent = 'Услуга удалена. В корзине: ' + ids.size + '.';
    }
  });
}
