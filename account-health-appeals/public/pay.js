(function(){
  function $(s, r){return (r||document).querySelector(s)}
  function openSheet(preselect){
    var s=$('#paySheet'); if(!s)return;
    s.hidden=false; s.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
    if(preselect){
      var row=s.querySelector('[data-buy="'+preselect+'"]');
      if(row){row.focus(); row.classList.add('preselect')}
    } else {
      var first=s.querySelector('[data-buy], .pay-sheet-close');
      if(first)first.focus();
    }
  }
  function closeSheet(){
    var s=$('#paySheet'); if(!s)return;
    s.hidden=true; s.setAttribute('aria-hidden','true');
    document.body.style.overflow='';
    document.querySelectorAll('#paySheet .preselect').forEach(function(el){el.classList.remove('preselect')});
  }
  window.openPaySheet=openSheet;
  document.addEventListener('click', function(e){
    var open=e.target.closest&&e.target.closest('[data-open-pay]');
    if(open){e.preventDefault(); openSheet(open.getAttribute('data-open-pay')||open.getAttribute('data-plan')||''); return}
    if(e.target.closest&&e.target.closest('[data-close-pay]')){e.preventDefault(); closeSheet(); return}
    var b=e.target.closest&&e.target.closest('[data-buy]');
    if(!b)return;
    e.preventDefault();
    var label=b.textContent;
    b.disabled=true; b.textContent='Opening checkout...';
    fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:[{id:b.getAttribute('data-buy'),qty:1}]})})
      .then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d}})})
      .then(function(x){
        if(x.ok&&x.d.url){location.href=x.d.url;return}
        if(x.ok&&x.d.downloadUrl){location.href=x.d.downloadUrl;return}
        throw new Error(x.d&&x.d.error||'Checkout could not open.');
      })
      .catch(function(err){
        b.disabled=false; b.textContent=label;
        alert(err.message||'Checkout could not open. Please try again or email help@accounthealthappeals.com.');
      });
  });
  document.addEventListener('keydown', function(e){if(e.key==='Escape')closeSheet()});
})();
