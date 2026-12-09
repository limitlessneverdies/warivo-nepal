(function(){
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const rs = n => 'Rs ' + Math.round(n).toLocaleString('en-IN');

  /* ---------- Official model data (warivoelectric.com) ---------- */
  const MODELS = [
    { id:'crx', name:'CRX', cls:'High speed',
      hero:'High-speed electric scooter · up to 120 km per charge',
      sub:'1500 W hub motor, 830 mm cushioned seat and the biggest boot in the range',
      specs:[['120 km','Range, up to'],['55 km/h','Top speed'],['1500 W','Motor']],
      colours:[['Raven Black','#1A1A1C'],['Oxford Blue','#22355E'],['Winter White','#F2F2EE'],['Luxe Grey','#8A8D91'],['Poppy Red','#C4202B']] },
    { id:'aero', name:'Aero', cls:'High speed',
      hero:'Light, intuitive and quietly powerful',
      sub:'60 V power with a bright LED headlamp and DRL',
      specs:[['120 km','Range, up to'],['8.59 s','0 to 40 km/h'],['500 W','Motor']],
      colours:[['Fusion Black & White','linear-gradient(135deg,#141414 50%,#F2F2EE 50%)'],['Military Green','#4B5A3C'],['Navy Blue','#1F2D4F'],['Graphite Grey','#4A4D52']] },
    { id:'nova-s', name:'Nova-S', cls:'City',
      hero:'Effortless elegance, practical luxury',
      sub:'Smart Bluetooth connectivity, three riding modes, 3-year warranty',
      specs:[['60 km','Real-world range'],['25 km/h','Top speed'],['3','Riding modes']],
      colours:[['Celestial Aqua','#8FD3D1'],['Vintage Blush','#E7B9B5'],['Deep Space Blue','#1E2A4A'],['Sage Whisper','#A9B8A0'],['Chrome Black','#1B1C1E']] }
  ];
  const M = Object.fromEntries(MODELS.map(m => [m.id, m]));

  /* ---------- Photo store: dropped photos persist in this browser ---------- */
  const mem = {};
  const getImg = k => mem[k] || (()=>{ try{ return localStorage.getItem('wv-img-'+k); }catch(e){ return null; } })() || ((window.IMAGES||{})[k] ? (/^https?:/.test(IMAGES[k]) ? IMAGES[k] : 'images/'+IMAGES[k]) : null);
  const setImg = (k, url) => { mem[k] = url; try{ localStorage.setItem('wv-img-'+k, url); }catch(e){} };
  function render(photo){
    const keys = photo.dataset.keys.split(',');
    let src = null; for(const k of keys){ src = getImg(k); if(src) break; }
    const panel = photo.closest('.slide') || photo.closest('.panel');
    panel.classList.toggle('empty', !src);
    const cover = !!src && /^https?:/.test(src);
    photo.classList.toggle('cover', cover);
    panel.classList.toggle('dark', cover);
    const old = $('img', photo);
    if(!src){ if(old) old.remove(); return; }
    if(old && old.dataset.src === src) return;
    const img = new Image(); img.alt = photo.dataset.alt || ''; img.dataset.src = src; img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => { if(old) old.remove(); requestAnimationFrame(() => img.classList.add('ok')); };
    const isPex = /images\.pexels\.com/.test(src);
    const small = isPex ? src.split('?')[0] + '?auto=compress&cs=tinysrgb&w=2000' : src;
    img.onerror = () => { if(img.src !== src){ img.src = src; } else { img.remove(); photo.classList.remove('cover'); panel.classList.remove('dark'); panel.classList.add('empty'); } };
    img.src = small; photo.appendChild(img);
  }
  function readFile(file, cb){
    if(!file || !file.type.startsWith('image/')) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const max = 1800, s = Math.min(1, max / Math.max(im.width, im.height));
        const c = document.createElement('canvas'); c.width = Math.round(im.width*s); c.height = Math.round(im.height*s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        let url = c.toDataURL('image/webp', .86);
        if(!url.startsWith('data:image/webp')) url = c.toDataURL('image/png');
        cb(url);
      };
      im.src = r.result;
    };
    r.readAsDataURL(file);
  }
  function attachDrop(panel, targetPhoto){
    return; /* photo upload UI removed */
    const ov = document.createElement('div'); ov.className = 'drop-ov'; ov.textContent = 'Drop photo to place it';
    const add = document.createElement('label'); add.className = 'add'; add.innerHTML = '<input type="file" accept="image/*">＋ Add photo';
    panel.append(ov, add);
    const place = file => readFile(file, url => {
      const p = targetPhoto(); const keys = p.dataset.keys.split(',');
      setImg(keys[0], url);
      keys.slice(1).forEach(k => { if(!getImg(k)) setImg(k, url); });
      $$('.photo[data-keys]').forEach(render);
    });
    $('input', add).onchange = e => place(e.target.files[0]);
    let n = 0;
    panel.addEventListener('dragenter', e => { e.preventDefault(); n++; panel.classList.add('drag'); });
    panel.addEventListener('dragleave', () => { if(--n <= 0){ n = 0; panel.classList.remove('drag'); } });
    panel.addEventListener('dragover', e => e.preventDefault());
    panel.addEventListener('drop', e => { e.preventDefault(); n = 0; panel.classList.remove('drag'); place(e.dataTransfer.files[0]); });
  }

  const swatchHTML = (m, i=0) => `<div class="swatch"><div class="row">${m.colours.map((c,k)=>`<button type="button" style="background:${c[1]}" class="${k===i?'on':''}" data-i="${k}" aria-label="${c[0]}"></button>`).join('')}</div><div class="name">${m.colours[i][0]}</div></div>`;
  const specHTML = m => `<div class="specs">${m.specs.map(s=>`<div><b data-v="${s[0]}">${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div>`;

  /* ---------- Hero ---------- */
  const hero = $('#hero');
  const slidesData = [...MODELS.map(m => ({key:'hero-'+m.id+','+m.id, wm:m.name, h:m.name, sub:m.hero, a:`<a href="#" class="btn btn-dark" data-book="${m.id}">Book Now</a><a href="#${m.id}" class="btn btn-light">Learn More</a>`})),
    {key:'battery', wm:'POWER', h:'Charge at Home', sub:'Lead acid or lithium battery · plugs into any household socket', a:'<a href="#calc" class="btn btn-dark">Calculate Savings</a><a href="#faq" class="btn btn-light">Charging FAQ</a>'}];
  hero.innerHTML = slidesData.map((s,i) => `<div class="slide${i?'':' on'}">
      <div class="stage"></div><div class="wm">${s.wm}</div>
      <div class="photo" data-keys="${s.key}" data-alt="WARIVO ${s.h}"></div>
      <div class="top">${i?'<h2>':'<h1>'}${s.h}${i?'</h2>':'</h1>'}<p class="sub">${s.sub}</p></div>
      <div class="bottom"><div class="btns">${s.a}</div></div></div>`).join('') + '<div class="prog" id="prog"></div>';
  const slides = $$('.slide', hero), prog = $('#prog');
  let cur = 0, t;
  slides.forEach((_, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Show ' + slidesData[i].h); b.innerHTML = `<em>${String(i+1).padStart(2,'0')}</em>${slidesData[i].wm === 'POWER' ? 'Battery' : slidesData[i].h}`; b.onclick = () => go(i); prog.appendChild(b); });
  const chev = document.createElement('a'); chev.className = 'chev'; chev.href = '#about'; chev.setAttribute('aria-label','Scroll down'); chev.innerHTML = '<span></span>'; hero.appendChild(chev);
  function go(i){
    cur = (i + slides.length) % slides.length;
    slides.forEach((s,k) => { s.classList.toggle('on', k===cur); s.setAttribute('aria-hidden', k!==cur); });
    $$('button', prog).forEach((b,k) => { b.classList.remove('on'); b.classList.toggle('done', k<cur); if(k===cur){ void b.offsetWidth; b.classList.add('on'); } });
    document.body.classList.toggle('hero-dark', slides[cur].classList.contains('dark'));
    clearTimeout(t); if(!hero.classList.contains('paused')) t = setTimeout(() => go(cur+1), 6000);
  }
  hero.addEventListener('mouseenter', () => { hero.classList.add('paused'); clearTimeout(t); });
  hero.addEventListener('mouseleave', () => { hero.classList.remove('paused'); go(cur); });
  let x0 = 0;
  hero.addEventListener('touchstart', e => x0 = e.touches[0].clientX, {passive:true});
  hero.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if(Math.abs(d) > 50) go(cur + (d<0?1:-1)); });
  addEventListener('keydown', e => { if(drawer.classList.contains('open')) return; const r = hero.getBoundingClientRect(); if(r.bottom < 100) return; if(e.key==='ArrowRight') go(cur+1); if(e.key==='ArrowLeft') go(cur-1); });
  attachDrop(hero, () => $('.photo', slides[cur]));
  go(0);

  /* ---------- Model panels ---------- */
  $('#models').innerHTML = MODELS.map(m => `<section class="panel" id="${m.id}" data-rail="${m.name}">
      <div class="stage"></div><div class="wm">${m.name}</div>
      <div class="photo" data-keys="${m.id}-${slug(m.colours[0][0])},${m.id},hero-${m.id}" data-alt="WARIVO ${m.name}"></div>
      <div class="top rv"><h2>${m.name}</h2><p class="sub">${m.sub}</p></div>
      <div class="bottom rv">${specHTML(m)}${swatchHTML(m)}<div class="btns"><a href="#" class="btn btn-dark" data-book="${m.id}">Book Now</a><a href="#" class="btn btn-light" data-book="test-${m.id}">Test Drive</a></div></div>
    </section>`).join('');
  MODELS.forEach(m => {
    const p = $('#'+m.id), photo = $('.photo', p);
    $$('.swatch button', p).forEach(b => b.onclick = () => {
      $$('.swatch button', p).forEach(x => x.classList.toggle('on', x===b));
      const c = m.colours[+b.dataset.i][0];
      $('.swatch .name', p).textContent = c;
      p.dataset.colour = b.dataset.i;
      photo.dataset.keys = `${m.id}-${slug(c)},${m.id},hero-${m.id}`;
      render(photo);
    });
    attachDrop(p, () => photo);
  });

  /* Helmet */
  const helmet = $('#helmet'); $('.photo', helmet).dataset.keys = 'helmet';
  attachDrop(helmet, () => $('.photo', helmet));
  $$('.photo[data-keys]').forEach(render);
  document.body.classList.toggle('hero-dark', slides[cur].classList.contains('dark'));

  /* ---------- Compare table ---------- */
  const ROWS = [
    ['Category','High speed','High speed','City, low speed'],
    ['Range','Up to 120 km','Up to 120 km','60 km real-world'],
    ['Top speed','55 km/h','Not published','25 km/h'],
    ['Motor','1500 W BLDC hub','500 W','250 W'],
    ['Acceleration','Not published','0 to 40 km/h in 8.59 s','Not published'],
    ['Brakes','CBS, double drum 130 mm','Front disc, rear drum','Front disc, rear drum'],
    ['Tyres','90/90-12 tubeless','90/90-12 tubeless','90/90-12 tubeless'],
    ['Kerb weight','80 kg with battery','70 kg without battery','78 kg without battery'],
    ['Size (L × W × H)','2000 × 720 × 1210 mm','1920 × 700 × 1190 mm','1875 × 680 × 1200 mm'],
    ['Battery','Lead acid or lithium','Lead acid or lithium','Lead acid or lithium'],
    ['Highlights','830 mm seat, projector headlamp, large boot','LED headlamp with DRL, parking mode','Bluetooth, 3 riding modes, digital console']
  ];
  $('#ctbl').innerHTML = `<tr><th></th>${MODELS.map(m=>`<th>${m.name}<small>${m.cls}</small></th>`).join('')}</tr>` +
    ROWS.map(r => `<tr>${r.map((c,i)=>`<td${c==='Not published'?' style="color:var(--soft)"':''}>${c}</td>`).join('')}</tr>`).join('') +
    `<tr class="cta"><td></td>${MODELS.map(m=>`<td><a href="#" data-book="${m.id}">Book ${m.name}</a></td>`).join('')}</tr>`;

  /* ---------- Header, nav highlight, rail, mobile CTA ---------- */
  const hdr = $('#hdr'), mcta = $('#mcta');
  let lastY = scrollY;
  const onScroll = () => {
    hdr.classList.toggle('solid', scrollY > 10);
    mcta.classList.toggle('on', scrollY > innerHeight*.8 && !drawer.classList.contains('open'));
    /* Collapse header Book Now / Test Drive while scrolling up */
    document.body.classList.toggle('up', scrollY > 10 && scrollY < lastY);
    lastY = scrollY;
  };
  addEventListener('scroll', onScroll, {passive:true});
  const hl = $('#hl');
  $$('#nav a').forEach(a => a.addEventListener('mouseenter', () => { hl.style.left = a.offsetLeft+'px'; hl.style.width = a.offsetWidth+'px'; hl.style.opacity = 1; }));
  $('#nav').addEventListener('mouseleave', () => hl.style.opacity = 0);

  const rail = $('#rail'), secs = $$('[data-rail]');
  rail.innerHTML = secs.map(s => `<a href="#${s.id}"><span>${s.dataset.rail}</span></a>`).join('');
  const navLinks = $$('#nav a');
  const rio = new IntersectionObserver(es => es.forEach(en => {
    if(!en.isIntersecting) return;
    const i = secs.indexOf(en.target);
    $$('a', rail).forEach((a,k) => a.classList.toggle('on', k===i));
    const id = en.target.id;
    navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#'+id));
    const on = navLinks.find(a => a.classList.contains('on'));
    if(on && innerWidth <= 760){ const n = $('#nav'); n.scrollTo({left: on.offsetLeft - n.clientWidth/2 + on.offsetWidth/2, behavior:'smooth'}); }
  }), {rootMargin:'-45% 0px -45% 0px'});
  secs.forEach(s => rio.observe(s));

  /* ---------- Scroll progress + parallax ---------- */
  const sbar = $('#sbar');
  let ticking = false;
  function frame(){
    ticking = false;
    const h = document.documentElement.scrollHeight - innerHeight;
    sbar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
    $$('.photo.cover').forEach(p => {
      const r = p.parentElement.getBoundingClientRect();
      if(r.bottom < 0 || r.top > innerHeight) return;
      const prog = (r.top + r.height/2 - innerHeight/2) / innerHeight;
      p.style.transform = `translate3d(0,${(prog * -9).toFixed(2)}%,0)`;
    });
  }
  addEventListener('scroll', () => { if(!ticking){ ticking = true; requestAnimationFrame(frame); } }, {passive:true});
  addEventListener('resize', frame);
  frame();
  $$('.quick a').forEach(a => a.addEventListener('pointermove', e => { const r = a.getBoundingClientRect(); a.style.setProperty('--mx', (e.clientX-r.left)+'px'); a.style.setProperty('--my', (e.clientY-r.top)+'px'); }));

  /* ---------- Count-up numbers ---------- */
  function countUp(el){
    const raw = el.dataset.v || el.dataset.count;
    const mm = String(raw).match(/^([\d.]+)(.*)$/); if(!mm) return;
    const target = parseFloat(mm[1]), dec = (mm[1].split('.')[1]||'').length;
    const suf = el.dataset.count ? (el.dataset.suf || (el.dataset.fmt==='in' ? '+' : '')) : mm[2];
    const fmt = v => (el.dataset.fmt==='in' ? Math.round(v).toLocaleString('en-IN') : v.toFixed(dec)) + suf;
    const t0 = performance.now(), D = 1200;
    const step = now => { const p = Math.min(1, (now-t0)/D), e = 1 - Math.pow(1-p, 3); el.textContent = fmt(target*e); if(p<1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---------- Calculator ---------- */
  const K = ['d','pp','pm','ec','et']; let per = 'm';
  const fill = r => r.style.setProperty('--p', Math.max(0,Math.min(100,(r.value-r.min)/(r.max-r.min)*100)) + '%');
  function calc(){
    const v = {}; K.forEach(k => v[k] = Math.max(0, parseFloat($('#'+k+'-n').value) || 0));
    const pM = v.pm ? v.d*30/v.pm*v.pp : 0, pY = v.pm ? v.d*365/v.pm*v.pp : 0;
    const eM = v.d*30*v.ec/100*v.et, eY = v.d*365*v.ec/100*v.et;
    const P = per==='m'?pM:pY, E = per==='m'?eM:eY, S = P - E;
    $('#save').textContent = Math.max(0, Math.round(S)).toLocaleString('en-IN');
    $('#save-lbl').textContent = per==='m' ? 'Monthly savings' : 'Yearly savings';
    $('#note').textContent = S > 0
      ? `${Math.round(S/P*100)}% lower running cost. Rs ${(v.ec/100*v.et).toFixed(2)} per km on WARIVO vs Rs ${(v.pm?v.pp/v.pm:0).toFixed(2)} on petrol.`
      : 'At these values petrol costs less. Check mileage and tariff.';
    const mx = Math.max(P, E, 1);
    $('#bp').style.width = P/mx*100 + '%'; $('#be').style.width = E/mx*100 + '%';
    $('#vp').textContent = rs(P); $('#ve').textContent = rs(E);
    $('#pm-m').textContent = rs(pM); $('#pm-y').textContent = rs(pY);
    $('#em-m').textContent = rs(eM); $('#em-y').textContent = rs(eY);
    $('#sv-m').textContent = rs(pM-eM); $('#sv-y').textContent = rs(pY-eY);
  }
  K.forEach(k => {
    const r = $('#'+k), n = $('#'+k+'-n');
    r.addEventListener('input', () => { n.value = r.value; fill(r); calc(); });
    n.addEventListener('input', () => { r.value = n.value; fill(r); calc(); });
    fill(r);
  });
  $$('#per button').forEach(b => b.onclick = () => { $$('#per button').forEach(x => x.classList.toggle('on', x===b)); per = b.dataset.p; calc(); });
  calc();

  /* ---------- FAQ ---------- */
  const FAQ = [
    ['Which WARIVO is right for me?', 'Choose CRX or Aero if you ride on faster roads or cover long distances. Choose Nova-S for short city trips: it is light, easy to handle and tops out at 25 km/h. The comparison table above shows every spec side by side.'],
    ['How far can I ride on one charge?', 'CRX and Aero are rated for up to 120 km per charge. Nova-S gives about 60 km in real-world solo riding. Range changes with rider weight, speed, hills and weather.'],
    ['Can I charge at home?', 'Yes. Every WARIVO charges from a regular household socket using the supplied charger. Most riders charge overnight.'],
    ['Lead acid or lithium: which battery should I choose?', 'Both are offered on every model. Lithium is lighter and usually lasts more charge cycles; lead acid costs less upfront. Your dealer can help you choose based on budget and daily distance.'],
    ['What warranty do I get?', 'WARIVO scooters come with a 3-year warranty. Battery and charger terms are given in writing at purchase.'],
    ['How much will I save compared to petrol?', 'Use the Electric vs Petrol calculator above with your own distance, petrol price and NEA tariff.'],
    ['Can I ride in the monsoon?', 'Yes. Avoid riding through standing water deeper than the floorboard, the same as on any scooter.'],
    ['Do I need a licence and registration?', 'Rules depend on the model’s speed and motor power. Your dealer will guide you through registration and licensing for the model you choose.'],
    ['Is EMI available?', 'Yes, through partner banks and dealers. See Check Offers for current plans.']
  ];
  const L = $('#faq-list');
  FAQ.forEach(([q, a], i) => {
    const d = document.createElement('div'); d.className = 'q';
    d.innerHTML = `<button aria-expanded="false" aria-controls="fa${i}">${q}<i></i></button><div class="a" id="fa${i}" role="region"><div><p>${a}</p></div></div>`;
    $('button', d).onclick = () => { const o = !d.classList.contains('open'); $$('.q', L).forEach(x => { x.classList.remove('open'); $('button',x).setAttribute('aria-expanded','false'); }); d.classList.toggle('open', o); $('button', d).setAttribute('aria-expanded', o); };
    L.appendChild(d);
  });

  /* ---------- Booking drawer ---------- */
  const drawer = $('#drawer'), form = $('#bk');
  let bk = {model:'crx', colour:0, test:false}, lastFocus = null;
  $('#mdl').innerHTML = MODELS.map(m => `<button type="button" data-v="${m.id}">${m.name}<small>${m.cls}</small></button>`).join('');
  function drawSwatch(){
    const m = M[bk.model], w = $('#bk-sw');
    $('.row', w).innerHTML = m.colours.map((c,k) => `<button type="button" style="background:${c[1]}" class="${k===bk.colour?'on':''}" data-i="${k}" aria-label="${c[0]}"></button>`).join('');
    $('.name', w).textContent = m.colours[bk.colour][0];
    $$('.row button', w).forEach(b => b.onclick = () => { bk.colour = +b.dataset.i; drawSwatch(); });
    $$('#mdl button').forEach(b => b.classList.toggle('on', b.dataset.v === bk.model));
  }
  $$('#mdl button').forEach(b => b.onclick = () => { bk.model = b.dataset.v; bk.colour = 0; drawSwatch(); });
  function openDrawer(v){
    lastFocus = document.activeElement;
    bk.test = /^test/.test(v);
    const id = v.replace(/^test-?/, '');
    bk.model = M[id] ? id : (bk.model || 'crx');
    const p = $('#'+bk.model); bk.colour = M[id] && p && p.dataset.colour ? +p.dataset.colour : 0;
    $('#bk-t').textContent = bk.test ? 'Book a Test Drive' : 'Book your WARIVO';
    form.style.display = ''; $('#ok').style.display = 'none';
    drawSwatch();
    drawer.classList.add('open'); drawer.setAttribute('aria-hidden','false'); mcta.classList.remove('on');
    document.body.style.overflow = 'hidden';
    setTimeout(() => $('input[name=name]', form).focus(), 350);
  }
  function closeDrawer(){ drawer.classList.remove('open'); drawer.setAttribute('aria-hidden','true'); document.body.style.overflow = ''; if(lastFocus) lastFocus.focus(); onScroll(); }
  document.addEventListener('click', e => { const a = e.target.closest('[data-book]'); if(!a) return; e.preventDefault(); openDrawer(a.dataset.book || ''); });
  $$('[data-close]', drawer).forEach(b => b.addEventListener('click', closeDrawer));
  addEventListener('keydown', e => { if(e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer(); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if(!form.checkValidity()){ form.reportValidity(); return; }
    const m = M[bk.model];
    $('#sum').innerHTML = `<b>${bk.test ? 'Test drive' : 'Booking'}</b> · ${m.name} · ${m.colours[bk.colour][0]}<br>${form.elements['name'].value} · ${form.elements['tel'].value} · ${form.elements['city'].value}`;
    form.style.display = 'none'; $('#ok').style.display = 'block'; form.reset();
  });

  /* ---------- Reveal ---------- */
  const io = new IntersectionObserver(es => es.forEach(en => {
    if(!en.isIntersecting) return;
    en.target.classList.add('in');
    $$('[data-count],.specs b[data-v]', en.target).forEach(countUp);
    io.unobserve(en.target);
  }), {threshold:.15});
  $$('.rv').forEach(el => io.observe(el));
  onScroll();
})();
