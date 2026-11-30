import { gsap, entranceEase } from './motion.js';

export function prepareHeadings() {
  const headings = [...document.querySelectorAll('.family h2, .routes h2, .apartments h2, .contact h2')];
  for (const heading of headings) {
    const lines = [];
    let line = document.createElement('span');
    line.className = 'heading-line__in';
    for (const child of [...heading.childNodes]) {
      if (child.nodeName === 'BR') {
        lines.push(line);
        line = document.createElement('span');
        line.className = 'heading-line__in';
      } else line.append(child);
    }
    lines.push(line);
    heading.replaceChildren(...lines.map(inner => {
      const mask = document.createElement('span');
      mask.className = 'heading-line';
      mask.append(inner);
      return mask;
    }));
  }
}

export function animateHeadings() {
  for (const heading of document.querySelectorAll('.family h2, .routes h2, .apartments h2, .contact h2')) {
    const lines = heading.querySelectorAll('.heading-line__in, .line__in');
    gsap.from(lines, {
      yPercent: 110, duration: .95, stagger: .13, ease: entranceEase,
      scrollTrigger: { trigger: heading.closest('section'), start: 'top 75%', toggleActions: 'play none none none' },
    });
  }
}
