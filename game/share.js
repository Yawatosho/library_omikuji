// Only use the public page address. Keep local paths, query strings and fragments out of posts.
function gameShareUrl(href){
  const page=new URL(href);
  if(!['https:','http:'].includes(page.protocol))return null;
  const host=page.hostname.replace(/\.$/,'');
  if(!host.includes('.')||/\.(localhost|local|internal)$/.test(host)||
    /^(0|127|10|169\.254|192\.168|172\.(1[6-9]|2\d|3[01]))\./.test(host))return null;
  return page.origin+page.pathname.replace(/\/index\.html$/, '/');
}

function xShare(p,title,href){
  const invitation='あなたも新年の読書運を占ってみませんか？🎍';
  const text=[
    '📚 今年の私の読書運は【'+p.fortune+'】',
    '「'+p.message+'」',
    '',
    ...(p.fortune==='凶'?['司書さん「'+p.librarian_text+'」','',invitation]:[invitation,'']),
    '#'+title.replace(/\s+/g,'')
  ].join('\n');
  const url=gameShareUrl(href);
  if(!url)return {text,intent:null};
  const intent=new URL('https://x.com/intent/tweet');
  intent.searchParams.set('text',text+'\n');
  intent.searchParams.set('url',url);
  return {text,intent:intent.href};
}
