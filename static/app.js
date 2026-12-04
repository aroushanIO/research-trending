const icons = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  moon: '<path d="M20.9 13.15A9 9 0 0 1 10.85 3.1 9 9 0 1 0 20.9 13.15Z"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  external: '<path d="M7 17 17 7M7 7h10v10"/>',
  back: '<path d="M19 12H5m6 6-6-6 6-6"/>',
  bookmark: '<path d="M6 5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15l-6-4-6 4V5Z"/>',
  arrowUp: '<path d="M12 19V5m-5 5 5-5 5 5"/>',
  calendar: '<rect x="4" y="6" width="16" height="15" rx="3"/><path d="M8 3v5m8-5v5M4 11h16"/>',
  document: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm7 0v6h5M9 13h6m-6 4h6"/>',
};

const icon = (name, size = 18) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const date = (value, options = { month: 'short', day: 'numeric', year: 'numeric' }) =>
  value ? new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(value + 'T00:00:00Z')) : '';
const compactDate = value => date(value, { month: 'short', day: 'numeric' });
const staticMode = document.documentElement.dataset.mode === 'static';
const basePath = new URL('.', import.meta.url).pathname;
const savedPath = basePath + (staticMode ? '?view=saved' : 'saved');
const tutorialsPath = basePath + (staticMode ? '?view=tutorials' : 'tutorials');
const paperPath = id => basePath + (staticMode ? '?paper=' : 'paper/') + encodeURIComponent(id);
const arxivUrl = (id, type = 'abs') => 'https://arxiv.org/' + type + '/' + id.split('/').map(encodeURIComponent).join('/');
const main = document.querySelector('#main');
const periods = ['daily', 'weekly', 'monthly'];
const topics = ['All topics', 'Robotics', 'Machine Learning', 'Computer Vision', 'Language Models', 'AI Agents'];
const PAGE_SIZE = 12;
const tutorials = [
  {
    topic: 'Artificial intelligence',
    lessons: [
      {
        title: 'LLM Course',
        provider: 'Hugging Face',
        url: 'https://huggingface.co/learn/llm-course/chapter1/1',
        description: 'Run a pretrained Transformer on a text classification task and compare how it labels two inputs.',
      },
      {
        title: 'Agents Course',
        provider: 'Hugging Face',
        url: 'https://huggingface.co/learn/agents-course/unit0/introduction',
        description: 'Build a small agent with a tool it can call, then trace when it chooses to use the tool.',
      },
    ],
  },
  {
    topic: 'Machine learning',
    lessons: [
      {
        title: 'Machine Learning Crash Course',
        provider: 'Google',
        url: 'https://developers.google.com/machine-learning/crash-course',
        description: 'Start with linear regression and see how a model’s loss changes as its predictions improve.',
      },
      {
        title: 'Getting Started with scikit-learn',
        provider: 'scikit-learn',
        url: 'https://scikit-learn.org/stable/getting_started.html',
        description: 'Fit a classifier, make predictions, and use cross-validation to check how it performs on held-out data.',
      },
    ],
  },
  {
    topic: 'Robotics',
    lessons: [
      {
        title: 'ROS 2 Tutorials',
        provider: 'Open Robotics',
        url: 'https://docs.ros.org/en/jazzy/Tutorials.html',
        description: 'Use turtlesim to explore how ROS 2 nodes publish and subscribe to messages without a physical robot.',
      },
      {
        title: 'Modern Robotics',
        provider: 'Northwestern University',
        url: 'https://modernrobotics.northwestern.edu/nu-gm-book-resource/',
        description: 'Work through the forward kinematics examples to predict where a robot arm’s tip will be for a set of joint angles.',
      },
    ],
  },
];
const promptWords = new Set(('a an and are about based best can could find for from get give github good i ' +
  'in is like me of on or open please project projects repo repos repositories repository search show source ' +
  'the to tools top use want whats what would with that').split(' '));
let period = 'weekly';
let topic = topics[0];
let search = '';
let visible = PAGE_SIZE;
let routeController;
let saved = readSaved();

function readSaved() {
  try {
    const value = JSON.parse(localStorage.getItem('trending-paper-saved') || '[]');
    return new Map(value.map(paper => [paper.id, paper]));
  } catch {
    return new Map();
  }
}

function toggleSaved(paper) {
  if (saved.has(paper.id)) saved.delete(paper.id);
  else saved.set(paper.id, paper);
  try { localStorage.setItem('trending-paper-saved', JSON.stringify([...saved.values()])); } catch {}
}

const themeToggle = document.querySelector('#theme-toggle');
const themePreference = matchMedia('(prefers-color-scheme: dark)');
const currentTheme = () => document.documentElement.dataset.theme || (themePreference.matches ? 'dark' : 'light');
function updateThemeButton() {
  document.documentElement.toggleAttribute('data-system-dark', themePreference.matches);
  const dark = currentTheme() === 'dark';
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
  themeToggle.innerHTML = icon(dark ? 'sun' : 'moon');
  themeToggle.setAttribute('aria-label', label);
  themeToggle.title = label;
}
themePreference.addEventListener('change', updateThemeButton);
themeToggle.addEventListener('click', () => {
  const theme = currentTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('trending-paper-theme', theme); } catch {}
  updateThemeButton();
});
updateThemeButton();

async function api(path, signal) {
  if (staticMode) {
    const [resource, query] = path.split('?');
    const params = new URLSearchParams(query);
    const id = params.get('id');
    const file = resource === 'feed'
      ? 'feeds/' + params.get('period')
      : 'papers/' + encodeURIComponent(id.replace('/', '~'));
    const response = await fetch(basePath + 'data/' + file + '.json', { signal });
    if (response.ok) {
      const data = await response.json();
      return resource === 'feed' ? data : data[resource];
    }
    const bookmark = saved.get(id);
    if (response.status === 404 && bookmark) {
      if (resource === 'paper') return bookmark;
      const abstract = bookmark.abstract;
      return { kind: 'abstract', paragraphs: [abstract], words: abstract.trim().split(/\s+/).length };
    }
    throw new Error(response.status === 404 && id
      ? 'This paper is outside the current edition.'
      : 'The published rankings are temporarily unavailable.');
  }
  const response = await fetch('/api/' + path, { signal });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

function navigate(url, { replace = false, top = true } = {}) {
  if (replace) history.replaceState(null, '', url);
  else history.pushState(null, '', url);
  render();
  if (top) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const link = event.target.closest('a[data-nav]');
  if (!link) return;
  event.preventDefault();
  navigate(link.getAttribute('href'));
});
window.addEventListener('popstate', () => render());

function status(heading, copy, action = '') {
  return `<div class="status"><strong>${escape(heading)}</strong><p>${escape(copy)}</p>${action}</div>`;
}

function authorLine(authors) {
  if (!authors.length) return '';
  return authors.slice(0, 3).join(', ') + (authors.length > 3 ? ` +${authors.length - 3}` : '');
}

function bookmarkButton(paper, withText = false) {
  const active = saved.has(paper.id);
  const label = active ? 'Remove from saved papers' : 'Save paper';
  return `<button type="button" class="bookmark ${withText ? 'button secondary' : 'icon-button'}" data-bookmark="${escape(paper.id)}" aria-label="${label}" aria-pressed="${active}" title="${label}">${icon('bookmark')}${withText ? (active ? 'Saved' : 'Save paper') : ''}</button>`;
}

function rows(papers, showRank) {
  return `<ul class="papers">${papers.map(paper => `
    <li class="paper-row">
      ${showRank ? `<span class="rank" aria-label="Rank ${paper.rank}">${String(paper.rank).padStart(2, '0')}</span>` : ''}
      <div class="paper-info">
        <a class="paper-title" href="${paperPath(paper.id)}" data-nav>${escape(paper.title)}</a>
        <p class="byline">${escape(authorLine(paper.authors))}${paper.authors.length && paper.published ? '<span aria-hidden="true">·</span>' : ''}${escape(compactDate(paper.published))}</p>
        <p class="abstract-preview">${escape(paper.abstract)}</p>
        <div class="tags">${paper.topics.slice(0, 2).map(name => `<span>${escape(name)}</span>`).join('')}</div>
      </div>
      <div class="row-actions">
        ${paper.votes == null ? '' : `<span class="votes" aria-label="${paper.votes} community upvotes" title="Hugging Face upvotes">${icon('arrowUp', 14)}${paper.votes}</span>`}
        ${bookmarkButton(paper)}
      </div>
    </li>`).join('')}</ul>`;
}

function feedUrl(nextPeriod = period) {
  return basePath + (nextPeriod === 'weekly' ? '' : '?period=' + nextPeriod);
}

async function findRepositories(prompt, signal) {
  const words = prompt.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}+#]*(?:[-.][\p{L}\p{N}+#]+)*/gu) || [];
  const keywords = [...new Set(words.filter(word => !promptWords.has(word)))].slice(0, 6);
  if (!keywords.length) throw new Error('Enter a topic, language, or project name.');

  async function searchRepositories(terms) {
    const query = new URLSearchParams({
      q: terms.join(' ') + ' in:name,description,readme fork:false archived:false',
      per_page: '3',
    });
    const endpoint = staticMode
      ? 'https://api.github.com/search/repositories?' + query
      : '/api/repositories?' + new URLSearchParams({ keywords: terms.join(' ') });
    const response = await fetch(endpoint, {
      signal,
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (response.status === 403 || response.status === 429) {
      throw new Error('GitHub search is temporarily rate limited. Try again shortly.');
    }
    if (!response.ok) throw new Error('GitHub search is temporarily unavailable. Try again.');
    return (await response.json()).items.filter(repo => /^[\w.-]+\/[\w.-]+$/.test(repo.full_name));
  }

  const matches = await searchRepositories(keywords);
  return matches.length || keywords.length < 3 ? matches : searchRepositories(keywords.slice(0, 2));
}

function wireRepositorySearch(input, signal) {
  const button = document.querySelector('#repo-search-toggle');
  const dialog = document.querySelector('#repo-search-dialog');
  const form = dialog.querySelector('form');
  const prompt = form.querySelector('input');
  const output = dialog.querySelector('#repo-search-results');
  let request;
  let displayedPrompt;

  async function load() {
    const query = prompt.value.trim();
    if (!query) return;
    request?.abort();
    request = new AbortController();
    const localSignal = request.signal;
    const lookupSignal = AbortSignal.any([localSignal, signal, AbortSignal.timeout(12000)]);
    displayedPrompt = query;
    output.setAttribute('aria-busy', 'true');
    output.innerHTML = status('Searching GitHub…', 'Looking for public repositories.');
    try {
      const repositories = await findRepositories(query, lookupSignal);
      if (localSignal.aborted || signal.aborted) return;
      output.innerHTML = repositories.length ? `<ul class="repo-results">${repositories.map(repo => `
        <li>
          <a href="https://github.com/${repo.full_name}" target="_blank" rel="noopener">${escape(repo.full_name)} ${icon('external', 15)}</a>
          ${repo.description ? `<p>${escape(repo.description)}</p>` : ''}
          <span class="repo-stars">${icon('star', 14)} ${Number(repo.stargazers_count).toLocaleString()} stars</span>
        </li>`).join('')}</ul>` : status('No repositories found', 'Try a shorter prompt or a more specific topic.');
    } catch (error) {
      if (localSignal.aborted || signal.aborted) return;
      displayedPrompt = undefined;
      output.innerHTML = status('Search unavailable', error.name === 'TimeoutError' || error instanceof TypeError
        ? 'Could not reach GitHub. Try again.' : error.message);
    } finally {
      if (!localSignal.aborted && !signal.aborted) output.setAttribute('aria-busy', 'false');
    }
  }

  button.addEventListener('click', () => {
    const query = input.value.trim();
    prompt.value = query || prompt.value;
    dialog.showModal();
    if (query && (query !== displayedPrompt || output.getAttribute('aria-busy') === 'true')) load();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    load();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    dialog.close();
  });
  dialog.querySelector('.repo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => request?.abort());
}

async function renderFeed(signal) {
  const requested = new URLSearchParams(location.search).get('period');
  period = periods.includes(requested) ? requested : 'weekly';
  document.title = 'Trending Paper — Explore research';
  main.innerHTML = `
    <section class="hero" aria-labelledby="hero-heading">
      <h1 id="hero-heading">Research worth <em>reading.</em></h1>
      <p>Discover trending papers in AI, machine learning, and robotics.</p>
      <form class="search" role="search">
        <label class="search-field">${icon('search', 20)}
          <input type="search" id="search" placeholder="Search papers, authors, or topics" aria-label="Search papers">
        </label>
        <button class="button primary search-submit" type="submit"><span>Find papers</span>${icon('arrow', 18)}</button>
        <button class="repo-toggle" id="repo-search-toggle" type="button" aria-label="Find GitHub repositories" aria-haspopup="dialog" title="Find GitHub repositories">${icon('star', 20)}</button>
      </form>
    </section>
    <dialog class="repo-dialog" id="repo-search-dialog" aria-labelledby="repo-search-heading">
      <div class="repo-dialog-heading">
        <h2 id="repo-search-heading">Find GitHub repositories</h2>
        <button type="button" class="icon-button repo-close" aria-label="Close repository search">${icon('close')}</button>
      </div>
      <form class="repo-form">
        <label for="repo-prompt">What are you looking for?</label>
        <input id="repo-prompt" type="search" maxlength="200" placeholder="e.g. Robotics simulation in Python" required autofocus>
        <button type="submit" class="button primary">Find repos ${icon('arrow', 16)}</button>
      </form>
      <div id="repo-search-results" aria-live="polite" aria-busy="false"></div>
    </dialog>
    <section class="feed" aria-labelledby="feed-heading">
      <div class="feed-heading">
        <div><h2 id="feed-heading" tabindex="-1">Trending papers</h2><p id="range" class="range">Ranked by community upvotes</p></div>
        <nav class="segmented" aria-label="Ranking period">${periods.map(name =>
          `<a data-nav href="${feedUrl(name)}" ${period === name ? 'aria-current="page"' : ''}>${name[0].toUpperCase() + name.slice(1)}</a>`).join('')}</nav>
      </div>
      <div class="topics" role="group" aria-label="Filter by topic">${topics.map(name => `<button type="button" data-topic="${name}" aria-pressed="${name === topic}">${name}</button>`).join('')}</div>
      <div class="list-meta"><span id="count" aria-live="polite"></span><span>Community upvotes</span></div>
      <div id="results" aria-busy="true">${status('Loading papers…', 'Fetching the latest rankings.')}</div>
    </section>`;
  const results = document.querySelector('#results');
  const input = document.querySelector('#search');
  const count = document.querySelector('#count');
  input.value = search;
  wireRepositorySearch(input, signal);
  let papers = [];

  function updateList() {
    const query = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const filtered = papers.filter(paper => {
      if (topic !== topics[0] && !paper.topics.includes(topic)) return false;
      const text = [paper.title, paper.abstract, ...paper.authors, ...paper.topics].join(' ').toLowerCase();
      return query.every(word => text.includes(word));
    });
    count.textContent = `${filtered.length} ${filtered.length === 1 ? 'paper' : 'papers'}`;
    results.innerHTML = filtered.length
      ? rows(filtered.slice(0, visible), true) + (visible < filtered.length
        ? '<div class="load-more"><button type="button" class="button secondary" data-more>Show more papers</button></div>'
        : '')
      : status('No papers found', query.length || topic !== topics[0]
        ? 'Try a different search or choose another topic.' : 'Check another time period for more papers.');
  }

  const load = async () => {
    results.setAttribute('aria-busy', 'true');
    try {
      const feed = await api('feed?period=' + period, signal);
      if (signal.aborted) return;
      papers = feed.papers.map((paper, index) => ({ ...paper, rank: index + 1 }));
      const range = feed.start === feed.end ? date(feed.start) : `${compactDate(feed.start)} – ${date(feed.end)}`;
      document.querySelector('#range').textContent = range + (feed.stale ? ' · Cached results' : ' · Hugging Face Papers');
      updateList();
    } catch (error) {
      if (signal.aborted) return;
      results.innerHTML = status('Rankings unavailable', error.message, '<button type="button" class="button secondary" data-retry>Try again</button>');
    } finally {
      results.setAttribute('aria-busy', 'false');
    }
  };

  input.addEventListener('input', () => {
    search = input.value;
    visible = PAGE_SIZE;
    if (papers.length) updateList();
  });
  input.form.addEventListener('submit', event => {
    event.preventDefault();
    const heading = document.querySelector('#feed-heading');
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  });
  document.querySelector('.topics').addEventListener('click', event => {
    const button = event.target.closest('[data-topic]');
    if (!button) return;
    topic = button.dataset.topic;
    visible = PAGE_SIZE;
    for (const chip of button.parentElement.children) chip.setAttribute('aria-pressed', chip === button);
    if (papers.length) updateList();
  });
  results.addEventListener('click', event => {
    if (event.target.closest('[data-retry]')) return load();
    if (event.target.closest('[data-more]')) {
      const previous = visible;
      visible += PAGE_SIZE;
      updateList();
      results.querySelectorAll('.paper-title')[previous]?.focus({ preventScroll: true });
    }
    const button = event.target.closest('[data-bookmark]');
    if (button) updateBookmark(button, papers.find(paper => paper.id === button.dataset.bookmark));
  });
  await load();
}

function updateBookmark(button, paper) {
  if (!paper) return;
  toggleSaved(paper);
  const template = document.createElement('template');
  template.innerHTML = bookmarkButton(paper, button.classList.contains('button'));
  const replacement = template.content.firstElementChild;
  button.replaceWith(replacement);
  replacement.focus({ preventScroll: true });
}

function renderSaved() {
  document.title = 'Saved papers — Trending Paper';
  main.innerHTML = `<section class="saved-page"><h1>Saved papers</h1><p class="muted">Your reading list on this device.</p><div id="saved-papers"></div></section>`;
  const container = document.querySelector('#saved-papers');
  const update = () => {
    container.innerHTML = saved.size ? rows([...saved.values()].reverse(), false)
      : status('Your reading list is empty', 'Save any paper to find it here later.',
        `<a href="${basePath}" data-nav class="button secondary">Explore papers</a>`);
  };
  container.addEventListener('click', event => {
    const button = event.target.closest('[data-bookmark]');
    if (!button) return;
    toggleSaved(saved.get(button.dataset.bookmark));
    update();
    (container.querySelector('.paper-title, .button') || main).focus({ preventScroll: true });
  });
  update();
}

function renderTutorials() {
  document.title = 'Tutorials — Trending Paper';
  main.innerHTML = `<section class="tutorials-page" aria-labelledby="tutorials-heading">
    <header class="tutorials-intro">
      <h1 id="tutorials-heading">Tutorials</h1>
      <p>Practice the ideas behind papers in AI, machine learning, and robotics.</p>
    </header>
    ${tutorials.map(({ topic, lessons }, index) => `
      <section class="tutorial-group" aria-labelledby="tutorial-topic-${index}">
        <h2 id="tutorial-topic-${index}">${escape(topic)}</h2>
        <ul class="tutorial-list">${lessons.map(lesson => `
          <li>
            <p class="tutorial-provider">${escape(lesson.provider)}</p>
            <h3><a href="${escape(lesson.url)}" target="_blank" rel="noopener">${escape(lesson.title)} ${icon('external', 16)}</a></h3>
            <p>${escape(lesson.description)}</p>
          </li>`).join('')}</ul>
      </section>`).join('')}
  </section>`;
}

async function renderPaper(id, signal) {
  document.title = 'Paper summary — Trending Paper';
  const back = `<a class="back" data-nav href="${feedUrl()}">${icon('back', 16)} Back to rankings</a>`;
  main.innerHTML = `<div class="reader">${back}${status('Opening paper…', 'Fetching paper information.')}</div>`;
  let paper;
  try {
    paper = await api('paper?id=' + encodeURIComponent(id), signal);
  } catch (error) {
    const original = `<a href="${arxivUrl(id)}" class="button secondary" target="_blank" rel="noopener">Read on arXiv ${icon('external', 17)}</a>`;
    if (!signal.aborted) main.innerHTML = `<div class="reader">${back}${status('Paper unavailable', error.message, original)}</div>`;
    return;
  }
  if (signal.aborted) return;
  document.title = paper.title + ' — Trending Paper';
  main.innerHTML = `<article class="reader">
    ${back}
    <header class="reader-heading">
      <div class="tags">${paper.topics.map(name => `<span>${escape(name)}</span>`).join('')}</div>
      <h1>${escape(paper.title)}</h1>
      ${paper.authors.length > 6
        ? `<details class="reader-authors"><summary>${escape(authorLine(paper.authors))}</summary><p>${escape(paper.authors.join(', '))}</p></details>`
        : `<p class="reader-authors">${escape(paper.authors.join(', '))}</p>`}
    </header>
    <div class="reader-grid">
      <section class="summary" aria-labelledby="summary-heading">
        <div class="summary-heading"><h2 id="summary-heading">Paper summary</h2><span id="summary-length"></span></div>
        <div id="summary-content" aria-live="polite" aria-busy="true">${status('Preparing a summary…', 'Reading the paper. This may take a moment.')}</div>
      </section>
      <aside class="source-panel" aria-label="Original paper and details">
        <div class="source-title"><span class="source-icon">${icon('document', 20)}</span><h2>Original paper</h2></div>
        <a class="button primary" href="${arxivUrl(id)}" target="_blank" rel="noopener">Read on arXiv ${icon('external', 17)}</a>
        <a class="button secondary" href="${arxivUrl(id, 'pdf')}" target="_blank" rel="noopener">Open PDF ${icon('external', 17)}</a>
        <dl><div><dt>arXiv ID</dt><dd>${escape(id)}</dd></div>${paper.published ? `<div><dt>Published</dt><dd>${escape(date(paper.published))}</dd></div>` : ''}</dl>
        ${bookmarkButton(paper, true)}
      </aside>
    </div>
  </article>`;
  document.querySelector('.source-panel').addEventListener('click', event => {
    const button = event.target.closest('[data-bookmark]');
    if (button) updateBookmark(button, paper);
  });
  const content = document.querySelector('#summary-content');
  const length = document.querySelector('#summary-length');
  const load = async () => {
    content.setAttribute('aria-busy', 'true');
    try {
      const summary = await api('summary?id=' + encodeURIComponent(id), signal);
      if (signal.aborted) return;
      length.textContent = `${summary.words} words`;
      const label = {
        abstract: 'Author abstract · Full-text summary unavailable',
        extractive: 'Selected excerpts from the paper',
        ai: 'AI-generated from the paper',
      }[summary.kind];
      content.innerHTML = `<p class="summary-label">${label}</p><div class="summary-prose">${summary.paragraphs.map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}</div>`;
    } catch (error) {
      if (signal.aborted) return;
      content.innerHTML = status('Summary unavailable', error.message, '<button type="button" class="button secondary" data-retry>Try again</button>');
    } finally {
      content.setAttribute('aria-busy', 'false');
    }
  };
  content.addEventListener('click', event => {
    if (event.target.closest('[data-retry]')) load();
  });
  await load();
}

function render() {
  routeController?.abort();
  routeController = new AbortController();
  const { signal } = routeController;
  const params = new URLSearchParams(location.search);
  const isSaved = staticMode ? params.get('view') === 'saved' : location.pathname === savedPath;
  const isTutorials = staticMode ? params.get('view') === 'tutorials'
    : location.pathname === tutorialsPath || location.pathname === tutorialsPath + '/';
  const paperRoute = basePath + 'paper/';
  const isPaper = staticMode ? params.has('paper') : location.pathname.startsWith(paperRoute);
  for (const [selector, active] of [
    ['#explore-link', !isSaved && !isTutorials && !isPaper],
    ['#tutorials-link', isTutorials && !isPaper],
    ['#saved-link', isSaved && !isPaper],
  ]) {
    const link = document.querySelector(selector);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (isPaper) {
    try {
      const id = staticMode ? params.get('paper') : decodeURIComponent(location.pathname.slice(paperRoute.length));
      if (!/^(?:\d{4}\.\d{4,5}|[a-z][a-z.-]+\/\d{7})$/.test(id)) throw new Error('Invalid arXiv ID');
      renderPaper(id, signal);
    } catch {
      main.innerHTML = status('Invalid paper link', 'Open a paper from the rankings.');
    }
  } else if (isTutorials) {
    renderTutorials();
  } else if (isSaved) {
    renderSaved();
  } else {
    renderFeed(signal);
  }
}
const navigationPaths = { 'saved-link': savedPath, 'tutorials-link': tutorialsPath };
for (const link of document.querySelectorAll('.topbar a[data-nav], .footer a[data-nav]')) {
  link.href = navigationPaths[link.id] ?? basePath;
}
render();
