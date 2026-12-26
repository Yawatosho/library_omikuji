(() => {
  if(document.documentElement.dataset.boot==='failed')return;
  if(typeof DATA==='undefined'||typeof choose!=='function'||typeof xShare!=='function'||
      typeof Sound==='undefined'||typeof Art==='undefined')return bootFailed();
  const stage=$('stage'),tube=$('tube');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait=ms=>new Promise(resolve=>GameClock.after(ms,resolve));
  let phase='start',generation=0,previous=null,round=0,postcard,downloadUrl,noticeTimer;
  function enter(next){
    phase=stage.dataset.phase=next;
    generation++;
    Sound.stop(next==='reveal');
    Sound.duck(['intro','reading','talk'].includes(next));
    return generation;
  }
  function notice(msg){
    clearTimeout(noticeTimer);$('notice').textContent=msg;
    noticeTimer=setTimeout(()=>$('notice').textContent='',2400);
  }
  function sparkle(x,y,count,burst=false){
    if(reduce)return;
    for(let i=0;i<count;i++){
      const dot=document.createElement('i'),angle=Math.random()*2*Math.PI;
      const dist=(burst?115:22)+Math.random()*(burst?310:90);
      const size=5+Math.random()*(burst?14:8);
      const petal=burst&&i%3===0;
      const color=['#e18d39','#fff6b1','#ffc245','#ed9c78'][i%4];
      dot.style.cssText=`width:${size}px;height:${size}px;left:${x}px;top:${y}px;background:${petal?'url(game/flower.svg) center/contain no-repeat':color};`;
      if(!petal&&i%2)dot.style.clipPath='polygon(50% 0,64% 36%,100% 50%,64% 64%,50% 100%,36% 64%,0 50%,36% 36%)';
      $('effects').append(dot);
      const dx=Math.cos(angle)*dist,dy=Math.sin(angle)*dist;
      dot.animate([{transform:'scale(0)'},{transform:`translate(${dx}px,${dy}px) rotate(135deg)`,opacity:1,offset:.55},
        {transform:`translate(${dx*1.14}px,${dy+(burst?105:18)}px) rotate(245deg) scale(.6)`,opacity:0}],
        {duration:(burst?1080:390)+Math.random()*410,easing:'ease-out'}).onfinish=()=>dot.remove();
    }
  }
  // Anchor the tail to the portraits' mouth line, independent of the number of text lines.
  function drawBubble(){
    const bubble=$('speech'),w=bubble.clientWidth;
    const rows=$('line').textContent.split('\n');
    const longest=Math.max(...rows.map(s=>s.length));
    bubble.style.fontSize=Math.min(rows.length>=3?22:24,(w-20)/longest,120/(1.35*rows.length))+'px';
    const h=bubble.clientHeight;
    const r=30,mid=h/2;
    const right=bubble.classList.contains('right');
    const tip=mid+(right?21:14);
    const corner=`A${r} ${r} 0 0 0`;
    $('outline').setAttribute('d',`M0 ${r} V${mid-4}
      Q-1 ${tip-7} ${right?-12:-10} ${tip} Q-6 ${tip+2} 0 ${tip+1}
      V${h-r} ${corner} ${r} ${h} H${w-r} ${corner} ${w} ${h-r}
      V${r} ${corner} ${w-r} 0 H${r} ${corner} 0 ${r} Z`);
  }
  new ResizeObserver(drawBubble).observe($('detective'));
  function wrap(text,limit){
    let rest=text,lines=[];
    while(rest.length>limit){
      let cut=limit;
      for(let j=limit;j>limit*.53;j--){
        if('、。？！ '.includes(rest[j-1])){cut=j;break}
      }
      while('。、？！ゃゅょっー'.includes(rest[cut])&&cut>2)cut--;
      lines.push(rest.slice(0,cut).trim());rest=rest.slice(cut).trim();
    }
    return lines.concat(rest).join('\n');
  }
  function say(speaker,text,pose,listener=0,solemn=false,formatted=null){
    const right=speaker==='librarian';
    const bubble=$('speech');
    for(const role of ['detective','librarian']){
      const talking=role===speaker;
      $(role).classList.toggle('active',talking&&!solemn);
      Art.face(role,talking?pose:listener);
    }
    bubble.classList.toggle('right',right);
    bubble.setAttribute('aria-label',(right?'司書さん、':'探偵さん、')+text);
    let lines=formatted||wrap(text,9);
    if(lines.split('\n').length>4)lines=wrap(text,Math.ceil(text.length/3));
    if(text==='今年の読書運、占ってみよう！')lines='今年の読書運、\n占ってみよう！';
    const commonLines={
      '大吉、大吉、大吉……！':'大吉、大吉、\n大吉……！',
      '念を込めても変わらないよ？':'念を込めても\n変わらないよ？',
      'もう一回引いてみる？':'もう一回\n引いてみる？',
      'あけましておめでとう、司書さん！':'あけまして\nおめでとう、\n司書さん！',
      'あけましておめでとうございます！ 今年もよろしくお願いします！':'あけまして\nおめでとうございます！\n今年もよろしく\nお願いします！',
      'さっそくだけど、今年の読書運を占ってみない？':'さっそくだけど、\n今年の読書運を\n占ってみない？',
      'いいですね！ 大吉が出るまで引きましょう！':'いいですね！\n大吉が出るまで\n引きましょう！',
      '今度はどんな言葉に出会えるでしょうか！':'今度はどんな言葉に\n出会えるでしょうか！',
      'そういうものじゃないよ！':'そういうものじゃ\nないよ！',
    };
    if(commonLines[text])lines=commonLines[text];
    if(solemn){
      const p=DATA.patterns.find(item=>item.reading_text===text);
      lines=p.fortune+'。\n'+(p.message.length<10?p.message:p.message.slice(0,p.split)+'\n'+p.message.slice(p.split))+'。';
    }
    $('line').textContent=lines;
    drawBubble();
    if(!reduce)$('line').animate([{opacity:.56,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:210});
  }
  const poses={intro_01:1,intro_02:4,intro_03:3,intro_04:3,intro_05:5,shake_start:1,shake_encourage:4,shake_reply:5,retry_01:3,retry_02:1};
  async function common(key){
    const {speaker,text,file}=DATA.common[key];
    say(speaker,text,poses[key],key==='intro_05'?5:0);
    await Sound.speak(file,text);
  }
  $('start').onclick=async()=>{
    if(phase!=='start'||document.documentElement.dataset.boot)return;
    Sound.start();
    const seq=enter('intro');
    Sound.preload(DATA.common.intro_01.file,DATA.common.intro_02.file);
    for(let i=1;i<=5;i++){
      await common('intro_0'+i);
      if(seq!==generation)return;
    }
    ready();
  };
  $('skip').onclick=()=>{if(phase==='intro')ready()};
  $('next').onclick=()=>Sound.stop();
  function syncPause(){
    const paused=$('privacy').open||document.hidden;
    if(paused&&grip)release();
    GameClock.pause(paused);
    Sound.pause(paused);
  }
  $('privacyOpen').onclick=()=>{$('privacy').showModal();syncPause()};
  $('privacy').addEventListener('close',syncPause);
  document.addEventListener('visibilitychange',syncPause);
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.target.closest('footer'))return;
    if(e.repeat&&[' ','Enter'].includes(e.key)){e.preventDefault();return}
    if(e.key==='Escape'&&phase==='intro')ready();
    if((e.key==='Enter'||e.key===' ')&&
        (document.activeElement.tagName!=='BUTTON'||!document.activeElement.getClientRects().length)){
      const key={start:'start',intro:'next',reading:'next',talk:'next',ready:'draw'}[phase];
      if(key){e.preventDefault();$(key).click()}
    }
  });

  let shakes=0,grip=null,encouraged=false,returnMotion=null;
  let tx=0,ty=0,angle=0;
  syncPause();
  function move(x,y,r){
    tx=x;ty=y;angle=r;
    tube.style.transform=`translate(${x}px,${y}px) rotate(${r}deg)`;
  }
  function release(){
    if(grip&&tube.hasPointerCapture(grip.id))tube.releasePointerCapture(grip.id);
    grip=null;stage.classList.remove('held');
    const from=tube.style.transform;
    if(!from)return;
    const recoil=`translate(${-tx*.14}px,${-ty*.18}px) rotate(${-angle*.23}deg)`;
    tube.style.transform='';
    returnMotion=tube.animate([{transform:from},{transform:recoil,offset:.54},{transform:'none'}],{duration:reduce?80:395,easing:'ease-out'});
  }
  async function ready(){
    const seq=enter('ready');
    Sound.preload(DATA.common.shake_encourage.file);
    stage.classList.remove('open','turned');
    for(const id of ['stick','poem','rank','sheet','upper','lower','glint','tube']){
      $(id).getAnimations().forEach(a=>{if(!a.animationName)a.cancel()});
    }
    $('scroll').removeAttribute('aria-label');
    $('effects').replaceChildren();notice('');
    shakes=0;encouraged=false;
    motionSign=0;
    if(round%2===1){
      await common('retry_01');
      if(seq!==generation||encouraged)return;
      await common('retry_02');
    }else await common('shake_start');
    if(seq===generation&&!encouraged)Sound.duck(false);
  }
  async function encourage(){
    const seq=generation;encouraged=true;
    await common('shake_encourage');
    if(seq!==generation)return;
    await common('shake_reply');
    if(seq===generation)Sound.duck(false);
  }
  function stroke(speed){
    if(phase!=='ready')return;
    if(shakes===0)stage.classList.add('turned');
    shakes++;
    Sound.shake(Math.min(1.25,.55+speed*.4));
    sparkle(270+tx+(shakes%2?98:-98),455+ty,5);
    if(shakes>=5){reveal();return}
    if(!encouraged)encourage();
  }
  tube.addEventListener('pointerdown',e=>{
    if(phase!=='ready'||grip||!e.isPrimary||e.button!==0)return;
    e.preventDefault();Sound.start();returnMotion?.cancel();
    tube.setPointerCapture(e.pointerId);
    grip={id:e.pointerId,x:e.clientX,y:e.clientY,extreme:0,last:0,time:e.timeStamp,dir:0};
    stage.classList.add('held');move(0,0,-4);
  });
  tube.addEventListener('pointermove',e=>{
    const g=grip;
    if(!g||e.pointerId!==g.id||phase!=='ready')return;
    const zoom=Number(stage.style.getPropertyValue('--zoom'));
    const x=(e.clientX-g.x)/zoom,y=(e.clientY-g.y)/zoom;
    const velocity=(y-g.last)/Math.max(9,e.timeStamp-g.time);
    g.time=e.timeStamp;g.last=y;
    move(94*Math.tanh(x/88),(y<0?98:128)*Math.tanh(y/113),-5+Math.tanh(x/88)*11+Math.tanh(velocity)*8);
    // Count one deliberate travel per direction, independent of event frequency.
    if((y-g.extreme)*g.dir>0)g.extreme=y;
    const travel=y-g.extreme;
    if(Math.abs(travel)>=48&&Math.sign(travel)!==g.dir){
      g.dir=Math.sign(travel);g.extreme=y;
      stroke(Math.abs(velocity));
    }
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    tube.addEventListener(type,e=>{if(e.pointerId===grip?.id)release()});
  }
  window.addEventListener('blur',()=>{if(grip)release()});
  $('draw').onclick=async()=>{
    if(phase!=='ready')return;
    Sound.start();release();enter('auto');stage.classList.add('held','turned');
    for(let i=0;i<4;i++){
      Sound.shake(.84);
      if(!reduce)tube.animate([{transform:'none'},{transform:`translateY(${i%2?50:-50}px) rotate(${i%2?9:-9}deg)`},{transform:'none'}],{duration:180,easing:'ease-in-out'});
      await wait(155);
    }
    stage.classList.remove('held');reveal();
  };
  let sensor=false,lastMotion=0,motionSign=0;
  function motion(e){
    if(!sensor||phase!=='ready'||grip||$('privacy').open||document.hidden||e.timeStamp-lastMotion<105)return;
    const a=e.acceleration;
    if(!a)return;
    const v=Math.abs(a.z)>Math.abs(a.y)?a.z:a.y;
    if(Math.abs(v)<5.2||Math.sign(v)===motionSign)return;
    motionSign=Math.sign(v);lastMotion=e.timeStamp;
    move(0,motionSign*54,motionSign*8);release();stroke(1);
  }
  if(window.DeviceMotionEvent&&window.isSecureContext&&navigator.maxTouchPoints>0){
    $('motion').hidden=false;
    $('motion').onclick=async()=>{
      try{
        if(!sensor&&DeviceMotionEvent.requestPermission&&await DeviceMotionEvent.requestPermission()!=='granted')throw Error();
        sensor=!sensor;
        if(sensor)window.addEventListener('devicemotion',motion);
        else window.removeEventListener('devicemotion',motion);
        $('motion').setAttribute('aria-pressed',sensor);
        notice(sensor?'端末を上下に振ってみよう':'画面の筒を振ってね');
      }catch{notice('画面の筒を振ってね')}
    };
  }

  function kanji(n){
    const s=' 一二三四五六七八九';
    return (n>=20?s[Math.floor(n/10)]:'')+(n>=10?'十':'')+(s[n%10]||'').trim();
  }
  function animate(id,frames,duration){
    return $(id).animate(frames,{duration:reduce?90:duration,fill:'forwards',easing:'cubic-bezier(.21,.73,.33,1)'});
  }
  async function reveal(){
    enter('reveal');release();notice('');
    const p=choose(previous);
    previous=p.id;round++;
    Sound.preload(p.reading_wav,p.detective_wav,p.librarian_wav);
    Art.result(p);
    $('number').textContent=kanji(p.number);
    say('detective','どきどき……',2,5);
    await wait(410);Sound.stick();
    animate('stick',[{transform:'none'},{transform:'translateY(-243px)',offset:.66},{transform:'translateY(-231px)'}],550);
    animate('glint',[{opacity:0},{opacity:1},{opacity:0}],650);
    sparkle(270,698,14);await wait(820);
    stage.classList.add('open');Sound.unfold();
    animate('sheet',[
      {transform:'translateY(54px) rotate(-7deg) scale(.5)',opacity:0},
      {transform:'translateY(0) rotate(1deg)',opacity:1,offset:.42},
      {transform:'none',opacity:1}
    ],740);
    for(const [id,sign,delay] of [['upper',1,.2],['lower',-1,.42]]){
      const edge='perspective(900px) rotateX('+sign*89+'deg)';
      animate(id,[
        {transform:edge,filter:'brightness(.68)'},
        {transform:edge,filter:'brightness(.68)',offset:delay},
        {transform:'perspective(900px) rotateX(0deg)',filter:'brightness(1)'}
      ],id==='upper'?565:765);
    }
    await wait(650);
    Sound.announce(p.fortune);
    sparkle(270,438,p.fortune==='大吉'?69:p.fortune==='凶'?18:35,true);
    animate('rank',[{opacity:0,transform:'scale(1.65)',transformOrigin:'50% 26%'},{opacity:1,transform:'scale(.95)',offset:.66},{opacity:1,transform:'scale(1)'}],430);
    await wait(390);
    animate('poem',[{clipPath:'inset(0 0 66% 0)',opacity:0},{clipPath:'inset(0)',opacity:1}],680);
    await wait(450);
    $('scroll').setAttribute('aria-label',p.reading_text);
    enter('reading');
    say('librarian',p.reading_text,2,0,true);
    await Sound.speak(p.reading_wav,p.reading_text,true);
    await wait(395);
    enter('talk');
    say('detective',p.detective_text,p.detectivePose,0,false,dialogueLines(p,0));
    await Sound.speak(p.detective_wav,p.detective_text);
    say('librarian',p.librarian_text,p.librarianPose,0,false,dialogueLines(p,1));
    await Sound.speak(p.librarian_wav,p.librarian_text);
    const post=xShare(p,document.title,location.href);
    $('postX').onclick=()=>{
      if(phase!=='result')return;
      if(post.intent){
        window.open(post.intent,'_blank','noopener,noreferrer');
      }else{
        $('postText').textContent=post.text;
        $('postPreview').showModal();
      }
    };
    enter('result');$('librarian').classList.remove('active');
    const seq=generation;
    // Inert also excludes presses that start during the rise and end afterwards.
    wait(440).then(()=>{
      if(seq!==generation)return;
      $('actions').removeAttribute('inert');
      $('actions').disabled=false;
    });
    prepareCard(p);
  }
  async function prepareCard(p){
    const seq=generation,save=$('save');
    save.disabled=true;
    save.textContent='作成中…';
    $('cardError').hidden=true;
    try{
      const blob=await Art.postcard(p);
      if(seq!==generation)return;
      if(!blob?.size)throw Error('Empty postcard');
      const file=new File([blob],'新春 図書館おみくじ-'+p.fortune+'-'+p.number+'.png',{type:'image/png'});
      downloadUrl=URL.createObjectURL(blob);
      postcard=file;
      save.textContent='画像保存';
      save.onclick=saveCard;
      try{$('share').hidden=!navigator.canShare?.({files:[file]})}catch{$('share').hidden=true}
    }catch{
      if(seq!==generation)return;
      $('cardError').hidden=false;
      save.textContent='再生成';
      save.onclick=()=>prepareCard(p);
    }
    save.disabled=false;
  }
  function saveCard(){
    if(!postcard)return;
    if(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){
      $('preview').querySelector('img').src=downloadUrl;
      $('preview').showModal();return;
    }
    const a=document.createElement('a');
    a.href=downloadUrl;a.download=postcard.name;document.body.append(a);a.click();a.remove();
  }
  $('preview').querySelector('button').onclick=()=>$('preview').close();
  $('share').onclick=async()=>{
    try{await navigator.share({title:document.title,files:[postcard]})}
    catch(err){if(err.name!=='AbortError')saveCard()}
  };
  $('again').onclick=()=>{
    if(phase!=='result')return;
    if(downloadUrl)URL.revokeObjectURL(downloadUrl);
    downloadUrl=postcard=null;
    $('actions').setAttribute('inert','');
    $('actions').disabled=true;
    $('postX').onclick=null;
    $('postText').textContent='';
    $('cardError').hidden=true;
    $('save').onclick=null;
    $('share').hidden=true;$('save').disabled=true;
    ready();
  };
  if(!reduce){
    // Occasional flecks of gold leaf around the play area, kept clear of the text.
    for(let i=0;i<9;i++){
      const fleck=document.createElement('i');
      fleck.className='leaf';
      fleck.style.left=(i%2?472:20)+Math.random()*39+'px';
      fleck.style.animationDelay=(-2.17*i)+'s';
      fleck.style.animationDuration=(7+i%5)+'s';
      stage.insertBefore(fleck,$('header'));
    }
  }
  Art.load().then(()=>{
    if(document.documentElement.dataset.boot!=='loading')return;
    say('detective','今年の読書運、占ってみよう！',1);
    clearTimeout(bootTimeout);
    delete document.documentElement.dataset.boot;
    $('start').textContent='はじめる';
    $('start').disabled=false;
  }).catch(bootFailed);
})();
