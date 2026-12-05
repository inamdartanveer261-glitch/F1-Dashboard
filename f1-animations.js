/* APEX F1 Animation Pack
   Loaded from index.html before </body>. */
(function () {
  if (window.__apx) return; window.__apx = 1;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var css = `
  .apx-intro{position:fixed;inset:0;z-index:99999;background:#050507;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2rem;transition:transform .9s cubic-bezier(.7,0,.2,1)}
  .apx-intro.out{transform:translateY(-100%)}
  .apx-lights{display:flex;gap:min(3vw,18px)}
  .apx-lights i{width:min(14vw,64px);height:min(14vw,64px);border-radius:50%;background:#2a0505;box-shadow:inset 0 0 0 3px #111;transition:.12s}
  .apx-lights i.on{background:#e10600;box-shadow:0 0 40px #e10600,inset 0 0 0 3px #111}
  .apx-intro p{font:italic 900 1rem 'Titillium Web',system-ui,sans-serif;letter-spacing:.3em;color:#8a8a93;transition:color .2s}
  .apx-intro.go p{color:#fff}
  .apx-bar{position:fixed;top:0;left:0;right:0;height:3px;z-index:9999;background:#e10600;transform-origin:left;transform:scaleX(0);box-shadow:0 0 14px #e10600;pointer-events:none}
  .apx-lines{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:1}
  .apx-lines span{position:absolute;left:100%;height:2px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.5));animation:apxZoom linear infinite}
  .apx-lines span.r{background:linear-gradient(90deg,transparent,rgba(225,6,0,.9))}
  @keyframes apxZoom{to{transform:translateX(-170vw)}}
  .apx-r{opacity:0}
  .apx-in{opacity:1;animation:apxIn .8s cubic-bezier(.2,.9,.2,1) backwards}
  @keyframes apxIn{from{opacity:0;transform:translateX(-46px) skewX(-10deg)}}
  tbody tr{animation:apxRow .5s ease backwards;animation-delay:calc(var(--i,0)*45ms)}
  @keyframes apxRow{from{opacity:0;transform:translateX(-28px)}}
  tbody tr{transition:background .2s,box-shadow .2s}
  tbody tr:hover{background:rgba(225,6,0,.12)!important;box-shadow:inset 3px 0 0 #e10600}
  [class*="card"]{transition:transform .2s ease,box-shadow .3s ease}
  [class*="card"]:hover{box-shadow:0 0 0 1px rgba(225,6,0,.65),0 12px 40px rgba(225,6,0,.25)}
  .apx-chk{height:14px;opacity:.14;background:repeating-linear-gradient(90deg,#fff 0 14px,#000 14px 28px);animation:apxChk 2s linear infinite;pointer-events:none}
  @keyframes apxChk{to{background-position:56px 0}}
  h1{animation:apxSlam .8s cubic-bezier(.2,.9,.2,1) .1s backwards}
  @keyframes apxSlam{from{opacity:0;transform:translateX(-70px) skewX(-14deg)}}
  button:not(:disabled):active{transform:scale(.96)}
  @media (prefers-reduced-motion:reduce){.apx-lines,.apx-chk{display:none}*{animation-duration:.01s!important}}
  `;
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* Start lights intro: once per session; skipped for reduced-motion users. */
  var seen = false; try { seen = sessionStorage.getItem('apxIntro'); } catch (e) {}
  if (!RM && !seen) {
    try { sessionStorage.setItem('apxIntro', 1); } catch (e) {}
    var o = document.createElement('div'); o.className = 'apx-intro';
    o.innerHTML = '<div class="apx-lights"><i></i><i></i><i></i><i></i><i></i></div><p>GET READY</p>';
    document.body.appendChild(o);
    var L = o.querySelectorAll('i');
    L.forEach(function (l, k) { setTimeout(function () { l.classList.add('on'); }, 350 + k * 320); });
    setTimeout(function () { L.forEach(function (l) { l.classList.remove('on'); }); o.classList.add('go'); o.querySelector('p').textContent = 'LIGHTS OUT AND AWAY WE GO'; }, 2400);
    setTimeout(function () { o.classList.add('out'); }, 2900);
    setTimeout(function () { o.remove(); }, 3900);
  }

  /* Scroll progress bar */
  var bar = document.createElement('div'); bar.className = 'apx-bar'; document.body.appendChild(bar);
  var tick = false;
  addEventListener('scroll', function () {
    if (tick) return; tick = true;
    requestAnimationFrame(function () {
      var h = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0) + ')'; tick = false;
    });
  }, { passive: true });

  /* Speed lines belong to the hero only, not the entire page. */
  var hero = document.querySelector('.hero') || document.querySelector('#overview') || document.body;
  if (getComputedStyle(hero).position === 'static') hero.style.position = 'relative';
  var lines = document.createElement('div'); lines.className = 'apx-lines';
  for (var i = 0; i < 26; i++) {
    var s = document.createElement('span');
    if (i % 5 === 0) s.className = 'r';
    s.style.top = Math.random() * 100 + '%';
    s.style.width = (14 + Math.random() * 28) + 'vw';
    s.style.animationDuration = (.7 + Math.random() * 1.3) + 's';
    s.style.animationDelay = (-Math.random() * 2) + 's';
    s.style.opacity = .2 + Math.random() * .5;
    lines.appendChild(s);
  }
  hero.appendChild(lines);

  /* Scroll reveal */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('apx-in'); io.unobserve(e.target); } });
  }, { threshold: .12 }) : null;
  function reveal(el) {
    if (el.__apx || !io) return; el.__apx = 1;
    el.classList.add('apx-r'); io.observe(el);
  }

  /* Points counter */
  function count(td) {
    if (td.__cnt) return; td.__cnt = 1;
    var t = td.textContent.trim();
    if (!/^\d+(\.\d+)?$/.test(t)) return;
    var to = parseFloat(t), dec = (t.split('.')[1] || '').length, t0 = performance.now();
    (function f(n) {
      var p = Math.min((n - t0) / 900, 1);
      td.textContent = (to * (1 - Math.pow(1 - p, 3))).toFixed(dec);
      if (p < 1) requestAnimationFrame(f); else td.textContent = t;
    })(t0);
  }

  /* Scan initial and dynamically loaded content */
  function scan(root) {
    root.querySelectorAll('section h2, section h3, table, [class*="card"]').forEach(reveal);
    root.querySelectorAll('tbody').forEach(function (tb) {
      Array.prototype.forEach.call(tb.children, function (tr, k) { tr.style.setProperty('--i', Math.min(k, 14)); });
    });
    if (!RM) root.querySelectorAll('#driverStandings td:last-child, #teamStandings td:last-child').forEach(count);
  }
  scan(document);
  var q = 0;
  new MutationObserver(function () {
    clearTimeout(q); q = setTimeout(function () { scan(document); }, 120);
  }).observe(document.body, { childList: true, subtree: true });

  /* Reveal elements that were already on screen before observer setup. */
  setTimeout(function () { document.querySelectorAll('.apx-r').forEach(function (e) { e.classList.add('apx-in'); }); }, 5000);

  /* Checkered flag dividers */
  document.querySelectorAll('main#overview > section').forEach(function (sec, k) {
    if (k === 0) return;
    var d = document.createElement('div'); d.className = 'apx-chk';
    sec.parentNode.insertBefore(d, sec);
  });

  /* 3D tilt on desktop pointer devices */
  if (!RM && matchMedia('(hover:hover)').matches) {
    document.addEventListener('mousemove', function (e) {
      var c = e.target.closest && e.target.closest('[class*="card"]');
      if (!c) return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.transform = 'perspective(800px) rotateY(' + x * 8 + 'deg) rotateX(' + -y * 8 + 'deg) translateY(-3px)';
    });
    document.addEventListener('mouseout', function (e) {
      var c = e.target.closest && e.target.closest('[class*="card"]');
      if (c && !c.contains(e.relatedTarget)) c.style.transform = '';
    });
  }
})();
