const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionControl = document.querySelector('.motion-control');
const stage = document.querySelector('.hero-stage');
const storageKey = 'actua-motion';
let motionChoice = readMotionChoice();

function readMotionChoice() {
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

function updateMotion() {
  const isOn = motionChoice === 'on' || (motionChoice !== 'off' && !motionQuery.matches);
  document.documentElement.dataset.motion = isOn ? 'on' : 'off';
  motionControl.textContent = isOn ? 'Pause motion' : 'Enable motion';
  if (!isOn) resetParallax();
}

motionControl.hidden = false;
updateMotion();
motionQuery.addEventListener('change', updateMotion);
motionControl.addEventListener('click', () => {
  motionChoice = document.documentElement.dataset.motion === 'on' ? 'off' : 'on';
  try {
    window.localStorage.setItem(storageKey, motionChoice);
  } catch {
    // The button still works when storage is unavailable.
  }
  updateMotion();
});

function resetParallax() {
  stage.style.removeProperty('--drift-x');
  stage.style.removeProperty('--drift-y');
}

stage.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || document.documentElement.dataset.motion !== 'on') return;

  const bounds = stage.getBoundingClientRect();
  stage.style.setProperty('--drift-x', `${((event.clientX - bounds.left) / bounds.width - .5) * 18}px`);
  stage.style.setProperty('--drift-y', `${((event.clientY - bounds.top) / bounds.height - .5) * 13}px`);
});
stage.addEventListener('pointerleave', resetParallax);

if ('IntersectionObserver' in window) {
  const stageObserver = new IntersectionObserver(([entry]) => {
    stage.toggleAttribute('data-offscreen', !entry.isIntersecting);
  });
  stageObserver.observe(stage);

  const revealObserver = new IntersectionObserver((entries, observer) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      if (document.documentElement.dataset.motion === 'on') target.setAttribute('data-visible', '');
      observer.unobserve(target);
    }
  }, { threshold: .12 });
  document.querySelectorAll('[data-reveal]').forEach((node) => revealObserver.observe(node));
}

const tabList = document.querySelector('.tour-tabs');
const tabs = [...tabList.querySelectorAll('button')];
const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
let activeIndex = 0;

function setActiveTab(index, animate = false) {
  activeIndex = index;
  tabs.forEach((tab, position) => {
    const isActive = position === index;
    tab.setAttribute('aria-selected', String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
    panels[position].hidden = !isActive;
    panels[position].toggleAttribute('data-entering', animate && isActive);
  });
}

tabList.setAttribute('role', 'tablist');
tabList.setAttribute('aria-label', 'Explore the Actua app');
tabs.forEach((tab, index) => {
  tab.setAttribute('role', 'tab');
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].setAttribute('aria-labelledby', tab.id);
  panels[index].tabIndex = 0;
  tab.addEventListener('click', () => {
    if (index !== activeIndex) setActiveTab(index, true);
  });
});
setActiveTab(activeIndex);
tabList.hidden = false;

tabList.addEventListener('keydown', (event) => {
  const directions = { ArrowLeft: -1, ArrowRight: 1 };
  const destinations = { Home: 0, End: tabs.length - 1 };
  const direction = directions[event.key];
  const destination = destinations[event.key];
  if (direction === undefined && destination === undefined) return;

  event.preventDefault();
  const next = destination ?? (activeIndex + direction + tabs.length) % tabs.length;
  if (next !== activeIndex) setActiveTab(next, true);
  tabs[next].focus();
});

document.addEventListener('animationend', ({ target, animationName }) => {
  if (animationName === 'tour-phone') target.closest('.tour-panel').removeAttribute('data-entering');
  if (animationName === 'reveal') target.removeAttribute('data-visible');
});
