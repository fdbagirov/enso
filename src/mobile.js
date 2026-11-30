import './mobile.css';

export function setupMobile() {
  document.documentElement.classList.remove('is-loading');
  document.documentElement.classList.add('is-mobile');
  const header = document.querySelector('.site-header');
  document.body.prepend(header);
  header.dataset.alignment = 'left';
  document.querySelector('.site-menu').remove();
  document.querySelector('.routes-signature').textContent = 'Среда для жизни';

  // Mobile chapters flow naturally; no pinning, videos, canvas or zoom handoffs.
  const stage = document.querySelector('.location-stage');
  const album = document.createElement('div');
  album.className = 'mobile-album';
  for (const slide of stage.querySelectorAll('.spread')) {
    const article = document.createElement('article');
    article.className = 'mobile-chapter';
    article.dataset.headerTheme = 'cream';
    const title = document.createElement('h2');
    const lines = [...slide.querySelector('.sp-title').children].map(line => line.textContent.trim());
    title.textContent = lines[0] + lines[1] + ' ' + lines.slice(2).join(' ');
    const text = document.createElement('p');
    text.textContent = slide.querySelector('.sp-lead').textContent;
    article.append(title, text);
    const photos = document.createElement('div');
    photos.className = 'mobile-chapter__photos';
    for (const source of slide.querySelectorAll('.collage-item img[alt]:not([alt=""])')) {
      const image = source.cloneNode();
      image.removeAttribute('style');
      image.loading = 'lazy';
      image.decoding = 'async';
      photos.append(image);
    }
    article.append(photos);
    album.append(article);
  }
  stage.replaceWith(album);

  const infra = document.querySelector('#infra');
  const mapImage = infra.querySelector('.infra__plane img').cloneNode();
  mapImage.className = 'mobile-map';
  const infraText = infra.querySelector('.infra__text');
  infra.replaceChildren(infraText, mapImage);
  for (const row of infra.querySelectorAll('.place')) {
    const button = row.querySelector('button');
    const detail = row.querySelector('.place__more');
    detail.hidden = true;
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      detail.hidden = !open;
    });
  }

  const plan = document.querySelector('#genplan');
  const planImage = plan.querySelector('.plan__render').cloneNode();
  planImage.className = 'mobile-plan__image';
  const title = document.createElement('h2');
  title.textContent = 'Генплан квартала';
  const tabs = document.createElement('div');
  tabs.className = 'mobile-plan__tabs';
  tabs.setAttribute('aria-label', 'Выбор корпуса');
  const panels = [...plan.querySelectorAll('.bcard')];
  panels.forEach((panel, index) => {
    panel.className = 'mobile-building';
    panel.hidden = index !== 0;
    const button = document.createElement('button');
    button.textContent = panel.querySelector('h3').textContent;
    button.setAttribute('aria-controls', panel.id);
    button.setAttribute('aria-expanded', String(index === 0));
    button.addEventListener('click', () => {
      panels.forEach(p => { p.hidden = p !== panel; });
      [...tabs.children].forEach(b => b.setAttribute('aria-expanded', String(b === button)));
    });
    tabs.append(button);
  });
  plan.replaceChildren(title, planImage, tabs, ...panels);
  document.querySelector('.happy__title').innerHTML = '<span class="mobile-happy-line"><i>С</i>частье</span><span>в каждом</span><span>кадре</span>';

  const choices = [...document.querySelectorAll('.advantages__choice button')];
  const visuals = [...document.querySelectorAll('.advantages__visual')];
  const select = index => choices.forEach((button, i) => {
    button.setAttribute('aria-expanded', String(i === index));
    document.getElementById(button.getAttribute('aria-controls')).hidden = i !== index;
    visuals[i].classList.toggle('is-active', i === index);
    visuals[i].hidden = i !== index;
    visuals[i].inert = i !== index;
    visuals[i].setAttribute('aria-hidden', String(i !== index));
  });
  choices.forEach((button, i) => button.addEventListener('click', () => select(i)));
  select(0);

  const gallery = document.querySelector('.apartments__gallery');
  const cards = [...gallery.querySelectorAll('.apartment')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  const filter = value => {
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === value)));
    cards.forEach(card => { card.hidden = value !== 'all' && !card.dataset.features.split(' ').includes(value); });
    gallery.scrollLeft = 0;
  };
  filters.forEach(button => button.addEventListener('click', () => filter(button.dataset.filter)));
  document.querySelectorAll('[data-show-all]').forEach(button => button.addEventListener('click', () => filter('all')));
  document.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
    gallery.scrollBy({ left: Number(button.dataset.step) * gallery.clientWidth * .88, behavior: 'smooth' });
  }));
  const form = document.querySelector('.contact-form');
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (form.reportValidity()) form.querySelector('.contact-status').textContent = 'Отправка заявок пока не подключена.';
  });

  const sections = [...document.querySelectorAll('[data-header-theme]')];
  let scheduled = false;
  const updateHeader = () => {
    scheduled = false;
    const midpoint = header.getBoundingClientRect().top + header.offsetHeight / 2;
    const current = sections.findLast(section => {
      const rect = section.getBoundingClientRect();
      return rect.top <= midpoint && rect.bottom > midpoint;
    });
    header.dataset.surface = current?.dataset.headerTheme || 'cream';
  };
  addEventListener('scroll', () => {
    if (!scheduled) { scheduled = true; requestAnimationFrame(updateHeader); }
  }, { passive: true });
  addEventListener('resize', updateHeader);
  updateHeader();
  requestAnimationFrame(updateHeader);
}
