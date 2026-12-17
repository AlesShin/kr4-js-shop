import { categories, products } from './data.js';
import { portfolioCases } from './cases.js';
import { element, normalize } from './dom.js';
import { openDialog } from './modal.js';
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initExperience() {
  initSiteHeader();
  initSiteSearch();
  initPortfolio();
  initComparison();
  initWorkflow();
}

function initSiteHeader() {
  const header = document.querySelector('.site-header');
  const menu = header?.querySelector('#mainNavbar');
  const toggle = header?.querySelector('.navbar-toggler');
  if (!menu || !toggle) return;

  const compact = matchMedia('(max-width:1199px)');
  const scrollThreshold = 12;
  let previousY = Math.max(0, window.scrollY);
  let distance = 0;
  header.classList.toggle('is-scrolled', previousY > scrollThreshold);
  function setOpen(open) {
    if (!open && menu.contains(document.activeElement)) toggle.focus({ preventScroll: true });
    menu.classList.toggle('show', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  }
  toggle.addEventListener('click', () => setOpen(!menu.classList.contains('show')));
  compact.addEventListener('change', () => setOpen(false));
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('show')) {
      setOpen(false);
      toggle.focus();
    }
  });

  window.addEventListener('scroll', () => {
    const currentY = Math.max(0, window.scrollY);
    const change = currentY - previousY;
    previousY = currentY;
    header.classList.toggle('is-scrolled', currentY > scrollThreshold);
    if (currentY <= scrollThreshold) header.classList.remove('is-hidden');
    if (!change) return;

    distance = Math.sign(change) === Math.sign(distance) ? distance + change : change;
    if (Math.abs(distance) < scrollThreshold) return;
    if (compact.matches && menu.classList.contains('show')) setOpen(false);
    header.classList.toggle('is-hidden', currentY > scrollThreshold && distance > 0);
    distance = 0;
  }, { passive: true });
}

function initSiteSearch() {
  const modalElement = document.getElementById('siteSearchModal');
  if (!modalElement) return;
  const input = document.getElementById('siteSearchInput');
  const results = document.getElementById('siteSearchResults');
  const status = document.getElementById('siteSearchStatus');
  const pages = [
    {title:'Главная',description:'Веб-студия, разработка сайтов, дизайн и преимущества DualStack.',url:'index.html'},
    {title:'Услуги',description:'Разработка, доработки, SEO и фирменный стиль. Состав работ и цены.',url:'catalog.html'},
    {title:'О компании',description:'Как студия работает с задачей, от первого разговора до запуска.',url:'about.html'},
    {title:'Портфолио',description:'Кабинет DualStack, инструменты студии и концепты сайтов, веб-сервисов и брендинга.',url:'portfolio.html'},
    {title:'Обсудить проект',description:'Выберите услугу и расскажите, что хотите сделать.',url:'order.html'},
    {title:'Контакты и время работы',description:'+7 (916) 212-25-32 · info@dualstack.ru · Пн–Пт, 10:00–19:00 МСК',keywords:'телефон почта часы работы график контакты',url:'contacts.html'},
    {title:'Корзина',description:'Выбранные услуги и предварительная стоимость заказа.',url:'cart.html'},
  ].map(item => ({...item,type:'Страница'}));
  const services = products.map(product => ({
    title: product.title,
    description: categories[product.category] + '. ' + product.summary,
    keywords: product.description,
    url: 'product.html?id=' + product.id,
    type: 'Услуга'
  }));
  const projects = portfolioCases.map(project => ({title:project.title,description:project.short,keywords:project.label,url:`portfolio.html?project=${project.id}`,type:project.status || 'Концепт'}));
  const index = [...pages,...services,...projects];
  function render() {
    const query = normalize(input.value);
    if (query.length < 2) {
      results.replaceChildren();
      status.textContent = 'Введите хотя бы два символа, чтобы найти страницу, услугу или проект.';
      return;
    }
    const tokens = query.split(/\s+/).filter(Boolean);
    const found = index.filter(item => tokens.every(token => normalize(item.title+' '+item.description+' '+(item.keywords||'')).includes(token)))
      .sort((a,b) => Number(normalize(b.title).includes(query)) - Number(normalize(a.title).includes(query)));
    status.textContent = found.length ? `Найдено: ${found.length}. Показано: ${Math.min(12,found.length)}.` : 'Ничего не найдено. Попробуйте другое название или направление.';
    results.replaceChildren(...found.slice(0, 12).map(item => {
      const link = element('a', 'search-result');
      link.href = item.url;
      const arrow = element('i', '', '↗');
      arrow.setAttribute('aria-hidden', 'true');
      link.append(element('span', 'search-result-type', item.type), element('strong', '', item.title), element('span', '', item.description), arrow);
      return link;
    }));
  }
  input.addEventListener('input', render);
  modalElement.addEventListener('dialog:open', () => { input.focus(); render(); });
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openDialog(modalElement);
    }
  });
}

function initPortfolio() {
  const grid = document.getElementById('portfolioGrid');
  if (!grid) return;
  const items = [...grid.children];
  document.querySelectorAll('[data-case-filter]').forEach(button => {
    button.addEventListener('click', () => {
      const before = new Map(items.map(item => [item,item.getBoundingClientRect()]));
      const filter = button.dataset.caseFilter;
      document.querySelectorAll('[data-case-filter]').forEach(chip => {
        const active = chip === button;
        chip.classList.toggle('active', active);
        chip.setAttribute('aria-pressed', String(active));
      });
      let count = 0;
      items.forEach(item => {
        const show = filter === 'all' || item.dataset.caseCategory === filter;
        item.getAnimations().forEach(animation => animation.cancel());
        item.hidden = !show;
        if (!show) return;
        count++;
        const after = item.getBoundingClientRect();
        const first = before.get(item);
        if (!reducedMotion()) {
          item.animate([
            {transform:`translate(${first.width ? first.left-after.left : 0}px, ${first.width ? first.top-after.top : 16}px)`,opacity:first.width ? 1 : 0},
            {transform:'translate(0,0)',opacity:1},
          ], {duration:420,easing:'cubic-bezier(.2,.75,.25,1)'});
        }
        item.querySelector('[data-reveal]')?.classList.add('is-visible');
      });
      document.getElementById('caseCount').textContent = `${count} ${count===1?'проект':count<5?'проекта':'проектов'}`;
    });
  });
  function fillCase(id) {
    const project = portfolioCases.find(item => item.id === id);
    if (!project) return false;
    document.getElementById('caseTitle').textContent = project.title;
    const content = document.getElementById('caseContent');
    const list = element('ul', 'text-body-secondary');
    list.append(...project.details.map(detail => element('li', 'mb-2', detail)));
    const cover = grid.querySelector(`[data-case-id="${project.id}"] .portfolio-image`)?.firstElementChild?.cloneNode(true);
    content.replaceChildren(element('p', 'eyebrow', project.label), element('p', 'lead', project.description), element('h3', 'h6 mt-4', 'В проекте'), list);
    if (cover) {
      cover.classList.add('case-modal-image', 'mb-4');
      content.prepend(cover);
    }
    if (project.demo) {
      const link = element('a', 'studio-link', project.action + ' ↗');
      link.href = project.demo;
      content.append(link);
    }
    const hasService = products.some(item => item.id === project.service);
    document.getElementById('caseService').href = hasService ? 'product.html?id=' + project.service : 'catalog.html';
    document.getElementById('caseOrder').href = hasService ? 'order.html?service=' + project.service : 'order.html';
    return true;
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-case-open]');
    if (button) fillCase(button.dataset.caseOpen);
  });
  const requested = new URLSearchParams(location.search).get('project');
  if (requested && fillCase(requested)) openDialog(document.getElementById('caseModal'));
}

function initComparison() {
  const range = document.getElementById('compareRange');
  if (!range) return;
  const comparison = document.getElementById('designComparison');
  function update() {
    comparison.style.setProperty('--compare', range.value+'%');
    range.setAttribute('aria-valuetext', `Черновой вариант ${range.value} процентов, готовый дизайн ${100-Number(range.value)} процентов`);
  }
  range.addEventListener('input', update);
  update();
}

function initWorkflow() {
  const buttons = [...document.querySelectorAll('button.workflow-step[data-stage]')];
  if (!buttons.length) return;
  const stages = [
    ['Решаем, что будет на сайте','Составляем список страниц, решаем, что на них будет и как посетители найдут нужное.','Список страниц и план работ','01 / Структура'],
    ['Рисуем основные страницы','Подбираем цвета и шрифты, показываем макеты. Согласуем оформление до разработки.','Макеты и правила оформления','02 / Дизайн'],
    ['Собираем сайт по макетам','Верстаем страницы, подключаем формы и проверяем, как всё работает на телефоне и компьютере.','Тестовая версия сайта','03 / Разработка'],
    ['Проверяем сайт и публикуем','Проверяем ссылки, формы и другие основные действия. После публикации передаём доступы и инструкции.','Сайт и инструкции по работе с ним','04 / Запуск'],
  ];
  function select(index, focus=false) {
    buttons.forEach((button,i)=>{button.classList.toggle('active',i===index);button.setAttribute('aria-selected',String(i===index));button.tabIndex=i===index?0:-1;});
    const [title,text,output,state] = stages[index];
    document.getElementById('workflowTitle').textContent=title;
    document.getElementById('workflowText').textContent=text;
    document.getElementById('workflowOutput').textContent=output;
    document.getElementById('workflowState').textContent=state;
    document.getElementById('workflowPanel').setAttribute('aria-labelledby',buttons[index].id);
    document.querySelector('[data-workflow-board]').dataset.workflowBoard=index;
    if(!reducedMotion())document.querySelector('.workflow-copy').animate([{opacity:.2,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing:'ease-out'});
    if(focus)buttons[index].focus();
  }
  buttons.forEach((button,index)=>{
    button.addEventListener('click',()=>select(index));
    button.addEventListener('keydown',event=>{let next=index;if(['ArrowDown','ArrowRight'].includes(event.key))next=(index+1)%buttons.length;else if(['ArrowUp','ArrowLeft'].includes(event.key))next=(index+buttons.length-1)%buttons.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=buttons.length-1;else return;event.preventDefault();select(next,true);});
  });
}
