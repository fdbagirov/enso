// Decode near-future scenes before they enter a scroll animation, without eagerly
// downloading every apartment plan and every image at page startup.
export function prepareImageRendering() {
  const scenes = document.querySelectorAll('.hero, .family-photo, .fan, .location-stage, .advantages__visuals, .happy__photo, .contact-photo');
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      target.classList.toggle('is-rendering', isIntersecting);
      if (!isIntersecting || target.dataset.imagesPrepared) continue;
      target.dataset.imagesPrepared = 'true';
      for (const image of target.querySelectorAll('img')) {
        image.loading = 'eager';
        image.decoding = 'async';
        image.decode().catch(() => {});
      }
      for (const video of target.querySelectorAll('video')) {
        video.preload = 'auto';
        video.load();
      }
    }
  }, { rootMargin: '100% 0px' });
  scenes.forEach(scene => observer.observe(scene));
}
