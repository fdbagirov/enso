import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

export { gsap, ScrollTrigger };

export const entranceEase = gsap.utils.pipe(
  progress => {
    // Invert the curve's X coordinate before sampling Y.
    let low = 0;
    let high = 1;
    for (let step = 0; step < 12; step++) {
      const t = (low + high) / 2;
      const x = 3 * (1 - t) ** 2 * t * .22 + 3 * (1 - t) * t ** 2 * .36 + t ** 3;
      if (x < progress) low = t;
      else high = t;
    }
    return (low + high) / 2;
  },
  t => 1 - (1 - t) ** 3,
);

export function setupMotion(setupEntrances, setupParallax) {
  const media = gsap.matchMedia();

  media.add('(prefers-reduced-motion: no-preference)', () => {
    const lenis = new Lenis({ lerp: .08, anchors: true });
    const tick = time => lenis.raf(time * 1000);
    lenis.on('scroll', ScrollTrigger.update);
    const jump = event => {
      const { top, duration = 0 } = typeof event.detail === 'number'
        ? { top: event.detail } : event.detail;
      lenis.scrollTo(top, {
        immediate: duration === 0, force: true, duration, lerp: duration ? 0 : undefined,
        easing: entranceEase,
      });
    };
    window.addEventListener('enso:scroll', jump);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    const cleanup = setupEntrances();

    return () => {
      cleanup?.();
      gsap.ticker.remove(tick);
      window.removeEventListener('enso:scroll', jump);
      lenis.destroy();
    };
  });

  media.add({
    desktop: '(width >= 768px)',
    mobile: '(width < 768px)',
    animate: '(prefers-reduced-motion: no-preference)',
  }, ({ conditions }) => {
    if (conditions.animate) return setupParallax(conditions.mobile ? .5 : 1);
  });
}

// Mark each pencil stroke, or a group of strokes making a single letter, as one step.
export function inkTimeline(artwork, { duration = 1.25, ...options } = {}) {
  const steps = [...artwork.querySelectorAll('[data-ink-step], [data-ink]')]
    .filter(step => !step.parentElement.closest('[data-ink-step]'));
  const durations = steps.map(step => {
    const paths = step.matches('path') ? [step] : [...step.querySelectorAll('[data-ink]')];
    const lengths = paths.map(path => ({ path, length: path.getTotalLength() }));
    return { step, lengths, weight: Math.sqrt(Math.max(...lengths.map(({ length }) => length))) };
  });
  const totalWeight = durations.reduce((total, { weight }) => total + weight, 0);
  const timeline = gsap.timeline(options);

  for (const { step, lengths, weight } of durations) {
    const elapsed = timeline.duration();
    const stepDuration = duration * weight / totalWeight;
    for (const { path, length } of lengths) {
      const dash = length + 1;
      gsap.set(path, { strokeDasharray: `${dash} ${dash}`, strokeDashoffset: dash, autoAlpha: 0 });
      timeline.set(path, { autoAlpha: 1 }, elapsed)
        .to(path, { strokeDashoffset: 0, duration: stepDuration, ease: 'none' }, elapsed);
    }
    const solid = step.querySelector('[data-ink-solid]');
    if (solid) {
      gsap.set(solid, { fillOpacity: 0 });
      timeline.to(solid, { fillOpacity: 1, duration: Math.min(stepDuration * .5, .1), ease: 'none' },
        elapsed + stepDuration * .5);
    }
  }

  return timeline;
}

export function setupScrollInk(root) {
  for (const artwork of root.querySelectorAll('[data-draw]:not([data-draw="intro"])')) {
    inkTimeline(artwork, {
      scrollTrigger: { trigger: artwork, start: 'clamp(top 75%)', toggleActions: 'play none none none' },
    });
  }
}
