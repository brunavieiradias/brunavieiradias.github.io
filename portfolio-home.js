const inlineWork = document.getElementById('work');
const workLink = document.querySelector('[data-show-work]');
const aboutDrawer = document.getElementById('about-drawer');
const aboutWindow = aboutDrawer.querySelector('.about-window');
const dockHome = document.getElementById('dock-home');
const dock = dockHome.querySelector('.portfolio-dock');
const aboutLink = dock.querySelector('[data-show-about]');
const homeLink = document.querySelector('[data-portfolio-home]');
let aboutOpener;
let aboutClosing;
const projectIds = [...inlineWork.querySelectorAll('.project-choice')].map(button => button.getAttribute('aria-controls'));

function showInlineWork(show) {
  inlineWork.hidden = !show;
  workLink.setAttribute('aria-expanded', String(show));
}

function openAboutDrawer(target, opener) {
  if (aboutDrawer.open) return;
  aboutOpener = opener;
  const alongsideProject = Boolean(activeProject);
  aboutDrawer.classList.toggle('is-project-side', alongsideProject);
  document.body.classList.toggle('about-side-open', alongsideProject);
  if (!alongsideProject) aboutDrawer.append(dock);
  aboutLink.setAttribute('aria-expanded', 'true');
  if (alongsideProject) aboutDrawer.show();
  else aboutDrawer.showModal();
  aboutWindow.scrollTop = 0;
  if (target === '#lets-connect' || target === '#contact') {
    aboutDrawer.querySelector(target)?.scrollIntoView({ block: 'start' });
  }
}

function dismissAboutDrawer() {
  if (aboutClosing) return aboutClosing;
  if (!aboutDrawer.open) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    aboutDrawer.close();
    return;
  }
  const exit = aboutWindow.animate([
    { opacity: 1, transform: 'none' },
    { opacity: 0, transform: aboutDrawer.classList.contains('is-project-side') ? 'translateX(2rem)' : 'translateY(1rem) scale(.97)' }
  ], { duration: 190, easing: 'ease-in', fill: 'forwards' });
  aboutClosing = exit.finished.then(() => {
    aboutDrawer.close();
    exit.cancel();
    aboutClosing = undefined;
  });
  return aboutClosing;
}

function syncPortfolioHash() {
  const hash = location.hash;
  const section = hash.slice(1);
  if (section === 'work' || projectIds.includes(section)) {
    showInlineWork(true);
    if (section === 'work') { inlineWork.classList.add('is-popup'); window.scrollTo({ top: 0 }); }
  } else if (section === 'about' || section === 'lets-connect' || section === 'contact') {
    openAboutDrawer(hash);
  } else if (!hash) {
    showInlineWork(false);
  }
}

workLink.addEventListener('click', async event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (aboutDrawer.open) await dismissAboutDrawer();
  if (!inlineWork.hidden) { returnHome(workLink); return; }
  showInlineWork(true);
  if (!projectIds.includes(location.hash.slice(1)) && location.hash !== '#work') {
    history.pushState(history.state, '', '#work');
  }
  inlineWork.focus({ preventScroll: true });
  inlineWork.classList.add('is-popup');
});

document.querySelectorAll('[data-show-about]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (aboutDrawer.open) dismissAboutDrawer();
    else openAboutDrawer(undefined, link);
  });
});
aboutDrawer.addEventListener('submit', event => {
  event.preventDefault();
  dismissAboutDrawer();
});
aboutDrawer.addEventListener('cancel', event => {
  event.preventDefault();
  dismissAboutDrawer();
});
aboutDrawer.addEventListener('click', event => {
  if (event.target !== aboutDrawer) return;
  const { left, right, top, bottom } = aboutDrawer.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    dismissAboutDrawer();
  }
});
aboutDrawer.addEventListener('close', () => {
  if (aboutDrawer.open) return;
  document.body.classList.remove('about-side-open');
  aboutDrawer.classList.remove('is-project-side');
  const dockHadFocus = dock.contains(document.activeElement);
  dockHome.append(dock);
  aboutLink.setAttribute('aria-expanded', 'false');
  if (dockHadFocus || document.activeElement === document.body) {
    (aboutOpener || aboutLink).focus({ preventScroll: true });
  }
  if (['#about', '#contact', '#lets-connect'].includes(location.hash)) {
    history.replaceState(history.state, '', location.pathname + location.search + (inlineWork.hidden ? '' : '#work'));
  }
});

function returnHome(focusTarget) {
  const shouldReturnToTop = Boolean(activeProject) || focusTarget === homeLink;
  setActiveProject(undefined, { updateUrl: false });
  projectReturnY = undefined;
  showInlineWork(false);
  history.replaceState(history.state, '', location.pathname + location.search);
  focusTarget.focus({ preventScroll: true });
  if (shouldReturnToTop) window.scrollTo({ top: 0 });
}

inlineWork.querySelector('[data-close-work]').addEventListener('click', () => returnHome(workLink));
homeLink.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  returnHome(homeLink);
});

window.addEventListener('hashchange', syncPortfolioHash);
syncPortfolioHash();

const finansureShowreel = document.querySelector('#finansure-showreel video');
if (finansureShowreel) {
  finansureShowreel.volume = 0.5;
  const playButton = document.querySelector('.finansure-play');
  playButton.addEventListener('click', async () => {
    try { await finansureShowreel.play(); } catch { playButton.hidden = false; }
  });
  finansureShowreel.addEventListener('play', () => { playButton.hidden = true; });
  finansureShowreel.addEventListener('pause', () => { playButton.hidden = false; finansureShowreel.controls = false; });
  finansureShowreel.parentElement.addEventListener('pointerenter', () => { if (!finansureShowreel.paused) finansureShowreel.controls = true; });
  finansureShowreel.parentElement.addEventListener('pointerleave', () => { finansureShowreel.controls = false; });
  finansureShowreel.addEventListener('ended', () => { playButton.hidden = false; finansureShowreel.controls = false; });
}

const finansurePhone = document.querySelector('.finansure-phone');
const finansureEmbed = finansurePhone?.querySelector('iframe');
if (finansureEmbed) {
  const resizePhone = () => finansureEmbed.style.setProperty('--phone-scale', finansurePhone.clientWidth * .745 / 390 * 1.3);
  new ResizeObserver(resizePhone).observe(finansurePhone);
}

document.addEventListener('portfolio-project-change', event => {
  if (!event.detail.hasProject && aboutDrawer.open && aboutDrawer.classList.contains('is-project-side')) {
    document.body.classList.remove('about-side-open');
    aboutDrawer.close();
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && aboutDrawer.open && aboutDrawer.classList.contains('is-project-side')) {
    event.preventDefault();
    event.stopPropagation();
    dismissAboutDrawer();
  }
}, true);
