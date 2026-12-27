const $ = id => document.getElementById(id);
const Art = (() => {
  const images = {};
  const red='#ba3723', gold='#ce953b', ink='#542918';
  const font='Kuji,"Hiragino Mincho ProN","Yu Mincho",serif';
  const load = async () => {
    await Promise.all([...Object.entries(SPRITES).map(async ([key,url])=>{
      const img=images[key]=new Image();
      img.src=url;
      await img.decode();
    }),document.fonts.load("760 32px Kuji").catch(()=>{})]);
    background();
    paintWood();
  };

  function surface(el,w,h,scale=2){
    el.width=w*scale; el.height=h*scale;
    const c=el.getContext('2d');
    c.scale(scale,scale);
    c.imageSmoothingQuality='high';
    return c;
  }
  function path(c,d,fill,stroke,width=1){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
    return p;
  }
  function text(c,str,x,y,size,color=ink){
    c.font='760 '+size+'px '+font;
    c.textAlign='center'; c.fillStyle=color;
    c.fillText(str,x,y+size*.37);
  }
  function flower(c,x,y,r,color='#da5f44',edge='#ffedb3',stamen='#ffedb3'){
    c.save();c.translate(x,y);c.scale(r/21,r/21);
    path(c,'M-9-12C-9-26 9-26 9-12C22-16 28 1 14 5C22 16 7 27 0 15C-7 27-22 16-14 5C-28 1-22-16-9-12Z',color,edge,1.3);
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4);
      path(c,'M0 0V8',null,stamen,1.1);
      c.fillStyle=stamen;c.beginPath();c.arc(0,8,1.5,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  function wash(c,w,h){
    c.fillStyle='#fff7eb';c.fillRect(0,0,w,h);
    const t=document.createElement('canvas');
    t.width=296;t.height=316;
    const a=t.getContext('2d');
    for(let i=0;i<4;i++){
      a.save();a.translate(i%2?296:0,i>1?316:0);a.scale(i%2?-1:1,i>1?-1:1);
      a.drawImage(images.wood,2,541,148,158,0,0,148,158);a.restore();
    }
    c.save();c.scale(.58,.58);c.fillStyle=c.createPattern(t,'repeat');c.fillRect(0,0,w/.58,h/.58);c.restore();
  }
  function background(){
    const c=surface($('back'),540,960);wash(c,540,960);
    path(c,'M0 59H41a4 4 0 0 1 0 8H31a4 4 0 0 0 0 8H60a4 4 0 0 1 0 8H0 M491 755h49v24h-82a4 4 0 0 1 0-8h44a4 4 0 0 0 0-8h-11a4 4 0 0 1 0-8','#e7c382');
    for(const [x,y,r] of [[41,301,14],[110,369,7],[489,331,12],[62,723,9],[495,707,14],[505,89,7],[503,936,11],[26,825,8],[443,441,8]]){
      flower(c,x,y,r,'#f6baa4',null,'#fff6dc');
    }
    for(let i=0;i<45;i++){
      const x=(i*197)%540,y=(i*117)%960;
      c.save();c.translate(x,y);c.rotate(.8);
      c.fillStyle=i%2?'#dead587e':'#edb15c5e';c.fillRect(0,0,i%4+2,3);c.restore();
    }
    const b=surface($('boughs'),540,960);
    b.save();
    // Continuous gold stream and tapered plum branches behind the moving barrel.
    path(b,'M227 564C-22 564-62 649 231 649S630 722 390 746 M226 570C26 575-24 639 243 639S560 715 389 735',null,'#e4c380',2);
    path(b,'M206 575C6 579-17 640 254 644C21 635 41 590 206 575 M267 644C519 633 602 722 393 741C531 718 509 649 267 644','#ebcc8f');
    path(b,'M215 600L160 530L137 517L118 497L95 481L73 425L96 464L101 478L125 492L143 511L165 522Z M120 493L75 484L47 474L76 489L126 499 M98 475L139 419L118 458Z','#aa7852');
    path(b,'M324 685L392 628L422 614L444 576L440 536L449 578L493 584L457 587L438 602L425 623L401 634Z M445 573L493 509L465 556L467 547L452 579M408 627L406 576L413 623','#af7953');
    for(const [x,y,r,white] of [[80,427,22,1],[108,453,17,1],[72,487,8],[132,427,7],[48,475,12],[143,492,19],[407,576,18],[440,536,22,1],[469,562,16],[493,509,7],[475,594,13,1],[493,584,5],[448,589,7]]){
      flower(b,x,y,r,white?'#fff9ef':'#f69d85',white?'#c88431':'#f27762',white?'#d5963f':'#fff4cb');
    }
    b.restore();
    const vignette=c.createRadialGradient(270,450,182,270,450,583);
    vignette.addColorStop(0,'#fff0ce00');vignette.addColorStop(1,'#ffc37125');
    c.fillStyle=vignette;c.fillRect(0,0,540,960);
  }
  function paintWood(){
    const c=surface($('wood'),240,549,Math.min(2,Math.max(1,devicePixelRatio)));
    c.scale(240/410,549/939);c.translate(-265,-425);
    c.clip(new Path2D('M267 486Q267 480 273 477L370 428Q374 426 380 426H560Q565 426 571 429L669 479Q674 481 674 489V524Q674 530 665 536L664 1118L666 1125V1142L664 1146V1299Q664 1304 660 1308L585 1361L580 1363H360L353 1360L279 1308Q275 1305 275 1299V1146L273 1141V1121L275 1117V536L267 529Z'));
    c.drawImage(images.wood,0,0);
  }
  function portrait(c,role,n,x,y,r){
    const left=role==='detective';
    const w=left?361:358;
    const ox=left?48:57, oy=left?10:14;
    c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
    c.drawImage(images[role],ox+Math.round(n%3*453.33),oy+Math.floor(n/3)*512,w,w,x-r,y-r,2*r,2*r);c.restore();
  }
  function face(role,n){
    const c=surface($(role).querySelector('canvas'),150,150,Math.min(2.5,Math.max(1,devicePixelRatio)));
    portrait(c,role,n,75,75,75);
  }
  function bow(c,x,y){
    c.save();c.translate(x,y);
    path(c,'M-107-2H-28M-87 3H-30M28-2H107M30 3H87',null,gold,1.6);
    path(c,'M-17 15Q-7 11 0-1C21-24 38 4 19 7Q10 9 0-1C-21-24-38 4-19 7Q-10 9 0-1Q8 11 17 15',null,red,2);
    flower(c,0,-1,5);c.restore();
  }
  function frame(c,inset,color,width){
    const x=inset,y=346-x,h=672-x,r=23;
    path(c,`M${x+r} ${x}H${y-r}q2 21 23 23V${h-r}q-21 2-23 23H${x+r}q-2-21-23-23V${x+r}q21-2 23-23Z`,null,color,width);
  }
  function paper(c){
    wash(c,346,672);
    frame(c,15,'#c94b36',2.5);frame(c,20,'#d46442',1);
    text(c,'図 書 館 御 神 籤',173,55,27);
    bow(c,173,86);
    const crest='M-96 29C-140 6-109-58-66-53C-48-84-15-78 0-69C15-78 48-84 66-53C109-58 140 6 96 29M-105 36Q-103 75-56 73M105 36Q103 75 56 73';
    c.save();c.translate(173,184);
    path(c,crest,null,'#c44c34',2.8);
    c.scale(.946,.935);path(c,crest,null,gold,1.6);
    path(c,'M-68 60H-22M-54 66H-22M68 60H22M54 66H22',null,gold,1.7);
    c.restore();flower(c,173,241,19);
    c.save();c.translate(22,555);
    path(c,'M0 0C129-8 50 18 48 22S131 25 77 59C111 26 4 31 28 20S101 4 0 6M0 16C49 14 16 26 11 27S65 28 71 46Q80 29 23 25C68 10 25 11 0 11','#eace99');
    c.restore();
    path(c,'M326 467C238 467 338 490 282 494S269 515 269 515C250 493 327 507 304 482Q296 473 326 474','#eace99');
    path(c,'M326 570Q309 594 295 602T266 650M303 596Q309 579 301 557M287 609L257 606M21 146L51 110L71 103M32 133L36 99',null,'#af7549',3);
    for(const [x,y,r] of [[299,558,6],[313,582,11],[289,609,17],[260,606,7],[275,630,9],[37,100,8],[46,119,13],[70,103,5]]){
      const white=r>12;
      flower(c,x,y,r,white?'#fffaf0':'#f59a80',white?gold:'#f08460',white?gold:'#fffaea');
    }
    c.save();c.translate(173,611);c.rotate(-.065);
    path(c,'M-21-23H21V23H-21ZM-18-20H18V20H-18Z',null,red,1.5);
    text(c,'開運',0,-9,16,red);text(c,'招福',0,8,16,red);c.restore();
  }
  function fortune(c,p){
    text(c,p.fortune,173,178,p.fortune.length===1?95:83,red);
  }
  function message(c,p){
    const first=p.message.slice(0,p.split),second=p.message.slice(p.split);
    const size=Math.min(48,250/Math.max(first.length,second.length));
    for(const [i,line] of [first,second].entries()){
      const start=425-(line.length-1)*size*.53+(i?11:-11);
      [...line].forEach((ch,j)=>{
        const x=173+(i?-1:1)*size*.72,y=start+j*size*1.06;
        if(ch==='、')text(c,ch,x+size*.55,y-size*.57,size);
        else text(c,ch,x,y,size);
      });
    }
  }
  function result(p){
    [paper,fortune,message].forEach((fn,i)=>fn(surface($(['paper','rank','poem'][i]),346,672,Math.min(3,Math.max(1,devicePixelRatio))),p));
    const sheet=$('paper');
    const third=sheet.height/3;
    for(const [id,offset] of [['upper',0],['lower',2]]){
      const flap=$(id);
      flap.width=sheet.width;flap.height=third;
      flap.getContext('2d').drawImage(sheet,0,third*offset,sheet.width,third,0,0,sheet.width,third);
    }
  }
  async function postcard(p){
    await document.fonts.ready;
    const el=document.createElement('canvas'),c=surface(el,540,810);
    wash(c,540,810);
    c.fillStyle='#e8a14d24';c.fillRect(0,0,540,810);
    c.strokeStyle=gold;c.lineWidth=2;c.strokeRect(9,9,522,792);c.strokeRect(14,14,512,782);
    c.save();c.beginPath();c.rect(15,15,510,780);c.clip();
    c.drawImage($('boughs'),-25,-145,590,960);c.restore();
    text(c,'令 和 十 年　 謹 賀 新 春',270,48,24,red);
    flower(c,81,46,17);flower(c,459,46,17);
    c.save();c.translate(106,83);c.scale(.948,.948);
    c.shadowColor='#78370455';c.shadowBlur=28;c.shadowOffsetY=8;
    c.fillStyle='#fff9ef';c.fillRect(0,0,346,672);c.shadowColor='transparent';
    paper(c);fortune(c,p);message(c,p);c.restore();
    for(const [x,role,n] of [[85,'detective',4],[455,'librarian',3]]){
      c.save();c.beginPath();c.arc(x,650,69,0,Math.PI*2);
      c.fillStyle='#fff';c.fill();c.strokeStyle='#c68e3d';c.lineWidth=3;c.stroke();
      portrait(c,role,n,x,650,66);c.restore();
    }
    text(c,document.title,270,760,25);
    return new Promise(resolve=>el.toBlob(resolve,'image/png'));
  }
  return {load,face,result,postcard};
})();
