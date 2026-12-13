export const DEMO_SESSION_KEY = "nova-demo-session-v1";

export const DEMO_ACCOUNTS = Object.freeze({
  superadmin: Object.freeze({
    username: "superadmin",
    password: "NovaAdmin2026!",
    role: "superadmin",
    displayName: "Nova Super Admin",
    storeId: null
  }),
  storeowner: Object.freeze({
    username: "storeowner",
    password: "StoreOwner2026!",
    role: "store_owner",
    displayName: "Alex Morgan",
    storeId: "store_studio_sol"
  })
});

export function getCurrentSession() {
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    const account = Object.values(DEMO_ACCOUNTS).find((item) => item.username === saved?.username);
    if (!account || saved.role !== account.role) return null;
    return {
      username: account.username,
      role: account.role,
      displayName: account.displayName,
      storeId: account.storeId
    };
  } catch {
    return null;
  }
}

export function authenticate(username, password, role) {
  const normalizedUsername = String(username).trim();
  const account = Object.values(DEMO_ACCOUNTS).find((item) => item.username === normalizedUsername);
  if (!account) return { ok: false, message: "The username or password is incorrect." };
  if (account.password !== password) return { ok: false, message: "The username or password is incorrect." };
  if (account.role !== role) return { ok: false, message: "The selected role does not match this account." };

  const session = {
    username: account.username,
    role: account.role,
    displayName: account.displayName,
    storeId: account.storeId
  };
  try {
    window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
  } catch {
    return { ok: false, message: "This browser could not create a demo session." };
  }
  return { ok: true, session };
}

export function logout() {
  window.localStorage.removeItem(DEMO_SESSION_KEY);
  window.location.replace("index.html");
}

export function requireRole(requiredRoles) {
  const allowed = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
  const session = getCurrentSession();
  if (!session) {
    window.location.replace("index.html");
    return null;
  }
  if (!allowed.includes(session.role)) {
    window.location.replace(session.role === "superadmin" ? "super-admin.html" : "dashboard.html");
    return null;
  }
  return session;
}

function loginModalMarkup() {
  return `
    <dialog class="auth-dialog" id="authDialog" aria-labelledby="authDialogTitle">
      <form class="auth-dialog-shell" id="authForm" novalidate>
        <header class="auth-dialog-header">
          <div>
            <span class="auth-eyebrow">Frontend demo authentication</span>
            <h2 id="authDialogTitle">Sign in to Nova</h2>
          </div>
          <button class="auth-close" type="button" id="authClose" aria-label="Close login">×</button>
        </header>
        <label>Username
          <input id="authUsername" name="username" type="text" autocomplete="username" required>
        </label>
        <label>Password
          <span class="auth-password-wrap">
            <input id="authPassword" name="password" type="password" autocomplete="current-password" required>
            <button type="button" id="authPasswordToggle" aria-label="Show password" aria-pressed="false">Show</button>
          </span>
        </label>
        <fieldset class="auth-role-field">
          <legend>Role</legend>
          <label><input type="radio" name="role" value="superadmin"> Super Admin</label>
          <label><input type="radio" name="role" value="store_owner"> Store Owner</label>
        </fieldset>
        <p class="auth-error" id="authError" role="alert" hidden></p>
        <button class="button button-primary auth-submit" type="submit">Login</button>
      </form>
    </dialog>`;
}

export function initLoginModal() {
  if (document.querySelector("#authDialog")) return;
  document.body.insertAdjacentHTML("beforeend", loginModalMarkup());

  const dialog = document.querySelector("#authDialog");
  const form = document.querySelector("#authForm");
  const closeButton = document.querySelector("#authClose");
  const password = document.querySelector("#authPassword");
  const passwordToggle = document.querySelector("#authPasswordToggle");
  const error = document.querySelector("#authError");
  let lastTrigger = null;

  function openDialog(trigger) {
    lastTrigger = trigger;
    form.reset();
    error.hidden = true;
    dialog.showModal();
    window.setTimeout(() => document.querySelector("#authUsername").focus(), 0);
  }

  function closeDialog() {
    dialog.close();
    if (lastTrigger) lastTrigger.focus();
  }

  document.querySelectorAll("[data-login-open]").forEach((trigger) => {
    trigger.addEventListener("click", () => openDialog(trigger));
  });

  closeButton.addEventListener("click", closeDialog);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDialog();
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });

  passwordToggle.addEventListener("click", () => {
    const isVisible = password.type === "text";
    password.type = isVisible ? "password" : "text";
    passwordToggle.textContent = isVisible ? "Show" : "Hide";
    passwordToggle.setAttribute("aria-label", isVisible ? "Show password" : "Hide password");
    passwordToggle.setAttribute("aria-pressed", String(!isVisible));
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const username = document.querySelector("#authUsername").value;
    const passwordValue = password.value;
    const role = form.querySelector('input[name="role"]:checked')?.value;
    if (!username.trim() || !passwordValue || !role) {
      error.textContent = "Enter your username, password, and role.";
      error.hidden = false;
      return;
    }
    const result = authenticate(username, passwordValue, role);
    if (!result.ok) {
      error.textContent = result.message;
      error.hidden = false;
      return;
    }
    window.location.assign(result.session.role === "superadmin" ? "super-admin.html" : "dashboard.html");
  });
}
