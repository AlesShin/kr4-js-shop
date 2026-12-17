export function openDialog(dialog) {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  document.body.classList.add('shop-dialog-open');
  dialog.dispatchEvent(new Event('dialog:open'));
}

export function initDialogs() {
  for (const dialog of document.querySelectorAll('dialog.shop-dialog')) {
    dialog.addEventListener('close', () => {
      if (!document.querySelector('dialog[open]')) document.body.classList.remove('shop-dialog-open');
    });
    dialog.addEventListener('click', event => {
      if (dialog.getAttribute('aria-busy') === 'true') return;
      if (event.target === dialog || event.target.closest('[data-ui-dismiss="modal"]')) dialog.close();
    });
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-ui-toggle="modal"]');
    if (button) openDialog(document.querySelector(button.dataset.uiTarget));
  });
}

export function initTabs() {
  for (const tabs of document.querySelectorAll('[role="tablist"]')) {
    const buttons = [...tabs.querySelectorAll('[data-ui-toggle="tab"]')];
    if (!buttons.length) continue;
    function select(active) {
      for (const button of buttons) {
        const selected = button === active;
        button.classList.toggle('active', selected);
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
        const panel = document.getElementById(button.getAttribute('aria-controls'));
        panel.classList.toggle('active', selected);
        panel.classList.toggle('show', selected);
      }
    }
    select(buttons.find(button => button.classList.contains('active')) || buttons[0]);
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => select(button));
      button.addEventListener('keydown', event => {
        const shift = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        const next = event.key === 'Home' ? buttons[0] : event.key === 'End' ? buttons.at(-1) :
          shift ? buttons[(index + shift + buttons.length) % buttons.length] : null;
        if (!next) return;
        event.preventDefault();
        select(next);
        next.focus();
      });
    });
  }
}
