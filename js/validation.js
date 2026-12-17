import { cartPricing, clearCart, getCart } from './cart.js';
import { products, categories } from './data.js';
import { element, money } from './dom.js';
import { openDialog } from './modal.js';

const extras = { seo: { title: 'SEO-аудит', price: 5000 }, content: { title: 'Подготовка контента', price: 8000 } };
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

function phoneValid(value) {
  const digits = value.replace(/\D/g, '');
  return /^[\d+ ()-]+$/.test(value) && (digits.length === 10 || /^[78]\d{10}$/.test(digits));
}

export function validateContact(field) {
  if (!field.value.trim()) return false;
  if (field.type === 'email') return field.validity.valid && emailPattern.test(field.value.trim());
  return field.validity.valid && field.value.trim().length >= Math.max(1, field.minLength);
}

export function initOrder() {
  const form = document.querySelector('#orderForm');
  if (!form) return;
  const fields = form.elements;
  const formErrors = document.querySelector('#formErrors');
  const success = document.querySelector('#orderSuccess');
  const dialog = document.querySelector('#confirmModal');
  const confirm = document.querySelector('#confirmOrder');
  const params = new URLSearchParams(location.search);
  const cartMode = params.get('source') === 'cart' && getCart().length > 0;
  const cartOption = 'cart';
  let selectionReset = '';
  let pending = null;

  for (const [id, title] of Object.entries(categories)) {
    const group = element('optgroup');
    group.label = title;
    products.filter(product => product.category === id).forEach(product => {
      const option = element('option', '', product.title);
      option.value = product.id;
      group.append(option);
    });
    fields.service.append(group);
  }
  if (cartMode) {
    const option = element('option', '', 'Все услуги из корзины');
    option.value = cartOption;
    fields.service.add(option, 1);
    selectionReset = cartOption;
  } else if (products.some(product => product.id === params.get('service'))) {
    selectionReset = params.get('service');
  }
  fields.service.value = selectionReset;
  const banner = document.querySelector('#orderCartBanner');
  if (params.get('source') === 'cart') {
    banner.hidden = false;
    banner.textContent = cartMode ? 'В заявку добавлены услуги из корзины. Состав можно проверить перед подтверждением.' : 'Корзина пуста. Выберите услугу в форме или вернитесь в каталог.';
  }

  const checked = [fields.service, fields.project, fields.deadline, fields.brief, fields.name, fields.email, fields.phone, fields.agreement];
  const feedback = new Map();
  for (const input of checked) {
    const error = input.name === 'phone' ? document.querySelector('#phoneError') : input.parentElement.querySelector('.invalid-feedback');
    if (!error.id) error.id = input.id + '-error';
    feedback.set(input, error);
    error.hidden = true;
    input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), error.id].filter(Boolean).join(' '));
  }

  function hasError(input) {
    const value = input.value.trim();
    if (input === fields.phone) return !value ? fields.contact.value === 'phone' : !phoneValid(value);
    if (input === fields.deadline) return !!value && value < input.min;
    if (input === fields.agreement) return !input.checked;
    if (input === fields.service) return !value || (value === cartOption && !getCart().length);
    return !validateContact(input);
  }

  function setError(input, invalid) {
    if (invalid) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    input.classList.toggle('is-invalid', invalid);
    feedback.get(input).hidden = !invalid;
  }

  function selection() {
    return fields.service.value === cartOption ? getCart() : products.filter(product => product.id === fields.service.value);
  }
  function totals() {
    const options = [...form.querySelectorAll('[name="extra"]:checked')].map(input => extras[input.value]);
    const additional = options.reduce((sum, item) => sum + item.price, 0);
    const items = selection();
    const { total, discount } = cartPricing(items, fields.service.value === cartOption);
    return { items, options, additional, discount, total: total + additional };
  }
  function renderSummary() {
    const { items, additional, discount, total } = totals();
    const isCart = fields.service.value === cartOption;
    const labels = items.map(product => product.title);
    const hasPrice = items.length > 0 && items.every(product => product.price);
    document.querySelector('#summaryService').textContent = isCart ? 'Услуги из корзины' : labels[0] || (fields.service.value === 'consultation' ? 'Консультация' : 'Выберите услугу');
    document.querySelector('#summaryDescription').textContent = isCart ? 'Позиции из корзины, один заказ.' : items[0]?.summary || 'Расчёт зависит от выбранной услуги.';
    document.querySelector('#orderEditCart').hidden = !isCart;
    const lines = isCart ? labels : items[0]?.bullets || [];
    document.querySelector('#summaryFeatures').replaceChildren(...lines.map(line => element('p', 'mb-2', line)));
    document.querySelector('#summaryExtras').textContent = money(additional);
    const discountLine = document.querySelector('#summaryDiscount');
    discountLine.textContent = 'Учебная скидка: −' + money(discount);
    discountLine.hidden = !discount;
    document.querySelector('#summaryTotal').textContent = hasPrice ? 'от ' + money(total) : 'По запросу';
    document.querySelector('#briefCount').textContent = fields.brief.value.length + ' / 2000';
    const call = fields.contact.value === 'phone';
    fields.phone.required = call;
    document.querySelector('#phoneHint').textContent = (call ? 'Обязательно для звонка. ' : 'Необязательно. ') + 'Введите 10 цифр после +7.';
  }

  const now = new Date();
  const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(part => String(part).padStart(2, '0')).join('-');
  fields.deadline.min = date;
  form.addEventListener('input', event => {
    if (feedback.has(event.target) && event.target.hasAttribute('aria-invalid')) setError(event.target, hasError(event.target));
    if (![...feedback.values()].some(error => !error.hidden)) formErrors.hidden = true;
    renderSummary();
  });
  form.addEventListener('change', event => {
    renderSummary();
    if (event.target === fields.contact && fields.phone.hasAttribute('aria-invalid')) setError(fields.phone, hasError(fields.phone));
  });
  form.addEventListener('reset', () => window.setTimeout(() => {
    fields.service.value = selectionReset;
    checked.forEach(input => setError(input, false));
    formErrors.hidden = true;
    renderSummary();
  }));

  form.addEventListener('submit', event => {
    event.preventDefault();
    success.hidden = true;
    const invalid = checked.filter(input => {
      const error = hasError(input);
      setError(input, error);
      return error;
    });
    formErrors.hidden = !invalid.length;
    if (invalid.length) {
      formErrors.textContent = 'Проверьте отмеченные поля. Ошибок: ' + invalid.length + '.';
      invalid[0].focus();
      return;
    }
    const { items, options, discount, total } = totals();
    pending = {
      fromCart: fields.service.value === cartOption,
      project: fields.project.value.trim(),
      brief: fields.brief.value.trim(),
      contact: fields.name.value.trim() + ' · ' + fields.email.value.trim(),
      phone: fields.phone.value.trim(),
      deadline: fields.deadline.value,
      services: items.length ? items.map(product => product.title).join(', ') : 'Консультация',
      total: items.length > 0 && items.every(product => product.price) ? 'от ' + money(total) : 'По запросу',
      options: options.map(option => option.title).join(', '),
      discount: discount ? '−' + money(discount) : ''
    };
    const pairs = [['Услуги', pending.services], ['Контакты', pending.contact], ['Телефон', pending.phone], ['Срок', pending.deadline], ['Опции', pending.options], ['Скидка', pending.discount], ['Расчёт', pending.total]];
    const summary = element('dl', 'shop-summary-fields');
    for (const [label, value] of pairs.filter(([, value]) => value)) summary.append(element('dt', '', label), element('dd', '', value));
    document.querySelector('#confirmContent').replaceChildren(element('h3', 'h4', pending.project), element('p', 'shop-brief', pending.brief), summary);
    openDialog(dialog);
  });

  confirm.addEventListener('click', () => {
    if (!pending || confirm.disabled) return;
    confirm.disabled = true;
    confirm.textContent = 'Готовим заявку…';
    dialog.setAttribute('aria-busy', 'true');
    window.setTimeout(() => {
      const { project, fromCart } = pending;
      if (fromCart) {
        clearCart();
        fields.service.querySelector('[value="cart"]').remove();
        selectionReset = '';
        banner.hidden = true;
      }
      pending = null;
      form.reset();
      dialog.close();
      dialog.removeAttribute('aria-busy');
      confirm.disabled = false;
      confirm.textContent = 'Подтвердить заявку';
      success.textContent = 'Заявка подготовлена. Проект: «' + project + '». Учебная проверка завершена.';
      success.hidden = false;
      success.focus();
    }, 400);
  });
  document.addEventListener('cart:change', renderSummary);
  dialog.addEventListener('cancel', event => { if (confirm.disabled) event.preventDefault(); });
  renderSummary();
}
