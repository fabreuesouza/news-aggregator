// ─── Feed sources por categoria ───────────────────────────────────────────────

const FEEDS = {
  'Tecnologia': [
    { name: 'The Verge',    url: 'https://www.theverge.com/rss/index.xml' },
    { name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index' },
    { name: 'Canaltech',    url: 'https://canaltech.com.br/rss/' },
  ],
  'Inteligência Artificial': [
    { name: 'MIT Tech Review', url: 'https://www.technologyreview.com/feed/' },
    { name: 'VentureBeat AI',  url: 'https://venturebeat.com/category/ai/feed/' },
    { name: 'The Decoder',     url: 'https://the-decoder.com/feed/' },
  ],
  'Newsletters IA': [
    { name: 'TLDR AI',        url: 'https://tldr.tech/api/rss/ai' },
    { name: 'AI for Work',    url: 'https://aiforwork.beehiiv.com/feed' },
    { name: 'AI Weekly',      url: 'https://aiweekly.co/feed' },
    { name: 'AI by Aakash',   url: 'https://aibyaakash.substack.com/feed' },
    { name: 'The Superpower', url: 'https://rss.beehiiv.com/feeds/GcFiF2T4I5.xml' },
    { name: 'AIDrops',        url: 'https://rss.beehiiv.com/feeds/HyKLgoD8b4.xml' },
    { name: 'Edney Interney', url: 'https://interney.substack.com/feed' },
  ],
  'Política Brasileira': [
    { name: 'G1 Política', url: 'https://g1.globo.com/rss/g1/politica/' },
    { name: 'Folha',       url: 'https://feeds.folha.uol.com.br/poder/rss091.xml' },
    { name: 'UOL',         url: 'https://rss.uol.com.br/feed/noticias.xml' },
  ],
  'Mundo': [
    { name: 'BBC News',   url: 'http://feeds.bbci.co.uk/news/world/rss.xml' },
    { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
    { name: 'Reuters',    url: 'https://feeds.reuters.com/reuters/topNews' },
  ],
  'Economia': [
    { name: 'InfoMoney',      url: 'https://www.infomoney.com.br/feed/' },
    { name: 'G1 Economia',    url: 'https://g1.globo.com/rss/g1/economia/' },
    { name: 'Valor Econômico', url: 'https://valor.globo.com/rss/' },
  ],
};

// ─── Proxy ────────────────────────────────────────────────────────────────────

function proxyUrl(feedUrl) {
  return `/proxy?url=${encodeURIComponent(feedUrl)}`;
}

// ─── Fetch e parse de feed ────────────────────────────────────────────────────

async function fetchFeed(source) {
  const res = await fetch(proxyUrl(source.url));
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  const parser = new DOMParser();
  const xml = parser.parseFromString(text, 'text/xml');

  // Detecta RSS 2.0 ou Atom
  const isAtom = xml.querySelector('feed') !== null;
  return isAtom ? parseAtom(xml, source.name) : parseRSS(xml, source.name);
}

function parseRSS(xml, sourceName) {
  const items = [...xml.querySelectorAll('channel > item')];
  return items.map(item => ({
    title:   getText(item, 'title'),
    link:    getText(item, 'link') || item.querySelector('link')?.textContent,
    date:    new Date(getText(item, 'pubDate') || getText(item, 'dc\\:date') || ''),
    source:  sourceName,
  })).filter(i => i.title && i.link);
}

function parseAtom(xml, sourceName) {
  const entries = [...xml.querySelectorAll('entry')];
  return entries.map(entry => {
    const link = entry.querySelector('link[rel="alternate"]')?.getAttribute('href')
              || entry.querySelector('link')?.getAttribute('href')
              || '';
    return {
      title:  getText(entry, 'title'),
      link,
      date:   new Date(getText(entry, 'updated') || getText(entry, 'published') || ''),
      source: sourceName,
    };
  }).filter(i => i.title && i.link);
}

function getText(el, tag) {
  return el.querySelector(tag)?.textContent?.trim() || '';
}

function decodeHtml(str) {
  const txt = document.createElement('textarea');
  txt.innerHTML = str;
  return txt.value;
}

// ─── Tempo relativo ───────────────────────────────────────────────────────────

function timeAgo(date) {
  if (!date || isNaN(date)) return '';
  const diff = (Date.now() - date.getTime()) / 1000;
  const fmt = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

  if (diff < 60)   return fmt.format(-Math.floor(diff), 'seconds');
  if (diff < 3600) return fmt.format(-Math.floor(diff / 60), 'minutes');
  if (diff < 86400) return fmt.format(-Math.floor(diff / 3600), 'hours');
  return fmt.format(-Math.floor(diff / 86400), 'days');
}

// ─── Render ───────────────────────────────────────────────────────────────────

function renderItems(items) {
  const feed = document.getElementById('feed');

  if (!items.length) {
    feed.innerHTML = `<div class="empty-block"><strong>Nenhuma manchete encontrada</strong>Tente atualizar ou escolha outra categoria.</div>`;
    return;
  }

  // Ordena por data, mais recente primeiro
  items.sort((a, b) => (b.date || 0) - (a.date || 0));

  feed.innerHTML = items.map(item => `
    <a class="news-item" href="${escapeAttr(item.link)}" target="_blank" rel="noopener noreferrer">
      <div class="news-title">${escapeHtml(decodeHtml(item.title))}</div>
      <div class="news-meta">
        <span class="news-source">${escapeHtml(item.source)}</span>
        ${item.date && !isNaN(item.date) ? `<span class="news-time">${timeAgo(item.date)}</span>` : ''}
      </div>
    </a>
  `).join('');
}

function renderError() {
  document.getElementById('feed').innerHTML = `
    <div class="error-block">
      <strong>Falha ao carregar manchetes</strong>
      Verifique sua conexão e tente novamente.
    </div>`;
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ─── Load categoria ───────────────────────────────────────────────────────────

async function loadCategory(category) {
  const feed = document.getElementById('feed');
  const btn = document.getElementById('refreshBtn');

  feed.innerHTML = `<div class="loading"><div class="loading-inner"><div class="spinner"></div><span>Carregando ${category}...</span></div></div>`;
  btn.classList.add('spinning');

  const sources = FEEDS[category];
  const results = await Promise.allSettled(sources.map(fetchFeed));

  const allItems = results
    .filter(r => r.status === 'fulfilled')
    .flatMap(r => r.value);

  btn.classList.remove('spinning');
  updateTimestamp();

  if (!allItems.length) {
    renderError();
    return;
  }

  renderItems(allItems);
}

// ─── UI ───────────────────────────────────────────────────────────────────────

function buildTabs() {
  const nav = document.getElementById('categories');
  const categories = Object.keys(FEEDS);

  nav.innerHTML = categories.map((cat, i) => `
    <button class="cat-btn${i === 0 ? ' active' : ''}" data-cat="${escapeAttr(cat)}">${escapeHtml(cat)}</button>
  `).join('');

  nav.addEventListener('click', e => {
    const btn = e.target.closest('.cat-btn');
    if (!btn) return;
    document.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadCategory(btn.dataset.cat);
  });
}

function updateTimestamp() {
  const el = document.getElementById('updatedTime');
  const now = new Date();
  el.textContent = `atualizado às ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
}

function setupRefreshButton() {
  document.getElementById('refreshBtn').addEventListener('click', () => {
    const active = document.querySelector('.cat-btn.active');
    if (active) loadCategory(active.dataset.cat);
  });
}

// ─── Init ─────────────────────────────────────────────────────────────────────

function init() {
  buildTabs();
  setupRefreshButton();
  loadCategory(Object.keys(FEEDS)[0]);
}

document.addEventListener('DOMContentLoaded', init);
