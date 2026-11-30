/* Pure domain functions, shared by the UI and Node tests. */
(function (root) {
  'use strict';
  const DAY = 86400000;
  const MAX_CENTS = 100000000;
  function today(now = new Date()) {
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  }
  function dateValue(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const stamp = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0,10) === value ? stamp : NaN;
  }
  function deadline(p) { return dateValue(p.purchaseDate) + p.returnDays * DAY; }
  function daysLeft(p, date = today()) { return Math.round((deadline(p)-dateValue(date))/DAY); }
  function status(days) { return days < 0 ? 'expired' : days <= 7 ? 'expiring-soon' : 'active'; }
  function dateLabel(stamp) { return new Date(stamp).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}); }
  function money(cents) { return (cents/100).toLocaleString('en-US',{style:'currency',currency:'USD'}); }
  function cents(value) {
    const str = String(value).trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(str)) throw new Error('Enter a valid price with up to two decimal places.');
    const result = Math.round(Number(str)*100);
    if (!Number.isSafeInteger(result) || result > MAX_CENTS) throw new Error('Price must be between $0 and $1,000,000.');
    return result;
  }
  function potential(p) { return p.currentCents === null ? 0 : Math.max(0,p.priceCents-p.currentCents-p.savedCents); }
  function totals(items, date = today()) {
    return items.reduce((t,p)=>{
      const days=daysLeft(p,date);
      t.spent+=p.priceCents; t.saved+=p.savedCents; t.potential+=potential(p);
      t.net+=p.priceCents-p.savedCents; t.active+=Number(days>=0); t.soon+=Number(days>=0&&days<=7);
      return t;
    },{spent:0,saved:0,potential:0,net:0,active:0,soon:0});
  }
  function sorted(items) { return [...items].sort((a,b)=>deadline(a)-deadline(b)); }
  function visible(items, query, filter, date=today()) {
    const q=query.trim().toLowerCase();
    return sorted(items).filter(p=>{
      const d=daysLeft(p,date);
      return (p.item+' '+p.store).toLowerCase().includes(q) && (filter==='all'||(filter==='active'&&d>=0)||(filter==='soon'&&d>=0&&d<=7)||(filter==='expired'&&d<0));
    });
  }
  function validCents(n) { return Number.isSafeInteger(n)&&n>=0&&n<=MAX_CENTS; }
  function validPurchase(p) {
    return !!p && typeof p.id==='string' && p.id.length>0 && p.id.length<=100 && typeof p.item==='string' && p.item.trim().length>0 && p.item.length<=120 && typeof p.store==='string' && p.store.trim().length>0 && p.store.length<=100 && validCents(p.priceCents) && (p.currentCents===null||validCents(p.currentCents)) && validCents(p.savedCents) && p.savedCents<=p.priceCents && Number.isFinite(dateValue(p.purchaseDate)) && Number.isInteger(p.returnDays)&&p.returnDays>=0&&p.returnDays<=3650 && (p.receipt===null||(typeof p.receipt==='string'&&p.receipt.length<=800000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.receipt))) && typeof p.receiptText==='string'&&p.receiptText.length<=20000;
  }
  function decode(raw) {
    if(raw===null) return [];
    const data=JSON.parse(raw);
    if(!Array.isArray(data)||!data.every(validPurchase)||new Set(data.map(p=>p.id)).size!==data.length) throw new Error('Saved data has an invalid format.');
    return data;
  }
  const api={today,dateValue,deadline,daysLeft,status,dateLabel,money,cents,potential,totals,sorted,visible,validPurchase,decode};
  if(typeof module==='object'&&module.exports) module.exports=api; else root.Rewind=api;
})(globalThis);
