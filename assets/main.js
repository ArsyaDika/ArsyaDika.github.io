// All project content comes from projects.yml and automation.yml,
// so adding a project only means editing the YAML file.

const loadYaml = (path) => fetch(path).then((r) => r.text()).then((t) => jsyaml.load(t));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v);
  }
  node.append(...children);
  return node;
}

const list = (cls, items = []) => el('ul', { class: cls }, items.map((t) => el('li', { text: t })));
const LINK_LABEL = { demo: 'Live demo', repo: 'Code', report: 'Report' };
const linkRow = (links = {}) =>
  el('div', { class: 'links' }, Object.entries(links).map(([k, href]) =>
    el('a', { href, target: '_blank', rel: 'noopener', text: `${LINK_LABEL[k] || k} →` })));

/* ---------- featured case studies ---------- */
function caseStudy(p) {
  const href = p.links?.demo || p.links?.repo;
  const shot = el('a', { class: 'shot', href, target: '_blank', rel: 'noopener', 'aria-label': `Open ${p.title}` }, [
    el('img', { src: p.image, alt: `${p.title}, project preview`, loading: 'lazy' })
  ]);
  return el('article', { class: 'case reveal', id: `p-${p.id}` }, [
    shot,
    el('div', {}, [
      el('span', { class: 'cat', text: p.category }),
      el('h3', { text: p.title }),
      el('p', { class: 'question', text: p.question }),
      p.stats ? list('chips', p.stats) : el('span'),
      el('p', { text: p.summary }),
      list('tags', p.tools),
      linkRow(p.links)
    ])
  ]);
}

/* ---------- archive grid ---------- */
function projectCard(p) {
  return el('article', { class: 'card', id: `p-${p.id}`, 'data-cat': p.category }, [
    el('img', { src: p.image, alt: `${p.title}, project preview`, loading: 'lazy' }),
    el('div', { class: 'body' }, [
      el('span', { class: 'cat', text: p.category }),
      el('h3', { text: p.title }),
      el('p', { class: 'question', text: p.question }),
      el('p', { class: 'summary', text: p.summary }),
      list('tags', p.tools),
      linkRow(p.links)
    ])
  ]);
}

function renderArchive(projects) {
  const grid = document.getElementById('project-list');
  grid.replaceChildren(...projects.map(projectCard));
  const cats = ['All', ...new Set(projects.map((p) => p.category))];
  const filters = document.getElementById('filters');
  filters.replaceChildren(...cats.map((c, i) => {
    const chip = el('button', { class: `chip${i === 0 ? ' active' : ''}`, type: 'button', text: c });
    chip.onclick = () => {
      filters.querySelectorAll('.chip').forEach((x) => x.classList.toggle('active', x === chip));
      grid.querySelectorAll('.card').forEach((card) => { card.hidden = c !== 'All' && card.dataset.cat !== c; });
    };
    return chip;
  }));
}

function renderMethod(items) {
  document.getElementById('automation-list').replaceChildren(...items.map((a) =>
    el('article', { class: 'card auto' }, [
      el('h3', {}, [el('a', { href: a.link, target: '_blank', rel: 'noopener', text: a.title })]),
      el('p', { text: a.description }),
      list('tags', a.tools)
    ])));
}

/* ---------- map ---------- */
// If the online basemap cannot load (offline, blocked, service down), switch to a simple
// built-in land outline so the project points always stay visible.
async function fallbackStyle() {
  const data = await fetch('assets/data/land.geojson').then((r) => r.json());
  return {
    version: 8,
    sources: { land: { type: 'geojson', data } },
    layers: [
      { id: 'sea', type: 'background', paint: { 'background-color': '#dfe8e6' } },
      { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#f4efe3' } },
      { id: 'edge', type: 'line', source: 'land', paint: { 'line-color': '#b3a88f', 'line-width': 0.8 } }
    ]
  };
}

function renderMap(projects) {
  const located = projects.filter((p) => Array.isArray(p.location));
  if (!located.length || typeof maplibregl === 'undefined') return;
  const map = new maplibregl.Map({
    container: 'mapbox',
    style: 'https://tiles.openfreemap.org/styles/positron',
    center: [110.2, -7.1],
    zoom: 8,
    cooperativeGestures: true
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  for (const p of located) {
    const dot = el('button', { class: 'map-dot', 'aria-label': p.title, type: 'button' });
    const popup = new maplibregl.Popup({ offset: 12, closeButton: false }).setDOMContent(
      el('div', {}, [el('b', { text: p.title }), el('br'), el('a', { href: `#p-${p.id}`, text: 'View project →' })]));
    new maplibregl.Marker({ element: dot }).setLngLat(p.location).setPopup(popup).addTo(map);
  }
  const b = new maplibregl.LngLatBounds();
  located.forEach((p) => b.extend(p.location));
  map.fitBounds(b, { padding: 70, maxZoom: 10, duration: 0 });

  let fell = false;
  const useFallback = async () => {
    if (fell) return;
    fell = true;
    try {
      map.setStyle(await fallbackStyle());
      map.fitBounds(b, { padding: 60, maxZoom: 7.2, duration: 0 });
      document.getElementById('mapnote').hidden = false;
    } catch { /* keep whatever is showing */ }
  };
  map.on('error', () => { if (!map.isStyleLoaded()) useFallback(); });
  setTimeout(() => { if (!map.isStyleLoaded()) useFallback(); }, 6000);
}

window.addEventListener('hashchange', () => {
  document.querySelectorAll('.highlight').forEach((c) => c.classList.remove('highlight'));
  if (!location.hash) return;
  const target = document.querySelector(location.hash);
  if (target?.classList.contains('case') || target?.classList.contains('card')) {
    target.hidden = false;
    target.classList.add('highlight');
  }
});

/* ---------- reveal on scroll (content stays visible if anything fails) ---------- */
function watchReveals() {
  const items = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) { items.forEach((i) => i.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  items.forEach((i) => io.observe(i));
  setTimeout(() => items.forEach((i) => i.classList.add('in')), 6000);
}

/* ---------- nav ---------- */
const nav = document.getElementById('nav');
const onScroll = () => nav.classList.toggle('solid', scrollY > 60);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const menu = document.getElementById('menu');
const links = document.getElementById('links');
menu.onclick = () => { const open = links.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); };
links.addEventListener('click', () => { links.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); });

/* ---------- hero: generated terrain, plus video when it exists ---------- */
function noise(x, s) { return Math.sin(x + s) * .5 + Math.sin(x * 2.3 + s * 1.7) * .28 + Math.sin(x * 4.1 + s * 2.9) * .14 + Math.sin(x * 7.7 + s * .6) * .06; }

function terrain() {
  const host = document.getElementById('hero');
  const c = document.getElementById('terrain');
  const g = c.getContext('2d');
  let w = 0, h = 0, visible = true;
  const layers = ['#7f9a9b', '#5f7e7c', '#456562', '#33504d', '#243b39'];
  function draw(t) {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#536f75'); sky.addColorStop(.55, '#b9a98e'); sky.addColorStop(1, '#eed6aa');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    layers.forEach((col, i) => {
      const base = h * (.46 + i * .105), amp = Math.min(h, 900) * (.1 + i * .02);
      g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 6) g.lineTo(x, base - amp * (noise(x / (300 - i * 30) + t * (.03 + i * .015), i * 2.1) + .7));
      g.lineTo(w, h); g.closePath(); g.fillStyle = col; g.fill();
    });
  }
  function size() {
    const r = host.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    w = r.width; h = r.height; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); draw(0);
  }
  new ResizeObserver(size).observe(host); size();
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(host);
  if (reduceMotion) return;
  const t0 = performance.now();
  (function loop(n) { if (visible) draw((n - t0) / 1000); requestAnimationFrame(loop); })(t0);
}

async function heroVideo() {
  const v = document.getElementById('heroVideo');
  const btn = document.getElementById('vtoggle');
  const saver = navigator.connection && navigator.connection.saveData;
  if (reduceMotion || saver) { v.classList.add('on'); return; }
  try {
    const head = await fetch(v.dataset.src, { method: 'HEAD' });
    if (!head.ok) return;
    v.src = v.dataset.src;
    await v.play();
    v.classList.add('on');
    btn.hidden = false;
    btn.onclick = () => {
      if (v.paused) { v.play(); btn.textContent = 'Pause'; btn.setAttribute('aria-label', 'Pause background video'); }
      else { v.pause(); btn.textContent = 'Play'; btn.setAttribute('aria-label', 'Play background video'); }
    };
  } catch { /* no video yet: the terrain stays as the hero background */ }
}

/* ---------- contour lines behind the work section ---------- */
function contours() {
  const sec = document.getElementById('work');
  const c = document.getElementById('contours');
  const g = c.getContext('2d');
  function draw() {
    const r = sec.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    const w = r.width, h = r.height;
    c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
    g.clearRect(0, 0, w, h);
    g.lineWidth = 1;
    const step = Math.min(w, 1100) * 0.03;
    [[.9, .12, 1], [.06, .78, .85]].forEach((hill, hi) => {
      for (let k = 1; k < 26; k++) {
        g.beginPath();
        for (let a = 0; a <= 360; a += 3) {
          const t = a * Math.PI / 180;
          const rad = k * step * hill[2] * (1 + .18 * noise(t * 1.3 + k * .12, hi * 3 + k * .05));
          const x = hill[0] * w + Math.cos(t) * rad * 1.5, y = hill[1] * h + Math.sin(t) * rad;
          a ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.closePath();
        g.strokeStyle = `rgba(143,99,37,${k % 5 === 0 ? .28 : .13})`;
        g.stroke();
      }
    });
  }
  new ResizeObserver(draw).observe(sec);
  draw();
}

terrain();
contours();
heroVideo();
document.getElementById('year').textContent = new Date().getFullYear();

Promise.all([loadYaml('projects.yml'), loadYaml('automation.yml')]).then(([projects, automation]) => {
  document.getElementById('featured').replaceChildren(...projects.filter((p) => p.tier === 'featured').map(caseStudy));
  renderArchive(projects.filter((p) => p.tier !== 'featured'));
  renderMethod(automation);
  renderMap(projects);
  watchReveals();
});
