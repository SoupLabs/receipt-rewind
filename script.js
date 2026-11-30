/* Receipt Rewind — browser UI, persistence, image processing and OCR. */
'use strict';
const R = window.Rewind;
const $ = id => document.getElementById(id);
const KEY = 'receiptRewind.v1';
const form = $('purchaseForm');
let purchases = [];
let storageBlocked = false;
let selectedReceipt = null;
let imageBusy = false;
let scanning = false;
let submitting = false;
let imageToken = 0;
let ocrLoader;
let renderedDate = R.today();

function notice(id, text, error = false) {
  const el = $(id); el.textContent = text; el.hidden = !text; el.classList.toggle('error',error);
}
function load() {
  try { purchases = R.decode(localStorage.getItem(KEY)); }
  catch (error) {
    storageBlocked = true;
    notice('storageWarning','Saved purchases could not be read. Existing data has not been overwritten. Check browser storage or use another browser. Changes are disabled to protect your data.',true);
  }
}
// Save first, then commit in memory. A quota failure never silently loses a change.
function commit(next) {
  if (storageBlocked) return false;
  try { localStorage.setItem(KEY,JSON.stringify(next)); }
  catch (error) {
    notice('storageWarning','Could not save changes. Browser storage may be full or disabled. Try a smaller receipt or delete an unneeded purchase. Your previously saved data is unchanged.',true);
    return false;
  }
  purchases=next; notice('storageWarning',''); render(); return true;
}
function id() { return globalThis.crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join(''); }
function patch(purchaseId, changes) { return commit(purchases.map(p=>p.id===purchaseId?{...p,...changes}:p)); }
function syncButtons() {
  $('addButton').disabled=storageBlocked||imageBusy||scanning||submitting;
  $('receipt').disabled=scanning||submitting;
  $('removeReceipt').disabled=scanning||submitting;
  $('scanReceipt').disabled=!selectedReceipt||imageBusy||scanning||submitting;
  $('demoButton').disabled=storageBlocked||submitting;
}
function dateDefaults() { $('purchaseDate').max=R.today(); $('purchaseDate').value=R.today(); }
function clearReceipt() {
  imageToken++; selectedReceipt=null; imageBusy=false; $('receipt').value=''; $('previewImage').removeAttribute('src'); $('receiptPreview').hidden=true; $('receiptText').value=''; $('ocrFields').hidden=true; $('scanStatus').textContent=''; syncButtons();
}
// Decode only raster images, strip metadata and downsize to a bounded JPEG data URL.
async function compressImage(file) {
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>15*1024*1024) throw new Error('Choose a JPG, PNG or WebP image under 15 MB.');
  const url=URL.createObjectURL(file);
  try {
    const img=new Image(); img.src=url; await img.decode();
    if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>40_000_000) throw new Error('Image dimensions are too large. Please resize the photo.');
    const canvas=document.createElement('canvas'); const ctx=canvas.getContext('2d');
    let scale=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));
    for(let attempt=0;attempt<8;attempt++) {
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale)); canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      const data=canvas.toDataURL('image/jpeg',0.82-attempt*0.055);
      if(data.length<=600000) return data;
      scale*=0.8;
    }
    throw new Error('Unable to compress this photo. Try a smaller image.');
  } finally { URL.revokeObjectURL(url); }
}
$('receipt').addEventListener('change',async()=>{
  const file=$('receipt').files[0]; const token=++imageToken;
  selectedReceipt=null; $('receiptPreview').hidden=true; $('previewImage').removeAttribute('src'); $('receiptText').value=''; $('ocrFields').hidden=true; $('scanStatus').textContent=''; notice('formMessage','');
  imageBusy=!!file; syncButtons(); if(!file)return;
  try {
    const data=await compressImage(file); if(token!==imageToken)return;
    selectedReceipt=data; $('previewImage').src=data; $('receiptInfo').textContent=`Ready · about ${Math.ceil(data.length*0.75/1024)} KB compressed`; $('receiptPreview').hidden=false;
  } catch(error) { if(token===imageToken){$('receipt').value='';notice('formMessage',error.message,true);} }
  finally {if(token===imageToken){imageBusy=false;syncButtons();}}
});
$('removeReceipt').addEventListener('click',clearReceipt);
// Load OCR only on request; all other features are dependency-free.
function loadOCR() {
  if(window.Tesseract)return Promise.resolve(window.Tesseract);
  if(!ocrLoader) ocrLoader=new Promise((resolve,reject)=>{
    const script=document.createElement('script'); script.src='https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js'; script.async=true; script.crossOrigin='anonymous';
    const fail=()=>{clearTimeout(timer);script.remove();ocrLoader=null;reject(new Error('OCR library could not load. Check your connection and retry.'));};
    const timer=setTimeout(fail,20000);
    script.onload=()=>{clearTimeout(timer);if(window.Tesseract)resolve(window.Tesseract);else fail();};script.onerror=fail;document.head.append(script);
  });
  return ocrLoader;
}
$('scanReceipt').addEventListener('click',async()=>{
  if(!selectedReceipt||scanning)return;
  scanning=true;syncButtons();let worker;let expired=false;let timer;const source=selectedReceipt;
  try {
    $('scanStatus').textContent='Loading OCR engine…';
    const task=async()=>{
      const T=await loadOCR(); if(expired)return;
      const created=await T.createWorker('eng',1,{logger:m=>{if(!expired)$('scanStatus').textContent=`${m.status}${Number.isFinite(m.progress)?` · ${Math.round(m.progress*100)}%`:''}`;},errorHandler:()=>{}});
      if(expired){await created.terminate();return;}worker=created;
      const result=await worker.recognize(source);if(expired)return;
      $('receiptText').value=(result.data.text||'').slice(0,20000);$('ocrFields').hidden=false;
      $('scanStatus').textContent=result.data.text.trim()?'Scan complete. Review the text before saving.':'No readable text found. Try a clearer photo.';
    };
    await Promise.race([task(),new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(new Error('OCR timed out.'));},120000);})]);
  } catch(error){$('scanStatus').textContent='Scan unavailable. Check your connection or try a clearer photo. You can still save the purchase manually.';}
  finally{clearTimeout(timer);expired=true;if(worker)try{await worker.terminate();}catch{} scanning=false;syncButtons();}
});
form.addEventListener('submit',event=>{
  event.preventDefault();if(storageBlocked||imageBusy||scanning||submitting)return;
  submitting=true;syncButtons();notice('formMessage','');
  try {
    const p={id:id(),item:$('item').value.trim(),store:$('store').value.trim(),priceCents:R.cents($('price').value),purchaseDate:$('purchaseDate').value,returnDays:Number($('returnDays').value),currentCents:null,savedCents:0,receipt:selectedReceipt,receiptText:$('receiptText').value.trim()};
    if(!R.validPurchase(p)||p.purchaseDate>R.today()||p.purchaseDate<'1900-01-01')throw new Error('Please enter valid purchase details, including a non-future date.');
    if(commit([...purchases,p])){form.reset();clearReceipt();dateDefaults();notice('formMessage','Purchase saved successfully.');$('item').focus();}
    else notice('formMessage','Purchase not saved. See the storage warning above.',true);
  }catch(error){notice('formMessage',error.message,true);}finally{submitting=false;syncButtons();}
});
function render() {
  const now=R.today();renderedDate=now;
  const t=R.totals(purchases,now);
  for(const [key,value] of Object.entries({totalSpent:R.money(t.spent),totalSaved:R.money(t.saved),potentialSavings:R.money(t.potential),netSpending:R.money(t.net),activeReturns:t.active,expiringSoon:t.soon,purchaseCount:purchases.length})) $(key).textContent=value;
  const list=$('purchaseList');list.replaceChildren();
  const items=R.visible(purchases,$('search').value,$('filter').value,now);
  if(!items.length){const empty=document.createElement('div');empty.className='empty';const icon=document.createElement('span');icon.className='empty-icon';icon.textContent='▤';icon.setAttribute('aria-hidden','true');const title=document.createElement('strong');title.textContent=purchases.length?'No matching purchases':'Your purchases start here';const p=document.createElement('p');p.textContent=purchases.length?'Try a different search or return status.':'Add your first purchase or load sample data to explore.';empty.append(icon,title,p);list.append(empty);}
  for(const p of items)list.append(createCard(p,now));
  syncButtons();
}
function createCard(p,now){
  const card=$('purchaseTemplate').content.firstElementChild.cloneNode(true);const q=s=>card.querySelector(s);const text=(s,v)=>q(s).textContent=v;
  const days=R.daysLeft(p,now), potential=R.potential(p);card.classList.add(R.status(days));card.dataset.id=p.id;
  text('.item-name',p.item);text('.store-name',p.store);text('.original-price',R.money(p.priceCents));text('.deadline','Return by '+R.dateLabel(R.deadline(p)));
  text('.days-left',days<0?`Expired ${-days} day${days===-1?'':'s'} ago`:days===0?'Due today':`${days} day${days===1?'':'s'} left`);
  text('.purchase-meta',`Purchased ${R.dateLabel(R.dateValue(p.purchaseDate))} · ${p.returnDays}-day window`);
  const input=q('.current-price');input.id='price-'+p.id;q('.price-label').htmlFor=input.id;if(p.currentCents!==null)input.value=(p.currentCents/100).toFixed(2);
  text('.price-summary',potential>0?`${R.money(potential)} possible savings`:p.currentCents===null?'Compare prices':`Current ${R.money(p.currentCents)}`);
  const msg=q('.savings-message');msg.textContent=p.currentCents===null?'Enter the latest price you found.':potential>0?`Price dropped! You could save ${R.money(potential)}.`:p.currentCents>p.priceCents?'The current price is higher than what you paid.':p.currentCents===p.priceCents?'The price has not changed.':'Available price difference already recorded.';
  if(potential>0)msg.classList.add('price-drop');text('.saved-amount','Confirmed savings: '+R.money(p.savedCents));
  const update=q('.update-price-button');update.disabled=storageBlocked;
  update.addEventListener('click',()=>{if(!input.reportValidity())return;try{const v=input.value===''?null:R.cents(input.value);if(patch(p.id,{currentCents:v}))reopen(p.id,'.price-section');}catch(error){msg.textContent=error.message;}});
  const save=q('.savings-button');save.disabled=storageBlocked||potential<=0;
  save.addEventListener('click',()=>{if(confirm(`Did you actually receive ${R.money(potential)} back from the store?`)&&patch(p.id,{savedCents:p.savedCents+potential}))reopen(p.id,'.price-section');});
  const receipt=q('.receipt-section');receipt.hidden=!p.receipt&&!p.receiptText;if(p.receipt)q('.receipt-image').src=p.receipt;else q('.receipt-image').hidden=true;
  if(p.receiptText){q('.ocr-saved').hidden=false;text('.ocr-saved pre',p.receiptText);}
  const del=q('.delete-button');del.disabled=storageBlocked;del.addEventListener('click',()=>{if(confirm(`Delete ${p.item}? This also removes its receipt and savings from your totals.`))commit(purchases.filter(x=>x.id!==p.id));});
  return card;
}
function reopen(purchaseId,selector){const card=Array.from($('purchaseList').children).find(el=>el.dataset.id===purchaseId);if(card)card.querySelector(selector).open=true;}
$('search').addEventListener('input',render);$('filter').addEventListener('change',render);
$('newPurchase').addEventListener('click',()=>{$('addPanel').scrollIntoView({block:'start'});$('item').focus({preventScroll:true});});
$('demoButton').addEventListener('click',()=>{
  if(purchases.length&&!confirm('Add three sample purchases to your existing list?'))return;
  const base=R.dateValue(R.today());const make=(item,store,price,offset,ret,current,saved)=>({id:id(),item,store,priceCents:price,purchaseDate:new Date(base-offset*86400000).toISOString().slice(0,10),returnDays:ret,currentCents:current,savedCents:saved,receipt:null,receiptText:''});
  commit([...purchases,make('Wireless headphones','Best Buy',12999,14,30,8999,0),make('Mechanical keyboard','Amazon',8999,28,30,7499,1500),make('Running shoes','Nike',5999,45,30,null,0)]);
});
// Refresh at a date boundary, without repeatedly destroying in-progress inputs.
setInterval(()=>{if(renderedDate!==R.today()){ $('purchaseDate').max=R.today();render();}},30000);
window.addEventListener('storage',event=>{if(event.key!==KEY&&event.key!==null)return;try{purchases=R.decode(localStorage.getItem(KEY));storageBlocked=false;notice('storageWarning','');render();}catch{storageBlocked=true;notice('storageWarning','Saved data changed in another tab and could not be read. Reload to recover.',true);render();}});
load();dateDefaults();render();
