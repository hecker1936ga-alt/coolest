const fs = require('fs');
const path = require('path');
const mineflayer = require('mineflayer');
const { Movements, pathfinder, goals } = require('mineflayer-pathfinder');
const { GoalBlock } = goals;
const express = require('express');
const http = require('http');
const { renderDashboard } = require('./dashboard');

const SETTINGS_PATH = path.join(__dirname, 'settings.json');

function loadConfig() {
  const raw = fs.readFileSync(SETTINGS_PATH, 'utf8');
  return JSON.parse(raw);
}

let config = loadConfig();

function toFiniteNumber(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function validateAndMergeConfig(current, incoming) {
  if (!incoming || typeof incoming !== 'object') {
    throw new Error('Invalid configuration payload.');
  }

  const name = typeof incoming.name === 'string' ? incoming.name.trim() : current.name;
  if (!name) throw new Error('Bot display name is required.');

  const acct = incoming['bot-account'] || {};
  const username = typeof acct.username === 'string' ? acct.username.trim() : current['bot-account']?.username;
  if (!username) throw new Error('Minecraft username is required.');
  const authType = acct.type === 'microsoft' ? 'microsoft' : 'offline';

  const srv = incoming.server || {};
  const ip = typeof srv.ip === 'string' ? srv.ip.trim() : current.server?.ip;
  if (!ip) throw new Error('Server address (IP/hostname) is required.');
  const port = Math.trunc(toFiniteNumber(srv.port, current.server?.port ?? 25565));
  if (port < 1 || port > 65535) throw new Error('Server port must be between 1 and 65535.');
  const version = typeof srv.version === 'string' ? srv.version.trim() : (current.server?.version || '');

  const pos = incoming.position || {};
  const utils = incoming.utils || {};
  const curUtils = current.utils || {};
  const mov = incoming.movement || {};
  const curMov = current.movement || {};
  const mods = incoming.modules || {};
  const curMods = current.modules || {};
  const combat = incoming.combat || {};
  const curCombat = current.combat || {};
  const beds = incoming.beds || {};
  const curBeds = current.beds || {};
  const discord = incoming.discord || {};
  const curDiscord = current.discord || {};
  const chat = incoming.chat || {};
  const curChat = current.chat || {};

  const chatMessagesInput = utils['chat-messages'] || {};
  const curChatMessages = curUtils['chat-messages'] || {};
  const messages = Array.isArray(chatMessagesInput.messages)
    ? chatMessagesInput.messages.map((m) => String(m).trim()).filter(Boolean)
    : (curChatMessages.messages || []);

  const webhookUrl = typeof discord.webhookUrl === 'string'
    ? discord.webhookUrl.trim()
    : (curDiscord.webhookUrl || '');
  if (webhookUrl && !/^https?:\/\//i.test(webhookUrl)) {
    throw new Error('Discord webhook URL must start with http:// or https://.');
  }

  return {
    ...current,
    name,
    'bot-account': {
      username,
      password: typeof acct.password === 'string' ? acct.password : (current['bot-account']?.password || ''),
      type: authType
    },
    server: {
      ip,
      port,
      version
    },
    position: {
      enabled: typeof pos.enabled === 'boolean' ? pos.enabled : Boolean(current.position?.enabled),
      x: toFiniteNumber(pos.x, current.position?.x ?? 0),
      y: toFiniteNumber(pos.y, current.position?.y ?? 100),
      z: toFiniteNumber(pos.z, current.position?.z ?? 0)
    },
    utils: {
      ...curUtils,
      'auto-auth': {
        enabled: typeof utils['auto-auth']?.enabled === 'boolean'
          ? utils['auto-auth'].enabled
          : Boolean(curUtils['auto-auth']?.enabled),
        password: typeof utils['auto-auth']?.password === 'string'
          ? utils['auto-auth'].password
          : (curUtils['auto-auth']?.password || '')
      },
      'anti-afk': {
        enabled: typeof utils['anti-afk']?.enabled === 'boolean'
          ? utils['anti-afk'].enabled
          : Boolean(curUtils['anti-afk']?.enabled),
        sneak: typeof utils['anti-afk']?.sneak === 'boolean'
          ? utils['anti-afk'].sneak
          : Boolean(curUtils['anti-afk']?.sneak)
      },
      'chat-messages': {
        enabled: typeof chatMessagesInput.enabled === 'boolean'
          ? chatMessagesInput.enabled
          : Boolean(curChatMessages.enabled),
        repeat: typeof chatMessagesInput.repeat === 'boolean'
          ? chatMessagesInput.repeat
          : Boolean(curChatMessages.repeat),
        'repeat-delay': Math.max(1, toFiniteNumber(chatMessagesInput['repeat-delay'], curChatMessages['repeat-delay'] ?? 500)),
        messages
      },
      'auto-reconnect': typeof utils['auto-reconnect'] === 'boolean'
        ? utils['auto-reconnect']
        : Boolean(curUtils['auto-reconnect']),
      'auto-reconnect-delay': Math.max(500, toFiniteNumber(utils['auto-reconnect-delay'], curUtils['auto-reconnect-delay'] ?? 2000)),
      'max-reconnect-delay': Math.max(1000, toFiniteNumber(utils['max-reconnect-delay'], curUtils['max-reconnect-delay'] ?? 20000)),
      'periodic-rejoin': {
        enabled: typeof utils['periodic-rejoin']?.enabled === 'boolean'
          ? utils['periodic-rejoin'].enabled
          : Boolean(curUtils['periodic-rejoin']?.enabled),
        'min-interval': Math.max(1, toFiniteNumber(utils['periodic-rejoin']?.['min-interval'], curUtils['periodic-rejoin']?.['min-interval'] ?? 20)),
        'max-interval': Math.max(1, toFiniteNumber(utils['periodic-rejoin']?.['max-interval'], curUtils['periodic-rejoin']?.['max-interval'] ?? 60))
      }
    },
    movement: {
      enabled: typeof mov.enabled === 'boolean' ? mov.enabled : Boolean(curMov.enabled ?? true),
      'circle-walk': {
        enabled: typeof mov['circle-walk']?.enabled === 'boolean'
          ? mov['circle-walk'].enabled
          : Boolean(curMov['circle-walk']?.enabled),
        radius: Math.max(1, toFiniteNumber(mov['circle-walk']?.radius, curMov['circle-walk']?.radius ?? 4)),
        speed: Math.max(500, toFiniteNumber(mov['circle-walk']?.speed, curMov['circle-walk']?.speed ?? 3000))
      },
      'look-around': {
        enabled: typeof mov['look-around']?.enabled === 'boolean'
          ? mov['look-around'].enabled
          : Boolean(curMov['look-around']?.enabled),
        interval: Math.max(500, toFiniteNumber(mov['look-around']?.interval, curMov['look-around']?.interval ?? 5000))
      },
      'random-jump': {
        enabled: typeof mov['random-jump']?.enabled === 'boolean'
          ? mov['random-jump'].enabled
          : Boolean(curMov['random-jump']?.enabled),
        interval: Math.max(500, toFiniteNumber(mov['random-jump']?.interval, curMov['random-jump']?.interval ?? 10000))
      }
    },
    modules: {
      ...curMods,
      avoidMobs: typeof mods.avoidMobs === 'boolean' ? mods.avoidMobs : Boolean(curMods.avoidMobs),
      combat: typeof mods.combat === 'boolean' ? mods.combat : Boolean(curMods.combat),
      beds: typeof mods.beds === 'boolean' ? mods.beds : Boolean(curMods.beds),
      chat: typeof mods.chat === 'boolean' ? mods.chat : Boolean(curMods.chat)
    },
    combat: {
      'attack-mobs': typeof combat['attack-mobs'] === 'boolean'
        ? combat['attack-mobs']
        : Boolean(curCombat['attack-mobs']),
      'auto-eat': typeof combat['auto-eat'] === 'boolean'
        ? combat['auto-eat']
        : Boolean(curCombat['auto-eat'])
    },
    beds: {
      ...curBeds,
      'place-night': typeof beds['place-night'] === 'boolean'
        ? beds['place-night']
        : Boolean(curBeds['place-night'])
    },
    chat: {
      respond: typeof chat.respond === 'boolean' ? chat.respond : Boolean(curChat.respond)
    },
    discord: {
      enabled: typeof discord.enabled === 'boolean' ? discord.enabled : Boolean(curDiscord.enabled),
      webhookUrl,
      events: {
        connect: typeof discord.events?.connect === 'boolean'
          ? discord.events.connect
          : Boolean(curDiscord.events?.connect),
        disconnect: typeof discord.events?.disconnect === 'boolean'
          ? discord.events.disconnect
          : Boolean(curDiscord.events?.disconnect),
        chat: typeof discord.events?.chat === 'boolean'
          ? discord.events.chat
          : Boolean(curDiscord.events?.chat)
      }
    }
  };
}

// ============================================================
// EXPRESS SERVER - Keep Render/Aternos alive
// ============================================================
const app = express();
const PORT = 3000;
app.use(express.json({ limit: '100kb' }));

// Bot state tracking
let botState = {
  connected: false,
  paused: false,
  lastActivity: Date.now(),
  reconnectAttempts: 0,
  startTime: Date.now(),
  errors: []
};

function recordError(type, detail) {
  botState.errors.push({ type, ...detail, time: Date.now() });
  if (botState.errors.length > 20) {
    botState.errors.shift();
  }
}

// Live Dashboard & Configuration UI
app.get('/', (req, res) => {
  res.send(renderDashboard(config));
});

app.get('/api/config', (req, res) => {
  res.json(config);
});

app.post('/api/config', (req, res) => {
  try {
    const incoming = req.body?.config ?? req.body;
    const shouldReconnect = Boolean(req.body?.reconnect);
    const updated = validateAndMergeConfig(config, incoming);

    fs.writeFileSync(SETTINGS_PATH, JSON.stringify(updated, null, 2) + '\n', 'utf8');
    config = updated;
    fallbackVersion = null;
    console.log(`[Config] Updated settings for ${config['bot-account'].username} -> ${config.server.ip}:${config.server.port}`);

    if (shouldReconnect) {
      botState.paused = false;
      restartBot();
    }

    res.json({ ok: true, config, reconnected: shouldReconnect });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Invalid configuration' });
  }
});

app.post('/api/bot/reconnect', (req, res) => {
  botState.paused = false;
  restartBot();
  res.json({ ok: true, paused: false });
});

app.post('/api/bot/toggle', (req, res) => {
  if (botState.paused) {
    botState.paused = false;
    restartBot();
  } else {
    stopBot();
  }
  res.json({ ok: true, paused: botState.paused });
});

app.get('/tutorial', (req, res) => {
  res.send(`
    <html>
      <head>
        <title>${config.name} - Setup Guide</title>
        <style>
          body { font-family: 'Segoe UI', sans-serif; background: #0f172a; color: #cbd5e1; padding: 40px; max-width: 800px; margin: 0 auto; line-height: 1.6; }
          h1, h2 { color: #2dd4bf; }
          h1 { border-bottom: 2px solid #334155; padding-bottom: 10px; }
          .card { background: #1e293b; padding: 25px; border-radius: 12px; margin-bottom: 20px; border: 1px solid #334155; }
          a { color: #38bdf8; text-decoration: none; }
          code { background: #334155; padding: 2px 6px; border-radius: 4px; color: #e2e8f0; font-family: monospace; }
          .btn-home { display: inline-block; margin-bottom: 20px; padding: 8px 16px; background: #334155; color: white; border-radius: 6px; text-decoration: none; }
        </style>
      </head>
      <body>
        <a href="/" class="btn-home">Back to Dashboard</a>
        <h1>Setup Guide (Under 15 Minutes)</h1>
        
        <div class="card">
          <h2>Step 1: Configure Aternos</h2>
          <ol>
            <li>Go to <strong>Aternos</strong>.</li>
            <li>Install <strong>Paper/Bukkit</strong> software.</li>
            <li>Enable <strong>Cracked</strong> mode (Green Switch).</li>
            <li>Install Plugins: <code>ViaVersion</code>, <code>ViaBackwards</code>, <code>ViaRewind</code>.</li>
          </ol>
        </div>

        <div class="card">
          <h2>Step 2: GitHub Setup</h2>
          <ol>
            <li>Download this code as ZIP and extract.</li>
            <li>Edit <code>settings.json</code> with your IP/Port.</li>
            <li>Upload all files to a new <strong>GitHub Repository</strong>.</li>
          </ol>
        </div>

        <div class="card">
          <h2>Step 3: Render (Free 24/7 Hosting)</h2>
          <ol>
            <li>Go to <a href="https://render.com" target="_blank">Render.com</a> and create a Web Service.</li>
            <li>Connect your GitHub.</li>
            <li>Build Command: <code>npm install</code></li>
            <li>Start Command: <code>npm start</code></li>
            <li><strong>Magic:</strong> The bot automatically pings itself to stay awake!</li>
          </ol>
        </div>
        
        <p style="text-align: center; margin-top: 40px; color: #64748b;">AFK Bot Dashboard</p>
      </body>
    </html>
  `);
});

app.get('/health', (req, res) => {
  res.json({
    status: botState.connected ? 'connected' : 'disconnected',
    paused: botState.paused,
    botName: config.name,
    username: config['bot-account'].username,
    server: `${config.server.ip}:${config.server.port}`,
    uptime: Math.floor((Date.now() - botState.startTime) / 1000),
    coords: (bot && bot.entity) ? bot.entity.position : null,
    lastActivity: botState.lastActivity,
    reconnectAttempts: botState.reconnectAttempts,
    lastError: botState.errors.length ? botState.errors[botState.errors.length - 1] : null,
    memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024
  });
});

app.get('/ping', (req, res) => res.send('pong'));

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Server] HTTP server started on port ${PORT}`);
});

function formatUptime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}h ${m}m ${s}s`;
}

// ============================================================
// SELF-PING - Prevent Render from sleeping
// ============================================================
const SELF_PING_INTERVAL = 10 * 60 * 1000; // 10 minutes

const https = require('https');

function startSelfPing() {
  setInterval(() => {
    const url = process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`;
    const protocol = url.startsWith('https') ? https : http;

    protocol.get(`${url}/ping`, (res) => {
      // console.log(`[KeepAlive] Self-ping: ${res.statusCode}`); // Optional: reduce spam
    }).on('error', (err) => {
      console.log(`[KeepAlive] Self-ping failed: ${err.message}`);
    });
  }, SELF_PING_INTERVAL);
  console.log('[KeepAlive] Self-ping system started (every 10 min)');
}

startSelfPing();

// ============================================================
// MEMORY MONITORING
// ============================================================
setInterval(() => {
  const mem = process.memoryUsage();
  const heapMB = (mem.heapUsed / 1024 / 1024).toFixed(2);
  console.log(`[Memory] Heap: ${heapMB} MB`);
}, 5 * 60 * 1000); // Every 5 minutes

// ============================================================
// BOT CREATION WITH RECONNECTION LOGIC
// ============================================================
let bot = null;
let activeIntervals = [];
let activeTimeouts = [];
let connectionTimeout = null;
let reconnectTimeout = null;
let isReconnecting = false;
let fallbackVersion = null;

function clearAllIntervals() {
  if (connectionTimeout) {
    clearTimeout(connectionTimeout);
    connectionTimeout = null;
  }
  console.log(`[Cleanup] Clearing ${activeIntervals.length} intervals and ${activeTimeouts.length} timeouts`);
  activeIntervals.forEach(id => clearInterval(id));
  activeIntervals = [];
  activeTimeouts.forEach(id => clearTimeout(id));
  activeTimeouts = [];
}

function addInterval(callback, delay) {
  const id = setInterval(callback, delay);
  activeIntervals.push(id);
  return id;
}

function addTimeout(callback, delay) {
  const id = setTimeout(() => {
    activeTimeouts = activeTimeouts.filter(t => t !== id);
    callback();
  }, delay);
  activeTimeouts.push(id);
  return id;
}

function formatKickReason(reason) {
  if (!reason) return 'Unknown reason';
  if (typeof reason === 'string') return reason;
  if (typeof reason === 'object') {
    if (typeof reason.text === 'string' && reason.text) {
      const extra = Array.isArray(reason.extra) ? reason.extra.map(formatKickReason).join('') : '';
      return (reason.text + extra).trim() || JSON.stringify(reason);
    }
    if (reason.value !== undefined) return formatKickReason(reason.value);
    if (typeof reason.toString === 'function' && reason.toString !== Object.prototype.toString) {
      const str = reason.toString();
      if (str && str !== '[object Object]') return str;
    }
    try {
      return JSON.stringify(reason);
    } catch {
      return String(reason);
    }
  }
  return String(reason);
}

function cleanupBotInstance(targetBot, reason = 'Cleanup') {
  if (!targetBot) return;
  try {
    targetBot.removeAllListeners();
    targetBot.on('error', () => {});
    targetBot.end(reason);
  } catch (e) {
    console.log('[Cleanup] Error ending bot:', e.message);
  }
}

function getReconnectDelay(extraMinDelay = 0) {
  const baseDelay = config.utils['auto-reconnect-delay'] || 2000;
  const maxDelay = config.utils['max-reconnect-delay'] || 15000;
  const delay = Math.min(baseDelay + (botState.reconnectAttempts * 1000), maxDelay);
  return Math.max(delay, extraMinDelay);
}

function stopBot() {
  botState.paused = true;
  botState.connected = false;
  isReconnecting = false;
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }
  clearAllIntervals();
  if (bot) {
    const oldBot = bot;
    bot = null;
    cleanupBotInstance(oldBot, 'Paused');
  }
  console.log('[Bot] Paused by user.');
}

function restartBot() {
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
    reconnectTimeout = null;
  }
  isReconnecting = false;
  botState.paused = false;
  botState.connected = false;
  botState.reconnectAttempts = 0;

  const hadActiveBot = Boolean(bot);
  clearAllIntervals();
  if (bot) {
    const oldBot = bot;
    bot = null;
    cleanupBotInstance(oldBot, 'Restarting');
  }

  // Wait briefly after closing old socket so the server doesn't kick with "already logged in"
  if (hadActiveBot) {
    reconnectTimeout = setTimeout(() => {
      reconnectTimeout = null;
      createBot();
    }, 800);
  } else {
    createBot();
  }
}

function createBot() {
  if (botState.paused) {
    console.log('[Bot] Bot is paused, skipping connect.');
    return;
  }

  if (isReconnecting) {
    console.log('[Bot] Already reconnecting, skipping...');
    return;
  }

  clearAllIntervals();
  if (bot) {
    const oldBot = bot;
    bot = null;
    cleanupBotInstance(oldBot, 'Replacing connection');
  }

  const effectiveVersion = config.server.version || fallbackVersion || false;

  console.log(`[Bot] Creating bot instance...`);
  console.log(`[Bot] Connecting to ${config.server.ip}:${config.server.port} as ${config['bot-account'].username} (version: ${effectiveVersion || 'auto'})`);

  let lastSocketErrorCode = null;
  try {
    const currentBot = mineflayer.createBot({
      username: config['bot-account'].username,
      password: config['bot-account'].password || undefined,
      auth: config['bot-account'].type || 'offline',
      host: config.server.ip,
      port: config.server.port,
      version: effectiveVersion,
      viewDistance: 'tiny',
      hideErrors: true,
      logErrors: false,
      checkTimeoutInterval: 120000
    });

    bot = currentBot;
    currentBot.loadPlugin(pathfinder);

    // Connection timeout - if no spawn in 60s, reconnect
    connectionTimeout = setTimeout(() => {
      if (bot !== currentBot) return;
      if (!botState.connected) {
        console.log('[Bot] Connection timeout - no spawn received');
        cleanupBotInstance(currentBot, 'Connection timeout');
        bot = null;
        scheduleReconnect();
      }
    }, 60000);

    currentBot.once('spawn', () => {
      if (bot !== currentBot) return;
      if (connectionTimeout) {
        clearTimeout(connectionTimeout);
        connectionTimeout = null;
      }

      botState.connected = true;
      botState.lastActivity = Date.now();
      botState.reconnectAttempts = 0;
      isReconnecting = false;

      console.log(`[Bot] [+] Successfully spawned on server!`);
      if (config.discord && config.discord.events.connect) {
        sendDiscordWebhook(`[+] **Connected** to \`${config.server.ip}:${config.server.port}\``, 0x4ade80);
      }

      const mcVersion = config.server.version || currentBot.version;
      let mcData = null;
      let defaultMove = null;
      try {
        mcData = currentBot.registry || require('minecraft-data')(mcVersion);
        if (mcData) {
          defaultMove = new Movements(currentBot, mcData);
          defaultMove.allowFreeMotion = false;
          defaultMove.canDig = false;
          defaultMove.liquidCost = 1000;
          defaultMove.fallDamageCost = 1000;
        } else {
          console.log(`[Bot] Warning: minecraft-data unavailable for version ${mcVersion}; pathfinder movement disabled.`);
        }
      } catch (e) {
        console.log(`[Bot] Pathfinder init warning: ${e.message}`);
      }

      initializeModules(currentBot, mcData, defaultMove);

      if (config.utils['periodic-rejoin'] && config.utils['periodic-rejoin'].enabled) {
        setupLeaveRejoin(currentBot, createBot, {
          minMinutes: config.utils['periodic-rejoin']['min-interval'],
          maxMinutes: config.utils['periodic-rejoin']['max-interval']
        });
      }
    });

    currentBot.on('end', (reason) => {
      if (bot !== currentBot) return;
      if (connectionTimeout) {
        clearTimeout(connectionTimeout);
        connectionTimeout = null;
      }

      const reasonText = formatKickReason(reason);
      console.log(`[Bot] Disconnected: ${reasonText}`);
      botState.connected = false;
      bot = null;
      clearAllIntervals();

      if (config.discord && config.discord.events.disconnect && reasonText !== 'Periodic Rejoin') {
        sendDiscordWebhook(`[-] **Disconnected**: ${reasonText}`, 0xf87171);
      }

      if (config.utils['auto-reconnect'] && !botState.paused) {
        const extraDelay = (lastSocketErrorCode === 'ECONNREFUSED' || lastSocketErrorCode === 'ENOTFOUND' || lastSocketErrorCode === 'EHOSTUNREACH') ? 10000 : 0;
        scheduleReconnect(extraDelay);
      }
    });

    currentBot.on('kicked', (reason) => {
      if (bot !== currentBot) return;
      if (connectionTimeout) {
        clearTimeout(connectionTimeout);
        connectionTimeout = null;
      }

      const reasonText = formatKickReason(reason);
      console.log(`[Bot] Kicked: ${reasonText}`);
      botState.connected = false;
      recordError('kicked', { reason: reasonText });
      clearAllIntervals();

      if (config.discord && config.discord.events.disconnect) {
        sendDiscordWebhook(`[!] **Kicked**: ${reasonText}`, 0xff0000);
      }

      if (config.utils['auto-reconnect'] && !botState.paused) {
        const lower = reasonText.toLowerCase();
        if (!config.server.version && lower.includes('invalid_player_movement') && fallbackVersion !== '1.20.4') {
          fallbackVersion = '1.20.4';
          console.log('[Bot] Detected invalid_player_movement on auto-detected version; falling back to 1.20.4');
        }
        const extraDelay = (lower.includes('already') || lower.includes('another location') || lower.includes('duplicate_login') || lower.includes('throttle')) ? 6000 : 0;
        scheduleReconnect(extraDelay);
      }
    });

    currentBot.on('error', (err) => {
      if (bot !== currentBot) return;
      lastSocketErrorCode = err?.code || null;
      if (err?.code === 'ECONNREFUSED') {
        console.log(`[Bot] Server offline or unreachable (${config.server.ip}:${config.server.port}); retrying shortly.`);
        recordError('notice', { message: `Server offline or unreachable (${config.server.ip}:${config.server.port})` });
      } else if (err?.code === 'ECONNRESET' || err?.code === 'EPIPE') {
        console.log('[Bot] Connection reset by server; retrying shortly.');
        recordError('notice', { message: 'Connection reset by server' });
      } else if (err?.code === 'ETIMEDOUT' || err?.code === 'ENOTFOUND' || err?.code === 'EHOSTUNREACH') {
        console.log(`[Bot] Network unreachable (${err.code}); retrying shortly.`);
        recordError('notice', { message: `Network unreachable (${err.code})` });
      } else {
        console.log(`[Bot] Connection notice: ${err?.message || err}`);
        recordError('notice', { message: err?.message || String(err) });
      }
    });

  } catch (err) {
    console.log(`[Bot] Failed to create bot: ${err.message}`);
    if (!botState.paused) {
      scheduleReconnect();
    }
  }
}

function scheduleReconnect(extraMinDelay = 0) {
  if (botState.paused) {
    return;
  }

  if (isReconnecting) {
    return;
  }

  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout);
  }

  isReconnecting = true;
  botState.reconnectAttempts++;

  const delay = getReconnectDelay(extraMinDelay);
  console.log(`[Bot] Reconnecting in ${delay / 1000}s (attempt #${botState.reconnectAttempts})`);

  reconnectTimeout = setTimeout(() => {
    reconnectTimeout = null;
    isReconnecting = false;
    createBot();
  }, delay);
}

// ============================================================
// MODULE INITIALIZATION
// ============================================================
function initializeModules(currentBot, mcData, defaultMove) {
  console.log('[Modules] Initializing all modules...');

  // ---------- AUTO AUTH ----------
  if (config.utils['auto-auth']?.enabled && config.utils['auto-auth'].password) {
    const password = config.utils['auto-auth'].password;
    addTimeout(() => {
      if (bot === currentBot && botState.connected) {
        currentBot.chat(`/register ${password} ${password}`);
        console.log('[Auth] Sent /register command');
      }
    }, 1500);
    addTimeout(() => {
      if (bot === currentBot && botState.connected) {
        currentBot.chat(`/login ${password}`);
        console.log('[Auth] Sent /login command');
      }
    }, 3000);
  }

  // ---------- CHAT MESSAGES ----------
  if (config.utils['chat-messages']?.enabled) {
    const messages = (config.utils['chat-messages'].messages || []).filter(Boolean);
    if (messages.length > 0) {
      if (config.utils['chat-messages'].repeat) {
        let i = 0;
        addInterval(() => {
          if (bot === currentBot && botState.connected) {
            currentBot.chat(messages[i]);
            botState.lastActivity = Date.now();
            i = (i + 1) % messages.length;
          }
        }, Math.max(1, config.utils['chat-messages']['repeat-delay'] || 500) * 1000);
      } else {
        messages.forEach((msg, idx) => {
          addTimeout(() => {
            if (bot === currentBot && botState.connected) {
              currentBot.chat(msg);
            }
          }, idx * 1500);
        });
      }
    }
  }

  // ---------- MOVE TO POSITION & MOVEMENT MODULES (after 4s settle for chunks + auth) ----------
  addTimeout(() => {
    if (bot !== currentBot || !botState.connected) return;

    if (config.position?.enabled && defaultMove) {
      try {
        currentBot.pathfinder.setMovements(defaultMove);
        currentBot.pathfinder.setGoal(new GoalBlock(config.position.x, config.position.y, config.position.z));
      } catch (e) {
        console.log('[Position] Error setting goal:', e.message);
      }
    }

    // ---------- ANTI-AFK (Simple) ----------
    if (config.utils['anti-afk']?.enabled) {
      addInterval(() => {
        if (bot === currentBot && botState.connected && currentBot.entity) {
          currentBot.setControlState('jump', true);
          addTimeout(() => {
            if (bot === currentBot && currentBot.entity) {
              currentBot.setControlState('jump', false);
            }
          }, 150);
          botState.lastActivity = Date.now();
        }
      }, 15000);

      if (config.utils['anti-afk'].sneak) {
        currentBot.setControlState('sneak', true);
      }
    }

    // ---------- MOVEMENT MODULES ----------
    if (config.movement['circle-walk']?.enabled && defaultMove) {
      startCircleWalk(currentBot, defaultMove);
    }
    if (config.movement['random-jump']?.enabled) {
      startRandomJump(currentBot);
    }
    if (config.movement['look-around']?.enabled) {
      startLookAround(currentBot);
    }
  }, 4000);

  // ---------- CUSTOM MODULES ----------
  if (config.modules.avoidMobs) avoidMobs(currentBot);
  if (config.modules.combat) combatModule(currentBot, mcData);
  if (config.modules.beds) bedModule(currentBot, mcData);
  if (config.modules.chat) chatModule(currentBot);

  // Periodic Rejoin
  if (config.utils['periodic-rejoin'] && config.utils['periodic-rejoin'].enabled) {
    periodicRejoin(currentBot);
  }

  console.log('[Modules] All modules initialized!');
}

// Periodic Rejoin Module
const setupLeaveRejoin = require('./leaveRejoin');

// Periodic Rejoin Module - Handled by leaveRejoin.js now
function periodicRejoin(bot) {
  console.log('[Rejoin] Using leaveRejoin system.');
}

// ============================================================
// MOVEMENT HELPERS
// ============================================================
function startCircleWalk(currentBot, defaultMove) {
  const radius = config.movement['circle-walk'].radius;
  let angle = 0;
  let lastPathTime = 0;

  addInterval(() => {
    if (bot !== currentBot || !botState.connected || !currentBot.entity || !currentBot.entity.position) return;

    // Rate limit pathfinding
    const now = Date.now();
    if (now - lastPathTime < 2000) return;
    lastPathTime = now;

    try {
      const x = currentBot.entity.position.x + Math.cos(angle) * radius;
      const z = currentBot.entity.position.z + Math.sin(angle) * radius;
      currentBot.pathfinder.setMovements(defaultMove);
      currentBot.pathfinder.setGoal(new GoalBlock(Math.floor(x), Math.floor(currentBot.entity.position.y), Math.floor(z)));
      angle += Math.PI / 4;
      botState.lastActivity = Date.now();
    } catch (e) {
      console.log('[CircleWalk] Error:', e.message);
    }
  }, config.movement['circle-walk'].speed);
}

function startRandomJump(currentBot) {
  addInterval(() => {
    if (bot !== currentBot || !botState.connected || !currentBot.entity) return;
    try {
      currentBot.setControlState('jump', true);
      addTimeout(() => {
        if (bot === currentBot && currentBot.entity) {
          currentBot.setControlState('jump', false);
        }
      }, 300);
      botState.lastActivity = Date.now();
    } catch (e) {
      console.log('[RandomJump] Error:', e.message);
    }
  }, config.movement['random-jump'].interval);
}

function startLookAround(currentBot) {
  addInterval(() => {
    if (bot !== currentBot || !botState.connected || !currentBot.entity) return;
    try {
      const yaw = Math.random() * Math.PI * 2;
      const pitch = (Math.random() - 0.5) * Math.PI / 4;
      currentBot.look(yaw, pitch, true);
      botState.lastActivity = Date.now();
    } catch (e) {
      console.log('[LookAround] Error:', e.message);
    }
  }, config.movement['look-around'].interval);
}

// ============================================================
// CUSTOM MODULES
// ============================================================

// Avoid mobs/players
function avoidMobs(currentBot) {
  const safeDistance = 5;
  addInterval(() => {
    if (bot !== currentBot || !botState.connected || !currentBot.entity || !currentBot.entity.position) return;
    try {
      const entities = Object.values(currentBot.entities || {}).filter(e =>
        e && (e.type === 'mob' || (e.type === 'player' && e.username !== currentBot.username))
      );
      for (const e of entities) {
        if (!e.position) continue;
        const distance = currentBot.entity.position.distanceTo(e.position);
        if (distance < safeDistance) {
          currentBot.setControlState('back', true);
          addTimeout(() => {
            if (bot === currentBot && currentBot.entity) {
              currentBot.setControlState('back', false);
            }
          }, 500);
          break;
        }
      }
    } catch (e) {
      console.log('[AvoidMobs] Error:', e.message);
    }
  }, 2000);
}

// Combat module
function combatModule(currentBot, mcData) {
  addInterval(() => {
    if (bot !== currentBot || !botState.connected || !currentBot.entity || !currentBot.entity.position) return;
    try {
      if (config.combat['attack-mobs']) {
        const mobs = Object.values(currentBot.entities || {}).filter(e =>
          e && e.type === 'mob' && e.position &&
          currentBot.entity.position.distanceTo(e.position) < 4
        );
        if (mobs.length > 0) {
          currentBot.attack(mobs[0]);
        }
      }
    } catch (e) {
      console.log('[Combat] Error:', e.message);
    }
  }, 1500);

  currentBot.on('health', () => {
    if (bot !== currentBot || !config.combat['auto-eat'] || !mcData || !currentBot.inventory) return;
    try {
      if (currentBot.food < 14) {
        const food = currentBot.inventory.items().find(i => {
          const itemData = mcData.itemsByName[i.name];
          return itemData && itemData.food;
        });
        if (food) {
          currentBot.equip(food, 'hand')
            .then(() => currentBot.consume())
            .catch(e => console.log('[AutoEat] Error:', e.message));
        }
      }
    } catch (e) {
      console.log('[AutoEat] Error:', e.message);
    }
  });
}

// Bed module (FIXED - beds are blocks, not entities)
function bedModule(currentBot, mcData) {
  addInterval(async () => {
    if (bot !== currentBot || !botState.connected || !currentBot.time) return;

    try {
      const isNight = currentBot.time.timeOfDay >= 12500 && currentBot.time.timeOfDay <= 23500;

      if (config.beds['place-night'] && isNight && !currentBot.isSleeping) {
        const bedBlock = currentBot.findBlock({
          matching: block => block.name.includes('bed'),
          maxDistance: 8
        });

        if (bedBlock) {
          try {
            await currentBot.sleep(bedBlock);
            console.log('[Bed] Sleeping...');
          } catch (e) {
            // Can't sleep - maybe not night enough or monsters nearby
          }
        }
      }
    } catch (e) {
      console.log('[Bed] Error:', e.message);
    }
  }, 10000);
}

// Chat module
function chatModule(currentBot) {
  currentBot.on('chat', (username, message) => {
    if (bot !== currentBot || !botState.connected || username === currentBot.username) return;

    try {
      if (config.chat.respond) {
        const lowerMsg = message.toLowerCase();
        if (lowerMsg.includes('hello') || lowerMsg.includes('hi')) {
          currentBot.chat(`Hello, ${username}!`);
        }
        if (message.startsWith('!tp ') && config.chat.respond) {
          const target = message.split(' ')[1];
          if (target) currentBot.chat(`/tp ${target}`);
        }
      }
    } catch (e) {
      console.log('[Chat] Error:', e.message);
    }
  });
}

// ============================================================
// CONSOLE COMMANDS
// ============================================================
const readline = require('readline');
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

rl.on('line', (line) => {
  if (!bot || !botState.connected) {
    console.log('[Console] Bot not connected');
    return;
  }

  const trimmed = line.trim();
  if (trimmed.startsWith('say ')) {
    bot.chat(trimmed.slice(4));
  } else if (trimmed.startsWith('cmd ')) {
    bot.chat('/' + trimmed.slice(4));
  } else if (trimmed === 'status') {
    console.log(`Connected: ${botState.connected}, Uptime: ${formatUptime(Math.floor((Date.now() - botState.startTime) / 1000))}`);
  } else if (trimmed === 'reconnect') {
    console.log('[Console] Manual reconnect requested');
    bot.end();
  } else {
    bot.chat(trimmed);
  }
});

// ============================================================
// DISCORD WEBHOOK INTEGRATION
// ============================================================
function sendDiscordWebhook(content, color = 0x0099ff) {
  if (!config.discord || !config.discord.enabled || !config.discord.webhookUrl || config.discord.webhookUrl.includes('YOUR_DISCORD')) return;

  try {
    const protocol = config.discord.webhookUrl.startsWith('https') ? https : http;
    const urlParts = new URL(config.discord.webhookUrl);

    const payload = JSON.stringify({
      username: config.name,
      embeds: [{
        description: content,
        color: color,
        timestamp: new Date().toISOString(),
        footer: { text: 'Slobos AFK Bot' }
      }]
    });

    const options = {
      hostname: urlParts.hostname,
      port: urlParts.port || (urlParts.protocol === 'https:' ? 443 : 80),
      path: urlParts.pathname + urlParts.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    };

    const req = protocol.request(options, () => {});
    req.on('error', (e) => {
      console.log(`[Discord] Error sending webhook: ${e.message}`);
    });

    req.write(payload);
    req.end();
  } catch (e) {
    console.log(`[Discord] Invalid webhook config: ${e.message}`);
  }
}

// ============================================================
// CRASH RECOVERY - IMMORTAL MODE
// ============================================================
process.on('uncaughtException', (err) => {
  console.log(`[FATAL] Uncaught Exception: ${err.message}`);
  recordError('uncaught', { message: err.message });

  if (config.utils['auto-reconnect'] && !botState.paused && !botState.connected) {
    clearAllIntervals();
    setTimeout(() => {
      scheduleReconnect();
    }, 1000);
  }
});

process.on('unhandledRejection', (reason, promise) => {
  console.log(`[FATAL] Unhandled Rejection: ${reason}`);
  recordError('rejection', { message: String(reason) });
  // Do not exit.
});

// Graceful shutdown from external signals (still allowed to exit if system demands it)
process.on('SIGTERM', () => {
  console.log('[System] SIGTERM received. Ignoring to stay alive? (Render might force kill)');
  // If we mistakenly exit here, the web server dies. 
  // User asked for "all the time on no matter what".
  // Note: Render will SIGKILL if we don't exit, but this keeps us up as long as possible.
  process.exit(0);
});

process.on('SIGINT', () => {
  // Local Ctrl+C
  console.log('[System] Manual stop requested. Exiting...');
  process.exit(0);
});

// ============================================================
// START THE BOT
// ============================================================
console.log('='.repeat(50));
console.log('  Minecraft AFK Bot v2.3 - Bug Fix Edition');
console.log('='.repeat(50));
console.log(`Server: ${config.server.ip}:${config.server.port}`);
console.log(`Version: ${config.server.version}`);
console.log(`Auto-Reconnect: ${config.utils['auto-reconnect'] ? 'Enabled' : 'Disabled'}`);
console.log('='.repeat(50));

createBot();
