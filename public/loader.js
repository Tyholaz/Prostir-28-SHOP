const scripts=location.protocol==='file:' ? ['catalog.js'] : ['store.js','shop.js'];
for(const src of scripts){
  const script=document.createElement('script');script.src=src;script.async=false;document.head.append(script);
}
if(location.protocol!=='file:'){
  document.querySelector('#admin-link').hidden=false;
  document.querySelector('.about > p').textContent='Обирай речі з каталогу й оформлюй замовлення. Команда зв’яжеться з тобою, щоб домовитися про отримання.';
}
