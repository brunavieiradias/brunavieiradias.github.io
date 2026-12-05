const projectChoices = document.getElementById('project-choices');
const projectContact = document.getElementById('project-contact');
const projects = [...projectChoices.querySelectorAll('button[aria-controls]')].map((button) => ({
  button,
  panel: document.getElementById(button.getAttribute('aria-controls'))
}));
let activeProject;
let projectReturnY;

function setActiveProject(project, { updateUrl = true, scroll = true } = {}) {
  if (activeProject && activeProject !== project) {
    activeProject.panel.querySelectorAll('video').forEach(video => video.pause());
  }
  activeProject = project;
  const work = document.getElementById('work');
  work?.classList.add('is-popup');
  if (projectContact) projectContact.dataset.project = project?.panel.id || '';
  if (projectContact) projectContact.hidden = !project;

  for (const item of projects) {
    const expanded = item === project;
    item.panel.hidden = !expanded;
    item.button.setAttribute('aria-expanded', String(expanded));
  }

  if (updateUrl) {
    const hash = project ? `#${project.panel.id}` : document.getElementById('work') ? '#work' : '';
    history.replaceState(history.state, '', location.pathname + location.search + hash);
  }

  document.dispatchEvent(new CustomEvent('portfolio-project-change', { detail: { hasProject: Boolean(project) } }));

  if (project && scroll) {
    project.panel.focus({ preventScroll: true });
    project.panel.scrollIntoView({ block: 'start' });
  }
}

function closeActiveProject() {
  if (!activeProject) return;
  const { button } = activeProject;
  const returnY = projectReturnY ?? window.scrollY + projectChoices.getBoundingClientRect().top;
  setActiveProject(undefined);
  projectReturnY = undefined;
  button.focus({ preventScroll: true });
  window.scrollTo({ top: returnY, behavior: 'instant' });
}

for (const project of projects) {
  project.button.addEventListener('click', () => {
    if (activeProject === project) closeActiveProject();
    else {
      projectReturnY = window.scrollY;
      setActiveProject(project);
    }
  });

  for (const button of project.panel.querySelectorAll('[data-close-project]')) {
    button.addEventListener('click', closeActiveProject);
  }

  project.panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      closeActiveProject();
    }
  });
}

projectContact?.querySelector('[data-close-contact]').addEventListener('click', () => {
  projectContact.hidden = true;
  activeProject?.panel.focus();
});

function openProjectFromHash() {
  projectReturnY = undefined;
  const project = projects.find(({ panel }) => location.hash === `#${panel.id}`);
  setActiveProject(project, { updateUrl: false, scroll: Boolean(project) });
}

window.addEventListener('hashchange', openProjectFromHash);
openProjectFromHash();

document.querySelectorAll('[data-return-work]').forEach(button => {
  button.addEventListener('click', () => {
    setActiveProject(undefined, { scroll: false });
    projectReturnY = undefined;
    document.getElementById('work').hidden = false;
    document.querySelector('[data-show-work]')?.setAttribute('aria-expanded', 'true');
    document.querySelector('#trigger-solutions-massage').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});
