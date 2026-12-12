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

const toolbar = document.querySelector('.tour-toolbar');
const tabList = toolbar.querySelector('.tour-tabs');
const shareButton = toolbar.querySelector('.tour-copy-link');
const shareStatus = toolbar.querySelector('.tour-share-status');
const shareFallback = toolbar.querySelector('.tour-link-fallback');
const shareInput = shareFallback.querySelector('input');
const tabs = [...tabList.querySelectorAll('button')];
const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));
let activeIndex = -1;
const pauseBudgetDemo = initializeBudgetDemo(document.querySelector('.budget-demo'));

function setActiveTab(index, animate = false) {
  if (index === activeIndex) return;

  activeIndex = index;
  shareStatus.textContent = '';
  shareFallback.hidden = true;
  if (index !== 0) pauseBudgetDemo();
  tabs.forEach((tab, position) => {
    const isActive = position === index;
    tab.setAttribute('aria-selected', String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
    panels[position].hidden = !isActive;
    panels[position].toggleAttribute('data-entering', animate && isActive);
  });
}

function selectTab(index, historyMethod) {
  setActiveTab(index, true);
  const hash = `#${panels[index].id}`;
  if (location.hash !== hash) history[historyMethod](null, '', hash);
}

function selectLinkedTab() {
  const { hash } = location;
  const target = document.getElementById(hash.slice(1));
  const index = target ? panels.findIndex((panel) => panel.contains(target)) : -1;

  if (index < 0) {
    if (activeIndex < 0 || !hash || hash === '#screenshots') setActiveTab(0);
    return;
  }

  setActiveTab(index);
  requestAnimationFrame(() => {
    if (location.hash !== hash) return;
    const destination = target === panels[index] ? toolbar : target;
    destination.scrollIntoView({ behavior: 'instant' });
  });
}

tabList.setAttribute('role', 'tablist');
tabList.setAttribute('aria-label', 'Explore the Actua app');
tabs.forEach((tab, index) => {
  tab.setAttribute('role', 'tab');
  panels[index].setAttribute('role', 'tabpanel');
  panels[index].setAttribute('aria-labelledby', tab.id);
  panels[index].tabIndex = 0;
  tab.addEventListener('click', () => selectTab(index, 'pushState'));
});
toolbar.hidden = false;
selectLinkedTab();
window.addEventListener('hashchange', selectLinkedTab);

shareButton.addEventListener('click', async () => {
  const index = activeIndex;
  const url = new URL(`#${panels[index].id}`, location.href).href;
  try {
    await navigator.clipboard.writeText(url);
    if (index === activeIndex) shareStatus.textContent = 'Link copied.';
  } catch {
    if (index !== activeIndex) return;
    shareInput.value = url;
    shareFallback.hidden = false;
    shareInput.focus();
    shareInput.select();
  }
});

tabList.addEventListener('keydown', (event) => {
  const directions = { ArrowLeft: -1, ArrowRight: 1 };
  const destinations = { Home: 0, End: tabs.length - 1 };
  const direction = directions[event.key];
  const destination = destinations[event.key];
  if (direction === undefined && destination === undefined) return;

  event.preventDefault();
  const next = destination ?? (activeIndex + direction + tabs.length) % tabs.length;
  selectTab(next, 'replaceState');
  tabs[next].focus({ preventScroll: true });
});

document.addEventListener('animationend', ({ target, animationName }) => {
  if (animationName === 'tour-phone') target.closest('.tour-panel').removeAttribute('data-entering');
  if (animationName === 'reveal') target.removeAttribute('data-visible');
});

function initializeBudgetDemo(demo) {
  const controls = demo.querySelector('.demo-controls');
  const play = demo.querySelector('.demo-play');
  const progress = demo.querySelector('.demo-progress');
  const frames = [...demo.querySelectorAll('.demo-frame')];
  const durations = [3300, 5100];
  const stageLabels = ['Choose a category', 'Move Money', 'Check the new balances'];
  let frame = 0;
  let timer;

  function updatePlayButton() {
    const last = frame === frames.length - 1;
    const canAnimate = document.documentElement.dataset.motion === 'on';
    if (timer !== undefined) play.textContent = 'Pause demo';
    else if (last) play.textContent = canAnimate ? 'Replay demo' : 'Start over';
    else if (!canAnimate) play.textContent = 'Next step';
    else play.textContent = frame === 0 ? 'Play demo' : 'Resume demo';
  }

  function showFrame(index) {
    frame = index;
    frames.forEach((item, position) => { item.hidden = position !== index; });
    progress.textContent = `Step ${frame + 1} of ${frames.length}: ${stageLabels[frame]}`;
  }

  function pause() {
    clearTimeout(timer);
    timer = undefined;
    updatePlayButton();
  }

  function playNext() {
    if (frame === frames.length - 1) {
      pause();
      return;
    }
    timer = setTimeout(() => {
      showFrame(frame + 1);
      playNext();
    }, durations[frame]);
    updatePlayButton();
  }

  controls.hidden = false;
  showFrame(0);
  updatePlayButton();
  play.addEventListener('click', () => {
    if (timer !== undefined) {
      pause();
    } else if (document.documentElement.dataset.motion === 'on') {
      if (frame === frames.length - 1) showFrame(0);
      playNext();
    } else {
      showFrame((frame + 1) % frames.length);
      updatePlayButton();
    }
  });

  const motionObserver = new MutationObserver(pause);
  motionObserver.observe(document.documentElement, { attributeFilter: ['data-motion'] });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  return pause;
}
