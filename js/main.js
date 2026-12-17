import { initCart } from './cart.js';
import { initAdvisor } from './advisor.js';
import { initCatalog } from './catalog.js';
import { initExperience } from './experience.js';
import { initDialogs, initTabs } from './modal.js';
import { initOrder } from './validation.js';
import { products } from './data.js';
import { money, priceText } from './dom.js';
import { demoPromo, discountAmount, productStatus, productSummary } from './pricing.js';

function showPracticeExample() {
  const output = document.querySelector('#practiceOutput');
  if (!output || new URLSearchParams(location.search).get('practice') !== '1') return;
  const product = products.find(item => item.isAvailable);
  const discount = discountAmount(product.price, demoPromo.percent);
  const description = productSummary(product);
  console.table({
    Позиция: product.title,
    Цена: priceText(product),
    Скидка: money(discount),
    Статус: productStatus(product),
    Описание: description
  });
  output.textContent = description + '. Пример расчёта со скидкой: ' + money(product.price - discount) + '.';
  output.hidden = false;
}

function notify(message) {
  const toast = document.querySelector('#appToast');
  if (!toast) return;
  const text = toast.querySelector('.toast-body');
  text.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(notify.hideTimer);
  notify.hideTimer = window.setTimeout(() => toast.classList.remove('show'), 4500);
}

function initFaq() {
  const faq = document.querySelector('#faq');
  if (!faq) return;
  const buttons = [...faq.querySelectorAll('[aria-controls]')];
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      for (const item of buttons) {
        const expanded = item === button && open;
        item.setAttribute('aria-expanded', String(expanded));
        item.classList.toggle('collapsed', !expanded);
        document.getElementById(item.getAttribute('aria-controls')).classList.toggle('show', expanded);
      }
    });
  }
}

function initPage() {
  const dismiss = document.querySelector('[data-ui-dismiss="toast"]');
  dismiss?.addEventListener('click', () => dismiss.closest('.toast').classList.remove('show'));
  const back = document.querySelector('#backToTop');
  if (back) {
    const sync = () => { back.hidden = window.scrollY < 120; };
    window.addEventListener('scroll', sync, { passive: true });
    back.addEventListener('click', () => {
      document.querySelector('#main').focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
    sync();
  }
  const reveals = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.08 });
    document.documentElement.classList.add('motion-ready');
    reveals.forEach(node => observer.observe(node));
  } else {
    reveals.forEach(node => node.classList.add('is-visible'));
  }
}

initDialogs();
initTabs();
initCatalog();
initCart(notify);
initAdvisor();
initOrder();
initExperience();
initPage();
initFaq();
showPracticeExample();
