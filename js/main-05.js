/* index-02/03: schede delle tre anime che si ribaltano (tocco e tastiera) e Dentor che saluta solo quando e' in vista */
(function(){
  'use strict';
  var finePointer = window.matchMedia('(hover:hover) and (pointer:fine)');

  var souls = [].slice.call(document.querySelectorAll('.soul'));
  souls.forEach(function(el){
    el.addEventListener('click', function(){
      if (finePointer.matches) return;                       // con il mouse si ribalta al passaggio, non al clic
      var on = !el.classList.contains('is-flipped');
      souls.forEach(function(o){ o.classList.remove('is-flipped'); });
      el.classList.toggle('is-flipped', on);
    });
    el.addEventListener('keydown', function(e){
      if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); el.classList.toggle('is-flipped'); }
    });
  });

  var rig = document.getElementById('dentor-rig');
  if (rig){
    if ('IntersectionObserver' in window){
      new IntersectionObserver(function(en){ rig.classList.toggle('is-live', en[0].isIntersecting); }, { threshold: 0.25 }).observe(rig);
    } else { rig.classList.add('is-live'); }
  }
})();

/* index-03: "Lavora con noi", il modulo si apre dal pulsante (e si apre da solo se si arriva dal link #candidati) */
(function(){
  'use strict';
  var btn = document.getElementById('join-toggle'), panel = document.getElementById('join-panel');
  if (!btn || !panel) return;
  var inner = panel.querySelector('.join-panel-in');
  function set(open){
    panel.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open){ inner.removeAttribute('inert'); } else { inner.setAttribute('inert', ''); }
    btn.querySelector('span').textContent = open ? ((window.__i18n||{}).joinClose||'Chiudi il modulo') : ((window.__i18n||{}).joinOpen||'Candidati ora');
  }
  btn.addEventListener('click', function(){
    var open = !panel.classList.contains('is-open');
    set(open);
    if (open){ setTimeout(function(){ var f = panel.querySelector('input'); if (f && !('ontouchstart' in window)) f.focus({ preventScroll: true }); }, 720); }
  });
  if (location.hash === '#candidati'){ set(true); }
})();


/* index-04: Dentor che saluta, video in loop (sequenza di immagini) disegnato su canvas solo quando la sezione e' in vista */
(function(){
  'use strict';
  var rig = document.getElementById('dentor-rig'), cv = rig && rig.querySelector('.dentor-loop');
  if (!cv) return;
  var mobile = window.matchMedia('(max-width: 760px)').matches, dir = 'images/dentor-loop' + (mobile ? '-m' : '');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var m = null, imgs = [], ready = [], N = 0, ctx = null, started = false, live = false, raf = 0, last = 0, played = 0, drawn = -1;
  function draw(i){
    if (!ready[i] || i === drawn) return;
    drawn = i; ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(imgs[i], 0, 0, cv.width, cv.height);
  }
  function tick(t){
    raf = 0; if (!live || !N) return;
    played += last ? (t - last) / 1000 : 0; last = t;
    var i = Math.floor((played % (N / m.fps)) * m.fps) % N;
    draw(i);                                   // se il fotogramma non e' ancora arrivato resta quello precedente
    raf = requestAnimationFrame(tick);
  }
  function play(){ if (live && started && N && !reduce && !raf){ last = 0; raf = requestAnimationFrame(tick); } }
  function start(){
    if (started) return; started = true;
    ((window.__dentinoSeq && window.__dentinoSeq[dir]) ? Promise.resolve(window.__dentinoSeq[dir]) : fetch((window.__base||'') + dir + '/manifest.json').then(function(r){ return r.json(); })).then(function(man){
      m = man; N = m.frames; cv.width = m.w; cv.height = m.h; ctx = cv.getContext('2d');
      var an = m.anchor, aw = an[2] - an[0], ah = an[3] - an[1];
      rig.style.setProperty('--ar', (aw / ah).toFixed(4));
      cv.style.left = ((m.crop[0] - an[0]) / aw * 100) + '%';
      cv.style.top = ((m.crop[1] - an[1]) / ah * 100) + '%';
      cv.style.width = ((m.crop[2] - m.crop[0]) / aw * 100) + '%';
      cv.style.height = ((m.crop[3] - m.crop[1]) / ah * 100) + '%';
      for (var k = 0; k < N; k++){
        (function(k){
          var im = new Image();
          im.onload = function(){ ready[k] = true; if (k === 0) draw(0); };
          im.src = (window.__base||'') + dir + '/f' + ('00' + k).slice(-3) + '.webp';
          imgs[k] = im;
        })(k);
      }
      play();
    }).catch(function(){});
  }
  if ('IntersectionObserver' in window){
    new IntersectionObserver(function(en){ if (en[0].isIntersecting) start(); }, { rootMargin: '700px 0px' }).observe(rig);
    new IntersectionObserver(function(en){ live = en[0].isIntersecting; if (live) play(); }, { threshold: 0.25 }).observe(rig);
  } else { live = true; start(); }
})();

/* index-05: banda dei partner (trascinabile col mouse + scorrimento lento) e anime centrate sul Presidente nel carosello mobile */
(function(){
  'use strict';
  var rail = document.querySelector('.partner-rail');
  if (rail){
    var track = rail.querySelector('.partner-track');
    [].slice.call(track.children).forEach(function(k){ var c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });   // secondo giro: anello continuo
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var pos = 0, drag = false, sx = 0, sl = 0, hover = false, touch = false, live = false, last = 0, touchT = 0;
    function half(){ return track.scrollWidth / 2; }
    function wrap(){ var h = half(); if (!h) return; if (pos >= h){ pos -= h; rail.scrollLeft = pos; } else if (pos <= 0){ pos += h; rail.scrollLeft = pos; } }
    function sync(){ pos = rail.scrollLeft; }
    rail.addEventListener('pointerdown', function(e){
      if (e.pointerType !== 'mouse'){ return; }
      drag = true; sx = e.clientX; sl = rail.scrollLeft; rail.classList.add('is-drag'); try { rail.setPointerCapture(e.pointerId); } catch(_){}
    });
    rail.addEventListener('pointermove', function(e){ if (!drag) return; pos = sl - (e.clientX - sx); rail.scrollLeft = pos; wrap(); });
    ['pointerup', 'pointercancel'].forEach(function(ev){ rail.addEventListener(ev, function(){ drag = false; rail.classList.remove('is-drag'); sync(); }); });
    rail.addEventListener('mouseenter', function(){ hover = true; }); rail.addEventListener('mouseleave', function(){ hover = false; });
    rail.addEventListener('touchstart', function(){ touch = true; clearTimeout(touchT); }, { passive: true });
    rail.addEventListener('touchend', function(){ touchT = setTimeout(function(){ touch = false; sync(); }, 1500); }, { passive: true });
    rail.addEventListener('scroll', function(){ if (drag || touch || hover) { sync(); wrap(); } }, { passive: true });
    function tick(t){
      if (live && !drag && !hover && !touch && !reduce){ pos += Math.min(50, last ? t - last : 16) * 0.035; rail.scrollLeft = pos; wrap(); }
      last = t; requestAnimationFrame(tick);
    }
    function init(){ pos = half() / 2; rail.scrollLeft = pos; requestAnimationFrame(tick); }
    if ('IntersectionObserver' in window){ new IntersectionObserver(function(en){ live = en[0].isIntersecting; }, { threshold: 0.1 }).observe(rail); } else { live = true; }
    if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
  }
  var grid = document.querySelector('.soul-grid'), pl = grid && grid.querySelector('.soul-player');
  if (grid && pl){
    var center = function(){ if (window.matchMedia('(max-width: 1100px)').matches) grid.scrollLeft = pl.offsetLeft - (grid.clientWidth - pl.clientWidth) / 2; };
    window.addEventListener('load', function(){ setTimeout(center, 250); });
  }
})();
