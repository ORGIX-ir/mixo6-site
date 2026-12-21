(() => {
  'use strict';
  const screens=['home','setup','games','music','ping','links'];
  const tracks=[
    {title:'ADHD Remix',artist:'die4saly',url:'https://soundcloud.com/die4saly/adhd-remix',symbol:'✦',color:'#9b83ff',accent:'#ead6ff'},
    {title:'Vasam Ajib Bood',artist:'mvshreghi',url:'https://soundcloud.com/mvshreghi/vasam-ajib-bood',symbol:'◉',color:'#4bcfc7',accent:'#c9fff1'},
    {title:'Twentysix',artist:'ramtinqanbari26',url:'https://soundcloud.com/ramtinqanbari26/twentysix',symbol:'26',color:'#e4a36a',accent:'#ffe1a3'},
    {title:'Do Be Shak',artist:'almightyaliz',url:'https://soundcloud.com/almightyaliz/do-be-shak',symbol:'♜',color:'#d977aa',accent:'#ffc8df'},
    {title:'Hysteric',artist:'isamdolavion',url:'https://soundcloud.com/isamdolavion/hysteric-1',symbol:'✧',color:'#7d9de9',accent:'#d8e4ff'},
    {title:'Asbab Bazi',artist:'mvshreghi',url:'https://soundcloud.com/mvshreghi/asbab-bazi',symbol:'∞',color:'#d7ba64',accent:'#fff1b7'}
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
    $$('.nav-link').forEach(b=>{const on=b.dataset.go===active;b.classList.toggle('is-active',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
    const i=screens.indexOf(active)+1;$('#screen-counter').textContent=persian(i)+' / '+persian(screens.length);$('#prev-screen').disabled=i===1;$('#next-screen').disabled=i===screens.length;
  }
  function showScreen(name){
    if(!screens.includes(name)||name===active||busy)return;
    const old=$('[data-screen="'+active+'"]'),next=$('[data-screen="'+name+'"]');if(!old||!next)return;
    busy=true;document.body.classList.add('is-transitioning');old.classList.add('is-leaving');
    window.setTimeout(()=>{old.classList.remove('is-active','is-leaving');old.setAttribute('aria-hidden','true');next.classList.add('is-active');next.setAttribute('aria-hidden','false');active=name;navUpdate();$('#viewport').scrollTop=0;if(name==='ping')playPingSequence();else stopPingSequence();},reduced?0:250);
    window.setTimeout(()=>{document.body.classList.remove('is-transitioning');busy=false;},reduced?30:690);
  }
  function move(dir){const n=screens.indexOf(active)+dir;if(n>=0&&n<screens.length)showScreen(screens[n])}
  function embedUrl(t,autoplay){return 'https://w.soundcloud.com/player/?url='+encodeURIComponent(t.url)+'&color=%237b83f5&auto_play='+(autoplay?'true':'false')+'&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=false'}
  function paintDisc(index,target){
    const t=tracks[index];if(!t||!target)return;
    target.style.setProperty('--disc-color',t.color);
    target.style.setProperty('--disc-accent',t.accent);
  }
  function paintRack(){
    $('.record-choice').forEach(button=>{
      const index=Number(button.dataset.track),mini=$('.mini-vinyl',button);
      paintDisc(index,button);
      if(mini)mini.dataset.symbol=tracks[index]?.symbol||'●';
    });
  }
  function paintLoadedDisc(index){
    const t=tracks[index];if(!t)return;
    paintDisc(index,$('#loaded-record'));
    const label=$('.record-center b');
    if(label)label.textContent=t.symbol;
  }
  function setSelectedTrack(index){
    const t=tracks[index];if(!t)return;selectedTrack=index;
    $$('.record-choice').forEach(b=>{const on=Number(b.dataset.track)===index;b.classList.toggle('is-selected',on);b.setAttribute('aria-pressed',String(on))});
    $('#deck-song-title').textContent=t.title;$('#deck-artist').textContent=t.artist;$('#load-disc').disabled=false;paintDisc(index,$('.record-choice').find(b=>Number(b.dataset.track)===index));
    $('#load-disc').textContent=loadedTrack===null?'گذاشتن دیسک روی صفحه':'تعویض دیسک';
  }
  function loadDisc(index=selectedTrack){
    const t=tracks[index];if(!t)return;loadedTrack=index;
    $('#loaded-record').classList.add('is-loaded');$('#loaded-record').classList.remove('is-playing');$('#platter-drop').classList.add('has-record');$('.tonearm').classList.add('is-engaged');paintLoadedDisc(index);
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
    loadedTrack=null;$('#loaded-record').classList.remove('is-loaded','is-playing');$('#platter-drop').classList.remove('has-record');$('.tonearm').classList.remove('is-engaged');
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
    let lastTarget=null;
    const originalLinks=()=>$$('[data-eye-link]',wall);
    function magnify(target){
      if(target===lastTarget)return;
      lastTarget=target;
      view.replaceChildren();
      if(!target){magnifier.classList.remove('has-target');return;}
      const clone=target.cloneNode(true);
      clone.removeAttribute('href');
      clone.removeAttribute('data-eye-link');
      clone.setAttribute('aria-hidden','true');
      clone.setAttribute('tabindex','-1');
      clone.classList.add('is-magnified');
      const lensContent=document.createElement('div');
      lensContent.className='magnified-wall';
      lensContent.append(clone);
      view.append(lensContent);
      magnifier.classList.add('has-target');
    }
    page.addEventListener('mousemove',e=>{
      const target=e.target.closest('[data-eye-link]');
      magnifier.style.left=e.clientX+'px';
      magnifier.style.top=e.clientY+'px';
      magnifier.style.opacity='1';
      magnify(target);
      const rect=page.getBoundingClientRect();
      const nx=(e.clientX-rect.left)/rect.width-.5,ny=(e.clientY-rect.top)/rect.height-.5;
      $$('.eye .pupil',layer).forEach((p,i)=>{
        const shift=(i%3+1)*1.8;
        p.style.translate=(nx*shift*2)+'px '+(ny*shift)+'px';
      });
    });
    page.addEventListener('mouseleave',()=>{
      magnify(null);magnifier.style.opacity='0';
    });
    page.addEventListener('click',e=>{
      const a=e.target.closest('[data-eye-link]');
      if(!a)return;
      e.preventDefault();
      const destination=a.href;
      layer.classList.remove('is-showing');void layer.offsetWidth;layer.classList.add('is-showing');
      window.setTimeout(()=>window.location.assign(destination),reduced?0:1900);
      window.setTimeout(()=>layer.classList.remove('is-showing'),2500);
    });
    window.addEventListener('resize',()=>{lastTarget=null;view.replaceChildren()});
  }

  let pingFrame=0,pingStarted=false;
  function stopPingSequence(){
    if(pingFrame)cancelAnimationFrame(pingFrame);
    pingFrame=0;pingStarted=false;
  }
  function playPingSequence(){
    stopPingSequence();
    const screen=$('.ping-screen'),camera=$('.ping-camera'),windowBox=$('.ping-camera-window');
    const svg=$('.ping-chart'),line=$('.chart-line'),point=$('.chart-point');
    const stats=$('.ping-stats');
    if(!screen||!camera||!windowBox||!svg||!line||!point||!stats)return;
    const length=line.getTotalLength();
    const width=windowBox.clientWidth,height=windowBox.clientHeight;
    if(!width||!height)return;
    screen.classList.remove('ping-revealed');
    stats.classList.remove('is-revealed');
    line.style.strokeDasharray=String(length);
    line.style.strokeDashoffset=String(length);
    const end=performance.now(),duration=reduced?0:4200,drawMs=reduced?0:2450;
    const sx=width/1100,sy=height/420;
    const centerX=width/2,centerY=height/2;
    const ease=x=>1-Math.pow(1-x,3);
    const frame=now=>{
      if(!screen.classList.contains('is-active')){pingFrame=0;return;}
      const elapsed=Math.max(0,now-end),p=duration?Math.min(elapsed/drawMs,1):1;
      line.style.strokeDashoffset=String(length*(1-p));
      const traceProgress=Math.min(p*.9,1);
      const spot=line.getPointAtLength(length*traceProgress);
      point.setAttribute('cx',String(spot.x));
      point.setAttribute('cy',String(spot.y));
      let scale,tx,ty;
      if(reduced){
        scale=1;tx=0;ty=0;
      }else if(elapsed<drawMs){
        const q=elapsed/drawMs;
        scale=3.35-.48*ease(q);
        const x=spot.x*sx,y=spot.y*sy;
        tx=centerX-x*scale;ty=centerY-y*scale;
      }else{
        const q=ease(Math.min((elapsed-drawMs)/(duration-drawMs),1));
        scale=2.87-1.87*q;
        const x=spot.x*sx,y=spot.y*sy;
        const trackedX=centerX-x*scale,trackedY=centerY-y*scale;
        const settledX=(width-width*scale)/2,settledY=(height-height*scale)/2;
        tx=trackedX+(settledX-trackedX)*q;
        ty=trackedY+(settledY-trackedY)*q;
      }
      camera.style.transform='matrix('+scale+',0,0,'+scale+','+tx+','+ty+')';
      if(elapsed>=2500){stats.classList.add('is-revealed');screen.classList.add('ping-revealed')}
      if(elapsed<duration)pingFrame=requestAnimationFrame(frame);
      else{
        camera.style.transform='matrix(1,0,0,1,0,0)';
        line.style.strokeDashoffset='0';
        point.setAttribute('cx','1070');point.setAttribute('cy','72');
        pingFrame=0;
      }
    };
    if(reduced){
      line.style.strokeDashoffset='0';point.setAttribute('cx','1070');point.setAttribute('cy','72');
      camera.style.transform='none';stats.classList.add('is-revealed');screen.classList.add('ping-revealed');
      return;
    }
    pingFrame=requestAnimationFrame(frame);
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
  function boot(){navUpdate();wire();paintRack();setSelectedTrack(0)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();