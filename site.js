// PaintPhase landing page. No library, no network call.
(function () {
  'use strict';
  var root = document.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The fade-in on scroll needs the script and is not for reduced motion.
  if (!calm) root.classList.add('js');
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  // When the page has two store doors, a narrow header keeps the one for this
  // device (style.css, .ios). An iPad can say that it is a Mac. While the App
  // Store has the iPad app only (data-devices="ipad" on the door, written by
  // appstore-door.cjs), an iPhone keeps the Google Play door.
  var appDoor = $('.play.appstore');
  var isPad = /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isPhone = /iPhone|iPod/.test(navigator.userAgent);
  if (isPad || (isPhone && !(appDoor && appDoor.dataset.devices === 'ipad'))) root.classList.add('ios');

  // Masthead: a glass bar once the page has moved.
  var mast = $('[data-masthead]');
  var bar = $('[data-progress]');
  function onScrollMast() {
    mast.classList.toggle('stuck', scrollY > 12);
    if (bar) bar.style.transform = 'scaleX(' + Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) + ')';
  }

  // The header names the section on the screen.
  var navLinks = $$('.masthead nav a');
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      navLinks.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main > section[id]').forEach(function (sec) { spy.observe(sec); });

  // The hero picture leans a little toward a mouse pointer.
  var heroArt = $('.hero-art'), finder = heroArt && $('.viewfinder', heroArt);
  if (finder && !calm && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    heroArt.addEventListener('pointermove', function (e) {
      var r = heroArt.getBoundingClientRect();
      finder.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 5 + 'deg');
      finder.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height) * 4 + 'deg');
    });
    heroArt.addEventListener('pointerleave', function () {
      finder.style.setProperty('--ry', '0deg'); finder.style.setProperty('--rx', '0deg');
    });
  }

  // Reveal on scroll.
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('main h2').forEach(function (el) { el.classList.add('reveal'); });
  $$('.reveal, .slots').forEach(function (el) { seen.observe(el); });

  // Compare sliders. The hero one sweeps once by itself.
  $$('[data-compare]').forEach(function (box) {
    var input = $('input', box);
    var tagL = $('.tag-l', box), tagR = $('.tag-r', box);
    // The left label names the picture on the left of the divider, the right label the one on the right.
    // A label goes when its picture is too narrow to hold it, so it never names the other picture.
    function set(v) {
      box.style.setProperty('--reveal', v + '%');
      if (!box.clientWidth) return;
      var x = box.clientWidth * v / 100;
      if (tagL) tagL.classList.toggle('off', tagL.offsetLeft + tagL.offsetWidth + 6 > x);
      if (tagR) tagR.classList.toggle('off', tagR.offsetLeft - 6 < x);
    }
    addEventListener('resize', function () { set(input.value); });
    input.addEventListener('input', function () { box.dataset.touched = '1'; set(input.value); });
    set(input.value);
    if (calm || !box.hasAttribute('data-sweep')) return;
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      var t0 = performance.now();
      (function step(t) {
        if (box.dataset.touched) return;
        var k = Math.min(1, (t - t0) / 4500);
        var v = 50 + 37 * Math.sin(k * Math.PI * 2);
        if (k === 1) v = 50;
        input.value = v; set(v);
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: 0.5 });
    io.observe(box);
  });

  // The painting grows.
  var grow = $('[data-grow]');
  var follow = function () {};
  if (grow) {
    var frames = $$('[data-grow-frames] img', grow);
    var n = frames.length;
    var count = $('[data-grow-count]', grow), date = $('[data-grow-date]', grow);
    var range = $('[data-grow-range]', grow), dots = $('[data-grow-dots]', grow);
    var button = $('[data-grow-play]', grow);
    frames.forEach(function () { dots.appendChild(document.createElement('i')); });
    var dotEls = $$('i', dots), at = 0, timer = 0, near = false;
    function show(i) {
      at = i;
      frames.forEach(function (img, k) {
        img.classList.toggle('on', k <= i);
        if (near && k <= i + 2) img.loading = 'eager';
      });
      count.textContent = 'STARRED SNAP ' + (i + 1) + ' OF ' + n;
      date.textContent = frames[i].dataset.date;
      dotEls.forEach(function (d, k) { d.classList.toggle('on', k <= i); });
      range.value = i;
      range.setAttribute('aria-valuetext', 'Starred snap ' + (i + 1) + ' of ' + n + ', ' + frames[i].dataset.date);
    }
    function label() {
      var playing = !!timer;
      button.textContent = playing ? 'Pause' : (at === n - 1 ? 'Play again' : 'Play');
      button.setAttribute('aria-pressed', playing);
    }
    function stop() { clearInterval(timer); timer = 0; label(); }
    function play() {
      if (timer) return;
      if (at === n - 1) show(0);
      timer = setInterval(function () {
        if (at < n - 1) show(at + 1);
        if (at >= n - 1) stop();
      }, 900);
      label();
    }
    // The picture follows the scroll while it passes through the window. The
    // page is never held. Play or the slider take over until it leaves view.
    var growBox = $('[data-grow-frames]', grow), manual = false;
    follow = function () {
      if (calm || manual || timer) return;
      var r = growBox.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      var p = (innerHeight - r.top) / (innerHeight + r.height);
      var q = Math.max(0, Math.min(1, (p - 0.30) / 0.32));
      var i = Math.round(q * (n - 1));
      if (i !== at) { show(i); label(); }
    };
    button.addEventListener('click', function () { manual = true; if (timer) stop(); else play(); });
    range.addEventListener('input', function () { manual = true; stop(); show(+range.value); label(); });
    show(0); label();
    // The next frames load only when the scene comes near the view.
    var nearing = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      near = true; nearing.disconnect(); show(at);
    }, { rootMargin: '600px 0px' });
    nearing.observe($('[data-grow-frames]', grow));
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) return;
      if (timer) stop();
      manual = false;
    }).observe(growBox);
    document.addEventListener('visibilitychange', function () { if (document.hidden && timer) stop(); });
  }

  var ticking = false;
  addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; onScrollMast(); follow(); });
  }, { passive: true });
  onScrollMast();

  // Lenses: tabs swap the real app pictures on both sides.
  var tabs = $('[data-lens-tabs]');
  if (tabs) {
    var buttons = $$('[role=tab]', tabs), stage = $('[data-lens-stage]');
    var names = { work: 'Your painting', ref: 'The reference' };
    $$('.lens-stack', stage).forEach(function (stack) {
      buttons.forEach(function (b, i) {
        if ($('[data-lens="' + b.dataset.lens + '"]', stack)) return;
        var img = new Image();
        img.width = 1080; img.height = 720; img.loading = 'lazy'; img.decoding = 'async';
        img.dataset.lens = b.dataset.lens;
        img.alt = names[stack.dataset.side] + ', ' + $('b', b).textContent + ' lens';
        img.src = 'assets/art/lens-' + b.dataset.lens + '-' + stack.dataset.side + '.webp';
        if (i === 0) img.className = 'on';
        else img.setAttribute('aria-hidden', 'true');
        stack.appendChild(img);
      });
    });
    function pick(b, focus) {
      buttons.forEach(function (o) {
        var on = o === b;
        o.setAttribute('aria-selected', on); o.tabIndex = on ? 0 : -1;
      });
      stage.setAttribute('aria-labelledby', b.id);
      var name = $('[data-lens-name]', stage);
      if (name) name.textContent = $('b', b).textContent;
      var q = $('[data-lens-question]', stage);
      if (q) q.textContent = $('span', b).textContent;
      if (tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: b.offsetLeft - 24, behavior: calm ? 'auto' : 'smooth' });
      $$('.lens-stack img', stage).forEach(function (img) {
        var on = img.dataset.lens === b.dataset.lens;
        img.classList.toggle('on', on);
        if (on) img.removeAttribute('aria-hidden'); else img.setAttribute('aria-hidden', 'true');
      });
      if (focus) b.focus();
    }
    buttons.forEach(function (b, i) {
      b.addEventListener('click', function () { pick(b); });
      b.addEventListener('keydown', function (e) {
        var to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: buttons.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        pick(buttons[(to + buttons.length) % buttons.length], true);
      });
    });
  }

  // The film (FILM SLOT in index.html) is in a closed box. Nothing of it loads until the
  // visitor opens the box: then it gets its still. It plays when the visitor starts it,
  // and it stops when it leaves the view.
  var film = $('[data-film]');
  if (film) {
    var filmBox = film.closest('details'), filmReady = false;
    var prepare = function () {
      if (filmReady) return;
      filmReady = true;
      film.poster = film.dataset.poster;
    };
    if (filmBox) filmBox.addEventListener('toggle', function () { if (filmBox.open) prepare(); else film.pause(); });
    else prepare();
    new IntersectionObserver(function (es) { if (!es[0].isIntersecting) film.pause(); }, { threshold: 0.2 }).observe(film);
    document.addEventListener('visibilitychange', function () { if (document.hidden) film.pause(); });
  }

  // A link that names a closed box opens it: with #film the visitor sees the film, not a closed row.
  function openNamedBox() {
    var named = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    var box = named && named.classList.contains('more-wrap') && $('details.more', named);
    if (box) box.open = true;
  }
  openNamedBox();
  addEventListener('hashchange', openNamedBox);

  // App screens open larger. The large file is the picture's data-full (the whole
  // screen of a detail), or its src. data-name gives the screen's short name.
  var zoom = $('[data-zoom]');
  if (zoom && zoom.showModal) {
    var opener = null;
    $$('.duo img, .device, .shot img, .mixing-shot img').forEach(function (img) {
      img.tabIndex = 0; img.setAttribute('role', 'button');
      img.setAttribute('aria-label', 'View full app screen: ' + (img.dataset.name || img.alt));
      function open() { var z = $('img', zoom); opener = img; z.src = img.dataset.full || img.src; z.alt = img.alt; zoom.showModal(); }
      img.addEventListener('click', open);
      img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    // The focus goes back to the picture that opened the dialog, and the page stays where it is.
    zoom.addEventListener('close', function () { if (opener && document.activeElement === document.body) opener.focus({ preventScroll: true }); });
    zoom.addEventListener('click', function (e) { if (e.target === zoom) zoom.close(); });
  }
})();
