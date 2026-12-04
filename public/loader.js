const scripts=location.protocol==='file:' ? [] : ['store.js','shop.js'];
for(const src of scripts){
  const script=document.createElement('script');script.src=src;script.async=false;document.head.append(script);
}
if(location.protocol==='file:'){
  document.querySelector('.filters').hidden = true;
  const message = document.createElement('p');
  message.className = 'catalog-empty';
  message.textContent = 'Відкрий опублікований сайт, щоб переглянути актуальні товари.';
  document.querySelector('#products').append(message);
}
