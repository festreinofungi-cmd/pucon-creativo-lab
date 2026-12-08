'use strict';

(() => {
  const key = 'pc-statistics-v1';
  const canonicalOrigin = 'https://puconcreativo.cl';
  let measurementId;
  let active = false;
  let tag;
  let panel;

  function readPreference() {
    try { return localStorage.getItem(key); }
    catch { return null; }
  }

  function start() {
    window[`ga-disable-${measurementId}`] = false;
    active = true;
    if (tag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: `${canonicalOrigin}/`,
      page_referrer: referrerOrigin()
    });
    tag = document.createElement('script');
    tag.async = true;
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    tag.referrerPolicy = 'no-referrer';
    document.head.append(tag);
  }

  function referrerOrigin() {
    if (!document.referrer) return '';
    try { return new URL(document.referrer).origin; }
    catch { return ''; }
  }

  function stop() {
    active = false;
    window[`ga-disable-${measurementId}`] = true;
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (!/^_ga(?:_|$)/.test(name)) continue;
      document.cookie = `${name}=; Max-Age=0; Path=/`;
      document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${location.hostname}`;
    }
  }

  function emit(name) {
    if (active) window.gtag('event', name);
  }

  function showPanel(returnFocus) {
    if (panel) return;
    panel = document.createElement('aside');
    panel.className = 'pc-consent';
    panel.setAttribute('aria-label', 'Preferencias de estadísticas');
    const text = document.createElement('p');
    text.textContent = 'Con tu autorización, usamos Google Analytics para medir visitas e interacciones y mejorar Pucón Creativo.';
    panel.append(text);
    for (const [label, value] of [['Aceptar estadísticas', 'yes'], ['Rechazar estadísticas', 'no']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        try { localStorage.setItem(key, value); } catch { /* La elección sigue vigente en esta página. */ }
        if (value === 'yes') start();
        else stop();
        panel.remove();
        panel = undefined;
        if (returnFocus) returnFocus.focus();
      });
      panel.append(button);
    }
    const policy = document.createElement('a');
    policy.href = 'privacidad.html';
    policy.textContent = 'Privacidad';
    policy.style.textDecoration = 'underline';
    panel.append(policy);
    document.body.append(panel);
    if (returnFocus) panel.querySelector('button').focus();
  }

  fetch('content/analytics.json')
    .then(response => response.ok ? response.json() : null)
    .then(config => {
      if (!config?.enabled || !/^G-[A-Z0-9]+$/.test(config.measurement_id || '')) return;
      measurementId = config.measurement_id;
      const settings = document.getElementById('pc-privacy-settings');
      settings.hidden = false;
      settings.addEventListener('click', () => showPanel(settings));
      const choice = readPreference();
      if (choice === 'yes') start();
      else if (choice !== 'no') showPanel();
    })
    .catch(() => { /* El sitio y el contacto funcionan sin estadísticas. */ });

  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (link.hasAttribute('data-report-link')) emit('mapping_report_click');
    else if (href === 'mailto:redpuconcreativo@gmail.com') emit('contact_email_click');
    else if (href === 'https://www.instagram.com/pucon.creativo/') emit('instagram_click');
    else if (href === '#participa') emit('contact_section_click');
  });
  document.addEventListener('submit', event => {
    if (event.target.matches('.contact-form')) emit('contact_form_attempt');
  });
})();
