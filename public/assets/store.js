(function(){
  const CART_KEY='rh-print-cart-v1';
  const SIZE_TIERS=[
    {key:'8x10',portrait:'8 × 10 in',landscape:'10 × 8 in',cents:3800},
    {key:'11x14',portrait:'11 × 14 in',landscape:'14 × 11 in',cents:5200},
    {key:'16x20',portrait:'16 × 20 in',landscape:'20 × 16 in',cents:8500},
    {key:'18x24',portrait:'18 × 24 in',landscape:'24 × 18 in',cents:12000},
    {key:'24x32',portrait:'24 × 32 in',landscape:'32 × 24 in',cents:16500},
    {key:'a4',portrait:'A4',landscape:'A4 landscape',cents:4000},
    {key:'a3',portrait:'A3',landscape:'A3 landscape',cents:6000},
    {key:'a2',portrait:'A2',landscape:'A2 landscape',cents:8800},
    {key:'a1',portrait:'A1',landscape:'A1 landscape',cents:16500},
    {key:'30x40cm',portrait:'30 × 40 cm',landscape:'40 × 30 cm',cents:6000},
    {key:'40x50cm',portrait:'40 × 50 cm',landscape:'50 × 40 cm',cents:8500}
  ];
  const readCart=()=>{try{return JSON.parse(localStorage.getItem(CART_KEY)||'[]')}catch{return[]}};
  const saveCart=(cart)=>{localStorage.setItem(CART_KEY,JSON.stringify(cart));renderCart()};
  let displayCurrency = 'EUR';
  let rates = {EUR: 1};
  const euro = cents => new Intl.NumberFormat('en', {style:'currency', currency:displayCurrency, currencyDisplay:'code'}).format(cents / 100 * rates[displayCurrency]);
  const escapeHtml=(s)=>String(s).replace(/[&<>"']/g,(c)=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let products=[],prices={};
  Promise.all([fetch('/catalog.json').then(r=>r.json()).catch(()=>[]),fetch('/prices.json').then(r=>r.json()).catch(()=>({}))]).then(([p,pr])=>{products=p;prices=pr;renderOptions();syncPrices();renderCart()});
  function tierFor(sizeId){return SIZE_TIERS.find(x=>x.key===sizeId)}
  function displayPriceFor(sizeId){const tier=tierFor(sizeId);return tier?tier.cents:0}
  function checkoutPriceFor(productId,sizeId){return prices[productId+':'+sizeId]||0}
  function landscape(product){return Number(product.width)>Number(product.height)}
  function renderOptions(){const detail=document.querySelector('[data-product-detail]');if(!detail)return;const product=products.find(x=>x.id===detail.dataset.productDetail);const select=detail.querySelector('[data-size]');if(!product||!select)return;const isLandscape=landscape(product);select.innerHTML='<option value="">Choose a size</option>'+SIZE_TIERS.map(t=>'<option value="'+t.key+'">'+(isLandscape?t.landscape:t.portrait)+' · '+euro(t.cents)+'</option>').join('');const note=detail.querySelector('[data-size-direction]');if(note)note.textContent=isLandscape?'Landscape formats follow the photograph’s orientation.':'Portrait formats follow the photograph’s orientation.'}
  function syncPrices(){document.querySelectorAll('[data-product]').forEach(card=>{const label=card.querySelector('[data-card-price]');if(label)label.textContent='from '+euro(SIZE_TIERS[0].cents)});const detail=document.querySelector('[data-product-detail]');if(detail)updateProductPrice(detail)}
  function updateProductPrice(detail){const select=detail.querySelector('[data-size]');const selected=select&&select.value;const tier=selected?tierFor(selected):null;const label=detail.querySelector('[data-current-price]');const add=detail.querySelector('[data-add-to-cart]');if(label)label.textContent=tier?euro(tier.cents):'Choose a size to see its price';if(add){const ready=selected&&checkoutPriceFor(detail.dataset.productDetail,selected);add.disabled=!ready;if(!ready)add.textContent='Checkout setup in progress'}}
  document.querySelectorAll('[data-qty-up],[data-qty-down]').forEach(button=>button.addEventListener('click',()=>{const detail=button.closest('[data-product-detail]');const quantity=detail?.querySelector('[data-quantity]');if(!quantity)return;const current=Number(quantity.textContent)||1;quantity.textContent=String(Math.max(1,Math.min(5,current+(button.hasAttribute('data-qty-up')?1:-1))))}));
  document.querySelectorAll('[data-size]').forEach(s=>s.addEventListener('change',()=>{const d=s.closest('[data-product-detail]');if(d)updateProductPrice(d)}));
  document.querySelectorAll('[data-add-to-cart]').forEach(btn=>btn.addEventListener('click',()=>{const detail=btn.closest('[data-product-detail]');const id=detail.dataset.productDetail;const select=detail.querySelector('[data-size]');const sizeId=select.value;const sizeLabel=select.options[select.selectedIndex].text;const quantity=Math.max(1,Math.min(5,Number(detail.querySelector('[data-quantity]')?.textContent||1)));if(!checkoutPriceFor(id,sizeId))return;const cart=readCart();const existing=cart.find(i=>i.id===id&&i.sizeId===sizeId);if(existing)existing.quantity=Math.min(5,existing.quantity+quantity);else cart.push({id,sizeId,sizeLabel,quantity});saveCart(cart);openCart()}));
  const backdrop=document.querySelector('.cart-backdrop'),panel=document.querySelector('.cart-panel');
  function openCart(){if(!panel)return;panel.classList.add('open');backdrop?.classList.add('open');panel.setAttribute('aria-hidden','false');document.body.style.overflow='hidden'}
  function closeCart(){panel?.classList.remove('open');backdrop?.classList.remove('open');panel?.setAttribute('aria-hidden','true');document.body.style.overflow=''}
  document.querySelectorAll('[data-open-cart]').forEach(b=>b.addEventListener('click',openCart));document.querySelectorAll('[data-close-cart]').forEach(b=>b.addEventListener('click',closeCart));backdrop?.addEventListener('click',closeCart);document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCart()});
  function renderCart(){if(!panel)return;const list=panel.querySelector('[data-cart-items]');const items=readCart();let total=0;const count=items.reduce((n,i)=>n+i.quantity,0);document.querySelectorAll('[data-cart-count]').forEach(e=>e.textContent=count);if(!items.length){list.innerHTML='<p class="cart-empty">Your basket is empty.</p>'}else{list.innerHTML=items.map((item,index)=>{const p=products.find(x=>x.id===item.id);const cents=displayPriceFor(item.sizeId);total+=cents*item.quantity;return '<div class="cart-row"><img src="'+escapeHtml(p?p.image:'')+'" alt=""><div><strong>'+escapeHtml(p?p.title:'Print')+'</strong><small>'+escapeHtml(item.sizeLabel.split(' · ')[0])+' · '+item.quantity+' × '+euro(cents)+'</small><button type="button" data-remove="'+index+'">Remove</button></div><span>'+euro(cents*item.quantity)+'</span></div>'}).join('');list.querySelectorAll('[data-remove]').forEach(b=>b.addEventListener('click',()=>{const c=readCart();c.splice(Number(b.dataset.remove),1);saveCart(c)}))}const totalEl=panel.querySelector('[data-cart-total]');if(totalEl)totalEl.textContent=euro(total);const checkout=panel.querySelector('[data-checkout]');if(checkout)checkout.disabled=!items.length||items.some(i=>!checkoutPriceFor(i.id,i.sizeId))}
  const checkout=document.querySelector('[data-checkout]');checkout?.addEventListener('click',async()=>{const error=panel.querySelector('[data-cart-error]');error.textContent='';checkout.disabled=true;checkout.textContent='Opening secure checkout…';try{const response=await fetch('/api/create-checkout-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:readCart()})});const data=await response.json();if(!response.ok)throw new Error(data.error||'Checkout is not configured yet.');if(!data.url)throw new Error('Stripe did not return a checkout link.');location.assign(data.url)}catch(err){error.textContent=err.message;checkout.disabled=false;checkout.textContent='Continue to secure checkout'}});
  document.querySelectorAll('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed','false'));btn.setAttribute('aria-pressed','true');document.querySelectorAll('.product-card').forEach(card=>{card.hidden=btn.dataset.filter!=='all'&&card.dataset.collection!==btn.dataset.filter})}));
  const toggle=document.querySelector('[data-menu-toggle]');toggle?.addEventListener('click',()=>{const nav=document.querySelector('.nav');const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open))});
  document.querySelectorAll('[data-contact-email]').forEach(el=>{if(window.RH_CONFIG&&RH_CONFIG.contactEmail){el.href='mailto:'+RH_CONFIG.contactEmail;el.textContent=RH_CONFIG.contactEmail}else{el.removeAttribute('href');el.textContent='Add your contact email before launch'}});
  const slideshow=document.querySelector('[data-slideshow]');if(slideshow){const images=JSON.parse(slideshow.dataset.slides);let i=0;const img=slideshow.querySelector('img');const count=slideshow.querySelector('[data-slide-count]');function show(n){i=(n+images.length)%images.length;img.src=images[i].image;img.alt=images[i].alt;if(count)count.textContent=String(i+1).padStart(2,'0')+' / '+String(images.length).padStart(2,'0')}slideshow.querySelector('[data-prev]')?.addEventListener('click',()=>show(i-1));slideshow.querySelector('[data-next]')?.addEventListener('click',()=>show(i+1));show(0)}
  async function installCurrencyMenu() {
    const nav = document.querySelector('.nav');
    if (!nav) return;
    const menu = document.createElement('select');
    menu.setAttribute('aria-label', 'Display currency');
    menu.style.cssText = 'max-width:14em;font:inherit;background:Canvas;color:CanvasText;padding:4px;border:1px solid #aaa;border-radius:3px';
    nav.append(menu);
    const note = 'Converted prices are estimates. Checkout charges in EUR.';
    const notices = [...document.querySelectorAll('.shop-toolbar,.product-info,.cart-total')].map(target => {
      const p = document.createElement('small'); p.textContent = note; p.hidden = true; target.after(p);
      if (target.matches('.product-info,.shop-toolbar')) target.append(p);
      return p;
    });
    const names = new Intl.DisplayNames(['en'], {type:'currency'});
    const preferred = ['USD','EUR','GBP','AUD','CAD'];
    function options(codes) { menu.replaceChildren(...codes.map(code => new Option(code + ' · ' + names.of(code),code))); menu.value = displayCurrency; }
    function apply(code) {
      displayCurrency = rates[code] > 0 ? code : 'EUR'; menu.value = displayCurrency;
      const size = document.querySelector('[data-size]'), selected = size?.value;
      renderOptions(); if (size) size.value = selected; syncPrices(); renderCart();
      notices.forEach(p => p.hidden = displayCurrency === 'EUR');
    }
    options(['EUR']);
    const countryRequest = fetch('/cdn-cgi/trace').then(r=>r.text()).then(t=>t.match(/^loc=([A-Z]{2})/m)?.[1]).catch(()=>null);
    try {
      const response = await fetch('https://open.er-api.com/v6/latest/EUR');
      const data = await response.json(); if (data.result !== 'success' || data.base_code !== 'EUR') return;
      rates = data.rates; options([...preferred,...Object.keys(rates).filter(c=>!preferred.includes(c)).sort()]);
      menu.addEventListener('change',()=>{apply(menu.value);localStorage.setItem('rh-display-currency',displayCurrency)});
      const country = await countryRequest;
      const special = {US:'USD',GB:'GBP',AU:'AUD',CA:'CAD',CH:'CHF',JP:'JPY',CN:'CNY',IN:'INR',NZ:'NZD',ZA:'ZAR',KR:'KRW',LK:'LKR',SG:'SGD',HK:'HKD',DK:'DKK',NO:'NOK',SE:'SEK',PL:'PLN',MX:'MXN',BR:'BRL',AE:'AED',TH:'THB',PH:'PHP',ID:'IDR',VN:'VND',IL:'ILS',TR:'TRY',TW:'TWD',CZ:'CZK',HU:'HUF',RO:'RON',MY:'MYR',SA:'SAR',EG:'EGP',CO:'COP',AR:'ARS',CL:'CLP',PE:'PEN',IS:'ISK',MA:'MAD',CR:'CRC',DO:'DOP',UA:'UAH',BH:'BHD',JO:'JOD',KW:'KWD',OM:'OMR',QA:'QAR',BG:'EUR'};
      const inferred = special[country] || Object.keys(rates).find(code=>country && code.startsWith(country)) || 'EUR';
      apply(localStorage.getItem('rh-display-currency') || inferred);
    } catch { apply('EUR'); }
  }
  installCurrencyMenu();
})();
