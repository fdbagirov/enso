import { buildSectionNav } from './section-nav.js';
import './remaining.css';
import { entranceEase, gsap, ScrollTrigger } from './motion.js';
import { buildInfra } from './infra.js';
import { buildPlan } from './plan.js';

export async function setupRemaining() {
  await Promise.all([...document.querySelectorAll('[data-inline-svg]')].map(async host => {
    const response = await fetch(host.dataset.inlineSvg);
    if (response.ok) host.innerHTML = await response.text();
  }));
  const infra = buildInfra(document.querySelector('#infra'));
  const plan = buildPlan(document.querySelector('#genplan'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const section of [infra, plan]) {
    ScrollTrigger.create({
      trigger: section.root, start: 'top 80%', end: 'bottom top',
      onToggle: self => section.setActive(self.isActive),
    });
  }
  if (!reduced) {
    gsap.from('.happy__first-in, .happy__l2 .line__in, .happy__l3 .line__in', {
      yPercent: 110, duration: .95, stagger: .13, ease: entranceEase,
      scrollTrigger: { trigger: '#happy', start: 'center center', toggleActions: 'play none none none' },
    });
    gsap.from('.happy__text', {
      opacity: 0, duration: 1.3, ease: 'sine.out',
      scrollTrigger: { trigger: '#happy', start: 'center center', toggleActions: 'play none none none' },
    });
    gsap.from('.contact-body > p, .contact-form', {
      opacity: 0, duration: 1.4, stagger: .25, ease: 'sine.out',
      scrollTrigger: { trigger: '#request', start: 'top 65%', toggleActions: 'play none none none' },
    });
  }
  const header = document.querySelector('.site-header');
  document.body.prepend(header);
  const surfaces = [...document.querySelectorAll('main > section, .remaining > section, .routes, .location-stage')];
  const heroText = document.querySelector('#hero-title');
  const surfaceAt = point => surfaces.findLast(element => {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return box.top <= point && box.bottom > point &&
      style.visibility !== 'hidden' && Number(style.opacity) > 0;
  });
  let headerFrame;
  const updateHeader = () => {
    headerFrame = undefined;
    const box = header.getBoundingClientRect();
    const point = box.top + box.height / 2;
    const surface = surfaceAt(point);
    header.hidden = false;
    header.dataset.alignment = surface?.matches('.hero') && heroText.getBoundingClientRect().bottom > point ? 'center' : 'left';
    header.dataset.surface = surface?.dataset.headerTheme || 'cream';
    const navigation = document.querySelector('.section-nav');
    if (navigation) {
      const navigationBox = navigation.getBoundingClientRect();
      navigation.dataset.theme = surfaceAt(navigationBox.top + navigationBox.height / 2)?.dataset.headerTheme || 'cream';
    }
  };
  const scheduleHeader = () => {
    if (headerFrame === undefined) headerFrame = requestAnimationFrame(updateHeader);
  };
  window.addEventListener('scroll', scheduleHeader, { passive: true });
  window.addEventListener('resize', scheduleHeader);
  window.addEventListener('pageshow', scheduleHeader);
  ScrollTrigger.addEventListener('refresh', scheduleHeader);
  ScrollTrigger.create({start:0,end:'max',onUpdate:scheduleHeader});
  updateHeader();

  const form = document.querySelector('.contact-form');
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    form.querySelector('.contact-status').textContent = 'Отправка заявок пока не подключена.';
  });
  await import('./showcase.js');
  document.querySelector('#advantages button[aria-controls="adv-architecture"]').click();
  buildSectionNav(null);
  updateHeader();
  ScrollTrigger.refresh();
}
