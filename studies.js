// The fragment names an original snap, so adding a stage won't break a review link.
(function () {
  'use strict';
  const canvas = document.querySelector('.canvas');
  const image = canvas.querySelector('.compare-top');
  const slider = canvas.querySelector('input');
  const modes = canvas.querySelectorAll('[data-view]');
  const links = Array.from(document.querySelectorAll('[data-snap]'));
  const note = document.querySelector('.observation');
  const copy = document.querySelector('[data-copy]');
  const status = document.querySelector('[role=status]');
  const count = document.querySelector('[data-count]');
  const left = canvas.querySelector('.tag-l');
  const right = canvas.querySelector('.tag-r');
  const fade = canvas.querySelector('.photo-fade');
  const opacity = fade && fade.querySelector('input');
  const start = document.querySelector('.strip').dataset.start;

  function updateDivider() {
    const value = Number(slider.value);
    image.setAttribute('aria-hidden', value === 0);
    canvas.querySelector('img').setAttribute('aria-hidden', value === 100);
    slider.setAttribute('aria-valuetext', value + '% ' + left.textContent + ', ' + (100 - value) + '% ' + right.textContent);
  }
  function blend() {
    // The study is the top layer. Both images use the same aligned crop.
    image.style.opacity = 1 - Number(opacity.value) / 100;
    image.setAttribute('aria-hidden', opacity.value === '100');
    canvas.querySelector('img').setAttribute('aria-hidden', opacity.value === '0');
    opacity.setAttribute('aria-valuetext', opacity.value + '%');
    fade.querySelector('output').value = opacity.value + '%';
  }
  if (opacity) opacity.addEventListener('input', blend);
  function view(value) {
    const overlay = value === 'overlay';
    canvas.classList.toggle('single', value !== '50');
    modes.forEach(button => button.setAttribute('aria-pressed', button.dataset.view === value));
    if (fade) fade.hidden = !overlay;
    slider.value = overlay ? 100 : value;
    slider.dispatchEvent(new Event('input'));
    if (overlay) {
      if (opacity.value === '0' || opacity.value === '100') opacity.value = opacity.defaultValue;
      blend();
    } else image.style.removeProperty('opacity');
  }
  slider.addEventListener('input', updateDivider);
  modes.forEach(button => button.addEventListener('click', event => {
    view(button.dataset.view);
    if (event.detail === 0 && slider.value === '50') slider.focus({preventScroll: true});
  }));

  function select(link) {
    const index = links.indexOf(link);
    const title = link.querySelector('img').alt;
    links.forEach(other => other.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'step');
    image.src = link.href;
    image.alt = title;
    if (count) count.textContent = (index + 1) + ' / ' + links.length;
    note.firstElementChild.textContent = 'Snap ' + link.dataset.snap + ' · ' + link.dataset.date;
    note.querySelector('h2').textContent = title;
    note.lastElementChild.textContent = link.nextElementSibling.textContent;
    status.textContent = '';
    if (fade && !fade.hidden && opacity.value === '100') {
      opacity.value = opacity.defaultValue;
      blend();
    }
    if (slider.value === '0') view(canvas.classList.contains('single') ? '100' : '50');
  }
  function restore() {
    const link = links.find(link => location.hash === '#snap-' + link.dataset.snap)
      || links.find(link => link.dataset.snap === start) || links[links.length - 1];
    select(link);
    view(fade && Number(link.dataset.snap) <= Number(start) ? 'overlay' : '100');
  }
  links.forEach((link, index) => {
    const label = start ? 'Snap ' + link.dataset.snap : 'Stage ' + (index + 1);
    link.setAttribute('aria-label', label + ', ' + link.querySelector('img').alt);
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(link);
      history.replaceState(null, '', '#snap-' + link.dataset.snap);
    });
    link.addEventListener('keydown', event => {
      const next = {ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: links.length - 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const target = links[Math.max(0, Math.min(links.length - 1, next))];
      target.focus();
      target.click();
    });
  });
  copy.addEventListener('click', async () => {
    const url = new URL(location.href);
    url.hash = 'snap-' + document.querySelector('[aria-current="step"]').dataset.snap;
    try {
      await navigator.clipboard.writeText(url.href);
      status.textContent = location.protocol === 'file:' || location.hostname === '127.0.0.1'
        ? 'Preview link copied. It works on this computer only.' : 'Stage link copied.';
    } catch {
      status.textContent = url.href;
    }
  });
  window.addEventListener('hashchange', restore);
  restore();
  canvas.querySelector('figcaption').hidden = note.hidden = copy.hidden = false;
  document.querySelector('.strip').classList.add('interactive');
})();
