(function(){
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);

  // tornando alla pagina dalla cache del browser (indietro/avanti) si ricarica, cosi' l'apertura e le animazioni ripartono
  window.addEventListener('pageshow', function(e){ if (e.persisted) window.location.reload(); });

  // ---------- menu a tutto schermo (hamburger che diventa X) ----------
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');
  function setMenu(open){
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', open ? 'false' : 'true');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? ((window.__i18n||{}).menuClose||'Chiudi il menu') : ((window.__i18n||{}).menuOpen||'Apri il menu'));
    root.classList.toggle('menu-open', open);
  }
  burger.addEventListener('click', function(){ setMenu(!menu.classList.contains('is-open')); });
  menu.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ setMenu(false); }); });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && menu.classList.contains('is-open')){ setMenu(false); burger.focus(); } });

  // ---------- barra in alto ----------
  var topbar = document.getElementById('topbar');
  var stack = topbar.parentElement;
  if (hasGsap){
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true, limitCallbacks: true });
    ScrollTrigger.create({ trigger: document.body, start: 'top -80', end: function(){ return ScrollTrigger.maxScroll(window) + 4000; }, onToggle: function(s){ topbar.classList.toggle('is-solid', s.isActive); } });
    ScrollTrigger.create({ trigger: '.hero-pin', start: 'top -22%', end: function(){ return ScrollTrigger.maxScroll(window) + 4000; }, onToggle: function(s){ stack.classList.toggle('show-cta', s.isActive); } });
  } else {
    stack.classList.add('show-cta');
    topbar.classList.add('is-solid');
  }
  if (!hasGsap || reduceMotion){ root.classList.add('intro-skip'); root.classList.remove('intro-lock'); }

  // ---------- scene di scroll (sempre attive, in entrata e in uscita) ----------
  if (hasGsap && !reduceMotion){
    root.classList.add('js-scroll');
    var mm = gsap.matchMedia();

    // 0. la citta' stilizzata: tre livelli di palazzi disegnati una volta sola su canvas (nitidi, con finestre accese).
    //    Scorrendo si ingrandiscono a velocita' diverse e si entra nella citta' (vedi la timeline della hero).
    function buildCity(){
      var stage = document.querySelector('.scene'); if (!stage) return;
      var W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
      var dpr = 1;   // i palazzi sono sagome morbide: 1x basta e pesa 4 volte meno sulla scheda video
      var seed = 7;
      function rnd(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
      function between(a, b){ return a + rnd() * (b - a); }
      var lights = ['255,196,140', '255,120,96', '255,150,120', '255,226,200'];
      function tower(ctx, x, w, top, bottom, o){
        var g = ctx.createLinearGradient(0, top, 0, bottom);
        g.addColorStop(0, o.c1); g.addColorStop(1, o.c2);
        ctx.fillStyle = g; ctx.fillRect(x, top, w, bottom - top);
        // luce di bordo in alto e sul lato sinistro
        ctx.fillStyle = 'rgba(255,92,72,' + o.rim + ')'; ctx.fillRect(x, top, w, Math.max(1.2, o.ww * 0.28));
        ctx.fillStyle = 'rgba(255,92,72,' + (o.rim * 0.35) + ')'; ctx.fillRect(x, top, Math.max(1, o.ww * 0.2), bottom - top);
        // antenna o guglia
        if (o.spire && rnd() < o.spire){ ctx.fillStyle = o.c1; var sw = Math.max(2, w * 0.05), sh = between(0.04, 0.1) * H; ctx.fillRect(x + w * between(0.3, 0.6), top - sh, sw, sh); }
        // finestre
        var ww = o.ww, wh = o.wh, gx = o.gx, gy = o.gy;
        var cols = Math.floor((w - gx) / (ww + gx)), rows = Math.floor((bottom - top - gy) / (wh + gy));
        var ox = x + (w - (cols * (ww + gx) - gx)) / 2;
        for (var r = 0; r < rows; r++){
          for (var c = 0; c < cols; c++){
            if (rnd() > o.lit) continue;
            ctx.fillStyle = 'rgba(' + lights[(rnd() * lights.length) | 0] + ',' + between(o.a0, o.a1).toFixed(2) + ')';
            ctx.fillRect(ox + c * (ww + gx), top + gy + r * (wh + gy), ww, wh);
          }
        }
      }
      function layer(sel, draw){
        var cv = document.querySelector(sel); if (!cv) return;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H); draw(ctx);
      }
      var u = W / 1440;   // unita' di misura proporzionale alla larghezza
      // livello 1: palazzi lontani e medi su tutta la larghezza, bassi
      layer('.city-1', function(ctx){
        var x = -20 * u;
        while (x < W + 20 * u){
          var w = between(52, 112) * u, top = H * (1 - between(0.16, 0.36));
          tower(ctx, x, w, top, H + 4, { c1: 'rgb(30,7,12)', c2: 'rgb(10,2,5)', rim: 0.5, ww: 3.6 * u, wh: 5.4 * u, gx: 5 * u, gy: 7 * u, lit: 0.2, a0: 0.3, a1: 0.7, spire: 0.25 });
          x += w + between(0, 6) * u;
        }
      });
      // livello 2: palazzi vicini ai due lati, il centro resta libero (la via)
      layer('.city-2', function(ctx){
        function side(x0, x1){
          var x = x0;
          while (x < x1){
            var w = between(70, 130) * u, top = H * (1 - between(0.5, 0.92));
            tower(ctx, x, w, top, H + 4, { c1: 'rgb(20,4,9)', c2: 'rgb(5,1,3)', rim: 0.6, ww: 6 * u, wh: 9 * u, gx: 9 * u, gy: 12 * u, lit: 0.26, a0: 0.3, a1: 0.75, spire: 0.15 });
            x += w + between(0, 8) * u;
          }
        }
        side(-30 * u, 0.15 * W); side(0.86 * W, W + 30 * u);
      });
      // livello 3: lastre altissime a ridosso della camera, solo ai bordi
      layer('.city-3', function(ctx){
        tower(ctx, -40 * u, 0.1 * W, H * 0.02, H + 4, { c1: 'rgb(12,2,6)', c2: 'rgb(3,0,1)', rim: 0.45, ww: 11 * u, wh: 16 * u, gx: 16 * u, gy: 22 * u, lit: 0.18, a0: 0.25, a1: 0.6, spire: 0 });
        tower(ctx, 0.92 * W, 0.12 * W, H * 0.08, H + 4, { c1: 'rgb(12,2,6)', c2: 'rgb(3,0,1)', rim: 0.45, ww: 11 * u, wh: 16 * u, gx: 16 * u, gy: 22 * u, lit: 0.18, a0: 0.25, a1: 0.6, spire: 0 });
      });
    }
    // la "A" della hero: disegnata una volta su canvas (come i palazzi), cosi' lo zoom e' solo un ingrandimento della scheda video
    function buildHeroA(){
      var box = document.querySelector('.hero-a'), cv = box && box.querySelector('canvas'); if (!cv) return;
      var cs = getComputedStyle(document.documentElement);
      function rgb(v){ v = (v || '').trim(); var m = /^#([0-9a-f]{6})$/i.exec(v); if (!m) return [255, 80, 70]; var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
      function col(name, a){ var c = rgb(cs.getPropertyValue(name)); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
      var w = Math.round(cv.clientWidth || 1200), h = Math.round(cv.clientHeight || 1000); if (!w || !h) return;
      var cw = Math.min(3200, Math.round(w * Math.min(window.devicePixelRatio || 1, 2))), ch = Math.round(cw * h / w);   // nitida a riposo, con tetto: poi e' solo una texture da ingrandire
      cv.width = cw; cv.height = ch;
      var ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cw, ch);
      var u = (cw / 1.12) / 480, ox = (cw - cw / 1.12) / 2, oy = (ch - (ch / 1.12)) / 2;
      ctx.setTransform(u, 0, 0, u, ox - 764 * u, oy - 184 * u);
      var path = new Path2D('M879.49 579.47 774.02 579.47 991.33 193.79 1065.55 193.79 1235.48 506.3 967.89 506.3 1006.95 439.89 1100.71 439.89 1025.02 311.95Z');
      var st = ctx.createLinearGradient(774, 470, 1235, 300);
      st.addColorStop(0, col('--t-soft', 1)); st.addColorStop(0.4, col('--t-hot', 1)); st.addColorStop(0.75, col('--t-main', 1)); st.addColorStop(1, '#9a1f5d');
      var fl = ctx.createLinearGradient(800, 200, 1235, 560);
      fl.addColorStop(0, col('--t-mid', 0.78)); fl.addColorStop(0.5, col('--t-deep', 0.55)); fl.addColorStop(1, col('--t-plum', 0.55));
      ctx.lineJoin = 'round';
      ctx.fillStyle = fl; ctx.fill(path);
      ctx.strokeStyle = st; ctx.globalAlpha = 0.18; ctx.lineWidth = 14; ctx.stroke(path);
      ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.stroke(path);
    }
    buildCity();
    buildHeroA();
    var cityW = window.innerWidth, cityT;
    window.addEventListener('resize', function(){
      clearTimeout(cityT);
      cityT = setTimeout(function(){ if (Math.abs(window.innerWidth - cityW) > 40){ cityW = window.innerWidth; buildCity(); buildHeroA(); } }, 250);
    });

    // 1. hero: la scena di Milano e' subito visibile. Scorrendo: il dentino sorvola
    //    e cresce sfumando, i testi escono dai due lati e la scena si fonde con la pagina.
    var heroIn = [];   // ingressi della hero: partono quando l'apertura (la A) si libera
    mm.add('(min-width: 1px)', function(){
      root.classList.add('js-hero');

      // ingresso all'apertura: lavora su elementi INTERNI, diversi da quelli guidati dallo scroll
      heroIn.push(gsap.from('.h1-l1 .in', { x: '-40vw', opacity: 0, duration: 1.1, ease: 'power3.out', paused: true }));
      heroIn.push(gsap.from('.h1-l2 .in', { x: '40vw', opacity: 0, duration: 1.1, delay: 0.12, ease: 'power3.out', paused: true }));
      heroIn.push(gsap.from('.scene .lead .in, .hero-cta > *', { y: 30, opacity: 0, duration: 0.9, stagger: 0.1, delay: 0.45, ease: 'power3.out', paused: true }));
      heroIn.push(gsap.from('.mascot-fly', { x: '46vw', y: '-18vh', rotate: 16, opacity: 0, duration: 1.7, delay: 0.3, ease: 'power3.out', paused: true }));
      heroIn.push(gsap.from('.scene-bg', { scale: 1.12, duration: 2.2, ease: 'power2.out', paused: true }));
      heroIn.push(gsap.from('.hero-a canvas', { scale: 0.82, opacity: 0, duration: 1.8, delay: 0.1, ease: 'power3.out', paused: true }));
      heroIn.push(gsap.from('.hero-a-glow', { opacity: 0, duration: 2.4, delay: 0.2, ease: 'power2.out', paused: true }));

      // sequenza guidata dallo scroll: ogni passaggio ha valori di partenza e di arrivo espliciti,
      // cosi' tornando in cima la hero si ricompone sempre uguale
      // fattore di sovra-disegno della A (letto dal CSS): disegnata KA volte piu' grande e ridotta, per restare nitida nello zoom
      var heroAEl = document.querySelector('.hero-a'), KA = heroAEl ? (parseFloat(getComputedStyle(heroAEl).getPropertyValue('--k')) || 1) : 1;
      // ---- mascotte: sequenza di immagini (ricavata da un video) disegnata su canvas, un fotogramma per ogni passo di scroll ----
      var seqCanvas = document.querySelector('.mascot-seq'), seq = { f: 0 }, seqImgs = [], seqLoaded = [], seqN = 0, seqDrawn = -1, seqCtx = null;
      function seqDraw(force){
        if (!seqN || !seqCtx) return;
        var i = Math.max(0, Math.min(seqN - 1, Math.round(seq.f * (seqN - 1)))), j = i;
        while (j >= 0 && !seqLoaded[j]) j--;                       // fotogramma caricato piu' vicino (prima), poi dopo
        if (j < 0){ j = i; while (j < seqN && !seqLoaded[j]) j++; if (j >= seqN) return; }
        if (!force && j === seqDrawn) return;
        seqDrawn = j;
        seqCtx.clearRect(0, 0, seqCanvas.width, seqCanvas.height);
        seqCtx.drawImage(seqImgs[j], 0, 0, seqCanvas.width, seqCanvas.height);
      }
      if (seqCanvas){
        var mobileSeq = window.matchMedia('(max-width: 760px)').matches, dir = 'images/dentino-seq' + (mobileSeq ? '-m' : '');
        ((window.__dentinoSeq && window.__dentinoSeq[dir]) ? Promise.resolve(window.__dentinoSeq[dir]) : fetch((window.__base||'') + dir + '/manifest.json').then(function(r){ return r.json(); })).then(function(m){
          seqN = m.frames; seqCanvas.width = m.w; seqCanvas.height = m.h; seqCtx = seqCanvas.getContext('2d');
          // posizione: il rettangolo del dentino nel primo fotogramma coincide con il riquadro .mascot-fly
          var an = m.anchor, aw = an[2] - an[0], ah = an[3] - an[1], fly = document.querySelector('.mascot-fly');
          fly.style.setProperty('--ar', (aw / ah).toFixed(4));
          seqCanvas.style.left = ((m.crop[0] - an[0]) / aw * 100) + '%';
          seqCanvas.style.top = ((m.crop[1] - an[1]) / ah * 100) + '%';
          seqCanvas.style.width = ((m.crop[2] - m.crop[0]) / aw * 100) + '%';
          seqCanvas.style.height = ((m.crop[3] - m.crop[1]) / ah * 100) + '%';
          // caricamento a gradini (0, ogni 8, ogni 4, ogni 2, tutti): lo scroll funziona subito, poi diventa piu' fluido
          var order = [], seen = {};
          [8, 4, 2, 1].forEach(function(st){ for (var k = 0; k < seqN; k += st){ if (!seen[k]){ seen[k] = 1; order.push(k); } } });
          order.forEach(function(k){
            var im = new Image();
            im.onload = function(){ seqLoaded[k] = true; seqDraw(true); };
            im.src = (window.__base||'') + dir + '/f' + ('00' + k).slice(-3) + '.webp';
            seqImgs[k] = im;
          });
        }).catch(function(){});
      }
      var tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: '.hero-pin', start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true }
      });
      tl.fromTo('.scene-art', { scale: 1 }, { scale: 1.4, duration: 0.9, ease: 'power1.in' }, 0)
        // la citta' a livelli: i piu' vicini si ingrandiscono di piu' e sfumano alla fine, come se ci passassi in mezzo
        // la "A" del brand: cresce fino a riempire lo schermo (l'origine e' il suo vuoto centrale); disegnata 2x e ridotta, per restare nitida
        .fromTo('.hero-a', { scale: 1 / KA, opacity: 1 }, { scale: 9 / KA, duration: 0.74, ease: 'power2.in' }, 0.04)
        .fromTo('.hero-a-glow', { opacity: 1 }, { opacity: 0, duration: 0.2, ease: 'none', immediateRender: false }, 0.02)
        .fromTo('.hero-a', { opacity: 1 }, { opacity: 0, duration: 0.16, ease: 'none', immediateRender: false }, 0.62)
        .fromTo('.city-1', { scale: 1 }, { scale: 1.7, duration: 0.88, ease: 'power1.in' }, 0)
        .fromTo('.city-2', { scale: 1 }, { scale: 2.8, duration: 0.88, ease: 'power2.in' }, 0)
        .fromTo('.city-3', { scale: 1 }, { scale: 4.8, duration: 0.88, ease: 'power2.in' }, 0)
        .fromTo('.city-3', { opacity: 1 }, { opacity: 0, duration: 0.22, ease: 'none', immediateRender: false }, 0.62)
        .fromTo('.city-2', { opacity: 1 }, { opacity: 0, duration: 0.18, ease: 'none', immediateRender: false }, 0.74)
        .fromTo('.city-1', { opacity: 1 }, { opacity: 0, duration: 0.14, ease: 'none', immediateRender: false }, 0.8)
        .fromTo(seq, { f: 0 }, { f: 1, duration: 0.5, ease: 'none', onUpdate: function(){ seqDraw(); } }, 0.02)
        .fromTo('.mascot-scrub', { x: 0, opacity: 1 }, { x: '-34vw', duration: 0.5, ease: 'power1.in' }, 0.28)
        .fromTo('.mascot-scrub', { opacity: 1 }, { opacity: 0, duration: 0.2, ease: 'power1.in' }, 0.58)
        .fromTo('.scene .lead, .hero-cta', { y: 0, opacity: 1 }, { y: -30, opacity: 0, duration: 0.22 }, 0.5)
        .fromTo('.h1-l1', { x: 0, opacity: 1 }, { x: '-46vw', opacity: 0, duration: 0.32 }, 0.58)
        .fromTo('.h1-l2', { x: 0, opacity: 1 }, { x: '46vw', opacity: 0, duration: 0.32 }, 0.62)
        .fromTo('.scene-dim', { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.8);
      // rete di sicurezza: quando lo scroll si ferma la hero viene riallineata alla posizione reale,
      // cosi' tornando in cima si ricompone sempre (anche se l'animazione era stata interrotta a meta')
      var heroST = tl.scrollTrigger;
      function syncHero(){ tl.progress(heroST.progress); }
      ScrollTrigger.addEventListener('refresh', syncHero);
      ScrollTrigger.refresh();
      return function(){ ScrollTrigger.removeEventListener('refresh', syncHero); root.classList.remove('js-hero'); };
    });

    // 1b. apertura: la A si disegna al neon, si riempie di rosso, si ingrandisce e lascia vedere la hero
    var intro = document.getElementById('intro');
    var introDone = false;
    function playHero(){ heroIn.forEach(function(t){ t.play(); }); }
    function endIntro(){
      if (introDone) return; introDone = true;
      root.classList.add('intro-skip'); root.classList.remove('intro-lock');
      if (intro) intro.style.display = 'none';
    }
    if (intro){
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      var iSvg = intro.querySelector('.intro-a'), iStroke = intro.querySelectorAll('.ia-stroke'), iFill = intro.querySelector('.ia-fill'), iGlow = intro.querySelector('.intro-glow');
      gsap.set(iStroke, { strokeDasharray: 100, strokeDashoffset: 100 });
      gsap.set(iFill, { opacity: 0 });
      var iSlogan = intro.querySelector('.intro-slogan');
      gsap.set(iSlogan, { opacity: 0, y: 8 });
      // la A e' disegnata 3 volte piu' grande e mostrata ridotta: durante lo zoom il browser la ingrandisce
      // partendo da una trama ad alta risoluzione (livello dedicato = fluido, e senza sgranare)
      var KI = 3, bI = iSvg.getBoundingClientRect(), wI = bI.width, hI = bI.height;
      gsap.set(iSvg, { transformOrigin: '47% 68%', scale: 1 / KI, x: (1 - 1 / KI) * 0.03 * wI, y: -(1 - 1 / KI) * 0.18 * hI });
      // le immagini della hero vengono decodificate ora, dietro l'apertura, cosi' lo zoom non si ferma a caricarle
      document.querySelectorAll('.scene-bg, .scene-mascot').forEach(function(im){ if (im.decode) im.decode().catch(function(){}); });
      clearTimeout(window.__ti);   // il rimedio dell'head serve solo se GSAP non si carica
      var itl = gsap.timeline({ onComplete: endIntro });
      window.__introTl = itl;
      itl.to(iStroke, { strokeDashoffset: 0, duration: 2.3, ease: 'power2.inOut' }, 0.35)
         .to(iFill, { opacity: 1, duration: 1.3, ease: 'power1.inOut' }, 2.6)
         .to(iGlow, { opacity: 1, duration: 1.3, ease: 'power1.inOut' }, 2.5)
         .to(iSlogan, { opacity: 1, y: 0, duration: 1.2, ease: 'power2.out' }, 2.6)
         .to(iSlogan, { opacity: 0, letterSpacing: '0.62em', duration: 0.9, ease: 'power1.in' }, 3.85)
         .call(function(){ ScrollTrigger.refresh(); }, null, 1.2)
         .to(iSvg, { scale: 16 / KI, duration: 1.6, ease: 'power2.in' }, 3.85)
         .to(intro.querySelectorAll('.ia-halo'), { opacity: 0, duration: 0.5, ease: 'power1.out' }, 3.85)
         .to(iGlow, { scale: 4, opacity: 0, duration: 1.4, ease: 'power1.in' }, 3.85)
         .to(intro, { backgroundColor: 'rgba(0,0,0,0)', duration: 0.8, ease: 'power1.in' }, 4.6)
         .add(playHero, 5.35)
         .to(intro, { opacity: 0, duration: 0.3 }, 5.6);
      // un tocco per saltare l'apertura
      intro.addEventListener('click', function(){ itl.progress(1); playHero(); });
      // rete di sicurezza: se per qualunque motivo l'apertura si blocca, dopo 9 secondi si apre comunque la hero
      setTimeout(function(){ if (!introDone){ itl.progress(1); playHero(); } }, 9000);
    } else {
      playHero();
    }

    // 1c-bis. manifesto: ogni lettera e' un elemento a parte; il peso sale dalla prima (sottile) all'ultima (pesante)
    document.querySelectorAll('.mf-word').forEach(function(w){
      var txt = w.textContent; w.setAttribute('aria-label', txt); w.textContent = '';
      txt.split('').forEach(function(ch){
        if (ch === ' '){ w.appendChild(document.createTextNode(' ')); return; }
        var sp = document.createElement('span'); sp.className = 'ch'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = ch; w.appendChild(sp);
      });
    });
    function weightWave(tl, word, at, span){
      var chars = word.querySelectorAll('.ch'), n = chars.length, steps = [200, 400, 500, 600, 700, 800];
      chars.forEach(function(c, k){ tl.set(c, { fontWeight: steps[Math.round(k / Math.max(1, n - 1) * 5)] }, at + span * k / n); });
    }

    // 1c. manifesto: un'unica animazione con le tre frasi. Entrano una dopo l'altra e restano visibili insieme, al centro dello schermo
    mm.add('(min-width: 761px)', function(){
      var words = gsap.utils.toArray('.mf-word');
      var t = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.manifesto', start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } });
      words.forEach(function(w, i){
        var from = i % 2 ? 12 : -12, at = i * 0.8;
        t.fromTo(w, { opacity: 0, x: from + 'vw' }, { opacity: 1, x: 0, duration: 0.55, ease: 'power2.out' }, at);
        weightWave(t, w, at + 0.1, 0.5);
      });
      t.to({}, { duration: 0.9 });
    });
    mm.add('(max-width: 760px)', function(){
      var words = gsap.utils.toArray('.mf-word');
      var t = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.manifesto', start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } });
      words.forEach(function(w, i){
        t.fromTo(w, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' }, i * 0.9);
        weightWave(t, w, i * 0.9 + 0.1, 0.5);
      });
      t.to({}, { duration: 0.7 });
    });

    // 2. motore di scroll: ogni blocco entra (dai lati o dal basso) e sfuma man mano che esce dal bordo alto
    var items = [];
    function collect(){
      items = [].slice.call(document.querySelectorAll('[data-from], .reveal, [data-fade]')).map(function(el){
        return { el: el, from: el.getAttribute('data-from') || (el.hasAttribute('data-fade') ? 'none' : 'bottom'), lead: parseFloat(el.getAttribute('data-lead')) || 0, top: 0, h: 0 };
      });
    }
    function docTop(el){ var t = 0; while (el){ t += el.offsetTop; el = el.offsetParent; } return t; }
    function measure(){ items.forEach(function(it){ it.top = docTop(it.el); it.h = it.el.offsetHeight; }); }
    function clamp(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }
    function easeOut(t){ return 1 - Math.pow(1 - t, 3); }
    function render(y){
      var vh = window.innerHeight, wide = window.innerWidth > 980;
      for (var i = 0; i < items.length; i++){
        var it = items[i];
        var relTop = it.top - y, relBottom = relTop + it.h;
        // blocchi lontani dalla finestra: stato finale scritto una volta e poi saltati (meno lavoro a ogni scroll)
        if (relTop > vh * 1.6 || relBottom < -vh * 0.6){
          if (!it.off){ it.el.style.opacity = '0'; it.off = true; }
          continue;
        }
        it.off = false;
        var pIn = clamp((vh * (0.94 + it.lead) - relTop) / (vh * 0.4));            // entrata: dal basso della finestra
        var pOut = clamp((vh * 0.34 - relBottom) / (vh * 0.34));       // uscita: quando il bordo basso si avvicina al top
        var e = easeOut(pIn);
        var x = 0, yy = 0;
        if (it.from === 'left' && wide) x = -(1 - e) * 14;
        else if (it.from === 'right' && wide) x = (1 - e) * 14;
        else if (it.from !== 'none') yy = (1 - e) * (it.from === 'bottom' ? 70 : 56);
        yy -= pOut * 34;
        it.el.style.opacity = (e * (1 - pOut)).toFixed(3);
        it.el.style.transform = (x || yy) ? 'translate3d(' + x.toFixed(2) + 'vw,' + yy.toFixed(1) + 'px,0)' : 'none';
      }
    }
    collect();
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: function(self){ render(self.scroll()); } });
    ScrollTrigger.addEventListener('refresh', function(){ measure(); render(window.scrollY); });
    measure(); render(window.scrollY);

    // 3a. vetrina dei cubi (desktop): 7 scene fissate a schermo; il cubo grande ruota da una faccia all'altra
    mm.add('(min-width: 981px)', function(){
      var show = document.querySelector('.cubeshow'); if (!show) return;
      var faces = gsap.utils.toArray('.cs-face'), items = gsap.utils.toArray('.cs-item'), dots = gsap.utils.toArray('.cs-dot'), N = faces.length, T = N - 0.3;
      gsap.set(faces, { opacity: 0, rotateY: 90 }); gsap.set(items, { opacity: 0, y: 34 });
      gsap.set(faces[0], { opacity: 1, rotateY: 0 }); gsap.set(items[0], { opacity: 1, y: 0 });
      function setActive(i){ dots.forEach(function(d, k){ d.classList.toggle('on', k === i); }); }
      setActive(0);
      var tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: show, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true,
          onUpdate: function(self){ setActive(Math.min(N - 1, Math.floor(self.progress * T + 0.2))); } }
      });
      for (var i = 0; i < N - 1; i++){
        var at = i + 0.6, first = i === 0;
        tl.fromTo(faces[i], { rotateY: 0, opacity: 1 }, { rotateY: -90, opacity: 0, duration: 0.2, ease: 'power1.in', immediateRender: first }, at)
          .fromTo(items[i], { opacity: 1, y: 0 }, { opacity: 0, y: -34, duration: 0.2, immediateRender: first }, at)
          .fromTo(faces[i + 1], { rotateY: 90, opacity: 0 }, { rotateY: 0, opacity: 1, duration: 0.24, ease: 'power1.out' }, at + 0.2)
          .fromTo(items[i + 1], { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: 0.24 }, at + 0.22);
      }
      tl.to({}, { duration: Math.max(0, T - tl.duration()) });
      dots.forEach(function(d, k){
        d.addEventListener('click', function(){ var st = tl.scrollTrigger; window.scrollTo({ top: st.start + (st.end - st.start) * ((k + 0.28) / T), behavior: 'smooth' }); });
      });
    });

    // 3b. brand: le schede arrivano da sinistra a scorrimento, prima l'ultima, poi la centrale, poi la prima.
    //     Partono tutte dalla stessa distanza (come un treno) e sfumano mentre entrano: nessuna passa sotto un'altra
    mm.add('(min-width: 981px)', function(){
      var cards = gsap.utils.toArray('.brand-card');
      var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.brand-track', start: 'top 94%', end: 'top 58%', scrub: 0.5, invalidateOnRefresh: true } });
      function startX(){
        var far = 0;
        cards.forEach(function(c){ var r = c.getBoundingClientRect(); far = Math.max(far, r.right - (gsap.getProperty(c, 'x') || 0)); });
        return -far - 40;
      }
      cards.slice().reverse().forEach(function(card, i){
        var at = i * 0.75;
        tl.fromTo(card, { x: startX }, { x: 0, duration: 1.2, ease: 'power2.out' }, at)
          .fromTo(card, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: 'power1.in', immediateRender: true }, at);
      });
    });

    // 4. profondita
    document.querySelectorAll('[data-parallax]').forEach(function(mark){
      gsap.fromTo(mark, { yPercent: -14, rotate: -3 }, { yPercent: 14, rotate: 3, ease: 'none', scrollTrigger: { trigger: mark.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
    });
    gsap.fromTo('.eco-cover-bg', { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1, ease: 'none', scrollTrigger: { trigger: '.eco-cover', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    gsap.fromTo('.contact-bg', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    gsap.fromTo('.stat-map', { scale: 1.25, opacity: 0.05 }, { scale: 1, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.stat-stage', start: 'top 95%', end: 'bottom 40%', scrub: 0.6 } });

    // 5. contatori: ripartono ogni volta che il numero rientra in vista
    document.querySelectorAll('[data-count]').forEach(function(el){
      var target = parseInt(el.getAttribute('data-count'), 10);
      var obj = { v: 0 }, tween = null;
      function run(){ if (tween) tween.kill(); obj.v = 0; tween = gsap.to(obj, { v: target, duration: 1.8, ease: 'power3.out', onUpdate: function(){ el.textContent = Math.round(obj.v); } }); }
      function reset(){ if (tween) tween.kill(); obj.v = 0; el.textContent = '0'; }
      el.textContent = '0';
      ScrollTrigger.create({ trigger: el, start: 'top 88%', end: 'bottom 12%', onEnter: run, onEnterBack: run, onLeave: reset, onLeaveBack: reset });
    });

    window.addEventListener('load', function(){ ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ ScrollTrigger.refresh(); });
  }

  // ---------- caroselli (mobile): puntini che seguono lo scorrimento orizzontale ----------
  document.querySelectorAll('.brand-track, .cubes, .stat-row, .podium').forEach(function(c){
    var n = c.children.length; if (n < 2) return;
    var d = document.createElement('div'); d.className = 'h-dots'; d.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) d.appendChild(document.createElement('i'));
    c.parentNode.insertBefore(d, c.nextSibling);
    var dots = d.children, raf = 0;
    function update(){
      raf = 0;
      var kids = c.children, cl = c.getBoundingClientRect().left + (parseFloat(getComputedStyle(c).paddingLeft) || 0), best = 0, bd = 1e9;
      for (var k = 0; k < kids.length; k++){ var dd = Math.abs(kids[k].getBoundingClientRect().left - cl); if (dd < bd){ bd = dd; best = k; } }
      if (c.scrollLeft + c.clientWidth >= c.scrollWidth - 4) best = kids.length - 1;
      for (var j = 0; j < dots.length; j++) dots[j].classList.toggle('on', j === best);
    }
    c.addEventListener('scroll', function(){ if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    update();
  });

  // ---------- invio dei moduli: FormSubmit (formsubmit.co) inoltra le richieste via email a info@titaniumgroupsrl.com.
  // Al primo invio FormSubmit manda a quell'indirizzo una mail di attivazione: finché non viene confermata, le richieste non arrivano.
  var FORM_ENDPOINT = 'https://formsubmit.co/ajax/info@titaniumgroupsrl.com';
  function sendForm(f, subject, errEl, done){
    var btn = f.querySelector('[type=submit]'), label = btn.querySelector('span');
    if (!errEl.dataset.msg) errEl.dataset.msg = errEl.textContent;
    var data = new FormData(f);
    if (data.get('_honey')) return;
    data.append('_subject', subject);
    data.append('_template', 'table');
    data.append('_captcha', 'false');
    btn.disabled = true; var old = label.textContent; label.textContent = (window.__i18n||{}).sending||'Invio in corso…';
    fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { 'Accept': 'application/json' } })
      .then(function(r){ return r.json().then(function(j){ if (!r.ok || String(j.success) === 'false') throw new Error(j.message || r.status); }); })
      .then(done)
      .catch(function(){
        errEl.textContent = (window.__i18n||{}).sendError||'Non siamo riusciti a inviare la richiesta. Riprova tra poco oppure scrivici a info@titaniumgroupsrl.com.';
        errEl.hidden = false;
      })
      .then(function(){ btn.disabled = false; label.textContent = old; });
  }

  // ---------- richiesta informazioni ----------
  var form = document.getElementById('lead-form');
  var success = document.getElementById('form-success');
  var errorBox = document.getElementById('form-error');
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var invalid = [];
    form.querySelectorAll('[required]').forEach(function(f){
      var ok = f.type === 'checkbox' ? f.checked : f.checkValidity() && f.value.trim() !== '';
      f.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok) invalid.push(f);
    });
    if (invalid.length){ errorBox.textContent = errorBox.dataset.msg || errorBox.textContent; errorBox.hidden = false; invalid[0].focus(); return; }
    errorBox.hidden = true;
    sendForm(form, (window.__i18n||{}).leadSubject||'Nuova richiesta informazioni dal sito Titanium Group', errorBox, function(){
      form.hidden = true;
      success.hidden = false;
      success.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    });
  });
  form.addEventListener('input', function(e){
    if (e.target.getAttribute('aria-invalid') === 'true') e.target.setAttribute('aria-invalid', 'false');
  });

  // ---------- lavora con noi (con allegato) ----------
  var jform = document.getElementById('join-form');
  if (jform){
    var jsuccess = document.getElementById('join-success'), jerror = document.getElementById('join-error');
    var jfile = document.getElementById('j-file'), jname = document.getElementById('j-file-name'), jdrop = jname.parentNode;
    var jdefault = jname.textContent, MAXMB = 10;
    jfile.addEventListener('change', function(){
      var f = jfile.files[0]; jdrop.classList.remove('bad', 'has-file');
      if (!f){ jname.textContent = jdefault; return; }
      if (f.size > MAXMB * 1024 * 1024){ jfile.value = ''; jname.textContent = (window.__i18n||{}).fileTooBig ? (window.__i18n||{}).fileTooBig.replace('%s', MAXMB) : 'Il file supera i ' + MAXMB + ' MB: scegline uno più leggero'; jdrop.classList.add('bad'); return; }
      jname.textContent = f.name; jdrop.classList.add('has-file');
    });
    jform.addEventListener('submit', function(e){
      e.preventDefault();
      var invalid = [];
      jform.querySelectorAll('[required]').forEach(function(f){
        var ok = f.type === 'checkbox' ? f.checked : f.checkValidity() && f.value.trim() !== '';
        f.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok) invalid.push(f);
      });
      if (invalid.length){ jerror.textContent = jerror.dataset.msg || jerror.textContent; jerror.hidden = false; invalid[0].focus(); return; }
      jerror.hidden = true;
      sendForm(jform, (window.__i18n||{}).joinSubject||'Nuova candidatura dal sito Titanium Group', jerror, function(){
        jform.hidden = true; jsuccess.hidden = false;
        jsuccess.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      });
    });
    jform.addEventListener('input', function(e){
      if (e.target.getAttribute('aria-invalid') === 'true') e.target.setAttribute('aria-invalid', 'false');
    });
  }
})();
