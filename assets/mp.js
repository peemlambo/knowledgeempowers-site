/* Meta Pixel (dataset "KnowledgeEmpowers Data"). Product ids match the Meta catalogue in /catalog/products.csv. */
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','1137413805500935');
fbq('track','PageView');
(function(){
  // Mirror the site's Google events: WhatsApp clicks and finished maths checks.
  var g=window.gtag;
  if(typeof g==='function'){window.gtag=function(a,ev,p){
    try{if(a==='event'){if(ev==='whatsapp_click')fbq('track','Contact');else if(ev==='maths_check_complete')fbq('track','Lead',{content_name:'Free maths check'});}}catch(e){}
    return g.apply(this,arguments)}}
  if(!/^\/shop\//.test(location.pathname))return;
  function on(id){var b=document.getElementById(id);return b&&b.getAttribute('aria-pressed')==='true'}
  function pick(a){for(var k in a)if(on(k))return a[k];return null}
  var ALL=['online-49','online-1012','bts-49','bts-1012','stset-47','stset-89','stset-1012','diary-print-47','diary-print-89','diary-print-1012',
    'diary-pdf-47','diary-pdf-89','diary-pdf-1012','workbook-full','workbook-part1','workbook-part2','shelf-start-49','shelf-start-1012','shelf-all-49','shelf-all-1012'];
  fbq('track','ViewContent',{content_ids:ALL,content_type:'product',currency:'ZAR'});
  var BUY={
    obuy:function(){return on('s49')?['online-49',149]:['online-1012',199]},
    bbuy:function(){return on('b49')?['bts-49',299]:['bts-1012',349]},
    tbuy:function(){return ['stset-'+(pick({t47:'47',t89:'89',t1012:'1012'})||'47'),349]},
    dbuy:function(){var g=pick({dg47:'47',dg89:'89',dg1012:'1012'})||'47';return on('dd')?['diary-pdf-'+g,79]:['diary-print-'+g,199]},
    wbuy:function(){return on('w2')?['workbook-part1',109]:on('w3')?['workbook-part2',109]:['workbook-full',199]},
    ybuy:function(){return on('p1012')?['shelf-start-1012',849]:['shelf-start-49',849]},
    cbuy:function(){return on('p1012')?['shelf-all-1012',2499]:['shelf-all-49',3299]}
  };
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a');if(!a||!BUY[a.id])return;
    try{var r=BUY[a.id]();fbq('track','InitiateCheckout',{content_ids:[r[0]],content_type:'product',value:r[1],currency:'ZAR',num_items:1})}catch(x){}
  },true);
})();
