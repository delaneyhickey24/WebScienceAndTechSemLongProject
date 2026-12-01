import { postJson, readJson } from '../authApi.js';
/* AccessCS client-side event handlers.
   Everything interactive lives here. Without JavaScript the page shows the
   <noscript> note and the server-rendered /api/browse fallback instead. */

/* ================= Helpers ================= */
const MAX_PREVIEW = 140;
let currentUser = null;

function emptyNote(text) {
  const p = document.createElement('p');
  p.className = 'empty';
  p.textContent = text;
  return p;
}

function syncAuthUI(user) {
  currentUser = user;

  const loggedIn = Boolean(user);

  document.querySelectorAll('.submit-form').forEach(form => {
    form.hidden = !loggedIn;
  });

  document.querySelectorAll('.signin-hint').forEach(hint => {
    hint.hidden = loggedIn;
  });
}

window.addEventListener('auth-changed', event => {
  syncAuthUI(event.detail?.user ?? null);
});

/* ================= Posts ================= */
const loadItems = type =>
  fetch(`/api/data?type=${encodeURIComponent(type)}`, { credentials: 'same-origin' }).then(readJson);

function renderProjects(items) {
  const grid = document.querySelector('#projects .grid');
  grid.replaceChildren();
  if (!items.length) return grid.append(emptyNote('No projects yet.'));

  for (const item of items) {
    const card = document.createElement('article');
    card.className = 'card active project';

    if (item.image) {
      const img = document.createElement('img');
      img.className = 'thumbnail';
      img.src = item.image;
      img.alt = '';
      img.loading = 'lazy';
      img.addEventListener('error', () => img.remove());
      card.append(img);
    }

    const title = document.createElement('h3');
    title.className = 'title';
    title.textContent = item.title;

    const desc = document.createElement('p');
    desc.className = 'desc';
    desc.textContent = item.description.length > MAX_PREVIEW
      ? item.description.slice(0, MAX_PREVIEW).trimEnd() + '…'
      : item.description;

    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'info';
    more.textContent = 'View details';

    card.append(title, desc, more);
    card._item = item;
    grid.append(card);
  }
}

function renderList(sectionId, items) {
  const list = document.querySelector(`#${sectionId} .list ul`);
  list.replaceChildren();
  if (!items.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'Nothing here yet.';
    return list.append(li);
  }
  for (const item of items) {
    const li = document.createElement('li');
    const title = document.createElement('b');
    title.textContent = item.title;
    li.append(title, document.createTextNode(` ${item.description}`));
    list.append(li);
  }
}

async function loadPosts() {
  try {
    const [projects, opportunities, discussions] = await Promise.all([
      loadItems('project'), loadItems('opportunity'), loadItems('discussion'),
    ]);
    renderProjects(projects);
    renderList('opport', opportunities);
    renderList('discuss', discussions);
  } catch (error) {
    console.error(error);
    document.querySelector('#projects .grid').replaceChildren(
      emptyNote('Could not load posts. You can still use the plain version at /api/browse.')
    );
  }
}

/* ================= Submit forms ================= */
document.querySelectorAll('.submit-form').forEach(form => {
  const message = form.querySelector('.form-message');
  const button = form.querySelector('button[type="submit"]');
  const label = button.textContent;

  // Live character counter on the description box
  const textarea = form.querySelector('textarea');
  if (textarea) {
    const counter = document.createElement('span');
    counter.className = 'counter';
    textarea.closest('label').append(counter);
    const update = () => { counter.textContent = `${textarea.value.length}/${textarea.maxLength}`; };
    textarea.addEventListener('input', update);
    form.addEventListener('reset', () => setTimeout(update));
    update();
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const fields = new FormData(form);
    message.className = 'form-message';
    message.textContent = '';
    button.disabled = true;
    button.textContent = 'Submitting…';
    try {
      await postJson('/api/data', {
        type: form.dataset.type,
        title: fields.get('title'),
        description: fields.get('description'),
        image: fields.get('image') || '',
      });
      form.reset();
      message.textContent = 'Submitted.';
      await loadPosts();
    } catch (error) {
      message.classList.add('error');
      message.textContent = error.message;
    } finally {
      button.disabled = false;
      button.textContent = label;
    }
  });
});

/* ================= Details dialog ================= */
const dialog = document.querySelector('#project-dialog');
const joinLink = dialog.querySelector('.join');

// One delegated listener covers every card, including ones added later.
document.querySelector('#projects .grid').addEventListener('click', event => {
  const button = event.target.closest('button.info');
  if (!button) return;
  const item = button.closest('.card')._item;

  dialog.querySelector('#dialog-title').textContent = item.title;
  dialog.querySelector('.dialog-desc').textContent = item.description;
  const img = dialog.querySelector('.dialog-image');
  img.hidden = !item.image;
  if (item.image) img.src = item.image;

  // Join requests have no backend yet: signed-out users are sent to sign in.
  joinLink.hidden = Boolean(currentUser);
  dialog.showModal();
});

// Close on backdrop click, Close button, or the sign-in link.
dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
});

/* ================= Nav highlight ================= */
const navLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    navLinks.forEach(a => a.toggleAttribute('aria-current', a.hash === `#${entry.target.id}`));
  }
}, { rootMargin: '-40% 0px -55% 0px' });
navLinks.forEach(a => {
  const target = document.querySelector(a.hash);
  if (target) observer.observe(target);
});

loadPosts();