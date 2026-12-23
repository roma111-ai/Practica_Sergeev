// Расчёт стоимости: работа за часы + запчасти, срочный заказ дороже на 50%
function calcPrice(hours, parts, urgent = false) {
  if (![hours, parts].every(n => Number.isFinite(n) && n >= 0)) throw new Error('Часы и запчасти: числа от 0');
  const total = hours * 20 + parts;
  return urgent ? total * 1.5 : total;
}
module.exports = { calcPrice };
