const apodData = 'https://cdn.jsdelivr.net/gh/GCA-Classroom/apod/data.json';

const spaceFacts = [
  "A day on Venus is longer than its year!",
  "There are more stars in the universe than grains of sand on all Earth's beaches.",
  "One million Earths could fit inside the Sun.",
  "Neutron stars can spin 600 times per second.",
  "The footprints on the Moon will be there for 100 million years.",
  "Space is completely silent because there's no atmosphere.",
  "The Milky Way galaxy is on a collision course with Andromeda.",
  "A spacesuit costs about $12 million dollars."
];

const getImageBtn = document.getElementById('getImageBtn');
const gallery = document.getElementById('gallery');
const statusMessage = document.getElementById('status');
const cardTemplate = document.getElementById('card');
const details = document.getElementById('details');
const media = document.getElementById('media');

document.getElementById('fact').textContent = spaceFacts[Math.floor(Math.random() * spaceFacts.length)];
getImageBtn.addEventListener('click', fetchSpaceImages);
details.querySelector('.close-btn').addEventListener('click', () => details.close());
details.addEventListener('click', event => {
  if (event.target === details) details.close();
});
details.addEventListener('close', () => media.replaceChildren()); // Stop playback on Escape too.

function isHttps(url) {
  return typeof url === 'string' && URL.canParse(url) && new URL(url).protocol === 'https:';
}

function isEntry(item) {
  return ['image', 'video'].includes(item?.media_type) && isHttps(item.url)
    && typeof item.title === 'string' && item.title.trim()
    && typeof item.date === 'string' && item.date.trim();
}

// These classroom URLs now redirect to an HTML page. NASA Science kept
// the original HD filenames but moved them into year/month folders.
function updateLegacyImage(item) {
  if (item.media_type !== 'image' || !isHttps(item.hdurl)) return item;
  const hd = new URL(item.hdurl);
  if (hd.origin !== 'https://apod.nasa.gov') return item;

  const parts = hd.pathname.match(/^\/apod\/image\/(\d{2})(\d{2})\/([\w.-]+\.jpg)$/i);
  if (!parts) return item;
  const [, year, month, filename] = parts;
  if (Number(month) < 1 || Number(month) > 12) return item;
  const date = new Date(2000 + Number(year), Number(month) - 1, 1);
  const folder = date.toLocaleString('en-US', { month: 'long' }).toLowerCase();
  const path = `science/cds/apod/apod/${date.getFullYear()}/${folder}/${filename}`;
  return {
    ...item,
    url: `https://assets.science.nasa.gov/dynamicimage/assets/${path}?w=900&fit=clip`,
    hdurl: `https://assets.science.nasa.gov/content/dam/${path}`
  };
}

async function fetchSpaceImages() {
  getImageBtn.disabled = true;
  statusMessage.textContent = 'Loading space images…';
  gallery.replaceChildren();
  try {
    const response = await fetch(apodData, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Feed unavailable');

    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('Invalid feed');
    const entries = data.filter(isEntry).map(updateLegacyImage);
    if (!entries.length) {
      statusMessage.textContent = 'No images or videos available. Try again later.';
      return;
    }

    entries.forEach(addCard);
    statusMessage.textContent = `${entries.length} ${entries.length === 1 ? 'entry' : 'entries'} loaded. Select one for details.`;
  } catch {
    statusMessage.textContent = 'Could not load the gallery. Check your connection and try again.';
  } finally {
    getImageBtn.disabled = false;
  }
}

function showImage(container, url, className, alt) {
  container.textContent = 'Preview unavailable';
  if (!isHttps(url)) return;

  const image = document.createElement('img');
  image.className = className;
  image.alt = alt;
  image.loading = 'lazy';
  image.addEventListener('error', () => image.replaceWith('Preview unavailable'));
  image.src = url;
  container.replaceChildren(image);
}

function addCard(item) {
  const card = cardTemplate.content.firstElementChild.cloneNode(true);
  const video = item.media_type === 'video';
  // The adjacent title already names the card for screen readers.
  showImage(card.querySelector('.preview'), video ? item.thumbnail_url : item.url, 'gallery-image', '');
  card.querySelector('strong').textContent = item.title;
  card.querySelector('.date').textContent = item.date;
  card.querySelector('.video-badge').hidden = !video;
  card.addEventListener('click', () => openModal(item));
  gallery.appendChild(card);
}

function openModal(item) {
  const source = document.getElementById('source');
  const url = new URL(item.url);
  media.replaceChildren();
  source.href = item.url;

  if (item.media_type === 'image') {
    showImage(media, item.url, 'modal-image', item.title);
    if (isHttps(item.hdurl)) source.href = item.hdurl;
    source.textContent = 'Open full image in a new tab';
  } else {
    source.textContent = 'Open video in a new tab';
    // Keep non-YouTube videos accessible by link without embedding an arbitrary page.
    if (url.origin === 'https://www.youtube.com' && /^\/embed\/[\w-]+$/.test(url.pathname)) {
      const player = document.createElement('iframe');
      player.src = url.origin + url.pathname;
      player.title = item.title;
      player.allowFullscreen = true;
      media.appendChild(player);
      source.href = 'https://www.youtube.com/watch?v=' + url.pathname.split('/').pop();
    }
  }

  document.getElementById('title').textContent = item.title;
  details.querySelector('.modal-date').textContent = item.date;
  details.querySelector('.modal-explanation').textContent = item.explanation || '';
  details.querySelector('.copyright').textContent = item.copyright ? '© ' + item.copyright : '';
  details.showModal();
  details.scrollTop = 0;
}
