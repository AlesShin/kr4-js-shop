import { getCart, syncCartButtons } from './cart.js';
import { products } from './data.js';
import { element, money, priceText } from './dom.js';
import { openDialog } from './modal.js';

const optionsByGoal = {
  website: [
    ['website-card', 'Подойдёт, если достаточно нескольких страниц об услугах и контактах.'],
    ['landing-page', 'Подойдёт для запуска одного предложения с формой заявки.'],
    ['corporate-site', 'Вариант для компании с несколькими направлениями и разделами.']
  ],
  store: [
    ['ecommerce', 'Включает каталог, корзину и оформление заказа.']
  ],
  redesign: [
    ['promo-redesign', 'Подойдёт, если нужно обновить дизайн и упростить подачу заявки.'],
    ['website-upgrade', 'Подойдёт для точечных изменений существующего сайта.']
  ],
  search: [
    ['seo-yandex', 'Вариант для ежемесячного продвижения в Яндексе.'],
    ['seo-google', 'Вариант для ежемесячного продвижения в Google.']
  ],
  brand: [
    ['brand-visual', 'Для нового логотипа, шрифтов и цветовой палитры.'],
    ['brandbook', 'Для фирменного стиля с правилами его применения.']
  ],
  automation: [
    ['custom-solutions', 'Подходит для личных кабинетов, интеграций и автоматизации.']
  ]
};

function recommend(goal, budget) {
  const candidates = (optionsByGoal[goal] || []).map(([id, reason]) => ({
    product: products.find(item => item.id === id),
    reason
  })).filter(({ product }) => product);
  const priced = candidates.filter(({ product }) => product.isAvailable);
  const matching = priced.filter(({ product }) => product.price <= budget);
  const quotes = candidates.filter(({ product }) => !product.isAvailable);
  const cheapest = priced.reduce((result, entry) =>
    !result || entry.product.price < result.product.price ? entry : result, null);
  return { matching, quotes, aboveBudget: matching.length ? null : cheapest };
}

function resultCard({ product, reason }, aboveBudget = false) {
  const item = element('article', 'advisor-result');
  const title = element('h4', 'h6 mb-0', product.title);
  const price = element('p', 'advisor-price mb-0', priceText(product));
  const description = element('p', 'small text-body-secondary mb-0', reason);
  const actions = element('div', 'advisor-result-actions');
  const details = element('a', 'btn btn-outline-light', 'Подробнее');
  details.href = 'product.html?id=' + product.id;
  details.setAttribute('aria-label', 'Подробнее — ' + product.title);
  actions.append(details);
  if (!product.isAvailable) {
    const quote = element('a', 'btn btn-primary', 'Запросить оценку');
    quote.href = 'order.html?service=' + product.id;
    quote.setAttribute('aria-label', 'Запросить оценку — ' + product.title);
    actions.append(quote);
  } else if (!aboveBudget) {
    const add = element('button', 'btn btn-primary');
    add.type = 'button';
    add.dataset.addCart = product.id;
    actions.append(add);
  }
  item.append(title, price, description, actions);
  return item;
}

export function initAdvisor() {
  const dialog = document.querySelector('#serviceAdvisor');
  if (!dialog) return;
  const form = dialog.querySelector('#advisorForm');
  const goalFields = dialog.querySelector('#advisorGoal');
  const budgetFields = dialog.querySelector('#advisorBudget');
  const result = dialog.querySelector('#advisorResults');
  const list = dialog.querySelector('#advisorResultList');
  const note = dialog.querySelector('#advisorResultNote');
  const status = dialog.querySelector('[data-quick-status]');
  const cartLink = dialog.querySelector('[data-open-cart]');
  const body = dialog.querySelector('.modal-body');
  const headings = [...dialog.querySelectorAll('legend, #advisorResultTitle')];
  let step = 0;

  function focusStep() {
    body.scrollTop = 0;
    headings[step].focus({ preventScroll: true });
  }

  function showStep(nextStep) {
    step = nextStep;
    goalFields.hidden = goalFields.disabled = step !== 0;
    budgetFields.hidden = budgetFields.disabled = step !== 1;
    form.hidden = step === 2;
    result.hidden = step !== 2;
    dialog.querySelector('#advisorBack').hidden = step !== 1;
    dialog.querySelector('#advisorProgress').textContent = 'Шаг ' + (step + 1) + ' из 2';
    dialog.querySelector('#advisorNext').textContent = step === 0 ? 'Далее' : 'Подобрать услуги';
    focusStep();
  }

  function showResults() {
    const budgetValue = form.elements.budget.value;
    const budget = budgetValue === 'any' ? Infinity : Number(budgetValue);
    const { matching, quotes, aboveBudget } = recommend(form.elements.goal.value, budget);
    const suffix = form.elements.goal.value === 'search' ? ' в месяц' : '';
    let message = 'Подобрали услуги под вашу задачу.';
    if (Number.isFinite(budget)) {
      const limit = 'до ' + money(budget) + suffix;
      message = matching.length
        ? 'Подобрали услуги со стартовой ценой ' + limit + '.'
        : 'В каталоге пока нет услуги со стартовой ценой ' + limit + '.';
    }
    note.textContent = message;
    list.replaceChildren(...matching.map(entry => resultCard(entry)));
    if (aboveBudget) {
      list.append(element('h4', 'small advisor-group', 'Ближайший вариант дороже бюджета'), resultCard(aboveBudget, true));
    }
    if (quotes.length) {
      list.append(element('h4', 'small advisor-group', 'Стоимость после оценки'), ...quotes.map(entry => resultCard(entry)));
    }
    status.textContent = '';
    cartLink.hidden = getCart().length === 0;
    syncCartButtons();
    showStep(2);
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (step === 0) {
      const monthly = form.elements.goal.value === 'search';
      dialog.querySelector('#advisorLimitLabel').textContent = monthly ? 'Бюджет в месяц' : 'Бюджет на услугу';
      dialog.querySelector('#advisorBudgetHint').textContent = monthly
        ? 'SEO в каталоге оплачивается ежемесячно.'
        : 'Сравним бюджет со стартовой ценой в каталоге.';
      showStep(1);
    } else {
      showResults();
    }
  });
  dialog.querySelector('#advisorBack').addEventListener('click', () => showStep(0));
  dialog.querySelector('#advisorEdit').addEventListener('click', () => showStep(0));
  dialog.querySelector('#advisorReset').addEventListener('click', () => {
    form.reset();
    showStep(0);
  });
  dialog.addEventListener('dialog:open', focusStep);
  list.addEventListener('click', event => {
    if (event.target.closest('[data-add-cart]')) cartLink.hidden = false;
  });

  if (location.hash === '#advisor') {
    document.querySelector('#advisorTrigger').focus({ preventScroll: true });
    openDialog(dialog);
  }
}
