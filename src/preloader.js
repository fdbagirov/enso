import { gsap } from './motion.js';
import { CARDS } from './cards.js';

// Keep the final print and the live hero identical: the hero is a layered render.
export async function playPreloader(hero) {
  if (location.hash && location.hash !== '#top') {
    document.documentElement.classList.remove('is-loading');
    return;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loader = document.createElement('div');
  loader.className = 'intro-loader';
  loader.setAttribute('aria-hidden', 'true');
  const logo = document.createElement('div');
  logo.className = 'intro-loader__logo';
  const count = document.createElement('span');
  count.className = 'intro-loader__count';
  count.textContent = '0%';
  loader.append(logo, count);
  const prints = CARDS.filter(card => card.hero).slice(0, 10).map((card, index) => {
    const print = document.createElement('img');
    print.className = 'intro-loader__print';
    print.src = `/img/preloader/sharp-${index}.webp`;
    print.loading = 'eager';
    print.decoding = 'async';
    print.alt = '';
    gsap.set(print, { rotation: (index % 2 ? 1 : -1) * (3 + index % 5), opacity: 0 });
    loader.append(print);
    return print;
  });
  const finalPrint = document.createElement('div');
  finalPrint.className = 'intro-loader__final';
  const render = document.createElement('div');
  render.className = 'intro-loader__render';
  // Animate the live artwork itself; never replace it with a second rendering.
  for (const layer of hero.querySelectorAll('.hero-layer')) render.append(layer);
  finalPrint.append(render);
  loader.append(finalPrint);
  document.body.append(loader);
  const layout = () => {
    render.style.height = `${hero.offsetHeight}px`;
    finalPrint.style.height = `${hero.offsetHeight}px`;
    finalPrint.style.top = `${(innerHeight - hero.offsetHeight) / 2}px`;
    const scale = Math.min(230 / innerWidth, 300 / hero.offsetHeight);
    gsap.set(finalPrint, { scale, y: 0, rotation: -6 });
    const logoWidth = Math.min(innerWidth * .56, 860);
    logo.style.width = `${logoWidth}px`;
    logo.style.height = `${logoWidth * 26 / 140}px`;
    gsap.set(logo, { x: (innerWidth - logoWidth) / 2,
      y: (innerHeight - logoWidth * 26 / 140) / 2, scale: 1 });
  };
  layout();
  window.addEventListener('resize', layout);
  try {
    const images = [...loader.querySelectorAll('img')];
    const progress = { loaded: 0 };
    const renderCount = () => {
      count.textContent = `${Math.round(Math.min(95, progress.loaded / images.length * 95))}%`;
    };
    const decoded = new Map(images.map(image => [image, image.decode().catch(() => {}).then(() => {
      progress.loaded++;
      renderCount();
    })]));
    const ready = Promise.all([
      ...decoded.values(), document.fonts.load('400 20px "Golos Text"'),
      document.fonts.load('400 68px OpiumNew'),
    ]);
    // Deal each already-decoded print while the full-size hero loads in parallel.
    const dealWeights = prints.map((_, index) => 1.4 - .8 * index / Math.max(1, prints.length - 1));
    const totalWeight = dealWeights.reduce((sum, weight) => sum + weight, 0);
    for (const [index, print] of prints.entries()) {
      await decoded.get(print);
      gsap.set(print, { opacity: 1 });
      await gsap.fromTo(print, { scale: 1.06 }, {
        scale: 1, force3D: true, duration: reduced ? 0 : 2.5 * dealWeights[index] / totalWeight, ease: 'power2.out',
      });
    }
    await ready;
    const timeline = gsap.timeline();
    timeline.set(finalPrint, { opacity: 1 })
      .call(() => { count.textContent = '100%'; })
      .to(count, { opacity: 0, duration: reduced ? 0 : .25 })
      .to(finalPrint, {
        scale: 1, y: () => (hero.offsetHeight - innerHeight) / 2, rotation: 0,
        duration: reduced ? 0 : 1.35, ease: 'power3.inOut', force3D: true,
      }, '<')
      .to(logo, {
        x: () => document.querySelector('.site-logo').getBoundingClientRect().left,
        y: () => document.querySelector('.site-logo').getBoundingClientRect().top,
        scale: () => document.querySelector('.site-logo').getBoundingClientRect().width / logo.offsetWidth,
        duration: reduced ? 0 : 1.35, ease: 'power3.inOut', force3D: true,
      }, '<')
      .to(logo, { color: '#ffffff', duration: reduced ? 0 : .3 }, '<0.25');
    if (reduced) timeline.progress(1);
    await timeline;
  } finally {
    window.removeEventListener('resize', layout);
    hero.prepend(finalPrint);
    finalPrint.classList.add('is-settled');
    gsap.set(finalPrint, { clearProps: 'transform,top,height', opacity: 1 });
    render.style.height = '100%';
    loader.remove();
    document.documentElement.classList.remove('is-loading');
  }
}
