/**
 * Embedded photos — core box photos carried in the DIGGS file as
 * <AssociatedFile> data: URIs (parser.extractPhotos).
 *
 * A photo's bytes stay as base64 text inside the original XML string until
 * it is first shown. Then they are decoded once into a Blob, and every <img>
 * points at the Blob's object URL. Thumbnails are <img> elements with no src
 * until they scroll into view, so a file with hundreds of photos costs
 * nothing until someone looks at them. A file holds one image size (thumb,
 * web or original), chosen by the producer; for grids, photos wider than
 * THUMB_W are scaled down once in the browser, because a page of 1600 px
 * JPEGs drawn at 240 px would otherwise keep ~7 MB of decoded pixels each.
 * The full image is decoded only for the lightbox and downloads.
 */

const PhotoStore = {
  byId: new Map(),     // gml:id -> photo record
  _urls: new Map(),    // gml:id -> object URL (or http(s) URL)
  _blobs: new Map(),   // gml:id -> Blob
  _thumbs: new Map(),  // gml:id -> Promise<URL string | null>
  _queue: [],
  _active: 0,
  _observer: null,
  THUMB_W: 480,
  THUMB_CONCURRENCY: 2,

  reset(photos) {
    for (const u of this._urls.values()) {
      if (u.startsWith('blob:')) URL.revokeObjectURL(u);
    }
    for (const t of this._thumbs.values()) {
      t.then(u => { if (u && u.startsWith('blob:') && ![...this._urls.values()].includes(u)) URL.revokeObjectURL(u); });
    }
    this._urls.clear();
    this._blobs.clear();
    this._thumbs.clear();
    this._queue = [];
    this.byId = new Map(photos.map(p => [p.ID, p]));
    if (this._observer) { this._observer.disconnect(); this._observer = null; }
  },

  /** Decode a photo's payload to a Blob (cached). Null for http(s) photos. */
  blob(photo) {
    if (this._blobs.has(photo.ID)) return this._blobs.get(photo.ID);
    const blob = this._decode(photo);
    if (blob) this._blobs.set(photo.ID, blob);
    return blob;
  },

  /** Decode without caching (thumbnail generation drops the bytes afterwards). */
  _decode(photo) {
    const dataUrl = photo.inlineIndex !== null && photo.inlineIndex !== undefined
      ? AppState.parser.inlinePayload(photo.inlineIndex)
      : (photo.url && photo.url.startsWith('data:') ? photo.url : null);
    if (!dataUrl) return null;
    const comma = dataUrl.indexOf(',');
    if (comma < 0) return null;
    const meta = dataUrl.slice(5, comma);
    const body = dataUrl.slice(comma + 1);
    let bytes;
    try {
      if (/;base64$/i.test(meta)) {
        const bin = atob(body.replace(/\s+/g, ''));
        bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      } else {
        bytes = new TextEncoder().encode(decodeURIComponent(body));
      }
    } catch (e) {
      console.warn('Could not decode photo', photo.ID, e);
      return null;
    }
    // Typed by the parser's image check, never by the payload alone.
    return new Blob([bytes], { type: photo.Mime });
  },

  /** URL of a grid-sized version (Promise). Small photos and links use the original. */
  thumb(photo) {
    if (!this._thumbs.has(photo.ID)) {
      this._thumbs.set(photo.ID, new Promise(resolve => {
        this._queue.push(() => this._makeThumb(photo).then(resolve, () => resolve(this.url(photo))));
        this._pump();
      }));
    }
    return this._thumbs.get(photo.ID);
  },

  _pump() {
    while (this._active < this.THUMB_CONCURRENCY && this._queue.length) {
      const job = this._queue.shift();
      this._active++;
      job().finally(() => { this._active--; this._pump(); });
    }
  },

  async _makeThumb(photo) {
    if (photo.url && /^https?:\/\//i.test(photo.url)) return photo.url;
    if (typeof createImageBitmap !== 'function') return this.url(photo);
    const blob = this._blobs.get(photo.ID) || this._decode(photo);
    if (!blob) return null;
    const bmp = await createImageBitmap(blob);
    if (bmp.width <= this.THUMB_W * 1.25) {
      bmp.close();
      // Already small (e.g. a "thumb" export): show it as is.
      if (!this._blobs.has(photo.ID)) this._blobs.set(photo.ID, blob);
      return this.url(photo);
    }
    const w = this.THUMB_W, h = Math.max(1, Math.round(bmp.height * w / bmp.width));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.getContext('2d').drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const tb = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
    c.width = c.height = 0;
    return tb ? URL.createObjectURL(tb) : this.url(photo);
  },

  /** A displayable URL for a photo: object URL for embedded bytes, else http(s). */
  url(photo) {
    if (this._urls.has(photo.ID)) return this._urls.get(photo.ID);
    let u = null;
    if (photo.url && /^https?:\/\//i.test(photo.url)) {
      u = photo.url;
    } else {
      const b = this.blob(photo);
      if (b) u = URL.createObjectURL(b);
    }
    if (u) this._urls.set(photo.ID, u);
    return u;
  },

  /** Give src to lazy <img data-photo-id> elements inside `root` as they near the viewport. */
  hydrate(root) {
    const imgs = root.querySelectorAll('img[data-photo-id]:not([src])');
    if (!imgs.length) return;
    const load = img => {
      const p = this.byId.get(img.dataset.photoId);
      if (!p) { img.classList.add('photo-broken'); return; }
      this.thumb(p).then(u => {
        if (u) img.src = u;
        else img.classList.add('photo-broken');
      });
    };
    if (typeof IntersectionObserver === 'undefined') { imgs.forEach(load); return; }
    if (!this._observer) {
      this._observer = new IntersectionObserver(entries => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          this._observer.unobserve(e.target);
          load(e.target);
        }
      }, { rootMargin: '300px 0px' });
    }
    imgs.forEach(img => this._observer.observe(img));
  },
};

/** Photos for one borehole, in file order. */
function photosForBorehole(borehole) {
  return AppState.photos.filter(p => p.Borehole === borehole);
}

/** Lazy thumbnail markup; call PhotoStore.hydrate(container) after inserting it. */
function photoThumbHtml(photo, cls) {
  return `<img class="${cls || 'photo-thumb'}" data-photo-id="${escapeHtml(photo.ID)}" `
    + `alt="${escapeHtml(photo.Caption)}" title="${escapeHtml(photo.Caption)}" decoding="async">`;
}

// --- Core photos tab ---

function renderCorePhotos() {
  const container = document.getElementById('tab-core-photos');
  const groups = new Map();
  for (const p of AppState.photos) {
    if (!groups.has(p.Borehole)) groups.set(p.Borehole, []);
    groups.get(p.Borehole).push(p);
  }
  const multi = groups.size > 1;
  let html = '';
  if (multi) {
    html += '<div class="controls"><label>Borehole: <select id="cp-bh-select">';
    html += `<option value="">All boreholes (${AppState.photos.length} photos)</option>`;
    for (const [bh, list] of groups) {
      html += `<option value="${escapeHtml(bh)}">${escapeHtml(bh)} (${list.length})</option>`;
    }
    html += '</select></label></div>';
  }
  html += '<div id="cp-groups">';
  for (const [bh, list] of groups) {
    html += `<section class="photo-group" data-borehole="${escapeHtml(bh)}">`;
    if (multi) html += `<h3 class="photo-group-title">${escapeHtml(bh)}</h3>`;
    html += '<div class="photo-grid">';
    for (const p of list) {
      html += `<figure class="photo-card" data-open-photo="${escapeHtml(p.ID)}" data-scope="all" tabindex="0">`
        + photoThumbHtml(p)
        + `<figcaption>${escapeHtml(p.Caption)}</figcaption></figure>`;
    }
    html += '</div></section>';
  }
  html += '</div>';
  container.innerHTML = html;

  const sel = document.getElementById('cp-bh-select');
  if (sel) {
    sel.addEventListener('change', () => {
      container.querySelectorAll('.photo-group').forEach(g => {
        g.style.display = !sel.value || g.dataset.borehole === sel.value ? '' : 'none';
      });
    });
  }
  // Bound to #cp-groups, which is new on every render, so a re-render never doubles the handlers.
  _bindPhotoOpeners(document.getElementById('cp-groups'), () => {
    // Previous/next walks the photos currently shown.
    const bh = sel ? sel.value : '';
    return (bh ? photosForBorehole(bh) : AppState.photos).map(p => p.ID);
  });
  PhotoStore.hydrate(container);
}

/**
 * Open the lightbox from any element carrying data-open-photo inside
 * `container` (click, Enter or Space). `listFor(el)` gives the sequence that
 * previous/next walks.
 */
function _bindPhotoOpeners(container, listFor) {
  const open = el => {
    const id = el.dataset.openPhoto;
    if (id) openPhotoLightbox(id, listFor(el));
  };
  container.addEventListener('click', e => {
    const el = e.target.closest('[data-open-photo]');
    if (el && container.contains(el)) open(el);
  });
  container.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const el = e.target.closest('[data-open-photo]');
    if (el && container.contains(el)) { e.preventDefault(); open(el); }
  });
}

// --- Lightbox ---

const _lightbox = { el: null, ids: [], idx: 0, returnFocus: null };

function _ensureLightbox() {
  if (_lightbox.el) return _lightbox.el;
  const el = document.createElement('div');
  el.className = 'photo-lightbox';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Photo viewer');
  el.innerHTML = `
    <div class="plb-bar">
      <span class="plb-counter"></span>
      <span class="plb-spacer"></span>
      <button type="button" class="plb-download">Download photo</button>
      <button type="button" class="plb-close" aria-label="Close">&times;</button>
    </div>
    <button type="button" class="plb-nav plb-prev" aria-label="Previous photo">&#8249;</button>
    <div class="plb-stage"><img class="plb-img" alt=""></div>
    <button type="button" class="plb-nav plb-next" aria-label="Next photo">&#8250;</button>
    <div class="plb-caption"></div>`;
  el.addEventListener('click', e => {
    if (e.target === el || e.target.classList.contains('plb-stage')) closePhotoLightbox();
  });
  el.querySelector('.plb-close').addEventListener('click', closePhotoLightbox);
  el.querySelector('.plb-prev').addEventListener('click', () => _stepLightbox(-1));
  el.querySelector('.plb-next').addEventListener('click', () => _stepLightbox(1));
  el.querySelector('.plb-download').addEventListener('click', () => downloadPhoto(_lightbox.ids[_lightbox.idx]));
  document.addEventListener('keydown', e => {
    if (!_lightbox.el || !_lightbox.el.classList.contains('visible')) return;
    if (e.key === 'Escape') { e.preventDefault(); closePhotoLightbox(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); _stepLightbox(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); _stepLightbox(1); }
  });
  document.body.appendChild(el);
  _lightbox.el = el;
  return el;
}

function openPhotoLightbox(photoId, ids) {
  const el = _ensureLightbox();
  _lightbox.ids = ids && ids.length ? ids : AppState.photos.map(p => p.ID);
  _lightbox.idx = Math.max(0, _lightbox.ids.indexOf(photoId));
  if (_lightbox.ids[_lightbox.idx] !== photoId) { _lightbox.ids = [photoId]; _lightbox.idx = 0; }
  _lightbox.returnFocus = document.activeElement;
  el.classList.add('visible');
  _showLightboxPhoto();
  el.querySelector('.plb-close').focus();
}

function closePhotoLightbox() {
  if (!_lightbox.el) return;
  _lightbox.el.classList.remove('visible');
  _lightbox.el.querySelector('.plb-img').removeAttribute('src');
  if (_lightbox.returnFocus && _lightbox.returnFocus.focus) _lightbox.returnFocus.focus();
}

function _stepLightbox(d) {
  const n = _lightbox.ids.length;
  if (n < 2) return;
  _lightbox.idx = (_lightbox.idx + d + n) % n;
  _showLightboxPhoto();
}

function _showLightboxPhoto() {
  const el = _lightbox.el;
  const p = PhotoStore.byId.get(_lightbox.ids[_lightbox.idx]);
  if (!p) return;
  const img = el.querySelector('.plb-img');
  img.src = PhotoStore.url(p) || '';
  img.alt = p.Caption;
  const n = _lightbox.ids.length;
  el.querySelector('.plb-counter').textContent = n > 1 ? `${_lightbox.idx + 1} / ${n} · ${p.Borehole}` : p.Borehole;
  el.querySelector('.plb-caption').textContent = p.Caption;
  el.querySelectorAll('.plb-nav').forEach(b => { b.style.display = n > 1 ? '' : 'none'; });
}

/** Save a photo under its recorded file name (or its caption). */
function downloadPhoto(photoId) {
  const p = PhotoStore.byId.get(photoId);
  if (!p) return;
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp',
                'image/bmp': 'bmp', 'image/tiff': 'tif' }[p.Mime] || 'img';
  let name = p.File_Name || `${p.Borehole} ${p.Caption}`;
  name = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').trim() || 'photo';
  if (!/\.[A-Za-z0-9]{2,5}$/.test(name)) name += '.' + ext;
  const blob = PhotoStore.blob(p);
  if (blob) {
    triggerDownload(blob, name);
  } else if (p.url) {
    // A linked (http/https) photo: let the browser fetch it.
    window.open(p.url, '_blank', 'noopener');
  }
}
