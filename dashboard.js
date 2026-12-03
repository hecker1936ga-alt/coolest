function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderDashboard(config) {
  const safeName = escapeHtml(config.name || 'AFK Bot');
  const safeIp = escapeHtml(config.server?.ip || '');
  const safePort = escapeHtml(config.server?.port ?? 25565);

  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${safeName} — Control Panel</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      :root {
        --bg: #0f172a;
        --panel: #1e293b;
        --panel-dark: #0b1220;
        --border: #334155;
        --text: #f8fafc;
        --muted: #94a3b8;
        --teal: #2dd4bf;
        --teal-soft: rgba(45, 212, 191, 0.14);
        --green: #4ade80;
        --red: #f87171;
        --amber: #fbbf24;
      }
      * { box-sizing: border-box; }
      body {
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        background: var(--bg);
        color: var(--text);
        margin: 0;
        min-height: 100vh;
        padding: 24px 16px 48px;
      }
      .shell {
        max-width: 1120px;
        margin: 0 auto;
      }
      .topbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        margin-bottom: 24px;
        padding: 20px 24px;
        background: var(--panel);
        border: 1px solid var(--border);
        border-radius: 16px;
        box-shadow: 0 0 40px rgba(45, 212, 191, 0.12);
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .brand h1 {
        margin: 0;
        font-size: 22px;
        color: #ccfbf1;
      }
      .brand-sub {
        font-size: 13px;
        color: var(--muted);
        margin-top: 2px;
      }
      .status-dot {
        height: 12px;
        width: 12px;
        border-radius: 50%;
        display: inline-block;
        background-color: currentColor;
        box-shadow: 0 0 10px currentColor;
        flex-shrink: 0;
      }
      .pulse { animation: pulse 2s infinite; }
      @keyframes pulse {
        0% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.5; transform: scale(1.12); }
        100% { opacity: 1; transform: scale(1); }
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;
      }
      .btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 10px 16px;
        border-radius: 8px;
        border: 1px solid var(--border);
        background: var(--bg);
        color: var(--text);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        text-decoration: none;
        transition: transform 0.15s, border-color 0.15s, background 0.15s;
      }
      .btn:hover { transform: translateY(-1px); border-color: var(--teal); }
      .btn:disabled { opacity: 0.55; cursor: not-allowed; transform: none; }
      .btn-primary {
        background: var(--teal);
        color: #0f172a;
        border-color: var(--teal);
        box-shadow: 0 0 16px rgba(45, 212, 191, 0.35);
      }
      .btn-primary:hover { background: #5eead4; }
      .btn-warn {
        border-color: rgba(251, 191, 36, 0.4);
        color: var(--amber);
      }
      .grid {
        display: grid;
        grid-template-columns: 320px 1fr;
        gap: 20px;
        align-items: start;
      }
      @media (max-width: 900px) {
        .grid { grid-template-columns: 1fr; }
      }
      .panel {
        background: var(--panel);
        border: 1px solid var(--border);
        border-radius: 16px;
        padding: 20px;
      }
      .panel-title {
        margin: 0 0 16px;
        font-size: 15px;
        text-transform: uppercase;
        letter-spacing: 0.8px;
        color: #ccfbf1;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .stat-card {
        background: var(--bg);
        padding: 12px 14px;
        margin-bottom: 12px;
        border-radius: 10px;
        border-left: 4px solid var(--teal);
      }
      .stat-card:last-child { margin-bottom: 0; }
      .label {
        font-size: 11px;
        color: var(--muted);
        text-transform: uppercase;
        letter-spacing: 0.8px;
      }
      .value {
        font-size: 16px;
        font-weight: 700;
        color: var(--teal);
        margin-top: 4px;
        word-break: break-word;
      }
      .error-box {
        margin-top: 12px;
        padding: 10px 12px;
        border-radius: 8px;
        background: rgba(248, 113, 113, 0.1);
        border: 1px solid rgba(248, 113, 113, 0.35);
        color: #fecaca;
        font-size: 12px;
        display: none;
        word-break: break-word;
      }
      .tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 18px;
        border-bottom: 1px solid var(--border);
        padding-bottom: 12px;
      }
      .tab-btn {
        padding: 8px 14px;
        border-radius: 8px;
        border: 1px solid transparent;
        background: transparent;
        color: var(--muted);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .tab-btn:hover { color: var(--text); background: rgba(255,255,255,0.04); }
      .tab-btn.active {
        background: var(--teal-soft);
        color: var(--teal);
        border-color: rgba(45, 212, 191, 0.35);
      }
      .tab-pane { display: none; }
      .tab-pane.active { display: block; }
      .form-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      @media (max-width: 640px) {
        .form-grid { grid-template-columns: 1fr; }
      }
      .field { display: flex; flex-direction: column; gap: 6px; }
      .field.full { grid-column: 1 / -1; }
      .field label {
        font-size: 12px;
        font-weight: 600;
        color: #cbd5e1;
      }
      .hint {
        font-size: 11px;
        color: var(--muted);
      }
      input[type="text"],
      input[type="number"],
      input[type="password"],
      select,
      textarea {
        width: 100%;
        padding: 10px 12px;
        border-radius: 8px;
        border: 1px solid var(--border);
        background: var(--bg);
        color: var(--text);
        font-size: 13px;
        font-family: inherit;
        outline: none;
        transition: border-color 0.15s;
      }
      input:focus, select:focus, textarea:focus {
        border-color: var(--teal);
      }
      textarea { min-height: 90px; resize: vertical; }
      .pw-wrap {
        position: relative;
        display: flex;
        align-items: center;
      }
      .pw-wrap input { padding-right: 60px; }
      .pw-toggle {
        position: absolute;
        right: 8px;
        background: var(--panel);
        border: 1px solid var(--border);
        color: var(--muted);
        border-radius: 6px;
        padding: 4px 8px;
        font-size: 11px;
        cursor: pointer;
      }
      .section-box {
        background: var(--panel-dark);
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 14px;
        margin-bottom: 14px;
      }
      .section-box:last-child { margin-bottom: 0; }
      .section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 12px;
      }
      .section-header h3 {
        margin: 0;
        font-size: 14px;
        color: #e2e8f0;
      }
      .switch-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 8px 0;
        border-bottom: 1px solid rgba(51, 65, 85, 0.5);
      }
      .switch-row:last-child { border-bottom: none; padding-bottom: 0; }
      .switch-label { font-size: 13px; color: #e2e8f0; }
      input[type="checkbox"] {
        width: 18px;
        height: 18px;
        accent-color: var(--teal);
        cursor: pointer;
      }
      .save-bar {
        margin-top: 20px;
        padding-top: 16px;
        border-top: 1px solid var(--border);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .toast {
        font-size: 13px;
        font-weight: 600;
        min-height: 20px;
      }
      .toast.ok { color: var(--green); }
      .toast.err { color: var(--red); }
    </style>
  </head>
  <body>
    <div class="shell">
      <div class="topbar">
        <div class="brand">
          <span id="live-indicator" class="status-dot pulse" style="color: #f87171;"></span>
          <div>
            <h1 id="header-bot-name">${safeName}</h1>
            <div class="brand-sub" id="header-target">${safeIp}:${safePort}</div>
          </div>
        </div>
        <div class="actions">
          <button type="button" class="btn" id="btn-reconnect">Reconnect Bot</button>
          <button type="button" class="btn btn-warn" id="btn-toggle-bot">Pause Bot</button>
          <a href="/tutorial" class="btn">Setup Guide</a>
        </div>
      </div>

      <div class="grid">
        <div class="panel" id="status-panel">
          <h2 class="panel-title">Live Bot Status</h2>
          <div class="stat-card">
            <div class="label">Connection</div>
            <div class="value" id="status-text">Connecting...</div>
          </div>
          <div class="stat-card">
            <div class="label">Bot Username</div>
            <div class="value" id="username-text">-</div>
          </div>
          <div class="stat-card">
            <div class="label">Server Address</div>
            <div class="value" id="server-text">${safeIp}:${safePort}</div>
          </div>
          <div class="stat-card">
            <div class="label">Coordinates</div>
            <div class="value" id="coords-text">Waiting...</div>
          </div>
          <div class="stat-card">
            <div class="label">Uptime</div>
            <div class="value" id="uptime-text">0h 0m 0s</div>
          </div>
          <div class="stat-card">
            <div class="label">Reconnect Attempts</div>
            <div class="value" id="attempts-text">0</div>
          </div>
          <div class="error-box" id="last-error-box"></div>
        </div>

        <form class="panel" id="config-form">
          <h2 class="panel-title">
            <span>Bot Configuration</span>
            <span class="hint">Saved to settings.json</span>
          </h2>

          <div class="tabs" role="tablist">
            <button type="button" class="tab-btn active" data-tab="general">General &amp; Server</button>
            <button type="button" class="tab-btn" data-tab="movement">Movement &amp; AFK</button>
            <button type="button" class="tab-btn" data-tab="reconnect">Reconnect &amp; Auth</button>
            <button type="button" class="tab-btn" data-tab="modules">Modules &amp; Chat</button>
            <button type="button" class="tab-btn" data-tab="discord">Discord</button>
          </div>

          <div class="tab-pane active" data-pane="general">
            <div class="section-box">
              <div class="section-header"><h3>Bot Identity &amp; Account</h3></div>
              <div class="form-grid">
                <div class="field">
                  <label for="cfg-name">Bot Display Name</label>
                  <input id="cfg-name" type="text" maxlength="64" required />
                  <span class="hint">Shown in dashboard &amp; Discord webhooks</span>
                </div>
                <div class="field">
                  <label for="cfg-username">Minecraft Username</label>
                  <input id="cfg-username" type="text" maxlength="32" required />
                </div>
                <div class="field">
                  <label for="cfg-auth-type">Account Type</label>
                  <select id="cfg-auth-type">
                    <option value="offline">Offline (Cracked)</option>
                    <option value="microsoft">Microsoft</option>
                  </select>
                </div>
                <div class="field">
                  <label for="cfg-account-pw">Account Password (optional)</label>
                  <div class="pw-wrap">
                    <input id="cfg-account-pw" type="password" />
                    <button type="button" class="pw-toggle" data-toggle-pw="cfg-account-pw">Show</button>
                  </div>
                </div>
              </div>
            </div>

            <div class="section-box">
              <div class="section-header"><h3>Minecraft Server</h3></div>
              <div class="form-grid">
                <div class="field">
                  <label for="cfg-server-ip">Server Address (IP / Hostname)</label>
                  <input id="cfg-server-ip" type="text" placeholder="example.aternos.me" required />
                </div>
                <div class="field">
                  <label for="cfg-server-port">Server Port</label>
                  <input id="cfg-server-port" type="number" min="1" max="65535" required />
                </div>
                <div class="field full">
                  <label for="cfg-server-version">Minecraft Version</label>
                  <input id="cfg-server-version" type="text" placeholder="Recommended: 1.20.4 (leave blank for auto-detect)" />
                </div>
              </div>
            </div>

            <div class="section-box">
              <div class="section-header">
                <h3>Walk to Position on Spawn</h3>
                <input id="cfg-pos-enabled" type="checkbox" aria-label="Enable walk to position" />
              </div>
              <div class="form-grid" style="grid-template-columns: repeat(3, minmax(0, 1fr));">
                <div class="field">
                  <label for="cfg-pos-x">X</label>
                  <input id="cfg-pos-x" type="number" />
                </div>
                <div class="field">
                  <label for="cfg-pos-y">Y</label>
                  <input id="cfg-pos-y" type="number" />
                </div>
                <div class="field">
                  <label for="cfg-pos-z">Z</label>
                  <input id="cfg-pos-z" type="number" />
                </div>
              </div>
            </div>
          </div>

          <div class="tab-pane" data-pane="movement">
            <div class="section-box">
              <div class="section-header"><h3>Simple Anti-AFK</h3></div>
              <div class="switch-row">
                <span class="switch-label">Enable Anti-AFK Jump</span>
                <input id="cfg-antiafk-enabled" type="checkbox" />
              </div>
              <div class="switch-row">
                <span class="switch-label">Hold Sneak</span>
                <input id="cfg-antiafk-sneak" type="checkbox" />
              </div>
            </div>

            <div class="section-box">
              <div class="section-header">
                <h3>Circle Walk</h3>
                <input id="cfg-circle-enabled" type="checkbox" aria-label="Enable circle walk" />
              </div>
              <div class="form-grid">
                <div class="field">
                  <label for="cfg-circle-radius">Radius (blocks)</label>
                  <input id="cfg-circle-radius" type="number" min="1" max="50" />
                </div>
                <div class="field">
                  <label for="cfg-circle-speed">Step Interval (ms)</label>
                  <input id="cfg-circle-speed" type="number" min="500" max="60000" />
                </div>
              </div>
            </div>

            <div class="section-box">
              <div class="section-header"><h3>Random Look &amp; Jump</h3></div>
              <div class="form-grid">
                <div class="field">
                  <label>
                    <input id="cfg-look-enabled" type="checkbox" style="vertical-align: middle; margin-right: 6px;" />
                    Look Around Interval (ms)
                  </label>
                  <input id="cfg-look-interval" type="number" min="500" max="120000" />
                </div>
                <div class="field">
                  <label>
                    <input id="cfg-jump-enabled" type="checkbox" style="vertical-align: middle; margin-right: 6px;" />
                    Random Jump Interval (ms)
                  </label>
                  <input id="cfg-jump-interval" type="number" min="500" max="120000" />
                </div>
              </div>
            </div>
          </div>

          <div class="tab-pane" data-pane="reconnect">
            <div class="section-box">
              <div class="section-header">
                <h3>Auto-Reconnect</h3>
                <input id="cfg-reconnect-enabled" type="checkbox" aria-label="Enable auto reconnect" />
              </div>
              <div class="form-grid">
                <div class="field">
                  <label for="cfg-reconnect-delay">Base Delay (ms)</label>
                  <input id="cfg-reconnect-delay" type="number" min="500" max="300000" />
                </div>
                <div class="field">
                  <label for="cfg-reconnect-max">Max Delay (ms)</label>
                  <input id="cfg-reconnect-max" type="number" min="1000" max="600000" />
                </div>
              </div>
            </div>

            <div class="section-box">
              <div class="section-header">
                <h3>Periodic Leave &amp; Rejoin</h3>
                <input id="cfg-rejoin-enabled" type="checkbox" aria-label="Enable periodic rejoin" />
              </div>
              <div class="form-grid">
                <div class="field">
                  <label for="cfg-rejoin-min">Min Interval (minutes)</label>
                  <input id="cfg-rejoin-min" type="number" min="1" max="1440" />
                </div>
                <div class="field">
                  <label for="cfg-rejoin-max">Max Interval (minutes)</label>
                  <input id="cfg-rejoin-max" type="number" min="1" max="1440" />
                </div>
              </div>
            </div>

            <div class="section-box">
              <div class="section-header">
                <h3>Auto-Auth (/register &amp; /login)</h3>
                <input id="cfg-autoauth-enabled" type="checkbox" aria-label="Enable auto auth" />
              </div>
              <div class="field">
                <label for="cfg-autoauth-pw">Auth Password</label>
                <div class="pw-wrap">
                  <input id="cfg-autoauth-pw" type="password" />
                  <button type="button" class="pw-toggle" data-toggle-pw="cfg-autoauth-pw">Show</button>
                </div>
              </div>
            </div>
          </div>

          <div class="tab-pane" data-pane="modules">
            <div class="section-box">
              <div class="section-header"><h3>Behavior Modules</h3></div>
              <div class="switch-row">
                <span class="switch-label">Avoid Nearby Mobs &amp; Players</span>
                <input id="cfg-mod-avoid" type="checkbox" />
              </div>
              <div class="switch-row">
                <span class="switch-label">Combat Module (Attack Mobs)</span>
                <input id="cfg-combat-attack" type="checkbox" />
              </div>
              <div class="switch-row">
                <span class="switch-label">Auto-Eat Food When Hungry</span>
                <input id="cfg-combat-eat" type="checkbox" />
              </div>
              <div class="switch-row">
                <span class="switch-label">Sleep in Nearby Bed at Night</span>
                <input id="cfg-beds-night" type="checkbox" />
              </div>
              <div class="switch-row">
                <span class="switch-label">Chat Responder (greetings &amp; !tp)</span>
                <input id="cfg-chat-respond" type="checkbox" />
              </div>
            </div>

            <div class="section-box">
              <div class="section-header">
                <h3>Scheduled Chat Messages</h3>
                <input id="cfg-chatmsg-enabled" type="checkbox" aria-label="Enable chat messages" />
              </div>
              <div class="form-grid">
                <div class="field">
                  <label>
                    <input id="cfg-chatmsg-repeat" type="checkbox" style="vertical-align: middle; margin-right: 6px;" />
                    Repeat Messages
                  </label>
                </div>
                <div class="field">
                  <label for="cfg-chatmsg-delay">Repeat Delay (seconds)</label>
                  <input id="cfg-chatmsg-delay" type="number" min="1" max="86400" />
                </div>
                <div class="field full">
                  <label for="cfg-chatmsg-list">Messages (one per line)</label>
                  <textarea id="cfg-chatmsg-list" placeholder="Enter one chat message per line"></textarea>
                </div>
              </div>
            </div>
          </div>

          <div class="tab-pane" data-pane="discord">
            <div class="section-box">
              <div class="section-header">
                <h3>Discord Webhook Notifications</h3>
                <input id="cfg-discord-enabled" type="checkbox" aria-label="Enable Discord notifications" />
              </div>
              <div class="field" style="margin-bottom: 12px;">
                <label for="cfg-discord-url">Webhook URL</label>
                <div class="pw-wrap">
                  <input id="cfg-discord-url" type="password" placeholder="https://discord.com/api/webhooks/..." />
                  <button type="button" class="pw-toggle" data-toggle-pw="cfg-discord-url">Show</button>
                </div>
              </div>
              <div class="switch-row">
                <span class="switch-label">Notify on Connect</span>
                <input id="cfg-discord-connect" type="checkbox" />
              </div>
              <div class="switch-row">
                <span class="switch-label">Notify on Disconnect / Kick</span>
                <input id="cfg-discord-disconnect" type="checkbox" />
              </div>
              <div class="switch-row">
                <span class="switch-label">Forward Chat Events</span>
                <input id="cfg-discord-chat" type="checkbox" />
              </div>
            </div>
          </div>

          <div class="save-bar">
            <div class="toast" id="save-toast"></div>
            <div class="actions">
              <button type="button" class="btn" id="btn-reset-form">Reload</button>
              <button type="button" class="btn" id="btn-save-only">Save Only</button>
              <button type="submit" class="btn btn-primary" id="btn-save-apply">Save &amp; Reconnect Bot</button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <script>
      const el = (id) => document.getElementById(id);

      const formatUptime = (seconds) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = seconds % 60;
        return h + 'h ' + m + 'm ' + s + 's';
      };

      const showToast = (msg, isError) => {
        const toast = el('save-toast');
        toast.textContent = msg;
        toast.className = 'toast ' + (isError ? 'err' : 'ok');
      };

      // Tabs
      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
          document.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
          btn.classList.add('active');
          const pane = document.querySelector('[data-pane="' + btn.dataset.tab + '"]');
          if (pane) pane.classList.add('active');
        });
      });

      // Password visibility toggles
      document.querySelectorAll('[data-toggle-pw]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const input = el(btn.dataset.togglePw);
          if (!input) return;
          const hidden = input.type === 'password';
          input.type = hidden ? 'text' : 'password';
          btn.textContent = hidden ? 'Hide' : 'Show';
        });
      });

      function populateForm(cfg) {
        el('cfg-name').value = cfg.name || '';
        el('cfg-username').value = cfg['bot-account']?.username || '';
        el('cfg-auth-type').value = cfg['bot-account']?.type || 'offline';
        el('cfg-account-pw').value = cfg['bot-account']?.password || '';

        el('cfg-server-ip').value = cfg.server?.ip || '';
        el('cfg-server-port').value = cfg.server?.port ?? 25565;
        el('cfg-server-version').value = cfg.server?.version || '';

        el('cfg-pos-enabled').checked = Boolean(cfg.position?.enabled);
        el('cfg-pos-x').value = cfg.position?.x ?? 0;
        el('cfg-pos-y').value = cfg.position?.y ?? 100;
        el('cfg-pos-z').value = cfg.position?.z ?? 0;

        el('cfg-antiafk-enabled').checked = Boolean(cfg.utils?.['anti-afk']?.enabled);
        el('cfg-antiafk-sneak').checked = Boolean(cfg.utils?.['anti-afk']?.sneak);

        el('cfg-circle-enabled').checked = Boolean(cfg.movement?.['circle-walk']?.enabled);
        el('cfg-circle-radius').value = cfg.movement?.['circle-walk']?.radius ?? 4;
        el('cfg-circle-speed').value = cfg.movement?.['circle-walk']?.speed ?? 3000;

        el('cfg-look-enabled').checked = Boolean(cfg.movement?.['look-around']?.enabled);
        el('cfg-look-interval').value = cfg.movement?.['look-around']?.interval ?? 5000;

        el('cfg-jump-enabled').checked = Boolean(cfg.movement?.['random-jump']?.enabled);
        el('cfg-jump-interval').value = cfg.movement?.['random-jump']?.interval ?? 10000;

        el('cfg-reconnect-enabled').checked = Boolean(cfg.utils?.['auto-reconnect']);
        el('cfg-reconnect-delay').value = cfg.utils?.['auto-reconnect-delay'] ?? 2000;
        el('cfg-reconnect-max').value = cfg.utils?.['max-reconnect-delay'] ?? 20000;

        el('cfg-rejoin-enabled').checked = Boolean(cfg.utils?.['periodic-rejoin']?.enabled);
        el('cfg-rejoin-min').value = cfg.utils?.['periodic-rejoin']?.['min-interval'] ?? 20;
        el('cfg-rejoin-max').value = cfg.utils?.['periodic-rejoin']?.['max-interval'] ?? 60;

        el('cfg-autoauth-enabled').checked = Boolean(cfg.utils?.['auto-auth']?.enabled);
        el('cfg-autoauth-pw').value = cfg.utils?.['auto-auth']?.password || '';

        el('cfg-mod-avoid').checked = Boolean(cfg.modules?.avoidMobs);
        el('cfg-combat-attack').checked = Boolean(cfg.combat?.['attack-mobs']);
        el('cfg-combat-eat').checked = Boolean(cfg.combat?.['auto-eat']);
        el('cfg-beds-night').checked = Boolean(cfg.beds?.['place-night']);
        el('cfg-chat-respond').checked = Boolean(cfg.chat?.respond);

        el('cfg-chatmsg-enabled').checked = Boolean(cfg.utils?.['chat-messages']?.enabled);
        el('cfg-chatmsg-repeat').checked = Boolean(cfg.utils?.['chat-messages']?.repeat);
        el('cfg-chatmsg-delay').value = cfg.utils?.['chat-messages']?.['repeat-delay'] ?? 500;
        const msgs = cfg.utils?.['chat-messages']?.messages;
        el('cfg-chatmsg-list').value = Array.isArray(msgs) ? msgs.join('\\n') : '';

        el('cfg-discord-enabled').checked = Boolean(cfg.discord?.enabled);
        el('cfg-discord-url').value = cfg.discord?.webhookUrl || '';
        el('cfg-discord-connect').checked = Boolean(cfg.discord?.events?.connect);
        el('cfg-discord-disconnect').checked = Boolean(cfg.discord?.events?.disconnect);
        el('cfg-discord-chat').checked = Boolean(cfg.discord?.events?.chat);
      }

      function readFormPayload(reconnect) {
        const messages = el('cfg-chatmsg-list').value
          .split('\\n')
          .map((line) => line.trim())
          .filter(Boolean);

        return {
          reconnect,
          config: {
            name: el('cfg-name').value.trim(),
            'bot-account': {
              username: el('cfg-username').value.trim(),
              password: el('cfg-account-pw').value,
              type: el('cfg-auth-type').value
            },
            server: {
              ip: el('cfg-server-ip').value.trim(),
              port: Number(el('cfg-server-port').value),
              version: el('cfg-server-version').value.trim()
            },
            position: {
              enabled: el('cfg-pos-enabled').checked,
              x: Number(el('cfg-pos-x').value),
              y: Number(el('cfg-pos-y').value),
              z: Number(el('cfg-pos-z').value)
            },
            utils: {
              'auto-auth': {
                enabled: el('cfg-autoauth-enabled').checked,
                password: el('cfg-autoauth-pw').value
              },
              'anti-afk': {
                enabled: el('cfg-antiafk-enabled').checked,
                sneak: el('cfg-antiafk-sneak').checked
              },
              'chat-messages': {
                enabled: el('cfg-chatmsg-enabled').checked,
                repeat: el('cfg-chatmsg-repeat').checked,
                'repeat-delay': Number(el('cfg-chatmsg-delay').value),
                messages
              },
              'auto-reconnect': el('cfg-reconnect-enabled').checked,
              'auto-reconnect-delay': Number(el('cfg-reconnect-delay').value),
              'max-reconnect-delay': Number(el('cfg-reconnect-max').value),
              'periodic-rejoin': {
                enabled: el('cfg-rejoin-enabled').checked,
                'min-interval': Number(el('cfg-rejoin-min').value),
                'max-interval': Number(el('cfg-rejoin-max').value)
              }
            },
            movement: {
              enabled: true,
              'circle-walk': {
                enabled: el('cfg-circle-enabled').checked,
                radius: Number(el('cfg-circle-radius').value),
                speed: Number(el('cfg-circle-speed').value)
              },
              'look-around': {
                enabled: el('cfg-look-enabled').checked,
                interval: Number(el('cfg-look-interval').value)
              },
              'random-jump': {
                enabled: el('cfg-jump-enabled').checked,
                interval: Number(el('cfg-jump-interval').value)
              }
            },
            modules: {
              avoidMobs: el('cfg-mod-avoid').checked,
              combat: el('cfg-combat-attack').checked || el('cfg-combat-eat').checked,
              beds: el('cfg-beds-night').checked,
              chat: el('cfg-chat-respond').checked
            },
            combat: {
              'attack-mobs': el('cfg-combat-attack').checked,
              'auto-eat': el('cfg-combat-eat').checked
            },
            beds: {
              'place-night': el('cfg-beds-night').checked
            },
            chat: {
              respond: el('cfg-chat-respond').checked
            },
            discord: {
              enabled: el('cfg-discord-enabled').checked,
              webhookUrl: el('cfg-discord-url').value.trim(),
              events: {
                connect: el('cfg-discord-connect').checked,
                disconnect: el('cfg-discord-disconnect').checked,
                chat: el('cfg-discord-chat').checked
              }
            }
          }
        };
      }

      async function loadConfig() {
        try {
          const res = await fetch('/api/config');
          if (!res.ok) throw new Error('Failed to load config');
          const cfg = await res.json();
          populateForm(cfg);
        } catch (err) {
          showToast(err.message, true);
        }
      }

      async function saveConfig(reconnect) {
        const saveBtn = el('btn-save-apply');
        const saveOnlyBtn = el('btn-save-only');
        saveBtn.disabled = true;
        saveOnlyBtn.disabled = true;
        showToast('Saving...', false);

        try {
          const payload = readFormPayload(reconnect);
          const res = await fetch('/api/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to save configuration');

          populateForm(data.config);
          showToast(reconnect ? 'Saved! Reconnecting bot with new settings...' : 'Settings saved.', false);
          updateStats();
        } catch (err) {
          showToast(err.message, true);
        } finally {
          saveBtn.disabled = false;
          saveOnlyBtn.disabled = false;
        }
      }

      el('config-form').addEventListener('submit', (e) => {
        e.preventDefault();
        saveConfig(true);
      });
      el('btn-save-only').addEventListener('click', () => saveConfig(false));
      el('btn-reset-form').addEventListener('click', () => {
        loadConfig();
        showToast('Reloaded saved settings.', false);
      });

      el('btn-reconnect').addEventListener('click', async () => {
        try {
          await fetch('/api/bot/reconnect', { method: 'POST' });
          showToast('Reconnecting bot...', false);
          updateStats();
        } catch (err) {
          showToast('Reconnect request failed', true);
        }
      });

      el('btn-toggle-bot').addEventListener('click', async () => {
        try {
          const res = await fetch('/api/bot/toggle', { method: 'POST' });
          const data = await res.json();
          showToast(data.paused ? 'Bot paused.' : 'Bot resumed.', false);
          updateStats();
        } catch (err) {
          showToast('Toggle failed', true);
        }
      });

      const updateStats = async () => {
        try {
          const res = await fetch('/health');
          const data = await res.json();

          const statusText = el('status-text');
          const liveDot = el('live-indicator');
          const toggleBtn = el('btn-toggle-bot');

          if (data.botName) {
            el('header-bot-name').textContent = data.botName;
            document.title = data.botName + ' — Control Panel';
          }
          if (data.server) {
            el('header-target').textContent = data.server;
            el('server-text').textContent = data.server;
          }
          if (data.username) {
            el('username-text').textContent = data.username;
          }

          if (data.paused) {
            statusText.textContent = 'Paused';
            statusText.style.color = '#fbbf24';
            liveDot.style.color = '#fbbf24';
            toggleBtn.textContent = 'Resume Bot';
          } else if (data.status === 'connected') {
            statusText.textContent = 'Online & Running';
            statusText.style.color = '#4ade80';
            liveDot.style.color = '#4ade80';
            toggleBtn.textContent = 'Pause Bot';
          } else {
            statusText.textContent = 'Reconnecting...';
            statusText.style.color = '#f87171';
            liveDot.style.color = '#f87171';
            toggleBtn.textContent = 'Pause Bot';
          }

          el('uptime-text').textContent = formatUptime(data.uptime || 0);
          el('attempts-text').textContent = String(data.reconnectAttempts ?? 0);

          if (data.coords) {
            el('coords-text').textContent =
              Math.floor(data.coords.x) + ', ' + Math.floor(data.coords.y) + ', ' + Math.floor(data.coords.z);
          } else {
            el('coords-text').textContent = 'Waiting for spawn';
          }

          const errBox = el('last-error-box');
          if (data.lastError && (data.lastError.message || data.lastError.reason)) {
            errBox.style.display = 'block';
            errBox.textContent = 'Last notice: ' + (data.lastError.message || data.lastError.reason);
          } else {
            errBox.style.display = 'none';
          }
        } catch (e) {
          el('status-text').textContent = 'Server Offline';
          el('live-indicator').style.color = '#64748b';
        }
      };

      loadConfig();
      setInterval(updateStats, 1500);
      updateStats();
    </script>
  </body>
</html>`;
}

module.exports = { renderDashboard };
