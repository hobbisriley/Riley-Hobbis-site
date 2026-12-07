const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});

export async function onRequestPost({request,env}){
  if(!env.STRIPE_SECRET_KEY||!env.STRIPE_PRICE_MAP||!env.STRIPE_SHIPPING_RATE_IDS||!env.SITE_URL){return json({error:'Secure checkout is not configured yet. Please contact Riley.'},503)}
  let siteUrl,priceMap,shippingRates,allowedCountries;
  try{siteUrl=new URL(env.SITE_URL);priceMap=JSON.parse(env.STRIPE_PRICE_MAP);shippingRates=JSON.parse(env.STRIPE_SHIPPING_RATE_IDS);allowedCountries=(env.SHIPPING_COUNTRIES||'FR,BE,DE,ES,IT,NL,AT,LU,PT').split(',').map(x=>x.trim().toUpperCase()).filter(Boolean)}catch{return json({error:'Checkout settings need to be corrected.'},503)}
  const origin=request.headers.get('Origin');if(origin&&origin!==siteUrl.origin)return json({error:'Request origin is not allowed.'},403);
  let body;try{body=await request.json()}catch{return json({error:'Invalid basket.'},400)}
  if(!Array.isArray(body.items)||body.items.length<1||body.items.length>8)return json({error:'Your basket could not be read.'},400);
  const lineItems=[];
  for(const item of body.items){
    const key=String(item.id||'')+':'+String(item.sizeId||'');const price=priceMap[key];const quantity=Number(item.quantity);
    if(!price||!/^price_[A-Za-z0-9]+$/.test(price)||!Number.isInteger(quantity)||quantity<1||quantity>5)return json({error:'A print or size in your basket is not available.'},400);
    lineItems.push({price,quantity});
  }
  if(!Array.isArray(shippingRates)||shippingRates.length<1||shippingRates.length>5||shippingRates.some(id=>!/^shr_[A-Za-z0-9]+$/.test(id)))return json({error:'Shipping rates are not configured yet.'},503);
  if(!allowedCountries.length||allowedCountries.some(c=>!/^[A-Z]{2}$/.test(c)))return json({error:'Shipping destinations need to be configured.'},503);
  const form=new URLSearchParams();form.set('mode','payment');form.set('billing_address_collection','auto');form.set('success_url',siteUrl.origin+'/order-success.html?session_id={CHECKOUT_SESSION_ID}');form.set('cancel_url',siteUrl.origin+'/shop/');form.set('allow_promotion_codes','true');form.set('phone_number_collection[enabled]','true');
  allowedCountries.forEach((country,i)=>form.set('shipping_address_collection[allowed_countries]['+i+']',country));
  shippingRates.forEach((id,i)=>form.set('shipping_options['+i+'][shipping_rate]',id));
  lineItems.forEach((item,i)=>{form.set('line_items['+i+'][price]',item.price);form.set('line_items['+i+'][quantity]',String(item.quantity))});
  try{
    const stripe=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{'authorization':'Bearer '+env.STRIPE_SECRET_KEY,'content-type':'application/x-www-form-urlencoded'},body:form.toString()});
    const result=await stripe.json();if(!stripe.ok)return json({error:'Stripe could not start checkout. Please try again shortly.'},502);return json({url:result.url});
  }catch{return json({error:'Checkout is temporarily unavailable.'},502)}
}
