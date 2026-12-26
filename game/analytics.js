// Use the same public-page check as sharing, so local playtests are not counted.
(() => {
  if(typeof gameShareUrl!=='function'||!gameShareUrl(location.href))return;
  const id=document.currentScript.dataset.measurementId;
  window.dataLayer=window.dataLayer||[];
  window.gtag=function(){window.dataLayer.push(arguments)};
  window.gtag('js',new Date());
  window.gtag('config',id);
  const tag=document.createElement('script');
  tag.async=true;
  tag.src='https://www.googletagmanager.com/gtag/js?id='+id;
  document.head.append(tag);
})();
