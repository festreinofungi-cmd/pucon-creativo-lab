'use strict';

const menu = document.getElementById('menu-toggle');
const links = document.getElementById('links');
function showMenu(open) {
  links.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Cerrar menú' : 'Menú';
}
links.classList.remove('fallback');
menu.hidden = false;
showMenu(false);
menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') === 'false'));
links.addEventListener('click', event => {
  if (event.target.closest('a')) showMenu(false);
});
menu.closest('nav').addEventListener('keydown', event => {
  if (event.key !== 'Escape' || menu.getAttribute('aria-expanded') === 'false') return;
  showMenu(false);
  menu.focus();
});

const tabs = [...document.querySelectorAll('.ev-tab')];
function selectTab(selected) {
  for (const tab of tabs) {
    const active = tab === selected;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    const shortcuts = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    };
    if (!Object.hasOwn(shortcuts, event.key)) return;
    event.preventDefault();
    const selected = tabs[shortcuts[event.key]];
    selectTab(selected);
    selected.focus();
  });
});

async function readContent(name) {
  const response = await fetch(`content/${name}.json`);
  if (!response.ok) throw new Error(`Contenido no disponible: ${name}`);
  return response.json();
}

function safeUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const url = new URL(value, location.origin);
    if (url.protocol === 'https:' || url.origin === location.origin) return url.href;
  } catch (error) {
    return null;
  }
  return null;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function revealSection(id) {
  document.getElementById(id).hidden = false;
  document.querySelectorAll(`a[href="#${id}"]`).forEach(link => { link.hidden = false; });
}

function renderAgenda(data) {
  const entries = data.filter(entry => entry?.publicado === true && entry.titulo);
  if (!entries.length) return;
  const container = document.getElementById('agenda-edicion');
  const status = element('p', 'mensaje-vacio', 'No hay actividades publicadas en esta categoría.');
  status.hidden = true;
  status.setAttribute('role', 'status');
  container.replaceChildren(status);
  for (const entry of entries) {
    const article = element('article', 'event');
    article.dataset.category = entry.categoria || 'encuentros';
    const description = element('div');
    description.append(element('h3', '', entry.titulo), element('p', '', entry.resumen));
    const url = safeUrl(entry.enlace);
    if (url) {
      const link = element('a', 'content-link', 'Más información');
      link.href = url;
      description.append(link);
    }
    article.append(element('small', '', entry.fecha), description, element('div', 'right', entry.lugar));
    container.append(article);
  }
  const filters = [...document.querySelectorAll('#agenda .filter')];
  const activities = [...container.querySelectorAll('.event')];
  for (const filter of filters) {
    filter.addEventListener('click', () => {
      const category = filter.dataset.category;
      filters.forEach(button => button.setAttribute('aria-pressed', String(button === filter)));
      activities.forEach(article => { article.hidden = category !== 'all' && article.dataset.category !== category; });
      status.hidden = activities.some(article => !article.hidden);
    });
  }
  revealSection('agenda');
}

function renderNews(data) {
  const entries = data.filter(entry => entry?.publicado === true && entry.titulo && /^[a-z0-9-]+$/.test(entry.slug || ''));
  if (!entries.length) return;
  const container = document.getElementById('noticias-edicion');
  container.replaceChildren();
  for (const entry of entries) {
    const card = element('article', 'news');
    const url = safeUrl(entry.imagen);
    if (url) {
      const visual = element('div', 'news-visual');
      const image = element('img');
      image.src = url;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.alt = entry.imagen_alt || '';
      visual.append(image);
      card.append(visual);
    }
    const link = element('a', 'leer-mas', 'Leer noticia');
    link.href = `noticia.html?slug=${encodeURIComponent(entry.slug)}`;
    link.setAttribute('aria-label', `Leer noticia: ${entry.titulo}`);
    card.append(element('small', '', entry.fecha), element('h3', '', entry.titulo), element('p', '', entry.resumen), link);
    container.append(card);
  }
  revealSection('actualidad');
}

function renderSite(config) {
  if (config.introduccion) document.getElementById('intro-edicion').textContent = config.introduccion;
  const reportUrl = safeUrl(config.informe);
  if (reportUrl) document.querySelector('[data-report-link]').href = reportUrl;

  const endpoint = config.formulario_url;
  if (config.formulario_activo !== true || !/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint || '')) return;
  const template = document.getElementById('contact-template');
  const form = template.content.firstElementChild.cloneNode(true);
  form.action = endpoint;
  const button = form.querySelector('[type=submit]');
  const status = form.querySelector('[role=status]');
  const reset = () => {
    button.disabled = false;
    status.textContent = '';
  };
  form.addEventListener('submit', () => {
    button.disabled = true;
    status.textContent = 'Enviando el mensaje…';
  });
  window.addEventListener('pageshow', reset);
  template.replaceWith(form);
  form.parentElement.classList.add('with-form');
}

readContent('sitio').then(renderSite).catch(console.warn);
readContent('agenda').then(renderAgenda).catch(console.warn);
readContent('noticias').then(renderNews).catch(console.warn);
