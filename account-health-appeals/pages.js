'use strict';
const fs = require('fs');
const path = require('path');

const SPRITE = fs.readFileSync(path.join(__dirname, 'sprite.html'), 'utf8');
const EMAIL = 'help@accounthealthappeals.com';

const PLANS = {
  starter: { id: 'svc-starter', name: 'Rescue Starter', price: '$249' },
  plus: { id: 'svc-plus', name: 'Rescue Plus', price: '$549' },
  full: { id: 'svc-section3', name: 'Full Rescue', price: '$999' },
  emergency: { id: 'svc-expedited', name: 'Emergency Rescue', price: '$1,299' },
  ahr: { id: 'svc-ahr', name: 'Account Health & IP Defense', price: '$549' },
  asin: { id: 'svc-asin', name: 'ASIN Suppression & Buy Box Recovery', price: '$549' },
  ungate: { id: 'svc-ungating', name: 'Brand & Category Ungating', price: '$199' }
};

// Rules run in the browser. Matching is keyword based and deliberately simple.
const RULES = [
  { key: 'section3', name: 'Account deactivation (Section 3)', villain: 'warden', plan: 'full', urgency: 'High',
    re: ['section 3', 'business solutions agreement', 'selling account (has been|was) (deactivated|blocked)', 'account (has been|was) (deactivated|suspended)', 'deactivat', 'no longer (be )?allowed to sell', 'selling privileges (have been|were) (removed|suspended)'],
    what: 'Amazon has turned off your selling account. Section 3 of the Business Solutions Agreement lets Amazon do this. The notice usually names a reason, such as authenticity, related accounts or verification.',
    next: ['Read the notice twice and note the exact reason and any deadline.', 'Collect 365 days of supplier invoices, ID and bank documents.', 'Write down what really happened, in plain facts, before drafting anything.', 'Submit one clear Plan of Action: root cause, corrective actions, preventive controls.'],
    avoid: [] },
  { key: 'authenticity', name: 'Authenticity (inauthentic item) complaint', villain: 'ip', plan: 'ahr', urgency: 'High',
    re: ['inauthentic', 'authenticity', 'counterfeit', 'not genuine', 'customers? (have )?(reported|complained)[^.]{0,60}(authentic|genuine|fake)', 'supply chain'],
    what: 'Customers or brands have said an item is not genuine. Amazon usually asks for invoices that prove where your inventory came from.',
    next: ['Pull invoices from your supplier for the named ASINs.', 'Check invoices show your business name, supplier details, items and quantities.', 'Explain how you source and store inventory, then how you will prevent a repeat.'],
    avoid: ['Do not submit invoices you cannot back up.', 'Do not argue the claim without evidence.'] },
  { key: 'condition', name: 'Item condition complaint', villain: 'policy', plan: 'ahr', urgency: 'Medium',
    re: ['condition complaint', 'used sold as new', 'item not as described', 'not as described', 'item condition', 'used item', 'product condition'],
    what: 'Buyers say what arrived was used, damaged or different from the listing. Too many of these can put listings or the account at risk.',
    next: ['List the orders and ASINs mentioned.', 'Fix the cause: listing wording, packaging, or supplier quality.', 'Describe the fix and your new checks in your Plan of Action.'],
    avoid: ['Do not just promise to do better. Show the specific change.', 'Do not blame buyers.'] },
  { key: 'ip', name: 'Intellectual property (trademark, copyright, patent) complaint', villain: 'ip', plan: 'ahr', urgency: 'High',
    re: ['intellectual property', 'trademark', 'copyright', 'patent', 'rights owner', 'rights holder', 'infring', 'ip complaint'],
    what: 'A rights owner says a listing violates their trademark, copyright or patent. Repeated complaints can lead to suspension, so each one needs a documented response.',
    next: ['Note the complaint ID, ASINs and the rights owner.', 'Check your authorization or supplier documentation.', 'Consider asking the rights owner to retract if you were authorized.'],
    avoid: ['Do not relist the item under a new ASIN.', 'Do not ignore a complaint that has a deadline.'] },
  { key: 'related', name: 'Related or linked account', villain: 'related', plan: 'full', urgency: 'High',
    re: ['related account', 'linked account', 'associated account', 'another account', 'closely related', 'duplicate account', 'multiple accounts'],
    what: 'Amazon thinks your account is connected to another account that was closed. You usually need to show how the accounts are separate, or what the connection was.',
    next: ['Gather what could connect you: address, bank, device, people, IP address.', 'Be honest about any shared details.', 'Explain the separation and your controls in the Plan of Action.'],
    avoid: ['Do not hide past accounts.'] },
  { key: 'kyc', name: 'Identity or business verification', villain: 'warden', plan: 'starter', urgency: 'High',
    re: ['verify your identity', 'identity verification', 'seller verification', 'video call', 'video verification', 'verification (is )?required', 'persona', 'government.issued id', 'business verification'],
    what: 'Amazon needs to confirm who you are and that your business is real. Mismatched names or addresses are a common reason this stalls.',
    next: ['Make sure the ID, bank and address documents match exactly.', 'Use clear, uncropped, recent documents.', 'Prepare for a live video call if asked.'],
    avoid: ['Do not upload blurry or edited files.', 'Do not submit the same documents repeatedly without checking the match.'] },
  { key: 'odr', name: 'Performance metrics (order defects, late shipping, cancellations)', villain: 'policy', plan: 'plus', urgency: 'Medium',
    re: ['order defect rate', 'late shipment', 'pre.fulfillment cancel', 'valid tracking', 'performance targets', 'odr', 'cancellation rate', 'account health rating', 'ahr'],
    what: 'Your account is missing one or more performance targets, such as defect rate or late shipment rate. Amazon wants a clear fix.',
    next: ['Find which metric is out of range and the orders behind it.', 'Fix the process behind it: shipping, inventory or customer service.', 'Show the numbers moving in the right direction.'],
    avoid: ['Do not wait for the next review period to act.', 'Do not remove or re-create listings to hide the problem.'] },
  { key: 'restricted', name: 'Restricted product or approval needed', villain: 'asin', plan: 'ungate', urgency: 'Medium',
    re: ['restricted product', 'restricted category', 'approval (is )?required', 'requires approval', 'hazmat', 'dangerous goods', 'prohibited', 'brand approval', 'gated'],
    what: 'A product needs approval or is not allowed to be sold the way it is listed. Fixing it usually means documents or removing the listing.',
    next: ['Identify the product, category or brand named.', 'Gather invoices or letters of authorization.', 'Apply or appeal using the approval flow in Seller Central.'],
    avoid: ['Do not keep selling the item while it is flagged.', 'Do not submit invoices that do not match the product.'] },
  { key: 'pricing', name: 'Pricing or listing suppression', villain: 'asin', plan: 'asin', urgency: 'Medium',
    re: ['pricing error', 'price gouging', 'fair pricing', 'higher than average', 'suppressed', 'buy box', 'featured offer', 'listing (has been )?removed', 'search suppressed'],
    what: 'A listing is hidden or has lost the Featured Offer because of pricing or listing quality rules.',
    next: ['Check the Fix Your Products or Account Health pages for the reason.', 'Correct the price or listing data.', 'Use the reinstate button or appeal once fixed.'],
    avoid: ['Do not change the price back and forth.', 'Do not create a duplicate listing.'] },
  { key: 'reviews', name: 'Review manipulation', villain: 'policy', plan: 'full', urgency: 'High',
    re: ['review manipulation', 'manipulat[^.]{0,30}review', 'incentivi[sz]ed review', 'fake review', 'review abuse', 'reviews? (policy|violation)'],
    what: 'Amazon believes reviews were influenced in a way its policies forbid. These cases are serious and need a careful, honest explanation.',
    next: ['Stop any review-related outreach or inserts right away.', 'Write down every review-related practice you have used.', 'Explain what changed in plain terms.'],
    avoid: ['Do not hide past practices.', 'Do not contact buyers about reviews while this is open.'] },
  { key: 'funds', name: 'Funds hold or disbursement review', villain: 'funds', plan: 'full', urgency: 'High',
    re: ['funds? (have been |are |is )?(held|withheld|on hold)', 'disbursement', 'reserve', 'withheld', 'payment (is )?(held|on hold)', '90.day', 'balance (is )?held'],
    what: 'Amazon is holding some or all of your payouts, often together with a deactivation or verification request.',
    next: ['Check whether your account is also suspended or only under review.', 'Prepare identity, bank and sourcing documents.', 'Respond to any funds-release request with complete records.'],
    avoid: ['Do not change your bank details mid-review.', 'Do not open many cases asking for release.'] }
];

const CSS = `
<style>
.eyebrow{color:#0a664c!important}.trust-bar a,.crumbs a,.dec-box a,.form-card a,.footer-flex a{text-decoration:underline}.trust-bar a{color:#0a664c}
.dec-grid{display:grid;gap:18px}
.dec-box textarea{width:100%;min-height:210px;font:1rem/1.5 inherit;padding:14px;border:2px solid #cfc3ad;border-radius:14px;background:#fff;color:#1b2a36}
.dec-box textarea:focus{outline:3px solid rgba(13,127,95,.35);border-color:#0d7f5f}
.dec-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:12px}
.dec-warn{font-size:.88rem;color:#53626e}
.dec-res{margin-top:18px;border:2px solid #0d7f5f;border-radius:18px;background:#fff;padding:22px;display:grid;gap:12px}
.dec-res[hidden]{display:none}
.dec-head{display:flex;gap:16px;align-items:center}
.dec-head svg{flex:none}
.urg{display:inline-block;font-size:.75rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:4px 10px;border-radius:999px;color:#fff}
.urg-High{background:#c62828}.urg-Medium{background:#b7791f}.urg-Low{background:#0d7f5f}
.dec-cols{display:grid;gap:14px}
.dec-cols h3{font-size:1rem;margin-bottom:6px}
.dec-cols ul{margin:0 0 0 18px;display:grid;gap:5px}
.dec-avoid{background:#fff3f2;border:1px solid #f1c9c5;border-radius:14px;padding:14px}
.dec-do{background:#e3f4ec;border:1px solid #bfe3d1;border-radius:14px;padding:14px}
.dec-found{font-size:.9rem;color:#53626e}
.dec-list{display:grid;gap:12px;margin-top:10px}
.dec-list article{background:#fff;border:1px solid #e3d8c6;border-radius:14px;padding:16px}
.dec-list h3{font-size:1.05rem;margin-bottom:4px}
.dec-list p{margin:0;font-size:.95rem;color:#53626e}
.reply{display:inline-flex;gap:8px;align-items:center;background:#e3f4ec;color:#12263a;font-weight:700;font-size:.9rem;border-radius:999px;padding:7px 14px}
.form-card{background:#fff;border:1px solid #e3d8c6;border-radius:18px;padding:22px;display:grid;gap:12px;margin-top:22px}
.form-card label{font-weight:700;font-size:.92rem;color:#12263a;display:block;margin-bottom:4px}
.form-card input,.form-card select,.form-card textarea{width:100%;font:1rem inherit;padding:12px;border:1.5px solid #cfc3ad;border-radius:12px;background:#fff;color:#1b2a36}
.form-card textarea{min-height:100px}
.form-card .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.fmsg{font-weight:700;min-height:1.3em}.fmsg.ok{color:#0a664c}.fmsg.err{color:#c62828}
.plan-line{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.btn-red{background:#c62828;color:#fff}.btn-red:hover{background:#a31f1f}
.btn-green2{background:#0d7f5f;color:#fff}.btn-green2:hover{background:#0a664c}
@media(min-width:760px){.dec-cols{grid-template-columns:1fr 1fr}.dec-list{grid-template-columns:1fr 1fr}}
</style>`;

const LEAD_JS = `
function toast(m){alert(m)}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-buy]');if(!b)return;var l=b.textContent;b.disabled=true;b.textContent='Opening secure checkout...';
fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:[{id:b.getAttribute('data-buy'),qty:1}]})}).then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d}})}).then(function(x){if(x.ok&&x.d.url){location.href=x.d.url;return}if(x.ok&&x.d.downloadUrl){location.href=x.d.downloadUrl;return}throw 0}).catch(function(){b.disabled=false;b.textContent=l;alert('Checkout could not open. Please try again or email ${EMAIL}.')})});
function sendLead(form,payload,msg,btn,label){
 msg.className='fmsg';msg.textContent='';
 if(!payload.name||!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(payload.email||'')){msg.className='fmsg err';msg.textContent='Please add your name and a valid email.';return}
 btn.disabled=true;btn.textContent='Sending...';
 fetch('/api/leads',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(function(r){return r.json().then(function(d){return{ok:r.ok,d:d}})}).then(function(x){if(!x.ok)throw new Error(x.d.error||'fail');form.reset();msg.className='fmsg ok';msg.textContent='Thank you. We reply the same business day, usually within a few hours (8 AM–8 PM ET).'}).catch(function(e){msg.className='fmsg err';msg.textContent=(e&&e.message&&e.message!=='fail')?e.message:'Something went wrong. Please email ${EMAIL}.'}).then(function(){btn.disabled=false;btn.textContent=label});
}`;

function renderDecoderPage({ renderLayout, SITE_URL }) {
  const faq = [
    ['Is the Suspension Notice Decoder really free?', 'Yes. It is free, needs no signup and runs entirely in your browser. The text you paste is not uploaded unless you choose to send it to us through the form.'],
    ['How accurate is it?', 'It matches keywords and phrases against common Amazon notice types, so it is a quick first guide, not a diagnosis. Read your actual notice and, if it is serious, ask a person to review it.'],
    ['Does it replace legal advice?', 'No. It is an automated guide, not legal advice, and no one can guarantee reinstatement because Amazon makes the final decision.'],
    ['What should I never do after a suspension notice?', 'Do not open many cases for the same issue, do not copy a generic template, do not edit or invent documents and do not create a new account to sell around the suspension.']
  ];
  const list = RULES.map(r => `<article><h3>${r.name}</h3><p>${r.what}</p></article>`).join('');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebApplication', name: 'Amazon Suspension Notice Decoder', url: `${SITE_URL}/decoder`, applicationCategory: 'BusinessApplication', operatingSystem: 'Any (web browser)', description: 'Free tool that reads pasted Amazon seller notice text in your browser and explains the likely issue, urgency and next steps.', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@type': 'Organization', name: 'Account Health Appeals', slogan: 'E-Commerce Solutions', url: `${SITE_URL}/`, sameAs: ['https://x.com/AcctHealthApp'] } },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` }, { '@type': 'ListItem', position: 2, name: 'Notice Decoder', item: `${SITE_URL}/decoder` }] }
    ]
  };
  const data = JSON.stringify({ rules: RULES, plans: PLANS }).replace(/</g, '\\u003c');
  const body = `${SPRITE}${CSS}
    <div class="crumbs"><a href="/">Home</a> &rsaquo; Notice Decoder</div>
    <span class="eyebrow">Free tool</span>
    <h1>Amazon Suspension Notice Decoder</h1>
    <p class="lead">Paste the text of your Amazon notice. We&rsquo;ll tell you in plain English what it probably means, how urgent it is, what to do next and what not to do. Free, instant, and nothing leaves your browser.</p>
    <div class="dec-box card">
      <label for="notice" style="font-weight:700">Your notice text</label>
      <textarea id="notice" placeholder="Paste the email or Account Health notice here. Remove personal details if you like. Never include passwords."></textarea>
      <div class="dec-row">
        <button class="btn btn-red" type="button" id="decode">Decode my notice</button>
        <button class="btn btn-ghost" type="button" id="clear" style="background:#eef2f6;color:#12263a">Clear</button>
        <span class="dec-warn">Runs in your browser. Nothing is uploaded unless you send it to us below.</span>
      </div>
      <div class="dec-res" id="res" hidden aria-live="polite"></div>
    </div>

    <form class="form-card" id="decForm" novalidate aria-labelledby="dfh">
      <h2 id="dfh" style="margin:0">Want a person to look at it? Free case review</h2>
      <p class="reply" role="note">We reply the same business day, usually within a few hours (8 AM&ndash;8 PM ET)</p>
      <div><label for="dn">Your name</label><input id="dn" autocomplete="name" required></div>
      <div><label for="de">Email</label><input id="de" type="email" autocomplete="email" required></div>
      <div><label for="di">What happened?</label><select id="di"></select></div>
      <div><label for="dnotes">Your notice and details</label><textarea id="dnotes" placeholder="Your notice text is filled in here when you press the button above."></textarea></div>
      <div class="hp" aria-hidden="true"><label for="dw">Website</label><input id="dw" tabindex="-1" autocomplete="off"></div>
      <button class="btn btn-green2" type="submit" id="dbtn">Send my case for review</button>
      <p class="fmsg" id="dmsg" role="status" aria-live="polite"></p>
      <p class="dec-warn">Automated guide, not legal advice. We are not affiliated with Amazon and no one can guarantee reinstatement.</p>
    </form>

    <h2>Common Amazon notices, decoded</h2>
    <p>These are the notice types the decoder looks for. If yours is not here, send it to us and we will read it.</p>
    <div class="dec-list">${list}</div>

    <h2>Decoder FAQ</h2>
    ${faq.map(([q, a]) => `<div class="faq-item"><h3>${q}</h3><p>${a}</p></div>`).join('')}
    <div class="trust-bar">Independent consultancy, not affiliated with Amazon. Automated guide, not legal advice. No guarantee of reinstatement. Questions? <a href="mailto:${EMAIL}">${EMAIL}</a></div>
    <script id="decdata" type="application/json">${data}</script>
    <script>
    (function(){
    ${LEAD_JS}
    var D=JSON.parse(document.getElementById('decdata').textContent),R=D.rules,P=D.plans;
    var $=function(s){return document.querySelector(s)};
    var sel=$('#di');R.forEach(function(r){var o=document.createElement('option');o.textContent=r.name;sel.appendChild(o)});var oq=document.createElement('option');oq.textContent='Custom quote';sel.appendChild(oq);var o2=document.createElement('option');o2.textContent='Something else / not sure';sel.appendChild(o2);
    var UNIVERSAL=['Do not open multiple cases for the same issue.','Do not submit a generic copy-and-paste appeal.','Do not edit, invent or backdate documents.','Do not create a new account to sell around the suspension.'];
    function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
    function list(items){var u=el('ul');items.forEach(function(i){u.appendChild(el('li',null,i))});return u}
    function score(text){
      var t=text.toLowerCase(),out=[];
      R.forEach(function(r){var hits=[];r.re.forEach(function(p){try{var m=t.match(new RegExp(p,'i'));if(m)hits.push(m[0])}catch(e){}});if(hits.length)out.push({r:r,s:hits.length,hits:hits})});
      out.sort(function(a,b){return b.s-a.s});return out;
    }
    $('#decode').addEventListener('click',function(){
      var text=$('#notice').value.trim(),res=$('#res');res.textContent='';
      if(text.length<15){res.hidden=false;res.appendChild(el('p',null,'Please paste a bit more of your notice, at least a sentence or two.'));return}
      var m=score(text);
      var top=m.length?m[0].r:null,plan;
      var rule=top||{name:'We could not match a known notice type',villain:'policy',plan:'plus',urgency:'Medium',what:'Your text did not match the common notice types we look for. That is fine. Many notices are unusual. Send it to us and a person will read it.',next:['Read the notice for the exact reason and any deadline.','Gather 365 days of invoices and your account documents.','Send it to us for a free review.'],avoid:[]};
      plan=P[rule.plan];
      var dl=text.match(/(\\d{1,3})\\s*(hours?|days?)/i);
      if(m.length>1&&m[0].r.key!=='funds'&&m.some(function(x){return x.r.key==='funds'})){/* funds alongside deactivation stays Full */}
      var hi=m.some(function(x){return x.r.urgency==='High'});
      var head=el('div','dec-head');
      var sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.setAttribute('width','80');sv.setAttribute('height','96');sv.setAttribute('viewBox','0 0 100 120');sv.setAttribute('aria-hidden','true');
      var u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#v-'+rule.villain);sv.appendChild(u);head.appendChild(sv);
      var hb=el('div');hb.appendChild(el('span','urg urg-'+(top?rule.urgency:'Medium'),'Urgency: '+(top?rule.urgency:'Medium')));
      hb.appendChild(el('h2',null,rule.name));hb.style.margin='0';head.appendChild(hb);res.appendChild(head);
      res.appendChild(el('p',null,rule.what));
      if(dl){res.appendChild(el('p','dec-found','Your notice mentions a time limit ("'+dl[0]+'"). Check the exact date and wording in the original notice.'))}
      var cols=el('div','dec-cols');
      var d1=el('div','dec-do');d1.appendChild(el('h3',null,'What to do next'));d1.appendChild(list(rule.next));
      var d2=el('div','dec-avoid');d2.appendChild(el('h3',null,'What NOT to do'));d2.appendChild(list((rule.avoid||[]).concat(UNIVERSAL)));
      cols.appendChild(d1);cols.appendChild(d2);res.appendChild(cols);
      if(m.length>1){res.appendChild(el('p','dec-found','Also mentioned in your notice: '+m.slice(1,4).map(function(x){return x.r.name}).join('; ')+'.'))}
      if(m.length){var ph=[];m[0].hits.forEach(function(h){if(ph.indexOf(h)<0)ph.push(h)});res.appendChild(el('p','dec-found','Phrases we matched: "'+ph.slice(0,5).join('", "')+'"'))}
      var pl=el('div','plan-line');
      var b=el('button','btn btn-green2','Get '+plan.name+' \\u2014 '+plan.price);b.type='button';b.setAttribute('data-buy',plan.id);pl.appendChild(b);
      var s=el('button','btn btn-ghost','Send this notice to a person (free)');s.type='button';s.style.cssText='background:#eef2f6;color:#12263a';pl.appendChild(s);
      if(rule.plan==='full'&&hi){var eb=el('button','btn btn-red','Need it today? Emergency \\u2014 '+P.emergency.price);eb.type='button';eb.setAttribute('data-buy',P.emergency.id);pl.appendChild(eb)}
      res.appendChild(pl);
      res.appendChild(el('p','dec-found','This is an automated guide, not legal advice. Nobody can guarantee reinstatement, because Amazon makes the final decision.'));
      res.hidden=false;
      s.addEventListener('click',function(){
        for(var i=0;i<sel.options.length;i++){if(sel.options[i].text===rule.name){sel.selectedIndex=i}}
        $('#dnotes').value='Decoder result: '+rule.name+' ('+(top?rule.urgency:'Medium')+' urgency)\\n\\nNotice text:\\n'+text.slice(0,4000);
        $('#decForm').scrollIntoView({behavior:'smooth'});$('#dn').focus({preventScroll:true});
      });
    });
    $('#clear').addEventListener('click',function(){$('#notice').value='';$('#res').hidden=true});
    $('#decForm').addEventListener('submit',function(e){e.preventDefault();
      sendLead(this,{name:$('#dn').value.trim(),email:$('#de').value.trim(),pillar:sel.value,detail:sel.value,notes:$('#dnotes').value.trim(),website:$('#dw').value,source:'decoder'},$('#dmsg'),$('#dbtn'),'Send my case for review')});
    })();
    </script>`;
  return renderLayout({
    title: 'Free Suspension Notice Decoder',
    description: 'Paste your Amazon suspension or policy notice and get a plain-English explanation, urgency, next steps and what not to do. Free, private, runs in your browser.',
    canonicalPath: '/decoder',
    jsonLd,
    bodyHtml: body,
    ogType: 'website'
  });
}

function renderPartnersPage({ renderLayout, SITE_URL }) {
  const faq = [
    ['How much is the referral fee?', 'Partners earn 10% of collected fees on the first engagement. We confirm payout terms in writing before your first referral. Partners must disclose this fee to the seller before recommending us. We may end a partnership for undisclosed referrals.'],
    ['Who can join?', 'Prep centers, Amazon-focused accountants and bookkeepers, sourcing and wholesale suppliers, and agencies that do not offer appeals themselves.'],
    ['Do my clients have to use you?', 'No. You only refer sellers who ask for help. Your clients are always free to say no, and we never promise reinstatement to anyone.'],
    ['Is there a cost to join?', 'No. Joining is free.']
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', name: 'Partner Referral Program', url: `${SITE_URL}/partners`, description: 'Referral program for prep centers, Amazon accountants, suppliers and agencies.' },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` }, { '@type': 'ListItem', position: 2, name: 'Partners', item: `${SITE_URL}/partners` }] }
    ]
  };
  const body = `${CSS}
    <div class="crumbs"><a href="/">Home</a> &rsaquo; Partners</div>
    <span class="eyebrow">Referral program</span>
    <h1>Partner with Account Health Appeals</h1>
    <p class="lead">Your clients trust you when something goes wrong on Amazon. When an account gets suspended, send them to people who have been through it. You earn 10% of collected fees on the first engagement.</p>
    <h2>Who it&rsquo;s for</h2>
    <div class="dec-list">
      <article><h3>Prep centers</h3><p>Sellers on your floor get stuck with suspended accounts. Give them a clear next step.</p></article>
      <article><h3>Amazon accountants and bookkeepers</h3><p>You see the invoices and the payouts. Refer sellers who need an appeal.</p></article>
      <article><h3>Sourcing and wholesale suppliers</h3><p>Your invoices often decide an authenticity appeal. Help your buyers act fast.</p></article>
      <article><h3>Agencies</h3><p>Not an appeals shop? Refer the cases you would rather not take on.</p></article>
    </div>
    <h2>How it works</h2>
    <div class="dec-list">
      <article><h3>1. Join free</h3><p>Fill in the short form below. A real person replies.</p></article>
      <article><h3>2. Refer sellers who ask</h3><p>Send them to us, or introduce us by email. We help them honestly.</p></article>
      <article><h3>3. Earn a referral fee</h3><p>10% of collected fees on the first engagement. We confirm payout terms in writing first.</p></article>
    </div>
    <div class="trust-bar">Honest referrals only. We never promise reinstatement, so please do not either. We are an independent consultancy, not affiliated with Amazon. Partners must disclose this referral fee to the seller before recommending us. We may end a partnership for undisclosed referrals.</div>
    <form class="form-card" id="pForm" novalidate aria-labelledby="pfh">
      <h2 id="pfh" style="margin:0">Join the partner program</h2>
      <p class="reply" role="note">We reply the same business day, usually within a few hours (8 AM&ndash;8 PM ET).</p>
      <div><label for="pn">Your name</label><input id="pn" autocomplete="name" required></div>
      <div><label for="pe">Email</label><input id="pe" type="email" autocomplete="email" required></div>
      <div><label for="pc">Company or website</label><input id="pc" autocomplete="organization"></div>
      <div><label for="pt">What best describes you?</label><select id="pt"><option>Prep center</option><option>Amazon accountant or bookkeeper</option><option>Sourcing or wholesale supplier</option><option>Agency</option><option>Other</option></select></div>
      <div><label for="pnotes">Tell us about your sellers (optional)</label><textarea id="pnotes"></textarea></div>
      <div class="hp" aria-hidden="true"><label for="pw">Website</label><input id="pw" tabindex="-1" autocomplete="off"></div>
      <button class="btn btn-green2" type="submit" id="pbtn">Join as a partner</button>
      <p class="fmsg" id="pmsg" role="status" aria-live="polite"></p>
    </form>
    <h2>Partner FAQ</h2>
    ${faq.map(([q, a]) => `<div class="faq-item"><h3>${q}</h3><p>${a}</p></div>`).join('')}
    <script>
    (function(){
    ${LEAD_JS}
    var $=function(s){return document.querySelector(s)};
    $('#pForm').addEventListener('submit',function(e){e.preventDefault();
      var t=$('#pt').value,c=$('#pc').value.trim();
      sendLead(this,{name:$('#pn').value.trim(),email:$('#pe').value.trim(),pillar:'Partner: '+t,detail:(c||'no company')+' | '+t,notes:$('#pnotes').value.trim(),website:$('#pw').value,type:'partner',source:'partners'},$('#pmsg'),$('#pbtn'),'Join as a partner')});
    })();
    </script>`;
  return renderLayout({
    title: 'Partner Referral Program',
    description: 'Prep centers, Amazon accountants, suppliers and agencies: earn 10% of collected fees on the first engagement when you refer sellers who need account health appeal help.',
    canonicalPath: '/partners',
    jsonLd,
    bodyHtml: body,
    ogType: 'website'
  });
}



function renderChecklistPage({ renderLayout, SITE_URL }) {
  const faq = [
    ['Is the checklist really free?', 'Yes. You can read and print it with no signup. The optional form is only if you want a person to look at your notice.'],
    ['Is this legal advice?', 'No. It is a practical first-aid list from experienced sellers, not legal advice, and nobody can guarantee reinstatement.'],
    ['Should I wait to send an appeal until I have everything?', 'Gather what you can, but do not miss a deadline in your notice. If a document is still coming, say so plainly in the Plan of Action and send it when you have it.']
  ];
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', name: 'Free Amazon Suspension First-Aid Checklist', url: `${SITE_URL}/checklist`, description: 'A free checklist of what to gather and what not to do after an Amazon seller notice or account suspension.' },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` }, { '@type': 'ListItem', position: 2, name: 'First-aid checklist', item: `${SITE_URL}/checklist` }] }
    ]
  };
  const body = `${CSS}
    <div class="crumbs"><a href="/">Home</a> &rsaquo; First-aid checklist</div>
    <span class="eyebrow">Free resource</span>
    <h1>Amazon suspension first-aid checklist</h1>
    <p class="lead">A calm list of what to gather and what not to do after a notice. Use it on your own, or send the notice to us for a free case review. This is not legal advice, and nobody can guarantee reinstatement.</p>
    <p class="reply" role="note">We reply the same business day, usually within a few hours (8 AM&ndash;8 PM ET)</p>
    <h2>What to gather</h2>
    <div class="dec-list">
      <article><h3>The exact notice</h3><p>Copy the email or Account Health text, including any deadline, case ID and the ASINs or policies named.</p></article>
      <article><h3>365 days of invoices</h3><p>Supplier invoices that show your business name, the supplier, the items and the quantities, especially for flagged ASINs.</p></article>
      <article><h3>Identity and bank documents</h3><p>If the notice mentions verification or held funds, gather a government ID, business documents and a recent bank statement that match.</p></article>
      <article><h3>Earlier appeals</h3><p>Save any Plan of Action or case you already submitted, and Amazon&rsquo;s replies, so the next appeal can build on them.</p></article>
    </div>
    <h2>What NOT to do</h2>
    <div class="dec-avoid" style="margin-top:10px">
      <ul>
        <li>Do not open multiple cases for the same issue.</li>
        <li>Do not submit a generic copy-and-paste appeal.</li>
        <li>Do not edit, invent or backdate documents.</li>
        <li>Do not create a new account to sell around a suspension.</li>
        <li>Do not ignore a deadline in the notice.</li>
      </ul>
    </div>
    <p style="margin-top:16px">If you are not sure what the notice is saying, <a href="/decoder">open the free Notice Decoder</a> and paste the text. It runs in your browser.</p>
    <form class="form-card" id="cForm" novalidate aria-labelledby="cfh">
      <h2 id="cfh" style="margin:0">Want a person to look at it? Free case review</h2>
      <p class="reply" role="note">We reply the same business day, usually within a few hours (8 AM&ndash;8 PM ET)</p>
      <div><label for="cn">Your name</label><input id="cn" autocomplete="name" required></div>
      <div><label for="ce">Email</label><input id="ce" type="email" autocomplete="email" required></div>
      <div><label for="cnotes">Your notice and details (optional)</label><textarea id="cnotes" placeholder="Paste the notice or tell us what happened."></textarea></div>
      <div class="hp" aria-hidden="true"><label for="cw">Website</label><input id="cw" tabindex="-1" autocomplete="off"></div>
      <button class="btn btn-green2" type="submit" id="cbtn">Send my case for review</button>
      <p class="fmsg" id="cmsg" role="status" aria-live="polite"></p>
      <p class="dec-warn">Independent consultancy, not affiliated with Amazon. No guarantee of reinstatement. Not legal advice.</p>
    </form>
    <h2>Checklist FAQ</h2>
    ${faq.map(([q, a]) => `<div class="faq-item"><h3>${q}</h3><p>${a}</p></div>`).join('')}
    <script>
    (function(){
    ${LEAD_JS}
    var $=function(s){return document.querySelector(s)};
    $('#cForm').addEventListener('submit',function(e){e.preventDefault();
      sendLead(this,{name:$('#cn').value.trim(),email:$('#ce').value.trim(),pillar:'Checklist / free review',detail:'Checklist',notes:$('#cnotes').value.trim(),website:$('#cw').value,source:'checklist'},$('#cmsg'),$('#cbtn'),'Send my case for review')});
    })();
    </script>`;
  return renderLayout({
    title: 'Suspension First-Aid Checklist',
    description: 'A free checklist of what to gather and what not to do after an Amazon seller suspension or policy notice. No signup required.',
    canonicalPath: '/checklist',
    jsonLd,
    bodyHtml: body,
    ogType: 'website'
  });
}

module.exports = { renderDecoderPage, renderPartnersPage, renderChecklistPage, RULES };
