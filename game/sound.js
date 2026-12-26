// Voice timeouts, silent captions and the pauses between lines use the same clock.
const GameClock = (() => {
  const timers=new Set();
  let pausedAt=null,elapsedPause=0;
  const now=()=>(pausedAt??performance.now())-elapsedPause;
  function schedule(timer){
    timer.id=setTimeout(()=>{
      timers.delete(timer);
      timer.run();
    },timer.end-now());
  }
  function after(ms,run){
    const timer={end:now()+ms,run};
    timers.add(timer);
    if(pausedAt===null)schedule(timer);
    return ()=>{clearTimeout(timer.id);timers.delete(timer)};
  }
  function pause(value){
    if(value===(pausedAt!==null))return;
    if(value){
      pausedAt=performance.now();
      for(const timer of timers)clearTimeout(timer.id);
    }else{
      elapsedPause+=performance.now()-pausedAt;
      pausedAt=null;
      for(const timer of timers)schedule(timer);
    }
  }
  return {now,after,pause};
})();

const Sound = (() => {
  let ctx,master,bgm,noise,muted=false,quiet=false,active=null,started=false;
  let initialized=false,paused=false,resumeMusic=false;
  const fileMode=location.protocol==='file:';
  const soundButton=document.getElementById('sound');
  const player=new Audio();
  const music=new Audio();
  music.preload='none';
  music.loop=true;
  const missing=new Set();
  try{muted=localStorage.getItem('omikuji.mute')==='yes'}catch{}
  function volume(){
    const musicLevel=quiet ? .084 : .24;
    if(master)master.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.008);
    if(bgm)bgm.gain.setTargetAtTime(musicLevel,ctx.currentTime,.1);
    music.muted=player.muted=muted;
    music.volume=musicLevel;
    soundButton.setAttribute('aria-pressed',muted);
    soundButton.setAttribute('aria-label',muted?'音を出す':'音を消す');
  }
  function start(){
    started=true;
    if(muted||paused)return;
    if(!initialized){
      initialized=true;
      music.src='game/shrine-morning.mp3';
      try{
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        master=ctx.createGain();master.connect(ctx.destination);
        bgm=ctx.createGain();bgm.gain.value=0;bgm.connect(master);
        noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
        const a=noise.getChannelData(0);
        for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
        volume();
        if(!fileMode){
          fetch(music.src).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(buffer=>{
            const s=ctx.createBufferSource();s.buffer=buffer;s.loop=true;s.connect(bgm);s.start();
          }).catch(()=>{if(paused)resumeMusic=true;else music.play().catch(()=>{})});
        }
      }catch{}
      if(fileMode||!ctx)music.play().catch(()=>{});
    }
    ctx?.resume().catch(()=>{});
  }
  function pause(value){
    if(value===paused)return;
    paused=value;
    if(paused){
      ctx?.suspend().catch(()=>{});
      resumeMusic=!music.paused;
      music.pause();
      player.pause();
    }else{
      ctx?.resume().catch(()=>{});
      if(resumeMusic)music.play().catch(()=>{});
      active?.resume();
    }
  }
  soundButton.onclick=()=>{
    muted=!muted;volume();
    if(!muted&&started)start();
    try{localStorage.setItem('omikuji.mute',muted?'yes':'no')}catch{}
  };
  volume();

  // Filtered noise excites a short hollow wood knock, a rustle or a resonant metal strike.
  function impact(delay,hz,q,level,life,attack=.002){
    if(!noise||muted)return;
    const t=ctx.currentTime+delay,src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),gain=ctx.createGain();
    src.buffer=noise;src.loop=true;
    f.type='bandpass';f.frequency.value=hz;f.Q.value=q;
    const env=gain.gain;
    env.setValueAtTime(0,t);env.linearRampToValueAtTime(level,t+attack);env.exponentialRampToValueAtTime(.0001,t+life);
    src.connect(gain).connect(f).connect(master);
    src.onended=()=>{src.disconnect();gain.disconnect();f.disconnect()};
    src.start(t,Math.random()*.5);src.stop(t+life+.05);
  }
  function shake(power=1){
    for(let i=0;i<5;i++){
      const d=i*.024+Math.random()*.009;
      const f=750+Math.random()*840;
      impact(d,f,11,power*1.7,.085);
      impact(d,f*2.55,6,power*.54,.052);
      impact(d,395,6,power*1.15,.083);
    }
  }
  function stick(){
    impact(0,3500,1,.24,.32,.12);impact(.22,820,15,3,.16);impact(.222,2800,9,1.25,.11);
  }
  function unfold(){
    for(let i=0;i<3;i++){
      impact(.155*i,3200+i*520,.8,.31,.31,.062);
      impact(.155*i+.05,810,1.8,.36,.23);
    }
  }
  function announce(rank){
    const pitch={大吉:1580,中吉:1470,吉:1450,小吉:1400,末吉:1340,凶:1270}[rank];
    impact(0,660,3,.88,.28);
    for(const ratio of [1,2.63,4.16]){
      impact(0,pitch*ratio,650,7/ratio,.12);
      if(rank==='大吉')impact(.18,pitch*ratio,740,4/ratio,.12);
    }
  }
  // Retain only the next group of cues. Reuse an in-flight download on playback.
  const upcoming=new Map();
  // Keep the WAV and published MP3 cache keys in sync for the revised lines.
  function voiceUrl(file){
    const revised=/^omikuji_(?:(?:009|010)_read|(?:009|010|029|035|036)_(?:detective|librarian))\.(?:wav|mp3)$/.test(file);
    return 'voice/'+file+(revised?'?v=20261226-2':'');
  }
  function load(file,signal){
    return fetch(voiceUrl(file),{signal}).then(r=>{
      if(!r.ok){if(r.status===404)missing.add(file);throw Error()}
      return r.arrayBuffer();
    }).then(buf=>ctx.decodeAudioData(buf));
  }
  function preload(...files){
    upcoming.clear();
    if(muted||fileMode||!ctx)return;
    for(const file of files){
      if(!missing.has(file))upcoming.set(file,load(file).catch(()=>null));
    }
  }
  function stop(finishWord=false){active?.stop(finishWord)}
  // Each cue owns its timers, fetch and source. Skipping settles only this cue.
  function speak(file,text,reading=false){
    stop();
    quiet=true;volume();
    return new Promise(resolve=>{
      let done=false,failed=false,src,timeout,guard,wordEnd,startedAt,usingPlayer=false;
      let finishOnGap=false;
      const controller=new AbortController();
      const begin=GameClock.now();
      const fallbackMs= Math.max(1650,850+text.length*(reading?147:96));
      function clear(){
        timeout?.();guard?.();wordEnd?.();
        controller.abort();
        if(src){src.onended=null;src.stop();src=null}
        player.onended=player.onerror=player.onplaying=null;
        player.pause();
      }
      function finish(){
        if(done)return;
        done=true;active=null;clear();resolve();
      }
      function ended(){
        guard?.();
        if(paused)guard=GameClock.after(0,finish);
        else finish();
      }
      function play(){
        if(usingPlayer&&!done&&!failed)player.play().catch(()=>{if(!paused)fallback()});
      }
      // Stop inside a gap of shake_encourage.wav, independently of the stick animation.
      function finishWord(){
        const at=src?ctx.currentTime-startedAt:player.currentTime;
        const end=at<1.48 ? .91 : at<2.72 ? 2.28 : 3.59;
        wordEnd?.();
        if(at>=end)finish();
        else if(src)src.stop(startedAt+end);
        else wordEnd=GameClock.after(1000*(end-at),finish);
      }
      active={
        resume:play,
        stop(revealing){
          if(!revealing||file!==DATA.common.shake_encourage.file||failed)return finish();
          finishOnGap=true;
          if(startedAt!==undefined)finishWord();
          else wordEnd=GameClock.after(350,finish); // Drop a late download before the stick appears.
        }
      };
      function fallback(){
        if(done||failed)return;
        if(finishOnGap)return finish();
        failed=true;clear();
        timeout=GameClock.after(Math.max(240,fallbackMs-(GameClock.now()-begin)),finish);
      }
      if(muted||missing.has(file)){fallback();return}
      timeout=GameClock.after(2300,fallback);
      function playing(duration){
        timeout?.();guard?.();
        startedAt=ctx?.currentTime??0;
        guard=GameClock.after(Number.isFinite(duration)?duration*1000+1200:16000,finish);
        if(finishOnGap)finishWord();
      }
      if(fileMode||!ctx){
        usingPlayer=true;
        player.src=voiceUrl(file);
        player.onended=ended;
        player.onplaying=()=>playing(player.duration-player.currentTime);
        player.onerror=()=>{missing.add(file);fallback()};
        if(!paused)play();
      }else{
        const bufferReady=upcoming.get(file)||load(file,controller.signal);
        upcoming.delete(file);
        bufferReady.then(buffer=>{
          if(done||failed)return;
          if(!buffer||(!paused&&ctx.state!=='running')){fallback();return}
          src=ctx.createBufferSource();src.buffer=buffer;src.connect(master);
          src.onended=ended;src.start();playing(buffer.duration);
        }).catch(fallback);
      }
    });
  }
  return {start,stop,pause,preload,speak,shake,stick,unfold,announce,duck(v){quiet=v;volume()}};
})();
