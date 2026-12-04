const money = n => new Intl.NumberFormat('uk-UA',{style:'currency',currency:'UAH'}).format(n/100);
async function api(url,method='GET',data) {
  const response=await fetch(url,{method,...(data===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})});
  const result=await response.json();
  if(!response.ok) throw Object.assign(new Error(result.error),{status:response.status});
  return result;
}
function el(tag,text,cls) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(cls) node.className=cls;
  return node;
}
const categoriesLabel={wear:'Одяг',accessories:'Аксесуари',stationery:'Канцелярія'};
