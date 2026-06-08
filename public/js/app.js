'use strict';

/* ─── ApiClient ────────────────────────────────────────────────────────────── */
class ApiClient {
  async #fetch(url, options = {}) {
    let res;
    try {
      res = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...options.headers },
        ...options,
      });
    } catch {
      throw new Error('No connection to server');
    }

    if (res.status === 204) return null;

    if (res.redirected && res.url.includes('/login')) {
      window.location.href = '/login';
      return null;
    }

    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error ?? `Server error (${res.status})`);
    return data;
  }

  getUsers(search = '') {
    const url = search ? `/users?search=${encodeURIComponent(search)}` : '/users';
    return this.#fetch(url);
  }

  createUser(data)      { return this.#fetch('/users',                     { method: 'POST',  body: JSON.stringify(data) }); }
  updateUser(id, data)  { return this.#fetch(`/users/${id}`,               { method: 'PUT',   body: JSON.stringify(data) }); }
  deleteUser(id)        { return this.#fetch(`/users/${id}`,               { method: 'DELETE' }); }
  toggleActive(id)      { return this.#fetch(`/users/${id}/toggle-active`, { method: 'PATCH'  }); }
}

/* ─── Toast ────────────────────────────────────────────────────────────────── */
class Toast {
  static show(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity .25s, transform .25s';
      el.style.opacity = '0';
      el.style.transform = 'translateX(100%)';
      setTimeout(() => el.remove(), 250);
    }, 3000);
  }
}

/* ─── ConfirmDialog ────────────────────────────────────────────────────────── */
class ConfirmDialog {
  static show({ title, text, okLabel = 'Confirm' }) {
    return new Promise(resolve => {
      const overlay   = document.getElementById('confirm-overlay');
      const okBtn     = document.getElementById('confirm-ok');
      const cancelBtn = document.getElementById('confirm-cancel');

      document.getElementById('confirm-title').textContent = title;
      document.getElementById('confirm-text').textContent  = text;
      okBtn.textContent = okLabel;

      overlay.classList.add('open');

      const cleanup = result => {
        overlay.classList.remove('open');
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        overlay.removeEventListener('click', onBg);
        resolve(result);
      };

      const onOk     = () => cleanup(true);
      const onCancel = () => cleanup(false);
      const onBg     = e => { if (e.target === overlay) cleanup(false); };

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      overlay.addEventListener('click', onBg);
    });
  }
}

/* ─── Validator ────────────────────────────────────────────────────────────── */
class Validator {
  static user(data, isEdit) {
    const errors = {};
    if (!data.username.trim()) {
      errors.username = 'Username is required';
    } else if (!/^[a-zA-Z0-9_]{3,30}$/.test(data.username.trim())) {
      errors.username = 'Username: 3–30 characters, letters, digits and underscore only';
    }
    if (!isEdit && !data.password) {
      errors.password = 'Password is required';
    } else if (data.password && data.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
      errors.email = 'Invalid email format';
    }
    return errors;
  }
}

/* ─── UserModal ────────────────────────────────────────────────────────────── */
class UserModal {
  #api;
  #onSaved;
  #editingId = null;

  #overlay   = document.getElementById('modal-overlay');
  #title     = document.getElementById('modal-title');
  #form      = document.getElementById('user-form');
  #submitBtn = document.getElementById('modal-submit');
  #errorEl   = document.getElementById('modal-error');

  constructor(api, onSaved) {
    this.#api     = api;
    this.#onSaved = onSaved;
    this.#bindEvents();
  }

  openAdd() {
    this.#editingId = null;
    this.#title.textContent = 'Add user';
    this.#form.reset();
    this.#clearErrors();
    this.#setError('');
    document.getElementById('pw-required-marker').style.display = '';
    document.getElementById('field-password').required = true;
    document.getElementById('field-is-active').checked = true;
    document.getElementById('field-is-admin').checked  = false;
    this.#updatePwStrength('');
    this.#open();
  }

  openEdit(user) {
    this.#editingId = user.id;
    this.#title.textContent = 'Edit user';
    this.#form.reset();
    this.#clearErrors();
    this.#setError('');

    document.getElementById('field-username').value    = user.username ?? '';
    document.getElementById('field-email').value       = user.email ?? '';
    document.getElementById('field-first-name').value  = user.first_name ?? '';
    document.getElementById('field-last-name').value   = user.last_name ?? '';
    document.getElementById('field-is-admin').checked  = !!user.is_admin;
    document.getElementById('field-is-active').checked = !!user.is_active;
    document.getElementById('field-password').value    = '';
    document.getElementById('field-password').required = false;
    document.getElementById('pw-required-marker').style.display = 'none';
    this.#updatePwStrength('');
    this.#open();
  }

  close() { this.#overlay.classList.remove('open'); }

  #open() {
    this.#overlay.classList.add('open');
    document.getElementById('field-username').focus();
  }

  #setError(msg) {
    this.#errorEl.textContent = msg;
    this.#errorEl.style.display = msg ? 'block' : 'none';
  }

  #clearErrors() {
    ['username', 'password', 'email'].forEach(f => {
      const el    = document.getElementById(`ferr-${f}`);
      const input = document.getElementById(`field-${f}`);
      if (el)    { el.textContent = ''; el.classList.remove('visible'); }
      if (input) { input.classList.remove('invalid'); }
    });
  }

  #setFieldError(field, msg) {
    const el    = document.getElementById(`ferr-${field}`);
    const input = document.getElementById(`field-${field}`);
    if (!el) return;
    el.textContent = msg ? `⚠ ${msg}` : '';
    el.classList.toggle('visible', !!msg);
    if (input) input.classList.toggle('invalid', !!msg);
  }

  #updatePwStrength(pw) {
    const bar  = document.getElementById('pw-bar');
    const fill = document.getElementById('pw-fill');
    const hint = document.getElementById('pw-hint');

    if (!pw) {
      bar.classList.remove('visible');
      hint.classList.remove('visible');
      return;
    }

    bar.classList.add('visible');
    hint.classList.add('visible');

    let score = 0;
    if (pw.length >= 6)          score++;
    if (pw.length >= 10)         score++;
    if (/[A-Z]/.test(pw))        score++;
    if (/[0-9]/.test(pw))        score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;

    const levels = [
      { label: 'Very weak',  color: '#f55', pct: '15%'  },
      { label: 'Weak',       color: '#f84', pct: '30%'  },
      { label: 'Fair',       color: '#fa4', pct: '55%'  },
      { label: 'Good',       color: '#8c4', pct: '75%'  },
      { label: 'Strong',     color: '#4d4', pct: '100%' },
    ];
    const lvl = levels[Math.min(score, 4)];
    fill.style.width      = lvl.pct;
    fill.style.background = lvl.color;
    hint.textContent      = lvl.label;
    hint.style.color      = lvl.color;
  }

  #bindEvents() {
    document.getElementById('btn-close-modal').addEventListener('click',  () => this.close());
    document.getElementById('btn-cancel-modal').addEventListener('click', () => this.close());
    this.#overlay.addEventListener('click', e => { if (e.target === this.#overlay) this.close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') this.close(); });

    document.getElementById('field-password').addEventListener('input', e => {
      this.#updatePwStrength(e.target.value);
      this.#setFieldError('password', '');
    });
    document.getElementById('field-username').addEventListener('input', () => this.#setFieldError('username', ''));
    document.getElementById('field-email').addEventListener('input',    () => this.#setFieldError('email', ''));

    this.#form.addEventListener('submit', e => this.#onSubmit(e));
  }

  async #onSubmit(e) {
    e.preventDefault();
    this.#clearErrors();
    this.#setError('');

    const data = {
      username:   document.getElementById('field-username').value.trim(),
      email:      document.getElementById('field-email').value.trim(),
      first_name: document.getElementById('field-first-name').value.trim(),
      last_name:  document.getElementById('field-last-name').value.trim(),
      password:   document.getElementById('field-password').value,
      is_admin:   document.getElementById('field-is-admin').checked  ? 1 : 0,
      is_active:  document.getElementById('field-is-active').checked ? 1 : 0,
    };

    const errors = Validator.user(data, !!this.#editingId);
    if (Object.keys(errors).length) {
      Object.entries(errors).forEach(([f, msg]) => this.#setFieldError(f, msg));
      return;
    }

    const payload = { username: data.username, is_admin: data.is_admin, is_active: data.is_active };
    if (data.email)      payload.email      = data.email;
    if (data.first_name) payload.first_name = data.first_name;
    if (data.last_name)  payload.last_name  = data.last_name;
    if (data.password)   payload.password   = data.password;

    this.#submitBtn.classList.add('loading');
    this.#submitBtn.disabled = true;

    try {
      if (this.#editingId) {
        await this.#api.updateUser(this.#editingId, payload);
        Toast.show('User updated');
      } else {
        await this.#api.createUser(payload);
        Toast.show('User added');
      }
      this.close();
      this.#onSaved();
    } catch (err) {
      this.#setError(err.message);
    } finally {
      this.#submitBtn.classList.remove('loading');
      this.#submitBtn.disabled = false;
    }
  }
}

/* ─── UserTable ────────────────────────────────────────────────────────────── */
class UserTable {
  #api;
  #onAction;
  #tbody   = document.getElementById('users-tbody');
  #statBar = document.getElementById('stats-bar');

  constructor(api, onAction) {
    this.#api      = api;
    this.#onAction = onAction;
  }

  render(users, currentUserId, isAdmin) {
    document.getElementById('stat-total').textContent  = users.length;
    document.getElementById('stat-active').textContent = users.filter(u => u.is_active).length;
    document.getElementById('stat-admins').textContent = users.filter(u => u.is_admin).length;
    this.#statBar.style.display = users.length ? 'flex' : 'none';

    if (!users.length) {
      this.#tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state">No users found</div></td></tr>';
      return;
    }

    this.#tbody.innerHTML = users.map(u => this.#row(u, currentUserId, isAdmin)).join('');
  }

  #row(u, currentUserId, isAdmin) {
    const isSelf = u.id === currentUserId;
    const self   = isSelf ? 'disabled title="Cannot modify your own account"' : '';

    const actions = isAdmin
      ? `<div class="actions">
          <button class="btn btn-outline btn-sm" data-action="edit"   data-id="${u.id}">Edit</button>
          <button class="btn btn-ghost   btn-sm" data-action="toggle" data-id="${u.id}" ${self}>
            ${u.is_active ? 'Deactivate' : 'Activate'}
          </button>
          <button class="btn btn-danger  btn-sm" data-action="delete" data-id="${u.id}" ${self}>Delete</button>
        </div>`
      : '<span class="col-muted">—</span>';

    return `<tr data-id="${u.id}">
      <td><a href="/profile/${u.id}" class="user-link">${this.#esc(u.username)}</a></td>
      <td>${u.email      ? this.#esc(u.email)      : '<span class="col-muted">—</span>'}</td>
      <td>${u.first_name ? this.#esc(u.first_name) : '<span class="col-muted">—</span>'}</td>
      <td>${u.last_name  ? this.#esc(u.last_name)  : '<span class="col-muted">—</span>'}</td>
      <td>${u.is_admin
        ? '<span class="badge badge-blue">Admin</span>'
        : '<span class="badge badge-gray">User</span>'}
      </td>
      <td>${u.is_active
        ? '<span class="badge badge-green">Active</span>'
        : '<span class="badge badge-red">Inactive</span>'}
      </td>
      <td>${actions}</td>
    </tr>`;
  }

  #esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
}

/* ─── App ──────────────────────────────────────────────────────────────────── */
class App {
  #api           = new ApiClient();
  #allUsers      = [];
  #currentUserId = parseInt(document.body.dataset.userId || '0', 10);
  #isAdmin       = document.body.dataset.isAdmin === '1';
  #searchTimeout = null;

  #table;
  #modal;

  constructor() {
    this.#table = new UserTable(this.#api, action => this.#handleTableAction(action));
    this.#modal = new UserModal(this.#api, () => this.#loadUsers(document.getElementById('search-input').value.trim()));

    if (!this.#isAdmin) {
      const addBtn = document.getElementById('btn-add-user');
      if (addBtn) addBtn.style.display = 'none';
    }

    this.#bindEvents();
    this.#loadUsers();
  }

  async #loadUsers(search = '') {
    try {
      this.#allUsers = await this.#api.getUsers(search) ?? [];
      this.#table.render(this.#allUsers, this.#currentUserId, this.#isAdmin);
    } catch (err) {
      Toast.show(err.message, 'error');
    }
  }

  #bindEvents() {
    document.getElementById('btn-add-user').addEventListener('click', () => this.#modal.openAdd());

    document.getElementById('search-input').addEventListener('input', e => {
      clearTimeout(this.#searchTimeout);
      this.#searchTimeout = setTimeout(() => this.#loadUsers(e.target.value.trim()), 300);
    });

    document.getElementById('users-tbody').addEventListener('click', e => {
      const btn = e.target.closest('button[data-action]');
      if (!btn || btn.disabled) return;
      const id     = parseInt(btn.dataset.id, 10);
      const action = btn.dataset.action;
      this.#handleTableAction({ action, id });
    });
  }

  async #handleTableAction({ action, id }) {
    const user = this.#allUsers.find(u => u.id === id);
    if (!user && action !== 'delete') return;

    if (action === 'edit') {
      this.#modal.openEdit(user);
      return;
    }

    if (action === 'toggle') {
      const label = user.is_active ? 'Deactivate' : 'Activate';
      const ok = await ConfirmDialog.show({
        title:   `${label} user`,
        text:    `Are you sure you want to ${label.toLowerCase()} account "${user.username}"?`,
        okLabel: label,
      });
      if (!ok) return;
      try {
        await this.#api.toggleActive(id);
        Toast.show(`Account "${user.username}" ${user.is_active ? 'deactivated' : 'activated'}`);
        this.#loadUsers(document.getElementById('search-input').value.trim());
      } catch (err) {
        Toast.show(err.message, 'error');
      }
      return;
    }

    if (action === 'delete') {
      const ok = await ConfirmDialog.show({
        title:   'Delete user',
        text:    `Are you sure you want to permanently delete account "${user?.username}"? This cannot be undone.`,
        okLabel: 'Delete',
      });
      if (!ok) return;
      try {
        await this.#api.deleteUser(id);
        Toast.show(`User "${user?.username}" deleted`);
        this.#loadUsers(document.getElementById('search-input').value.trim());
      } catch (err) {
        Toast.show(err.message, 'error');
      }
    }
  }
}

new App();
