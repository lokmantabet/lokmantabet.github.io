const STORAGE_KEY = 'lokmane_eng_portfolio_data_v2';

const state = {
  data: null,
  defaultData: null,
  activeCategory: 'All',
  activeProject: null,
  mediaItems: [],
  activeMediaIndex: 0,
  lightbox: {
    scale: 1,
    x: 0,
    y: 0,
    dragging: false,
    startX: 0,
    startY: 0,
  },
};

// DOM References
const els = {
  portfolioView: document.getElementById('portfolio-view'),
  adminView: document.getElementById('admin-view'),
  brandName: document.getElementById('brand-name'),
  footerBrand: document.getElementById('footer-brand'),
  heroSubtitle: document.getElementById('hero-subtitle'),
  aboutText: document.getElementById('about-text'),
  contactEmailBtn: document.getElementById('contact-email-btn'),
  copyEmailBtn: document.getElementById('copy-email-btn'),
  footerEmail: document.getElementById('footer-email'),
  footerLinkedin: document.getElementById('footer-linkedin'),
  footerGrabcad: document.getElementById('footer-grabcad'),
  footerGithub: document.getElementById('footer-github'),
  filterBar: document.getElementById('filter-bar'),
  projectsGrid: document.getElementById('projects-grid'),
  projectCount: document.getElementById('project-count'),

  // Modal
  modal: document.getElementById('project-modal'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  modalCategoryBadge: document.getElementById('modal-category-badge'),
  modalYearBadge: document.getElementById('modal-year-badge'),
  modalMediaStage: document.getElementById('modal-media-stage'),
  modalMediaCaption: document.getElementById('modal-media-caption'),
  modalMediaThumbs: document.getElementById('modal-media-thumbs'),
  openLightboxBtn: document.getElementById('open-lightbox-btn'),
  modalTitle: document.getElementById('modal-title'),
  modalDescription: document.getElementById('modal-description'),
  modalSoftware: document.getElementById('modal-software'),
  modalMaterials: document.getElementById('modal-materials'),
  modalYear: document.getElementById('modal-year'),
  modalKeySpecs: document.getElementById('modal-key-specs'),
  modalDownloadsGroup: document.getElementById('modal-downloads-group'),
  modalDownloads: document.getElementById('modal-downloads'),

  // Lightbox
  lightbox: document.getElementById('lightbox'),
  lightboxCaption: document.getElementById('lightbox-caption'),
  lightboxViewport: document.getElementById('lightbox-viewport'),
  lightboxImg: document.getElementById('lightbox-img'),
  lbZoomIn: document.getElementById('lb-zoom-in'),
  lbZoomOut: document.getElementById('lb-zoom-out'),
  lbZoomReset: document.getElementById('lb-zoom-reset'),
  lbZoomLevel: document.getElementById('lb-zoom-level'),
  lbClose: document.getElementById('lb-close'),

  // Admin
  adminForm: document.getElementById('admin-project-form'),
  adminFormTitle: document.getElementById('admin-form-title'),
  adminCancelEditBtn: document.getElementById('admin-cancel-edit-btn'),
  adminStatus: document.getElementById('admin-status'),
  adminProjectsList: document.getElementById('admin-projects-list'),
  adminListCount: document.getElementById('admin-list-count'),
  adminExportBtn: document.getElementById('admin-export-btn'),
  adminImportInput: document.getElementById('admin-import-input'),
  adminResetBtn: document.getElementById('admin-reset-btn'),
  adminExitBtn: document.getElementById('admin-exit-btn'),
};

async function init() {
  const res = await fetch('projects.json', { cache: 'no-store' });
  state.defaultData = await res.json();

  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      state.data = JSON.parse(saved);
    } catch {
      state.data = structuredClone(state.defaultData);
    }
  } else {
    state.data = structuredClone(state.defaultData);
  }

  hydrateSiteInfo();
  bindEvents();
  handleRoute();
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
}

function hydrateSiteInfo() {
  const { site } = state.data;
  if (!site) return;
  els.brandName.textContent = site.brandName || 'VANCE.ENG';
  els.footerBrand.textContent = site.brandName || 'VANCE.ENG';
  els.heroSubtitle.textContent = site.tagline || '';
  els.aboutText.textContent = site.about || '';
  if (site.email) {
    els.contactEmailBtn.href = `mailto:${site.email}`;
    els.footerEmail.href = `mailto:${site.email}`;
  }
  if (site.linkedin) els.footerLinkedin.href = site.linkedin;
  if (site.grabcad) els.footerGrabcad.href = site.grabcad;
  if (site.github) els.footerGithub.href = site.github;
}

// ---------------------------------------------------------
// Routing (/admin, #/admin, #/project/:id)
// ---------------------------------------------------------
function isAdminRoute() {
  return (
    window.location.pathname.endsWith('/admin') ||
    window.location.hash === '#/admin' ||
    window.location.search.includes('admin=1')
  );
}

function handleRoute() {
  const hash = window.location.hash;

  if (isAdminRoute()) {
    closeProjectModal(false);
    els.portfolioView.classList.add('hidden');
    els.adminView.classList.remove('hidden');
    els.adminView.setAttribute('aria-hidden', 'false');
    renderAdminList();
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }

  els.adminView.classList.add('hidden');
  els.adminView.setAttribute('aria-hidden', 'true');
  els.portfolioView.classList.remove('hidden');
  renderProjectsGrid();

  if (hash.startsWith('#/project/')) {
    const id = hash.replace('#/project/', '');
    const proj = state.data.projects.find((p) => p.id === id);
    if (proj) {
      openProjectModal(proj, false);
      return;
    }
  }
  closeProjectModal(false);
}

// ---------------------------------------------------------
// Portfolio Grid & Filtering
// ---------------------------------------------------------
function matchesCategory(project, category) {
  if (category === 'All') return true;
  if (project.category === category) return true;
  if (Array.isArray(project.secondaryCategories) && project.secondaryCategories.includes(category)) {
    return true;
  }
  return false;
}

function renderProjectsGrid() {
  const filtered = state.data.projects.filter((p) => matchesCategory(p, state.activeCategory));
  els.projectCount.textContent = `${String(filtered.length).padStart(2, '0')} Project${filtered.length === 1 ? '' : 's'}`;

  if (filtered.length === 0) {
    els.projectsGrid.innerHTML = `
      <div style="grid-column: 1 / -1; padding: 48px; text-align: center; border: 1px dashed var(--border-strong); border-radius: var(--radius); color: var(--text-muted);">
        No projects in this category yet. Add one via <a href="#/admin" style="color: var(--accent); text-decoration: underline;">/admin</a>.
      </div>
    `;
    return;
  }

  els.projectsGrid.innerHTML = filtered
    .map((p) => {
      const hasVideo = Boolean(p.video && p.video.url);
      const hasDownloads = Array.isArray(p.downloads) && p.downloads.length > 0;
      const softwareTags = (p.specs?.software || []).slice(0, 3);
      return `
        <article class="project-card" data-project-id="${escapeHtml(p.id)}" tabindex="0" role="button" aria-label="Open ${escapeHtml(p.title)}">
          <div class="card-thumb-wrap">
            <img class="card-thumb" src="${escapeHtml(p.thumbnail)}" alt="${escapeHtml(p.title)}" loading="lazy" />
            <div class="card-indicators">
              ${hasVideo ? '<span class="indicator-chip">VIDEO</span>' : ''}
              ${hasDownloads ? `<span class="indicator-chip">${escapeHtml(p.downloads[0].format || 'CAD')}</span>` : ''}
            </div>
          </div>
          <div class="card-body">
            <div class="card-meta-row">
              <span class="badge">${escapeHtml(p.category)}</span>
              <span class="mono-meta">${escapeHtml(p.year || p.specs?.year || '')}</span>
            </div>
            <h3 class="card-title">${escapeHtml(p.title)}</h3>
            <p class="card-summary">${escapeHtml(p.summary)}</p>
            <div class="card-footer-tags">
              ${softwareTags.map((s) => `<span class="mini-tag">${escapeHtml(s)}</span>`).join('')}
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

// ---------------------------------------------------------
// Project Detail Modal & Mixed Media
// ---------------------------------------------------------
function buildMediaItems(project) {
  const items = [];
  if (Array.isArray(project.gallery)) {
    project.gallery.forEach((g) => {
      if (g && g.url) {
        items.push({ kind: 'image', url: g.url, caption: g.caption || project.title });
      }
    });
  }
  if (items.length === 0 && project.thumbnail) {
    items.push({ kind: 'image', url: project.thumbnail, caption: project.title });
  }
  if (project.video && project.video.url) {
    items.push({
      kind: 'video',
      url: project.video.url,
      videoType: project.video.type || detectVideoType(project.video.url),
      caption: project.video.caption || 'Video / Motion Study',
    });
  }
  return items;
}

function detectVideoType(url) {
  if (/youtube\.com|youtu\.be/i.test(url)) return 'youtube';
  if (/vimeo\.com/i.test(url)) return 'vimeo';
  return 'local';
}

function toEmbedUrl(url, type) {
  if (type === 'youtube') {
    const match = url.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/);
    const id = match ? match[1] : '';
    return id ? `https://www.youtube.com/embed/${id}?rel=0` : url;
  }
  if (type === 'vimeo') {
    const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    const id = match ? match[1] : '';
    return id ? `https://player.vimeo.com/video/${id}` : url;
  }
  return url;
}

function openProjectModal(project, updateHash = true) {
  state.activeProject = project;
  state.mediaItems = buildMediaItems(project);
  state.activeMediaIndex = 0;

  if (updateHash) {
    window.location.hash = `#/project/${project.id}`;
  }

  els.modalCategoryBadge.textContent = project.category;
  els.modalYearBadge.textContent = project.year || project.specs?.year || '';
  els.modalTitle.textContent = project.title;

  const paragraphs = (project.description || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  els.modalDescription.innerHTML = paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('');

  // Specs sidebar
  els.modalSoftware.innerHTML = (project.specs?.software || [])
    .map((s) => `<span class="spec-tag">${escapeHtml(s)}</span>`)
    .join('');
  els.modalMaterials.innerHTML = (project.specs?.materials || [])
    .map((m) => `<span class="spec-tag">${escapeHtml(m)}</span>`)
    .join('');
  els.modalYear.textContent = project.year || project.specs?.year || '—';

  els.modalKeySpecs.innerHTML = (project.specs?.keySpecs || [])
    .map(
      (ks) => `
      <div class="key-spec-row">
        <dt>${escapeHtml(ks.label)}</dt>
        <dd>${escapeHtml(ks.value)}</dd>
      </div>
    `
    )
    .join('');

  const downloads = project.downloads || [];
  if (downloads.length > 0) {
    els.modalDownloadsGroup.classList.remove('hidden');
    els.modalDownloads.innerHTML = downloads
      .map((d) => {
        const isExternal = /^https?:\/\//i.test(d.url);
        const attrs = isExternal ? 'target="_blank" rel="noopener noreferrer"' : 'download';
        return `
        <a class="download-btn" href="${escapeHtml(d.url)}" ${attrs}>
          <span>${escapeHtml(d.label || 'Download File')}</span>
          <span class="download-meta">${escapeHtml(d.format || 'FILE')}${d.size ? ` · ${escapeHtml(d.size)}` : ''}</span>
        </a>
      `;
      })
      .join('');
  } else {
    els.modalDownloadsGroup.classList.add('hidden');
    els.modalDownloads.innerHTML = '';
  }

  renderActiveMedia();
  renderMediaThumbs();

  els.modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeProjectModal(updateHash = true) {
  els.modal.classList.add('hidden');
  els.modalMediaStage.innerHTML = '';
  state.activeProject = null;
  document.body.style.overflow = '';
  if (updateHash && window.location.hash.startsWith('#/project/')) {
    history.pushState('', document.title, window.location.pathname + window.location.search);
  }
}

function renderActiveMedia() {
  const item = state.mediaItems[state.activeMediaIndex];
  if (!item) return;

  els.modalMediaCaption.textContent = item.caption || '';

  if (item.kind === 'image') {
    els.openLightboxBtn.classList.remove('hidden');
    els.modalMediaStage.innerHTML = `<img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.caption)}" id="stage-active-img" />`;
    document.getElementById('stage-active-img').addEventListener('click', () => openLightbox(item.url, item.caption));
  } else {
    els.openLightboxBtn.classList.add('hidden');
    if (item.videoType === 'local') {
      els.modalMediaStage.innerHTML = `
        <video controls playsinline preload="metadata">
          <source src="${escapeHtml(item.url)}" />
          Your browser does not support HTML5 video.
        </video>
      `;
    } else {
      const embed = toEmbedUrl(item.url, item.videoType);
      els.modalMediaStage.innerHTML = `
        <iframe src="${escapeHtml(embed)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${escapeHtml(item.caption)}"></iframe>
      `;
    }
  }
}

function renderMediaThumbs() {
  if (state.mediaItems.length <= 1) {
    els.modalMediaThumbs.innerHTML = '';
    return;
  }
  els.modalMediaThumbs.innerHTML = state.mediaItems
    .map((item, idx) => {
      const activeClass = idx === state.activeMediaIndex ? 'active' : '';
      if (item.kind === 'image') {
        return `
          <button type="button" class="media-thumb-btn ${activeClass}" data-media-idx="${idx}" aria-label="View image ${idx + 1}">
            <img src="${escapeHtml(item.url)}" alt="" />
          </button>
        `;
      }
      return `
        <button type="button" class="media-thumb-btn ${activeClass}" data-media-idx="${idx}" aria-label="Play video">
          <div class="thumb-video-pill">▶ VIDEO</div>
        </button>
      `;
    })
    .join('');
}

// ---------------------------------------------------------
// High-Res Lightbox Zoom & Pan
// ---------------------------------------------------------
function openLightbox(url, caption) {
  els.lightboxImg.src = url;
  els.lightboxCaption.textContent = caption || '';
  resetLightboxTransform();
  els.lightbox.classList.remove('hidden');
}

function closeLightbox() {
  els.lightbox.classList.add('hidden');
  els.lightboxImg.src = '';
}

function resetLightboxTransform() {
  state.lightbox.scale = 1;
  state.lightbox.x = 0;
  state.lightbox.y = 0;
  applyLightboxTransform();
}

function applyLightboxTransform() {
  const { scale, x, y } = state.lightbox;
  els.lightboxImg.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  els.lbZoomLevel.textContent = `${Math.round(scale * 100)}%`;
}

function adjustLightboxZoom(delta) {
  const next = Math.min(6, Math.max(0.5, state.lightbox.scale + delta));
  state.lightbox.scale = Number(next.toFixed(2));
  if (state.lightbox.scale <= 1) {
    state.lightbox.x = 0;
    state.lightbox.y = 0;
  }
  applyLightboxTransform();
}

// ---------------------------------------------------------
// Admin CMS Panel
// ---------------------------------------------------------
function renderAdminList() {
  const projects = state.data.projects;
  els.adminListCount.textContent = projects.length;
  els.adminProjectsList.innerHTML = projects
    .map(
      (p) => `
      <div class="admin-project-item">
        <div class="admin-item-info">
          <div class="admin-item-title">${escapeHtml(p.title)}</div>
          <div class="admin-item-meta">${escapeHtml(p.category)} · ${escapeHtml(p.year || '')}</div>
        </div>
        <div class="admin-item-actions">
          <button type="button" class="btn btn-sm btn-ghost" data-admin-edit="${escapeHtml(p.id)}">Edit</button>
          <button type="button" class="btn btn-sm btn-danger-ghost" data-admin-delete="${escapeHtml(p.id)}">Delete</button>
        </div>
      </div>
    `
    )
    .join('');
}

function populateAdminForm(project) {
  document.getElementById('field-id').value = project.id;
  document.getElementById('field-title').value = project.title;
  document.getElementById('field-year').value = project.year || project.specs?.year || '2026';
  document.getElementById('field-category').value = project.category;
  document.getElementById('field-secondary-category').value = (project.secondaryCategories && project.secondaryCategories[0]) || '';
  document.getElementById('field-summary').value = project.summary;
  document.getElementById('field-description').value = project.description;
  document.getElementById('field-thumbnail').value = project.thumbnail;

  const extraGallery = (project.gallery || [])
    .map((g) => g.url)
    .filter((u) => u && u !== project.thumbnail);
  document.getElementById('field-gallery').value = extraGallery.join('\n');

  document.getElementById('field-video-url').value = project.video?.url || '';
  document.getElementById('field-video-caption').value = project.video?.caption || '';
  document.getElementById('field-software').value = (project.specs?.software || []).join(', ');
  document.getElementById('field-materials').value = (project.specs?.materials || []).join(', ');

  const ksLines = (project.specs?.keySpecs || []).map((k) => `${k.label}: ${k.value}`).join('\n');
  document.getElementById('field-key-specs').value = ksLines;

  const dl = (project.downloads && project.downloads[0]) || {};
  document.getElementById('field-download-url').value = dl.url || '';
  document.getElementById('field-download-label').value = dl.label || '';
  document.getElementById('field-download-format').value = dl.format || '';

  els.adminFormTitle.textContent = `Editing: ${project.title}`;
  els.adminCancelEditBtn.classList.remove('hidden');
}

function resetAdminForm() {
  els.adminForm.reset();
  document.getElementById('field-id').value = '';
  document.getElementById('field-year').value = '2026';
  els.adminFormTitle.textContent = 'Add New Project';
  els.adminCancelEditBtn.classList.add('hidden');
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || `project-${Date.now()}`;
}

// ---------------------------------------------------------
// Event Binding
// ---------------------------------------------------------
function bindEvents() {
  window.addEventListener('hashchange', handleRoute);
  window.addEventListener('popstate', handleRoute);

  // Header brand & nav links when leaving /admin
  document.getElementById('brand-link').addEventListener('click', (e) => {
    if (isAdminRoute()) {
      e.preventDefault();
      history.pushState('', document.title, '/');
      handleRoute();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  document.querySelectorAll('.main-nav .nav-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      if (isAdminRoute()) {
        e.preventDefault();
        const targetHash = link.getAttribute('href');
        history.pushState('', document.title, `/${targetHash}`);
        handleRoute();
        const targetEl = document.querySelector(targetHash);
        if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // Category filter pills
  els.filterBar.addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    state.activeCategory = pill.dataset.category;
    els.filterBar.querySelectorAll('.filter-pill').forEach((btn) => {
      const isSelected = btn === pill;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });
    renderProjectsGrid();
  });

  // Open project modal from card
  els.projectsGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.project-card');
    if (!card) return;
    const proj = state.data.projects.find((p) => p.id === card.dataset.projectId);
    if (proj) openProjectModal(proj);
  });

  els.projectsGrid.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const card = e.target.closest('.project-card');
      if (!card) return;
      e.preventDefault();
      const proj = state.data.projects.find((p) => p.id === card.dataset.projectId);
      if (proj) openProjectModal(proj);
    }
  });

  // Modal controls
  els.modalCloseBtn.addEventListener('click', () => closeProjectModal(true));
  els.modal.addEventListener('click', (e) => {
    if (e.target === els.modal) closeProjectModal(true);
  });

  els.modalMediaThumbs.addEventListener('click', (e) => {
    const btn = e.target.closest('.media-thumb-btn');
    if (!btn) return;
    state.activeMediaIndex = Number(btn.dataset.mediaIdx);
    renderActiveMedia();
    renderMediaThumbs();
  });

  els.openLightboxBtn.addEventListener('click', () => {
    const item = state.mediaItems[state.activeMediaIndex];
    if (item && item.kind === 'image') openLightbox(item.url, item.caption);
  });

  // Lightbox controls
  els.lbZoomIn.addEventListener('click', () => adjustLightboxZoom(0.35));
  els.lbZoomOut.addEventListener('click', () => adjustLightboxZoom(-0.35));
  els.lbZoomReset.addEventListener('click', resetLightboxTransform);
  els.lbClose.addEventListener('click', closeLightbox);

  els.lightboxViewport.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      adjustLightboxZoom(e.deltaY < 0 ? 0.25 : -0.25);
    },
    { passive: false }
  );

  els.lightboxViewport.addEventListener('mousedown', (e) => {
    if (state.lightbox.scale <= 1) return;
    state.lightbox.dragging = true;
    state.lightbox.startX = e.clientX - state.lightbox.x;
    state.lightbox.startY = e.clientY - state.lightbox.y;
    els.lightboxViewport.classList.add('panning');
  });

  window.addEventListener('mousemove', (e) => {
    if (!state.lightbox.dragging) return;
    state.lightbox.x = e.clientX - state.lightbox.startX;
    state.lightbox.y = e.clientY - state.lightbox.startY;
    applyLightboxTransform();
  });

  window.addEventListener('mouseup', () => {
    state.lightbox.dragging = false;
    els.lightboxViewport.classList.remove('panning');
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!els.lightbox.classList.contains('hidden')) {
        closeLightbox();
      } else if (!els.modal.classList.contains('hidden')) {
        closeProjectModal(true);
      }
    }
  });

  // Copy Email
  els.copyEmailBtn.addEventListener('click', async () => {
    const email = state.data?.site?.email || '';
    try {
      await navigator.clipboard.writeText(email);
      els.copyEmailBtn.textContent = 'Copied!';
      setTimeout(() => {
        els.copyEmailBtn.textContent = 'Copy Address';
      }, 2000);
    } catch {
      els.copyEmailBtn.textContent = email;
    }
  });

  // Admin: file upload helpers
  document.getElementById('field-thumbnail-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    document.getElementById('field-thumbnail').value = await readFileAsDataUrl(file);
  });

  document.getElementById('field-gallery-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    const area = document.getElementById('field-gallery');
    area.value = area.value ? `${area.value.trim()}\n${dataUrl}` : dataUrl;
  });

  // Admin: save project
  els.adminForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const existingId = document.getElementById('field-id').value.trim();
    const title = document.getElementById('field-title').value.trim();
    const year = document.getElementById('field-year').value.trim();
    const category = document.getElementById('field-category').value;
    const secondary = document.getElementById('field-secondary-category').value;
    const summary = document.getElementById('field-summary').value.trim();
    const description = document.getElementById('field-description').value.trim();
    const thumbnail = document.getElementById('field-thumbnail').value.trim();

    const extraGalleryLines = document
      .getElementById('field-gallery')
      .value.split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const gallery = [{ url: thumbnail, caption: title }];
    extraGalleryLines.forEach((url, idx) => {
      if (url !== thumbnail) {
        gallery.push({ url, caption: `${title} — View ${idx + 2}` });
      }
    });

    const videoUrl = document.getElementById('field-video-url').value.trim();
    const videoCaption = document.getElementById('field-video-caption').value.trim();
    const video = videoUrl
      ? { url: videoUrl, type: detectVideoType(videoUrl), caption: videoCaption || 'Project Video' }
      : null;

    const software = document
      .getElementById('field-software')
      .value.split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const materials = document
      .getElementById('field-materials')
      .value.split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const keySpecs = document
      .getElementById('field-key-specs')
      .value.split(/\n+/)
      .map((line) => {
        const idx = line.indexOf(':');
        if (idx === -1) return null;
        return { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
      })
      .filter(Boolean);

    const dlUrl = document.getElementById('field-download-url').value.trim();
    const dlLabel = document.getElementById('field-download-label').value.trim();
    const dlFormat = document.getElementById('field-download-format').value.trim();
    const downloads = dlUrl
      ? [{ label: dlLabel || 'Download Artifact', url: dlUrl, format: dlFormat || 'FILE' }]
      : [];

    const projectObj = {
      id: existingId || slugify(title),
      title,
      category,
      secondaryCategories: secondary && secondary !== category ? [secondary] : [],
      year,
      summary,
      description,
      thumbnail,
      gallery,
      video,
      specs: { software, materials, year, keySpecs },
      downloads,
    };

    const idx = state.data.projects.findIndex((p) => p.id === projectObj.id);
    if (idx >= 0) {
      state.data.projects[idx] = projectObj;
    } else {
      state.data.projects.unshift(projectObj);
    }

    saveToStorage();
    renderAdminList();
    resetAdminForm();
    els.adminStatus.textContent = 'Saved to localStorage!';
    setTimeout(() => {
      els.adminStatus.textContent = '';
    }, 3000);
  });

  els.adminCancelEditBtn.addEventListener('click', resetAdminForm);

  els.adminProjectsList.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-admin-edit]');
    const delBtn = e.target.closest('[data-admin-delete]');
    if (editBtn) {
      const proj = state.data.projects.find((p) => p.id === editBtn.dataset.adminEdit);
      if (proj) populateAdminForm(proj);
    } else if (delBtn) {
      const id = delBtn.dataset.adminDelete;
      state.data.projects = state.data.projects.filter((p) => p.id !== id);
      saveToStorage();
      renderAdminList();
    }
  });

  els.adminExportBtn.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'projects.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  els.adminImportInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.projects)) {
        state.data = parsed;
        saveToStorage();
        hydrateSiteInfo();
        renderAdminList();
        els.adminStatus.textContent = 'Imported projects.json!';
      }
    } catch {
      els.adminStatus.textContent = 'Invalid JSON file.';
    }
  });

  els.adminResetBtn.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    state.data = structuredClone(state.defaultData);
    hydrateSiteInfo();
    renderAdminList();
    resetAdminForm();
    els.adminStatus.textContent = 'Reset to default projects.json.';
  });

  els.adminExitBtn.addEventListener('click', (e) => {
    if (window.location.pathname.endsWith('/admin')) {
      e.preventDefault();
      history.pushState('', document.title, '/');
      handleRoute();
    }
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

init();
