
document.addEventListener('DOMContentLoaded', function() {
  setupLoginModalHandlers();


  document.addEventListener('click', (e) => {
    const modalTrigger = e.target.closest('.footer-link[data-modal]');
    if (!modalTrigger) return;

    const modalType = modalTrigger.getAttribute('data-modal');
    const modalContent = document.getElementById(`${modalType}-modal-content`);
    const footerModal = document.getElementById('footer-modal');
    const footerModalContent = document.getElementById('footer-modal-content');

    if (!modalContent || !footerModal || !footerModalContent) return;

    e.preventDefault();
    setFooterModalContentSize('default');
    footerModalContent.innerHTML = modalContent.innerHTML;
    footerModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  });
});

function setFooterModalContentSize(preset = 'default') {
  const footerModal = document.getElementById('footer-modal');
  if (!footerModal) return;
  const box = footerModal.querySelector('.modal-content');
  if (!box) return;


  box.style.boxSizing = 'border-box';
  box.style.maxHeight = 'calc(100dvh - 120px)';
  box.style.overflowX = 'hidden';

  if (preset === 'wide') {
    box.style.maxWidth = '920px';
    box.style.width = '96vw';
  } else {
    box.style.maxWidth = '520px';
    box.style.width = '92vw';
  }
}


function initializeGoogleSignIn() {
 
}



function setupLoginModalHandlers() {

  const modalTriggers = document.querySelectorAll('.modal-trigger');
  const footerModal = document.getElementById('footer-modal');
  const footerModalContent = document.getElementById('footer-modal-content');
  const closeFooterModal = document.getElementById('close-footer-modal');

  modalTriggers.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();

     
      if (btn.classList.contains('login-btn') && localStorage.getItem('isLoggedIn') === 'true') {
        try {
          const user = JSON.parse(localStorage.getItem('user') || 'null');
          if (user && user.name) {
            showUserPanel(user);
            return;
          }
        } catch (_) {}
      }

      const type = btn.getAttribute('data-modal');
      
      if (type === 'login') {
        showLoginModal();
      } else if (type === 'register') {
        showRegisterModal();
      }
    });
  });


  if (closeFooterModal) {
    closeFooterModal.addEventListener('click', () => {
      if (footerModal) {
        footerModal.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  }


  if (footerModal) {
    footerModal.addEventListener('click', (e) => {
      if (e.target === footerModal) {
        footerModal.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  }
}


function showLoginModal() {
  const footerModal = document.getElementById('footer-modal');
  const footerModalContent = document.getElementById('footer-modal-content');

  setFooterModalContentSize('default');

  footerModalContent.innerHTML = `
    <div style="display:flex;justify-content:center;margin-bottom:18px;">
      <img src="/screens/ResBookLogo.png" alt="ResBook Logo" height="38" style="height:38px;width:auto;max-width:120px;object-fit:contain;">
    </div>
    <h3 style="margin-top:0;text-align:center;">Logowanie</h3>
    
    <form id="login-form-modal" style="display:flex;flex-direction:column;gap:16px;max-width:340px;margin:18px auto 0 auto;">
      <input type="email" name="email" placeholder="E-mail" required style="padding:12px 16px;font-size:1.08rem;border-radius:8px;border:1px solid #d1d5db;">
      <input type="password" name="password" placeholder="Hasło" required style="padding:12px 16px;font-size:1.08rem;border-radius:8px;border:1px solid #d1d5db;">
      <div id="login-error-modal" style="display:none;color:#d9534f;font-weight:600;margin-top:-6px;text-align:center;"></div>
      <button type="submit" style="background:linear-gradient(90deg,#2d7a4b 0%,#6ec6a6 100%);color:#fff;font-weight:700;padding:14px 0;border-radius:8px;font-size:1.12rem;box-shadow:0 2px 8px rgba(0,0,0,0.10);transition:background .18s;cursor:pointer;">Zaloguj się</button>
    </form>
    
    <div id="login-success-modal" style="display:none;color:#2d7a4b;font-weight:600;margin-top:16px;text-align:center;">Zalogowano pomyślnie!</div>
  `;

  footerModal.classList.add('active');
  document.body.style.overflow = 'hidden';


  const loginForm = document.getElementById('login-form-modal');
  if (loginForm) {
    loginForm.addEventListener('submit', handleEmailLogin);
  }
}


function showRegisterModal() {
  const footerModal = document.getElementById('footer-modal');
  const footerModalContent = document.getElementById('footer-modal-content');

  setFooterModalContentSize('default');

  footerModalContent.innerHTML = `
    <div style="display:flex;justify-content:center;margin-bottom:18px;">
      <img src="/screens/ResBookLogo.png" alt="ResBook Logo" height="38" style="height:38px;width:auto;max-width:120px;object-fit:contain;">
    </div>
    <h3 style="margin-top:0;text-align:center;">Rejestracja</h3>
    
    <form id="register-form-modal" style="display:flex;flex-direction:column;gap:16px;max-width:340px;margin:18px auto 0 auto;">
      <input type="text" name="name" placeholder="Imię i nazwisko" required style="padding:12px 16px;font-size:1.08rem;border-radius:8px;border:1px solid #d1d5db;">
      <input type="email" name="email" placeholder="E-mail" required style="padding:12px 16px;font-size:1.08rem;border-radius:8px;border:1px solid #d1d5db;">

      <input type="hidden" name="dial_code" value="+48" />
      <div style="display:flex;gap:10px;align-items:stretch;">
        <div style="position:relative;flex:0 0 160px;">
          <button type="button" id="reg-dialcode-btn" aria-haspopup="listbox" aria-expanded="false" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 12px;border-radius:8px;border:1px solid #d1d5db;background:#fff;font-size:1.02rem;cursor:pointer;">
            <span id="reg-dialcode-label" style="display:flex;align-items:center;gap:8px;font-weight:900;color:#2d7a4b;">
              <span aria-hidden="true" style="font-size:1.05rem;">🇵🇱</span>
              <span>+48</span>
            </span>
            <span aria-hidden="true" style="color:#2d7a4b;font-weight:900;">▾</span>
          </button>
          <div id="reg-dialcode-menu" role="listbox" aria-label="Wybierz kraj" style="display:none;position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:9999;background:#fff;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,0.10);overflow:hidden;">
            <div style="padding:10px;border-bottom:1px solid #eee;background:#fafafa;">
              <input id="reg-dialcode-search" type="text" placeholder="Szukaj kraju lub +kod" style="width:100%;padding:10px;border-radius:10px;border:1px solid #d1d5db;font-size:0.98rem;" />
            </div>
            <div id="reg-dialcode-list" style="max-height:240px;overflow:auto;"></div>
          </div>
        </div>

        <input type="tel" name="phone_national" inputmode="numeric" autocomplete="tel-national" maxlength="11" placeholder="Telefon (9 cyfr)" required style="flex:1 1 auto;min-width:0;padding:12px 16px;font-size:1.08rem;border-radius:8px;border:1px solid #d1d5db;">
      </div>
      <div style="margin-top:-6px;color:#666;font-size:0.92rem;line-height:1.25;text-align:left;">Wpisz 9 cyfr — spacje dodamy automatycznie.</div>

      <input type="password" name="password" placeholder="Hasło" required style="padding:12px 16px;font-size:1.08rem;border-radius:8px;border:1px solid #d1d5db;">

      <label style="display:flex;gap:10px;align-items:flex-start;font-size:0.95rem;color:#333;line-height:1.3;">
        <input type="checkbox" name="acceptTerms" required style="margin-top:3px;">
        <span>Akceptuję <a href="#" data-modal="regulamin" style="color:#2d7a4b;font-weight:700;text-decoration:underline;">regulamin</a> strony ResBook (wymagane)</span>
      </label>

      <label style="display:flex;gap:10px;align-items:flex-start;font-size:0.95rem;color:#333;line-height:1.3;">
        <input type="checkbox" name="newsletter" style="margin-top:3px;">
        <span>Dodaj mnie do newslettera</span>
      </label>

      <div id="register-error-modal" style="display:none;color:#d9534f;font-weight:600;margin-top:-6px;text-align:center;"></div>
      <button type="submit" style="background:linear-gradient(90deg,#2d7a4b 0%,#6ec6a6 100%);color:#fff;font-weight:700;padding:14px 0;border-radius:8px;font-size:1.12rem;box-shadow:0 2px 8px rgba(0,0,0,0.10);transition:background .18s;cursor:pointer;">Zarejestruj się</button>
    </form>
    
    <div id="register-success-modal" style="display:none;color:#2d7a4b;font-weight:600;margin-top:16px;text-align:center;">Rejestracja zakończona sukcesem!</div>
  `;

  footerModal.classList.add('active');
  document.body.style.overflow = 'hidden';


  const registerForm = document.getElementById('register-form-modal');
  if (registerForm) {
    registerForm.addEventListener('submit', handleEmailRegister);


    const dialCodeBtn = document.getElementById('reg-dialcode-btn');
    const dialCodeMenu = document.getElementById('reg-dialcode-menu');
    const dialCodeSearch = document.getElementById('reg-dialcode-search');
    const dialCodeList = document.getElementById('reg-dialcode-list');
    const dialCodeLabel = document.getElementById('reg-dialcode-label');
    const dialCodeInput = registerForm.querySelector('input[name="dial_code"]');
    const phoneNationalInput = registerForm.querySelector('input[name="phone_national"]');

    const DIAL_CODES = [
      { name: 'Polska', dial: '+48', flag: '🇵🇱' },
      { name: 'Niemcy', dial: '+49', flag: '🇩🇪' },
      { name: 'Czechy', dial: '+420', flag: '🇨🇿' },
      { name: 'Słowacja', dial: '+421', flag: '🇸🇰' },
      { name: 'Ukraina', dial: '+380', flag: '🇺🇦' },
      { name: 'Litwa', dial: '+370', flag: '🇱🇹' },
      { name: 'Łotwa', dial: '+371', flag: '🇱🇻' },
      { name: 'Estonia', dial: '+372', flag: '🇪🇪' },
      { name: 'Wielka Brytania', dial: '+44', flag: '🇬🇧' },
      { name: 'Hiszpania', dial: '+34', flag: '🇪🇸' },
      { name: 'Włochy', dial: '+39', flag: '🇮🇹' },
      { name: 'Francja', dial: '+33', flag: '🇫🇷' },
      { name: 'Holandia', dial: '+31', flag: '🇳🇱' },
      { name: 'USA', dial: '+1', flag: '🇺🇸' }
    ];

    const setDialCode = (item) => {
      if (!item) return;
      if (dialCodeInput) dialCodeInput.value = item.dial;
      if (dialCodeLabel) {
        dialCodeLabel.innerHTML = `<span aria-hidden="true" style="font-size:1.05rem;">${item.flag}</span><span>${item.dial}</span>`;
      }
    };

    const renderDialList = (q) => {
      if (!dialCodeList) return;
      const query = String(q || '').trim().toLowerCase();
      const items = DIAL_CODES.filter(it => {
        if (!query) return true;
        return it.name.toLowerCase().includes(query) || it.dial.includes(query) || it.dial.replace('+', '').includes(query);
      });

      dialCodeList.innerHTML = items.map(it => {
        const safeName = String(it.name).replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `
          <button type="button" data-dial-item="1" data-dial="${it.dial}" data-flag="${it.flag}" data-name="${safeName}"
            style="width:100%;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:none;background:#fff;cursor:pointer;">
            <span style="display:flex;align-items:center;gap:10px;min-width:0;">
              <span aria-hidden="true" style="font-size:1.05rem;">${it.flag}</span>
              <span style="font-weight:900;color:#2d7a4b;">${it.dial}</span>
              <span style="color:#555;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${safeName}</span>
            </span>
          </button>
        `;
      }).join('') || '<div style="padding:12px;color:#666;">Brak wyników.</div>';
    };

    const openDialMenu = () => {
      if (!dialCodeMenu || !dialCodeBtn) return;
      dialCodeMenu.style.display = 'block';
      dialCodeBtn.setAttribute('aria-expanded', 'true');
      if (dialCodeSearch) {
        dialCodeSearch.value = '';
        dialCodeSearch.focus();
        renderDialList('');
      }
    };

    const closeDialMenu = () => {
      if (!dialCodeMenu || !dialCodeBtn) return;
      dialCodeMenu.style.display = 'none';
      dialCodeBtn.setAttribute('aria-expanded', 'false');
    };

    if (dialCodeBtn && dialCodeMenu) {
      setDialCode(DIAL_CODES[0]);

      dialCodeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        const isOpen = dialCodeMenu.style.display === 'block';
        if (isOpen) closeDialMenu();
        else openDialMenu();
      });

      if (dialCodeSearch) {
        dialCodeSearch.addEventListener('input', () => renderDialList(dialCodeSearch.value));
      }

      if (dialCodeList) {
        dialCodeList.addEventListener('click', (e) => {
          const btn = e.target.closest('button[data-dial-item="1"]');
          if (!btn) return;
          e.preventDefault();
          const dial = btn.getAttribute('data-dial') || '+48';
          const flag = btn.getAttribute('data-flag') || '🇵🇱';
          const name = btn.getAttribute('data-name') || '';
          setDialCode({ dial, flag, name });
          closeDialMenu();
          if (phoneNationalInput) phoneNationalInput.focus();
        });
      }

      document.addEventListener('mousedown', (evt) => {
        if (!dialCodeMenu || dialCodeMenu.style.display !== 'block') return;
        const within = dialCodeMenu.contains(evt.target) || dialCodeBtn.contains(evt.target);
        if (!within) closeDialMenu();
      }, { capture: true });
    }

    const formatNationalPretty = (value) => {
      const digits = String(value || '').replace(/\D+/g, '').slice(0, 9);
      return digits.replace(/(\d{3})(?=\d)/g, '$1 ');
    };

    const caretPosForDigitIndex = (formatted, digitIndex) => {
      const target = Math.max(0, Math.min(Number(digitIndex) || 0, 9));
      let digitsSeen = 0;
      for (let i = 0; i < formatted.length; i++) {
        if (/\d/.test(formatted[i])) digitsSeen++;
        if (digitsSeen >= target) return i + 1;
      }
      return formatted.length;
    };

    if (phoneNationalInput) {
      phoneNationalInput.addEventListener('input', () => {
        const raw = String(phoneNationalInput.value || '');
        const sel = (typeof phoneNationalInput.selectionStart === 'number') ? phoneNationalInput.selectionStart : raw.length;

        const digitsBefore = raw.slice(0, sel).replace(/\D+/g, '').length;
        const formatted = formatNationalPretty(raw);
        if (phoneNationalInput.value !== formatted) phoneNationalInput.value = formatted;
        try {
          const newPos = caretPosForDigitIndex(formatted, digitsBefore);
          phoneNationalInput.setSelectionRange(newPos, newPos);
        } catch (_) {}
      });
    }
  }
}


function handleEmailLogin(e) {
  e.preventDefault();
  
  const email = this.querySelector('input[name="email"]').value;
  const password = this.querySelector('input[name="password"]').value;
  
  const userData = {
    email: email,
    password: password
  };

  const errEl = document.getElementById('login-error-modal');
  if (errEl) {
    errEl.style.display = 'none';
    errEl.textContent = '';
  }

  if (typeof showCenterNotice === 'function') {
    showCenterNotice('Trwa logowanie...', { kind: 'info', title: 'Logowanie', durationMs: 1400, animated: true });
  }

  fetch('/api/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userData)
  })
    .then(response => response.json())
    .then(data => {
      if (!data || !data.success) {
        const message = (data && data.message) ? data.message : 'Błąd logowania';
        if (errEl) {
          errEl.style.display = 'block';
          errEl.textContent = message;
        }
        if (typeof showCenterNotice === 'function') {
          showCenterNotice(message, { kind: 'error', title: 'Logowanie', durationMs: 2600, animated: false });
        }
        return;
      }

      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('isLoggedIn', 'true');

      this.style.display = 'none';
      document.getElementById('login-success-modal').style.display = 'block';

      if (typeof showCenterNotice === 'function') {
        showCenterNotice('Zalogowano pomyślnie!', { kind: 'success', title: 'Logowanie', durationMs: 1600, animated: false });
      }

      setTimeout(() => {
        const footerModal = document.getElementById('footer-modal');
        if (footerModal) {
          footerModal.classList.remove('active');
          document.body.style.overflow = '';
        }
        updateLoginUI(data.user);
        try {
          window.dispatchEvent(new CustomEvent('auth-changed', { detail: { isLoggedIn: true, user: data.user } }));
        } catch (_) {}
      }, 2000);
    })
    .catch(() => {
      const message = 'Błąd połączenia';
      if (errEl) {
        errEl.style.display = 'block';
        errEl.textContent = message;
      }
      if (typeof showCenterNotice === 'function') {
        showCenterNotice('Wystąpił błąd podczas logowania', { kind: 'error', title: 'Logowanie', durationMs: 2600, animated: false });
      }
    });
}


function handleEmailRegister(e) {
  e.preventDefault();

  const name = this.querySelector('input[name="name"]').value;
  const email = this.querySelector('input[name="email"]').value;
  const phone_national_raw = this.querySelector('input[name="phone_national"]').value;
  const dial_code = (this.querySelector('input[name="dial_code"]')?.value || '+48').trim();
  const password = this.querySelector('input[name="password"]').value;

  const acceptTerms = !!this.querySelector('input[name="acceptTerms"]')?.checked;
  const newsletter = !!this.querySelector('input[name="newsletter"]')?.checked;
  const errEl = document.getElementById('register-error-modal');

  if (!acceptTerms) {
    if (errEl) {
      errEl.style.display = 'block';
      errEl.textContent = 'Musisz zaakceptować regulamin.';
    }
    if (typeof showCenterNotice === 'function') {
      showCenterNotice('Musisz zaakceptować regulamin.', { kind: 'error', title: 'Rejestracja', durationMs: 2600, animated: false });
    }
    return;
  }

  const digits = String(phone_national_raw || '').replace(/\D+/g, '');
  if (digits.length !== 9) {
    const message = 'Numer telefonu musi mieć dokładnie 9 cyfr.';
    if (errEl) {
      errEl.style.display = 'block';
      errEl.textContent = message;
    }
    if (typeof showCenterNotice === 'function') {
      showCenterNotice(message, { kind: 'error', title: 'Rejestracja', durationMs: 2800, animated: false });
    }
    const phoneInput = this.querySelector('input[name="phone_national"]');
    if (phoneInput) phoneInput.focus();
    return;
  }

  const phone = `${dial_code} ${digits}`;
  if (errEl) {
    errEl.style.display = 'none';
    errEl.textContent = '';
  }

  if (typeof showCenterNotice === 'function') {
    showCenterNotice('Trwa rejestracja...', { kind: 'info', title: 'Rejestracja', durationMs: 1400, animated: true });
  }
  
  const userData = {
    name: name,
    email: email,
    dial_code,
    phone_national: digits,
    phone,
    password: password,
    newsletter
  };

  fetch('/api/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userData)
  })
  .then(response => response.json())
  .then(data => {
    if (!data || !data.success) {
      const message = (data && data.message) ? data.message : 'Błąd rejestracji';
      if (errEl) {
        errEl.style.display = 'block';
        errEl.textContent = message;
      }
      if (typeof showCenterNotice === 'function') {
        showCenterNotice(message, { kind: 'error', title: 'Rejestracja', durationMs: 2800, animated: false });
      }
      return;
    }

    if (typeof showCenterNotice === 'function') {
      showCenterNotice('Rejestracja zakończona sukcesem!', { kind: 'success', title: 'Rejestracja', durationMs: 1700, animated: false });
    }

      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('isLoggedIn', 'true');
      
      this.style.display = 'none';
      document.getElementById('register-success-modal').style.display = 'block';
      
      setTimeout(() => {
        const footerModal = document.getElementById('footer-modal');
        if (footerModal) {
          footerModal.classList.remove('active');
          document.body.style.overflow = '';
        }
        updateLoginUI(data.user);
        try {
          window.dispatchEvent(new CustomEvent('auth-changed', { detail: { isLoggedIn: true, user: data.user } }));
        } catch (_) {}
      }, 2000);
  })
  .catch(() => {
    const message = 'Błąd połączenia';
    if (errEl) {
      errEl.style.display = 'block';
      errEl.textContent = message;
    }
    if (typeof showCenterNotice === 'function') {
      showCenterNotice('Wystąpił błąd podczas rejestracji', { kind: 'error', title: 'Rejestracja', durationMs: 2800, animated: false });
    }
  });
}


function updateLoginUI(user) {
  const loginBtn = document.querySelector('.login-btn');
  const registerBtn = document.querySelector('.register-btn');
  
  if (loginBtn && registerBtn) {

    loginBtn.classList.remove('modal-trigger');
    loginBtn.removeAttribute('data-modal');
    registerBtn.classList.remove('modal-trigger');
    registerBtn.removeAttribute('data-modal');

    loginBtn.textContent = 'Moje konto';
    loginBtn.style.background = '#2d7a4b';
    loginBtn.style.cursor = 'pointer';


    loginBtn.classList.remove('login-animated-3');
    void loginBtn.offsetWidth;
    loginBtn.classList.add('login-animated-3');
    const onAnimEnd = (ev) => {
      if (ev && ev.animationName !== 'resbookPulseSoft') return;
      loginBtn.classList.remove('login-animated-3');
      loginBtn.removeEventListener('animationend', onAnimEnd);
    };
    loginBtn.addEventListener('animationend', onAnimEnd);


    loginBtn.onclick = function(e) {
      e.preventDefault();
      e.stopPropagation();
      showUserPanel(user);
    };

    registerBtn.textContent = 'Wyloguj';
    registerBtn.style.background = '#d9534f';
    registerBtn.onclick = function(e) {
      e.preventDefault();
      e.stopPropagation();

      showLogoutConfirmModal({
        onConfirm: () => {
       
          fetch('/api/logout', { method: 'POST' })
            .then(() => {
              logout();
              showLogoutOverlay('Wylogowano');
            })
            .catch(() => {
              logout();
              showLogoutOverlay('Wylogowano');
            });
        }
      });
    };
  }
}

function ensureLogoutModal() {
  let modal = document.getElementById('logout-confirm-modal');
  if (modal) return modal;

  modal = document.createElement('div');
  modal.id = 'logout-confirm-modal';
  modal.className = 'modal';
  modal.style.zIndex = '4000';

  const content = document.createElement('div');
  content.className = 'modal-content';
  content.style.maxWidth = '520px';
  content.style.width = '92vw';

  content.innerHTML = `
    <span class="close-modal" id="logout-confirm-close">&times;</span>
    <h3 style="margin-top:0;text-align:center;">Czy na pewno wylogować?</h3>
    <div style="display:flex;gap:12px;justify-content:center;margin-top:18px;flex-wrap:wrap;">
      <button id="logout-confirm-yes" style="background:#d9534f;color:#fff;font-weight:700;padding:12px 18px;border-radius:10px;border:none;cursor:pointer;min-width:160px;">Tak, wyloguj</button>
      <button id="logout-confirm-no" style="background:#2d7a4b;color:#fff;font-weight:700;padding:12px 18px;border-radius:10px;border:none;cursor:pointer;min-width:160px;">Anuluj</button>
    </div>
  `;

  modal.appendChild(content);
  document.body.appendChild(modal);


  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  });

  return modal;
}

function showLogoutConfirmModal({ onConfirm }) {
  const modal = ensureLogoutModal();
  const closeBtn = modal.querySelector('#logout-confirm-close');
  const yesBtn = modal.querySelector('#logout-confirm-yes');
  const noBtn = modal.querySelector('#logout-confirm-no');

  const close = () => {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  };

  if (closeBtn) closeBtn.onclick = close;
  if (noBtn) noBtn.onclick = close;
  if (yesBtn) yesBtn.onclick = () => {
    close();
    if (typeof onConfirm === 'function') onConfirm();
  };

  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function showLogoutOverlay(text) {
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 4500;
    pointer-events: none;
  `;
  const label = document.createElement('div');
  label.className = 'flash-3';
  label.style.cssText = `
    background: rgba(255,255,255,0.96);
    border: 1.5px solid #e0e0e0;
    box-shadow: 0 8px 40px rgba(45,122,75,0.18);
    border-radius: 14px;
    padding: 14px 18px;
    font-weight: 800;
    color: #2d7a4b;
    font-size: 1.22rem;
  `;
  label.textContent = text;
  overlay.appendChild(label);
  document.body.appendChild(overlay);


  setTimeout(() => overlay.remove(), 1800);
}


function showUserPanel(user) {
  const footerModal = document.getElementById('footer-modal');
  const footerModalContent = document.getElementById('footer-modal-content');
  if (!footerModal || !footerModalContent) return;

  setFooterModalContentSize('wide');

  const safeName = (user && user.name) ? String(user.name) : 'Użytkownik';
  const safeEmail = (user && user.email) ? String(user.email) : '';
  const initials = safeName
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('') || 'U';

  footerModalContent.innerHTML = `
    <div class="user-panel-shell" style="max-width:820px;margin:0 auto;display:flex;flex-direction:column;gap:12px;position:relative;overflow:hidden;border-radius:16px;">
      <div aria-hidden="true" style="position:absolute;inset:0;background-image:url('/screens/tlo.jpg');background-size:cover;background-position:center;filter:blur(10px);transform:scale(1.08);opacity:0.62;z-index:0;"></div>
      <div aria-hidden="true" style="position:absolute;inset:0;background:rgba(255,255,255,0.55);z-index:0;"></div>
      <div style="position:relative;z-index:1;display:flex;flex-direction:column;gap:12px;">
      <div class="user-panel-hero" style="position:relative;overflow:hidden;border-radius:14px;background:linear-gradient(90deg,#2d7a4b 0%,#6ec6a6 100%);padding:18px 18px 14px;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
        <div style="position:absolute;inset:-40px;pointer-events:none;background:
          url('data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%201200%20200%22%20preserveAspectRatio%3D%22none%22%3E%3Cpath%20d%3D%22M0%2C120%20C150%2C180%20350%2C60%20600%2C120%20C850%2C180%201050%2C60%201200%2C120%20L1200%2C200%20L0%2C200%20Z%22%20fill%3D%22white%22%20opacity%3D%220.22%22/%3E%3Cpath%20d%3D%22M0%2C150%20C200%2C90%20400%2C210%20650%2C150%20C900%2C90%201050%2C190%201200%2C150%20L1200%2C200%20L0%2C200%20Z%22%20fill%3D%22white%22%20opacity%3D%220.12%22/%3E%3C/svg%3E'),
          radial-gradient(140px 140px at 10% 20%, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.00) 70%),
          radial-gradient(220px 220px at 92% 28%, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.00) 75%),
          linear-gradient(135deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.00) 55%);
          background-repeat: no-repeat, no-repeat, no-repeat, no-repeat;
          background-position: center bottom, left top, right top, left top;
          background-size: 140% 180px, auto, auto, auto;
          opacity: 1;
        "></div>
        <div style="position:relative;display:flex;gap:14px;align-items:center;">
          <div style="width:56px;height:56px;border-radius:999px;background:rgba(255,255,255,0.92);color:#2d7a4b;font-weight:900;display:flex;align-items:center;justify-content:center;font-size:1.12rem;flex:0 0 56px;">
            ${initials}
          </div>
          <div style="min-width:0;color:#fff;">
            <div style="font-weight:900;font-size:1.28rem;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${safeName}</div>
            <div style="margin-top:4px;opacity:0.96;font-size:0.98rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">E-mail: <span id="user-email-display" style="font-weight:700;">${safeEmail}</span></div>
          </div>
        </div>
      </div>

      <div class="user-panel-layout" style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap;">
        <div class="user-panel-sidebar" style="flex:0 0 260px;min-width:240px;">
          <div class="user-panel-sidebar__title">Panel</div>

          <div class="up-accordion" data-up-acc="account">
            <button type="button" class="up-acc-toggle" aria-expanded="false" data-up-acc-toggle="account">
              <span>Dane konta</span>
              <span class="up-acc-caret" aria-hidden="true">▾</span>
            </button>
            <div class="up-acc-panel" data-up-acc-panel="account">
              <div class="up-acc-inner">
                <button type="button" data-up-nav="account" class="up-nav-btn">Konto</button>
                <button type="button" data-up-nav="security" class="up-nav-btn">Bezpieczeństwo</button>
              </div>
            </div>
          </div>

          <div class="up-accordion" data-up-acc="menu">
            <button type="button" class="up-acc-toggle" aria-expanded="false" data-up-acc-toggle="menu">
              <span>Menu rezerwacje</span>
              <span class="up-acc-caret" aria-hidden="true">▾</span>
            </button>
            <div class="up-acc-panel" data-up-acc-panel="menu">
              <div class="up-acc-inner">
                <button type="button" data-up-nav="preferences" class="up-nav-btn">Preferencje</button>
                <button type="button" data-up-nav="favorites" class="up-nav-btn">
                  <span>Ulubione</span>
                  <span id="favorites-count-nav" class="up-nav-badge">0</span>
                </button>
                <button type="button" data-up-nav="reservations" class="up-nav-btn">
                  <span>Rezerwacje</span>
                  <span id="reservations-count-nav" class="up-nav-badge">0</span>
                </button>
                <button type="button" data-up-nav="history-search" class="up-nav-btn">
                  <span>Historia wyszukiwań</span>
                  <span id="search-history-count-nav" class="up-nav-badge">0</span>
                </button>
                <button type="button" data-up-nav="history-reservations" class="up-nav-btn">
                  <span>Historia rezerwacji</span>
                  <span id="reservations-history-count-nav" class="up-nav-badge">0</span>
                </button>
              </div>
            </div>
          </div>

          <div class="up-accordion" data-up-acc="admin" id="admin-accordion" style="display:none;">
            <button type="button" class="up-acc-toggle" aria-expanded="false" data-up-acc-toggle="admin">
              <span>Administrator</span>
              <span class="up-acc-caret" aria-hidden="true">▾</span>
            </button>
            <div class="up-acc-panel" data-up-acc-panel="admin">
              <div class="up-acc-inner">
                <button type="button" id="admin-open-page-btn" class="up-nav-btn up-nav-btn--admin" aria-label="Otwórz panel administratora">
                  <span>Panel administratora</span>
                  <span aria-hidden="true" style="font-weight:950;">↗</span>
                </button>
                <div style="margin-top:6px;color:#666;font-weight:800;font-size:0.92rem;line-height:1.25;">Panel administratora otwiera się jako osobna strona dla lepszej czytelności.</div>
              </div>
            </div>
          </div>
        </div>

        <div class="user-panel-main" style="flex:1 1 420px;min-width:280px;display:flex;flex-direction:column;gap:12px;">
          <div id="user-panel-placeholder" style="background:rgba(255,255,255,0.88);border:1px solid #eee;border-radius:12px;padding:14px;box-shadow:0 2px 10px rgba(0,0,0,0.04);color:#555;font-weight:700;">
            Wybierz opcję z menu, aby zobaczyć zawartość.
          </div>
          <div data-up-section="account" style="display:none;background:rgba(255,255,255,0.88);border:1px solid #eee;border-radius:12px;padding:14px 14px 12px 14px;box-shadow:0 2px 10px rgba(0,0,0,0.04);">
            <div style="font-weight:900;color:#2d7a4b;font-size:1.05rem;margin-bottom:10px;">Konto</div>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div style="font-weight:900;color:#333;">Twoje dane</div>
              <div style="display:grid;grid-template-columns:140px 1fr;gap:8px 12px;align-items:center;background:#fff;border:1px solid #eee;border-radius:12px;padding:12px;">
                <div style="font-weight:900;color:#2d7a4b;">Imię i nazwisko</div>
                <div id="account-name" style="font-weight:800;color:#333;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${safeName}</div>

                <div style="font-weight:900;color:#2d7a4b;">E-mail</div>
                <div id="account-email" style="font-weight:800;color:#333;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${safeEmail}</div>

                <div style="font-weight:900;color:#2d7a4b;">Telefon</div>
                <div id="account-phone" style="font-weight:800;color:#333;">—</div>

                <div style="font-weight:900;color:#2d7a4b;">Adres</div>
                <div id="account-address" style="font-weight:800;color:#333;">—</div>
              </div>

              <div style="font-weight:900;color:#333;">Telefon do rezerwacji</div>
              <form id="profile-form" style="display:flex;flex-direction:column;gap:8px;background:#fff;border:1px solid #eee;border-radius:12px;padding:12px;">
                <input type="hidden" name="dial_code" value="+48" />
                <div style="display:flex;gap:10px;align-items:stretch;">
                  <div style="position:relative;flex:0 0 160px;">
                    <button type="button" id="dialcode-btn" aria-haspopup="listbox" aria-expanded="false" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 10px;border-radius:10px;border:1px solid #d1d5db;background:#fff;font-size:1.02rem;cursor:pointer;">
                      <span id="dialcode-label" style="display:flex;align-items:center;gap:8px;font-weight:900;color:#2d7a4b;">
                        <span aria-hidden="true" style="font-size:1.05rem;">🇵🇱</span>
                        <span>+48</span>
                      </span>
                      <span aria-hidden="true" style="color:#2d7a4b;font-weight:900;">▾</span>
                    </button>
                    <div id="dialcode-menu" role="listbox" aria-label="Wybierz kraj" style="display:none;position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:9999;background:#fff;border:1px solid #e5e7eb;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,0.10);overflow:hidden;">
                      <div style="padding:10px;border-bottom:1px solid #eee;background:#fafafa;">
                        <input id="dialcode-search" type="text" placeholder="Szukaj kraju lub +kod" style="width:100%;padding:10px;border-radius:10px;border:1px solid #d1d5db;font-size:0.98rem;" />
                      </div>
                      <div id="dialcode-list" style="max-height:240px;overflow:auto;"></div>
                    </div>
                  </div>

                  <input type="tel" name="phone_national" inputmode="numeric" autocomplete="tel-national" maxlength="11" placeholder="123 456 789" required style="flex:1 1 auto;min-width:0;padding:10px;border-radius:10px;border:1px solid #d1d5db;font-size:1.02rem;" />
                </div>
                <div style="margin-top:-2px;color:#666;font-size:0.92rem;line-height:1.25;">Wpisz 9 cyfr — spacje dodamy automatycznie.</div>
                <input type="text" name="address" placeholder="Adres (opcjonalnie)" style="padding:10px;border-radius:10px;border:1px solid #d1d5db;font-size:1.02rem;" />
                <button type="submit" style="background:linear-gradient(90deg,#2d7a4b 0%,#6ec6a6 100%);color:#fff;padding:10px 12px;border-radius:10px;border:none;font-weight:900;cursor:pointer;">Zapisz dane</button>
                <div id="profile-msg" style="min-height:18px;text-align:center;font-weight:800;color:#2d7a4b;"></div>
              </form>

              <div style="font-weight:900;color:#333;">Zmiana adresu e-mail</div>
              <form id="change-email-form" style="display:flex;flex-direction:column;gap:8px;">
                <input type="email" name="newEmail" placeholder="Nowy e-mail" required style="padding:10px;border-radius:10px;border:1px solid #d1d5db;font-size:1.02rem;">
                <button type="submit" style="background:linear-gradient(90deg,#2d7a4b 0%,#6ec6a6 100%);color:#fff;padding:10px 12px;border-radius:10px;border:none;font-weight:900;cursor:pointer;">Zmień e-mail</button>
              </form>
            </div>
          </div>

          <div data-up-section="security" style="display:none;background:rgba(255,255,255,0.88);border:1px solid #eee;border-radius:12px;padding:14px 14px 12px 14px;box-shadow:0 2px 10px rgba(0,0,0,0.04);">
            <div style="font-weight:900;color:#2d7a4b;font-size:1.05rem;margin-bottom:10px;">Bezpieczeństwo</div>
            <div style="font-weight:700;color:#333;margin-bottom:8px;">Zmiana hasła</div>
            <form id="change-password-form" style="display:flex;flex-direction:column;gap:8px;">
              <input type="password" name="currentPassword" placeholder="Aktualne hasło" required style="padding:10px;border-radius:10px;border:1px solid #d1d5db;font-size:1.02rem;">
              <input type="password" name="newPassword" placeholder="Nowe hasło" required style="padding:10px;border-radius:10px;border:1px solid #d1d5db;font-size:1.02rem;">
              <button type="submit" style="background:linear-gradient(90deg,#2d7a4b 0%,#6ec6a6 100%);color:#fff;padding:10px 12px;border-radius:10px;border:none;font-weight:900;cursor:pointer;">Zmień hasło</button>
            </form>
          </div>

          <div data-up-section="preferences" style="display:none;background:rgba(255,255,255,0.88);border:1px solid #eee;border-radius:12px;padding:14px 14px 12px 14px;box-shadow:0 2px 10px rgba(0,0,0,0.04);">
            <div style="font-weight:900;color:#2d7a4b;font-size:1.05rem;margin-bottom:10px;">Preferencje</div>
            <div style="color:#444;font-weight:700;margin-bottom:8px;">Domyślne ustawienia</div>
            <form id="user-preferences-form" style="display:flex;flex-direction:column;gap:10px;">
              <label style="display:flex;flex-direction:column;gap:6px;">
                <span style="font-weight:800;color:#2d7a4b;font-size:0.95rem;">Domyślna liczba osób</span>
                <select name="default_party_size" style="padding:10px;border-radius:10px;border:1px solid #d1d5db;font-size:1.02rem;">
                  ${Array.from({ length: 10 }).map((_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}
                </select>
              </label>
              <label style="display:flex;flex-direction:column;gap:6px;">
                <span style="font-weight:800;color:#2d7a4b;font-size:0.95rem;">Domyślna godzina</span>
                <input name="default_time" type="time" value="18:00" style="padding:10px;border-radius:10px;border:1px solid #d1d5db;font-size:1.02rem;" />
              </label>
              <label style="display:flex;flex-direction:column;gap:6px;">
                <span style="font-weight:800;color:#2d7a4b;font-size:0.95rem;">Domyślne miasto (Przeglądaj)</span>
                <input name="default_city" type="text" placeholder="np. Warszawa" style="padding:10px;border-radius:10px;border:1px solid #d1d5db;font-size:1.02rem;" />
              </label>
              <button type="submit" style="background:linear-gradient(90deg,#2d7a4b 0%,#6ec6a6 100%);color:#fff;padding:10px 12px;border-radius:10px;border:none;font-weight:900;cursor:pointer;">Zapisz preferencje</button>
              <div id="user-preferences-msg" style="min-height:18px;text-align:center;font-weight:800;color:#2d7a4b;"></div>
            </form>
          </div>

          <div data-up-section="favorites" style="display:none;background:rgba(255,255,255,0.88);border:1px solid #eee;border-radius:12px;padding:14px;box-shadow:0 2px 10px rgba(0,0,0,0.04);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
              <div style="font-weight:900;color:#2d7a4b;font-size:1.05rem;">Ulubione</div>
              <div id="favorites-count" style="background:#f7f7f7;border:1px solid #eee;border-radius:999px;padding:4px 10px;font-weight:900;color:#2d7a4b;font-size:0.95rem;">0</div>
            </div>
            <div id="favorites-panel" style="display:flex;flex-direction:column;gap:10px;">
              <div style="color:#666;">Ładowanie...</div>
            </div>
          </div>

          <div data-up-section="reservations" style="display:none;background:rgba(255,255,255,0.88);border:1px solid #eee;border-radius:12px;padding:14px;box-shadow:0 2px 10px rgba(0,0,0,0.04);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
              <div style="font-weight:900;color:#2d7a4b;font-size:1.05rem;">Rezerwacje</div>
              <div id="reservations-count" style="background:#f7f7f7;border:1px solid #eee;border-radius:999px;padding:4px 10px;font-weight:900;color:#2d7a4b;font-size:0.95rem;">0</div>
            </div>
            <div id="reservations-panel" style="display:flex;flex-direction:column;gap:10px;">
              <div style="color:#666;">Ładowanie...</div>
            </div>
          </div>

          <div data-up-section="history-search" style="display:none;background:rgba(255,255,255,0.88);border:1px solid #eee;border-radius:12px;padding:14px;box-shadow:0 2px 10px rgba(0,0,0,0.04);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
              <div style="font-weight:900;color:#2d7a4b;font-size:1.05rem;">Historia wyszukiwań</div>
              <div style="display:flex;align-items:center;gap:10px;">
                <div id="search-history-count" style="background:#fff;border:1px solid #eee;border-radius:999px;padding:4px 10px;font-weight:900;color:#2d7a4b;font-size:0.95rem;">0</div>
                <button id="search-history-clear-btn" type="button" style="background:#fff;color:#2d7a4b;border:1.5px solid #2d7a4b;border-radius:10px;padding:8px 10px;font-weight:900;cursor:pointer;">Wyczyść</button>
              </div>
            </div>
            <div id="search-history-panel" style="display:flex;flex-direction:column;gap:10px;">
              <div style="color:#666;">Brak historii wyszukiwań.</div>
            </div>
          </div>

          <div data-up-section="history-reservations" style="display:none;background:rgba(255,255,255,0.88);border:1px solid #eee;border-radius:12px;padding:14px;box-shadow:0 2px 10px rgba(0,0,0,0.04);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
              <div style="font-weight:900;color:#2d7a4b;font-size:1.05rem;">Historia rezerwacji</div>
              <div id="reservations-history-count" style="background:#fff;border:1px solid #eee;border-radius:999px;padding:4px 10px;font-weight:900;color:#2d7a4b;font-size:0.95rem;">0</div>
            </div>
            <div id="reservations-history-panel" style="display:flex;flex-direction:column;gap:10px;">
              <div style="color:#666;">Ładowanie...</div>
            </div>
          </div>

          <div id="user-panel-msg" style="margin-top:2px;min-height:22px;color:#2d7a4b;font-weight:800;text-align:center"></div>
        </div>
      </div>
      </div>
    </div>
  `;

  footerModal.classList.add('active');
  document.body.style.overflow = 'hidden';

  const changeEmailForm = document.getElementById('change-email-form');
  const changePasswordForm = document.getElementById('change-password-form');
  const msgEl = document.getElementById('user-panel-msg');
  const profileForm = document.getElementById('profile-form');
  const profileMsgEl = document.getElementById('profile-msg');
  const accountNameEl = document.getElementById('account-name');
  const accountEmailEl = document.getElementById('account-email');
  const accountPhoneEl = document.getElementById('account-phone');
  const accountAddressEl = document.getElementById('account-address');
  const favoritesPanel = document.getElementById('favorites-panel');
  const favoritesCountEl = document.getElementById('favorites-count');
  const favoritesCountNavEl = document.getElementById('favorites-count-nav');
  const reservationsPanel = document.getElementById('reservations-panel');
  const reservationsCountEl = document.getElementById('reservations-count');
  const reservationsCountNavEl = document.getElementById('reservations-count-nav');
  const reservationsHistoryPanel = document.getElementById('reservations-history-panel');
  const reservationsHistoryCountEl = document.getElementById('reservations-history-count');
  const reservationsHistoryCountNavEl = document.getElementById('reservations-history-count-nav');
  const searchHistoryCountNavEl = document.getElementById('search-history-count-nav');
  const searchHistoryPanel = document.getElementById('search-history-panel');
  const searchHistoryCountEl = document.getElementById('search-history-count');
  const clearSearchHistoryBtn = document.getElementById('search-history-clear-btn');

  const adminAccordion = document.getElementById('admin-accordion');
  const adminOpenPageBtn = document.getElementById('admin-open-page-btn');


  let adminActiveTab = 'overview';
  const adminTabButtons = Array.from(footerModalContent.querySelectorAll('button[data-admin-tab]'));
  const adminTabPanels = Array.from(footerModalContent.querySelectorAll('[data-admin-panel]'));

  const setAdminTab = (key) => {
    const k = String(key || '').trim();
    if (!k) return;
    adminActiveTab = k;

    adminTabButtons.forEach(btn => {
      const isActive = btn.getAttribute('data-admin-tab') === k;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    adminTabPanels.forEach(panel => {
      const isActive = panel.getAttribute('data-admin-panel') === k;
      panel.classList.remove('is-active', 'is-visible');
      if (isActive) {
        panel.classList.add('is-active');
    
        requestAnimationFrame(() => panel.classList.add('is-visible'));
      }
    });
  };

  adminTabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const k = btn.getAttribute('data-admin-tab');
      setAdminTab(k);
    });
  });

  const preferencesForm = document.getElementById('user-preferences-form');
  const preferencesMsgEl = document.getElementById('user-preferences-msg');
  const placeholderEl = document.getElementById('user-panel-placeholder');


  const navButtons = Array.from(footerModalContent.querySelectorAll('button[data-up-nav]'));
  const sectionEls = Array.from(footerModalContent.querySelectorAll('[data-up-section]'));

  const setActiveSection = (key) => {
    if (placeholderEl) placeholderEl.style.display = key ? 'none' : 'block';
    sectionEls.forEach(el => {
      const k = el.getAttribute('data-up-section');
      el.style.display = (key && k === key) ? 'block' : 'none';
      el.classList.remove('up-section-enter');
    });
    navButtons.forEach(btn => {
      const k = btn.getAttribute('data-up-nav');
      const isActive = k === key;
      if (isActive) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    if (key) {
      const activeSection = footerModalContent.querySelector(`[data-up-section="${key}"]`);
      if (activeSection) {
     
        activeSection.classList.add('up-section-enter');
        setTimeout(() => activeSection.classList.remove('up-section-enter'), 220);
      }
    }

   
  };

  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-up-nav');
      if (!key) return;

     
      btn.classList.remove('up-nav-bounce');
      
      void btn.offsetWidth;
      btn.classList.add('up-nav-bounce');
      setTimeout(() => btn.classList.remove('up-nav-bounce'), 260);

      setActiveSection(key);
    });
  });


  setActiveSection(null);

  const fetchJson = async (url, options) => {
    try {
      const resp = await fetch(url, options);
      const data = await resp.json().catch(() => null);
      return { ok: resp.ok, status: resp.status, data };
    } catch (e) {
      return { ok: false, status: 0, data: null };
    }
  };

  let isAdminEnabled = false;

  const initAdminPanel = async () => {
    const me = await fetchJson('/api/admin/me');
    if (!me.ok || !me.data || !me.data.success || !me.data.isAdmin) {
      isAdminEnabled = false;
      if (adminAccordion) adminAccordion.style.display = 'none';
      return;
    }

    isAdminEnabled = true;
    if (adminAccordion) adminAccordion.style.display = 'block';

    if (adminOpenPageBtn) {
      adminOpenPageBtn.addEventListener('click', () => {
     
        window.location.href = '/admin.html';
      });
    }
  };

  initAdminPanel();

  const getSearchHistoryStorageKey = () => {
    const email = (user && user.email) ? String(user.email).trim().toLowerCase() : '';
    return `resbook_search_history:${email || 'guest'}`;
  };

  const readSearchHistory = () => {
    try {
      const raw = localStorage.getItem(getSearchHistoryStorageKey());
      const items = JSON.parse(raw || '[]');
      return Array.isArray(items) ? items : [];
    } catch (_) {
      return [];
    }
  };

  const writeSearchHistory = (items) => {
    try {
      localStorage.setItem(getSearchHistoryStorageKey(), JSON.stringify(items || []));
    } catch (_) {}
  };

  const formatRadiusLabel = (meters) => {
    const m = parseInt(String(meters || '0'), 10);
    if (!m || m < 1000) return `${m || 0} m`;
    return `${(m / 1000).toFixed(1)} km`;
  };

  const updateHistoryNavBadge = () => {
    const toInt = (v) => {
      const n = parseInt(String(v || '0'), 10);
      return Number.isFinite(n) ? n : 0;
    };
    const resCnt = toInt(reservationsHistoryCountEl && reservationsHistoryCountEl.textContent);
    const searchCnt = toInt(searchHistoryCountEl && searchHistoryCountEl.textContent);
    if (searchHistoryCountNavEl) searchHistoryCountNavEl.textContent = String(searchCnt);
    if (reservationsHistoryCountNavEl) reservationsHistoryCountNavEl.textContent = String(resCnt);
  };

  const buildBrowseAutoUrl = (item) => {
    const base = 'przegladaj.html';
    const p = new URLSearchParams();
    p.set('auto', '1');
    p.set('kind', String(item.kind || ''));
    if (item.radius) p.set('radius', String(item.radius));

    if (item.kind === 'near') {
      p.set('city', item.city || '');
      p.set('street', item.street || '');
    }
    if (item.kind === 'query') {
      p.set('query', item.query || '');
    }
    if (item.kind === 'namecity') {
      p.set('name', item.name || '');
      p.set('city', item.city || '');
    }
    return `${base}?${p.toString()}`;
  };

  const renderSearchHistory = () => {
    if (!searchHistoryPanel || !searchHistoryCountEl) return;

    const items = readSearchHistory();
    const list = items.slice(0, 20);
    searchHistoryCountEl.textContent = String(list.length);
    searchHistoryPanel.innerHTML = '';

    if (!list.length) {
      searchHistoryPanel.innerHTML = '<div style="color:#666;">Brak historii wyszukiwań.</div>';
      updateHistoryNavBadge();
      return;
    }

    const formatTime = (ts) => {
      const d = new Date(Number(ts) || 0);
      if (isNaN(d.getTime())) return '';
      return d.toLocaleString('pl-PL');
    };

    list.forEach(item => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid #eee;border-radius:10px;background:#fafafa;';

      const left = document.createElement('div');
      left.style.cssText = 'min-width:0;flex:1 1 auto;';

      const title = document.createElement('div');
      title.style.cssText = 'font-weight:900;color:#2d7a4b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';

      const meta = document.createElement('div');
      meta.style.cssText = 'margin-top:4px;font-size:0.95rem;color:#666;line-height:1.25;';

      const kind = String(item.kind || '');
      if (kind === 'near') {
        title.textContent = `Najbliżej ulicy: ${item.street || '—'}, ${item.city || '—'}`;
        meta.textContent = `Promień: ${formatRadiusLabel(item.radius)}${item.ts ? ` • ${formatTime(item.ts)}` : ''}`;
      } else if (kind === 'nearby') {
        title.textContent = 'W pobliżu mnie';
        meta.textContent = `Promień: ${formatRadiusLabel(item.radius)}${item.ts ? ` • ${formatTime(item.ts)}` : ''}`;
      } else if (kind === 'query') {
        title.textContent = `Szukaj: ${item.query || '—'}`;
        meta.textContent = item.ts ? formatTime(item.ts) : '';
      } else if (kind === 'namecity') {
        const label = [item.name, item.city].filter(Boolean).join(' • ') || '—';
        title.textContent = `Nazwa/miasto: ${label}`;
        meta.textContent = item.ts ? formatTime(item.ts) : '';
      } else {
        title.textContent = 'Wyszukiwanie';
        meta.textContent = item.ts ? formatTime(item.ts) : '';
      }

      left.appendChild(title);
      left.appendChild(meta);

      const actions = document.createElement('div');
      actions.style.cssText = 'flex:0 0 auto;display:flex;gap:8px;align-items:center;';

      const runBtn = document.createElement('button');
      runBtn.type = 'button';
      runBtn.textContent = 'Wyszukaj ponownie';
      runBtn.style.cssText = 'background:#2d7a4b;color:#fff;border:none;border-radius:10px;padding:8px 10px;font-weight:900;cursor:pointer;';
      runBtn.addEventListener('click', () => {
        window.location.href = buildBrowseAutoUrl(item);
      });

      actions.appendChild(runBtn);

      row.appendChild(left);
      row.appendChild(actions);
      searchHistoryPanel.appendChild(row);
    });

    updateHistoryNavBadge();
  };

  if (clearSearchHistoryBtn) {
    clearSearchHistoryBtn.addEventListener('click', () => {
      writeSearchHistory([]);
      renderSearchHistory();
      if (typeof showCenterNotice === 'function') {
        showCenterNotice('Wyczyszczono historię wyszukiwań', { kind: 'info', title: 'Historia', durationMs: 2000, animated: false });
      }
    });
  }

  const dialCodeBtn = document.getElementById('dialcode-btn');
  const dialCodeMenu = document.getElementById('dialcode-menu');
  const dialCodeSearch = document.getElementById('dialcode-search');
  const dialCodeList = document.getElementById('dialcode-list');
  const dialCodeLabel = document.getElementById('dialcode-label');

  const dialCodeInput = profileForm ? profileForm.querySelector('input[name="dial_code"]') : null;
  const phoneNationalInput = profileForm ? profileForm.querySelector('input[name="phone_national"]') : null;

  const DIAL_CODES = [
    { name: 'Polska', dial: '+48', flag: '🇵🇱' },
    { name: 'Niemcy', dial: '+49', flag: '🇩🇪' },
    { name: 'Czechy', dial: '+420', flag: '🇨🇿' },
    { name: 'Słowacja', dial: '+421', flag: '🇸🇰' },
    { name: 'Ukraina', dial: '+380', flag: '🇺🇦' },
    { name: 'Litwa', dial: '+370', flag: '🇱🇹' },
    { name: 'Łotwa', dial: '+371', flag: '🇱🇻' },
    { name: 'Estonia', dial: '+372', flag: '🇪🇪' },
    { name: 'Wielka Brytania', dial: '+44', flag: '🇬🇧' },
    { name: 'Hiszpania', dial: '+34', flag: '🇪🇸' },
    { name: 'Włochy', dial: '+39', flag: '🇮🇹' },
    { name: 'Francja', dial: '+33', flag: '🇫🇷' },
    { name: 'Holandia', dial: '+31', flag: '🇳🇱' },
    { name: 'USA', dial: '+1', flag: '🇺🇸' }
  ];

  const setDialCode = (item) => {
    if (!item) return;
    if (dialCodeInput) dialCodeInput.value = item.dial;
    if (dialCodeLabel) {
      dialCodeLabel.innerHTML = `<span aria-hidden="true" style="font-size:1.05rem;">${item.flag}</span><span>${item.dial}</span>`;
    }
  };

  const openDialMenu = () => {
    if (!dialCodeMenu || !dialCodeBtn) return;
    dialCodeMenu.style.display = 'block';
    dialCodeBtn.setAttribute('aria-expanded', 'true');
    if (dialCodeSearch) {
      dialCodeSearch.value = '';
      dialCodeSearch.focus();
      renderDialList('');
    }
  };

  const closeDialMenu = () => {
    if (!dialCodeMenu || !dialCodeBtn) return;
    dialCodeMenu.style.display = 'none';
    dialCodeBtn.setAttribute('aria-expanded', 'false');
  };

  const renderDialList = (q) => {
    if (!dialCodeList) return;
    const query = String(q || '').trim().toLowerCase();
    const items = DIAL_CODES.filter(it => {
      if (!query) return true;
      return it.name.toLowerCase().includes(query) || it.dial.includes(query) || it.dial.replace('+', '').includes(query);
    });

    dialCodeList.innerHTML = items.map(it => {
      const safeName = String(it.name).replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `
        <button type="button" data-dial-item="1" data-dial="${it.dial}" data-flag="${it.flag}" data-name="${safeName}"
          style="width:100%;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:none;background:#fff;cursor:pointer;">
          <span style="display:flex;align-items:center;gap:10px;min-width:0;">
            <span aria-hidden="true" style="font-size:1.05rem;">${it.flag}</span>
            <span style="font-weight:900;color:#2d7a4b;">${it.dial}</span>
            <span style="color:#555;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${safeName}</span>
          </span>
        </button>
      `;
    }).join('') || '<div style="padding:12px;color:#666;">Brak wyników.</div>';
  };


  if (dialCodeBtn && dialCodeMenu) {
  
    setDialCode(DIAL_CODES[0]);

    dialCodeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const isOpen = dialCodeMenu.style.display === 'block';
      if (isOpen) closeDialMenu();
      else openDialMenu();
    });

    if (dialCodeSearch) {
      dialCodeSearch.addEventListener('input', () => renderDialList(dialCodeSearch.value));
    }

    if (dialCodeList) {
      dialCodeList.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-dial-item="1"]');
        if (!btn) return;
        e.preventDefault();
        const dial = btn.getAttribute('data-dial') || '+48';
        const flag = btn.getAttribute('data-flag') || '🇵🇱';
        const name = btn.getAttribute('data-name') || '';
        setDialCode({ dial, flag, name });
        closeDialMenu();
        if (phoneNationalInput) phoneNationalInput.focus();
      });
    }


    document.addEventListener('mousedown', (evt) => {
      if (!dialCodeMenu || dialCodeMenu.style.display !== 'block') return;
      const within = dialCodeMenu.contains(evt.target) || dialCodeBtn.contains(evt.target);
      if (!within) closeDialMenu();
    }, { capture: true });
  }

  const formatNationalPretty = (value) => {
    const digits = String(value || '').replace(/\D+/g, '').slice(0, 9);
 
    return digits.replace(/(\d{3})(?=\d)/g, '$1 ');
  };

  const caretPosForDigitIndex = (formatted, digitIndex) => {

    const target = Math.max(0, Math.min(Number(digitIndex) || 0, 9));
    let digitsSeen = 0;
    for (let i = 0; i < formatted.length; i++) {
      if (/\d/.test(formatted[i])) digitsSeen++;
      if (digitsSeen >= target) return i + 1;
    }
    return formatted.length;
  };


  if (phoneNationalInput) {
    phoneNationalInput.addEventListener('input', () => {
      const raw = String(phoneNationalInput.value || '');
      const sel = (typeof phoneNationalInput.selectionStart === 'number') ? phoneNationalInput.selectionStart : raw.length;

      const digitsBefore = raw.slice(0, sel).replace(/\D+/g, '').length;
      const formatted = formatNationalPretty(raw);

      if (phoneNationalInput.value !== formatted) phoneNationalInput.value = formatted;


      try {
        const newPos = caretPosForDigitIndex(formatted, digitsBefore);
        phoneNationalInput.setSelectionRange(newPos, newPos);
      } catch (_) {}
    });
  }

  const applyProfileToUI = (profile) => {
    if (!profile) return;
    if (accountNameEl) accountNameEl.textContent = profile.name || safeName;
    if (accountEmailEl) accountEmailEl.textContent = profile.email || safeEmail;
    if (accountPhoneEl) accountPhoneEl.textContent = profile.phone ? String(profile.phone) : '—';
    if (accountAddressEl) accountAddressEl.textContent = profile.address ? String(profile.address) : '—';

    if (profileForm) {
      const phoneInput = profileForm.querySelector('input[name="phone_national"]');
      const addressInput = profileForm.querySelector('input[name="address"]');
      if (phoneInput) {
      
        const raw = profile.phone ? String(profile.phone).trim() : '';
        const m = /^\s*(\+\d{1,3})\s*(\d{1,})\s*$/.exec(raw);
        if (m) {
          const dial = m[1];
          const nat = m[2].replace(/\D+/g, '').slice(0, 9);
          if (dialCodeInput) dialCodeInput.value = dial;
          const found = DIAL_CODES.find(it => it.dial === dial);
          if (found) setDialCode(found);
          else if (dialCodeLabel) dialCodeLabel.innerHTML = `<span aria-hidden="true" style="font-size:1.05rem;">🌍</span><span>${dial}</span>`;
          phoneInput.value = formatNationalPretty(nat);
        } else {
     
          phoneInput.value = formatNationalPretty(raw);
        }
      }
      if (addressInput) addressInput.value = profile.address ? String(profile.address) : '';
    }
  };

  fetch('/api/user/profile')
    .then(r => r.json())
    .then(data => {
      if (data && data.success && data.profile) {
        applyProfileToUI(data.profile);
        
        try {
          const stored = JSON.parse(localStorage.getItem('user') || 'null') || {};
          const merged = { ...stored, id: data.profile.id, name: data.profile.name, email: data.profile.email, phone: data.profile.phone, address: data.profile.address };
          localStorage.setItem('user', JSON.stringify(merged));
          localStorage.setItem('isLoggedIn', 'true');
        } catch (_) {}
      }
    })
    .catch(() => {});


  const accordions = Array.from(footerModalContent.querySelectorAll('.up-accordion'));
  accordions.forEach(acc => {
    const key = acc.getAttribute('data-up-acc');
    const toggle = acc.querySelector(`.up-acc-toggle[data-up-acc-toggle="${key}"]`);
    const panel = acc.querySelector(`.up-acc-panel[data-up-acc-panel="${key}"]`);
    if (!toggle || !panel) return;

    const syncPanel = () => {
      const open = acc.classList.contains('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    
      if (open) {
        panel.style.maxHeight = panel.scrollHeight + 'px';
      } else {
        panel.style.maxHeight = '0px';
      }
    };

   
    syncPanel();

    toggle.addEventListener('click', (e) => {
      e.preventDefault();
      acc.classList.toggle('open');
      
      void panel.offsetHeight;
      syncPanel();
    });

    
    window.requestAnimationFrame(() => syncPanel());
  });

  if (changeEmailForm) changeEmailForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const newEmail = this.querySelector('input[name="newEmail"]').value;
    fetch('/api/user/change-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ newEmail })
    })
    .then(r => r.json())
    .then(data => {
      if (data && data.success) {
        msgEl.style.color = '#2d7a4b';
        msgEl.textContent = 'E-mail zaktualizowano';
     
        localStorage.setItem('user', JSON.stringify(data.user));
        const emailDisplay = document.getElementById('user-email-display');
        if (emailDisplay) emailDisplay.textContent = data.user.email;
        if (accountEmailEl) accountEmailEl.textContent = data.user.email;
      } else {
        msgEl.style.color = '#d9534f';
        msgEl.textContent = data.message || 'Błąd aktualizacji e-mail';
      }
    }).catch(() => {
      msgEl.style.color = '#d9534f';
      msgEl.textContent = 'Błąd sieci';
    });
  });

  if (profileForm) profileForm.addEventListener('submit', function(e) {
    e.preventDefault();
    if (profileMsgEl) {
      profileMsgEl.style.color = '#2d7a4b';
      profileMsgEl.textContent = 'Zapisywanie...';
    }

    const dial_code = (this.querySelector('input[name="dial_code"]')?.value || '+48').trim();
    const phone_national = (this.querySelector('input[name="phone_national"]')?.value || '').trim();
    const address = (this.querySelector('input[name="address"]')?.value || '').trim();

    const digits = phone_national.replace(/\D+/g, '');
    if (digits.length !== 9) {
      if (profileMsgEl) {
        profileMsgEl.style.color = '#d9534f';
        profileMsgEl.textContent = 'Numer telefonu musi mieć dokładnie 9 cyfr.';
      }
      return;
    }

    const phone = `${dial_code} ${digits}`;

    fetch('/api/user/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dial_code, phone_national: digits, phone, address })
    })
      .then(async (r) => {
        const status = r.status;
        const text = await r.text();
        let data = null;
        try {
          data = text ? JSON.parse(text) : null;
        } catch (e) {
    
          const hint = (status === 404 || /Cannot\s+PUT\s+\/api\/user\/profile/i.test(text))
            ? 'Wygląda na to, że serwer nie ma endpointu profilu. Zrestartuj serwer (start.bat / restart_server.ps1) i spróbuj ponownie.'
            : 'Serwer zwrócił nieprawidłową odpowiedź. Sprawdź konsolę serwera.';
          throw new Error(`PROFILE_SAVE_BAD_RESPONSE status=${status} ${hint} RAW=${String(text || '').slice(0, 180)}`);
        }
        return { status, data };
      })
      .then(({ status, data }) => {
        if (data && data.success && data.profile) {
          if (profileMsgEl) {
            profileMsgEl.style.color = '#2d7a4b';
            profileMsgEl.textContent = 'Zapisano';
          }
  
          applyProfileToUI(data.profile);

         
          if (data.user) {
            try {
              localStorage.setItem('user', JSON.stringify(data.user));
              localStorage.setItem('isLoggedIn', 'true');
            } catch (_) {}
          }
        } else {
          if (profileMsgEl) {
            profileMsgEl.style.color = '#d9534f';
            profileMsgEl.textContent = (data && data.message)
              ? data.message
              : (status === 401 ? 'Zaloguj się ponownie i spróbuj jeszcze raz.' : 'Błąd zapisu');
          }
        }
      })
      .catch((err) => {
        if (profileMsgEl) {
          profileMsgEl.style.color = '#d9534f';

          const proto = (typeof location !== 'undefined' && location && location.protocol) ? String(location.protocol) : '';
          if (proto === 'file:') {
            profileMsgEl.textContent = 'Otworzyłeś stronę jako plik (file://). Uruchom aplikację przez serwer: http://localhost:3000 i spróbuj ponownie.';
            return;
          }

          const raw = (err && err.message) ? String(err.message) : '';
         
          if (raw.includes('PROFILE_SAVE_BAD_RESPONSE')) {
            const idx = raw.indexOf('PROFILE_SAVE_BAD_RESPONSE');
            profileMsgEl.textContent = raw.slice(idx).replace(/RAW=.*/g, '').trim();
            return;
          }

          profileMsgEl.textContent = 'Błąd sieci / serwera. Upewnij się, że serwer działa (start.bat) i sprawdź konsolę przeglądarki (F12).';
        }
      });
  });

  if (changePasswordForm) changePasswordForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const currentPassword = this.querySelector('input[name="currentPassword"]').value;
    const newPassword = this.querySelector('input[name="newPassword"]').value;
    fetch('/api/user/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword })
    })
    .then(r => r.json())
    .then(data => {
      if (data && data.success) {
        msgEl.style.color = '#2d7a4b';
        msgEl.textContent = 'Hasło zmienione pomyślnie';
      } else {
        msgEl.style.color = '#d9534f';
        msgEl.textContent = data.message || 'Błąd zmiany hasła';
      }
 
      changePasswordForm.querySelector('input[name="currentPassword"]').value = '';
      changePasswordForm.querySelector('input[name="newPassword"]').value = '';
    }).catch(() => {
      msgEl.style.color = '#d9534f';
      msgEl.textContent = 'Błąd sieci';
    });
  });

  if (favoritesPanel) {
  
    favoritesPanel.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-fav-action]');
      if (!btn) return;
      e.preventDefault();
      const action = btn.getAttribute('data-fav-action');
      const placeId = btn.getAttribute('data-place-id') || '';
      if (!placeId) return;

      if (action === 'remove') {
        fetch(`/api/favorites/${encodeURIComponent(placeId)}`, { method: 'DELETE' })
          .then(r => r.json())
          .then(() => {
            if (typeof showCenterNotice === 'function') {
              showCenterNotice('Usunięto z ulubionych', { kind: 'info', title: 'Ulubione', durationMs: 1800, animated: false });
            }
            try { window.dispatchEvent(new CustomEvent('favorites-changed')); } catch (_) {}
            loadFavoritesPanelInto(favoritesPanel);
          })
          .catch(() => {
            if (typeof showCenterNotice === 'function') {
              showCenterNotice('Nie udało się usunąć z ulubionych', { kind: 'error', title: 'Ulubione', durationMs: 2600, animated: false });
            }
          });
      }

      if (action === 'details') {
        const modal = document.getElementById('restaurant-modal');
        if (!modal || typeof showRestaurantModal !== 'function') {
          if (typeof showCenterNotice === 'function') {
            showCenterNotice('Szczegóły dostępne na stronie Start/Przeglądaj', { kind: 'info', title: 'Ulubione', durationMs: 2200, animated: false });
          }
          return;
        }

       
        modal.classList.add('modal-front');
      
        try { document.body.appendChild(modal); } catch (_) {}

        const cleanup = () => {
          modal.classList.remove('modal-front');
          try { observer.disconnect(); } catch (_) {}
        };

        const observer = new MutationObserver(() => {
          if (!modal.classList.contains('active')) cleanup();
        });
        observer.observe(modal, { attributes: true, attributeFilter: ['class'] });

     
        const temp = document.createElement('div');
        temp.className = 'browse-restaurant';
        temp.setAttribute('data-restaurant-id', placeId);
        temp.dataset.name = btn.getAttribute('data-name') || '';
        temp.dataset.city = btn.getAttribute('data-city') || '';
        temp.dataset.type = btn.getAttribute('data-type') || '';
        temp.dataset.rating = btn.getAttribute('data-rating') || '';
        temp.dataset.price = btn.getAttribute('data-price') || '';
        const img = document.createElement('img');
        img.src = btn.getAttribute('data-image') || '';
        temp.appendChild(img);
        showRestaurantModal(temp);
      }

      if (action === 'save-note') {
        const row = btn.closest('[data-fav-row="1"]');
        const input = row ? row.querySelector('textarea[data-fav-note="1"]') : null;
        const note = input ? String(input.value || '').trim() : '';

        fetch(`/api/favorites/${encodeURIComponent(placeId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ note: note || null })
        })
          .then(r => r.json())
          .then((data) => {
            if (!data || !data.success) {
              if (typeof showCenterNotice === 'function') {
                showCenterNotice((data && data.message) ? data.message : 'Nie udało się zapisać notatki', { kind: 'error', title: 'Ulubione', durationMs: 2600, animated: false });
              }
              return;
            }
            if (typeof showCenterNotice === 'function') {
              showCenterNotice('Notatka zapisana', { kind: 'success', title: 'Ulubione', durationMs: 1600, animated: false });
            }
            loadFavoritesPanelInto(favoritesPanel);
          })
          .catch(() => {
            if (typeof showCenterNotice === 'function') {
              showCenterNotice('Nie udało się zapisać notatki', { kind: 'error', title: 'Ulubione', durationMs: 2600, animated: false });
            }
          });
      }
    });

    loadFavoritesPanelInto(favoritesPanel);
  }

  function getUserPreferencesFromLocalStorage() {
    try {
      const raw = localStorage.getItem('userPreferences');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch (_) {
      return null;
    }
  }

  function setUserPreferencesToLocalStorage(prefs) {
    try {
      localStorage.setItem('userPreferences', JSON.stringify(prefs || {}));
    } catch (_) {}
  }

  function loadPreferencesIntoForm() {
    if (!preferencesForm) return;


    const cached = getUserPreferencesFromLocalStorage();
    if (cached) {
      const partyEl = preferencesForm.querySelector('select[name="default_party_size"]');
      const timeEl = preferencesForm.querySelector('input[name="default_time"]');
      const cityEl = preferencesForm.querySelector('input[name="default_city"]');
      if (partyEl && cached.default_party_size) partyEl.value = String(cached.default_party_size);
      if (timeEl && cached.default_time) timeEl.value = String(cached.default_time);
      if (cityEl && cached.default_city) cityEl.value = String(cached.default_city);
    }

    fetch('/api/user/preferences')
      .then(r => r.json())
      .then(data => {
        if (!data || !data.success || !data.preferences) return;
        const prefs = data.preferences;
        setUserPreferencesToLocalStorage(prefs);

        const partyEl = preferencesForm.querySelector('select[name="default_party_size"]');
        const timeEl = preferencesForm.querySelector('input[name="default_time"]');
        const cityEl = preferencesForm.querySelector('input[name="default_city"]');
        if (partyEl && prefs.default_party_size) partyEl.value = String(prefs.default_party_size);
        if (timeEl && prefs.default_time) timeEl.value = String(prefs.default_time);
        if (cityEl && prefs.default_city) cityEl.value = String(prefs.default_city);
      })
      .catch(() => {});
  }

  if (preferencesForm) {
    loadPreferencesIntoForm();
    preferencesForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (preferencesMsgEl) { preferencesMsgEl.textContent = ''; preferencesMsgEl.style.color = '#2d7a4b'; }

      const partyEl = preferencesForm.querySelector('select[name="default_party_size"]');
      const timeEl = preferencesForm.querySelector('input[name="default_time"]');
      const cityEl = preferencesForm.querySelector('input[name="default_city"]');

      const payload = {
        default_party_size: partyEl ? Number(partyEl.value) : null,
        default_time: timeEl ? String(timeEl.value || '').trim() : null,
        default_city: cityEl ? String(cityEl.value || '').trim() : null
      };

      fetch('/api/user/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(r => r.json())
        .then(data => {
          if (!data || !data.success) {
            const msg = (data && data.message) ? data.message : 'Nie udało się zapisać preferencji';
            if (preferencesMsgEl) { preferencesMsgEl.style.color = '#d9534f'; preferencesMsgEl.textContent = msg; }
            if (typeof showCenterNotice === 'function') {
              showCenterNotice(msg, { kind: 'error', title: 'Preferencje', durationMs: 2600, animated: false });
            }
            return;
          }
          setUserPreferencesToLocalStorage(data.preferences);
          if (preferencesMsgEl) { preferencesMsgEl.style.color = '#2d7a4b'; preferencesMsgEl.textContent = 'Zapisano'; }
          if (typeof showCenterNotice === 'function') {
            showCenterNotice('Preferencje zapisane', { kind: 'success', title: 'Preferencje', durationMs: 1600, animated: false });
          }
        })
        .catch(() => {
          if (preferencesMsgEl) { preferencesMsgEl.style.color = '#d9534f'; preferencesMsgEl.textContent = 'Błąd sieci'; }
        });
    });
  }

  let reservationsAutoRefreshTimer = null;
  const clearReservationsTimer = () => {
    if (reservationsAutoRefreshTimer) {
      clearTimeout(reservationsAutoRefreshTimer);
      reservationsAutoRefreshTimer = null;
    }
  };

  const attachReservationsHandlers = (panelEl) => {
    if (!panelEl) return;
    panelEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-res-action]');
      if (!btn) return;
      e.preventDefault();
      const action = btn.getAttribute('data-res-action');
      const id = btn.getAttribute('data-res-id');
      if (!id) return;

      if (action === 'details') {
        const row = btn.closest('[data-res-row="1"]');
        if (!row) return;

        const open = panelEl.querySelectorAll('[data-res-details="1"]');
        open.forEach(el => {
          if (!row.contains(el)) el.remove();
        });

        const existing = row.querySelector('[data-res-details="1"]');
        if (existing) {
          existing.remove();
          return;
        }

        const details = document.createElement('div');
        details.setAttribute('data-res-details', '1');
        details.style.cssText = 'margin-top:10px;padding:10px 12px;border:1px solid #eee;border-radius:10px;background:rgba(255,255,255,0.92);';
        details.innerHTML = '<div style="color:#666;">Ładowanie szczegółów...</div>';
        row.appendChild(details);

        const placeId = row.getAttribute('data-place-id') || '';
        const restaurant = row.getAttribute('data-restaurant') || '';
        const datetime = row.getAttribute('data-datetime') || '';
        const partySize = row.getAttribute('data-party-size') || '';
        const zone = row.getAttribute('data-zone') || '';
        const status = row.getAttribute('data-status') || '';
        const createdAt = row.getAttribute('data-created-at') || '';

        const fmt = (s) => String(s || '').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const fmtDt = (dt) => {
          const s = String(dt || '');
          const parts = s.split('T');
          if (parts.length === 2) return `${parts[0]} ${parts[1]}`;
          return s;
        };

        const pinSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block"><path d="M12 22s7-5.2 7-12a7 7 0 10-14 0c0 6.8 7 12 7 12z" stroke="#2d7a4b" stroke-width="2"/><circle cx="12" cy="10" r="2.6" fill="#2d7a4b"/></svg>';

        const renderBase = (extraHtml = '') => {
          details.innerHTML = `
            <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;justify-content:space-between;">
              <div style="min-width:240px;flex:1;">
                <div style="font-weight:900;color:#2d7a4b;">${fmt(restaurant || 'Restauracja')}</div>
                <div style="color:#444;margin-top:4px;">${fmt(fmtDt(datetime))} • <strong>${fmt(partySize)} os.</strong>${zone ? ` • <strong>Strefa:</strong> ${fmt(zone)}` : ''}</div>
              </div>
              <div style="flex:0 0 auto;color:#666;font-size:0.92rem;">
                <div><strong>Status:</strong> ${fmt(status || 'booked')}</div>
                <div><strong>ID:</strong> ${fmt(id)}</div>
              </div>
            </div>
            ${extraHtml}
            <div style="margin-top:10px;color:#777;font-size:0.9rem;">Utworzono: ${fmt(fmtDt(createdAt))}</div>
          `;
        };

        renderBase('');

        if (!placeId) {
          renderBase('<div style="margin-top:10px;color:#666;">Brak danych o adresie (rezerwacja bez Google Place ID).</div>');
          return;
        }

        fetch(`/api/restaurant-details/${encodeURIComponent(placeId)}`)
          .then(r => r.json())
          .then(d => {
            const address = d && (d.formatted_address || d.vicinity) ? String(d.formatted_address || d.vicinity) : '';
            const phone = d && d.formatted_phone_number ? String(d.formatted_phone_number) : '';
            const website = d && d.website ? String(d.website) : '';
            const mapsHref = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : '';
            const extra = `
              <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px;">
                <div style="display:flex;align-items:flex-start;gap:8px;">
                  <div style="flex:1;min-width:0;"><strong>Adres:</strong> ${address ? fmt(address) : '<span style="color:#666;">Brak danych</span>'}</div>
                  ${mapsHref ? `<a href="${mapsHref}" target="_blank" rel="noopener" title="Otwórz w Google Maps" style="flex:0 0 auto;display:inline-flex;align-items:center;gap:8px;padding:0 10px;height:28px;border-radius:8px;border:1px solid #cfe6db;background:rgba(255,255,255,0.9);color:#2d7a4b;font-weight:900;font-size:0.92rem;white-space:nowrap;">${pinSvg}<span>Lokalizacja restauracji</span></a>` : ''}
                </div>
                <div><strong>Telefon:</strong> ${phone ? fmt(phone) : '<span style="color:#666;">Brak danych</span>'}</div>
                <div style="overflow-wrap:anywhere;"><strong>Strona:</strong> ${website ? `<a href="${fmt(website)}" target="_blank" rel="noopener" style="color:#2d7a4b;font-weight:800;text-decoration:underline;overflow-wrap:anywhere;word-break:break-word;">${fmt(website)}</a>` : '<span style="color:#666;">Brak danych</span>'}</div>
              </div>
            `;
            renderBase(extra);
          })
          .catch(() => {
            renderBase('<div style="margin-top:10px;color:#666;">Nie udało się pobrać danych restauracji.</div>');
          });
      }

      if (action === 'rebook') {
        const row = btn.closest('[data-res-row="1"]');
        if (!row) return;
        const placeId = row.getAttribute('data-place-id') || '';
        const restaurant = row.getAttribute('data-restaurant') || '';

        if (!placeId) {
          if (typeof showCenterNotice === 'function') {
            showCenterNotice('Nie można ponowić: brak Google Place ID', { kind: 'info', title: 'Rezerwacje', durationMs: 2400, animated: false });
          }
          return;
        }

        if (typeof openReservationModal === 'function') {
          openReservationModal({ placeId, name: restaurant });
        } else {
          if (typeof showCenterNotice === 'function') {
            showCenterNotice('Opcja „Rezerwuj ponownie” dostępna na stronie Start/Przeglądaj', { kind: 'info', title: 'Rezerwacje', durationMs: 2400, animated: false });
          }
        }
        return;
      }

      if (action === 'reschedule') {
        const row = btn.closest('[data-res-row="1"]');
        if (!row) return;

        const placeId = row.getAttribute('data-place-id') || '';
        const restaurant = row.getAttribute('data-restaurant') || '';
        const datetime = row.getAttribute('data-datetime') || '';
        const partySize = row.getAttribute('data-party-size') || '';
        const zone = row.getAttribute('data-zone') || '';

        const parts = String(datetime || '').split('T');
        const initialDate = parts[0] || '';
        const initialTime = parts[1] || '';

        if (typeof openReservationModal === 'function') {
          openReservationModal({
            placeId,
            name: restaurant,
            reservationId: Number(id),
            initialDate,
            initialTime,
            initialPartySize: Number(partySize),
            initialZone: zone || null
          });
        } else {
          if (typeof showCenterNotice === 'function') {
            showCenterNotice('Opcja „Zmień termin” dostępna na stronie Start/Przeglądaj', { kind: 'info', title: 'Rezerwacje', durationMs: 2400, animated: false });
          }
        }
        return;
      }

      if (action === 'cancel') {
        fetch(`/api/reservations/${encodeURIComponent(id)}`, { method: 'DELETE' })
          .then(r => r.json())
          .then(() => {
            if (typeof showCenterNotice === 'function') {
              showCenterNotice('Rezerwacja anulowana', { kind: 'info', title: 'Rezerwacje', durationMs: 2000, animated: false });
            }
            loadReservationsPanels();
          })
          .catch(() => {
            if (typeof showCenterNotice === 'function') {
              showCenterNotice('Nie udało się anulować rezerwacji', { kind: 'error', title: 'Rezerwacje', durationMs: 2600, animated: false });
            }
          });
      }
    });
  }

  const parseLocalDateTime = (value) => {
    const s = String(value || '').trim();
    if (!s) return null;
    const d = new Date(s);
    if (!isNaN(d.getTime())) return d;
  
    const s2 = s.includes(' ') && !s.includes('T') ? s.replace(' ', 'T') : s;
    const d2 = new Date(s2);
    if (!isNaN(d2.getTime())) return d2;
    return null;
  };

  function loadReservationsPanels() {
    if (!reservationsPanel || !reservationsHistoryPanel) return;

    clearReservationsTimer();
    reservationsPanel.innerHTML = '<div style="color:#666;">Ładowanie...</div>';
    reservationsHistoryPanel.innerHTML = '<div style="color:#666;">Ładowanie...</div>';

    fetch('/api/reservations')
      .then(r => r.json())
      .then(data => {
        if (!data || !data.success) {
          reservationsPanel.innerHTML = '<div style="color:#666;">Zaloguj się, aby zobaczyć rezerwacje.</div>';
          reservationsHistoryPanel.innerHTML = '<div style="color:#666;">Zaloguj się, aby zobaczyć historię.</div>';
          if (reservationsCountEl) reservationsCountEl.textContent = '0';
          if (reservationsCountNavEl) reservationsCountNavEl.textContent = '0';
          if (reservationsHistoryCountEl) reservationsHistoryCountEl.textContent = '0';
          updateHistoryNavBadge();
          return;
        }

        const items = Array.isArray(data.reservations) ? data.reservations : [];
        const now = new Date();
        const cutoffMs = 60 * 60 * 1000; 

        const upcoming = [];
        const history = [];
        let nextMoveAt = null;

        items.forEach(r => {
          if (!r) return;
          const status = (r.status != null) ? String(r.status) : '';
          const dt = parseLocalDateTime(r.datetime);

      
          if (status === 'cancelled') return;

          if (dt) {
            const moveAt = new Date(dt.getTime() + cutoffMs);
            if (now.getTime() >= moveAt.getTime()) {
              history.push(r);
            } else {
              upcoming.push(r);
              if (!nextMoveAt || moveAt.getTime() < nextMoveAt.getTime()) nextMoveAt = moveAt;
            }
          } else {
          
            upcoming.push(r);
          }
        });

       
        const sortKey = (r) => {
          const dt = parseLocalDateTime(r && r.datetime);
          return dt ? dt.getTime() : 0;
        };
        upcoming.sort((a, b) => sortKey(a) - sortKey(b));
        history.sort((a, b) => sortKey(b) - sortKey(a));

        if (reservationsCountEl) reservationsCountEl.textContent = String(upcoming.length);
        if (reservationsCountNavEl) reservationsCountNavEl.textContent = String(upcoming.length);
        if (reservationsHistoryCountEl) reservationsHistoryCountEl.textContent = String(history.length);
        updateHistoryNavBadge();

        const formatDt = (dtValue) => {
          const s = String(dtValue || '');
          if (!s) return '';
          const parts = s.split('T');
          if (parts.length === 2) return `${parts[0]} ${parts[1]}`;
          return s;
        };

        const renderList = (container, list, kind) => {
          container.innerHTML = '';
          if (!list.length) {
            container.innerHTML = kind === 'history'
              ? '<div style="color:#666;">Brak historii rezerwacji.</div>'
              : '<div style="color:#666;">Brak aktywnych rezerwacji.</div>';
            return;
          }

          const max = kind === 'history' ? 20 : 10;
          list.slice(0, max).forEach(r => {
            const row = document.createElement('div');
            row.setAttribute('data-res-row', '1');
            row.setAttribute('data-place-id', r.place_id != null ? String(r.place_id) : '');
            row.setAttribute('data-restaurant', r.restaurant != null ? String(r.restaurant) : '');
            row.setAttribute('data-datetime', r.datetime != null ? String(r.datetime) : '');
            row.setAttribute('data-party-size', r.party_size != null ? String(r.party_size) : '');
            row.setAttribute('data-zone', r.zone != null ? String(r.zone) : '');
            row.setAttribute('data-status', r.status != null ? String(r.status) : '');
            row.setAttribute('data-created-at', r.created_at != null ? String(r.created_at) : '');
            row.style.cssText = 'display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:1px solid #eee;border-radius:10px;background:#fafafa;';

            const left = document.createElement('div');
            left.style.cssText = 'min-width:0;';
            const title = document.createElement('div');
            title.style.cssText = 'font-weight:700;color:#2d7a4b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
            title.textContent = r.restaurant || 'Restauracja';
            const meta = document.createElement('div');
            meta.style.cssText = 'font-size:0.95rem;color:#666;';
            const zonePart = r.zone ? ` • strefa: ${r.zone}` : '';
            const base = `${formatDt(r.datetime)} • ${r.party_size} os.${zonePart}`;
            meta.textContent = kind === 'history'
              ? `${base} • ${String(r.status || 'booked')}`
              : base;
            left.appendChild(title);
            left.appendChild(meta);

            const actions = document.createElement('div');
            actions.style.cssText = 'display:flex;gap:8px;flex:0 0 auto;flex-wrap:wrap;justify-content:flex-end;';

            const detailsBtn = document.createElement('button');
            detailsBtn.textContent = 'Szczegóły';
            detailsBtn.setAttribute('data-res-action', 'details');
            detailsBtn.setAttribute('data-res-id', String(r.id));
            detailsBtn.style.cssText = 'background:#2d7a4b;color:#fff;border:none;border-radius:8px;padding:8px 10px;font-weight:700;cursor:pointer;';
            actions.appendChild(detailsBtn);

            if (kind === 'history') {
              const rebookBtn = document.createElement('button');
              rebookBtn.textContent = 'Rezerwuj ponownie';
              rebookBtn.setAttribute('data-res-action', 'rebook');
              rebookBtn.setAttribute('data-res-id', String(r.id));
              rebookBtn.style.cssText = 'background:#2d7a4b;color:#fff;border:none;border-radius:8px;padding:8px 10px;font-weight:900;cursor:pointer;';
              actions.appendChild(rebookBtn);
            } else {
              const rescheduleBtn = document.createElement('button');
              rescheduleBtn.textContent = 'Zmień termin';
              rescheduleBtn.setAttribute('data-res-action', 'reschedule');
              rescheduleBtn.setAttribute('data-res-id', String(r.id));
              rescheduleBtn.style.cssText = 'background:#fff;color:#2d7a4b;border:1.5px solid #2d7a4b;border-radius:8px;padding:8px 10px;font-weight:900;cursor:pointer;';
              actions.appendChild(rescheduleBtn);

              const cancelBtn = document.createElement('button');
              cancelBtn.textContent = 'Anuluj';
              cancelBtn.setAttribute('data-res-action', 'cancel');
              cancelBtn.setAttribute('data-res-id', String(r.id));
              cancelBtn.style.cssText = 'background:#d9534f;color:#fff;border:none;border-radius:8px;padding:8px 10px;font-weight:700;cursor:pointer;';
              actions.appendChild(cancelBtn);
            }

            const top = document.createElement('div');
            top.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;';
            top.appendChild(left);
            top.appendChild(actions);

            row.appendChild(top);
            container.appendChild(row);
          });
        };

        renderList(reservationsPanel, upcoming, 'upcoming');
        renderList(reservationsHistoryPanel, history, 'history');

  
        if (nextMoveAt && footerModal.classList.contains('active')) {
          const delay = Math.max(0, nextMoveAt.getTime() - now.getTime() + 750);
          const capped = Math.min(delay, 2147483000);
          reservationsAutoRefreshTimer = setTimeout(() => {
            if (footerModal.classList.contains('active')) loadReservationsPanels();
          }, capped);
        }
      })
      .catch(() => {
        reservationsPanel.innerHTML = '<div style="color:#666;">Błąd ładowania rezerwacji.</div>';
        reservationsHistoryPanel.innerHTML = '<div style="color:#666;">Błąd ładowania historii.</div>';
        if (reservationsCountEl) reservationsCountEl.textContent = '0';
        if (reservationsCountNavEl) reservationsCountNavEl.textContent = '0';
        if (reservationsHistoryCountEl) reservationsHistoryCountEl.textContent = '0';
        if (reservationsHistoryCountNavEl) reservationsHistoryCountNavEl.textContent = '0';
      });
  }


  renderSearchHistory();

  if (reservationsPanel) attachReservationsHandlers(reservationsPanel);
  if (reservationsHistoryPanel) attachReservationsHandlers(reservationsHistoryPanel);
  if (reservationsPanel && reservationsHistoryPanel) loadReservationsPanels();


  try {
    const observer = new MutationObserver(() => {
      if (!footerModal.classList.contains('active')) {
        clearReservationsTimer();
        observer.disconnect();
      }
    });
    observer.observe(footerModal, { attributes: true, attributeFilter: ['class'] });
  } catch (_) {}

  function loadFavoritesPanelInto(container) {
    if (!container) return;
    container.innerHTML = '<div style="color:#666;">Ładowanie...</div>';

    fetch('/api/favorites')
      .then(r => r.json())
      .then(data => {
        if (!data || !data.success) {
          container.innerHTML = '<div style="color:#666;">Zaloguj się, aby zobaczyć ulubione.</div>';
          if (favoritesCountEl) favoritesCountEl.textContent = '0';
          if (favoritesCountNavEl) favoritesCountNavEl.textContent = '0';
          return;
        }
        const favs = Array.isArray(data.favorites) ? data.favorites : [];
        if (!favs.length) {
          container.innerHTML = '<div style="color:#666;">Brak ulubionych restauracji.</div>';
          if (favoritesCountEl) favoritesCountEl.textContent = '0';
          if (favoritesCountNavEl) favoritesCountNavEl.textContent = '0';
          return;
        }

        if (favoritesCountEl) favoritesCountEl.textContent = String(favs.length);
        if (favoritesCountNavEl) favoritesCountNavEl.textContent = String(favs.length);

        container.innerHTML = '';
        favs.forEach(f => {
          const row = document.createElement('div');
          row.setAttribute('data-fav-row', '1');
          row.style.cssText = 'display:flex;flex-direction:column;gap:10px;padding:10px 12px;border:1px solid #eee;border-radius:10px;background:#fafafa;';

          const left = document.createElement('div');
          left.style.cssText = 'min-width:0;';
          const title = document.createElement('div');
          title.style.cssText = 'font-weight:700;color:#2d7a4b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
          title.textContent = f.name || 'Restauracja';
          const meta = document.createElement('div');
          meta.style.cssText = 'font-size:0.95rem;color:#666;';
          const city = f.city ? String(f.city) : '';
          const type = f.type ? String(f.type) : '';
          meta.textContent = city && type ? `${city} • ${type}` : (city || type || '');
          left.appendChild(title);
          left.appendChild(meta);

          const actions = document.createElement('div');
          actions.style.cssText = 'display:flex;gap:8px;flex:0 0 auto;';

          const detailsBtn = document.createElement('button');
          detailsBtn.textContent = 'Szczegóły';
          detailsBtn.setAttribute('data-fav-action', 'details');
          detailsBtn.setAttribute('data-place-id', f.place_id);
          detailsBtn.setAttribute('data-name', f.name || '');
          detailsBtn.setAttribute('data-city', f.city || '');
          detailsBtn.setAttribute('data-type', f.type || '');
          detailsBtn.setAttribute('data-rating', f.rating != null ? String(f.rating) : '');
          detailsBtn.setAttribute('data-price', f.price_level || '');
          detailsBtn.setAttribute('data-image', f.image || '');
          detailsBtn.style.cssText = 'background:#2d7a4b;color:#fff;border:none;border-radius:8px;padding:8px 10px;font-weight:700;cursor:pointer;';

          const removeBtn = document.createElement('button');
          removeBtn.textContent = 'Usuń';
          removeBtn.setAttribute('data-fav-action', 'remove');
          removeBtn.setAttribute('data-place-id', f.place_id);
          removeBtn.style.cssText = 'background:#d9534f;color:#fff;border:none;border-radius:8px;padding:8px 10px;font-weight:700;cursor:pointer;';

          actions.appendChild(detailsBtn);
          actions.appendChild(removeBtn);

          const top = document.createElement('div');
          top.style.cssText = 'display:flex;align-items:flex-start;justify-content:space-between;gap:10px;';
          top.appendChild(left);
          top.appendChild(actions);

          const noteWrap = document.createElement('div');
          noteWrap.style.cssText = 'display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap;';

          const noteArea = document.createElement('textarea');
          noteArea.setAttribute('data-fav-note', '1');
          noteArea.rows = 2;
          noteArea.placeholder = 'Notatka (opcjonalnie)';
          noteArea.value = f.note ? String(f.note) : '';
          noteArea.style.cssText = 'flex:1 1 260px;min-width:240px;resize:vertical;padding:10px;border-radius:10px;border:1px solid #d1d5db;font-size:0.98rem;line-height:1.25;';

          const saveBtn = document.createElement('button');
          saveBtn.textContent = 'Zapisz notatkę';
          saveBtn.setAttribute('data-fav-action', 'save-note');
          saveBtn.setAttribute('data-place-id', f.place_id);
          saveBtn.style.cssText = 'background:#2d7a4b;color:#fff;border:none;border-radius:10px;padding:10px 12px;font-weight:900;cursor:pointer;flex:0 0 auto;';

          noteWrap.appendChild(noteArea);
          noteWrap.appendChild(saveBtn);

          row.appendChild(top);
          row.appendChild(noteWrap);
          container.appendChild(row);
        });
      })
      .catch(() => {
        container.innerHTML = '<div style="color:#666;">Nie udało się załadować ulubionych.</div>';
        if (favoritesCountEl) favoritesCountEl.textContent = '0';
        if (favoritesCountNavEl) favoritesCountNavEl.textContent = '0';
      });
  }
}


window.openUserPanelSection = async function (sectionKey = 'account') {
  const key = String(sectionKey || '').trim() || 'account';

  const getStoredUser = () => {
    try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch (_) { return null; }
  };

  let user = getStoredUser();
  if (!user || !user.id) {
    try {
      const r = await fetch('/api/user');
      const data = await r.json().catch(() => ({}));
      if (data && data.success && data.user) user = data.user;
    } catch (_) {}
  }

  if (!user || !user.id) {
    if (typeof showNotification === 'function') showNotification('Zaloguj się, aby kontynuować', 'error');
    if (typeof showLoginModal === 'function') showLoginModal();
    return;
  }

  if (typeof showUserPanel === 'function') showUserPanel(user);


  setTimeout(() => {
    const content = document.getElementById('footer-modal-content');
    if (!content) return;

    const accKey = (key === 'account' || key === 'security') ? 'account' : 'menu';
    const acc = content.querySelector(`.up-accordion[data-up-acc="${accKey}"]`);
    const toggle = acc ? acc.querySelector(`.up-acc-toggle[data-up-acc-toggle="${accKey}"]`) : null;
    if (acc && toggle && !acc.classList.contains('open')) {
      toggle.click();
    }

    const btn = content.querySelector(`button[data-up-nav="${key}"]`);
    if (btn) btn.click();

    if (key === 'account') {
      const phoneInput = content.querySelector('input[name="phone_national"]');
      if (phoneInput) phoneInput.focus();
    }
  }, 80);
};


function logout() {
  localStorage.removeItem('user');
  localStorage.removeItem('isLoggedIn');
  
  const loginBtn = document.querySelector('.login-btn');
  const registerBtn = document.querySelector('.register-btn');
  
  if (loginBtn) {
    loginBtn.textContent = 'Zaloguj się';
    loginBtn.style.background = '#1e7e34';
    loginBtn.style.cursor = 'pointer';
    loginBtn.classList.remove('login-animated');
    loginBtn.classList.remove('login-animated-3');


    loginBtn.classList.add('modal-trigger');
    loginBtn.setAttribute('data-modal', 'login');
    loginBtn.onclick = null;
  }
  
  if (registerBtn) {
    registerBtn.textContent = 'Zarejestruj się';
    registerBtn.style.background = '#2d7a4b';


    registerBtn.classList.add('modal-trigger');
    registerBtn.setAttribute('data-modal', 'register');
    registerBtn.onclick = null;
  }


  try {
    if (typeof google !== 'undefined' && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect();
  } catch (e) {}


  showNotification('Wylogowano pomyślnie', 'success');

  try {
    window.dispatchEvent(new CustomEvent('auth-changed', { detail: { isLoggedIn: false } }));
  } catch (_) {}
}


function showNotification(message, type) {
  const notification = document.createElement('div');
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 15px 20px;
    background: ${type === 'success' ? '#2d7a4b' : '#d9534f'};
    color: white;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.2);
    z-index: 9999;
    font-weight: 500;
  `;
  notification.textContent = message;
  
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.remove();
  }, 3000);
}


window.addEventListener('load', function() {

  try {
    const storedUser = localStorage.getItem('user');
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    if (storedUser && isLoggedIn) {
      const user = JSON.parse(storedUser);
      if (user && user.name) {
        updateLoginUI(user);
      }
    }
  } catch (e) {
  
  }

 
  fetch('/api/user')
    .then(r => r.json())
    .then(data => {
      if (data && data.success && data.user) {
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('isLoggedIn', 'true');
        updateLoginUI(data.user);
      }
    })
    .catch(() => {});
});
