const list=document.querySelector('#products');
const productsDialog=document.querySelector('#product-dialog');
const cartDialog=document.querySelector('#cart-dialog');
const form=document.querySelector('#checkout');
const status=document.querySelector('#order-status');
const cart=new Map();
let products=[];
let current;
let filter='all';
let key;
let busy=false;
try { for(const [id,qty] of JSON.parse(localStorage.getItem('prostir-cart')||'[]')) {
  if(Number.isSafeInteger(id)&&Number.isInteger(qty)&&qty>0&&qty<=99) cart.set(id,qty);
} } catch {}
const available=p=>p&&p.price!==null&&p.stock>0;
function renderProducts() {
  list.replaceChildren();
  const subset=products.filter(p=>filter==='all'||p.category===filter);
  document.querySelector('#count').textContent=subset.length+' із '+products.length;
  for(const p of subset){
    const card=el('button',undefined,'card');
    card.type='button';
    const image=el('img'); image.src=p.image; image.alt=''; image.loading='lazy';
    const body=el('span',undefined,'card-body');
    body.append(el('span',categoriesLabel[p.category],'category'),el('strong',p.name),
      el('span',p.price===null?'Незабаром у продажу':money(p.price),'card-link'));
    card.append(image,body);
    card.addEventListener('click',()=>{
      current=p;
      const preview=document.querySelector('#product-image');
      preview.src=p.image; preview.alt=p.name;
      document.querySelector('#product-name').textContent=p.name;
      document.querySelector('#product-category').textContent=categoriesLabel[p.category];
      document.querySelector('#product-description').textContent=p.description;
      document.querySelector('#product-description').hidden=!p.description;
      document.querySelector('#product-price').textContent=available(p)?money(p.price)+' · '+p.stock+' шт.':
        p.price===null?'Незабаром у продажу':'Немає в наявності';
      document.querySelector('#add-product').hidden=!available(p);
      productsDialog.showModal();
    });
    list.append(card);
  }
  if (!subset.length) {
    const empty = el('div',undefined,'catalog-empty');
    empty.append(el('strong',products.length ? 'У цій категорії поки порожньо' : 'Товарів поки немає'),
      el('p',products.length ? 'Переглянь іншу категорію.' : 'Нові товари з’являться тут після публікації.'));
    list.append(empty);
  }
}
function renderCart(){
  const lines=document.querySelector('#cart-items'); lines.replaceChildren();
  let total=0,count=0;
  for(const [id,qty] of cart){
    const p=products.find(entry=>entry.id===id);
    if(!available(p)){cart.delete(id);continue;}
    const max=Math.min(p.stock,99), units=Math.min(qty,max);
    cart.set(id,units);
    count+=units; total+=units*p.price;
    const row=el('div',undefined,'cart-line');
    const input=el('input');
    Object.assign(input,{type:'number',value:units,min:1,max,disabled:busy});
    input.setAttribute('aria-label','Кількість — '+p.name);
    input.addEventListener('change',()=>{key=undefined;cart.set(id,Math.max(1,Math.min(max,Math.trunc(Number(input.value)||1))));renderCart();});
    const remove=el('button','Прибрати','pill');
    remove.disabled=busy;
    remove.onclick=()=>{key=undefined;cart.delete(id);renderCart();};
    row.append(el('span',p.name),input,remove); lines.append(row);
  }
  if(!count) lines.append(el('p','Кошик порожній.'));
  form.hidden=!count;
  document.querySelector('#cart-total').textContent=count?'Разом '+money(total):'';
  document.querySelector('#cart-count').textContent=count;
  try{localStorage.setItem('prostir-cart',JSON.stringify([...cart]));}catch{}
}
async function refresh(){products=await api('/api/products');renderProducts();renderCart();}
const filterButtons = [...document.querySelectorAll('[data-filter]')];
for(const button of filterButtons) button.addEventListener('click',()=>{
  filter=button.dataset.filter;
  for(const item of document.querySelectorAll('[data-filter]')) item.setAttribute('aria-pressed',String(item===button));
  renderProducts();
});
for (const department of document.querySelectorAll('[data-department]')) {
  department.addEventListener('click',()=>{
    const button = filterButtons.find(item=>item.dataset.filter===department.dataset.department);
    button.click();
    button.focus({preventScroll:true});
    document.querySelector('#catalog').scrollIntoView();
  });
}
document.querySelector('#cart-open').onclick=()=>cartDialog.showModal();
document.querySelector('#add-product').onclick=()=>{
  if(busy)return;
  cart.set(current.id,Math.min((cart.get(current.id)||0)+1,current.stock,99));
  key=undefined;status.textContent='';renderCart();productsDialog.close();cartDialog.showModal();
};
form.addEventListener('input',()=>{if(!busy) key=undefined;});
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(busy)return;
  const fields=new FormData(form);
  key ||= crypto.randomUUID();
  busy=true;
  form.querySelector('fieldset').disabled=true;
  renderCart();
  status.textContent='Надсилаємо…';
  try {
    const result=await api('/api/orders','POST',{key,customer:fields.get('customer'),contact:fields.get('contact'),
      items:[...cart].map(([id,quantity])=>({id,quantity,price:products.find(p=>p.id===id).price}))});
    key=undefined;cart.clear();form.reset();renderCart();
    status.textContent='Замовлення №'+result.id+' прийнято. Команда зв’яжеться з тобою.';
    await refresh().catch(()=>{});
  } catch(error) {
    status.textContent=error.message;
    if(error.status===409){key=undefined;await refresh().catch(()=>{});}
  } finally {
    busy=false;form.querySelector('fieldset').disabled=false;renderCart();
  }
});
refresh().then(()=>{document.querySelector('#cart-open').hidden=false;document.querySelector('.departments').hidden=false;})
  .catch(()=>list.replaceChildren(el('p','Каталог недоступний. Онови сторінку.')));
