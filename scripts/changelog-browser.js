const filter = document.querySelector('#version-filter');
const results = document.querySelector('#version-results');
const entries = [...document.querySelectorAll('.release-entry')].map((element) => ({
  element,
  text: element.textContent.toLocaleLowerCase(),
}));

function filterVersions() {
  const words = filter.value.trim().toLocaleLowerCase().split(/\s+/);
  let count = 0;

  for (const { element, text } of entries) {
    const matches = words.every((word) => text.includes(word));
    element.hidden = !matches;
    if (matches) count += 1;
  }

  results.textContent = count === 0
    ? 'No matching releases.'
    : `${count} ${count === 1 ? 'release' : 'releases'}`;
}

function openLinkedRelease(scroll = false) {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.matches('.release-entry')) return;

  if (target.hidden) {
    filter.value = '';
    filterVersions();
  }
  target.open = true;
  if (scroll) target.scrollIntoView();
}

filter.closest('form').hidden = false;
filter.closest('form').addEventListener('submit', (event) => event.preventDefault());
filter.addEventListener('input', filterVersions);
window.addEventListener('hashchange', () => openLinkedRelease(true));
filterVersions();
openLinkedRelease(true);
