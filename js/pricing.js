export const demoPromo = { code: 'DEMO10', percent: 10 };

export function discountAmount(amount, percent) {
  return Math.round(amount * percent / 100);
}

export function productStatus(product) {
  return product.isAvailable ? 'Доступно для заявки' : 'Стоимость по запросу';
}

export function productSummary(product) {
  return [product.title, product.summary, productStatus(product)].join(' · ');
}
