import { animateGlasses } from './glass-motion.js';
import { categories, catalog } from './catalog.js';
const featuredIds = ['krasne-vino-alzanska-dolina', 'bile-vyno-shato-de-win', 'krasne-vino-izabella', 'roze-vino-chornomorska-perlyna'];
const featured = featuredIds.map(id => catalog.find(product => product.id === id));
const purchasable = catalog.flatMap(product => product.variants
  ? product.variants.map(variant => ({ ...product, ...variant, name: product.name + ', ' + variant.label }))
  : [product]);
const storeProducts = new Map(purchasable.map(product => [product.id, product]));
const selectedOptions = new Map();
const selectedItem = product => storeProducts.get(selectedOptions.get(product.id) || product.variants?.[0].id || product.id);
const startedAt = Date.now();
const byId = id => document.getElementById(id);
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '-icon"/></svg>';
const price = amount => new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 }).format(amount / 100) + ' грн';
const heading = byId('product-heading');
const products = byId('products');
const panel = byId('panel');
const content = byId('panel-content');
const hero = byId('home');
const storageKey = 'koblevo-cart';
let visibleWines = featured;
let firstWine = 0;
let activePanel = '';
let slide = 0;
let basket = loadBasket();

function loadBasket() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    return Object.fromEntries(purchasable.flatMap(({ id }) =>
      Number.isSafeInteger(saved?.[id]) && saved[id] > 0 ? [[id, Math.min(20, saved[id])]] : []
    ));
  } catch {
    return {};
  }
}

function updateCart(id, delta) {
  const count = Math.max(0, Math.min(20, (basket[id] || 0) + delta));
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

const glassPositions = {
  weisswein: '0% 0%', rotwein: '33.333% 0%', rose: '66.667% 0%', schaumwein: '100% 0%',
  spirituosen: '0% 100%', brandy: '33.333% 100%', vermouth: '66.667% 100%'
};
byId('categories').innerHTML = categories.map(({ id, name }) =>
  `<a class="category" href="#popular" data-category="${id}">
    <span class="category-glass" style="background-position:${glassPositions[id]}" aria-hidden="true"></span>
    <span class="category-label">${name}</span></a>`
).join('');

animateGlasses();

const variantPicker = product => product.variants ? `<select aria-label="Об’єм: ${product.name}" data-options="${product.id}">${product.variants.map(v =>
  `<option value="${v.id}" ${selectedItem(product).id === v.id ? 'selected' : ''}>${v.label}</option>`).join('')}</select>` : '';
const unit = product => product.draft ? ' / 1 л' : '';

function renderProducts() {
  const ordered = [...visibleWines.slice(firstWine), ...visibleWines.slice(0, firstWine)];
  products.innerHTML = ordered.map(product => {
    const item = selectedItem(product);
    return `<article class="product">
      <button class="product-photo" data-details="${product.id}" aria-label="Детальніше про ${product.name}"><img loading="lazy" src="${product.image}" alt=""></button>
      <div class="product-copy"><h3><button data-details="${product.id}">${product.name}</button></h3><p>${product.sort}</p>
        ${variantPicker(product)}
        <div class="buy"><strong>${price(item.price)}${unit(product)}</strong>
          <button class="add" data-add="${item.id}" aria-label="Додати до кошика: ${item.name}">${icon('cart')}</button>
        </div></div></article>`;
  }).join('') || '<p>За вашим запитом нічого не знайдено.</p>';
  byId('previous-wine').disabled = ordered.length < 2;
  byId('next-wine').disabled = ordered.length < 2;
}

function filterCategory(key) {
  const category = categories.find(({ id }) => id === key);
  heading.textContent = category?.name || ({ all: 'Весь каталог', bulk: 'Розливні напої', bottled: 'Напої у пляшках' })[key];
  if (key === 'all') visibleWines = catalog;
  else if (key === 'bulk' || key === 'bottled') visibleWines = catalog.filter(p => key === 'bulk' ? p.draft : p.category.includes('пляшка'));
  else visibleWines = catalog.filter(p => p.categoryId === key);
  document.querySelectorAll('.category').forEach(link => link.setAttribute('aria-current', String(link.dataset.category === key)));
  firstWine = 0;
  renderProducts();
}

function rotateProducts(direction) {
  firstWine = (firstWine + direction + visibleWines.length) % visibleWines.length;
  renderProducts();
}

byId('previous-wine').addEventListener('click', () => rotateProducts(-1));
byId('next-wine').addEventListener('click', () => rotateProducts(1));

const slideIntro = hero.querySelector('.intro');
const slideEyebrow = hero.querySelector('.eyebrow');
const originalIntro = slideIntro.innerHTML;
const originalEyebrow = slideEyebrow.textContent;

function showSlide(index) {
  slide = index;
  const title = hero.querySelector('h1');
  const tagline = hero.querySelector('.tagline');
  if (index === 0) {
    delete hero.dataset.feature;
    slideIntro.innerHTML = originalIntro;
    slideEyebrow.textContent = originalEyebrow;
    title.innerHTML = 'Коблевські<br>Вина';
    tagline.textContent = 'Смак Півдня України';
  } else {
    const wine = catalog.find(p => p.id === ['','marengo-brut-075','koblevo-grand-vs'][index]);
    hero.dataset.feature = index;
    slideIntro.textContent = wine.description;
    slideEyebrow.textContent = categories.find(c => c.id === wine.categoryId).name;
    title.textContent = wine.name.split(',')[0];
    tagline.textContent = wine.sort;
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
  const rows = purchasable.filter(({ id }) => basket[id]);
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
          <button class="circle" aria-label="Збільшити кількість: ${name}" data-wine="${id}" data-quantity="1" ${basket[id] === 20 ? 'disabled' : ''}>+</button>
        </div><span>${price(amount * basket[id])}</span></li>`
    ).join('') + '</ul><p class="cart-total"><strong>Разом: ' + price(total) + '</strong></p><button class="pill" data-dialog="checkout">Оформити замовлення</button>';
  }
  if (focusedQuantityButton) {
    const { wine, quantity } = focusedQuantityButton;
    const control = content.querySelector(`[data-wine="${wine}"][data-quantity="${quantity}"]:not(:disabled)`) ||
      content.querySelector('[data-quantity]:not(:disabled)') || panel.querySelector('.close');
    control.focus();
  }
}

const dialogs = {
  search: ['Пошук', '<form id="search-form"><label for="wine-query">Назва або вид напою</label><input id="wine-query" type="search" autofocus><button class="pill" type="submit">Знайти</button></form>'],
  cart: ['Кошик', ''],
  ordering: ['Як замовити', '<p>Оберіть напої, додайте їх до кошика та залиште номер телефону. Оберіть Нову пошту або самовивіз у Коблевому. Продавець підтвердить наявність та умови отримання.</p>'],
  checkout: ['Оформлення замовлення', checkoutForm()],
  contacts: ['Контакти', contactForm()],
  about: ['Про Коблевські Вина', '<p>Ми створюємо вина, у яких відчувається сонце, море та щедра земля Коблево.</p><p>Добірний виноград українського Причорномор’я — основа наших вин.</p>'],
  story: ['Коблевські Вина', '<video class="story-video" controls playsinline autoplay muted preload="metadata" poster="assets/film-poster.webp" src="assets/koblevo-film.mp4"></video>'],
  menu: ['Меню', '<div class="dialog-links"><a href="#catalog">Каталог</a><a href="#popular" data-category="bulk">Розливні напої</a><a href="#popular" data-category="bottled">Напої у пляшках</a><a href="#about">Про нас</a><button class="pill" data-dialog="contacts">Контакти</button></div>']
};

function showDetails(id) {
  const p = catalog.find(product => product.id === id);
  const item = selectedItem(p);
  activePanel = 'details';
  byId('panel-title').textContent = p.name;
  content.innerHTML = `<img class="detail-photo" src="${p.image}" alt=""><p>${p.category} · ${p.sort}</p><p>${p.description}</p>
    ${variantPicker(p)}<div class="detail-actions"><strong>${price(item.price)}${unit(p)}</strong>
    <button class="pill" data-add="${item.id}">Додати до кошика</button><button class="pill outline" data-dialog="cart">Кошик</button></div>`;
  if (!panel.open) panel.showModal();
}
document.addEventListener('change', event => {
  const key = event.target.dataset.options;
  if (!key) return;
  selectedOptions.set(key, event.target.value);
  const inDialog = panel.contains(event.target);
  renderProducts();
  if (inDialog) showDetails(key);
  (inDialog ? content : products).querySelector('[data-options="' + key + '"]').focus();
});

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
  visibleWines = catalog.filter(p => [p.name, p.sort, p.category, p.description].join(' ').toLocaleLowerCase('uk').includes(query));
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
  if (data.details) showDetails(data.details);
  if (data.category) filterCategory(data.category);
  if (data.slide !== undefined) showSlide(Number(data.slide));
  if (data.dialog) openPanel(data.dialog);
  if (data.add) {
    updateCart(data.add, 1);
    byId('shop-status').textContent = storeProducts.get(data.add).name + ' у кошику';
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { byId('shop-status').textContent = ''; }, 1200);
  }
  if (data.quantity) updateCart(data.wine, Number(data.quantity));
  if (target.matches('a') && panel.contains(target)) panel.close();
});

renderProducts();
refreshCartCount();

function customerFields() {
  return `<label>Ваше ім’я<input name="customerName" autocomplete="given-name" required maxlength="80"></label>
    <label>Номер телефону<input type="tel" name="customerPhone" autocomplete="tel" required maxlength="25"></label>`;
}
function contactForm() {
  return `<p><a href="tel:+380679110368">+380 (67) 911 03 68</a><br>вул. Степова, 3, Коблеве · Щодня 08:00–22:30</p>
  <form data-request="contact" class="request-form">${customerFields()}
  <label>Ваше повідомлення<textarea name="message" minlength="5" maxlength="2000" required></textarea></label>
  <small>Дані використовуються для відповіді на ваше звернення.</small>
  <button class="pill">Надіслати повідомлення</button><p role="status"></p></form>`;
}
function checkoutForm() {
  return `<form data-request="checkout" class="request-form">${customerFields()}
    <label>Прізвище<input name="customerSurname" autocomplete="family-name" maxlength="80"></label>
    <label>Спосіб отримання<select name="deliveryType"><option value="pickup">Самовивіз у Коблевому</option><option value="nova-poshta">Нова пошта</option></select></label>
    <fieldset hidden disabled><legend>Доставка Новою поштою</legend><label>Місто<input name="city" required></label><label>Відділення або поштомат<input name="warehouse" required></label></fieldset>
    <label>Примітка<textarea name="notes" maxlength="1000"></textarea></label>
    <label><input type="checkbox" required> Мені виповнилося 18 років</label>
    <label><input type="checkbox" required> Погоджуюся на обробку даних за <a href="https://www.koblevski-vyna.com/privacy" target="_blank" rel="noopener">політикою конфіденційності</a></label>
    <button class="pill">Надіслати замовлення</button><p role="status"></p></form>`;
}

panel.addEventListener('change', event => {
  if (event.target.name !== 'deliveryType') return;
  const delivery = event.target.form.querySelector('fieldset');
  delivery.hidden = delivery.disabled = event.target.value !== 'nova-poshta';
});

panel.addEventListener('submit', async event => {
  const form = event.target;
  const route = form.dataset.request;
  if (!route) return;
  event.preventDefault();
  const values = Object.fromEntries(new FormData(form));
  const status = form.querySelector('[role=status]');
  if (!/^\d{10,15}$/.test(values.customerPhone.replace(/\D/g,''))) {
    status.textContent = 'Перевірте номер телефону.';
    return;
  }
  const submit = form.querySelector('button');
  if (submit.disabled) return;
  const items = Object.entries(basket).map(([id, qty]) => ({ id, qty }));
  if (route === 'checkout' && !items.length) return;
  const payload = route === 'contact'
    ? { name: values.customerName, phone: values.customerPhone, message: values.message }
    : { ...values, items, ageConfirmed: true };
  const signature = JSON.stringify(payload);
  if (form.dataset.signature !== signature) {
    form.dataset.signature = signature;
    form.dataset.requestId = crypto.randomUUID();
  }
  submit.disabled = true;
  status.textContent = 'Надсилаємо…';
  try {
    const response = await fetch('/api/' + route, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, website: '', startedAt, requestId: form.dataset.requestId })
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error || 'Спробуйте ще раз або зателефонуйте нам.');
    if (route === 'checkout') {
      for (const { id, qty } of items) updateCart(id, -qty);
    }
    form.replaceChildren(status);
    status.textContent = route === 'checkout' ? 'Замовлення надіслано. Ми зв’яжемося з вами для підтвердження.' : 'Повідомлення надіслано.';
    if (data.telegramUrl && /^https:\/\/t\.me\//.test(data.telegramUrl)) {
      status.textContent = 'Підтвердіть замовлення в Telegram. ';
      const link = document.createElement('a');
      link.href = data.telegramUrl;
      link.textContent = 'Відкрити Telegram';
      status.append(link);
    }
  } catch (error) {
    status.textContent = 'Запит не підтверджено. Зв’яжіться з магазином: ';
    const phone = document.createElement('a');
    phone.href = 'tel:+380679110368';
    phone.textContent = '+380 (67) 911 03 68';
    status.append(phone);
    if (route === 'checkout') {
      const summary = document.createElement('textarea');
      summary.readOnly = true;
      summary.setAttribute('aria-label', 'Склад замовлення для копіювання');
      summary.value = items.map(({ id, qty }) => {
        const product = storeProducts.get(id);
        return product.name + ' × ' + qty + ' — ' + price(product.price * qty);
      }).join('\n');
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'pill outline';
      copy.textContent = 'Скопіювати склад замовлення';
      copy.addEventListener('click', async () => {
        summary.select();
        try {
          await navigator.clipboard.writeText(summary.value);
          copy.textContent = 'Скопійовано';
        } catch {
          summary.focus();
          summary.select();
        }
      });
      status.append(summary, copy);
    }
    submit.disabled = false;
  }
});
