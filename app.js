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
    cpu:{type:'پردازنده مرکزی',name:'Intel Core i5-13600KF',specs:['۱۴ هسته','۲۰ رشته','نسل ۱۳']},
    gpu:{type:'کارت گرافیک',name:'NVIDIA GeForce RTX 4070 Ti',specs:['۱۲ گیگابایت حافظه','Ada Lovelace','RTX']},
    ram:{type:'حافظه‌ی رم',name:'32 GB DDR5',specs:['۳۲ گیگابایت','DDR5']}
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
    $$('.record-choice').forEach(button=>{
      const index=Number(button.dataset.track),mini=$('.mini-vinyl',button);
      paintDisc(index,button);
      if(mini){paintDisc(index,mini);mini.dataset.symbol=tracks[index]?.symbol||'●';}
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
    $('#deck-song-title').textContent=t.title;$('#deck-artist').textContent=t.artist;$('#load-disc').disabled=false;paintDisc(index,$$('.record-choice').find(b=>Number(b.dataset.track)===index));
    $('#load-disc').textContent=loadedTrack===null?'گذاشتن دیسک روی صفحه':'تعویض دیسک';
  }
  function loadDisc(index=selectedTrack){
    const t=tracks[index];if(!t)return;loadedTrack=index;
    $('#loaded-record').classList.add('is-loaded');$('#loaded-record').classList.remove('is-playing');$('#platter-drop').classList.add('has-record');$('.tonearm').classList.remove('is-engaged');$('.tonearm-arm').style.setProperty('transform','rotate(5deg)','important');paintLoadedDisc(index);
    $('#deck-song-title').textContent=t.title;$('#deck-artist').textContent=t.artist;
    $('#load-disc').disabled=false;$('#load-disc').textContent='تعویض دیسک';$('#play-toggle').disabled=false;
    $('#play-toggle').innerHTML='<span class="play-icon">▶</span> شروع پخش';$('#eject-disc').disabled=false;
    $('#open-soundcloud').href=t.url;$('.music-screen').classList.remove('is-playing');$('#soundcloud-player').src='about:blank';
  }
  function playLoaded(){
    if(loadedTrack===null)return;$('#soundcloud-player').src=embedUrl(tracks[loadedTrack],true);
    $('#loaded-record').classList.add('is-playing');$('.music-screen').classList.add('is-playing');$('.tonearm').classList.add('is-engaged');$('.tonearm-arm').style.setProperty('transform','rotate(35deg)','important');
    $('#play-toggle').innerHTML='<span class="play-icon">Ⅱ</span> توقف پخش';
  }
  function pauseLoaded(){
    if(loadedTrack===null)return;$('#soundcloud-player').src=embedUrl(tracks[loadedTrack],false);
    $('#loaded-record').classList.remove('is-playing');$('.music-screen').classList.remove('is-playing');$('.tonearm').classList.remove('is-engaged');
    $('#play-toggle').innerHTML='<span class="play-icon">▶</span> شروع پخش';
  }
  function ejectDisc(){
    loadedTrack=null;$('#loaded-record').classList.remove('is-loaded','is-playing');$('#platter-drop').classList.remove('has-record');$('.tonearm').classList.remove('is-engaged');$('#loaded-record').style.removeProperty('--disc-color');$('#loaded-record').style.removeProperty('--disc-accent');$('.record-center b').textContent='MiXO';
    $('#deck-song-title').textContent='هنوز دیسکی داخل پلیر نیست';$('#deck-artist').textContent='یک دیسک از آرشیو انتخاب کن';
    $('#play-toggle').disabled=true;$('#play-toggle').innerHTML='<span class="play-icon">▶</span> شروع پخش';
    $('#eject-disc').disabled=true;$('#load-disc').disabled=false;$('#load-disc').textContent='گذاشتن دیسک روی صفحه';
    $('.music-screen').classList.remove('is-playing');$('#soundcloud-player').src='about:blank';
  }
  function choosePart(id){
    const p=parts[id];if(!p)return;
    $$('.part').forEach(b=>{const on=b.dataset.part===id;b.classList.toggle('is-selected',on);b.setAttribute('aria-pressed',String(on))});
    $('#part-type').textContent=p.type;$('#part-name').textContent=p.name;
    $('#part-specs').replaceChildren(...p.specs.map(s=>{const el=document.createElement('b');el.textContent=s;return el}));
  }
  function wireMusic(){
    const rack=$('#record-stack'),platter=$('#platter-drop');
    rack.addEventListener('click',e=>{
      const b=e.target.closest('.record-choice[data-track]');
      if(!b)return;
      const n=Number(b.dataset.track);
      setSelectedTrack(n);
      loadDisc(n);
    });
    rack.addEventListener('dragstart',e=>{
      const b=e.target.closest('.record-choice[data-track]');
      if(!b)return;
      const n=Number(b.dataset.track);
      setSelectedTrack(n);
      e.dataTransfer.setData('text/plain',String(n));
      e.dataTransfer.effectAllowed='copy';
      const ghost=$('.mini-vinyl',b).cloneNode(true);
      ghost.classList.add('drag-ghost');
      ghost.style.position='fixed';ghost.style.left='-200px';ghost.style.top='-200px';
      document.body.append(ghost);
      e.dataTransfer.setDragImage(ghost,ghost.offsetWidth/2,ghost.offsetHeight/2);
      requestAnimationFrame(()=>ghost.remove());
    });
    rack.addEventListener('dragend',()=>platter.classList.remove('is-over'));
    platter.addEventListener('dragenter',e=>{e.preventDefault();platter.classList.add('is-over')});
    platter.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='copy';platter.classList.add('is-over')});
    platter.addEventListener('dragleave',e=>{if(!platter.contains(e.relatedTarget))platter.classList.remove('is-over')});
    platter.addEventListener('drop',e=>{
      e.preventDefault();platter.classList.remove('is-over');
      const raw=e.dataTransfer.getData('text/plain'),n=Number(raw);
      if(!/^\d+$/.test(raw)||!Number.isInteger(n)||n<0||n>=tracks.length)return;
      setSelectedTrack(n);loadDisc(n);
    });
    platter.addEventListener('click',()=>{if(loadedTrack===null)loadDisc(selectedTrack)});
    platter.addEventListener('keydown',e=>{
      if((e.key==='Enter'||e.key===' ')&&loadedTrack===null){e.preventDefault();loadDisc(selectedTrack)}
    });
    $('#load-disc').addEventListener('click',()=>loadDisc(selectedTrack));
    $('#play-toggle').addEventListener('click',()=>{
      if(loadedTrack===null)return;
      if($('.music-screen').classList.contains('is-playing'))pauseLoaded();else playLoaded();
    });
    $('#eject-disc').addEventListener('click',ejectDisc);
  }

  function wireEyes(){
    const layer=$('#eye-layer'),magnifier=$('#magnifier'),page=$('.links-screen'),view=$('#magnifier-view'),wall=$('.links-wall');
    let lensScene=null,lastTarget=null;
    const lensScale=1.6;

    function copyComputedTree(source,clone){
      const computed=window.getComputedStyle(source);
      for(let i=0;i<computed.length;i++){
        const property=computed.item(i);
        clone.style.setProperty(property,computed.getPropertyValue(property),'important');
      }
      /* The mirrored DOM must never intercept the pointer from the real link underneath. */
      clone.style.setProperty('pointer-events','none','important');
      const sourceChildren=source.children,cloneChildren=clone.children;
      for(let i=0;i<Math.min(sourceChildren.length,cloneChildren.length);i++){
        copyComputedTree(sourceChildren[i],cloneChildren[i]);
      }
    }

    function createLensScene(){
      lensScene=wall.cloneNode(true);
      lensScene.classList.add('magnified-wall');
      lensScene.setAttribute('aria-hidden','true');
      lensScene.querySelectorAll('a').forEach(a=>{
        a.removeAttribute('href');
        a.removeAttribute('target');
        a.removeAttribute('rel');
        a.removeAttribute('data-eye-link');
        a.removeAttribute('aria-label');
        a.setAttribute('tabindex','-1');
      });
      view.replaceChildren(lensScene);
    }

    function magnify(event,target){
      const sourceRect=wall.getBoundingClientRect();
      if(!lensScene)createLensScene();

      if(target!==lastTarget){
        copyComputedTree(wall,lensScene);
        lastTarget=target;
      }

      const lensLinks=$$('a',lensScene);
      const sourceLinks=$$('[data-eye-link]',wall);
      const targetIndex=sourceLinks.indexOf(target);
      lensLinks.forEach((link,index)=>{
        const selected=index===targetIndex;
        link.classList.toggle('is-lens-hover',selected);
        if(selected){
          /* Inline copied styles are intentional; override them for the live focused area. */
          link.style.setProperty('transition','none','important');
          link.style.setProperty('opacity','1','important');
          link.style.setProperty('filter','none','important');
          link.style.setProperty('transform','scale(1.08) rotate(0deg)','important');
          link.style.setProperty('color','#f4f6ff','important');
          link.style.setProperty('text-shadow','0 0 18px rgba(120,229,223,.4)','important');
        }
      });

      const viewRect=view.getBoundingClientRect();
      const x=viewRect.width/2-(event.clientX-sourceRect.left)*lensScale;
      const y=viewRect.height/2-(event.clientY-sourceRect.top)*lensScale;

      /* The clone keeps the wall's exact live layout; only its viewport position and scale change. */
      lensScene.style.setProperty('position','absolute','important');
      lensScene.style.setProperty('left','0px','important');
      lensScene.style.setProperty('top','0px','important');
      lensScene.style.setProperty('right','auto','important');
      lensScene.style.setProperty('bottom','auto','important');
      lensScene.style.setProperty('width',sourceRect.width+'px','important');
      lensScene.style.setProperty('height',sourceRect.height+'px','important');
      lensScene.style.setProperty('min-height','0px','important');
      lensScene.style.setProperty('max-width','none','important');
      lensScene.style.setProperty('max-height','none','important');
      lensScene.style.setProperty('margin','0px','important');
      lensScene.style.setProperty('overflow','visible','important');
      lensScene.style.setProperty('transform-origin','0 0','important');
      lensScene.style.setProperty('transform','translate3d('+x+'px, '+y+'px, 0) scale('+lensScale+')','important');
      magnifier.classList.add('has-target');
    }

    function clearLens(){
      lastTarget=null;lensScene=null;view.replaceChildren();
      magnifier.classList.remove('has-target');
      magnifier.style.opacity='0';
      magnifier.style.transform='translate(-50%,-50%)';
      delete magnifier.dataset.pointerX;
      delete magnifier.dataset.pointerY;
    }

    page.addEventListener('pointermove',e=>{
      const target=e.target.closest('[data-eye-link]');
      if(!target){clearLens();return}
      magnifier.style.left=e.clientX+'px';
      magnifier.style.top=e.clientY+'px';
      magnifier.style.opacity='1';
      magnifier.style.transform='translate(-50%,-50%)';
      magnifier.dataset.pointerX=String(e.clientX);
      magnifier.dataset.pointerY=String(e.clientY);
      magnify(e,target);
      const rect=page.getBoundingClientRect(),nx=(e.clientX-rect.left)/rect.width-.5,ny=(e.clientY-rect.top)/rect.height-.5;
      $$('.eye .pupil',layer).forEach((p,i)=>{
        const shift=(i%3+1)*1.8;p.style.translate=(nx*shift*2)+'px '+(ny*shift)+'px';
      });
    });
    page.addEventListener('pointerleave',clearLens);
    page.addEventListener('click',e=>{
      const a=e.target.closest('[data-eye-link]');
      if(!a)return;
      e.preventDefault();
      const destination=a.href;
      layer.classList.remove('is-showing');void layer.offsetWidth;layer.classList.add('is-showing');
      window.setTimeout(()=>window.location.assign(destination),reduced?0:1900);
      window.setTimeout(()=>layer.classList.remove('is-showing'),2500);
    });
    window.addEventListener('resize',clearLens);
  }
  let pingFrame=0,pingStarted=false;
  function stopPingSequence(){
    if(pingFrame)cancelAnimationFrame(pingFrame);
    pingFrame=0;pingStarted=false;
  }
  function playPingSequence(){
    stopPingSequence();
    const screen=$('.ping-screen'),camera=$('.ping-camera'),windowBox=$('.ping-camera-window');
    const svg=$('.ping-chart'),line=$('.chart-line'),point=$('.chart-point'),stats=$('.ping-stats');
    if(!screen||!camera||!windowBox||!svg||!line||!point||!stats)return;
    const length=line.getTotalLength(),width=windowBox.clientWidth,height=windowBox.clientHeight;
    if(!width||!height)return;
    const rect=svg.getBoundingClientRect(),windowRect=windowBox.getBoundingClientRect();
    const svgScale=Math.min(rect.width/1100,rect.height/420);
    const offsetX=rect.left-windowRect.left+(rect.width-1100*svgScale)/2;
    const offsetY=rect.top-windowRect.top+(rect.height-420*svgScale)/2;
    const centerX=width/2,centerY=height/2;
    screen.classList.remove('ping-revealed');stats.classList.remove('is-revealed');
    line.style.strokeDasharray=String(length);line.style.strokeDashoffset=String(length);
    camera.style.transformOrigin='0 0';
    const start=performance.now(),duration=reduced?0:4700,drawMs=reduced?0:2750;
    const ease=x=>1-Math.pow(1-x,3);
    const frame=now=>{
      if(!screen.classList.contains('is-active')){pingFrame=0;return}
      const elapsed=Math.max(0,now-start),progress=duration?Math.min(elapsed/drawMs,1):1;
      line.style.strokeDashoffset=String(length*(1-progress));
      const spot=line.getPointAtLength(length*progress);
      point.setAttribute('cx',String(spot.x));point.setAttribute('cy',String(spot.y));
      const x=offsetX+spot.x*svgScale,y=offsetY+spot.y*svgScale;
      let scale,tx,ty;
      if(reduced){scale=1;tx=0;ty=0}
      else if(elapsed<drawMs){
        const q=elapsed/drawMs;scale=3.65-.7*ease(q);
        tx=centerX-x*scale;ty=centerY-y*scale;
      }else{
        const q=ease(Math.min((elapsed-drawMs)/(duration-drawMs),1));
        scale=2.95-1.95*q;
        tx=(centerX-x*scale)*(1-q);ty=(centerY-y*scale)*(1-q);
      }
      camera.style.transform='matrix('+scale+',0,0,'+scale+','+tx+','+ty+')';
      if(elapsed>=3500){stats.classList.add('is-revealed');screen.classList.add('ping-revealed')}
      if(elapsed<duration)pingFrame=requestAnimationFrame(frame);
      else{
        camera.style.transform='matrix(1,0,0,1,0,0)';line.style.strokeDashoffset='0';
        point.setAttribute('cx','1070');point.setAttribute('cy','72');
        stats.classList.add('is-revealed');screen.classList.add('ping-revealed');pingFrame=0;
      }
    };
    if(reduced){
      camera.style.transform='none';line.style.strokeDashoffset='0';
      point.setAttribute('cx','1070');point.setAttribute('cy','72');
      stats.classList.add('is-revealed');screen.classList.add('ping-revealed');return;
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