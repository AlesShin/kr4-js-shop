/* Apply the saved theme before first render. */
(() => {
  const key = 'dualstack.kr4.theme';
  const root = document.documentElement;
  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let theme = 'dark';
  try { theme = localStorage.getItem(key) === 'light' ? 'light' : 'dark'; } catch {}
  function syncButtons() {
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.setAttribute('aria-pressed', String(root.dataset.bsTheme === 'dark'));
      button.setAttribute('aria-label', root.dataset.bsTheme === 'light' ? 'Включить чёрную тему' : 'Включить белую тему');
    });
  }
  function apply(next, persist = false) {
    root.dataset.bsTheme = next;
    root.style.colorScheme = next;
    const chromeColor = document.querySelector('meta[name="theme-color"]');
    if (chromeColor) chromeColor.content = chromeColor.dataset[next] || (next === 'light' ? '#f3f4f6' : '#080a10');
    if (persist) { try { localStorage.setItem(key, next); } catch {} }
    syncButtons();
    window.dispatchEvent(new CustomEvent('dualstack:themechange', { detail: next }));
  }
  apply(theme);
  document.addEventListener('DOMContentLoaded', syncButtons);
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-theme-toggle]')) return;
    const next = root.dataset.bsTheme === 'light' ? 'dark' : 'light';
    if (document.startViewTransition && !reducedMotion()) {
      document.startViewTransition(() => apply(next, true));
    } else {
      apply(next, true);
      if (!reducedMotion()) document.body.animate([{ opacity: .65 }, { opacity: 1 }], { duration: 550, easing: 'ease-in-out' });
    }
  });
  window.addEventListener('storage', event => {
    if (event.key === key) apply(event.newValue === 'light' ? 'light' : 'dark');
  });
})();
