import { gsap, ScrollTrigger } from './motion.js';
import './photo-parallax.css';

export function setupPhotoParallax() {
  const selectors = [
    '.family-photo > img', '.happy__photo > img', '.contact-photo > img',
    '.fan-card:not(.fan-card--center) > img', '.advantages__visual > .advantages__image',
  ];
  for (const image of document.querySelectorAll(selectors.join(','))) {
    const wrap = document.createElement('div');
    wrap.className = 'parallax-wrap';
    wrap.dataset.parallax = '';
    // Existing advantage crops are intentional. Preserve their sizing and position.
    if (!image.matches('.advantages__image')) wrap.classList.add('parallax-wrap--cover');
    image.before(wrap);
    wrap.append(image);
  }

  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.utils.toArray('[data-parallax]').forEach(wrap => {
      const image = wrap.querySelector('img');
      gsap.fromTo(image, { yPercent: -12 }, {
        yPercent: 12, ease: 'none', force3D: true,
        scrollTrigger: {
          trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: 1,
          invalidateOnRefresh: true,
          onToggle: self => { image.style.willChange = self.isActive ? 'transform' : 'auto'; },
        },
      });
    });
    return () => document.querySelectorAll('[data-parallax] img').forEach(image => {
      image.style.removeProperty('will-change');
    });
  });
  ScrollTrigger.refresh();
}
