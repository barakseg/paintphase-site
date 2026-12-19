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

  function updateDivider() {
    const value = Number(slider.value);
    image.setAttribute('aria-hidden', value === 0);
    canvas.querySelector('img').setAttribute('aria-hidden', value === 100);
    slider.setAttribute('aria-valuetext', value + '% ' + left.textContent + ', ' + (100 - value) + '% ' + right.textContent);
  }
  function view(value) {
    canvas.classList.toggle('single', value !== 50);
    modes.forEach(button => button.setAttribute('aria-pressed', Number(button.dataset.view) === value));
    slider.value = value;
    slider.dispatchEvent(new Event('input'));
  }
  slider.addEventListener('input', updateDivider);
  modes.forEach(button => button.addEventListener('click', event => {
    view(Number(button.dataset.view));
    if (event.detail === 0 && slider.value === '50') slider.focus({preventScroll: true});
  }));

  function select(link) {
    const index = links.indexOf(link);
    const title = link.querySelector('img').alt;
    links.forEach(other => other.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'step');
    image.src = link.href;
    image.alt = title;
    count.textContent = (index + 1) + ' / ' + links.length;
    note.firstElementChild.textContent = 'Snap ' + link.dataset.snap + ' · ' + link.dataset.date;
    note.querySelector('h2').textContent = title;
    note.lastElementChild.textContent = link.nextElementSibling.textContent;
    status.textContent = '';
    if (slider.value === '0') view(canvas.classList.contains('single') ? 100 : 50);
  }
  function restore() {
    select(links.find(link => location.hash === '#snap-' + link.dataset.snap) || links[links.length - 1]);
  }
  links.forEach((link, index) => {
    link.setAttribute('aria-label', 'Stage ' + (index + 1) + ', ' + link.querySelector('img').alt);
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
  view(100);
  canvas.querySelector('figcaption').hidden = note.hidden = copy.hidden = false;
  document.querySelector('.strip').classList.add('interactive');
})();
