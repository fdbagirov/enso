import { setupRemaining } from './remaining.js';
import { setupLocation } from './location.js';
import { penLettering } from './pen-lettering.js';
import { mountPenLettering } from './lettering-animation.js';
import { prepareHeadings, animateHeadings } from './heading-animation.js';
import { SCRIPTS } from './handwriting.js';
import { heroPen } from './hero-pen.js';
import { playPreloader } from './preloader.js';
import { prepareImageRendering } from './image-rendering.js';
import { setupPhotoParallax } from './photo-parallax.js';
import { entranceEase, gsap, inkTimeline, ScrollTrigger, setupMotion, setupScrollInk } from './motion.js';

if (matchMedia('(max-width:1199px), (pointer:coarse) and (max-width:1366px)').matches) {
  document.documentElement.classList.remove('is-loading');
  document.querySelector('main').inert = true;
} else {
const hero = document.querySelector('.hero');
const family = document.querySelector('.family');
const sky = hero.querySelector('.layer-sky');
const buildings = hero.querySelector('.layer-buildings');
const foreground = hero.querySelector('.layer-foreground');
const leftTrees = foreground.querySelector('.hero-trees--left');
const rightTrees = foreground.querySelector('.hero-trees--right');
const heroContent = hero.querySelector('.hero-content');
const familyPhoto = family.querySelector('.family-photo img');
prepareImageRendering();
const preloader = playPreloader(hero);

document.querySelector('.routes-signature').dataset.pen = 'routes';
const familyLettering = document.querySelector('.family-lettering');
familyLettering.dataset.pen = 'family';
familyLettering.removeAttribute('data-lettering');
for (const host of document.querySelectorAll('[data-pen]')) mountPenLettering(host, penLettering[host.dataset.pen]);
prepareHeadings();

for (const host of document.querySelectorAll('[data-lettering]')) mountLettering(host);
setupLocation();
await setupRemaining();
await preloader;
setupMotion(setupEntrances, setupParallax);
setupPhotoParallax();
document.fonts.ready.then(() => ScrollTrigger.refresh());

const menu = document.querySelector('.site-menu');
menu.querySelector('nav')?.remove();
menu.querySelector('summary').addEventListener('click', event => event.preventDefault());
menu.addEventListener('click', event => {
  if (event.target.closest('a')) menu.open = false;
});
menu.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !menu.open) return;
  menu.open = false;
  menu.querySelector('summary').focus();
});

function setupEntrances() {
  const heroArt = hero.querySelector('[data-draw="intro"]');
  const signature = inkTimeline(heroArt, { duration: 1.5, paused: true });
  const intro = gsap.timeline({ defaults: { duration: 1.5, ease: 'power3.out' } });
  intro
    .from('.site-actions', { opacity: 0, duration: .5 }, 0)
    .from('.hero-facts', { y: 12, opacity: 0, duration: .85, ease: entranceEase }, .15)
    .from('.hero-line > span', { yPercent: 110, duration: .95, stagger: .13, ease: entranceEase }, .24)
    .add(signature.paused(false), .5);

  animateHeadings();
  gsap.from('.family-intro > p', {
    y: 25,
    opacity: 0,
    duration: .85,
    stagger: .08,
    ease: entranceEase,
    scrollTrigger: { trigger: '.family', start: 'top 75%', toggleActions: 'play none none none' },
  });

  setupScrollInk(document);
  gsap.from('.fan-slot', {
    x: (_, element) => -Number(element.style.getPropertyValue('--x')),
    y: (_, element) => 570 - Number(element.style.getPropertyValue('--y')) + 30,
    opacity: 0, duration: 1.2, stagger: .08, ease: entranceEase,
    scrollTrigger: { trigger: '.routes', start: 'top 75%', toggleActions: 'play none none none' },
  });

  gsap.from('.family-stat dd > span[aria-hidden="true"]', {
    yPercent: 110,
    duration: .95,
    stagger: .13,
    ease: entranceEase,
    scrollTrigger: {
      trigger: '.family-stats',
      start: 'top 90%',
      toggleActions: 'play none none none',
      once: true,
    },
  });

}

function setupParallax(amplitude) {
  const drift = gsap.to(sky, {
    x: -25 * amplitude, duration: 22, yoyo: true, repeat: -1, ease: 'sine.inOut', paused: true,
  });
  const syncDrift = () => drift.paused(document.hidden || hero.getBoundingClientRect().bottom <= 0);
  ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top', onToggle: syncDrift });
  document.addEventListener('visibilitychange', syncDrift);
  syncDrift();

  const scroll = gsap.timeline({
    defaults: { ease: 'none', force3D: true },
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  });
  const buildingsTravel = 18 * amplitude;
  const foregroundTravel = 36 * amplitude;
  // The mobile cutouts are 77% of their layers' height. Extend them by the travelled distance.
  const cutoutHeightPercent = 77;
  scroll.to(sky, { yPercent: 16 * amplitude }, 0)
    .to(buildings, { yPercent: -buildingsTravel }, 0)
    .to(foreground, { yPercent: -foregroundTravel }, 0)
    .to(buildings.firstElementChild, { scaleY: 1 + buildingsTravel / cutoutHeightPercent }, 0)
    .to(leftTrees, { xPercent: -9 * amplitude, scaleY: 1 + foregroundTravel / cutoutHeightPercent }, 0)
    .to(rightTrees, { xPercent: 9 * amplitude, scaleY: 1 + foregroundTravel / cutoutHeightPercent }, 0)
    .to(heroContent, { yPercent: -42 * amplitude, opacity: 0 }, 0);

  const fanDepth = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.routes', start: 'top 75%', end: 'bottom bottom',
      scrub: 1, invalidateOnRefresh: true,
    },
  });
  const depthOffsets = [45, 25, 12, 25, 45];
  document.querySelectorAll('.fan-depth').forEach((layer, index) => {
    fanDepth.fromTo(layer, { y: 0 }, { y: -depthOffsets[index] * amplitude }, 0);
  });



  const pointerMedia = gsap.matchMedia();
  pointerMedia.add('(hover: hover) and (pointer: fine)', () => {
    const root = document.querySelector('.routes');
    const followers = [...root.querySelectorAll('.fan-pointer')].map((element, index) => ({
      x: gsap.quickTo(element, 'x', { duration: .8, ease: 'power3.out' }),
      y: gsap.quickTo(element, 'y', { duration: .8, ease: 'power3.out' }),
      distance: [18, 12, 7, 12, 18][index] * amplitude,
    }));
    const move = event => {
      const box = root.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width * 2 - 1;
      const y = (event.clientY - box.top) / box.height * 2 - 1;
      followers.forEach(follower => {
        follower.x(x * follower.distance);
        follower.y(y * follower.distance);
      });
    };
    const reset = () => followers.forEach(follower => { follower.x(0); follower.y(0); });
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerleave', reset);
    return () => {
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', reset);
    };
  });
  return () => {
    pointerMedia.revert();
    document.removeEventListener('visibilitychange', syncDrift);
  };
}

function mountLettering(host) {
  const { glyphs } = SCRIPTS[host.dataset.lettering];
  mountPenLettering(host, {
    viewBox: '104 -30 521 276',
    glyphs: glyphs.map((glyph, index) => ({
      ...glyph, pen: { ...heroPen[index], width: heroPen[index].width + 3 },
    })),
  });
}
}
