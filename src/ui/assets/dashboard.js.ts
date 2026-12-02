export const DASHBOARD_JS = `
const state = {
  activeView: 'sessions',
  overview: null,
  sessions: [],
  selectedSessionId: null,
  includeInactive: false,
  searchQuery: '',
  tunnel: null,
  tunnelPollTimer: null,
  revealBuilderKey: false,
};

const VIEW_TITLES = {
  sessions: 'Sessions & Timeline',
  'key-builder': 'API Key Builder',
  tunnel: 'Cloudflared Tunnel (Optional)',
  guide: 'Quick Setup Guide',
};

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatNumber(n) {
  return new Intl.NumberFormat('en-US').format(n || 0);
}

function formatDate(ms) {
  if (!ms) return '-';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(ms));
}

function getSessionDisplayName(session) {
  return session.sessionLabel || ('Session ' + session.id.slice(0, 8));
}

function showToast(message) {
  const region = document.getElementById('toast-region');
  const announcer = document.getElementById('aria-announcer');
  const toast = document.createElement('div');
  toast.className = 'toast-item';
  toast.setAttribute('popover', 'manual');

  const span = document.createElement('span');
  span.textContent = message;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'Close';
  closeBtn.addEventListener('click', () => toast.remove());

  toast.append(span, closeBtn);
  region.appendChild(toast);

  if (typeof toast.showPopover === 'function') {
    try { toast.showPopover(); } catch {}
  } else {
    toast.classList.add(':popover-open');
  }

  if (typeof document.ariaNotify === 'function') {
    document.ariaNotify(message);
  } else {
    announcer.textContent = message;
  }

  setTimeout(() => {
    if (!toast.matches(':focus-within')) {
      toast.remove();
    }
  }, 4000);
}

// View Navigation
function switchView(viewName) {
  state.activeView = viewName;
  document.getElementById('active-view-title').textContent = VIEW_TITLES[viewName] || 'Dashboard';

  document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
    btn.setAttribute('aria-current', btn.getAttribute('data-view') === viewName ? 'page' : 'false');
  });

  document.querySelectorAll('[data-view-panel]').forEach((panel) => {
    panel.hidden = panel.getAttribute('data-view-panel') !== viewName;
  });

  if (viewName === 'tunnel') {
    loadTunnelStatus();
  }
}

// Fallback light-dismiss for browsers without closedBy
if (!('closedBy' in HTMLDialogElement.prototype)) {
  for (const dlg of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dlg.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    dlg.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e); });
    dlg.addEventListener('pointerup', (e) => { if (pressedOutside && isOutside(e)) dlg.close(); });
  }
}

// Theme management (3-state in side panel footer)
const themeSelect = document.getElementById('theme-select');
const metaScheme = document.querySelector('meta[name="color-scheme"]');
try {
  const saved = localStorage.getItem('color-scheme');
  themeSelect.value = saved === 'light' || saved === 'dark' ? saved : 'light dark';
} catch {}

themeSelect.addEventListener('change', () => {
  const val = themeSelect.value;
  metaScheme.content = val;
  try {
    if (val === 'light dark') {
      localStorage.removeItem('color-scheme');
    } else {
      localStorage.setItem('color-scheme', val);
    }
  } catch {}
});

async function loadDashboard() {
  const refreshBtn = document.getElementById('refresh-btn');
  refreshBtn.disabled = true;
  refreshBtn.textContent = 'Loading...';
  try {
    const [ovRes, sessRes] = await Promise.all([
      fetch('/api/overview'),
      fetch('/api/sessions'),
    ]);
    if (!ovRes.ok || !sessRes.ok) {
      throw new Error('Failed to load dashboard data');
    }
    state.overview = await ovRes.json();
    const sessData = await sessRes.json();
    state.sessions = sessData.sessions || [];
    if (!state.selectedSessionId && state.sessions.length > 0) {
      state.selectedSessionId = state.sessions[0].id;
    }
    renderOverview();
    renderSessionList();
    if (state.selectedSessionId) {
      await loadMessages(state.selectedSessionId);
    } else {
      updateSelectedSessionStats(null);
    }
  } catch {
    const badge = document.getElementById('status-badge');
    badge.textContent = 'Offline';
    badge.className = 'badge badge-warn';
    showToast('Unable to connect to the dashboard server.');
  } finally {
    refreshBtn.disabled = false;
    refreshBtn.textContent = 'Refresh';
  }
}

function updateSelectedSessionStats(session) {
  const msgEl = document.getElementById('stat-messages');
  const msgSubEl = document.getElementById('stat-messages-sub');
  const tokEl = document.getElementById('stat-tokens');
  const tokSubEl = document.getElementById('stat-tokens-sub');

  if (!session) {
    msgEl.textContent = '0';
    msgSubEl.textContent = 'No session selected';
    tokEl.textContent = '0';
    tokSubEl.textContent = 'No session selected';
    return;
  }

  const name = getSessionDisplayName(session);
  msgEl.textContent = formatNumber(session.activeCount);
  msgSubEl.textContent = 'Active in ' + name;
  tokEl.textContent = formatNumber(session.activeTokens);
  tokSubEl.textContent = formatNumber(session.inactiveCount) + ' swiped archived';
}

function renderOverview() {
  const ov = state.overview;
  if (!ov) return;

  const statusBadge = document.getElementById('status-badge');
  statusBadge.textContent = 'Online';
  statusBadge.className = 'badge badge-ok';

  const envBadge = document.getElementById('env-badge');
  envBadge.textContent = ov.environment === 'dev' ? 'DEV MODE' : 'PRODUCTION';
  envBadge.className = ov.environment === 'dev' ? 'badge badge-warn' : 'badge';

  document.getElementById('seed-demo-btn').hidden = ov.environment !== 'dev';
  document.getElementById('proxy-url-text').textContent = window.location.origin + '/v1/chat/completions';
  document.getElementById('max-ctx-guide').textContent = formatNumber(ov.modelMaxContext);

  document.getElementById('stat-sessions').textContent = formatNumber(ov.totalSessions);
  document.getElementById('stat-upstream').textContent = ov.upstreamBaseUrl;
}

function renderSessionList() {
  const listEl = document.getElementById('session-list');
  const maxCtx = state.overview?.modelMaxContext || 1000000;
  const q = state.searchQuery.trim().toLowerCase();
  const filtered = state.sessions.filter(
    (s) =>
      !q ||
      s.id.toLowerCase().includes(q) ||
      (s.sessionLabel && s.sessionLabel.toLowerCase().includes(q)) ||
      s.namespacePrefix.toLowerCase().includes(q)
  );

  document.getElementById('session-count-label').textContent =
    filtered.length + (filtered.length === 1 ? ' session' : ' sessions');

  if (filtered.length === 0) {
    listEl.innerHTML = '<div class="empty-state">No matching sessions found.</div>';
    return;
  }

  listEl.innerHTML = filtered
    .map((s) => {
      const pct = Math.min(100, Math.round((s.activeTokens / maxCtx) * 100));
      const isCurrent = s.id === state.selectedSessionId;
      const displayName = getSessionDisplayName(s);
      return \`
        <button type="button" class="session-item" data-session-id="\${escapeHtml(s.id)}" aria-current="\${isCurrent ? 'true' : 'false'}">
          <div class="session-title-row">
            <span class="session-name">\${escapeHtml(displayName)}</span>
            <span class="session-id-tag">#\${escapeHtml(s.id.slice(0, 6))} · \${pct}%</span>
          </div>
          <progress value="\${s.activeTokens}" max="\${maxCtx}"></progress>
          <div class="session-meta">
            <span>\${formatNumber(s.activeCount)} msgs · ~\${formatNumber(s.activeTokens)} tok</span>
            <span>\${formatDate(s.updatedAt)}</span>
          </div>
        </button>
      \`;
    })
    .join('');

  listEl.querySelectorAll('.session-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedSessionId = btn.getAttribute('data-session-id');
      renderSessionList();
      loadMessages(state.selectedSessionId);
    });
  });
}

async function loadMessages(sessionId) {
  const session = state.sessions.find((s) => s.id === sessionId) || null;
  updateSelectedSessionStats(session);

  const res = await fetch(\`/api/sessions/\${encodeURIComponent(sessionId)}/messages?includeInactive=\${state.includeInactive}\`);
  if (!res.ok) {
    state.selectedSessionId = null;
    updateSelectedSessionStats(null);
    document.getElementById('timeline-view').hidden = true;
    document.getElementById('timeline-empty').hidden = false;
    return;
  }
  const data = await res.json();
  const messages = data.messages || [];

  document.getElementById('timeline-empty').hidden = true;
  document.getElementById('timeline-view').hidden = false;
  document.getElementById('active-session-title').textContent = session
    ? \`\${getSessionDisplayName(session)} (#\${sessionId.slice(0, 6)})\`
    : 'Session ' + sessionId.slice(0, 8);
  document.getElementById('active-session-meta').textContent = session
    ? \`\${formatNumber(session.activeCount)} active · \${formatNumber(session.inactiveCount)} swiped · Eviction index: \${session.evictionStartIndex}\`
    : '';

  document.getElementById('export-md-link').href = \`/api/sessions/\${encodeURIComponent(sessionId)}/export?format=md\`;
  document.getElementById('export-json-link').href = \`/api/sessions/\${encodeURIComponent(sessionId)}/export?format=json\`;

  const container = document.getElementById('messages-container');
  if (messages.length === 0) {
    container.innerHTML = '<div class="empty-state">No messages in this session yet.</div>';
    return;
  }

  let runningTokens = 0;
  let cutoffIndex = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].isActive) {
      runningTokens += messages[i].estimatedTokens;
      if (runningTokens > 128000 && cutoffIndex === -1) {
        cutoffIndex = i;
      }
    }
  }

  const htmlParts = [];
  messages.forEach((m, idx) => {
    if (idx === cutoffIndex) {
      htmlParts.push('<div class="cutoff-banner">~128k JanitorAI Cutoff — Messages above this line are still preserved &amp; sent by Shadow Proxy</div>');
    }
    const roleLabel = m.role === 'user' ? 'User' : 'Assistant';
    const roleBadgeClass = m.role === 'user' ? 'badge-user' : 'badge-assistant';
    const statusBadge = m.isActive ? '' : '<span class="badge">Swiped / Archived</span>';
    const restoreBtn = m.isActive
      ? ''
      : \`<button type="button" class="restore-msg-btn" data-msg-id="\${m.id}">Restore Version</button>\`;

    htmlParts.push(\`
      <article class="msg \${escapeHtml(m.role)} \${m.isActive ? '' : 'inactive'}">
        <div class="msg-head">
          <div style="display:flex; align-items:center; gap:0.45rem; flex-wrap:wrap;">
            <span class="badge \${roleBadgeClass}">\${roleLabel}</span>
            <strong>#\${m.seqIndex + 1}</strong>
            <span>(~\${formatNumber(m.estimatedTokens)} tok)</span>
            \${statusBadge}
          </div>
          <div>\${restoreBtn}</div>
        </div>
        <div class="msg-body">\${escapeHtml(m.content)}</div>
      </article>
    \`);
  });

  container.innerHTML = htmlParts.join('');
  container.querySelectorAll('.restore-msg-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const msgId = btn.getAttribute('data-msg-id');
      const r = await fetch(\`/api/sessions/\${encodeURIComponent(sessionId)}/restore/\${msgId}\`, {
        method: 'POST',
      });
      if (r.ok) {
        showToast('Message version restored.');
        await loadDashboard();
      }
    });
  });
}

// API Key Builder Panel Logic
function updateKeyBuilderPreview() {
  const label = document.getElementById('session-label-input').value.trim();
  const key = document.getElementById('real-key-input').value.trim();
  const previewEl = document.getElementById('key-builder-preview');

  if (!label && !key) {
    previewEl.textContent = 'api-key-identifier::api-key-provider';
    return;
  }
  const shownKey = state.revealBuilderKey ? (key || '...') : (key ? '••••••••' + key.slice(-4) : '...');
  previewEl.textContent = \`\${label || 'session-name'}::\${shownKey}\`;
}

// Tunnel Panel Logic
async function loadTunnelStatus() {
  try {
    const res = await fetch('/api/tunnel/status');
    if (!res.ok) return;
    state.tunnel = await res.json();
    renderTunnelPanel();
  } catch {}
}

function renderTunnelPanel() {
  const t = state.tunnel;
  if (!t) return;

  const badge = document.getElementById('tunnel-status-badge');
  const startBtn = document.getElementById('tunnel-start-btn');
  const stopBtn = document.getElementById('tunnel-stop-btn');
  const urlBox = document.getElementById('tunnel-url-box');
  const urlText = document.getElementById('tunnel-url-text');
  const unavailableBox = document.getElementById('tunnel-unavailable-msg');

  unavailableBox.hidden = t.available;
  startBtn.disabled = !t.available || t.status === 'running' || t.status === 'starting';
  stopBtn.disabled = !t.available || (t.status !== 'running' && t.status !== 'starting');

  if (!t.available) {
    badge.textContent = 'Not Installed';
    badge.className = 'badge badge-warn';
    urlBox.hidden = true;
    return;
  }

  if (t.status === 'running' && t.proxyEndpointUrl) {
    badge.textContent = 'Running';
    badge.className = 'badge badge-ok';
    urlText.textContent = t.proxyEndpointUrl;
    urlBox.hidden = false;
    stopTunnelPolling();
  } else if (t.status === 'starting') {
    badge.textContent = 'Starting...';
    badge.className = 'badge badge-warn';
    urlBox.hidden = true;
    startTunnelPolling();
  } else if (t.status === 'error') {
    badge.textContent = 'Error';
    badge.className = 'badge badge-warn';
    urlBox.hidden = true;
    stopTunnelPolling();
  } else {
    badge.textContent = 'Stopped';
    badge.className = 'badge';
    urlBox.hidden = true;
    stopTunnelPolling();
  }
}

function startTunnelPolling() {
  if (state.tunnelPollTimer) return;
  state.tunnelPollTimer = setInterval(loadTunnelStatus, 1200);
}

function stopTunnelPolling() {
  if (state.tunnelPollTimer) {
    clearInterval(state.tunnelPollTimer);
    state.tunnelPollTimer = null;
  }
}

// Event Bindings
document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.getAttribute('data-view')));
});

document.getElementById('refresh-btn').addEventListener('click', loadDashboard);
document.getElementById('session-search').addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  renderSessionList();
});
document.getElementById('toggle-inactive').addEventListener('change', (e) => {
  state.includeInactive = e.target.checked;
  if (state.selectedSessionId) loadMessages(state.selectedSessionId);
});
document.getElementById('scroll-latest-btn').addEventListener('click', () => {
  const container = document.getElementById('messages-container');
  container.scrollTop = container.scrollHeight;
});

document.getElementById('copy-proxy-url-btn').addEventListener('click', async () => {
  const url = document.getElementById('proxy-url-text').textContent;
  await navigator.clipboard.writeText(url);
  showToast('Proxy URL copied to clipboard.');
});

document.getElementById('seed-demo-btn').addEventListener('click', async () => {
  const res = await fetch('/api/dev/seed', { method: 'POST' });
  if (res.ok) {
    const data = await res.json();
    state.selectedSessionId = data.seededSessionId;
    switchView('sessions');
    showToast('Demo session created.');
    await loadDashboard();
  }
});

// Delete session dialog
const deleteDialog = document.getElementById('confirm-delete-dialog');
document.getElementById('delete-session-btn').addEventListener('click', () => {
  if (state.selectedSessionId) deleteDialog.showModal();
});
deleteDialog.addEventListener('close', async () => {
  const choice = deleteDialog.returnValue;
  deleteDialog.returnValue = '';
  if (choice === 'delete' && state.selectedSessionId) {
    const res = await fetch(\`/api/sessions/\${encodeURIComponent(state.selectedSessionId)}\`, {
      method: 'DELETE',
    });
    if (res.ok) {
      state.selectedSessionId = null;
      updateSelectedSessionStats(null);
      document.getElementById('timeline-view').hidden = true;
      document.getElementById('timeline-empty').hidden = false;
      showToast('Session deleted.');
      await loadDashboard();
    }
  }
});

// API Key Builder bindings
const keyForm = document.getElementById('key-helper-form');
document.getElementById('session-label-input').addEventListener('input', updateKeyBuilderPreview);
document.getElementById('real-key-input').addEventListener('input', updateKeyBuilderPreview);
document.getElementById('toggle-key-visibility-btn').addEventListener('click', (e) => {
  state.revealBuilderKey = !state.revealBuilderKey;
  e.currentTarget.textContent = state.revealBuilderKey ? 'Hide' : 'Show';
  updateKeyBuilderPreview();
});
keyForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!keyForm.checkValidity()) {
    const firstInvalid = keyForm.querySelector(':invalid');
    if (firstInvalid) firstInvalid.focus();
    return;
  }
  const label = document.getElementById('session-label-input').value.trim();
  const key = document.getElementById('real-key-input').value.trim();
  await navigator.clipboard.writeText(\`\${label}::\${key}\`);
  showToast(\`Copied "\${label}::***" to clipboard!\`);
});

// Tunnel bindings
document.getElementById('tunnel-start-btn').addEventListener('click', async () => {
  const res = await fetch('/api/tunnel/start', { method: 'POST' });
  state.tunnel = await res.json();
  renderTunnelPanel();
  showToast('Starting Cloudflared tunnel...');
});
document.getElementById('tunnel-stop-btn').addEventListener('click', async () => {
  const res = await fetch('/api/tunnel/stop', { method: 'POST' });
  state.tunnel = await res.json();
  renderTunnelPanel();
  showToast('Cloudflared tunnel stopped.');
});
document.getElementById('copy-tunnel-url-btn').addEventListener('click', async () => {
  const url = document.getElementById('tunnel-url-text').textContent;
  await navigator.clipboard.writeText(url);
  showToast('Tunnel Proxy URL copied.');
});

loadDashboard();
loadTunnelStatus();
`
