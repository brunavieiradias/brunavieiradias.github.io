const solutionsAssets = 'assets/solutions-massage/';
const brandViewer = document.querySelector('.brand-deck');
const brandImage = document.getElementById('solutions-brand-slide');
const brandCount = document.getElementById('solutions-brand-count');
const previousSlide = document.getElementById('solutions-brand-prev');
const nextSlide = document.getElementById('solutions-brand-next');
const brandSlides = [
  'Brand Identity Proposal for Solutions Massage by Bruna Dias',
  'Moodboard, logo, colour palette and typography',
  'Stacked and horizontal logos in sage',
  'Black logo variants',
  'White logo variants',
  'Circular mark for labels and small formats',
  'Instagram concepts featuring the therapist, Thai house and essential oils',
  'Website prototype in a laptop mockup',
  'Website prototype sections covering the studio, treatments and café',
  'Solutions Massage social profiles and posts in phone mockups',
  'English LINE welcome message and custom rich menu',
  'Thai LINE welcome message and free café drink promotion',
  'Service carousel for browsing massage treatments'
];

let slideIndex = 0;
let swipeStart;

function showBrandSlide(index) {
  slideIndex = Math.max(0, Math.min(index, brandSlides.length - 1));
  const page = slideIndex + 1;
  brandImage.src = `${solutionsAssets}proposal-${String(page).padStart(2, '0')}.jpg`;
  brandImage.alt = brandSlides[slideIndex];
  brandCount.value = `${page} of ${brandSlides.length}`;
  previousSlide.setAttribute('aria-disabled', String(slideIndex === 0));
  nextSlide.setAttribute('aria-disabled', String(slideIndex === brandSlides.length - 1));
}

previousSlide.addEventListener('click', () => showBrandSlide(slideIndex - 1));
nextSlide.addEventListener('click', () => showBrandSlide(slideIndex + 1));

brandViewer.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    event.preventDefault();
    showBrandSlide(slideIndex + (event.key === 'ArrowRight' ? 1 : -1));
  }
});

brandImage.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch' || !event.isPrimary) {
    swipeStart = undefined;
    return;
  }
  swipeStart = { x: event.clientX, y: event.clientY };
});
brandImage.addEventListener('pointercancel', () => { swipeStart = undefined; });
brandImage.addEventListener('pointerup', (event) => {
  if (!swipeStart) return;
  const dx = event.clientX - swipeStart.x;
  const dy = event.clientY - swipeStart.y;
  swipeStart = undefined;
  if (Math.abs(dx) < 45 || Math.abs(dx) <= Math.abs(dy) * 1.3) return;
  showBrandSlide(slideIndex + (dx < 0 ? 1 : -1));
});

document.querySelectorAll('[data-page-prefix]').forEach(book => {
  const pageSelect = book.querySelector('select');
  const pageImage = book.querySelector('img');
  const facingPage = book.querySelector('.facing-page');
  const startsWithSpread = book.dataset.spreadStart === '1';
  const openReport = book.querySelector('.research-open');
  const pageCount = pageSelect.options.length;
  const pageSurface = book.querySelector('.marketing-page');
  const pageStatus = book.querySelector('output');
  const previousPage = book.querySelector('[data-prev]');
  const nextPage = book.querySelector('[data-next]');
  let currentPage = 1;
  let pageTurn;
  let pageRequest = 1;
  let pageSwipe;

  function turn(direction) {
    const step = facingPage && (startsWithSpread || pageRequest > 1) ? 2 : 1;
    showPage(Math.max(1, pageRequest + direction * step));
  }

  function loadPage(page) {
    const image = new Image();
    image.src = `${book.dataset.pagePrefix}${String(page).padStart(2, '0')}.jpg`;
    return image.decode().then(() => image);
  }

  async function showPage(page) {
    if (page < 1 || page > pageCount) return;
    if (facingPage && page > 1) page -= startsWithSpread ? (page - 1) % 2 : page % 2;
    if (page === pageRequest) {
      pageSelect.value = String(page);
      return;
    }
    pageRequest = page;
    const hasFacingPage = facingPage && (startsWithSpread || page > 1) && page < pageCount;
    const hadFacingPage = facingPage && !facingPage.hidden;
    let incoming, incomingFacing;
    try {
      [incoming, incomingFacing] = await Promise.all([loadPage(page), hasFacingPage ? loadPage(page + 1) : null]);
    } catch {
      if (page === pageRequest) {
        pageRequest = currentPage;
        pageSelect.value = String(currentPage);
        pageStatus.value = `Could not load page ${page}. Try again.`;
      }
      return;
    }
    if (page !== pageRequest) return;
    if (pageTurn) {
      pageTurn.effect.target.remove();
      pageTurn.cancel();
    }
    const forward = page > currentPage;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const outgoing = (forward && facingPage && !facingPage.hidden ? facingPage : pageImage).cloneNode();
      outgoing.removeAttribute('alt');
      outgoing.setAttribute('aria-hidden', 'true');
      outgoing.classList.add('marketing-turning-page');
      if (facingPage) {
        outgoing.classList.add(hadFacingPage ? (forward ? 'turn-right' : 'turn-left') : 'turn-cover');
      }
      pageSurface.append(outgoing);
      const crossesCover = facingPage && Boolean(hadFacingPage) !== Boolean(hasFacingPage);
      const keyframes = crossesCover ? [{ opacity: 1 }, { opacity: 0 }] : [
        { transform: 'rotateY(0deg)', filter: 'brightness(1)' },
        { transform: `rotateY(${forward ? -90 : 90}deg)`, filter: 'brightness(.86)', opacity: .85 },
      ];
      pageTurn = outgoing.animate(keyframes, {
        duration: crossesCover ? 300 : 560,
        easing: 'cubic-bezier(.35, .05, .2, 1)',
        fill: 'forwards',
      });
      outgoing.style.transformOrigin = forward ? 'left center' : 'right center';
      pageTurn.onfinish = () => {
        outgoing.remove();
        pageTurn = undefined;
      };
    }
    currentPage = page;
    pageSelect.value = String(page);
    pageImage.src = incoming.src;
    pageImage.alt = `${book.getAttribute('aria-label')}, page ${page}`;
    if (facingPage) {
      if (hasFacingPage && document.activeElement === openReport) pageSurface.focus({ preventScroll: true });
      if (openReport) openReport.hidden = Boolean(hasFacingPage);
      facingPage.hidden = !hasFacingPage;
      pageSurface.classList.toggle('is-spread', Boolean(hasFacingPage));
      if (hasFacingPage) {
        facingPage.src = incomingFacing.src;
        facingPage.alt = `${book.getAttribute('aria-label')}, page ${page + 1}`;
      }
    }
    pageStatus.value = hasFacingPage ? `Pages ${page} and ${page + 1} of ${pageCount}` : `Page ${page} of ${pageCount}`;
    previousPage.setAttribute('aria-disabled', String(page === 1));
    nextPage.setAttribute('aria-disabled', String((hasFacingPage ? page + 1 : page) === pageCount));
  }

  openReport?.addEventListener('click', () => showPage(2));
  pageSelect.addEventListener('change', () => showPage(Number(pageSelect.value)));
  previousPage.addEventListener('click', () => turn(-1));
  nextPage.addEventListener('click', () => turn(1));
  pageSurface.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turn(event.key === 'ArrowRight' ? 1 : -1);
  });
  pageSurface.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    pageSwipe = { x: event.clientX, y: event.clientY };
  });
  pageSurface.addEventListener('pointercancel', () => { pageSwipe = undefined; });
  pageSurface.addEventListener('pointerup', (event) => {
    if (!pageSwipe || !event.isPrimary) return;
    const dx = event.clientX - pageSwipe.x;
    const dy = event.clientY - pageSwipe.y;
    pageSwipe = undefined;
    if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      turn(dx < 0 ? 1 : -1);
    }
  });
});

const roadmapDialog = document.querySelector('#roadmap-dialog');
const roadmapViewport = roadmapDialog.querySelector('.roadmap-detail');
const roadmapDetail = roadmapViewport.querySelector('img');
const roadmapZoom = roadmapDialog.querySelector('#roadmap-zoom');
document.querySelector('.roadmap-preview').addEventListener('click', () => {
  if (!roadmapDetail.hasAttribute('src')) roadmapDetail.src = roadmapDetail.dataset.src;
  roadmapDialog.showModal();
});
roadmapZoom.addEventListener('click', () => {
  const zoomed = roadmapViewport.classList.toggle('is-zoomed');
  roadmapZoom.setAttribute('aria-pressed', String(zoomed));
  roadmapZoom.textContent = zoomed ? 'Fit to window' : 'Zoom in';
});
