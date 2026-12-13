import { isStoreSuspended, isUserSuspended, readAccounts, registerStore } from "./store-registry.js";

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
    const account = [...Object.values(DEMO_ACCOUNTS), ...readAccounts()].find((item) => item.username === saved?.username);
    if (!account || saved.role !== account.role) return null;
    if (isUserSuspended(account.username)
      || (account.role === "store_owner" && isStoreSuspended(account.storeId))) return null;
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
  const account = [...Object.values(DEMO_ACCOUNTS), ...readAccounts()].find((item) => item.username === normalizedUsername);
  if (!account) return { ok: false, message: "The username or password is incorrect." };
  if (account.password !== password) return { ok: false, message: "The username or password is incorrect." };
  if (account.role !== role) return { ok: false, message: "The selected role does not match this account." };
  if (isUserSuspended(account.username)) return { ok: false, message: "This account is currently suspended." };
  if (account.role === "store_owner" && isStoreSuspended(account.storeId)) {
    return { ok: false, message: "This store is currently suspended." };
  }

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
      <div class="auth-dialog-shell">
      <div id="loginView">
      <form id="authForm" novalidate>
        <header class="auth-dialog-header">
          <div>
            <span class="auth-eyebrow">Frontend demo authentication</span>
            <h2 id="authDialogTitle">Sign in to Nova</h2>
          </div>
          <button class="auth-close" type="button" id="authClose" aria-label="Close login">×</button>
        </header>
        <fieldset class="auth-role-field">
          <legend>Account type</legend>
          <label><input type="radio" name="role" value="superadmin"> Super Admin</label>
          <label><input type="radio" name="role" value="store_owner"> Store Owner</label>
        </fieldset>
        <label>Username
          <input id="authUsername" name="username" type="text" autocomplete="username" required>
        </label>
        <label>Password
          <span class="auth-password-wrap">
            <input id="authPassword" name="password" type="password" autocomplete="current-password" required>
            <button type="button" id="authPasswordToggle" aria-label="Show password" aria-pressed="false">Show</button>
          </span>
        </label>
        <p class="auth-error" id="authError" role="alert" hidden></p>
        <button class="button button-primary auth-submit" type="submit">Login</button>
        <button class="auth-switch" id="showRegistration" type="button">Create Account</button>
      </form>
      </div>
      <div id="registrationView" hidden>
      <form id="registrationForm" novalidate>
        <header class="auth-dialog-header">
          <div><span class="auth-eyebrow">Store Owner registration</span><h2>Create your Nova account</h2></div>
          <button class="auth-close" type="button" id="authCloseRegistration" aria-label="Close registration">×</button>
        </header>
        <label>Full name<input name="fullName" type="text" autocomplete="name" required></label>
        <label>Store name<input name="storeName" type="text" autocomplete="organization" required></label>
        <label>Email<input name="email" type="email" autocomplete="email" required></label>
        <label>Username<input name="username" type="text" autocomplete="username" required></label>
        <label>Password<input name="password" type="password" autocomplete="new-password" minlength="8" required></label>
        <label>Confirm password<input name="confirmPassword" type="password" autocomplete="new-password" required></label>
        <p class="auth-error" id="registrationError" role="alert" hidden></p>
        <button class="button button-primary auth-submit" type="submit">Create Store Account</button>
        <button class="auth-switch" id="showLogin" type="button">Back to Login</button>
      </form>
      </div>
      </div>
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
  const loginView = document.querySelector("#loginView");
  const registrationView = document.querySelector("#registrationView");
  const registrationForm = document.querySelector("#registrationForm");
  const registrationError = document.querySelector("#registrationError");
  let lastTrigger = null;

  function openDialog(trigger) {
    lastTrigger = trigger;
    form.reset();
    registrationForm.reset();
    error.hidden = true;
    registrationError.hidden = true;
    loginView.hidden = false;
    registrationView.hidden = true;
    if (trigger?.dataset.createAccount !== undefined) {
      loginView.hidden = true;
      registrationView.hidden = false;
    }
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
  document.querySelector("#authCloseRegistration").addEventListener("click", closeDialog);
  document.querySelector("#showRegistration").addEventListener("click", () => {
    loginView.hidden = true;
    registrationView.hidden = false;
    registrationForm.elements.namedItem("fullName").focus();
  });
  document.querySelector("#showLogin").addEventListener("click", () => {
    registrationView.hidden = true;
    loginView.hidden = false;
    document.querySelector("#authUsername").focus();
  });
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

  registrationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(registrationForm));
    if (!values.fullName?.trim() || !values.storeName?.trim() || !values.email?.trim()
      || !values.username?.trim() || !values.password) {
      registrationError.textContent = "Complete every registration field.";
      registrationError.hidden = false;
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      registrationError.textContent = "Enter a valid email address.";
      registrationError.hidden = false;
      return;
    }
    if (values.password.length < 8) {
      registrationError.textContent = "Password must be at least 8 characters.";
      registrationError.hidden = false;
      return;
    }
    if (values.password !== values.confirmPassword) {
      registrationError.textContent = "Password and confirmation do not match.";
      registrationError.hidden = false;
      return;
    }
    try {
      const result = registerStore(values);
      const session = {
        username: result.account.username,
        role: "store_owner",
        displayName: result.account.displayName,
        storeId: result.account.storeId
      };
      window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
      window.location.assign("dashboard.html#onboarding");
    } catch (error) {
      registrationError.textContent = error.message;
      registrationError.hidden = false;
    }
  });
}
