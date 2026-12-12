// Regenerate the version archive from the app repository's changelog.
import { appendFile, readFile, writeFile } from 'node:fs/promises';

const sourceUrl = 'https://raw.githubusercontent.com/azimul-kabir/actua/main/CHANGELOG.md';
const releaseUrl = 'https://github.com/azimul-kabir/actua/releases/tag/';
const archive = new URL('../changelog.html', import.meta.url);
const versionHeading = /^## \[([\w.+-]+)\] - (\d{4}-\d{2}-\d{2})\s*$/gm;
const region = /(<!-- changelog:start -->)[\s\S]*?(<!-- changelog:end -->)/;
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
}

function inline(text) {
  const tokens = /`([^`\n]+)`|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*\n]+)\*\*/g;
  let result = '';
  let offset = 0;

  for (const token of text.matchAll(tokens)) {
    const [match, code, label, url, bold] = token;
    result += escapeHtml(text.slice(offset, token.index));
    if (code !== undefined) result += `<code>${escapeHtml(code)}</code>`;
    else if (url !== undefined) result += `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
    else result += `<strong>${escapeHtml(bold)}</strong>`;
    offset = token.index + match.length;
  }
  return result + escapeHtml(text.slice(offset));
}

function renderNotes(markdown) {
  const blocks = [];
  let block;

  for (const line of markdown.split('\n')) {
    const value = line.trim();
    if (/^\[[^\]]+\]:\s+https?:\/\//.test(value)) continue;
    if (!value) {
      block = undefined;
      continue;
    }

    const heading = value.match(/^#{3,}\s+(.+)/);
    const bullet = value.match(/^(?:[-*]|\d+\.)\s+(.+)/);
    if (heading) {
      blocks.push({ tag: 'h2', lines: [heading[1]] });
      block = undefined;
    } else if (bullet) {
      const tag = /^\d/.test(value) ? 'ol' : 'ul';
      if (block?.tag !== tag) {
        block = { tag, lines: [] };
        blocks.push(block);
      }
      block.lines.push(bullet[1]);
    } else if (block && (block.tag === 'p' || /^\s/.test(line))) {
      block.lines[block.lines.length - 1] += ` ${value}`;
    } else {
      block = { tag: 'p', lines: [value] };
      blocks.push(block);
    }
  }

  return blocks.map(({ tag, lines }) => {
    const html = tag === 'ul' || tag === 'ol'
      ? lines.map((line) => `<li>${inline(line)}</li>`).join('')
      : inline(lines[0]);
    return `<${tag}>${html}</${tag}>`;
  }).join('\n          ');
}

function renderArchive(markdown) {
  const source = markdown.replaceAll('\r\n', '\n');
  const versions = [...source.matchAll(versionHeading)];
  if (versions.length === 0) throw new Error('No dated versions found in the Actua changelog');
  if (new Set(versions.map((entry) => entry[1])).size !== versions.length) {
    throw new Error('Duplicate versions found in the Actua changelog');
  }

  return versions.map((entry, index) => {
    const [heading, version, date] = entry;
    const id = `v${version}`;
    const notes = source.slice(entry.index + heading.length, versions[index + 1]?.index);
    const prerelease = version.includes('-') ? '<span class="version-label">Prerelease</span>' : '';
    return `      <details class="release-entry" id="${id}"${index === 0 ? ' open' : ''}>
        <summary><span class="release-version">Actua ${version}</span>${prerelease}<time datetime="${date}">${dateFormat.format(new Date(date))}</time></summary>
        <div class="release-notes">
          ${renderNotes(notes)}
          <div class="release-links"><a href="#${id}">Link to ${version}</a><a href="${releaseUrl}${encodeURIComponent(id)}">GitHub release ↗</a></div>
        </div>
      </details>`;
  }).join('\n');
}

async function loadSource() {
  if (process.env.ACTUA_CHANGELOG_SOURCE) {
    return readFile(process.env.ACTUA_CHANGELOG_SOURCE, 'utf8');
  }

  try {
    const response = await fetch(sourceUrl, {
      headers: { 'User-Agent': 'actua-website' },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } catch (error) {
    console.log(`::warning::Could not read the Actua changelog: ${error.message}`);
    return null;
  }
}

const markdown = await loadSource();
const before = await readFile(archive, 'utf8');
let changed = false;
if (markdown !== null) {
  if (!region.test(before)) throw new Error('Missing changelog:start/end markers');
  const entries = renderArchive(markdown);
  const after = before.replace(region, (_, start, end) => `${start}\n${entries}\n      ${end}`);
  changed = after !== before;
  if (changed) await writeFile(archive, after);
}
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
console.log(changed ? 'Updated changelog.html' : 'No changelog changes');
