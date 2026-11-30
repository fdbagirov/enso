let artworkIndex = 0;

export function mountPenLettering(host, data) {
  const make = (tag, attributes = {}) => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
    return element;
  };
  const svg = make('svg', { viewBox: data.viewBox, 'aria-hidden': 'true', fill: 'currentColor' });
  const definitions = make('defs');
  svg.append(definitions);
  const artwork = artworkIndex++;
  data.glyphs.forEach(({ d, pen }, index) => {
    const id = `pen-${artwork}-${index}`;
    const clip = make('clipPath', { id });
    clip.append(make('path', { d }));
    definitions.append(clip);
    const letter = make('g', { 'data-ink-step': '' });
    const nib = make('g', {
      'clip-path': `url(#${id})`, fill: 'none', stroke: 'currentColor',
      'stroke-width': pen.width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    });
    nib.append(...pen.strokes.map(stroke => make('path', { d: stroke, 'data-ink': '' })));
    letter.append(nib, make('path', { d, 'data-ink-solid': '', fill: 'currentColor' }));
    svg.append(letter);
  });
  host.replaceChildren(svg);
}
