const categories = [
  ['red', 'Червоні вина'], ['white', 'Білі вина'], ['rose', 'Рожеві вина'],
  ['dessert', 'Десертні вина'], ['bulk', 'Розливні вина'], ['bottled', 'Бутильовані вина']
];
const wines = [
  { id: 1, name: 'Каберне', type: 'Червоне сухе', price: 125, category: 'red' },
  { id: 2, name: 'Шардоне', type: 'Біле сухе', price: 125, category: 'white' },
  { id: 3, name: 'Мускат рожевий', type: 'Рожеве напівсолодке', price: 135, category: 'rose' },
  { id: 4, name: 'Ізабелла', type: 'Червоне напівсолодке', price: 110, category: 'red' }
];
const byId = id => document.getElementById(id);
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '-icon"/></svg>';
const price = amount => amount + ' грн';
const heading = byId('product-heading');
const products = byId('products');
const panel = byId('panel');
const content = byId('panel-content');
const hero = byId('home');
const storageKey = 'koblevo-cart';
let visibleWines = wines;
let firstWine = 0;
let activePanel = '';
let slide = 0;
let basket = loadBasket();

function loadBasket() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return Object.fromEntries(wines.flatMap(({ id }) =>
      Number.isSafeInteger(saved?.[id]) && saved[id] > 0 ? [[id, Math.min(99, saved[id])]] : []
    ));
  } catch {
    return {};
  }
}

function updateCart(id, delta) {
  const count = Math.max(0, Math.min(99, (basket[id] || 0) + delta));
  if (count) basket[id] = count;
  else delete basket[id];
  try {
    localStorage.setItem(storageKey, JSON.stringify(basket));
  } catch {
    // The cart remains usable in memory if the browser blocks storage.
  }
  refreshCartCount();
  if (activePanel === 'cart') renderCart();
}

function refreshCartCount() {
  byId('cart-count').textContent = Object.values(basket).reduce((sum, quantity) => sum + quantity, 0);
}

byId('categories').innerHTML = categories.map(([key, label], index) =>
  `<a class="category" href="#popular" data-category="${key}">
    <img src="assets/category-${index + 1}.webp" alt="">
    <span>${label}</span><span class="circle">${icon('chevron')}</span>
  </a>`
).join('');

function renderProducts() {
  const ordered = [...visibleWines.slice(firstWine), ...visibleWines.slice(0, firstWine)];
  products.innerHTML = ordered.map(({ id, name, type, price: amount }) =>
    `<article class="product">
      <img src="assets/wine-${id}.webp" alt="Пляшка вина ${name}">
      <div class="product-copy"><h3>${name}</h3><p>${type}<br>0,75 л</p>
        <div class="buy"><strong>${price(amount)}</strong>
          <button class="add" data-add="${id}" aria-label="Додати до кошика: ${name}">${icon('cart')}</button>
        </div>
      </div>
    </article>`
  ).join('') || '<p>У цій добірці наразі немає вин.</p>';
  byId('previous-wine').disabled = ordered.length < 2;
  byId('next-wine').disabled = ordered.length < 2;
}

function filterCategory(key) {
  const category = categories.find(([name]) => name === key);
  heading.textContent = category?.[1] ?? 'Весь каталог';
  visibleWines = key === 'all' || key === 'bottled' ? wines : wines.filter(wine => wine.category === key);
  document.querySelectorAll('.category').forEach(link => {
    if (link.dataset.category === key) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  firstWine = 0;
  renderProducts();
}

function rotateProducts(direction) {
  firstWine = (firstWine + direction + visibleWines.length) % visibleWines.length;
  renderProducts();
}

byId('previous-wine').addEventListener('click', () => rotateProducts(-1));
byId('next-wine').addEventListener('click', () => rotateProducts(1));

function showSlide(index) {
  slide = index;
  const feature = hero.querySelector('.hero-feature');
  const title = hero.querySelector('h1');
  const tagline = hero.querySelector('.tagline');
  if (index === 0) {
    delete hero.dataset.feature;
    feature.hidden = true;
    title.innerHTML = 'Коблевські<br>Вина';
    tagline.textContent = 'Смак Півдня України';
  } else {
    const wine = wines[index];
    hero.dataset.feature = index;
    feature.src = 'assets/wine-' + wine.id + '.webp';
    feature.hidden = false;
    title.textContent = wine.name;
    tagline.textContent = wine.type;
  }
  byId('slide-number').textContent = String(index + 1).padStart(2, '0');
  hero.querySelectorAll('[data-slide]').forEach((button, position) => {
    button.setAttribute('aria-current', String(position === index));
  });
  hero.querySelector('.hero-copy').animate([
    { opacity: .4, transform: 'translateY(7px)' },
    { opacity: 1, transform: 'translateY(0)' }
  ], { duration: reducedMotion.matches ? 0 : 290, easing: 'ease-out' });
}

byId('next-slide').addEventListener('click', () => showSlide((slide + 1) % 3));
hero.querySelector('.slide-controls').addEventListener('keydown', event => {
  const direction = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
  if (!direction) return;
  event.preventDefault();
  showSlide((slide + direction + 3) % 3);
  hero.querySelector('[data-slide="' + slide + '"]').focus();
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let motionFrame;
hero.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || reducedMotion.matches) return;
  const bounds = hero.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - .5;
  const y = (event.clientY - bounds.top) / bounds.height - .5;
  cancelAnimationFrame(motionFrame);
  motionFrame = requestAnimationFrame(() => {
    hero.style.setProperty('--dx', (x * 16).toFixed(2) + 'px');
    hero.style.setProperty('--dy', (y * 12).toFixed(2) + 'px');
    hero.style.setProperty('--tilt', (x * 3).toFixed(2) + 'deg');
  });
});
function resetMotion() {
  cancelAnimationFrame(motionFrame);
  for (const property of ['--dx', '--dy', '--tilt']) hero.style.removeProperty(property);
}
hero.addEventListener('pointerleave', resetMotion);
reducedMotion.addEventListener('change', resetMotion);

function renderCart() {
  const rows = wines.filter(({ id }) => basket[id]);
  const focusedQuantityButton = content.contains(document.activeElement) &&
    document.activeElement.matches('[data-quantity]') ? document.activeElement.dataset : null;
  if (!rows.length) {
    content.innerHTML = '<p>Ваш кошик порожній.</p>';
  } else {
    const total = rows.reduce((sum, wine) => sum + wine.price * basket[wine.id], 0);
    content.innerHTML = '<ul class="cart-list">' + rows.map(({ id, name, price: amount }) =>
      `<li class="cart-row"><strong>${name}</strong><div class="cart-quantity">
          <button class="circle" aria-label="Зменшити кількість: ${name}" data-wine="${id}" data-quantity="-1">−</button>
          <span>${basket[id]}</span>
          <button class="circle" aria-label="Збільшити кількість: ${name}" data-wine="${id}" data-quantity="1" ${basket[id] === 99 ? 'disabled' : ''}>+</button>
        </div><span>${price(amount * basket[id])}</span></li>`
    ).join('') + '</ul><p class="cart-total"><strong>Разом: ' + price(total) + '</strong></p>';
  }
  if (focusedQuantityButton) {
    const { wine, quantity } = focusedQuantityButton;
    const control = content.querySelector(`[data-wine="${wine}"][data-quantity="${quantity}"]:not(:disabled)`) ||
      content.querySelector('[data-quantity]:not(:disabled)') || panel.querySelector('.close');
    control.focus();
  }
}

const dialogs = {
  search: ['Пошук', '<form id="search-form"><label for="wine-query">Назва або вид вина</label><input id="wine-query" type="search" autofocus><button class="pill" type="submit">Знайти</button></form>'],
  cart: ['Кошик', ''],
  profile: ['Профіль', '<p>Особистий кабінет наразі недоступний. Ваш кошик зберігається в цьому браузері.</p>'],
  contacts: ['Контакти', '<p>Коблево, Миколаївська область, Україна.</p>'],
  about: ['Про Коблевські Вина', '<p>Ми створюємо вина, у яких відчувається сонце, море та щедра земля Коблево.</p><p>Добірний виноград українського Причорномор’я — основа наших вин.</p>'],
  story: ['Виноградники Коблево', '<video class="story-video" controls playsinline preload="metadata" poster="assets/vineyard-sunset.webp" src="assets/vineyard-story.webm"></video>'],
  menu: ['Меню', '<div class="dialog-links"><a href="#catalog">Каталог</a><a href="#popular" data-category="bulk">Розливні вина</a><a href="#popular" data-category="bottled">Бутильовані вина</a><a href="#about">Про нас</a><button class="pill" data-dialog="contacts">Контакти</button></div>']
};

function openPanel(name) {
  const [title, body] = dialogs[name];
  activePanel = name;
  byId('panel-title').textContent = title;
  content.innerHTML = body;
  if (name === 'cart') renderCart();
  if (!panel.open) panel.showModal();
  if (name === 'search') byId('wine-query').focus();
}

panel.addEventListener('close', () => {
  if (panel.open) return;
  activePanel = '';
  content.replaceChildren();
});

panel.addEventListener('submit', event => {
  if (event.target.id !== 'search-form') return;
  event.preventDefault();
  const query = byId('wine-query').value.trim().toLocaleLowerCase('uk');
  visibleWines = wines.filter(({ name, type }) => (name + ' ' + type).toLocaleLowerCase('uk').includes(query));
  heading.textContent = query ? 'Результати пошуку' : 'Весь каталог';
  document.querySelector('.category[aria-current]')?.removeAttribute('aria-current');
  firstWine = 0;
  renderProducts();
  panel.close();
  location.hash = 'popular';
  byId('popular').scrollIntoView();
});

let statusTimer;
document.addEventListener('click', event => {
  const target = event.target.closest('button, a');
  if (!target) return;
  const data = target.dataset;
  if (data.category) filterCategory(data.category);
  if (data.slide !== undefined) showSlide(Number(data.slide));
  if (data.dialog) openPanel(data.dialog);
  if (data.add) {
    updateCart(Number(data.add), 1);
    byId('shop-status').textContent = wines.find(({ id }) => id === Number(data.add)).name + ' у кошику';
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { byId('shop-status').textContent = ''; }, 1200);
  }
  if (data.quantity) updateCart(Number(data.wine), Number(data.quantity));
  if (target.matches('a') && panel.contains(target)) panel.close();
});

renderProducts();
refreshCartCount();
