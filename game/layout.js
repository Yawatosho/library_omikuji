// Relative odds per slip. A weight of 2 doubles the chance of each slip of that rank.
const WEIGHTS = {大吉:1, 中吉:1, 吉:1, 小吉:1, 末吉:1, 凶:1};
// ID suffix => [first column length, detective pose, librarian pose] (poses 0–5, row-major).
const LAYOUT = {
  1:[5,4,5], 2:[8,1,4], 3:[7,3,1], 4:[5,1,3], 5:[5,3,4], 6:[6,4,3],
  7:[5,3,1], 8:[6,1,4], 9:[8,3,4], 10:[6,1,3], 11:[7,1,3], 12:[4,3,1],
  13:[6,5,4], 14:[6,3,1], 15:[5,1,4], 16:[8,3,1], 17:[6,5,4], 18:[7,3,4],
  19:[6,1,3], 20:[7,3,1], 21:[5,3,4], 22:[6,1,4], 23:[7,3,3], 24:[6,1,3],
  25:[6,4,4], 26:[4,5,1], 27:[6,3,1], 28:[6,2,5], 29:[5,3,4], 30:[7,2,2],
  31:[6,5,4], 32:[6,3,2], 33:[4,2,5], 34:[7,1,2], 35:[6,1,2], 36:[7,5,1],
  37:[7,3,3], 38:[7,2,1], 39:[7,3,3], 40:[6,3,4], 41:[6,1,4], 42:[5,3,3],
  43:[7,1,1], 44:[7,3,1], 45:[8,3,4], 46:[9,3,3], 47:[6,3,1]
};
function choose(previous){
  const pool=DATA.patterns.filter(p=>WEIGHTS[p.fortune]>0);
  const enabled=pool.length?pool:DATA.patterns;
  const candidates=enabled.length>1?enabled.filter(p=>p.id!==previous):enabled;
  const weight=p=>pool.length?WEIGHTS[p.fortune]:1;
  let x=Math.random()*candidates.reduce((s,p)=>s+weight(p),0);
  return candidates.find(p=>(x-=weight(p))<0) || candidates[candidates.length-1];
}
// If data.js failed to load, leave the recovery screen in control.
if(typeof DATA!=='undefined')for(const p of DATA.patterns){
  const n=Number(p.id.split('_').pop());
  [p.split,p.detectivePose,p.librarianPose]=LAYOUT[n]||[Math.ceil(p.message.length/2),1,1];
  p.number=n;
}

// The beginning of each new line, kept separately from the spoken CSV text.
const BREAKS = {
  1:['積読を','増やす'],2:['読め',''],3:['選んで','素敵'],4:['見つかる','行き'],
  5:['すぐに','いいですね'],6:['','いつでしょう'],7:['話せる いいよね','お話し'],8:['ぴったり','という'],
  9:['わからない','読んで'],10:['増えそう','本を いけません'],11:['旅行','調べ'],12:['読み返し いいね','持つ'],
  13:['一番見せ おみくじ','おきます'],14:['読書を','来年'],15:['違う本 あるよね','楽しさ'],16:['あると','今年は 読み'],
  17:['おみくじ','です'],18:['のんびり いいよね','用意'],19:['ジャンル 挑戦','たくさん'],20:['気に入って 嬉しい','おすすめが あります'],
  21:['読むこと 大事','読め'],22:['見られ','続きを'],23:['しても',''],24:['本も','鍛え'],
  25:['もう一度','福ですね'],26:['厳しい','お待ち'],27:['読み返し 言葉って','出会い'],28:['買わない ことかな','別で'],
  29:['照明でも','素敵な しましょう'],30:['','ほしい'],31:['ってこと','という'],32:['読書の 欲しい','あれば'],
  33:['忘れて','おみくじ'],34:['面白かった なんだ','いただけ'],35:['早く 読みたく','読み終わって 寂しい'],36:['途中で 本が','かも'],
  37:['どうし','お任せ'],38:['忘れた','という'],39:['買いすぎ','行き'],40:['','いるんです'],
  41:['','楽しみ'],42:['教えて',''],43:['したくなる 言葉って','いいですね'],44:['好きだった 読み返し','教えて'],
  45:['運勢','大吉'],46:['本が、 あるんだね','わくわく'],47:['そんな','読めば']
};
function dialogueLines(p,index){
  const original=index?p.librarian_text:p.detective_text;
  const starts=BREAKS[p.number]?.[index];
  if(!starts)return null;
  const lines=[];
  let pos=0;
  for(const word of starts.split(' ')){
    const at=original.indexOf(word,pos+1);
    if(at<0)return null;
    lines.push(original.slice(pos,at));pos=at;
  }
  lines.push(original.slice(pos));
  return lines.every(s=>s.length<=12)?lines.join('\n'):null;
}
