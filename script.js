
document.addEventListener('DOMContentLoaded', function() {
    
    if (document.body.classList.contains('browse-page')) {
        return;
    }

    
    if (typeof setupFavorites === 'function') setupFavorites();
    if (window.ResBookFavorites && typeof window.ResBookFavorites.load === 'function') {
        window.ResBookFavorites.load();
    }

   
    loadAndRenderRestaurants();
    
  
    setupRestaurantFilters();
    setupRestaurantModal();
});


(function initCompareModule() {
    const STORAGE_KEY = 'compareRestaurants';
    const MAX_ITEMS = 5;

    const state = {
        items: []
    };

    function normalizeId(value) {
        return String(value || '').trim();
    }

    function readStorage() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
            return [];
        }
    }

    function writeStorage(items) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        } catch (_) {}
    }

    function getPayloadFromElement(el) {
        const place_id = normalizeId(el.getAttribute('data-restaurant-id'));
        const name = el.dataset.name || (el.querySelector('h4,h5') ? el.querySelector('h4,h5').textContent.trim() : null);
        const city = el.dataset.city || (el.querySelector('.city') ? el.querySelector('.city').textContent.trim() : null);
        const type = el.dataset.type || (el.querySelector('.rest-type,.type') ? el.querySelector('.rest-type,.type').textContent.trim() : null);
        const rating = el.dataset.rating ? Number(el.dataset.rating) : null;
        const price_level = el.dataset.price || el.dataset.price_level || null;
        return { place_id, name, city, type, rating, price_level };
    }

    function load() {
        const raw = readStorage();
        const normalized = raw
            .map(x => ({
                place_id: normalizeId(x && x.place_id),
                name: x && x.name != null ? String(x.name) : null,
                city: x && x.city != null ? String(x.city) : null,
                type: x && x.type != null ? String(x.type) : null,
                rating: (x && x.rating != null) ? Number(x.rating) : null,
                price_level: x && x.price_level != null ? String(x.price_level) : null
            }))
            .filter(x => x.place_id);

     
        const seen = new Set();
        state.items = normalized.filter(x => {
            if (seen.has(x.place_id)) return false;
            seen.add(x.place_id);
            return true;
        }).slice(0, MAX_ITEMS);
        writeStorage(state.items);
    }

    function list() {
        return state.items.slice();
    }

    function has(placeId) {
        const id = normalizeId(placeId);
        if (!id) return false;
        return state.items.some(x => x.place_id === id);
    }

    function add(item) {
        if (!item || !item.place_id) return;
        if (has(item.place_id)) return;
        if (state.items.length >= MAX_ITEMS) {
            if (typeof showCenterNotice === 'function') {
                showCenterNotice(`Maksymalnie ${MAX_ITEMS} restauracji w porównaniu`, { kind: 'info', title: 'Porównywarka', durationMs: 2200, animated: false });
            }
            return;
        }
        state.items.push(item);
        writeStorage(state.items);
    }

    function remove(placeId) {
        const id = normalizeId(placeId);
        if (!id) return;
        state.items = state.items.filter(x => x.place_id !== id);
        writeStorage(state.items);
    }

    function clearAll() {
        state.items = [];
        writeStorage([]);
    }

        function ensureUi() {
        let fab = document.getElementById('compare-fab');
        if (!fab) {
            fab = document.createElement('button');
            fab.id = 'compare-fab';
            fab.type = 'button';
            fab.className = 'compare-fab hidden';
            fab.setAttribute('aria-label', 'Porównywarka');
                        fab.innerHTML = `
                            <span class="compare-fab__icon" aria-hidden="true">
                                <svg class="compare-fab__svg" width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Porównywarka">
                                    <path d="M7 8h11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                                    <path d="M15 5l3 3-3 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                    <path d="M17 16H6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                                    <path d="M9 13l-3 3 3 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                </svg>
                            </span>
                            <span class="compare-fab__badge" id="compare-fab-badge" style="display:none;"></span>
                        `;
            document.body.appendChild(fab);
        }

              
                const legacy = document.getElementById('compare-pushup');
                if (legacy) legacy.remove();

                let modal = document.getElementById('compare-modal');
                if (!modal) {
                        modal = document.createElement('div');
                        modal.id = 'compare-modal';
                        modal.className = 'compare-modal';
                        modal.innerHTML = `
                            <div class="compare-modal__panel" role="dialog" aria-modal="true" aria-label="Porównywarka">
                                <div class="compare-modal__head">
                                    <div class="compare-modal__head-left">
                                        <div class="compare-modal__title">Porównywarka</div>
                                        <div class="compare-modal__subtitle" id="compare-subtitle"></div>
                                    </div>
                                    <div class="compare-modal__head-right">
                                        <button type="button" class="compare-clear" id="compare-clear">Wyczyść</button>
                                        <button type="button" class="compare-close" id="compare-close" aria-label="Zamknij">×</button>
                                    </div>
                                </div>
                                <div class="compare-modal__body" id="compare-body"></div>
                            </div>
                        `;
                        document.body.appendChild(modal);
                }

                return { fab, modal };
    }

    function setFabState({ count }) {
        const { fab } = ensureUi();
        const badge = document.getElementById('compare-fab-badge');

        const show = (count && count > 0);
        fab.classList.toggle('hidden', !show);
      
        fab.classList.toggle('blink', show);

        if (badge) {
            if (show) {
                badge.style.display = 'flex';
                badge.textContent = String(count);
            } else {
                badge.style.display = 'none';
                badge.textContent = '';
            }
        }
    }

    function isPanelOpen() {
        const modal = document.getElementById('compare-modal');
        return !!(modal && modal.classList.contains('active'));
    }

    function openPanel() {
        const { modal } = ensureUi();
        modal.classList.add('active');
        renderPanel();
        setFabState({ count: state.items.length });
    }

    function closePanel() {
        const modal = document.getElementById('compare-modal');
        if (!modal) return;
        modal.classList.remove('active');
        setFabState({ count: state.items.length });
    }

    function togglePanel() {
        if (isPanelOpen()) closePanel();
        else openPanel();
    }

    function esc(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function renderPanel() {
        const body = document.getElementById('compare-body');
        const subtitle = document.getElementById('compare-subtitle');
        if (!body) return;

        const items = list();
        if (subtitle) subtitle.textContent = items.length ? `${items.length}/${MAX_ITEMS} wybrane` : 'Dodaj restauracje do porównania';

                if (!items.length) {
                        body.innerHTML = `
                            <div class="compare-empty">
                                <div class="compare-empty__title">Brak restauracji do porównania</div>
                                <div class="compare-empty__desc">Kliknij „Porównaj” przy restauracji, aby dodać ją do listy.</div>
                            </div>
                        `;
                        return;
                }

                body.innerHTML = `
                    <div class="compare-grid">
                        ${items.map((it, idx) => {
                                const ratingText = (it.rating != null && !isNaN(Number(it.rating))) ? String(it.rating) : '—';
                                return `
                                    <div class="compare-card">
                                        <div class="compare-card__top">
                                            <div class="compare-card__index">${idx + 1}</div>
                                            <div class="compare-card__name">${esc(it.name || 'Restauracja')}</div>
                                        </div>
                                        <div class="compare-card__meta">
                                            <div class="compare-meta">
                                                <div class="compare-meta__k">Miasto</div>
                                                <div class="compare-meta__v">${esc(it.city || '—')}</div>
                                            </div>
                                            <div class="compare-meta">
                                                <div class="compare-meta__k">Typ</div>
                                                <div class="compare-meta__v">${esc(it.type || '—')}</div>
                                            </div>
                                            <div class="compare-meta">
                                                <div class="compare-meta__k">Ocena</div>
                                                <div class="compare-meta__v">${esc(ratingText)}</div>
                                            </div>
                                            <div class="compare-meta">
                                                <div class="compare-meta__k">Ceny</div>
                                                <div class="compare-meta__v">${esc(it.price_level || '—')}</div>
                                            </div>
                                        </div>
                                        <div class="compare-card__actions">
                                            <button type="button" class="compare-details" data-compare-details="${esc(it.place_id)}">Wyświetl szczegóły</button>
                                            <button type="button" class="compare-photos" data-compare-photos="${esc(it.place_id)}">Przeglądaj zdjęcia</button>
                                            <button type="button" class="compare-reserve" data-compare-reserve="${esc(it.place_id)}">Zarezerwuj</button>
                                            <button type="button" class="compare-remove" data-compare-remove="${esc(it.place_id)}">Usuń z porównania</button>
                                        </div>
                                    </div>
                                `;
                        }).join('')}
                    </div>
                `;
    }

    function updateButtons() {
        const btns = document.querySelectorAll('.compare-btn[data-restaurant-id]');
        btns.forEach(btn => {
            const id = normalizeId(btn.getAttribute('data-restaurant-id'));
            const active = id && has(id);
            btn.classList.toggle('active', !!active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');

          
            if (btn.classList.contains('compare-add-btn')) {
                const plus = btn.querySelector('.compare-add-plus');
                const label = btn.querySelector('.compare-add-label');
                if (plus) plus.textContent = active ? '✓' : '+';
                if (label) label.textContent = active ? 'W porównaniu' : 'Dodaj do porównania';
                btn.setAttribute('aria-label', active ? 'Usuń z porównania' : 'Dodaj do porównania');
                btn.setAttribute('title', active ? 'Usuń z porównania' : 'Dodaj do porównania');
            } else {
                btn.textContent = active ? 'W porównaniu' : 'Porównaj';
            }
        });
    }

 
    const photosState = {
        open: false,
        placeId: null,
        urls: [],
        index: 0
    };

    function ensurePhotosUi() {
        let modal = document.getElementById('compare-photos-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'compare-photos-modal';
            modal.className = 'compare-photos-modal';
            modal.innerHTML = `
              <div class="compare-photos-panel" role="dialog" aria-modal="true" aria-label="Zdjęcia restauracji">
                <div class="compare-photos-head">
                  <div class="compare-photos-title" id="compare-photos-title">Zdjęcia</div>
                  <button type="button" class="compare-photos-close" id="compare-photos-close" aria-label="Zamknij">×</button>
                </div>
                <div class="compare-photos-body">
                  <img id="compare-photos-img" class="compare-photos-img" alt="Zdjęcie restauracji" />
                </div>
                <div class="compare-photos-foot">
                  <button type="button" class="compare-photos-nav" id="compare-photos-prev">←</button>
                  <div class="compare-photos-count" id="compare-photos-count">1/1</div>
                  <button type="button" class="compare-photos-nav" id="compare-photos-next">→</button>
                </div>
              </div>
            `;
            document.body.appendChild(modal);
        }
        return modal;
    }

    function setPhotosIndex(nextIndex) {
        const img = document.getElementById('compare-photos-img');
        const count = document.getElementById('compare-photos-count');
        const prev = document.getElementById('compare-photos-prev');
        const next = document.getElementById('compare-photos-next');
        const urls = photosState.urls || [];

        const safeIndex = Math.max(0, Math.min((urls.length || 1) - 1, nextIndex));
        photosState.index = safeIndex;

        if (img) {
            img.src = urls[safeIndex] || '';
        }
        if (count) {
            count.textContent = urls.length ? `${safeIndex + 1}/${urls.length}` : '0/0';
        }
        if (prev) prev.disabled = safeIndex <= 0;
        if (next) next.disabled = safeIndex >= (urls.length - 1);
    }

    function openPhotos(placeId, title) {
        const id = normalizeId(placeId);
        if (!id) return;

        const modal = ensurePhotosUi();
        const titleEl = document.getElementById('compare-photos-title');
        if (titleEl) titleEl.textContent = title ? `Zdjęcia: ${title}` : 'Zdjęcia';

        photosState.open = true;
        photosState.placeId = id;
        photosState.urls = [];
        photosState.index = 0;

        modal.classList.add('active');

       
        fetch(`/api/restaurant-details/${encodeURIComponent(id)}`)
            .then(r => r.ok ? r.json() : null)
            .then(details => {
                const photos = details && Array.isArray(details.photos) ? details.photos : [];
                const refs = photos
                    .map(p => p && p.photo_reference ? String(p.photo_reference) : '')
                    .filter(Boolean)
                    .slice(0, 12);

                photosState.urls = refs.map(ref => `/api/restaurant-photo/${encodeURIComponent(ref)}?maxwidth=1400`);

                if (!photosState.urls.length) {
                    if (typeof showCenterNotice === 'function') {
                        showCenterNotice('Brak zdjęć z Google dla tej restauracji', { kind: 'info', title: 'Zdjęcia', durationMs: 2000, animated: false });
                    }
                    closePhotos();
                    return;
                }

                setPhotosIndex(0);
            })
            .catch(() => {
                if (typeof showCenterNotice === 'function') {
                    showCenterNotice('Nie udało się pobrać zdjęć', { kind: 'error', title: 'Zdjęcia', durationMs: 2000, animated: false });
                }
                closePhotos();
            });
    }

    function closePhotos() {
        const modal = document.getElementById('compare-photos-modal');
        if (modal) modal.classList.remove('active');
        photosState.open = false;
        photosState.placeId = null;
        photosState.urls = [];
        photosState.index = 0;
    }

    load();
    ensureUi();
    updateButtons();
    setFabState({ count: state.items.length });

   
    document.addEventListener('click', (e) => {
        const compareBtn = e.target.closest('.compare-btn');
        if (compareBtn && compareBtn.hasAttribute('data-restaurant-id')) {
            e.preventDefault();
            const host = compareBtn.closest('.restaurant-card, .browse-restaurant');
            if (!host) return;
            const payload = getPayloadFromElement(host);
            if (!payload.place_id) return;

            if (has(payload.place_id)) {
                remove(payload.place_id);
                if (typeof showCenterNotice === 'function') {
                    showCenterNotice('Usunięto z porównania', { kind: 'info', title: 'Porównywarka', durationMs: 1600, animated: false });
                }
            } else {
                add(payload);
                if (has(payload.place_id) && typeof showCenterNotice === 'function') {
                    showCenterNotice('Dodano do porównania', { kind: 'success', title: 'Porównywarka', durationMs: 1600, animated: false });
                }
             
                setFabState({ count: state.items.length });
            }

            updateButtons();
            renderPanel();
            setFabState({ count: state.items.length });
            return;
        }

        const fab = e.target.closest('#compare-fab');
        if (fab) {
            e.preventDefault();
            togglePanel();
            return;
        }

        const modal = document.getElementById('compare-modal');
        if (modal && modal.classList.contains('active') && e.target === modal) {
            closePanel();
            return;
        }

        const closeBtn = e.target.closest('#compare-close');
        if (closeBtn) {
            e.preventDefault();
            closePanel();
            return;
        }

        const clearBtn = e.target.closest('#compare-clear');
        if (clearBtn) {
            e.preventDefault();
            clearAll();
            updateButtons();
            renderPanel();
            closePanel();
            setFabState({ count: state.items.length });
            if (typeof showCenterNotice === 'function') {
                showCenterNotice('Wyczyszczono porównanie', { kind: 'info', title: 'Porównywarka', durationMs: 1600, animated: false });
            }
            return;
        }

        const removeBtn = e.target.closest('button[data-compare-remove]');
        if (removeBtn) {
            e.preventDefault();
            const id = removeBtn.getAttribute('data-compare-remove');
            remove(id);
            updateButtons();
            renderPanel();
            if (!state.items.length) closePanel();
            setFabState({ count: state.items.length });
            return;
        }

        const photosBtn = e.target.closest('button[data-compare-photos]');
        if (photosBtn) {
            e.preventDefault();
            const id = photosBtn.getAttribute('data-compare-photos');
            const item = state.items.find(x => x.place_id === normalizeId(id));
            openPhotos(id, item && item.name ? item.name : null);
            return;
        }

        const detailsBtn = e.target.closest('button[data-compare-details]');
        if (detailsBtn) {
            e.preventDefault();
            const id = detailsBtn.getAttribute('data-compare-details');
            const normId = normalizeId(id);
            const item = state.items.find(x => x.place_id === normId);

           
            closePanel();

            if (typeof showRestaurantModal === 'function') {
                const dummy = document.createElement('div');
                dummy.className = 'browse-restaurant';
                dummy.setAttribute('data-restaurant-id', normId);
                dummy.dataset.name = (item && item.name) ? String(item.name) : '';
                dummy.dataset.city = (item && item.city) ? String(item.city) : '';
                dummy.dataset.type = (item && item.type) ? String(item.type) : '';
                dummy.dataset.rating = (item && item.rating != null) ? String(item.rating) : '';
                dummy.dataset.price = (item && item.price_level) ? String(item.price_level) : '';

                const img = document.createElement('img');
                const imageVal = item && item.image ? String(item.image) : '';
                if (imageVal) {
                    if (/^https?:\/\//i.test(imageVal) || imageVal.startsWith('/')) {
                        img.src = imageVal;
                    } else {
                        img.src = `/api/restaurant-photo/${encodeURIComponent(imageVal)}`;
                    }
                }
                dummy.appendChild(img);

                showRestaurantModal(dummy);
            } else if (typeof showCenterNotice === 'function') {
                showCenterNotice('Nie udało się otworzyć szczegółów', { kind: 'error', title: 'Szczegóły', durationMs: 2200, animated: false });
            }
            return;
        }

    
        const photosModal = document.getElementById('compare-photos-modal');
        if (photosModal && photosModal.classList.contains('active') && e.target === photosModal) {
            closePhotos();
            return;
        }
        const photosClose = e.target.closest('#compare-photos-close');
        if (photosClose) {
            e.preventDefault();
            closePhotos();
            return;
        }
        const photosPrev = e.target.closest('#compare-photos-prev');
        if (photosPrev) {
            e.preventDefault();
            setPhotosIndex(photosState.index - 1);
            return;
        }
        const photosNext = e.target.closest('#compare-photos-next');
        if (photosNext) {
            e.preventDefault();
            setPhotosIndex(photosState.index + 1);
            return;
        }

        const reserveBtn = e.target.closest('button[data-compare-reserve]');
        if (reserveBtn) {
            e.preventDefault();
            const id = reserveBtn.getAttribute('data-compare-reserve');
            const item = state.items.find(x => x.place_id === normalizeId(id));
          
            closePanel();
            if (typeof openReservationModal === 'function') {
                openReservationModal({ placeId: normalizeId(id), name: item && item.name ? item.name : '' });
            }
            return;
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isPanelOpen()) {
            closePanel();
        }
        if (e.key === 'Escape') {
            const m = document.getElementById('compare-photos-modal');
            if (m && m.classList.contains('active')) closePhotos();
        }
    });


    window.ResBookCompare = {
        list,
        has,
        updateButtons,
        openPanel,
        openGooglePhotos: (placeId, title) => openPhotos(placeId, title)
    };

  
    window.addEventListener('favorites-changed', () => {
       
        updateButtons();
    });
})();


(function initFavoritesModule() {
    const state = {
        ids: new Set(),
        loaded: false
    };

    function normalizeId(value) {
        return String(value || '').trim();
    }

    function has(placeId) {
        const id = normalizeId(placeId);
        return id ? state.ids.has(id) : false;
    }

    function updateButtons() {
        const btns = document.querySelectorAll('.favorite-btn[data-restaurant-id]');
        btns.forEach(btn => {
            const id = normalizeId(btn.getAttribute('data-restaurant-id'));
            const active = id && state.ids.has(id);
            btn.classList.toggle('active', !!active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            btn.textContent = active ? '♥' : '♡';
        });
    }

    async function load() {
        try {
            const res = await fetch('/api/favorites', { method: 'GET' });
            if (!res.ok) {
              
                state.ids = new Set();
                state.loaded = true;
                updateButtons();
                return;
            }
            const data = await res.json().catch(() => ({}));
            const favs = Array.isArray(data && data.favorites) ? data.favorites : [];
            state.ids = new Set(favs.map(f => normalizeId(f.place_id)).filter(Boolean));
            state.loaded = true;
            updateButtons();
        } catch {
            state.ids = new Set();
            state.loaded = true;
            updateButtons();
        }
    }

    async function addFavorite(payload) {
        const res = await fetch('/api/favorites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const msg = (data && data.message) ? data.message : 'Nie udało się dodać do ulubionych';
            throw new Error(msg);
        }
        return data;
    }

    async function removeFavorite(placeId) {
        const id = normalizeId(placeId);
        const res = await fetch(`/api/favorites/${encodeURIComponent(id)}`, { method: 'DELETE' });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
            const msg = (data && data.message) ? data.message : 'Nie udało się usunąć z ulubionych';
            throw new Error(msg);
        }
        return data;
    }

    function getPayloadFromElement(el) {
        const place_id = normalizeId(el.getAttribute('data-restaurant-id'));
        const name = el.dataset.name || (el.querySelector('h4,h5') ? el.querySelector('h4,h5').textContent.trim() : null);
        const city = el.dataset.city || (el.querySelector('.city') ? el.querySelector('.city').textContent.trim() : null);
        const type = el.dataset.type || (el.querySelector('.rest-type,.type') ? el.querySelector('.rest-type,.type').textContent.trim() : null);
        const rating = el.dataset.rating ? Number(el.dataset.rating) : null;
        const price_level = el.dataset.price || el.dataset.price_level || null;
        const imgEl = el.querySelector('img');
        const image = imgEl ? imgEl.getAttribute('data-photo-ref') || imgEl.src : (el.dataset.image || null);
        return { place_id, name, city, type, rating, price_level, image };
    }

    async function toggleFromElement(cardOrRow) {
        const payload = getPayloadFromElement(cardOrRow);
        if (!payload.place_id) return;

        try {
            if (has(payload.place_id)) {
                await removeFavorite(payload.place_id);
                state.ids.delete(payload.place_id);
                updateButtons();
                if (typeof showCenterNotice === 'function') {
                    showCenterNotice('Usunięto z ulubionych', { kind: 'info', title: 'Ulubione', durationMs: 1800, animated: false });
                }
            } else {
                await addFavorite(payload);
                state.ids.add(payload.place_id);
                updateButtons();
                if (typeof showCenterNotice === 'function') {
                    showCenterNotice('Dodano do ulubionych', { kind: 'success', title: 'Ulubione', durationMs: 1800, animated: false });
                }
            }

            window.dispatchEvent(new CustomEvent('favorites-changed', { detail: { place_id: payload.place_id, isFavorite: has(payload.place_id) } }));
        } catch (e) {
            const msg = (e && e.message) ? e.message : 'Wystąpił błąd';
            if (typeof showCenterNotice === 'function') {
              
                showCenterNotice(msg === 'Not authenticated' ? 'Zaloguj się, aby dodać do ulubionych' : msg, { kind: 'error', title: 'Ulubione', durationMs: 2600, animated: false });
            }
        }
    }

    function setupFavorites() {
    
        if (setupFavorites._bound) return;
        setupFavorites._bound = true;

        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.favorite-btn');
            if (!btn) return;
            e.preventDefault();
            e.stopPropagation();

            const host = btn.closest('.restaurant-card, .browse-restaurant');
            if (!host) return;
            toggleFromElement(host);
        });

   
        window.addEventListener('auth-changed', () => {
            load();
        });
    }


    window.ResBookFavorites = {
        load,
        has,
        updateButtons,
        toggleFromElement
    };
    window.setupFavorites = setupFavorites;
})();

function translateOpeningHoursToPl(weekdayText = []) {
    const dayMap = {
        'Monday': 'Poniedziałek',
        'Tuesday': 'Wtorek',
        'Wednesday': 'Środa',
        'Thursday': 'Czwartek',
        'Friday': 'Piątek',
        'Saturday': 'Sobota',
        'Sunday': 'Niedziela'
    };
    function normalizeSpaces(value) {
        return String(value)
            .replace(/[\u00A0\u202F\u2009]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function to24h(hour, minute, meridiem) {
        let h = Number(hour);
        const m = Number(minute ?? 0);
        const mer = String(meridiem).toUpperCase();
        if (mer === 'AM') {
            if (h === 12) h = 0;
        } else if (mer === 'PM') {
            if (h !== 12) h += 12;
        }
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }

    function convertLineTimesTo24h(line) {
        let s = normalizeSpaces(line);

       
        s = s.replace(
            /(\b\d{1,2})(?::(\d{2}))?\s*[–-]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\b/g,
            (match, h1, m1, h2, m2, mer) => {
                const end24 = to24h(h2, m2 ?? '00', mer);
                const startHour = Number(h1);
                const startMin = m1 ?? '00';

            
                const endParts = end24.split(':').map(Number);
                const endMinutes = endParts[0] * 60 + endParts[1];

                const cand = (startMer) => {
                    const start24 = to24h(h1, startMin, startMer);
                    const sp = start24.split(':').map(Number);
                    const startMinutes = sp[0] * 60 + sp[1];
                    const duration = endMinutes - startMinutes;
                    return { start24, duration };
                };

                const c1 = cand('AM');
                const c2 = cand('PM');

                const ok = (c) => c.duration >= 0 && c.duration <= 18 * 60;
                let chosen = null;
                if (ok(c1) && ok(c2)) {
                    chosen = c1.duration <= c2.duration ? c1 : c2;
                } else if (ok(c1)) {
                    chosen = c1;
                } else if (ok(c2)) {
                    chosen = c2;
                } else {
                
                    chosen = { start24: to24h(h1, startMin, mer) };
                }

                return `${chosen.start24} – ${end24}`;
            }
        );

    
        s = s.replace(/\b(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\b/g, (_, h, m, mer) => to24h(h, m ?? '00', mer));

        return s;
    }

    return weekdayText.map(line => {
        if (typeof line !== 'string') return '';
        let out = normalizeSpaces(line);
        for (const [en, pl] of Object.entries(dayMap)) {
            if (out.startsWith(en + ':')) {
                out = pl + out.slice(en.length);
                break;
            }
        }
        out = out.replace(/\bClosed\b/g, 'Zamknięte');
        out = out.replace(/\bOpen 24 hours\b/g, 'Otwarte 24h');

    
        const parts = out.split(':');
        if (parts.length >= 2) {
            const prefix = parts[0];
            const rest = parts.slice(1).join(':').trim();
            out = `${prefix}: ${convertLineTimesTo24h(rest)}`;
        } else {
            out = convertLineTimesTo24h(out);
        }
        return out;
    }).filter(Boolean);
}


async function loadAndRenderRestaurants() {
    try {
        const response = await fetch('/api/restaurants?location=Warszawa');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.success && data.restaurants && data.restaurants.length > 0) {
            renderRestaurants(data.restaurants);
           
            renderRandomGuestReviews(data.restaurants);
        } else {
            console.error('No restaurants received from API');
            document.querySelector('.restaurant-cards').innerHTML = '<p>Brak dostępnych restauracji</p>';
        }
    } catch (error) {
        console.error('Error loading restaurants:', error);
        document.querySelector('.restaurant-cards').innerHTML = '<p>Błąd ładowania restauracji</p>';
    }
}

function shuffleArray(arr) {
    const a = Array.isArray(arr) ? arr.slice() : [];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function starsForRating(value) {
    const n = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
    return '★'.repeat(n) + '☆'.repeat(5 - n);
}

async function fetchJsonWithTimeout(url, timeoutMs = 9000) {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null;
    } finally {
        clearTimeout(t);
    }
}

async function renderRandomGuestReviews(restaurants) {
    const container = document.getElementById('guest-reviews');
    if (!container) return;

    const candidates = (Array.isArray(restaurants) ? restaurants : []).filter(r => r && r.id);
    if (candidates.length === 0) {
        container.innerHTML = '<div style="color:#888;text-align:center;padding:8px 0;">Brak opinii do wyświetlenia.</div>';
        return;
    }

    container.innerHTML = '<div class="loading-text" style="color:#888;text-align:center;padding:8px 0;">Ładowanie losowych opinii...</div>';

    const fallbackImage = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=400&q=80';
    const shuffledRestaurants = shuffleArray(candidates);
    const restaurantsToProbe = shuffledRestaurants.slice(0, Math.min(6, shuffledRestaurants.length));

    const reviewPool = [];

   
    for (const r of restaurantsToProbe) {
        const details = await fetchJsonWithTimeout(`/api/restaurant-details/${encodeURIComponent(r.id)}`);
        const reviews = Array.isArray(details && details.reviews) ? details.reviews : [];
        for (const rev of reviews) {
            const text = (rev && rev.text) ? String(rev.text).trim() : '';
            if (!text) continue;
            reviewPool.push({
                text,
                rating: rev.rating,
                author: rev.author_name || 'Gość',
                time: rev.relative_time_description || '',
                restaurant: r
            });
        }
        if (reviewPool.length >= 25) break;
    }

    if (reviewPool.length === 0) {
        container.innerHTML = '<div style="color:#888;text-align:center;padding:8px 0;">Brak opinii do wyświetlenia.</div>';
        return;
    }

    const selected = shuffleArray(reviewPool).slice(0, 3);
    container.innerHTML = '';

    selected.forEach(item => {
        const card = document.createElement('div');
        card.className = 'review-card';

        const img = document.createElement('img');
        let imageUrl = fallbackImage;
        if (item.restaurant && item.restaurant.image) {
            imageUrl = item.restaurant.image.startsWith('http')
                ? item.restaurant.image
                : `/api/restaurant-photo/${encodeURIComponent(item.restaurant.image)}`;
        }
        img.src = imageUrl;
        img.alt = item.restaurant && item.restaurant.name ? item.restaurant.name : 'Restauracja';
        img.style.width = '80px';
        img.style.height = '80px';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '50%';
        img.style.marginBottom = '10px';
        img.onerror = function() {
            img.onerror = null;
            img.src = fallbackImage;
        };

        const p = document.createElement('p');
        p.className = 'review-text';
        p.textContent = `"${item.text}"`;

        const stars = document.createElement('div');
        stars.className = 'stars';
        stars.textContent = starsForRating(item.rating);

        const author = document.createElement('span');
        author.className = 'review-author';
        author.textContent = item.time ? `${item.author} • ${item.time}` : item.author;

        const rest = document.createElement('span');
        rest.className = 'review-restaurant';
        const restName = item.restaurant && item.restaurant.name ? item.restaurant.name : 'Restauracja';
        const restCity = item.restaurant && item.restaurant.city ? item.restaurant.city : '';
        rest.textContent = restCity ? `Restauracja: ${restName} (${restCity})` : `Restauracja: ${restName}`;

        card.appendChild(img);
        card.appendChild(p);
        card.appendChild(stars);
        card.appendChild(author);
        card.appendChild(rest);

        container.appendChild(card);
    });
}

function showCenterNotice(message, options = {}) {
    const { kind = 'info', title = 'Powiadomienie', durationMs = 2600, animated = true } = options;

    const existing = document.getElementById('center-notice');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'center-notice';
    el.className = `center-notice center-notice--${kind}`;

    const titleEl = document.createElement('div');
    titleEl.className = 'center-notice__title';
    titleEl.textContent = title;

    const msgEl = document.createElement('div');
    msgEl.className = 'center-notice__message';
    if (animated) msgEl.classList.add('loading-text');
    msgEl.textContent = String(message || '').trim() || '...';

    el.appendChild(titleEl);
    el.appendChild(msgEl);
    document.body.appendChild(el);

    const removeNow = () => {
        if (!el.isConnected) return;
        el.classList.add('fade-out');
        setTimeout(() => {
            if (el.isConnected) el.remove();
        }, 240);
    };


    setTimeout(removeNow, Math.max(900, Number(durationMs) || 0));


    el.addEventListener('click', removeNow);
}


function renderRestaurants(restaurants) {
    const container = document.querySelector('.restaurant-cards');
    
    if (!container) {
        console.error('Container .restaurant-cards not found');
        return;
    }
    
   
    container.innerHTML = '';
    
   
    restaurants.forEach(restaurant => {
        const card = createRestaurantCard(restaurant);
        container.appendChild(card);
    });
}


function createRestaurantCard(restaurant) {
    const card = document.createElement('div');
    card.className = 'restaurant-card';
    card.setAttribute('data-type', restaurant.type ? restaurant.type.toLowerCase() : 'unknown');
    card.setAttribute('data-city', restaurant.city || '');
    card.setAttribute('data-price', restaurant.price_level || '');
    card.setAttribute('data-restaurant-id', restaurant.id || '');
    card.dataset.name = restaurant.name || '';
    card.dataset.type = restaurant.type || '';
    card.dataset.rating = String(restaurant.rating || '');
    
  
    const starRating = getStarRating(restaurant.rating || 4);
    
   
    const fallbackImage = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=400&q=80';
    let imageUrl = fallbackImage;
    if (restaurant.image) {
        imageUrl = restaurant.image.startsWith('http')
            ? restaurant.image
            : `/api/restaurant-photo/${encodeURIComponent(restaurant.image)}`;
    }


    card.style.setProperty('--card-bg', `url("${imageUrl}")`);
    

    let hoursDisplay = 'Brak danych';
    if (restaurant.open_now === true) {
        hoursDisplay = 'Otwarte teraz';
    } else if (restaurant.open_now === false) {
        hoursDisplay = 'Zamknięte';
    } else if (restaurant.hours && restaurant.hours.trim() !== '') {
        hoursDisplay = restaurant.hours;
    }
    const isFav = window.ResBookFavorites && typeof window.ResBookFavorites.has === 'function'
        ? window.ResBookFavorites.has(restaurant.id)
        : false;

    const isCompared = window.ResBookCompare && typeof window.ResBookCompare.has === 'function'
        ? window.ResBookCompare.has(restaurant.id)
        : false;

    card.innerHTML = `
        <img src="${imageUrl}" alt="${restaurant.name}" onerror="this.onerror=null;this.src='${fallbackImage}';" style="width: 100%; height: 140px; object-fit: cover; border-radius: 8px 8px 0 0;">
        <button class="favorite-btn${isFav ? ' active' : ''}" aria-label="Ulubione" aria-pressed="${isFav ? 'true' : 'false'}" data-restaurant-id="${restaurant.id}" title="${isFav ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}">${isFav ? '♥' : '♡'}</button>
        <button class="compare-btn compare-add-btn${isCompared ? ' active' : ''}" aria-label="Dodaj do porównania" aria-pressed="${isCompared ? 'true' : 'false'}" data-restaurant-id="${restaurant.id}" title="${isCompared ? 'Usuń z porównania' : 'Dodaj do porównania'}">
            <span class="compare-add-plus" aria-hidden="true">${isCompared ? '✓' : '+'}</span>
            <span class="compare-add-label" aria-hidden="true">${isCompared ? 'W porównaniu' : 'Dodaj do porównania'}</span>
        </button>
        <div class="card-content" style="padding: 12px 14px 16px 14px; display: flex; flex-direction: column; gap: 6px;">
            <h4 class="rest-name" style="font-size: 1.25rem; margin: 0 0 2px 0; font-weight: 700; color: #2d7a4b;">${restaurant.name}</h4>
            <div class="rest-meta" style="font-size: 1.01rem; color: #555; margin-bottom: 2px;">${restaurant.city} &bull; <span class="rest-type">${restaurant.type || 'Inne'}</span></div>
            <div class="rest-stats" style="display: flex; align-items: center; gap: 10px; font-size: 1.08rem; margin-bottom: 2px; flex-wrap: wrap;">
                <span class="rest-rating" style="color: #e6b800;"><span class="stars">${starRating}</span> <span style="color:#333; font-weight:500;">${restaurant.rating || 4}</span></span>
                <span class="rest-price" style="color: #2d7a4b; font-weight: 600;">${restaurant.price_level || ''}</span>
                <span class="rest-hours" style="color:#888; font-size:0.98em; flex-basis: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${hoursDisplay}</span>
            </div>
            <button class="details-btn" data-restaurant-id="${restaurant.id}" style="margin-top:auto; padding:8px 0; background:#2d7a4b; color:#fff; border:none; border-radius:6px; font-weight:600; font-size:1.05rem; cursor:pointer; width:100%;">Zobacz szczegóły</button>
        </div>
    `;
    
    return card;
}


function getStarRating(rating) {
    const rounded = Math.round(rating);
    const fullStars = '★'.repeat(Math.min(rounded, 5));
    const emptyStars = '☆'.repeat(Math.max(0, 5 - rounded));
    return fullStars + emptyStars;
}


function setupRestaurantFilters() {
    const filterBtns = document.querySelectorAll('.filter-btn');
    
    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            const filterType = this.getAttribute('data-type');
            const cards = document.querySelectorAll('.restaurant-card');
            
            cards.forEach(card => {
                if (filterType === 'all') {
                    card.style.display = 'flex';
                } else {
                    const cardType = card.getAttribute('data-type');
                    card.style.display = cardType && cardType.includes(filterType.toLowerCase()) ? 'flex' : 'none';
                }
            });
        });
    });
}


function setupRestaurantModal() {
    const modal = document.getElementById('restaurant-modal');
    if (!modal) return;
    const closeBtn = modal.querySelector('.close-modal');

    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            modal.classList.remove('active');
        });
    }
 
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });

    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('details-btn')) {
            const card = e.target.closest('.restaurant-card, .browse-restaurant');
            if (card) {
                showRestaurantModal(card);
            }
        }
    });
}

function showRestaurantModal(card) {
    const modal = document.getElementById('restaurant-modal');
    const modalDetails = document.getElementById('modal-details');
    const fallbackImage = 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80';
    let name = '';
    let city = '';
    let type = '';
    let ratingText = '';
    let price = '';
    let image = fallbackImage;
    let placeId = '';


    if (card.classList.contains('browse-restaurant')) {
        name = card.dataset.name || (card.querySelector('h5') ? card.querySelector('h5').textContent.trim() : '');
        city = card.dataset.city || (card.querySelector('.city') ? card.querySelector('.city').textContent.trim() : '');
        type = card.dataset.type || (card.querySelector('.type') ? card.querySelector('.type').textContent.trim() : '');
        const ratingVal = parseFloat(card.dataset.rating || '0') || 0;
        const stars = ratingVal ? getStarRating(ratingVal) : '';
        ratingText = ratingVal ? `${stars} ${ratingVal}` : '';
        price = card.dataset.price || '';
        image = card.querySelector('img') ? card.querySelector('img').src : fallbackImage;
        placeId = card.getAttribute('data-restaurant-id') || (card.querySelector('.details-btn') ? card.querySelector('.details-btn').getAttribute('data-restaurant-id') : '');
    } else {

        name = card.querySelector('h4') ? card.querySelector('h4').textContent.trim() : '';
        const cardContent = card.querySelector('.card-content');
        if (cardContent) {
            const cityDiv = cardContent.querySelector('div');
            if (cityDiv) {
                city = cityDiv.textContent.split('•')[0].trim();
            }
        }
        type = card.querySelector('.rest-type') ? card.querySelector('.rest-type').textContent : '';
        ratingText = card.querySelector('.rest-rating') ? card.querySelector('.rest-rating').textContent : '';
        price = card.querySelector('.rest-price') ? card.querySelector('.rest-price').textContent : '';
        image = card.querySelector('img') ? card.querySelector('img').src : fallbackImage;
        placeId = card.getAttribute('data-restaurant-id');
    }
    const safeText = (v) => String(v || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const starsOnly = () => {
        const m = String(ratingText || '').match(/[★☆]+/);
        return m ? m[0] : '';
    };
    const ratingNumber = () => {
        const m = String(ratingText || '').match(/(\d+(?:\.\d+)?)/);
        return m ? m[1] : '';
    };

    modalDetails.innerHTML = `
        <div class="rest-modal">
            <div class="rest-modal__top">
                <div class="rest-modal__hero">
                    <img id="rest-hero-img" class="rest-hero-img" src="${image}" alt="${safeText(name)}" onerror="this.onerror=null;this.src='${fallbackImage}';">
                    <div class="rest-hero-thumbs" id="rest-hero-thumbs"></div>
                </div>

                <div class="rest-modal__info">
                    <div class="rest-title-row">
                        <h2 class="rest-title">${safeText(name)}</h2>
                    </div>

                    <div class="rest-top-links">
                        <a class="rest-maps" href="https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(placeId)}" target="_blank" rel="noopener noreferrer">Mapa</a>
                    </div>

                    <div class="rest-badges">
                        <span class="rest-badge">${safeText(city || '—')}</span>
                        <span class="rest-badge">${safeText(type || '—')}</span>
                        ${price ? `<span class="rest-badge rest-badge--price">${safeText(price)}</span>` : ''}
                        ${starsOnly() ? `<span class="rest-badge rest-badge--rating"><span class="rest-badge-stars">${safeText(starsOnly())}</span> ${safeText(ratingNumber() || '')}</span>` : ''}
                    </div>

                    <div class="rest-kv">
                        <div class="rest-kv__item">
                            <div class="rest-kv__k">Adres</div>
                            <div class="rest-kv__v" id="rest-address"><em>Ładowanie...</em></div>
                        </div>
                        <div class="rest-kv__item">
                            <div class="rest-kv__k">Telefon</div>
                            <div class="rest-kv__v" id="rest-phone"><em>Ładowanie...</em></div>
                        </div>
                        <div class="rest-kv__item">
                            <div class="rest-kv__k">Strona WWW</div>
                            <div class="rest-kv__v" id="rest-website"><em>Ładowanie...</em></div>
                        </div>
                    </div>

                    <div class="rest-hours" id="modal-hours"><em>Ładowanie godzin otwarcia...</em></div>

                    <div class="rest-actions">
                        <button class="reserve-btn rest-primary">Zarezerwuj stolik</button>
                        <button class="rest-secondary" id="rest-open-photos" type="button">Przeglądaj zdjęcia</button>
                    </div>
                </div>
            </div>

            <div class="rest-modal__bottom">
                <div class="rest-section">
                    <div class="rest-section__title">Opinie Google</div>
                    <div id="modal-reviews" class="rest-reviews"><em>Ładowanie opinii...</em></div>
                </div>
            </div>
        </div>
    `;
    modal.classList.add('active');

    const reserveBtn = modalDetails.querySelector('.reserve-btn');
    if (reserveBtn) {
        reserveBtn.addEventListener('click', () => {
           
            modal.classList.remove('active');
            openReservationModal({ placeId, name });
        }, { once: true });
    }

    const openPhotosBtn = modalDetails.querySelector('#rest-open-photos');
    if (openPhotosBtn) {
        openPhotosBtn.addEventListener('click', () => {
            if (window.ResBookCompare && typeof window.ResBookCompare.openGooglePhotos === 'function') {
                window.ResBookCompare.openGooglePhotos(placeId, name);
            } else {
               
                window.open(`https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(placeId)}`, '_blank', 'noopener');
            }
        });
    }
 
    fetch(`/api/restaurant-details/${placeId}`)
        .then(res => res.json())
        .then(data => {
            
            const addressEl = document.getElementById('rest-address');
            const phoneEl = document.getElementById('rest-phone');
            const websiteEl = document.getElementById('rest-website');

            const addr = data && (data.formatted_address || data.address) ? String(data.formatted_address || data.address) : '';
            if (addressEl) addressEl.innerHTML = addr ? safeText(addr) : '<em>Brak danych</em>';

            const phone = data && data.formatted_phone_number ? String(data.formatted_phone_number) : '';
            if (phoneEl) {
                phoneEl.innerHTML = phone
                    ? `<a class="rest-link" href="tel:${safeText(phone)}">${safeText(phone)}</a>`
                    : '<em>Brak danych</em>';
            }

            const website = data && data.website ? String(data.website) : '';
            if (websiteEl) {
                websiteEl.innerHTML = website
                    ? `<a class="rest-link" href="${safeText(website)}" target="_blank" rel="noopener noreferrer">${safeText(website.replace(/^https?:\/\//, ''))}</a>`
                    : '<em>Brak danych</em>';
            }

        
            const thumbs = document.getElementById('rest-hero-thumbs');
            const heroImg = document.getElementById('rest-hero-img');
            if (thumbs && heroImg) {
                const photos = Array.isArray(data && data.photos) ? data.photos : [];
                const refs = photos
                    .map(p => p && p.photo_reference ? String(p.photo_reference) : '')
                    .filter(Boolean)
                    .slice(0, 6);

                if (refs.length) {
                    thumbs.innerHTML = refs.map((ref, idx) => {
                        const tUrl = `/api/restaurant-photo/${encodeURIComponent(ref)}?maxwidth=240`;
                        return `<button type="button" class="rest-thumb" data-ref="${safeText(ref)}" aria-label="Zdjęcie ${idx + 1}"><img src="${tUrl}" alt="" loading="lazy"></button>`;
                    }).join('');

                    thumbs.querySelectorAll('button[data-ref]').forEach(btn => {
                        btn.addEventListener('click', () => {
                            const ref = btn.getAttribute('data-ref');
                            if (!ref) return;
                            heroImg.src = `/api/restaurant-photo/${encodeURIComponent(ref)}?maxwidth=1400`;
                            thumbs.querySelectorAll('.rest-thumb').forEach(b => b.classList.remove('active'));
                            btn.classList.add('active');
                        });
                    });

             
                    const first = thumbs.querySelector('.rest-thumb');
                    if (first) first.classList.add('active');
                   
                    if (image === fallbackImage) {
                        heroImg.src = `/api/restaurant-photo/${encodeURIComponent(refs[0])}?maxwidth=1400`;
                    }
                } else {
                    thumbs.innerHTML = '';
                }
            }

            let hoursHtml = '<em>Brak danych</em>';
            if (data && data.opening_hours) {
                if (data.opening_hours.weekday_text) {
                    const plLines = translateOpeningHoursToPl(data.opening_hours.weekday_text);
                    hoursHtml = `
                      <div class="rest-section-inline-title">Godziny otwarcia</div>
                      <div class="rest-hours-grid">${plLines.map(l => `<div class="rest-hours-line">${safeText(l)}</div>`).join('')}</div>
                    `;
                } else if (typeof data.opening_hours.open_now !== 'undefined') {
                    hoursHtml = `<div class="rest-section-inline-title">Status</div><div class="rest-hours-line">${data.opening_hours.open_now ? 'Otwarte teraz' : 'Zamknięte'}</div>`;
                }
            }
            document.getElementById('modal-hours').innerHTML = hoursHtml;

            const reviewsEl = document.getElementById('modal-reviews');
            if (reviewsEl) {
                const reviews = Array.isArray(data && data.reviews) ? data.reviews : [];
                if (reviews.length === 0) {
                    reviewsEl.innerHTML = '<strong>Opinie Google:</strong><br><em>Brak opinii</em>';
                } else {
                    const top = reviews.slice(0, 4);
                    const stars = (value) => {
                        const n = Math.max(0, Math.min(5, Math.round(Number(value) || 0)));
                        return '★'.repeat(n) + '☆'.repeat(5 - n);
                    };
                                        reviewsEl.innerHTML = `
                                                <div class="rest-reviews-grid">
                                                        ${top.map(r => {
                                                                const author = r.author_name || 'Gość';
                                                                const time = r.relative_time_description ? ` • ${r.relative_time_description}` : '';
                                                                const text = r.text ? String(r.text) : '';
                                                                const ratingStars = stars(r.rating);
                                                                return `
                                                                    <div class="rest-review">
                                                                        <div class="rest-review__head">
                                                                            <div class="rest-review__author">${safeText(author)}<span class="rest-review__time">${safeText(time)}</span></div>
                                                                            <div class="rest-review__stars">${safeText(ratingStars)}</div>
                                                                        </div>
                                                                        ${text ? `<div class="rest-review__text">${safeText(text)}</div>` : ''}
                                                                    </div>
                                                                `;
                                                        }).join('')}
                                                </div>
                                        `;
                }
            }
        })
        .catch(() => {
            document.getElementById('modal-hours').innerHTML = '<em>Błąd ładowania godzin otwarcia</em>';
            const reviewsEl = document.getElementById('modal-reviews');
            if (reviewsEl) reviewsEl.innerHTML = '<strong>Opinie Google:</strong><br><em>Błąd ładowania opinii</em>';

                        const addressEl = document.getElementById('rest-address');
                        const phoneEl = document.getElementById('rest-phone');
                        const websiteEl = document.getElementById('rest-website');
                        if (addressEl) addressEl.innerHTML = '<em>Brak danych</em>';
                        if (phoneEl) phoneEl.innerHTML = '<em>Brak danych</em>';
                        if (websiteEl) websiteEl.innerHTML = '<em>Brak danych</em>';
        });
}

function ensureReservationModalExists() {
    let modal = document.getElementById('reservation-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'reservation-modal';
    modal.className = 'modal';
    modal.innerHTML = `
      <div class="modal-content reservation-modal-content">
        <span class="close-modal" aria-label="Zamknij">&times;</span>
        <div id="reservation-modal-body"></div>
      </div>
    `;
    document.body.appendChild(modal);

    const closeBtn = modal.querySelector('.close-modal');
    if (closeBtn) closeBtn.addEventListener('click', () => modal.classList.remove('active'));
    window.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
    });
    return modal;
}

function openReservationModal({ placeId = '', name = '', reservationId = null, initialDate = null, initialTime = null, initialPartySize = null, initialZone = null } = {}) {
    const modal = ensureReservationModalExists();
    const body = modal.querySelector('#reservation-modal-body');
    if (!body) return;

    const isEdit = Number.isFinite(Number(reservationId)) && Number(reservationId) > 0;

    const getUserPreferences = () => {
        try {
            const raw = localStorage.getItem('userPreferences');
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return null;
            return parsed;
        } catch (_) {
            return null;
        }
    };

    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const today = `${yyyy}-${mm}-${dd}`;

    const fallbackTimeOptions = ['12:00','12:30','13:00','13:30','14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30','18:00','18:30','19:00','19:30','20:00','20:30','21:00'];

    const prefs = getUserPreferences();
    const preferredParty = prefs && Number(prefs.default_party_size);
    const preferredTime = prefs && prefs.default_time ? String(prefs.default_time) : '';

    const defaultDate = (isEdit && initialDate && /^\d{4}-\d{2}-\d{2}$/.test(String(initialDate)))
        ? String(initialDate)
        : today;

    const defaultZone = (initialZone && ['okno', 'ogród', 'cichy kąt'].includes(String(initialZone)))
        ? String(initialZone)
        : 'okno';

    body.innerHTML = `
            <h2 style="margin:0 0 8px 0;">${isEdit ? 'Zmień termin rezerwacji' : 'Rezerwacja'}</h2>
      <div style="color:#444;margin-bottom:10px;"><strong>Restauracja:</strong> ${name || '—'}</div>

      <div class="reservation-grid">
        <label class="reservation-field">
          <span class="reservation-label">Data</span>
                    <input id="reservation-date" type="date" value="${defaultDate}" min="${today}" />
        </label>
        <label class="reservation-field">
          <span class="reservation-label">Godzina</span>
          <select id="reservation-time">
                        ${fallbackTimeOptions.map(t => `<option value="${t}">${t}</option>`).join('')}
          </select>
        </label>
      </div>

            <div style="margin-top:12px;">
                <div style="font-weight:800;color:#2d7a4b;margin-bottom:8px;">Wybierz strefę</div>
                <div class="reservation-zone-map" role="group" aria-label="Wybór strefy">
                    <button type="button" class="reservation-zone" data-zone="okno" aria-label="Okno">
                        <div class="reservation-zone-title">Okno</div>
                        <div class="reservation-zone-sub">bliżej okna</div>
                    </button>
                    <button type="button" class="reservation-zone" data-zone="cichy kąt" aria-label="Cichy kąt">
                        <div class="reservation-zone-title">Cichy kąt</div>
                        <div class="reservation-zone-sub">spokojniej</div>
                    </button>
                    <button type="button" class="reservation-zone" data-zone="ogród" aria-label="Ogród">
                        <div class="reservation-zone-title">Ogród</div>
                        <div class="reservation-zone-sub">na zewnątrz</div>
                    </button>
                </div>
                <div id="reservation-zone-hint" style="margin-top:6px;color:#666;font-size:0.92rem;line-height:1.25;text-align:center;"></div>
            </div>

            ${isEdit ? `
                <div style="margin-top:12px;">
                    <div style="font-weight:800;color:#2d7a4b;margin-bottom:8px;">Liczba miejsc</div>
                    <div style="font-weight:700;color:#333;">${Number.isFinite(Number(initialPartySize)) ? Number(initialPartySize) : '—'} osób</div>
                </div>
            ` : `
                <div style="margin-top:12px;">
                    <div style="font-weight:800;color:#2d7a4b;margin-bottom:8px;">Wybierz liczbę miejsc (max 10)</div>
                    <div id="reservation-party" style="font-weight:700;color:#333;margin-bottom:8px;">Liczba osób: <span id="reservation-party-count">2</span>/10</div>
                    <div class="reservation-seat-picker" role="group" aria-label="Wybór liczby osób">
                        ${Array.from({ length: 10 }).map((_, i) => `<button type="button" class="reservation-seat" data-seat="${i + 1}" aria-label="${i + 1} osób"></button>`).join('')}
                    </div>
                    <div style="margin-top:6px;color:#666;font-size:0.92rem;line-height:1.25;text-align:center;">
                        Powyżej 10 osób – w celu rezerwacji konieczny będzie kontakt telefoniczny z restauracją.
                    </div>
                </div>
            `}

            <button id="reservation-submit" class="reservation-submit">${isEdit ? 'Zapisz zmianę' : 'Potwierdź rezerwację'}</button>
      <div id="reservation-error" class="reservation-error" style="display:none;"></div>
    `;

        let partySize = isEdit
                ? (Number.isFinite(Number(initialPartySize)) ? Number(initialPartySize) : 2)
                : ((Number.isFinite(preferredParty) && preferredParty >= 1 && preferredParty <= 10) ? preferredParty : 2);

        let selectedZone = defaultZone;

        const partyCountEl = body.querySelector('#reservation-party-count');
        const seatBtns = Array.from(body.querySelectorAll('.reservation-seat'));
    const dateEl = body.querySelector('#reservation-date');
    const timeEl = body.querySelector('#reservation-time');
    const submitBtn = body.querySelector('#reservation-submit');
    const errEl = body.querySelector('#reservation-error');

        const zoneBtns = Array.from(body.querySelectorAll('.reservation-zone'));
        const zoneHintEl = body.querySelector('#reservation-zone-hint');

    const setZoneHint = () => {
        if (!zoneHintEl) return;
        if (selectedZone === 'okno') zoneHintEl.textContent = 'Wybrano: Okno';
        else if (selectedZone === 'ogród') zoneHintEl.textContent = 'Wybrano: Ogród';
        else if (selectedZone === 'cichy kąt') zoneHintEl.textContent = 'Wybrano: Cichy kąt';
        else zoneHintEl.textContent = '';
    };

    const renderZones = () => {
        zoneBtns.forEach(b => {
            const z = String(b.getAttribute('data-zone') || '').trim();
            if (z === selectedZone) b.classList.add('selected');
            else b.classList.remove('selected');
        });
        setZoneHint();
    };

    zoneBtns.forEach(b => {
        b.addEventListener('click', () => {
            const z = String(b.getAttribute('data-zone') || '').trim();
            if (['okno', 'ogród', 'cichy kąt'].includes(z)) {
                selectedZone = z;
                renderZones();
            }
        });
    });

    renderZones();

    
    if (timeEl) {
        const preferred = (isEdit && initialTime) ? String(initialTime) : preferredTime;
        const options = Array.from(timeEl.querySelectorAll('option')).map(o => o.value);
        if (preferred && options.includes(preferred)) {
            timeEl.value = preferred;
        }
    }

    const renderSeats = () => {
        if (partyCountEl) partyCountEl.textContent = String(partySize);
        seatBtns.forEach((b, idx) => {
            if (idx < partySize) b.classList.add('selected');
            else b.classList.remove('selected');
        });
    };

    if (!isEdit) {
        seatBtns.forEach((b) => {
            b.addEventListener('click', () => {
                const n = Number(b.getAttribute('data-seat'));
                if (Number.isFinite(n) && n >= 1 && n <= 10) {
                    partySize = n;
                    renderSeats();
                }
            });
        });
    }

    renderSeats();
    modal.classList.add('active');

    const parseTimeToMinutes = (hhmm) => {
        const m = /^\s*(\d{2}):(\d{2})\s*$/.exec(String(hhmm || ''));
        if (!m) return null;
        const h = Number(m[1]);
        const mi = Number(m[2]);
        if (!Number.isFinite(h) || !Number.isFinite(mi) || h < 0 || h > 23 || mi < 0 || mi > 59) return null;
        return h * 60 + mi;
    };

    const setSubmitEnabled = (enabled) => {
        if (!submitBtn) return;
        submitBtn.disabled = !enabled;
        submitBtn.style.opacity = enabled ? '1' : '0.65';
        submitBtn.style.cursor = enabled ? 'pointer' : 'not-allowed';
    };

    const validateReservationDateTime = () => {
        const date = dateEl ? String(dateEl.value || '').trim() : '';
        const time = timeEl ? String(timeEl.value || '').trim() : '';

        if (!date || !time) {
            setSubmitEnabled(false);
            return false;
        }

        const dt = new Date(`${date}T${time}`);
        if (isNaN(dt.getTime())) {
            if (errEl) { errEl.textContent = 'Nieprawidłowa data lub godzina.'; errEl.style.display = 'block'; }
            setSubmitEnabled(false);
            return false;
        }

        const now = Date.now();
        const minLeadMs = 60 * 60 * 1000;
      
        const minAllowed = now + minLeadMs - 30 * 1000;
        const tooSoon = dt.getTime() < minAllowed;
        if (tooSoon) {
            if (errEl) { errEl.textContent = 'Rezerwacja musi być co najmniej godzinę od teraz.'; errEl.style.display = 'block'; }
            setSubmitEnabled(false);
            return false;
        }

        if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
        setSubmitEnabled(true);
        return true;
    };

    const updateTimeOptionsForToday = () => {
        if (!dateEl || !timeEl) return;

        const selectedDate = String(dateEl.value || '').trim();
        const now2 = new Date();
        const yyyy2 = now2.getFullYear();
        const mm2 = String(now2.getMonth() + 1).padStart(2, '0');
        const dd2 = String(now2.getDate()).padStart(2, '0');
        const today2 = `${yyyy2}-${mm2}-${dd2}`;

        const isToday = selectedDate === today2;
        const nowMinutes = now2.getHours() * 60 + now2.getMinutes();
        const minAllowedMinutes = nowMinutes + 60;

        const options = Array.from(timeEl.querySelectorAll('option'));
        options.forEach(opt => {
            const mins = parseTimeToMinutes(opt.value);
            if (mins == null) {
                opt.disabled = false;
                return;
            }
        
            opt.disabled = isToday ? (mins < minAllowedMinutes) : false;
        });

       
        const currentOpt = timeEl.selectedOptions && timeEl.selectedOptions[0];
        if (currentOpt && currentOpt.disabled) {
            const next = options.find(o => !o.disabled);
            if (next) timeEl.value = next.value;
        }
    };

    if (dateEl) {
        dateEl.addEventListener('change', () => {
            refreshAllowedTimes().finally(() => {
                updateTimeOptionsForToday();
                validateReservationDateTime();
            });
        });
    }
    if (timeEl) {
        timeEl.addEventListener('change', () => {
            validateReservationDateTime();
        });
    }

    const setTimeOptions = (times) => {
        if (!timeEl) return;
        const current = String(timeEl.value || '').trim();
        const unique = Array.from(new Set((Array.isArray(times) ? times : []).map(t => String(t).trim()).filter(Boolean)));
        const finalTimes = unique.length > 0 ? unique : fallbackTimeOptions;
        timeEl.innerHTML = finalTimes.map(t => `<option value="${t}">${t}</option>`).join('');
        if (finalTimes.includes(current)) timeEl.value = current;
        else if (isEdit && initialTime && finalTimes.includes(String(initialTime))) timeEl.value = String(initialTime);
        else if (!isEdit && preferredTime && finalTimes.includes(preferredTime)) timeEl.value = preferredTime;
        else timeEl.value = finalTimes[0] || '';
    };

    const refreshAllowedTimes = async () => {
        if (!placeId || !dateEl) return;
        const date = String(dateEl.value || '').trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
        try {
            const resp = await fetch(`/api/booking-hours/${encodeURIComponent(placeId)}?date=${encodeURIComponent(date)}`);
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok || !data || !data.success) return;
            if (data.hoursKnown && Array.isArray(data.allowed_times) && data.allowed_times.length > 0) {
                setTimeOptions(data.allowed_times);
            }
        } catch (e) {
          
        }
    };

    refreshAllowedTimes().finally(() => {
        updateTimeOptionsForToday();
        validateReservationDateTime();
    });

    if (submitBtn) {
        submitBtn.addEventListener('click', async () => {
            if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }
            const date = dateEl ? String(dateEl.value || '').trim() : '';
            const time = timeEl ? String(timeEl.value || '').trim() : '';
            if (!date || !time) {
                if (errEl) { errEl.textContent = 'Wybierz datę i godzinę.'; errEl.style.display = 'block'; }
                return;
            }

            if (!validateReservationDateTime()) {
                return;
            }

            try {
                const url = isEdit ? `/api/reservations/${encodeURIComponent(String(reservationId))}` : '/api/reservations';
                const method = isEdit ? 'PATCH' : 'POST';
                const payload = isEdit
                    ? { date, time, zone: selectedZone }
                    : { place_id: placeId || null, restaurant: name || 'Restauracja', date, time, party_size: partySize, zone: selectedZone };

                const resp = await fetch(url, {
                    method,
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (resp.status === 401) {
                    modal.classList.remove('active');
                    if (typeof showCenterNotice === 'function') {
                        showCenterNotice('Zaloguj się, aby zarezerwować stolik.', { kind: 'info', title: 'Rezerwacje', durationMs: 2600, animated: false });
                    }
                    if (typeof showLoginModal === 'function') {
                        showLoginModal();
                    }
                    return;
                }

                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data || !data.success) {
                    if (data && data.code === 'PHONE_REQUIRED') {
                       
                        modal.classList.remove('active');
                        if (typeof showCenterNotice === 'function') {
                            showCenterNotice('Uzupełnij numer telefonu w „Moje konto” → „Konto”, aby zarezerwować stolik.', { kind: 'info', title: 'Rezerwacje', durationMs: 3600, animated: false });
                        }
                        if (typeof window.openUserPanelSection === 'function') {
                            window.openUserPanelSection('account');
                        } else if (typeof showUserPanel === 'function') {
                            try {
                                const u = JSON.parse(localStorage.getItem('user') || 'null');
                                if (u) showUserPanel(u);
                            } catch (_) {}
                        }
                        return;
                    }
                    const msg = (data && data.message) ? data.message : 'Nie udało się utworzyć rezerwacji.';
                    if (errEl) { errEl.textContent = msg; errEl.style.display = 'block'; }
                    return;
                }

                modal.classList.remove('active');
                if (typeof showCenterNotice === 'function') {
                    showCenterNotice(isEdit ? 'Zmieniono termin rezerwacji!' : 'Rezerwacja została zapisana!', { kind: 'success', title: 'Rezerwacje', durationMs: 2600, animated: false });
                }
            } catch (e) {
                console.error('Reservation error:', e);
                if (errEl) { errEl.textContent = 'Błąd połączenia z serwerem.'; errEl.style.display = 'block'; }
            }
        });
    }
}


document.addEventListener('DOMContentLoaded', () => {
    const cityEl = document.getElementById('browse-city');
    if (!cityEl) return;
    try {
        const raw = localStorage.getItem('userPreferences');
        if (!raw) return;
        const prefs = JSON.parse(raw);
        const city = prefs && prefs.default_city ? String(prefs.default_city).trim() : '';
        if (city && !String(cityEl.value || '').trim()) {
            cityEl.value = city;
        }
    } catch (_) {}
});


(() => {
    const STORAGE_KEY = 'theme';

    const applyTheme = (theme) => {
        const isDark = theme === 'dark';
        document.body.classList.toggle('dark', isDark);

        const btn = document.getElementById('theme-toggle');
        if (btn) {
            btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
            btn.textContent = isDark ? 'Jasny' : 'Ciemny';
        }
    };

    const getSavedTheme = () => {
        try {
            const v = localStorage.getItem(STORAGE_KEY);
            return (v === 'dark' || v === 'light') ? v : null;
        } catch (_) {
            return null;
        }
    };

    const setSavedTheme = (theme) => {
        try {
            localStorage.setItem(STORAGE_KEY, theme);
        } catch (_) {}
    };

   
    const initial = getSavedTheme() || 'light';
    applyTheme(initial);

    document.addEventListener('DOMContentLoaded', () => {
        const btn = document.getElementById('theme-toggle');
        if (!btn) return;

        btn.addEventListener('click', () => {
            const isDark = document.body.classList.contains('dark');
            const next = isDark ? 'light' : 'dark';
            setSavedTheme(next);
            applyTheme(next);
        });
    });
})();


const newsletterForm = document.querySelector('.newsletter-form');
if (newsletterForm) {
    newsletterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const emailInput = newsletterForm.querySelector('input[type="email"]');
        const email = emailInput ? String(emailInput.value || '').trim() : '';

        showCenterNotice('Trwa zapisywanie do newslettera...', { kind: 'info', title: 'Newsletter', durationMs: 1400, animated: true });

        try {
            const response = await fetch('/api/newsletter/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            const data = await response.json().catch(() => ({}));

            if (data && data.success) {
                showCenterNotice(
                    data.message || (data.alreadySubscribed ? 'Jesteś już zapisany do newslettera' : 'Dziękujemy za zapis do newslettera!'),
                    {
                        kind: data.alreadySubscribed ? 'info' : 'success',
                        title: 'Newsletter',
                        durationMs: 2600,
                        animated: false
                    }
                );
                newsletterForm.reset();
            } else {
                showCenterNotice((data && data.message) ? data.message : 'Wystąpił błąd podczas zapisu do newslettera', {
                    kind: 'error',
                    title: 'Newsletter',
                    durationMs: 2800,
                    animated: false
                });
            }
        } catch (error) {
            console.error('Newsletter subscribe error:', error);
            showCenterNotice('Wystąpił błąd podczas zapisu do newslettera', {
                kind: 'error',
                title: 'Newsletter',
                durationMs: 2800,
                animated: false
            });
        }
    });
}


const loginForm = document.getElementById('login-form');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = loginForm.email.value;
        const password = loginForm.password.value;

        if (typeof showCenterNotice === 'function') {
            showCenterNotice('Trwa logowanie...', { kind: 'info', title: 'Logowanie', durationMs: 1400, animated: true });
        }
        
        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json().catch(() => ({}));
            
            if (response.ok && data && data.success) {
                document.getElementById('login-success').style.display = 'block';
                if (typeof showCenterNotice === 'function') {
                    showCenterNotice('Zalogowano pomyślnie!', { kind: 'success', title: 'Logowanie', durationMs: 1600, animated: false });
                }
                setTimeout(() => location.reload(), 1500);
            } else {
                if (typeof showCenterNotice === 'function') {
                    showCenterNotice((data && data.message) ? data.message : 'Nie udało się zalogować', { kind: 'error', title: 'Logowanie', durationMs: 2600, animated: false });
                }
            }
        } catch (error) {
            console.error('Login error:', error);
            if (typeof showCenterNotice === 'function') {
                showCenterNotice('Wystąpił błąd podczas logowania', { kind: 'error', title: 'Logowanie', durationMs: 2600, animated: false });
            }
        }
    });
}


const registerForm = document.getElementById('register-form');
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = registerForm.name.value;
        const email = registerForm.email.value;
        const password = registerForm.password.value;

        const dialCodeEl = registerForm.querySelector('[name="dial_code"]');
        const phoneNationalEl = registerForm.querySelector('[name="phone_national"]');
        const dial_code = dialCodeEl ? String(dialCodeEl.value || '+48').trim() : '+48';
        const phone_national_raw = phoneNationalEl ? String(phoneNationalEl.value || '').trim() : '';
        const digits = phone_national_raw.replace(/\D+/g, '');

        const minDigits = (dial_code === '+48') ? 9 : 6;
        const maxDigits = 14;
        if (!digits || digits.length < minDigits || digits.length > maxDigits || (dial_code === '+48' && digits.length !== 9)) {
            if (typeof showCenterNotice === 'function') {
                showCenterNotice('Podaj poprawny numer telefonu.', { kind: 'error', title: 'Rejestracja', durationMs: 2800, animated: false });
            }
            if (phoneNationalEl) phoneNationalEl.focus();
            return;
        }
        const phone = `${dial_code} ${digits}`;

        const acceptTermsEl = registerForm.querySelector('input[name="acceptTerms"]');
        const newsletterEl = registerForm.querySelector('input[name="newsletter"]');
        const acceptTerms = acceptTermsEl ? !!acceptTermsEl.checked : true;
        const newsletter = newsletterEl ? !!newsletterEl.checked : false;

        if (!acceptTerms) {
            if (typeof showCenterNotice === 'function') {
                showCenterNotice('Musisz zaakceptować regulamin.', { kind: 'error', title: 'Rejestracja', durationMs: 2600, animated: false });
            }
            return;
        }

        if (typeof showCenterNotice === 'function') {
            showCenterNotice('Trwa rejestracja...', { kind: 'info', title: 'Rejestracja', durationMs: 1400, animated: true });
        }
        
        try {
            const response = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password, newsletter, dial_code, phone_national: digits, phone })
            });

            const data = await response.json().catch(() => ({}));
            
            if (response.ok && data && data.success) {
                document.getElementById('register-success').style.display = 'block';
                if (typeof showCenterNotice === 'function') {
                    showCenterNotice('Rejestracja zakończona sukcesem!', { kind: 'success', title: 'Rejestracja', durationMs: 1700, animated: false });
                }
                try {
                    if (data.user) {
                        localStorage.setItem('user', JSON.stringify(data.user));
                        localStorage.setItem('isLoggedIn', 'true');
                    }
                } catch (_) {}
                setTimeout(() => location.reload(), 1500);
            } else {
                if (typeof showCenterNotice === 'function') {
                    showCenterNotice((data && data.message) ? data.message : 'Nie udało się zarejestrować', { kind: 'error', title: 'Rejestracja', durationMs: 2800, animated: false });
                }
            }
        } catch (error) {
            console.error('Register error:', error);
            if (typeof showCenterNotice === 'function') {
                showCenterNotice('Wystąpił błąd podczas rejestracji', { kind: 'error', title: 'Rejestracja', durationMs: 2800, animated: false });
            }
        }
    });
}


document.addEventListener('click', (e) => {
    const modalTrigger = e.target.closest('.footer-link[data-modal]');
    if (!modalTrigger) return;

    e.preventDefault();
    const modalType = modalTrigger.getAttribute('data-modal');
    const modalContent = document.getElementById(`${modalType}-modal-content`);

    if (modalContent) {
        const modal = document.getElementById('footer-modal');
        const footerModalContent = document.getElementById('footer-modal-content');

        footerModalContent.innerHTML = modalContent.innerHTML;


        try {
            setupContactForms(footerModalContent);
        } catch (_) {}

        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
});


const closeFooterModal = document.getElementById('close-footer-modal');
if (closeFooterModal) {
    closeFooterModal.addEventListener('click', () => {
        const modal = document.getElementById('footer-modal');
        if (modal) modal.classList.remove('active');
        document.body.style.overflow = '';
    });
}


const footerModalEl = document.getElementById('footer-modal');
if (footerModalEl) {
    footerModalEl.addEventListener('click', (e) => {
        if (e.target === footerModalEl) {
            footerModalEl.classList.remove('active');
            document.body.style.overflow = '';
        }
    });
}



function getStoredUserSafe() {
    try {
        const raw = localStorage.getItem('user');
        if (!raw) return null;
        const u = JSON.parse(raw);
        if (!u || typeof u !== 'object') return null;
        return u;
    } catch (_) {
        return null;
    }
}

async function fetchSessionUserSafe() {
    try {
        const r = await fetch('/api/user', { method: 'GET' });
        const data = await r.json().catch(() => ({}));
        if (data && data.success && data.user) return data.user;
        return null;
    } catch (_) {
        return null;
    }
}

function ensureContactHintEl(form) {
    if (!form) return null;
    let el = form.querySelector('[data-contact-hint]');
    if (el) return el;
    el = document.createElement('div');
    el.setAttribute('data-contact-hint', '');
    el.style.marginTop = '8px';
    el.style.fontWeight = '700';
    el.style.fontSize = '0.98rem';
    el.style.textAlign = 'center';
    el.style.display = 'none';
    form.appendChild(el);
    return el;
}

function setContactHint(form, text, kind) {
    const el = ensureContactHintEl(form);
    if (!el) return;
    const t = String(text || '').trim();
    if (!t) {
        el.style.display = 'none';
        el.textContent = '';
        return;
    }
    el.style.display = 'block';
    el.textContent = t;
    el.style.color = (kind === 'error') ? '#d9534f' : '#2d7a4b';
}

function applyUserToContactForm(form, user) {
    if (!form) return;
    const nameEl = form.querySelector('input[name="name"]');
    const emailEl = form.querySelector('input[name="email"]');
    const submitBtn = form.querySelector('button[type="submit"]');

    const hasUser = !!(user && user.name && user.email);
    if (nameEl) {
        nameEl.value = hasUser ? String(user.name) : '';
        nameEl.readOnly = true;
        if (!hasUser) nameEl.placeholder = 'Zaloguj się, aby wysłać wiadomość';
    }
    if (emailEl) {
        emailEl.value = hasUser ? String(user.email) : '';
        emailEl.readOnly = true;
        if (!hasUser) emailEl.placeholder = 'Zaloguj się, aby wysłać wiadomość';
    }
    if (submitBtn) {
        submitBtn.disabled = !hasUser;
        submitBtn.style.opacity = hasUser ? '1' : '0.7';
        submitBtn.style.cursor = hasUser ? 'pointer' : 'not-allowed';
    }
}

async function hydrateContactForm(form) {
    if (!form) return;
 
    const cached = getStoredUserSafe();
    const isLoggedIn = (localStorage.getItem('isLoggedIn') === 'true');
    if (cached && isLoggedIn) applyUserToContactForm(form, cached);
    else applyUserToContactForm(form, null);

   
    const fresh = await fetchSessionUserSafe();
    if (fresh && fresh.id) {
        try {
            localStorage.setItem('user', JSON.stringify(fresh));
            localStorage.setItem('isLoggedIn', 'true');
        } catch (_) {}
        applyUserToContactForm(form, fresh);
    } else {
        applyUserToContactForm(form, null);
    }
}

function setupContactForms(root) {
    const scope = root || document;
    const forms = Array.from(scope.querySelectorAll('form#contact-form'));
    if (!forms.length) return;

    forms.forEach(form => {
        if (form.dataset.contactReady === 'true') return;
        form.dataset.contactReady = 'true';

        const successEl = (form.parentElement && form.parentElement.querySelector('#contact-success'))
            ? form.parentElement.querySelector('#contact-success')
            : null;

        hydrateContactForm(form);

        form.addEventListener('submit', async (ev) => {
            ev.preventDefault();
            setContactHint(form, '', 'ok');
            if (successEl) successEl.style.display = 'none';

            const user = await fetchSessionUserSafe();
            if (!user || !user.id) {
                applyUserToContactForm(form, null);
                const msg = 'Zaloguj się, aby wysłać wiadomość.';
                setContactHint(form, msg, 'error');
                if (typeof showCenterNotice === 'function') {
                    showCenterNotice(msg, { kind: 'error', title: 'Kontakt', durationMs: 2600, animated: false });
                }
                if (typeof showLoginModal === 'function') {
                    try { showLoginModal(); } catch (_) {}
                }
                return;
            }

            const msgEl = form.querySelector('textarea[name="message"]');
            const message = msgEl ? String(msgEl.value || '').trim() : '';
            if (!message || message.length < 5) {
                setContactHint(form, 'Wpisz wiadomość (min. 5 znaków).', 'error');
                if (msgEl) msgEl.focus();
                return;
            }

            try {
                const resp = await fetch('/api/contact', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message })
                });
                const data = await resp.json().catch(() => ({}));
                if (resp.ok && data && data.success) {
                    if (msgEl) msgEl.value = '';
                    if (successEl) successEl.style.display = 'block';
                    setContactHint(form, '', 'ok');
                    if (typeof showCenterNotice === 'function') {
                        showCenterNotice('Wiadomość wysłana!', { kind: 'success', title: 'Kontakt', durationMs: 1600, animated: false });
                    }
                } else {
                    const m = (data && data.message) ? String(data.message) : 'Nie udało się wysłać wiadomości.';
                    setContactHint(form, m, 'error');
                }
            } catch (e) {
                setContactHint(form, 'Błąd sieci podczas wysyłania wiadomości.', 'error');
            }
        });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    setupContactForms(document);
});

