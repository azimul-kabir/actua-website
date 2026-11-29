const darkTheme = window.matchMedia('(prefers-color-scheme: dark)');
const screenshotLinks = document.querySelectorAll('.screenshot-grid a');

function updateScreenshotLinks() {
  for (const link of screenshotLinks) {
    const darkSource = link.querySelector('source');
    const lightImage = link.querySelector('img');

    link.href = darkTheme.matches ? darkSource.srcset : lightImage.src;
  }
}

updateScreenshotLinks();
darkTheme.addEventListener('change', updateScreenshotLinks);
