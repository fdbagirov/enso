import { addAmbient, startAmbient, hoverEnabled } from './ambient.js';
import './location.css';
import { gsap, ScrollTrigger } from './motion.js';

const fullMask = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';
const emptyMask = 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)';
const diagonalMask = 'polygon(35% 0%, 100% 0%, 100% 100%, 65% 100%)';

export function setupLocation() {
  const journey = document.querySelector('.location-journey');
  const stage = journey.querySelector('.location-stage');
  const slides = [...stage.querySelectorAll('.spread')];
  const tabs = [...stage.querySelectorAll('[role=tab]')];
  const marker = stage.querySelector('.location-marker');
  const counter = stage.querySelector('.location-count span');
  const card = journey.querySelector('.fan-card--center');
  const media = gsap.matchMedia();
  const unit = () => Math.min(innerWidth / 1440, innerHeight / 900);
  for (let slide = 0; slide < slides.length; slide++) {
    addAmbient(stage.querySelectorAll(`[data-amb="s${slide}-main"]`),
      { amp: 15, rot: .8, idle: { y: 5, r: .6, duration: 5.6, phase: 0 } });
    addAmbient(stage.querySelectorAll(`[data-amb="s${slide}-second"]`),
      { amp: 25, rot: 1.5, idle: { y: 5, r: .6, duration: 4.8, phase: .5 } });
    addAmbient(stage.querySelectorAll(`[data-amb="s${slide}-sticker"]`),
      { amp: 35, rot: 2, idle: { y: 5, r: .6, duration: 6, phase: .25 } });
  }
  startAmbient(unit);
  if (hoverEnabled) {
    stage.querySelectorAll('.sticker').forEach(sticker => {
      sticker.addEventListener('pointerenter', () => {
        sticker.classList.add('is-lifted');
        gsap.to(sticker, { scale: 1.03, force3D: true, duration: .5, ease: 'power3.out' });
      });
      sticker.addEventListener('pointerleave', () => {
        sticker.classList.remove('is-lifted');
        gsap.to(sticker, { scale: 1, force3D: true, duration: .6, ease: 'power3.out' });
      });
    });
  }

  // Positioning stays on the outer mask. Only the inner content participates in the cascade.
  for (const slide of slides) {
    const targets = slide.querySelectorAll('.sp-cap, .sp-line, .sp-lead, .sp-list, .collage-item');
    for (const target of targets) {
      const mask = document.createElement('div');
      mask.className = target.className + ' location-reveal-mask';
      mask.style.cssText = target.style.cssText;
      target.className = 'location-reveal';
      target.removeAttribute('style');
      // Collages contain positioned artwork and must retain their original dimensions.
      if (mask.classList.contains('collage-item')) {
        target.style.width = '100%';
        target.style.height = '100%';
      }
      target.before(mask);
      mask.append(target);
    }
  }

  const firstContent = slides[0].querySelector('.spread__content');
  const introGroups = [
    firstContent.querySelector('.sp-title'),
    document.createElement('div'),
    document.createElement('div'),
  ];
  introGroups[1].className = 'location-intro-text';
  introGroups[2].className = 'location-intro-collage';
  introGroups[1].append(...firstContent.querySelectorAll('.sp-lead, .sp-list'));
  introGroups[2].append(...firstContent.querySelectorAll('.collage-item'));
  firstContent.append(introGroups[1], introGroups[2]);

  media.add({
    motion: '(prefers-reduced-motion: no-preference)',
    reduced: '(prefers-reduced-motion: reduce)',
  }, ({ conditions }) => {
    const reduced = conditions.reduced;
    let active = 0;
    let requested = 0;
    let transitioning = false;
    let zIndex = 3;
    let pageTurn;
    let albumTrigger;
    let directAlbumNavigation = false;
    const zoom = document.createElement('div');
    zoom.className = 'location-zoom';
    zoom.innerHTML = '<img src="/img/loc/cyclist-frame0.webp" alt=""><video src="/video/loc-1.mp4" poster="/img/loc/cyclist-frame0.webp" muted loop playsinline preload="auto"></video>';
    journey.append(zoom);
    const zoomShade = document.createElement('div');
    zoomShade.className = 'location-zoom-shade';
    zoom.append(zoomShade);
    const zoomVideo = zoom.querySelector('video');
    gsap.set(zoomVideo, { opacity: 0 });
    zoomVideo.pause();
    const videos = slides.map(slide => slide.querySelector('video'));
    const revealTargets = slide => slide.querySelectorAll('.location-reveal');
    const setVideos = enabled => {
      videos.forEach((video, index) => {
        const play = enabled && index === active && !reduced && !document.hidden;
        gsap.set(video, { opacity: play ? 1 : 0 });
        if (play) video.play().catch(() => {});
        else video.pause();
      });
    };
    const updateTabs = index => {
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-selected', String(i === index));
        tab.tabIndex = i === index ? 0 : -1;
      });
      gsap.to(tabs, { opacity: i => i === index ? 1 : .4, duration: reduced ? 0 : .45 });
      gsap.to(marker, { y: tabs[index].offsetTop, duration: reduced ? 0 : .45, ease: 'power3.out' });
      counter.textContent = String(index + 1).padStart(2, '0');
      slides.forEach((slide, i) => {
        slide.inert = i !== index;
        slide.setAttribute('aria-hidden', String(i !== index));
      });
    };
    const transition = index => {
      requested = index;
      if (transitioning || index === active) return;
      transitioning = true;
      firstIntro?.kill();
      const previous = slides[active];
      const next = slides[index];
      if (index === 0) gsap.set(introGroups, { opacity: 1 });
      active = index;
      updateTabs(index);
      setVideos(true);
      gsap.set(next, { visibility: 'visible', zIndex: ++zIndex, clipPath: reduced ? fullMask : emptyMask });
      const previousBackground = previous.querySelector('.spread__bg-in');
      const nextBackground = next.querySelector('.spread__bg-in');
      const timeline = pageTurn = gsap.timeline({
        onComplete: () => {
          gsap.set(previous, { visibility: 'hidden' });
          transitioning = false;
          transition(requested);
        },
      });
      if (reduced) {
        timeline.fromTo(next, { opacity: 0 }, { opacity: 1, duration: .15 });
        return;
      }
      timeline.to(previous.querySelector('.spread__content'), { opacity: 0, duration: .45 }, 0)
        .to(next, { keyframes: { '0%': { clipPath: emptyMask }, '50%': { clipPath: diagonalMask }, '100%': { clipPath: fullMask }, ease: 'none', easeEach: 'none' }, duration: 1.25, ease: 'power3.in' }, .05)
        .fromTo(previousBackground, { scale: 1, xPercent: 0 }, { scale: 1.5, xPercent: -12, force3D: true, duration: 1.25, ease: 'power3.in' }, .05)
        .fromTo(nextBackground, { scale: 1.5, xPercent: 12 }, { scale: 1, xPercent: 0, force3D: true, duration: 1.25, ease: 'power3.in' }, .05)
        .set(revealTargets(next), { yPercent: 0, opacity: 1 }, 0)
        .fromTo(next.querySelector('.spread__content'), { opacity: 0 }, { opacity: 1, duration: .7, ease: 'power1.out' }, .85);
    };

    gsap.set(slides, { visibility: 'hidden' });
    gsap.set(slides[0], { visibility: 'visible' });
    gsap.set(stage, { autoAlpha: 0, pointerEvents: 'none' });
    gsap.set(zoom, { visibility: 'hidden' });
    updateTabs(0);
    let zoomOrigin;
    const captureOrigin = () => {
      const rect = card.getBoundingClientRect();
      const parent = journey.getBoundingClientRect();
      const width = card.offsetWidth;
      const height = card.offsetHeight;
      const rotation = parseFloat(getComputedStyle(card).rotate) || 0;
      zoomOrigin = {
        // The pinned viewport is the bottom slice of this taller section.
        x: rect.left + rect.width / 2 - parent.left - innerWidth / 2,
        y: rect.top + rect.height / 2 - parent.top - (journey.offsetHeight - innerHeight / 2),
        scaleX: width / innerWidth, scaleY: height / innerHeight, rotation,
      };
      return zoomOrigin;
    };
    const geometry = key => () => (zoomOrigin || captureOrigin())[key];
    let firstIntro;
    let opened = false;
    const revealFirst = () => {
      if (opened) return;
      opened = true;
      firstIntro?.kill();
      gsap.set(firstContent, { opacity: 1 });
      gsap.set(revealTargets(slides[0]), { yPercent: 0, opacity: 1 });
      firstIntro = gsap.timeline();
      firstIntro
        .fromTo(introGroups[0], { opacity: 0 }, {
          opacity: 1, duration: reduced ? 0 : 1.15, ease: 'sine.out',
        }, 0)
        .fromTo(introGroups[1], { opacity: 0 }, {
          opacity: 1, duration: reduced ? 0 : 1.35, ease: 'sine.out',
        }, reduced ? 0 : .35)
        .fromTo(introGroups[2], { opacity: 0 }, {
          opacity: 1, duration: reduced ? 0 : 1.8, ease: 'sine.out',
        }, reduced ? 0 : .65);
    };
    const surroundingCards = [...journey.querySelectorAll('.fan-slot')]
      .filter(slot => !slot.contains(card));
    const routeHeading = journey.querySelector('.routes h2');
    const routeNotes = journey.querySelectorAll('.routes-description, .routes-signature');
    const zoomMedia = zoom.querySelectorAll('img, video');
    const mediaScaleX = gsap.quickSetter(zoomMedia, 'scaleX');
    const mediaScaleY = gsap.quickSetter(zoomMedia, 'scaleY');
    const header = document.querySelector('.site-header');
    const logo = header.querySelector('.site-logo');
    const zoomScroll = 1.3;
    const zoomTimeline = gsap.timeline({
      onUpdate: () => {
        const progress = zoomTimeline.progress();
        const ready = progress >= .999;
        zoom.style.willChange = progress > 0 && !ready ? 'transform' : 'auto';
        const showingIntro = progress >= .72;
        // Counter-scale the media so only its crop changes, never its proportions.
        const sx = Number(gsap.getProperty(zoom, 'scaleX'));
        const sy = Number(gsap.getProperty(zoom, 'scaleY'));
        const cover = Math.max(sx, sy);
        mediaScaleX(cover / Math.max(sx, .0001));
        mediaScaleY(cover / Math.max(sy, .0001));
        stage.classList.toggle('is-zoom-overlap', !ready);
        gsap.set(stage, { autoAlpha: showingIntro ? 1 : 0, pointerEvents: ready ? 'auto' : 'none' });
        gsap.set(zoom, { visibility: ready || progress === 0 ? 'hidden' : 'visible' });
        // Transfer both surfaces in the same render, after the zoom is positioned.
        // onEnter fires before a scrubbed timeline advances and must not hide the print.
        gsap.set(card, { opacity: progress > 0 ? 0 : 1 });
        if (showingIntro) revealFirst();
        else {
          firstIntro?.kill();
          opened = false;
        }
        const photoBox = zoom.getBoundingClientRect();
        const logoBox = logo.getBoundingClientRect();
        const logoMidpoint = logoBox.top + logoBox.height / 2;
        header.toggleAttribute('data-zoom-photo', progress > 0 && !ready &&
          photoBox.top <= logoMidpoint && photoBox.bottom >= logoMidpoint &&
          photoBox.left <= logoBox.left + logoBox.width / 2 && photoBox.right >= logoBox.left + logoBox.width / 2);
        setVideos(ready);
      },
      scrollTrigger: {
        trigger: journey, start: 'bottom bottom', end: () => '+=' + innerHeight * zoomScroll,
        scrub: reduced ? true : .8,
        invalidateOnRefresh: true,
        onRefreshInit: () => { zoomOrigin = undefined; captureOrigin(); },
        onEnter: () => {
          captureOrigin();
          zoomTimeline.invalidate();
        },
        onLeaveBack: () => { gsap.set(card, { opacity: 1 }); opened = false; setVideos(false); },

      },
    });
    zoomTimeline
      .fromTo(zoom, {
        x: geometry('x'), y: geometry('y'),
        scaleX: geometry('scaleX'), scaleY: geometry('scaleY'),
        rotation: geometry('rotation'), force3D: true,
      }, {
        x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0,
        duration: 1, ease: 'power2.inOut', force3D: true,
      }, 0)
      .fromTo(surroundingCards, { x: 0, y: 0, rotation: 0, opacity: 1 }, {
        x: (_, slot) => {
          const direction = Number(slot.style.getPropertyValue('--x')) < 40 ? -1 : 1;
          // Include the diagonal of a tilted card and its nested parallax drift.
          return direction * (innerWidth + Math.hypot(slot.offsetWidth, slot.offsetHeight));
        },
        y: index => (index % 2 ? -1 : 1) * innerHeight * .3,
        rotation: (_, slot) => (Number(slot.style.getPropertyValue('--x')) < 40 ? -18 : 18),
        duration: .75, ease: 'power2.in', force3D: true, overwrite: 'auto',
      }, 0)
      .fromTo(routeHeading, { y: 0, opacity: 1 }, {
        y: () => -innerHeight * .2, opacity: 0, duration: .55, ease: 'power1.in',
      }, 0)
      .fromTo(routeNotes, { y: 0, opacity: 1 }, {
        y: () => innerHeight * .18, opacity: 0, duration: .55, ease: 'power1.in',
      }, 0)
      .fromTo(zoomShade, { opacity: 0 }, {
        opacity: .53, duration: .25, ease: 'none',
      }, .72);
    ScrollTrigger.create({
      trigger: journey, start: 'bottom bottom',
      end: () => '+=' + innerHeight * (zoomScroll + 6.5),
      pin: true, pinSpacing: true, anticipatePin: 1, invalidateOnRefresh: true,
    });
    // One pin owns both the opening transition and all album spreads.
    albumTrigger = ScrollTrigger.create({
      trigger: journey,
      start: () => zoomTimeline.scrollTrigger.end,
      end: () => '+=' + innerHeight * 6.5,

      snap: false,
      onEnter: self => {
        if (directAlbumNavigation) {
          gsap.set(stage, { autoAlpha: 1, pointerEvents: 'auto' });
          setVideos(true);
          return;
        }
        // Direct navigation beyond this section must not be captured as a zoom gesture.
        if (self.scroll() > self.end) return;
        if (zoomTimeline.progress() >= .999) {
          gsap.set(stage, { autoAlpha: 1, pointerEvents: 'auto' });
          revealFirst();
          setVideos(true);
        }
      },
      onEnterBack: () => { gsap.set(stage, { autoAlpha: 1, pointerEvents: 'auto' }); setVideos(true); },
      onLeave: () => setVideos(false),
      onLeaveBack: () => { transition(0); setVideos(false); },
      onUpdate: self => { if (self.isActive) transition(Math.min(slides.length - 1, Math.floor(self.progress * slides.length))); },
    });
    const click = event => {
      const tab = event.target.closest('[role=tab]');
      if (!tab) return;
      const index = tabs.indexOf(tab);
      directAlbumNavigation = true;
      transition(index);
      const destination = albumTrigger.start + (albumTrigger.end - albumTrigger.start) * (index + .5) / slides.length;
      window.dispatchEvent(new CustomEvent('enso:scroll', { detail: destination }));
      ScrollTrigger.update();
      directAlbumNavigation = false;
    };
    const keys = event => {
      const current = tabs.indexOf(document.activeElement);
      if (current < 0) return;
      const next = { ArrowRight: (current + 1) % 3, ArrowDown: (current + 1) % 3, ArrowLeft: (current + 2) % 3, ArrowUp: (current + 2) % 3, Home: 0, End: 2 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    };
    const visibility = () => setVideos(albumTrigger.isActive);
    stage.addEventListener('click', click);
    stage.addEventListener('keydown', keys);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      firstIntro?.kill();
      pageTurn?.kill();



      videos.forEach(video => video.pause());
      zoomVideo.pause();
      zoom.remove();
      stage.removeEventListener('click', click);
      stage.removeEventListener('keydown', keys);
      document.removeEventListener('visibilitychange', visibility);
    };
  });
}
