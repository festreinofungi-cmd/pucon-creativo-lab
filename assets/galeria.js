'use strict';

const gallery = document.getElementById('galeria');
if (gallery) {
  const photos = JSON.parse(gallery.querySelector('script[type="application/json"]').textContent);
  const photoLink = gallery.querySelector('.gallery-photo');
  const image = photoLink.querySelector('img');
  const caption = gallery.querySelector('.gallery-title');
  const toggle = gallery.querySelector('.gallery-toggle');
  const dots = gallery.querySelector('.gallery-dots');
  const dialog = gallery.querySelector('dialog');
  const expandedImage = dialog.querySelector('img');
  const expandedTitle = dialog.querySelector('figcaption');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const showPreviews = matchMedia('(min-width: 701px)');
  const previews = gallery.querySelectorAll('[data-gallery-preview]');
  let index = 0;
  let timer;
  let paused = reducedMotion.matches;
  let inView = false;

  function schedule() {
    clearTimeout(timer);
    if (!paused && inView && !document.hidden && !dialog.open) {
      timer = setTimeout(() => show(index + 1), 5000);
    }
  }

  function updatePreviews() {
    if (!showPreviews.matches) return;
    previews.forEach(button => {
      const offset = Number(button.dataset.galleryPreview);
      const photo = photos[(index + offset + photos.length) % photos.length];
      button.querySelector('img').src = photo.src;
      button.setAttribute('aria-label', (offset < 0 ? 'Foto anterior: ' : 'Foto siguiente: ') + photo.title);
    });
  }

  function show(next) {
    const previous = index;
    index = (next + photos.length) % photos.length;
    const { src, title, width, height } = photos[index];
    photoLink.href = src;
    photoLink.setAttribute('aria-label', 'Ampliar foto: ' + title);
    image.width = width;
    image.height = height;
    image.alt = title;
    image.src = src;
    caption.textContent = title;
    updatePreviews();
    if (previous !== index && !reducedMotion.matches && !dialog.open) {
      image.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 260 });
    }
    dots.querySelector('[aria-current="true"]')?.removeAttribute('aria-current');
    dots.children[index].setAttribute('aria-current', 'true');
    if (dialog.open) {
      expandedImage.alt = title;
      expandedImage.src = src;
      expandedTitle.textContent = title;
    }
    schedule();
  }

  function setPaused(value) {
    paused = value;
    toggle.dataset.paused = String(value);
    toggle.setAttribute('aria-label', value ? 'Reproducir carrusel' : 'Pausar carrusel');
    schedule();
  }

  for (const [position, photo] of photos.entries()) {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'gallery-dot';
    dot.setAttribute('aria-label', 'Ver foto ' + (position + 1) + ': ' + photo.title);
    dot.addEventListener('click', () => show(position));
    dots.append(dot);
  }

  gallery.querySelectorAll('[data-gallery-step]').forEach(button => {
    button.addEventListener('click', () => show(index + Number(button.dataset.galleryStep)));
  });

  photoLink.addEventListener('click', event => {
    if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    dialog.showModal();
    show(index);
  });

  dialog.querySelector('.gallery-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', schedule);

  gallery.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    show(index + (event.key === 'ArrowLeft' ? -1 : 1));
  });

  gallery.addEventListener('focusin', event => {
    if (!dialog.open && event.target !== toggle && event.target.matches(':focus-visible')) setPaused(true);
  });
  showPreviews.addEventListener('change', updatePreviews);
  toggle.addEventListener('click', () => setPaused(!paused));
  reducedMotion.addEventListener('change', () => setPaused(reducedMotion.matches));
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(gallery.querySelector('.gallery-stage'));

  show(0);
  setPaused(paused);
  gallery.querySelectorAll('[data-gallery-controls]').forEach(control => { control.hidden = false; });
}
