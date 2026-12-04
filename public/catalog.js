const categories = { wear: 'Одяг', accessories: 'Аксесуари', stationery: 'Канцелярія' };
const products = [
  { image: 'clothing', name: 'Футболка «Простір 28»', category: 'wear', description: 'Футболка з фірмовою символікою ліцею. На фото показані варіанти оформлення одягу.' },
  { image: 'bag', name: 'Шопер', category: 'accessories', description: 'Тканинна сумка з айдентикою «Простору 28» для книжок і щоденних речей.' },
  { image: 'mug', name: 'Кружка', category: 'accessories', description: 'Кружка з логотипом ліцею. На макеті зібрані кілька кольорових варіантів.' },
  { image: 'stickers', name: 'Набір наліпок', category: 'stationery', description: 'Наліпки в кольорах «Простору 28» для зошитів, ноутбуків та інших речей.' },
  { image: 'notebook', name: 'Блокнот', category: 'stationery', description: 'Макет обкладинки блокнота з логотипом ліцею та місцем для підпису.' },
  { image: 'keyrings', name: 'Брелоки «28»', category: 'accessories', description: 'Варіанти фірмових брелоків для ключів і рюкзака.' },
];

const grid = document.querySelector('#products');
const filters = [...document.querySelectorAll('[data-filter]')];
const dialog = document.querySelector('dialog');
const preview = document.querySelector('#product-image');
let trigger;

function showDetails(product, button) {
  trigger = button;
  preview.src = 'assets/' + product.image + '.webp';
  preview.alt = 'Макет виробу — ' + product.name;
  document.querySelector('#product-category').textContent = categories[product.category];
  document.querySelector('#product-name').textContent = product.name;
  document.querySelector('#product-description').textContent = product.description;
  dialog.showModal();
}

const cards = products.map((product) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'card';
  button.innerHTML = `<img src="assets/${product.image}.webp" alt="" loading="lazy">
    <span class="card-body"><span class="category">${categories[product.category]}</span>
    <strong>${product.name}</strong><span class="card-link">Детальніше</span></span>`;
  button.addEventListener('click', () => showDetails(product, button));
  grid.append(button);
  return { button, category: product.category };
});

function filterProducts(filter) {
  for (const item of filters) item.setAttribute('aria-pressed', String(item.dataset.filter === filter));
  let visible = 0;
  for (const card of cards) {
    card.button.hidden = filter !== 'all' && card.category !== filter;
    if (!card.button.hidden) visible += 1;
  }
  document.querySelector('#count').textContent = visible + (visible === 1 ? ' позиція' : visible >= 5 ? ' позицій' : ' позиції');
}

for (const button of filters) button.addEventListener('click', () => filterProducts(button.dataset.filter));
dialog.addEventListener('click', (event) => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
dialog.addEventListener('close', () => trigger?.focus());
filterProducts('all');

