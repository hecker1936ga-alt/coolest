function randomMs(minMs, maxMs) {
  return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
}

function setupLeaveRejoin(bot, _createBot, options = {}) {
  let leaveTimer = null;
  let jumpTimer = null;
  let jumpOffTimer = null;
  let stopped = false;

  const minMinutes = Math.max(1, Number(options.minMinutes) || 20);
  const maxMinutes = Math.max(minMinutes, Number(options.maxMinutes) || 60);

  function cleanup() {
    stopped = true;
    if (leaveTimer) clearTimeout(leaveTimer);
    if (jumpTimer) clearTimeout(jumpTimer);
    if (jumpOffTimer) clearTimeout(jumpOffTimer);
    leaveTimer = jumpTimer = jumpOffTimer = null;
  }

  function scheduleNextJump() {
    if (stopped || !bot || !bot.entity) return;

    try {
      bot.setControlState('jump', true);
      jumpOffTimer = setTimeout(() => {
        if (!stopped && bot && bot.entity) {
          bot.setControlState('jump', false);
        }
      }, 300);
    } catch (e) {
      // ignore if disconnected
    }

    const nextJump = randomMs(20000, 5 * 60 * 1000);
    jumpTimer = setTimeout(scheduleNextJump, nextJump);
  }

  function startTimers() {
    cleanup();
    stopped = false;

    const stayTime = randomMs(minMinutes * 60 * 1000, maxMinutes * 60 * 1000);
    console.log(`[AFK] Periodic rejoin scheduled in ${Math.round(stayTime / 60000)}m (${Math.round(stayTime / 1000)}s)`);

    scheduleNextJump();

    leaveTimer = setTimeout(() => {
      if (stopped) return;
      console.log('[AFK] Periodic rejoin timer reached, leaving server...');
      cleanup();
      try {
        bot.quit('Periodic Rejoin');
      } catch (e) {
        // ignore if already closed
      }
    }, stayTime);
  }

  if (bot.entity) {
    startTimers();
  } else {
    bot.once('spawn', startTimers);
  }

  bot.on('end', cleanup);
  bot.on('kicked', cleanup);
  bot.on('error', cleanup);

  return cleanup;
}

module.exports = setupLeaveRejoin;
