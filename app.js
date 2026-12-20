(() => {
  'use strict';
  const screens = ['home','setup','games','music','ping','links'];
  const tracks = [
    {title:'ADHD Remix',artist:'die4saly',url:'https://soundcloud.com/die4saly/adhd-remix'},
    {title:'Vasam Ajib Bood',artist:'mvshreghi',url:'https://soundcloud.com/mvshreghi/vasam-ajib-bood'},
    {title:'Twentysix',artist:'ramtinqanbari26',url:'https://soundcloud.com/ramtinqanbari26/twentysix'},
    {title:'Do Be Shak',artist:'almightyaliz',url:'https://soundcloud.com/almightyaliz/do-be-shak'},
    {title:'Hysteric',artist:'isamdolavion',url:'https://soundcloud.com/isamdolavion/hysteric-1'},
    {title:'Asbab Bazi',artist:'mvshreghi',url:'https://soundcloud.com/mvshreghi/asbab-bazi'}
  ];
  const parts = {
    cpu:{type:'پردازنده مرکزی',name:'Intel Core i5-13600KF',desc:'۱۴ هسته و ۲۰ رشته پردازشی؛ قلب سیستم برای بازی و کارهای سنگین.',specs:['۱۴ هسته','۲۰ رشته','نسل ۱۳']},
    gpu:{type:'کارت گرافیک',name:'NVIDIA GeForce RTX 4070 Ti',desc:'قدرت گرافیکی سیستم برای اجرای بازی‌ها و تجربه‌ی تصویری باکیفیت.',specs:['۱۲ گیگابایت حافظه','Ada Lovelace','RTX']},
    ram:{type:'حافظه‌ی رم',name:'32 GB DDR5',desc:'۳۲ گیگابایت حافظه‌ی DDR5 برای اجرای هم‌زمان بازی‌ها و برنامه‌ها.',specs:['۳۲ گیگابایت','DDR5','دو کاناله*']}
  };
  const $ = (s,r=document) => r.querySelector(s);
  const $$ = (s,r=document) => Array.from(r.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active='home',busy=false,trackIndex=0,selectedPart='cpu';
  const persian = n => String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);
  function navUpdate(){
    $$('.nav-link').forEach(b=>{const on=b.dataset.go===active;b.classList.toggle('is-active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
    const i=screens.indexOf(active)+1;$('#screen-counter').textContent=persian(i)+' / '+persian(screens.length);
    $('#prev-screen').disabled=i===1;$('#next-screen').disabled=i===screens.length;
  }
  function showScreen(name){
    if(!screens.includes(name)||name===active||busy)return;
    const old=$('[data-screen="'+active+'"]'),next=$('[data-screen="'+name+'"]');if(!old||!next)return;
    busy=true;document.body.classList.add('is-transitioning');old.classList.add('is-leaving');
    window.setTimeout(()=>{old.classList.remove('is-active','is-leaving');old.setAttribute('aria-hidden','true');next.classList.add('is-active');next.setAttribute('aria-hidden','false');active=name;navUpdate();$('#viewport').scrollTop=0;},reduced?0:250);
    window.setTimeout(()=>{document.body.classList.remove('is-transitioning');busy=false;},reduced?30:690);
  }
  function move(dir){const n=screens.indexOf(active)+dir;if(n>=0&&n<screens.length)showScreen(screens[n])}
  function embedUrl(t,autoplay){return 'https://w.soundcloud.com/player/?url='+encodeURIComponent(t.url)+'&color=%237b83f5&auto_play='+(autoplay?'true':'false')+'&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false'}
  function chooseTrack(i,autoplay=true){
    const t=tracks[i];if(!t)return;trackIndex=i;
    $('#now-title').textContent=t.title;$('#now-artist').textContent=t.artist;$('#soundcloud-player').src=embedUrl(t,autoplay);$('#open-soundcloud').href=t.url;
    $$('[data-track]').forEach(b=>{const on=Number(b.dataset.track)===i;b.classList.toggle('is-selected',on);b.setAttribute('aria-pressed',String(on))});
    $('.music-screen').classList.toggle('is-playing',autoplay);
  }
  function choosePart(id){
    const p=parts[id];if(!p)return;selectedPart=id;
    $$('.part').forEach(b=>{const on=b.dataset.part===id;b.classList.toggle('is-selected',on);b.setAttribute('aria-pressed',String(on))});
    $('#part-type').textContent=p.type;$('#part-name').textContent=p.name;$('#part-desc').textContent=p.desc;
    $('#part-specs').replaceChildren(...p.specs.map(s=>{const el=document.createElement('b');el.textContent=s;return el}));
  }
  function wireEyes(){
    const layer=$('#eye-layer'),magnifier=$('#magnifier');
    const page=$('.links-screen');
    page.addEventListener('mousemove',e=>{magnifier.style.left=e.clientX+'px';magnifier.style.top=e.clientY+'px'});
    page.addEventListener('click',e=>{
      const a=e.target.closest('[data-eye-link]');if(!a)return;
      e.preventDefault();
      const target=a.href;
      layer.classList.remove('is-showing');void layer.offsetWidth;layer.classList.add('is-showing');
      window.setTimeout(()=>{window.location.assign(target)},reduced?0:1850);
      window.setTimeout(()=>layer.classList.remove('is-showing'),2500);
    });
  }
  function wire(){
    $$('[data-go]').forEach(b=>b.addEventListener('click',()=>{showScreen(b.dataset.go);$('.main-nav').classList.remove('is-open');$('#menu-toggle').classList.remove('is-open');$('#menu-toggle').setAttribute('aria-expanded','false')}));
    $('#prev-screen').addEventListener('click',()=>move(-1));$('#next-screen').addEventListener('click',()=>move(1));
    $('#menu-toggle').addEventListener('click',()=>{const open=!$('.main-nav').classList.contains('is-open');$('.main-nav').classList.toggle('is-open',open);$('#menu-toggle').classList.toggle('is-open',open);$('#menu-toggle').setAttribute('aria-expanded',String(open))});
    document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='Escape'){$('.main-nav').classList.remove('is-open');$('#menu-toggle').classList.remove('is-open');$('#menu-toggle').setAttribute('aria-expanded','false')}else if(!e.target.closest('button,a,input,textarea')&&(e.key==='ArrowLeft'||e.key==='PageDown'))move(1);else if(!e.target.closest('button,a,input,textarea')&&(e.key==='ArrowRight'||e.key==='PageUp'))move(-1)});
    $('#disc-picker').addEventListener('click',e=>{const b=e.target.closest('[data-track]');if(b)chooseTrack(Number(b.dataset.track),true)});
    $('.track-names').addEventListener('click',e=>{const b=e.target.closest('[data-track]');if(b)chooseTrack(Number(b.dataset.track),true)});
    $$('.part').forEach(b=>b.addEventListener('click',()=>choosePart(b.dataset.part)));
    window.addEventListener('resize',()=>{if(innerWidth>900){$('.main-nav').classList.remove('is-open');$('#menu-toggle').classList.remove('is-open');$('#menu-toggle').setAttribute('aria-expanded','false')}});
    wireEyes();
  }
  function boot(){navUpdate();wire();chooseTrack(0,false);choosePart('cpu')}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();