(() => {
  'use strict';
  const screens=['home','setup','games','music','ping','links'];
  const tracks=[
    {title:'ADHD Remix',artist:'die4saly',url:'https://soundcloud.com/die4saly/adhd-remix'},
    {title:'Vasam Ajib Bood',artist:'mvshreghi',url:'https://soundcloud.com/mvshreghi/vasam-ajib-bood'},
    {title:'Twentysix',artist:'ramtinqanbari26',url:'https://soundcloud.com/ramtinqanbari26/twentysix'},
    {title:'Do Be Shak',artist:'almightyaliz',url:'https://soundcloud.com/almightyaliz/do-be-shak'},
    {title:'Hysteric',artist:'isamdolavion',url:'https://soundcloud.com/isamdolavion/hysteric-1'},
    {title:'Asbab Bazi',artist:'mvshreghi',url:'https://soundcloud.com/mvshreghi/asbab-bazi'}
  ];
  const parts={
    cpu:{type:'پردازنده مرکزی',name:'Intel Core i5-13600KF',desc:'۱۴ هسته و ۲۰ رشته پردازشی؛ قلب سیستم برای بازی و کارهای سنگین.',specs:['۱۴ هسته','۲۰ رشته','نسل ۱۳']},
    gpu:{type:'کارت گرافیک',name:'NVIDIA GeForce RTX 4070 Ti',desc:'قدرت گرافیکی سیستم برای اجرای بازی‌ها و تجربه‌ی تصویری باکیفیت.',specs:['۱۲ گیگابایت حافظه','Ada Lovelace','RTX']},
    ram:{type:'حافظه‌ی رم',name:'32 GB DDR5',desc:'۳۲ گیگابایت حافظه‌ی DDR5 برای اجرای هم‌زمان بازی‌ها و برنامه‌ها.',specs:['۳۲ گیگابایت','DDR5']}
  };
  const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active='home',busy=false,selectedTrack=0,loadedTrack=null;
  const persian=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);
  function navUpdate(){
    document.body.classList.toggle('is-home',active==='home');
    $('.nav-link').forEach(b=>{const on=b.dataset.go===active;b.classList.toggle('is-active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
    const i=screens.indexOf(active)+1;$('#screen-counter').textContent=persian(i)+' / '+persian(screens.length);$('#prev-screen').disabled=i===1;$('#next-screen').disabled=i===screens.length;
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
  function setSelectedTrack(index){
    const t=tracks[index];if(!t)return;selectedTrack=index;
    $$('.record-choice').forEach(b=>{const on=Number(b.dataset.track)===index;b.classList.toggle('is-selected',on);b.setAttribute('aria-pressed',String(on))});
    $('#deck-song-title').textContent=t.title;$('#deck-artist').textContent=t.artist;$('#load-disc').disabled=false;
    $('#load-disc').textContent=loadedTrack===null?'گذاشتن دیسک روی صفحه':'تعویض دیسک';
  }
  function loadDisc(index=selectedTrack){
    const t=tracks[index];if(!t)return;loadedTrack=index;
    $('#loaded-record').classList.add('is-loaded');$('#loaded-record').classList.remove('is-playing');$('#platter-drop').classList.add('has-record');
    $('#deck-song-title').textContent=t.title;$('#deck-artist').textContent=t.artist;
    $('#load-disc').disabled=false;$('#load-disc').textContent='تعویض دیسک';$('#play-toggle').disabled=false;
    $('#play-toggle').innerHTML='<span class="play-icon">▶</span> شروع پخش';$('#eject-disc').disabled=false;
    $('#open-soundcloud').href=t.url;$('.music-screen').classList.remove('is-playing');$('#soundcloud-player').src='about:blank';
  }
  function playLoaded(){
    if(loadedTrack===null)return;$('#soundcloud-player').src=embedUrl(tracks[loadedTrack],true);
    $('#loaded-record').classList.add('is-playing');$('.music-screen').classList.add('is-playing');
    $('#play-toggle').innerHTML='<span class="play-icon">Ⅱ</span> توقف پخش';
  }
  function pauseLoaded(){
    if(loadedTrack===null)return;$('#soundcloud-player').src=embedUrl(tracks[loadedTrack],false);
    $('#loaded-record').classList.remove('is-playing');$('.music-screen').classList.remove('is-playing');
    $('#play-toggle').innerHTML='<span class="play-icon">▶</span> شروع پخش';
  }
  function ejectDisc(){
    loadedTrack=null;$('#loaded-record').classList.remove('is-loaded','is-playing');$('#platter-drop').classList.remove('has-record');
    $('#deck-song-title').textContent='هنوز دیسکی داخل پلیر نیست';$('#deck-artist').textContent='یک دیسک از آرشیو انتخاب کن';
    $('#play-toggle').disabled=true;$('#play-toggle').innerHTML='<span class="play-icon">▶</span> شروع پخش';
    $('#eject-disc').disabled=true;$('#load-disc').disabled=false;$('#load-disc').textContent='گذاشتن دیسک روی صفحه';
    $('.music-screen').classList.remove('is-playing');$('#soundcloud-player').src='about:blank';
  }
  function choosePart(id){
    const p=parts[id];if(!p)return;
    $$('.part').forEach(b=>{const on=b.dataset.part===id;b.classList.toggle('is-selected',on);b.setAttribute('aria-pressed',String(on))});
    $('#part-type').textContent=p.type;$('#part-name').textContent=p.name;$('#part-desc').textContent=p.desc;
    $('#part-specs').replaceChildren(...p.specs.map(s=>{const el=document.createElement('b');el.textContent=s;return el}));
  }
  function wireMusic(){
    const rack=$('#record-stack'),platter=$('#platter-drop');
    rack.addEventListener('click',e=>{const b=e.target.closest('[data-track]');if(b)setSelectedTrack(Number(b.dataset.track))});
    rack.addEventListener('dragstart',e=>{const b=e.target.closest('[data-track]');if(!b)return;setSelectedTrack(Number(b.dataset.track));e.dataTransfer.setData('text/plain',b.dataset.track);e.dataTransfer.effectAllowed='copy'});
    platter.addEventListener('dragover',e=>{e.preventDefault();platter.classList.add('is-over')});
    platter.addEventListener('dragleave',()=>platter.classList.remove('is-over'));
    platter.addEventListener('drop',e=>{e.preventDefault();platter.classList.remove('is-over');const n=Number(e.dataTransfer.getData('text/plain'));if(Number.isInteger(n)&&n>=0&&n<tracks.length){setSelectedTrack(n);loadDisc(n)}});
    platter.addEventListener('click',()=>{if(loadedTrack===null)loadDisc()});
    platter.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&loadedTrack===null){e.preventDefault();loadDisc()}});
    $('#load-disc').addEventListener('click',()=>loadDisc(selectedTrack));
    $('#play-toggle').addEventListener('click',()=>{if(loadedTrack===null)return;if($('.music-screen').classList.contains('is-playing'))pauseLoaded();else playLoaded()});
    $('#eject-disc').addEventListener('click',ejectDisc);
  }
  function wireEyes(){
    const layer=$('#eye-layer'),magnifier=$('#magnifier'),page=$('.links-screen'),view=$('#magnifier-view'),wall=$('.links-wall');
    const magnifiedWall=wall.cloneNode(true);
    magnifiedWall.classList.add('magnified-wall');
    magnifiedWall.removeAttribute('id');
    magnifiedWall.setAttribute('aria-hidden','true');
    magnifiedWall.querySelectorAll('a').forEach(a=>{
      a.removeAttribute('href');
      a.removeAttribute('data-eye-link');
      a.setAttribute('tabindex','-1');
    });
    view.replaceChildren(magnifiedWall);
    const originalLinks=()=>$$('[data-eye-link]',wall);
    const zoom=1.6;
    let lastTarget=null;
    function magnify(target){
      if(target===lastTarget)return;
      lastTarget=target;
      magnifiedWall.querySelectorAll('.portal').forEach(a=>a.classList.remove('is-magnified'));
      if(!target){magnifier.classList.remove('has-target');return;}
      const index=originalLinks().indexOf(target);
      const cloneTarget=magnifiedWall.querySelectorAll('.portal')[index];
      if(cloneTarget)cloneTarget.classList.add('is-magnified');
      magnifier.classList.add('has-target');
    }
    function updateLens(target){
      const wallRect=wall.getBoundingClientRect();
      const lensWidth=view.clientWidth||78;
      const lensHeight=view.clientHeight||78;
      magnifiedWall.style.width=wallRect.width+'px';
      magnifiedWall.style.height=wallRect.height+'px';
      if(!target){
        magnifiedWall.style.transform='translate(0,0) scale(1)';
        return;
      }
      const targetRect=target.getBoundingClientRect();
      const centerX=targetRect.left+targetRect.width/2-wallRect.left;
      const centerY=targetRect.top+targetRect.height/2-wallRect.top;
      const tx=lensWidth/2-centerX*zoom;
      const ty=lensHeight/2-centerY*zoom;
      magnifiedWall.style.transform='translate('+tx+'px,'+ty+'px) scale('+zoom+')';
    }
    page.addEventListener('mousemove',e=>{
      const target=e.target.closest('[data-eye-link]');
      magnifier.style.left=e.clientX+'px';
      magnifier.style.top=e.clientY+'px';
      magnify(target);
      updateLens(target);
      const rect=page.getBoundingClientRect();
      const nx=(e.clientX-rect.left)/rect.width-.5,ny=(e.clientY-rect.top)/rect.height-.5;
      $$('.eye .pupil',layer).forEach((p,i)=>{
        const shift=(i%3+1)*1.5;
        p.style.translate=(nx*shift*2)+'px '+(ny*shift)+'px';
      });
    });
    page.addEventListener('mouseleave',()=>{
      magnify(null);
      magnifier.style.opacity='0';
      updateLens(null);
    });
    page.addEventListener('mouseenter',()=>{magnifier.style.opacity='1'});
    page.addEventListener('click',e=>{
      const a=e.target.closest('[data-eye-link]');
      if(!a)return;
      e.preventDefault();
      const target=a.href;
      layer.classList.remove('is-showing');
      void layer.offsetWidth;
      layer.classList.add('is-showing');
      window.setTimeout(()=>{window.location.assign(target)},reduced?0:1900);
      window.setTimeout(()=>layer.classList.remove('is-showing'),2500);
    });
    window.addEventListener('resize',()=>{if(lastTarget)updateLens(lastTarget)});
  }

  function wire(){
    $$('[data-go]').forEach(b=>b.addEventListener('click',()=>{showScreen(b.dataset.go);$('.main-nav').classList.remove('is-open');$('#menu-toggle').classList.remove('is-open');$('#menu-toggle').setAttribute('aria-expanded','false')}));
    $('#prev-screen').addEventListener('click',()=>move(-1));$('#next-screen').addEventListener('click',()=>move(1));
    $('#menu-toggle').addEventListener('click',()=>{const open=!$('.main-nav').classList.contains('is-open');$('.main-nav').classList.toggle('is-open',open);$('#menu-toggle').classList.toggle('is-open',open);$('#menu-toggle').setAttribute('aria-expanded',String(open))});
    document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='Escape'){$('.main-nav').classList.remove('is-open');$('#menu-toggle').classList.remove('is-open');$('#menu-toggle').setAttribute('aria-expanded','false')}else if(!e.target.closest('button,a,input,textarea')&&(e.key==='ArrowLeft'||e.key==='PageDown'))move(1);else if(!e.target.closest('button,a,input,textarea')&&(e.key==='ArrowRight'||e.key==='PageUp'))move(-1)});
    $$('.part').forEach(b=>b.addEventListener('click',()=>choosePart(b.dataset.part)));
    window.addEventListener('resize',()=>{if(innerWidth>900){$('.main-nav').classList.remove('is-open');$('#menu-toggle').classList.remove('is-open');$('#menu-toggle').setAttribute('aria-expanded','false')}});
    wireMusic();wireEyes();
  }
  async function loadRoomArtwork(){
    const image=$('.room-stage .room-art');
    if(!image)return;
    try{
      const names=Array.from({length:9},(_,i)=>'part-'+String(i).padStart(2,'0')+'.txt');
      const responses=await Promise.all(names.map(name=>fetch('./assets/room-source/'+name+'?v=20261221',{cache:'no-store'})));
      if(responses.some(response=>!response.ok))throw new Error('Room image pieces could not be loaded');
      const encoded=(await Promise.all(responses.map(response=>response.text()))).join('').replace(/\\s+/g,'');
      const raw=atob(encoded);
      const bytes=new Uint8Array(raw.length);
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
      if(bytes.length!==62242||String.fromCharCode(...bytes.slice(0,4))!=='RIFF'||String.fromCharCode(...bytes.slice(8,12))!=='WEBP')throw new Error('Room image validation failed');
      const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
      const previous=image.dataset.roomBlobUrl;
      image.addEventListener('load',()=>{if(previous)URL.revokeObjectURL(previous)},{once:true});
      image.dataset.roomBlobUrl=url;
      image.src=url;
    }catch(error){console.warn('MiXO room artwork fallback:',error)}
  }
  function boot(){navUpdate();wire();setSelectedTrack(0);loadRoomArtwork()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();