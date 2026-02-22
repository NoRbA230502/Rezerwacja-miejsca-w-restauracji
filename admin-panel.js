document.addEventListener('DOMContentLoaded', () => {
  const whoEl = document.getElementById('admin-page-who');
  const msgEl = document.getElementById('admin-page-msg');
  const refreshBtn = document.getElementById('admin-page-refresh');

  const adminUsersCountEl = document.getElementById('admin-users-count');
  const adminReservationsActiveEl = document.getElementById('admin-reservations-active');
  const adminSearchesRecentEl = document.getElementById('admin-searches-recent');
  const adminSearchStatsEl = document.getElementById('admin-search-stats');
  const adminSearchRecentEl = document.getElementById('admin-search-recent');
  const adminReservationsEl = document.getElementById('admin-reservations');
  const adminFavoritesEl = document.getElementById('admin-favorites');
  const adminNewsletterEl = document.getElementById('admin-newsletter');
  const adminMessagesEl = document.getElementById('admin-messages');
  const adminUsersEl = document.getElementById('admin-users');
  const adminUsersSearchInput = document.getElementById('admin-users-search');
  const adminUsersSearchBtn = document.getElementById('admin-users-search-btn');

  const tabButtons = Array.from(document.querySelectorAll('button[data-admin-tab]'));
  const tabPanels = Array.from(document.querySelectorAll('[data-admin-panel]'));

  let isAdminEnabled = false;
  let adminLastLoadedAt = 0;
  let activeTab = 'overview';

  const ensureToastContainer = () => {
    let el = document.getElementById('rb-toast-container');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rb-toast-container';
    el.className = 'rb-toast-container';
    document.body.appendChild(el);
    return el;
  };

  const showToast = (text, kind = 'ok', { timeoutMs = 3200 } = {}) => {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `rb-toast rb-toast--${kind}`;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.innerHTML = `
      <div class="rb-toast__content">
        <div class="rb-toast__text">${escapeHtml(text || '')}</div>
        <button type="button" class="rb-toast__close" aria-label="Zamknij">×</button>
      </div>
    `;
    container.appendChild(toast);

    const close = () => {
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 180);
    };
    const closeBtn = toast.querySelector('.rb-toast__close');
    if (closeBtn) closeBtn.addEventListener('click', close);
    setTimeout(close, Math.max(800, Number(timeoutMs) || 3200));
  };

  const ensureConfirmModal = () => {
    let overlay = document.getElementById('rb-confirm-overlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = 'rb-confirm-overlay';
    overlay.className = 'rb-modal-overlay';
    overlay.innerHTML = `
      <div class="rb-modal" role="dialog" aria-modal="true" aria-labelledby="rb-confirm-title">
        <div class="rb-modal__header">
          <div id="rb-confirm-title" class="rb-modal__title">Potwierdź</div>
          <button type="button" class="rb-modal__x" aria-label="Zamknij">×</button>
        </div>
        <div class="rb-modal__body">
          <div id="rb-confirm-text" class="rb-modal__text"></div>
          <div id="rb-confirm-hint" class="rb-modal__hint"></div>
        </div>
        <div class="rb-modal__footer">
          <button type="button" class="rb-modal__btn rb-modal__btn--ghost" data-rb-cancel>Anuluj</button>
          <button type="button" class="rb-modal__btn rb-modal__btn--danger" data-rb-confirm>Usuń</button>
        </div>
      </div>
    `;
    overlay.style.display = 'none';
    document.body.appendChild(overlay);
    return overlay;
  };

  const confirmModal = ({ title = 'Potwierdź', text = '', hint = '', confirmText = 'OK', cancelText = 'Anuluj', danger = true } = {}) => {
    const overlay = ensureConfirmModal();
    const modal = overlay.querySelector('.rb-modal');
    const titleEl = overlay.querySelector('#rb-confirm-title');
    const textEl = overlay.querySelector('#rb-confirm-text');
    const hintEl = overlay.querySelector('#rb-confirm-hint');
    const btnConfirm = overlay.querySelector('[data-rb-confirm]');
    const btnCancel = overlay.querySelector('[data-rb-cancel]');
    const btnX = overlay.querySelector('.rb-modal__x');
    const prevActive = document.activeElement;

    if (titleEl) titleEl.textContent = String(title || 'Potwierdź');
    if (textEl) textEl.textContent = String(text || '');
    if (hintEl) hintEl.textContent = String(hint || '');
    if (btnConfirm) btnConfirm.textContent = String(confirmText || 'OK');
    if (btnCancel) btnCancel.textContent = String(cancelText || 'Anuluj');
    if (btnConfirm) {
      btnConfirm.classList.toggle('rb-modal__btn--danger', !!danger);
      btnConfirm.classList.toggle('rb-modal__btn--primary', !danger);
    }

    overlay.style.display = 'flex';
    requestAnimationFrame(() => overlay.classList.add('is-open'));
    if (modal) {
      modal.classList.remove('is-visible');
      requestAnimationFrame(() => modal.classList.add('is-visible'));
    }

    const cleanup = () => {
      overlay.classList.remove('is-open');
      if (modal) modal.classList.remove('is-visible');
      setTimeout(() => {
        overlay.style.display = 'none';
      }, 160);
      if (prevActive && typeof prevActive.focus === 'function') {
        try { prevActive.focus(); } catch (_) {}
      }
      document.removeEventListener('keydown', onKey);
      overlay.removeEventListener('click', onOverlayClick);
      if (btnConfirm) btnConfirm.removeEventListener('click', onYes);
      if (btnCancel) btnCancel.removeEventListener('click', onNo);
      if (btnX) btnX.removeEventListener('click', onNo);
    };

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onNo();
      }
    };

    const onOverlayClick = (e) => {
      if (e.target === overlay) onNo();
    };

    let resolver;
    const promise = new Promise((resolve) => { resolver = resolve; });

    const onYes = () => { cleanup(); resolver(true); };
    const onNo = () => { cleanup(); resolver(false); };

    document.addEventListener('keydown', onKey);
    overlay.addEventListener('click', onOverlayClick);
    if (btnConfirm) btnConfirm.addEventListener('click', onYes);
    if (btnCancel) btnCancel.addEventListener('click', onNo);
    if (btnX) btnX.addEventListener('click', onNo);

    // Focus
    setTimeout(() => {
      try { (btnConfirm || btnCancel || btnX || modal).focus(); } catch (_) {}
    }, 0);

    return promise;
  };

  const fetchJson = async (url, options) => {
    try {
      const resp = await fetch(url, options);
      const data = await resp.json().catch(() => null);
      return { ok: resp.ok, status: resp.status, data };
    } catch (e) {
      return { ok: false, status: 0, data: null };
    }
  };

  const setMsg = (text, isError) => {
    if (!msgEl) return;
    msgEl.textContent = text || '';
    msgEl.dataset.kind = isError ? 'error' : 'ok';
  };

  const escapeHtml = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const formatDtPL = (iso) => {
    const d = new Date(String(iso || ''));
    if (isNaN(d.getTime())) return String(iso || '');
    return d.toLocaleString('pl-PL');
  };

  const kindLabel = (kindRaw) => {
    const k = String(kindRaw || '').trim().toLowerCase();
    if (!k) return '—';
    if (k === 'query') return 'Zapytanie';
    if (k === 'namecity') return 'Nazwa / miasto';
    if (k === 'near') return 'Najbliżej ulicy';
    if (k === 'nearby') return 'W pobliżu mnie';
    return String(kindRaw || '—');
  };

  const setTab = (key) => {
    const k = String(key || '').trim();
    if (!k) return;
    activeTab = k;

    tabButtons.forEach(btn => {
      const isActive = btn.getAttribute('data-admin-tab') === k;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    tabPanels.forEach(panel => {
      const isActive = panel.getAttribute('data-admin-panel') === k;
      panel.classList.remove('is-active', 'is-visible');
      if (isActive) {
        panel.classList.add('is-active');
        requestAnimationFrame(() => panel.classList.add('is-visible'));
      }
    });
  };

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => setTab(btn.getAttribute('data-admin-tab')));
  });

  const renderSearchStats = (stats) => {
    if (!adminSearchStatsEl) return;
    if (!stats) {
      adminSearchStatsEl.textContent = 'Brak danych.';
      return;
    }

    const topKinds = Array.isArray(stats.top_kinds) ? stats.top_kinds : [];
    const topQueries = Array.isArray(stats.top_queries) ? stats.top_queries : [];
    const topCities = Array.isArray(stats.top_cities) ? stats.top_cities : [];

    const mkList = (items, labelKey) => {
      if (!items.length) return '<div style="color:#777;">Brak</div>';
      return `<div style="display:flex;flex-direction:column;gap:6px;">${items.map(it => {
        const raw = (it && it[labelKey] != null) ? it[labelKey] : '—';
        const label = escapeHtml(labelKey === 'kind' ? kindLabel(raw) : raw);
        const count = Number(it && it.count) || 0;
        return `<div style="display:flex;justify-content:space-between;gap:10px;border:1px solid #eee;border-radius:10px;padding:8px 10px;background:#fafafa;">
          <span style="font-weight:900;color:#2d7a4b;min-width:0;white-space:normal;overflow-wrap:anywhere;word-break:break-word;">${label || '—'}</span>
          <span style="font-weight:900;color:#333;flex:0 0 auto;">${count}</span>
        </div>`;
      }).join('')}</div>`;
    };

    adminSearchStatsEl.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:8px;">
        <div style="background:#f7f7f7;border:1px solid #eee;border-radius:999px;padding:4px 10px;font-weight:900;color:#2d7a4b;font-size:0.95rem;">Łącznie: ${Number(stats.total) || 0}</div>
        <div style="background:#f7f7f7;border:1px solid #eee;border-radius:999px;padding:4px 10px;font-weight:900;color:#2d7a4b;font-size:0.95rem;">Użytkownicy: ${Number(stats.unique_users) || 0}</div>
        <div style="color:#666;font-weight:800;font-size:0.92rem;">Okno: ${Number(stats.days) || 0} dni</div>
      </div>

      <div style="display:grid;grid-template-columns:1fr;gap:10px;">
        <div>
          <div style="font-weight:900;color:#333;margin-bottom:6px;">Top typy</div>
          ${mkList(topKinds, 'kind')}
        </div>
        <div>
          <div style="font-weight:900;color:#333;margin-bottom:6px;">Top zapytania</div>
          ${mkList(topQueries, 'query')}
        </div>
        <div>
          <div style="font-weight:900;color:#333;margin-bottom:6px;">Top miasta</div>
          ${mkList(topCities, 'city')}
        </div>
      </div>
    `;
  };

  const renderRecentSearches = (items) => {
    if (!adminSearchRecentEl) return;
    const list = Array.isArray(items) ? items.slice(0, 30) : [];
    if (!list.length) {
      adminSearchRecentEl.innerHTML = '<div style="color:#777;">Brak wyszukiwań do pokazania.</div>';
      return;
    }

    const rows = list.map(it => {
      const who = (it.user_name || it.user_email)
        ? `${escapeHtml(it.user_name || '—')} (${escapeHtml(it.user_email || '')})`
        : 'Gość';

      const detailsParts = [];
      if (it.query) detailsParts.push(String(it.query));
      if (it.city) detailsParts.push(String(it.city));
      if (it.street) detailsParts.push(String(it.street));
      if (it.radius) detailsParts.push(`${String(it.radius)} m`);
      const details = escapeHtml(detailsParts.join(' • ') || '—');

      const when = it.created_at ? escapeHtml(formatDtPL(it.created_at)) : '—';
      const kind = escapeHtml(kindLabel(it.kind));
      const src = escapeHtml(it.source || '—');
      return `<tr>
        <td class="admin-td admin-td-when">${when}</td>
        <td class="admin-td admin-td-who">${who}</td>
        <td class="admin-td admin-td-kind">${kind}</td>
        <td class="admin-td admin-td-details">${details}</td>
        <td class="admin-td admin-td-src">${src}</td>
      </tr>`;
    }).join('');

    adminSearchRecentEl.innerHTML = `
      <div class="admin-table-wrap">
        <table class="admin-table" role="table">
          <thead>
            <tr>
              <th class="admin-th">Data</th>
              <th class="admin-th">Kto</th>
              <th class="admin-th">Typ</th>
              <th class="admin-th">Szczegóły</th>
              <th class="admin-th">Źródło</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  };

  const renderReservationsAdmin = (items) => {
    if (!adminReservationsEl) return;
    const list = Array.isArray(items) ? items.slice(0, 200) : [];
    if (!list.length) {
      adminReservationsEl.innerHTML = '<div style="color:#777;">Brak rezerwacji.</div>';
      return;
    }

    adminReservationsEl.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px;">${list.map(r => {
      const who = `${escapeHtml(r.user_name || '—')} • ${escapeHtml(r.user_email || '—')}${r.user_phone ? ` • ${escapeHtml(r.user_phone)}` : ''}`;
      const where = `${escapeHtml(r.restaurant || '—')}${r.place_id ? ` <span style="color:#666;font-weight:800;white-space:normal;overflow-wrap:anywhere;word-break:break-word;">(${escapeHtml(r.place_id)})</span>` : ''}`;
      const when = formatDtPL(r.datetime);
      const status = escapeHtml(r.status || '—');
      const zone = r.zone ? ` • ${escapeHtml(r.zone)}` : '';
      const party = r.party_size ? ` • ${escapeHtml(String(r.party_size))} os.` : '';
      const canCancel = String(r.status || '') === 'booked';
      return `<div style="border:1px solid #eee;border-radius:12px;padding:10px 12px;background:#fafafa;">
        <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;">
          <div style="min-width:0;flex:1 1 520px;">
            <div style="font-weight:900;color:#2d7a4b;white-space:normal;overflow-wrap:anywhere;word-break:break-word;">${where}</div>
            <div style="margin-top:4px;color:#333;font-weight:900;">${escapeHtml(when)}${party}${zone}</div>
            <div style="margin-top:4px;color:#666;font-weight:800;white-space:normal;overflow-wrap:anywhere;word-break:break-word;">${who}</div>
          </div>
          <div style="flex:0 0 auto;display:flex;align-items:center;gap:10px;">
            <div style="background:#fff;border:1px solid #eee;border-radius:999px;padding:4px 10px;font-weight:900;color:#2d7a4b;font-size:0.92rem;">${status}</div>
            <button type="button" class="admin-cancel-res-btn" data-res-id="${escapeHtml(String(r.id))}" ${canCancel ? '' : 'disabled'}
              style="${canCancel ? 'background:#fff;color:#d9534f;border:1.5px solid #d9534f;cursor:pointer;' : 'background:#f2f2f2;color:#999;border:1.5px solid #ddd;cursor:not-allowed;'}border-radius:10px;padding:8px 10px;font-weight:900;">
              Anuluj
            </button>
          </div>
        </div>
      </div>`;
    }).join('')}</div>`;

    Array.from(adminReservationsEl.querySelectorAll('.admin-cancel-res-btn')).forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-res-id');
        if (!id) return;
        if (!confirm('Anulować tę rezerwację?')) return;
        btn.disabled = true;
        const resp = await fetchJson(`/api/admin/reservations/${encodeURIComponent(String(id))}/cancel`, { method: 'PATCH' });
        if (resp.ok && resp.data && resp.data.success) {
          setMsg('Zaktualizowano status rezerwacji.', false);
          loadAdminDashboard(true);
        } else {
          setMsg('Nie udało się anulować rezerwacji.', true);
          btn.disabled = false;
        }
      });
    });
  };

  const renderFavoritesStats = (items) => {
    if (!adminFavoritesEl) return;
    const list = Array.isArray(items) ? items.slice(0, 20) : [];
    if (!list.length) {
      adminFavoritesEl.innerHTML = '<div style="color:#777;">Brak danych.</div>';
      return;
    }
    adminFavoritesEl.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px;">${list.map(it => {
      const label = [it.name, it.city].filter(Boolean).map(escapeHtml).join(' • ') || escapeHtml(it.place_id || '—');
      const saves = Number(it.saves) || 0;
      return `<div style="display:flex;justify-content:space-between;gap:10px;border:1px solid #eee;border-radius:10px;padding:8px 10px;background:#fafafa;">
        <span style="font-weight:900;color:#2d7a4b;min-width:0;white-space:normal;overflow-wrap:anywhere;word-break:break-word;">${label}</span>
        <span style="font-weight:900;color:#333;flex:0 0 auto;">${saves}</span>
      </div>`;
    }).join('')}</div>`;
  };

  const renderNewsletter = (items) => {
    if (!adminNewsletterEl) return;
    const list = Array.isArray(items) ? items.slice(0, 200) : [];
    if (!list.length) {
      adminNewsletterEl.innerHTML = '<div style="color:#777;">Brak subskrybentów.</div>';
      return;
    }
    adminNewsletterEl.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px;">${list.map(it => {
      const email = escapeHtml(it.email || '—');
      const when = it.subscribed_at ? formatDtPL(it.subscribed_at) : '';
      return `<div style="border:1px solid #eee;border-radius:10px;padding:8px 10px;background:#fafafa;">
        <div style="font-weight:900;color:#2d7a4b;white-space:normal;overflow-wrap:anywhere;word-break:break-word;">${email}</div>
        <div style="margin-top:3px;color:#666;font-weight:800;font-size:0.92rem;">${escapeHtml(when)}</div>
      </div>`;
    }).join('')}</div>`;
  };

  const renderMessages = (items) => {
    if (!adminMessagesEl) return;
    const list = Array.isArray(items) ? items.slice(0, 300) : [];
    if (!list.length) {
      adminMessagesEl.innerHTML = '<div style="color:#777;">Brak wiadomości.</div>';
      return;
    }

    const rows = list.map(m => {
      const when = m.created_at ? escapeHtml(formatDtPL(m.created_at)) : '—';
      const who = escapeHtml(m.user_name || '—');
      const email = escapeHtml(m.user_email || '—');
      const userId = (m.user_id != null) ? escapeHtml(String(m.user_id)) : '—';
      const msg = escapeHtml(m.message || '');
      return `<tr>
        <td class="admin-td admin-td-when">${when}</td>
        <td class="admin-td">${who}<div style="color:#666;font-weight:800;font-size:0.90rem;margin-top:2px;">ID: ${userId}</div></td>
        <td class="admin-td" style="white-space:normal;overflow-wrap:anywhere;word-break:break-word;">${email}</td>
        <td class="admin-td" style="white-space:normal;overflow-wrap:anywhere;word-break:break-word;">${msg}</td>
      </tr>`;
    }).join('');

    adminMessagesEl.innerHTML = `
      <div class="admin-table-wrap">
        <table class="admin-table" role="table">
          <thead>
            <tr>
              <th class="admin-th">Data</th>
              <th class="admin-th">Użytkownik</th>
              <th class="admin-th">E-mail</th>
              <th class="admin-th">Wiadomość</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
      <div style="margin-top:8px;color:#666;font-weight:800;font-size:0.92rem;">Wiadomości są zapisywane z formularza Kontakt (tylko zalogowani użytkownicy).</div>
    `;
  };

  const loadAdminDashboard = async (force) => {
    if (!isAdminEnabled) return;

    const now = Date.now();
    if (!force && adminLastLoadedAt && (now - adminLastLoadedAt) < 20 * 1000) return;
    adminLastLoadedAt = now;

    setMsg('', false);
    if (adminSearchStatsEl) adminSearchStatsEl.textContent = 'Ładowanie...';
    if (adminSearchRecentEl) adminSearchRecentEl.textContent = 'Ładowanie...';
    if (adminReservationsEl) adminReservationsEl.textContent = 'Ładowanie...';
    if (adminFavoritesEl) adminFavoritesEl.textContent = 'Ładowanie...';
    if (adminNewsletterEl) adminNewsletterEl.textContent = 'Ładowanie...';
    if (adminMessagesEl) adminMessagesEl.textContent = 'Ładowanie...';
    if (adminUsersEl) adminUsersEl.textContent = 'Ładowanie...';

    const q = adminUsersSearchInput && String(adminUsersSearchInput.value || '').trim() ? String(adminUsersSearchInput.value || '').trim() : '';

    const [ov, stats, recent, resv, favs, news, msgs, usersResp] = await Promise.all([
      fetchJson('/api/admin/overview?days=14'),
      fetchJson('/api/admin/search/stats?days=14'),
      fetchJson('/api/admin/search/recent?limit=60'),
      fetchJson('/api/admin/reservations?limit=400&offset=0'),
      fetchJson('/api/admin/favorites/stats?limit=20'),
      fetchJson('/api/admin/newsletter/subscribers?limit=500'),
      fetchJson('/api/admin/messages?limit=300&offset=0'),
      fetchJson(`/api/admin/users?limit=400&offset=0${q ? `&q=${encodeURIComponent(q)}` : ''}`)
    ]);

    if (!ov.ok && ov.status === 403) {
      setMsg('Brak uprawnień admina.', true);
      return;
    }
    if (!ov.ok && ov.status === 401) {
      setMsg('Zaloguj się ponownie.', true);
      return;
    }

    const overview = ov && ov.data && ov.data.overview ? ov.data.overview : null;
    if (overview) {
      if (adminUsersCountEl) adminUsersCountEl.textContent = String(Number(overview.users) || 0);
      if (adminReservationsActiveEl) adminReservationsActiveEl.textContent = `${Number(overview.reservations_active) || 0} / ${Number(overview.reservations_total) || 0}`;
      if (adminSearchesRecentEl) adminSearchesRecentEl.textContent = String(Number(overview.searches_last_days) || 0);
    }

    const statsObj = stats && stats.data && stats.data.stats ? stats.data.stats : null;
    renderSearchStats(statsObj);

    const recentItems = recent && recent.data && Array.isArray(recent.data.items) ? recent.data.items : [];
    renderRecentSearches(recentItems);

    const reservations = resv && resv.data && Array.isArray(resv.data.reservations) ? resv.data.reservations : [];
    renderReservationsAdmin(reservations);

    const favItems = favs && favs.data && Array.isArray(favs.data.items) ? favs.data.items : [];
    renderFavoritesStats(favItems);

    const subItems = news && news.data && Array.isArray(news.data.items) ? news.data.items : [];
    renderNewsletter(subItems);

    const msgItems = msgs && msgs.data && Array.isArray(msgs.data.items) ? msgs.data.items : [];
    renderMessages(msgItems);

    const users = usersResp && usersResp.data && Array.isArray(usersResp.data.users) ? usersResp.data.users : [];
    renderUsers(users);
  };

  const renderUsers = (items) => {
    if (!adminUsersEl) return;
    const list = Array.isArray(items) ? items.slice(0, 400) : [];
    if (!list.length) {
      adminUsersEl.innerHTML = '<div style="color:#777;">Brak użytkowników do pokazania.</div>';
      return;
    }

    const rows = list.map(u => {
      const id = Number(u.id) || 0;
      const name = escapeHtml(u.name || '—');
      const email = escapeHtml(u.email || '—');
      const phone = u.phone ? escapeHtml(u.phone) : '—';
      const when = u.created_at ? escapeHtml(formatDtPL(u.created_at)) : '—';
      const newsletter = Number(u.newsletter_subscribed) ? 'Tak' : 'Nie';

      return `<tr>
        <td class="admin-td admin-td-when">${when}</td>
        <td class="admin-td">${name}</td>
        <td class="admin-td">${email}</td>
        <td class="admin-td">${phone}</td>
        <td class="admin-td" style="width:90px;">${newsletter}</td>
        <td class="admin-td" style="width:160px;">
          <button type="button" class="admin-del-user-btn" data-user-id="${escapeHtml(String(id))}" data-user-email="${email}"
            style="background:#fff;color:#d9534f;border:1.5px solid #d9534f;border-radius:10px;padding:8px 10px;font-weight:950;cursor:pointer;">
            Usuń konto
          </button>
        </td>
      </tr>`;
    }).join('');

    adminUsersEl.innerHTML = `
      <div class="admin-table-wrap">
        <table class="admin-table" role="table">
          <thead>
            <tr>
              <th class="admin-th">Utworzono</th>
              <th class="admin-th">Imię i nazwisko</th>
              <th class="admin-th">E-mail</th>
              <th class="admin-th">Telefon</th>
              <th class="admin-th">Newsletter</th>
              <th class="admin-th">Akcje</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
      <div style="margin-top:8px;color:#666;font-weight:800;font-size:0.92rem;">Usuwanie konta usuwa też dane powiązane (rezerwacje, ulubione, preferencje, logi wyszukiwań, subskrypcję newslettera).</div>
    `;

    Array.from(adminUsersEl.querySelectorAll('.admin-del-user-btn')).forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-user-id');
        const email = btn.getAttribute('data-user-email') || '';
        if (!id) return;

        const ok = await confirmModal({
          title: 'Usuń konto użytkownika',
          text: `Czy na pewno chcesz usunąć konto: ${email || '(brak e-mail)'}?`,
          hint: 'To działanie jest nieodwracalne. Usuniemy też powiązane dane (rezerwacje, ulubione, preferencje, logi wyszukiwań, newsletter).',
          confirmText: 'Usuń konto',
          cancelText: 'Anuluj',
          danger: true
        });
        if (!ok) return;

        btn.disabled = true;
        btn.style.cursor = 'not-allowed';
        btn.style.opacity = '0.7';

        const resp = await fetchJson(`/api/admin/users/${encodeURIComponent(String(id))}`, { method: 'DELETE' });
        if (resp.ok && resp.data && resp.data.success) {
          setMsg('', false);
          showToast('Usunięto konto użytkownika.', 'ok');
          loadAdminDashboard(true);
        } else {
          const m = (resp.data && resp.data.message) ? String(resp.data.message) : 'Nie udało się usunąć konta.';
          setMsg(m, true);
          showToast(m, 'error', { timeoutMs: 4200 });
          btn.disabled = false;
          btn.style.cursor = 'pointer';
          btn.style.opacity = '1';
        }
      });
    });
  };

  const init = async () => {
    setMsg('', false);
    setTab(activeTab);

    const me = await fetchJson('/api/admin/me');
    if (!me.ok || !me.data || !me.data.success || !me.data.isAdmin) {
      isAdminEnabled = false;
      if (whoEl) whoEl.textContent = 'Brak uprawnień administratora.';
      setMsg('Ta strona jest dostępna tylko dla administratora. Zaloguj się jako admin (Norbert Skałuba).', true);
      return;
    }

    isAdminEnabled = true;
    if (whoEl) whoEl.textContent = `Zalogowany: ${me.data.name || 'Administrator'}`;

    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => loadAdminDashboard(true));
    }

    if (adminUsersSearchBtn) {
      adminUsersSearchBtn.addEventListener('click', () => {
        setTab('users');
        loadAdminDashboard(true);
      });
    }

    if (adminUsersSearchInput) {
      adminUsersSearchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (adminUsersSearchBtn) adminUsersSearchBtn.click();
        }
      });
    }

    await loadAdminDashboard(true);
  };

  init();
});
