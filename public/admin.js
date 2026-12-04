const login=document.querySelector('#login');
const dashboard=document.querySelector('#dashboard');
const logout=document.querySelector('#logout');
const productForm=document.querySelector('#product-form');
const globalMessage=document.querySelector('#admin-message');
const inventoryMessage=document.querySelector('#inventory-message');
const productOptions=document.querySelector('#product-options');
const productSubmit=productForm.querySelector('button[type=submit]');
const productMessage=document.querySelector('#product-message');
const ordersMessage=document.querySelector('#orders-message');
const statuses={new:'Нове',confirmed:'Підтверджено',completed:'Видано',cancelled:'Скасовано'};
const actions={confirmed:'Підтвердити',completed:'Позначити виданим',cancelled:'Скасувати'};
const next={new:['confirmed','cancelled'],confirmed:['completed','cancelled'],completed:[],cancelled:[]};
let selectedId, expectedStock;
function signedIn(value){
  login.hidden=value;dashboard.hidden=!value;logout.hidden=!value;
  if(!value){resetProduct();document.querySelector('#product-list').replaceChildren();document.querySelector('#order-list').replaceChildren();}
}
function displayError(error,target){
  target.textContent=error.message;
  if(error.status===401){
    signedIn(false);
    globalMessage.textContent=error.message;
  }
}
function resetProduct(){
  selectedId=undefined;
  productForm.reset();
  productForm.hidden=true;
  productOptions.open=false;
  productSubmit.textContent='Опублікувати товар';
  productForm.elements.photo.required=true;
  document.querySelector('#product-heading').textContent='Новий товар';
  productMessage.textContent='';
}
function editProduct(product){
  resetProduct();
  productForm.hidden=false;
  productSubmit.textContent='Зберегти зміни';
  selectedId=product.id; expectedStock=product.stock;
  for(const field of ['name','category','description','stock']) productForm.elements[field].value=product[field];
  productForm.elements.price.value=product.price===null?'':product.price/100;
  productForm.elements.active.checked=Boolean(product.active);
  productForm.elements.photo.required=false;
  document.querySelector('#product-heading').textContent='Редагування товару';
  productOptions.open=!product.active;
  productForm.elements.name.focus();
}
async function loadProducts(){
  const products=await api('/api/admin/products');
  const list=document.querySelector('#product-list');list.replaceChildren();
  document.querySelector('#inventory-count').textContent = products.filter(product=>product.active).length + ' у каталозі';
  if (!products.length) list.append(el('p','Додай перший товар, щоб він з’явився в каталозі.','inventory-empty'));
  for(const product of products){
    const row=el('article',undefined,'admin-item');
    const image=el('img');image.src=product.image;image.alt='';image.loading='lazy';
    const info=el('div');
    info.append(el('strong',product.name),
      el('p',(product.price===null?'Без ціни':money(product.price))+' · '+product.stock+' шт.'),
      el('span',product.active?'У каталозі':'Прихований',product.active?'stock-badge live':'stock-badge'));
    const edit=el('button','Редагувати','pill');
    edit.addEventListener('click',()=>editProduct(product));
    row.append(image,info,edit);list.append(row);
  }
}
async function loadOrders(){
  const orders=await api('/api/admin/orders');
  const list=document.querySelector('#order-list');list.replaceChildren();
  if(!orders.length) list.append(el('p','Замовлень поки немає.'));
  for(const order of orders){
    const row=el('article',undefined,'order-item');
    row.append(el('h3','№'+order.id+' · '+statuses[order.status]),
      el('p',new Date(order.created).toLocaleString('uk-UA')+' · '+order.customer+' · '+order.contact));
    const lines=el('ul');
    for(const item of order.items) lines.append(el('li',item.name+' × '+item.quantity+' · '+money(item.quantity*item.price)));
    row.append(lines,el('strong','Разом '+money(order.total)));
    const controls=el('div',undefined,'controls');
    for(const status of next[order.status]){
      const button=el('button',actions[status],'pill');
      button.addEventListener('click',async()=>{
        if(status==='cancelled'&&!confirm('Скасувати замовлення й повернути товари в залишок?'))return;
        for(const control of controls.children) control.disabled=true;
        ordersMessage.textContent='';
        try{
          await api('/api/admin/orders/'+order.id,'PATCH',{status});
          await loadOrders();
          ordersMessage.textContent='Статус оновлено.';
        }catch(error){
          displayError(error,ordersMessage);
          for(const control of controls.children) control.disabled=false;
        }
      });
      controls.append(button);
    }
    row.append(controls);list.append(row);
  }
}
function readPhoto(file){
  if(!file||!file.size)return Promise.resolve(null);
  if(file.size>2_000_000)return Promise.reject(new Error('Фото має важити до 2 МБ.'));
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(new Error('Не вдалося прочитати фото.'));
    reader.readAsDataURL(file);
  });
}
login.addEventListener('submit',async event=>{
  event.preventDefault();
  const submit=login.querySelector('button');submit.disabled=true;
  try {
    await api('/api/admin/login','POST',{password:login.elements.password.value});
    login.reset();await loadProducts();signedIn(true);globalMessage.textContent='';
  } catch(error){displayError(error,globalMessage);}
  finally{submit.disabled=false;}
});
logout.addEventListener('click',async()=>{
  try{await api('/api/admin/logout','POST');signedIn(false);globalMessage.textContent='';}
  catch(error){displayError(error,globalMessage);}
});
document.querySelector('#new-product').onclick=()=>{
  resetProduct();
  inventoryMessage.textContent='';
  productForm.hidden=false;
  productForm.elements.name.focus();
};
document.querySelector('#cancel-product').onclick=()=>{
  resetProduct();
  document.querySelector('#new-product').focus();
};
productForm.addEventListener('submit',async event=>{
  event.preventDefault();
  const form=new FormData(productForm);
  const submit=productForm.querySelector('button[type=submit]');
  submit.disabled=true;
  productMessage.textContent='';
  inventoryMessage.textContent='';
  try{
    const image=await readPhoto(form.get('photo'));
    const price=form.get('price');
    const payload={name:form.get('name'),category:form.get('category'),description:form.get('description'),
      price:price===''?null:Math.round(Number(price)*100),stock:Number(form.get('stock')),active:form.has('active'),image,expectedStock};
    await api('/api/admin/products'+(selectedId?'/'+selectedId:''),selectedId?'PUT':'POST',payload);
    resetProduct();await loadProducts();
    inventoryMessage.textContent='Товар збережено.';
  }catch(error){displayError(error,productMessage);}
  finally{submit.disabled=false;}
});
for(const button of document.querySelectorAll('[data-panel]')) button.addEventListener('click',()=>{
  for(const tab of document.querySelectorAll('[data-panel]')){
    tab.setAttribute('aria-pressed',String(tab===button));
    document.getElementById(tab.dataset.panel).hidden=tab!==button;
  }
  const view=button.dataset.panel;
  (view==='orders'?loadOrders():loadProducts()).catch(error=>displayError(error,globalMessage));
});
document.querySelector('#reload-orders').onclick=()=>loadOrders().catch(error=>displayError(error,ordersMessage));
loadProducts().then(()=>signedIn(true)).catch(error=>{
  signedIn(false);
  if(error.status!==401)globalMessage.textContent=error.message;
});

