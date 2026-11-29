/**
 * 🔒 AUTHENTICATION, SESSION PERSISTENCE & LOGOUT ENGINE
 *
 * @format
 */

/**
 * Validates a stored session without blocking first paint.
 * Returns true when the session is still valid and state has been restored.
 *
 * FIX: previously ANY failure here — network error, timeout, malformed
 * response, or a genuine "logged out" — removed the local session and sent
 * the user back to login. That meant a single flaky request on page load
 * was enough to force a fresh login, which is almost certainly the main
 * cause of the "unexpected self-logout" / "frequent login" reports.
 *
 * Now: only a CONFIRMED `isLoggedIn === false` from a successful response
 * clears the session. Anything else (network error, timeout, unconfirmed
 * `isLoggedIn: null` from api/session.js) falls back to trusting the local
 * session — bounded by persistenceDurationMs from config, which was
 * previously declared but never actually used anywhere.
 */
async function checkLoginPersistence() {
  const config = window.APP_CONFIG;
  const storedSession = localStorage.getItem("enterprise_session");

  if (!storedSession) return false;

  let session;
  try {
    session = JSON.parse(storedSession);
  } catch (e) {
    localStorage.removeItem("enterprise_session");
    return false;
  }

  if (!session || !session.user || !session.user.id) {
    localStorage.removeItem("enterprise_session");
    return false;
  }

  // Locally-expired sessions (older than persistenceDurationMs) still
  // require a fresh login even if the server would say they're fine —
  // this is the actual enforcement of that config value.
  const maxAgeMs = config.persistenceDurationMs || 28800000;
  const sessionAgeMs = Date.now() - (session.timestamp || 0);
  if (sessionAgeMs > maxAgeMs) {
    localStorage.removeItem("enterprise_session");
    return false;
  }

  const restoreFromSession = (userData) => {
    state.user = userData;
    state.currentView = "tasks";

    const storedCollapse = localStorage.getItem(
      `collapsed_tasks_${state.user.name}`,
    );
    state.collapsedTasks = storedCollapse ? JSON.parse(storedCollapse) : {};

    const cached = loadCachedTasks();
    if (cached) state.tasks = cached;

    if (typeof renderView === "function") renderView();
    if (typeof refreshTasks === "function") {
      refreshTasks().then(() => {
        if (state.currentView === "tasks" && typeof renderView === "function") {
          renderView();
        }
      });
    }
  };

  try {
    const res = await fetch(`${config.vercelGatewayUrl}/api/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: session.user.id }),
    });
    const result = await res.json().catch(() => null);

    if (result && result.isLoggedIn === true) {
      restoreFromSession(result.user || session.user);
      return true;
    }

    if (result && result.isLoggedIn === false) {
      // Confirmed: the account really was logged out server-side.
      localStorage.removeItem("enterprise_session");
      return false;
    }

    // isLoggedIn is null/undefined (unconfirmed — see api/session.js) or
    // the response wasn't JSON. Don't punish the user for a backend hiccup:
    // trust the still-valid local session and keep going.
    console.warn(
      "Session verification unconfirmed on load — trusting local session.",
    );
    restoreFromSession(session.user);
    return true;
  } catch (e) {
    // Network error/timeout — same reasoning as above.
    console.warn(
      "Session verification request failed on load — trusting local session.",
      e,
    );
    restoreFromSession(session.user);
    return true;
  }
}

function saveSession(userData, token) {
  const sessionPayload = {
    user: userData,
    token: token,
    timestamp: Date.now(),
  };
  localStorage.setItem("enterprise_session", JSON.stringify(sessionPayload));
}

/**
 * 🔄 Periodic session status validator.
 * Paused while the tab is hidden to avoid burning battery/data in the
 * background on mobile — resumes (and fires an immediate check) on return.
 *
 * FIX: this previously force-logged-out the user on ANY falsy isLoggedIn,
 * including transient network errors and (after api/session.js's error
 * path used to return isLoggedIn:false) basically any backend hiccup. That
 * was almost certainly the main source of "unexpected self-logouts" —
 * polling every 10 seconds meant a LOT of surface area for a single flaky
 * request to trigger a false "terminated by administrator" logout.
 *
 * Now: only force logout on a CONFIRMED isLoggedIn === false. Unconfirmed
 * results (null, network errors, non-2xx) increment a failure counter and
 * are otherwise ignored — the user only actually gets logged out if the
 * backend is reachable AND explicitly says so.
 */
let sessionCheckFailureCount = 0;
const MAX_CONSECUTIVE_FAILURES_BEFORE_WARN = 5; // ~5 min at the new interval

async function verifySessionActive() {
  if (document.hidden || !navigator.onLine || !state.user || !state.user.id)
    return;

  try {
    const response = await fetch(
      `${window.APP_CONFIG.vercelGatewayUrl}/api/session`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: state.user.id }),
      },
    );

    const result = await response.json().catch(() => null);

    if (result && result.isLoggedIn === true) {
      sessionCheckFailureCount = 0;
      return;
    }

    if (result && result.isLoggedIn === false) {
      // Confirmed server-side logout — this is the only path that should
      // actually force the user out.
      localStorage.removeItem("enterprise_session");
      alert("Your session has been terminated by an administrator.");
      window.location.reload();
      return;
    }

    // Unconfirmed (isLoggedIn: null, or a non-JSON/error response with a
    // 200). Don't log out — just note it.
    sessionCheckFailureCount++;
    console.warn(
      `Session check unconfirmed (${sessionCheckFailureCount} in a row) — not logging out.`,
    );
  } catch (err) {
    sessionCheckFailureCount++;
    console.warn(
      `Session check heartbeat missed (${sessionCheckFailureCount} in a row):`,
      err,
    );
  }

  // If the backend has been unreachable for a long stretch, surface it
  // quietly rather than silently failing forever — but still don't force a
  // logout, since the user's local session may well still be legitimate.
  if (sessionCheckFailureCount === MAX_CONSECUTIVE_FAILURES_BEFORE_WARN) {
    console.warn(
      "Session verification has failed repeatedly. Working offline from cached session.",
    );
  }
}

// Interval bumped from 10s to 60s: the aggressive 10s poll was the main
// contributor to logout false-positives on flaky networks (more requests =
// more chances for one to fail) and added avoidable load/battery/data use
// for very little benefit — a stale-but-still-valid session for up to a
// minute is a non-issue for this app.
const SESSION_CHECK_INTERVAL_MS = 60000;
let sessionHeartbeatId = setInterval(
  verifySessionActive,
  SESSION_CHECK_INTERVAL_MS,
);

// Pause polling while tab is hidden; do an immediate check on return so a
// termination that happened while backgrounded is caught reasonably soon.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearInterval(sessionHeartbeatId);
  } else {
    verifySessionActive();
    sessionHeartbeatId = setInterval(
      verifySessionActive,
      SESSION_CHECK_INTERVAL_MS,
    );
  }
});

/**
 * 🚪 Handles explicit user logout.
 * Notifies the backend so the server-side login flag is actually cleared
 * (previously this endpoint didn't exist, so the flag stuck at TRUE forever).
 */
async function logout() {
  const config = window.APP_CONFIG;

  if (!config || config.enableLogout === false) return;

  if (state.user && state.user.id) {
    try {
      await fetch(`${config.vercelGatewayUrl}/api/logout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: state.user.id }),
      });
    } catch (err) {
      console.warn("Logout gateway notification skipped:", err);
    }
  }

  localStorage.removeItem("enterprise_session");
  try {
    sessionStorage.removeItem("tasks_cache");
  } catch (e) {
    /* no-op */
  }
  state.user = null;
  state.tasks = [];
  state.currentView = "login";
  renderView();
}

function createLoginComponent() {
  const card = document.createElement("div");
  card.className = "task-card page-card auth-card";

  card.innerHTML = `
      <div class="section-header section-header--center">
            <h2 class="page-title">System Authentication</h2>
            <p class="page-copy">Use your assigned user ID and security PIN to continue.</p>
        </div>
        <div class="form-stack">
            <div class="field-group">
                <label class="field-label" for="login-uid">User ID</label>
                <input class="field-input" type="text" id="login-uid" autocomplete="username" autocapitalize="none" spellcheck="false" />
            </div>
            <div class="field-group">
                <label class="field-label" for="login-pin">Security PIN</label>
                <input class="field-input" type="password" id="login-pin" inputmode="numeric" pattern="[0-9]*" autocomplete="current-password" />
            </div>
            <button id="btn-login" class="action-btn" type="button">Sign In</button>
            <p id="login-err" class="status-text" role="status" aria-live="polite" style="display:none;"></p>
        </div>
    `;

  const loginButton = card.querySelector("#btn-login");
  const userIdInput = card.querySelector("#login-uid");
  const pinInput = card.querySelector("#login-pin");
  const errText = card.querySelector("#login-err");

  loginButton.onclick = async () => {
    const userId = userIdInput.value.trim();
    const pin = pinInput.value.trim();

    errText.style.display = "none";

    if (!userId || !pin) {
      errText.innerText = "User ID and PIN cannot be blank.";
      errText.style.display = "block";
      return;
    }

    try {
      loginButton.disabled = true;
      userIdInput.disabled = true;
      pinInput.disabled = true;
      errText.innerText = "Authenticating securely...";
      errText.style.display = "block";
      errText.style.color = "var(--text-secondary)";

      const response = await fetch(
        `${window.APP_CONFIG.vercelGatewayUrl}/api/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "login", userId, pin }),
        },
      );

      const result = await response.json();

      if (response.ok && result.success) {
        state.user = result.user;
        saveSession(result.user, result.token);
        state.currentView = "tasks";

        const storedCollapse = localStorage.getItem(
          `collapsed_tasks_${state.user.name}`,
        );
        state.collapsedTasks = storedCollapse ? JSON.parse(storedCollapse) : {};

        const cached = loadCachedTasks();
        if (cached) state.tasks = cached;
        renderView();
        refreshTasks().then(() => {
          if (state.currentView === "tasks") renderView();
        });
      } else {
        loginButton.disabled = false;
        userIdInput.disabled = false;
        pinInput.disabled = false;
        errText.innerText =
          result.message || result.error || "Authentication failed.";
        errText.style.color = "var(--warning)";
        errText.style.display = "block";
      }
    } catch (err) {
      loginButton.disabled = false;
      userIdInput.disabled = false;
      pinInput.disabled = false;
      errText.innerText = "Failed to establish a link to the logic gateway.";
      errText.style.color = "var(--warning)";
      errText.style.display = "block";
      console.error(err);
    }
  };

  return card;
}
