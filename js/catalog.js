import { categories, products } from './data.js';
import { element, normalize, priceText, readIds, saveIds } from './dom.js';
import { syncCartButtons } from './cart.js';
import { openDialog } from './modal.js';
import { productStatus } from './pricing.js';

const lookup = new Map(products.map(product => [product.id, product]));
const favoriteKey = 'dualstack.kr4.favorites';
let favorites = readIds(favoriteKey, lookup);

function refreshFavorites() {
  const count = document.querySelector('#favoriteCount');
  if (count) count.textContent = favorites.size;
  for (const button of document.querySelectorAll('[data-favorite]')) {
    const favorite = favorites.has(button.dataset.favorite);
    button.setAttribute('aria-pressed', String(favorite));
    button.setAttribute('aria-label', (favorite ? 'Убрать из избранного — ' : 'В избранное — ') + lookup.get(button.dataset.favorite).title);
    if (button.id === 'productFavorite') button.textContent = favorite ? 'В избранном' : 'В избранное';
  }
}

function serviceCard(product, heading) {
  const item = element('div', 'col-12 col-md-6 col-lg-4 service-item');
  item.dataset.id = product.id;
  item.dataset.category = product.category;
  const article = element('article', 'card service-card h-100');
  const art = element('div', 'service-art');
  const image = element('img');
  image.src = 'images/' + product.category + '.svg';
  image.alt = '';
  image.width = 800;
  image.height = 440;
  image.loading = 'lazy';
  const badge = element('span', 'badge rounded-pill service-badge', categories[product.category]);
  const favorite = element('button', 'favorite btn', '♡');
  favorite.type = 'button';
  favorite.dataset.favorite = product.id;
  favorite.title = 'Избранное';
  art.append(image, badge, favorite);

  const body = element('div', 'card-body d-flex flex-column p-4');
  const title = element(heading, 'h4 card-title');
  const link = element('a', '', product.title);
  link.href = 'product.html?id=' + product.id;
  title.append(link);
  const summary = element('p', 'card-text text-body-secondary small flex-grow-1', product.summary);
  const priceRow = element('div', 'd-flex align-items-center justify-content-between gap-2');
  const quick = element('button', 'btn quick-button', '↗');
  quick.type = 'button';
  quick.dataset.quick = product.id;
  quick.title = 'Быстрый просмотр';
  quick.setAttribute('aria-label', 'Быстрый просмотр — ' + product.title);
  priceRow.append(element('span', 'price fw-semibold', priceText(product)), quick);
  const actions = element('div', 'shop-card-actions mt-3');
  const details = element('a', 'btn btn-outline-light', 'Подробнее');
  details.href = link.href;
  const cart = element('button', 'btn btn-primary entry-cart');
  cart.type = 'button';
  cart.dataset.addCart = product.id;
  actions.append(details);
  if (product.isAvailable) actions.append(cart);
  body.append(title, summary, priceRow, actions);
  article.append(art, body);
  item.append(article);
  return item;
}

function renderCards(grid, entries) {
  const heading = grid.id === 'catalogGrid' ? 'h2' : 'h3';
  grid.replaceChildren(...entries.map(product => serviceCard(product, heading)));
  refreshFavorites();
  syncCartButtons();
}

function initFilters() {
  const form = document.querySelector('#filterForm');
  if (!form) return () => {};
  const grid = document.querySelector('#catalogGrid');
  const count = document.querySelector('#resultsCount');
  const empty = document.querySelector('#emptyState');
  const { q, category, sort } = form.elements;
  const onlyFavorites = document.querySelector('#onlyFavorites');
  const params = new URLSearchParams(location.search);
  const initialCategory = params.get('category');
  if (Object.hasOwn(categories, initialCategory)) category.value = initialCategory;
  if ([...sort.options].some(option => option.value === params.get('sort'))) sort.value = params.get('sort');
  q.value = (params.get('q') || '').slice(0, q.maxLength);
  onlyFavorites.checked = params.get('favorites') === '1';

  function render() {
    const query = normalize(q.value);
    const matching = products.filter(product =>
      normalize(product.title).includes(query) &&
      (category.value === 'all' || product.category === category.value) &&
      (!onlyFavorites.checked || favorites.has(product.id))
    );
    const entries = [...matching];
    if (sort.value === 'name') entries.sort((left, right) => left.title.localeCompare(right.title, 'ru'));
    if (sort.value.startsWith('price-')) {
      const direction = sort.value === 'price-asc' ? 1 : -1;
      entries.sort((left, right) =>
        Number(left.price === 0) - Number(right.price === 0) || direction * (left.price - right.price)
      );
    }
    renderCards(grid, entries);
    count.textContent = 'Найдено: ' + entries.length + ' из ' + products.length;
    empty.hidden = entries.length > 0;
    const next = new URLSearchParams();
    if (params.get('practice') === '1') next.set('practice', '1');
    if (query) next.set('q', q.value.trim());
    if (category.value !== 'all') next.set('category', category.value);
    if (sort.value !== 'default') next.set('sort', sort.value);
    if (onlyFavorites.checked) next.set('favorites', '1');
    const path = location.pathname + (next.size ? '?' + next : '') + location.hash;
    if (path !== location.pathname + location.search + location.hash) history.replaceState(null, '', path);
  }
  q.addEventListener('input', render);
  form.addEventListener('change', render);
  form.addEventListener('submit', event => { event.preventDefault(); render(); });
  form.addEventListener('reset', () => window.setTimeout(() => {
    render();
    if (empty.contains(document.activeElement) || document.activeElement === document.body) q.focus();
  }));
  render();
  return () => { if (onlyFavorites.checked) render(); };
}

function initProduct() {
  const details = document.querySelector('#productDetails');
  if (!details) return;
  const id = new URLSearchParams(location.search).get('id');
  const product = lookup.get(id ?? 'landing-page');
  if (!product) {
    ['productDetails', 'productInfo', 'relatedSection'].forEach(name => {
      document.getElementById(name).hidden = true;
    });
    document.querySelector('#productCrumb').textContent = 'Услуга не найдена';
    document.querySelector('#missingProduct').hidden = false;
    document.title = 'Услуга не найдена — DualStack';
    return;
  }
  const category = categories[product.category];
  document.title = product.title + ' — DualStack';
  document.querySelector('#productTitle').textContent = product.title;
  document.querySelector('#productCrumb').textContent = product.title;
  document.querySelector('#productCategory').textContent = category;
  document.querySelector('#visualCategory').textContent = category;
  const productImage = document.querySelector('#productImage');
  productImage.src = 'images/' + product.category + '.svg';
  productImage.alt = 'Иллюстрация направления «' + category + '»';
  document.querySelector('#productDescription').textContent = product.description;
  document.querySelector('#productPrice').textContent = priceText(product);
  document.querySelector('#productCart').dataset.addCart = product.id;
  document.querySelector('#productCart').hidden = !product.isAvailable;
  document.querySelector('#productFavorite').dataset.favorite = product.id;
  for (const link of document.querySelectorAll('#productOrder, #resultOrder')) link.href = 'order.html?service=' + product.id;
  document.querySelector('#productHighlights').replaceChildren(...product.bullets.map(item => element('li', '', item)));
  const fields = [
    ['Направление', category],
    ['Формат', product.monthly ? 'Ежемесячное продвижение' : 'Индивидуальный проект'],
    ['Стоимость', priceText(product)],
    ['В корзине', productStatus(product)]
  ];
  document.querySelector('#specRows').replaceChildren(...fields.map(([label, text]) => {
    const row = element('tr');
    const heading = element('th', '', label);
    heading.scope = 'row';
    row.append(heading, element('td', '', text));
    return row;
  }));
  const related = products.filter(item => item.id !== product.id);
  const same = related.filter(item => item.category === product.category);
  const other = related.filter(item => item.category !== product.category);
  renderCards(document.querySelector('#relatedGrid'), [...same, ...other].slice(0, 3));
}

export function initCatalog() {
  const updateFilter = initFilters();
  initProduct();
  refreshFavorites();
  document.addEventListener('click', event => {
    const favorite = event.target.closest('[data-favorite]');
    const quick = event.target.closest('[data-quick]');
    if (favorite) {
      const id = favorite.dataset.favorite;
      if (!favorites.delete(id)) favorites.add(id);
      saveIds(favoriteKey, favorites);
      refreshFavorites();
      updateFilter();
      if (!favorite.isConnected) document.querySelector('#onlyFavorites').focus();
    }
    if (quick) {
      const product = lookup.get(quick.dataset.quick);
      const dialog = document.querySelector('#quickModal');
      const body = document.querySelector('#quickContent');
      const scope = element('ul', 'text-body-secondary');
      scope.append(...product.bullets.map(item => element('li', '', item)));
      const status = element('p', 'small mb-0');
      status.dataset.quickStatus = '';
      status.setAttribute('role', 'status');
      document.querySelector('#quickTitle').textContent = product.title;
      body.replaceChildren(element('p', 'eyebrow', categories[product.category]), element('p', 'lead', product.description), element('p', 'h3 my-4', priceText(product)), scope, status);
      document.querySelector('#quickDetails').href = 'product.html?id=' + product.id;
      document.querySelector('#quickOrder').dataset.addCart = product.id;
      document.querySelector('#quickOrder').hidden = !product.isAvailable;
      syncCartButtons();
      openDialog(dialog);
    }
  });
  window.addEventListener('storage', event => {
    if (event.key !== favoriteKey && event.key !== null) return;
    favorites = readIds(favoriteKey, lookup);
    refreshFavorites();
    updateFilter();
  });
}
