import('./main.js').catch(error => {
  const message = document.createElement('p');
  message.className = 'container alert alert-danger';
  message.setAttribute('role', 'alert');
  message.textContent = 'Не удалось загрузить интерактивные функции. Откройте сайт через локальный HTTP-сервер и обновите страницу.';
  document.querySelector('main').prepend(message);
  console.error(error);
});
