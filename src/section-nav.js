import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function buildSectionNav(story, lenis, zoomEnd, storyLength) {
  const names = ['О проекте', 'Расположение', 'Инфраструктура', 'Генплан', 'Преимущества', 'Квартиры'];
  const root = document.createElement('nav');
  root.className = 'section-nav';
  root.setAttribute('aria-label', 'Содержание страницы');
  root.innerHTML = `<button class="section-nav__toggle" aria-label="Показать содержание" aria-expanded="false" aria-controls="section-contents">
    ${names.map(name => `<span class="section-nav__dot" aria-label="${name}"><i></i></span>`).join('')}
    </button><div class="section-nav__contents" id="section-contents" inert>
    <button class="section-nav__close" aria-label="Закрыть содержание"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 4L20 20M20 4L4 20" stroke="currentColor" stroke-width="1.5"/></svg></button><img src="/img/nav-logo.svg" width="114" height="21" alt="ЭНСО">
    ${names.map((name, i) => `<button class="section-nav__link" data-section="${i}"><span>${i + 1}</span>${name}</button>`).join('')}
    </div>`;
  document.body.append(root);
  const toggle = root.querySelector('.section-nav__toggle');
  toggle.style.width = '48px';
  toggle.style.height = '106px';
  const contents = root.querySelector('.section-nav__contents');
  const dots = [...root.querySelectorAll('.section-nav__dot')];
  const links = [...root.querySelectorAll('.section-nav__link')];
  let boundaries = [];
  const top = id => {
    const element = document.querySelector(id);
    const spacer = element.parentElement;
    const target = spacer.classList.contains('pin-spacer') ? spacer : element;
    return target.getBoundingClientRect().top + scrollY;
  };
  function measure() {
    if (!story) {
      boundaries = ['#top', '.location-journey', '#infra', '#genplan', '#advantages', '#apartments'].map(top);
      boundaries.push(document.documentElement.scrollHeight - innerHeight);
      update();
      return;
    }
    const trigger = story.scrollTrigger;
    boundaries = [trigger.start,
      trigger.start + (trigger.end - trigger.start) * zoomEnd / storyLength,
      trigger.start + (trigger.end - trigger.start) * 13.4 / storyLength,
      top('#genplan'), top('#happy'), top('#apartments'),
      Math.max(document.documentElement.scrollHeight - innerHeight, top('#apartments') + 1)];
    update();
  }
  function update() {
    if (!boundaries.length) return;
    const y = scrollY;
    let index = 0;
    boundaries.slice(0, 6).forEach((start, i) => { if (y >= start - 1) index = i; });
    const progress = gsap.utils.clamp(0, 1, (y - boundaries[index]) / Math.max(1, boundaries[index + 1] - boundaries[index]));
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === index);
      dot.style.setProperty('--progress', i < index ? 1 : i === index ? progress : 0);
    });
    links.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let expanded = false;
  let hovering = false;
  const motion = { width: 48, height: 106, velocityW: 0, velocityH: 0 };
  let targetW = 48;
  let targetH = 106;
  function setState() {
    root.style.width = Math.min(440, innerWidth - 48) + 'px';
    root.style.height = '453px';
    targetW = expanded ? Math.min(440, innerWidth - 48) : 48;
    targetH = expanded ? 453 : 106;
    root.classList.toggle('is-open', expanded);
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.inert = expanded;
    contents.inert = !expanded;
    if (reduced) {
      motion.width = targetW;
      motion.height = targetH;
      motion.velocityW = motion.velocityH = 0;
      paint();
    }
  }
  function paint() {
    const insetY = Math.max(0, (453 - motion.height) / 2);
    const insetX = Math.max(0, Math.min(440, innerWidth - 48) - motion.width);
    root.style.clipPath = `inset(${insetY}px 0 ${insetY}px ${insetX}px round 4px)`;
  }
  // Damped spring integration keeps position and velocity continuous on reversal.
  gsap.ticker.add((_, deltaMs) => {
    if (reduced) return;
    if (Math.abs(targetW - motion.width) < .05 && Math.abs(targetH - motion.height) < .05 &&
      Math.abs(motion.velocityW) < .05 && Math.abs(motion.velocityH) < .05) return;
    const dt = Math.min(deltaMs / 1000, 0.04);
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const step = dt / steps;
      motion.velocityW += ((targetW - motion.width) * 220 - motion.velocityW * 27) * step;
      motion.velocityH += ((targetH - motion.height) * 220 - motion.velocityH * 27) * step;
      motion.width += motion.velocityW * step;
      motion.height += motion.velocityH * step;
    }
    paint();
  });
  function close() {
    expanded = false;
    hovering = false;
    setState();
    toggle.focus({ preventScroll: true });
  }
  root.addEventListener('mouseenter', () => { hovering = true; setState(); });
  root.addEventListener('mouseleave', () => { hovering = false; setState(); });
  toggle.addEventListener('click', () => { expanded = true; setState(); });
  root.querySelector('.section-nav__close').addEventListener('click', close);
  root.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  links.forEach((link, index) => link.addEventListener('click', () => {
    if (lenis) lenis.scrollTo(boundaries[index]);
    else window.dispatchEvent(new CustomEvent('enso:scroll', { detail: { top: boundaries[index], duration: 1 } }));
    close();
  }));
  addEventListener('resize', setState);
  setState();
  paint();
  ScrollTrigger.addEventListener('refresh', measure);
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: update });
  measure();
}
