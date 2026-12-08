// Comet Cup Soccer: the match itself. Phases: title -> kickoff -> play ->
// goal / out (throw-in, corner, goal kick) -> kickoff ... -> full time.
// One state object, readable by render.js and by the screenshot stager.
(function () {
  'use strict';

  var C = window.COMET;
  var PH = window.CometPhysics;
  var AI = window.CometAI;
  var IN = window.CometInput;
  var AU = window.CometAudio;

  var CONFETTI_COLORS = ['#ffd43b', '#ff6b6b', '#4dabf7', '#69db7c', '#da77f2', '#ffffff'];

  function makeCrowd() {
    var fans = [];
    var palette = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#da77f2', '#ffa94d', '#ffffff', '#e03131', '#2563eb'];
    var skins = ['#f2c89b', '#d9a066', '#a06a3b', '#f7d7b0', '#8a5a2b'];
    var total = (C.CROWD.rowsTop + C.CROWD.rowsBottom) * C.CROWD.cols;
    for (var i = 0; i < total; i++) {
      fans.push({
        color: palette[i % palette.length],
        skin: skins[(i * 7) % skins.length],
      });
    }
    fans.excite = 0;
    return fans;
  }

  function makePlayers() {
    var players = [];
    for (var t = 0; t < 2; t++) {
      var teamKey = t === 0 ? 'home' : 'away';
      for (var i = 0; i < C.FORMATION.length; i++) {
        players.push(PH.makePlayer(teamKey, C.FORMATION[i], i));
      }
    }
    return players;
  }

  function newState() {
    return {
      phase: 'title',
      time: 0,
      clockSec: 0,
      score: { home: 0, away: 0 },
      players: makePlayers(),
      ball: PH.makeBall(),
      crowd: makeCrowd(),
      confetti: [],
      banner: null,
      bannerT: 0,
      phaseT: 0,
      controlled: null,
      mouseTarget: null,
      lastSwitch: 0,
      muted: false,
      kickoffTeam: 'home',
      scorer: null,
      shieldT: 0, // after a restart, opponents hold off so the ball settles
      clockText: '00:00',
      halfText: '1ST HALF',
    };
  }

  var S = newState();

  function setBanner(text, sub, color, dur) {
    S.banner = { text: text, sub: sub || '', color: color || '#ffd43b' };
    S.bannerT = dur || 1.6;
  }

  function clearBanner() { S.banner = null; S.bannerT = 0; }

  function setPhase(phase) {
    S.phase = phase;
    S.phaseT = 0;
  }

  function startKickoff(team) {
    S.kickoffTeam = team;
    PH.resetPositions(S.players);
    var b = S.ball;
    b.x = C.PITCH.cx; b.y = C.PITCH.cy; b.z = 0;
    b.vx = 0; b.vy = 0; b.vz = 0;
    b.lastTouch = team;
    S.shieldT = 1.0; // kickoff: the other side holds off for a second.
    // The kicking team's forward stands on the ball.
    var fw = null;
    for (var i = 0; i < S.players.length; i++) {
      var p = S.players[i];
      if (p.team === team && p.role === 'FW') fw = p;
    }
    if (fw) {
      var dir = C.TEAM[team].attacksRight ? -1 : 1;
      fw.x = C.PITCH.cx + dir * 24;
      fw.y = C.PITCH.cy;
    }
    S.mouseTarget = null;
    pickControlled();
    setPhase('kickoff');
    setBanner('KICK OFF', C.TEAM[team].name + ' to start', '#ffffff', C.MATCH.kickoffPauseSec);
  }

  function startMatch() {
    S.score.home = 0; S.score.away = 0;
    S.clockSec = 0;
    S.confetti = [];
    S.crowd.excite = 0;
    startKickoff('home');
  }

  // The human drives the home outfielder nearest the ball.
  function pickControlled() {
    var best = AI.closestToBall(S.players, 'home', S.ball);
    if (best && best !== S.controlled) {
      if (S.controlled) S.controlled.controlled = false;
      S.controlled = best;
      best.controlled = true;
    }
  }

  function bestPassTarget(from) {
    var dir = IN.moveDir();
    var fx = dir ? dir.x : from.faceX;
    var fy = dir ? dir.y : from.faceY;
    var best = null, bestScore = -Infinity;
    for (var i = 0; i < S.players.length; i++) {
      var p = S.players[i];
      if (p.team !== from.team || p === from || p.role === 'GK') continue;
      var dx = p.x - from.x, dy = p.y - from.y;
      var d = PH.len(dx, dy);
      if (d < 30 || d > 520) continue;
      var align = (dx * fx + dy * fy) / (d || 1);
      var forward = C.TEAM[from.team].attacksRight ? dx : -dx;
      var score = align * 2 + (forward > 0 ? 0.8 : 0) - d / 600;
      if (score > bestScore) { bestScore = score; best = p; }
    }
    return best;
  }

  function doPass(from) {
    if (from.passCd > 0) return;
    var target = bestPassTarget(from);
    if (!target) return;
    from.passCd = C.PLAYER.passCooldown;
    var lead = 0.25;
    PH.kickBall(from, S.ball,
      target.x + target.vx * lead, target.y + target.vy * lead,
      C.BALL.passSpeed, 0);
    AU.pass();
  }

  function doShoot(from) {
    if (from.shootCd > 0) return;
    from.shootCd = C.PLAYER.shootCooldown;
    var goalX = C.TEAM[from.team].attacksRight ? C.PITCH.right : C.PITCH.left;
    var aimY = C.PITCH.cy + (Math.random() - 0.5) * 70;
    var d = PH.dist(from.x, from.y, goalX, aimY);
    var speed = C.BALL.shootSpeed * (0.85 + Math.min(0.3, d / 1200));
    PH.kickBall(from, S.ball, goalX, aimY, speed,
      C.BALL.shootLift * (0.7 + Math.random() * 0.5));
    AU.kick(Math.min(1, d / 700));
  }

  function doClickShoot(from, x, y) {
    // Clicking where the ball should go: near the enemy goal it is a shot,
    // elsewhere a firm pass in that direction.
    var team = C.TEAM[from.team];
    var goalX = team.attacksRight ? C.PITCH.right : C.PITCH.left;
    var nearGoal = Math.abs(x - goalX) < 200 && Math.abs(y - C.PITCH.cy) < 160;
    if (nearGoal) { doShoot(from); return; }
    if (from.passCd > 0) return;
    from.passCd = C.PLAYER.passCooldown;
    var d = PH.dist(from.x, from.y, x, y);
    var speed = Math.min(C.BALL.passSpeed + 60, 220 + d);
    PH.kickBall(from, S.ball, x, y, speed, 0);
    AU.pass();
  }

  function hasBall(p) {
    return PH.dist(p.x, p.y, S.ball.x, S.ball.y) < C.PLAYER.r + C.BALL.r + 8 &&
      S.ball.z < 20 && PH.len(S.ball.vx, S.ball.vy) < 260;
  }

  function spawnConfetti(x, y) {
    for (var i = 0; i < 130; i++) {
      S.confetti.push({
        x: x, y: y,
        vx: (Math.random() - 0.5) * 420,
        vy: -Math.random() * 380 - 60,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 12,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        life: 1.6 + Math.random() * 0.8,
      });
    }
  }

  function onGoal(scoringTeam) {
    if (S.phase !== 'play') return; // a goal only counts once, in open play.
    S.score[scoringTeam]++;
    S.crowd.excite = 1;
    var gx = scoringTeam === 'home' ? C.PITCH.right : C.PITCH.left;
    spawnConfetti(gx, C.PITCH.cy);
    var team = C.TEAM[scoringTeam];
    setBanner('GOAL!', team.name + '  ' + S.score.home + ' – ' + S.score.away,
      team.shirt, C.MATCH.goalPauseSec);
    AU.cheer();
    AU.whistle(false);
    S.scorer = scoringTeam;
    setPhase('goal');
  }

  function restartAfterOut(kind, side) {
    var b = S.ball;
    var owning = null;
    var label = '';
    if (kind === 'out-top' || kind === 'out-bottom') {
      // Throw-in: the team that did not touch it last throws.
      owning = b.lastTouch === 'home' ? 'away' : 'home';
      label = 'THROW-IN';
      b.x = PH.clamp(b.x, C.PITCH.left + 40, C.PITCH.right - 40);
      // A little infield, so the restart pass has room before the line.
      b.y = kind === 'out-top' ? C.PITCH.top + 36 : C.PITCH.bottom - 36;
    } else {
      // Over a goal line outside the posts: corner or goal kick.
      var attacksLeft = side === 'left';
      var attackingTeam = attacksLeft ? 'away' : 'home';
      if (b.lastTouch === attackingTeam) {
        owning = attackingTeam === 'home' ? 'away' : 'home';
        label = 'GOAL KICK';
        b.x = attacksLeft ? C.PITCH.left + 120 : C.PITCH.right - 120;
        b.y = C.PITCH.cy + (b.y > C.PITCH.cy ? 60 : -60);
      } else {
        owning = attackingTeam;
        label = 'CORNER';
        b.x = side === 'left'
          ? C.PITCH.left + 10
          : C.PITCH.right - 10;
        b.y = b.y < C.PITCH.cy ? C.PITCH.top + 10 : C.PITCH.bottom - 10;
      }
    }
    b.z = 0; b.vx = 0; b.vy = 0; b.vz = 0;
    b.lastTouch = owning;
    S.shieldT = 1.5; // restart: opponents hold off so the taker can settle.
    // The restart taker steps up to the ball.
    var taker = null, bestD = Infinity;
    for (var i = 0; i < S.players.length; i++) {
      var p = S.players[i];
      if (p.team !== owning || p.role === 'GK') continue;
      var d = PH.dist(p.x, p.y, b.x, b.y);
      if (d < bestD) { bestD = d; taker = p; }
    }
    if (taker) {
      taker.x = PH.clamp(b.x + (owning === 'home' ? -34 : 34), C.PITCH.left + 16, C.PITCH.right - 16);
      taker.y = PH.clamp(b.y + 20, C.PITCH.top + 16, C.PITCH.bottom - 16);
      taker.vx = 0; taker.vy = 0;
    }
    setBanner(label, C.TEAM[owning].name + ' ball', '#ffffff', 1.2);
    setPhase('out');
  }

  function updateClockText() {
    var mins = (S.clockSec / C.MATCH.durationSec) * C.MATCH.clockMinutes;
    var m = Math.floor(mins);
    var sec = Math.floor((mins - m) * 60);
    S.clockText = (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
    S.halfText = mins < 45 ? '1ST HALF' : '2ND HALF';
  }

  function stepConfetti(dt) {
    for (var i = S.confetti.length - 1; i >= 0; i--) {
      var pc = S.confetti[i];
      pc.vy += 500 * dt;
      pc.x += pc.vx * dt;
      pc.y += pc.vy * dt;
      pc.rot += pc.vr * dt;
      pc.life -= dt;
      if (pc.life <= 0 || pc.y > C.H) S.confetti.splice(i, 1);
    }
  }

  // `allowActions` is false while the ball is dead (kickoff, goal, restart):
  // players may move to shape, but nobody may pass or shoot until play.
  function stepPlayers(dt, allowActions) {
    for (var i = 0; i < S.players.length; i++) {
      var p = S.players[i];
      if (p.passCd > 0) p.passCd -= dt;
      if (p.shootCd > 0) p.shootCd -= dt;
      if (p === S.controlled) continue;
      AI.decidePlayer(p, S.players, S.ball, S.controlled, dt);
      var wish = AI.consumeWish(p);
      if (!allowActions) continue;
      if (wish === 'shoot' && hasBall(p)) doShoot(p);
      else if (wish === 'pass' && hasBall(p)) doPass(p);
    }
  }

  function stepControlled(dt) {
    var p = S.controlled;
    if (!p) return;
    var dir = IN.moveDir();
    if (dir) {
      S.mouseTarget = null;
      PH.steerPlayer(p, p.x + dir.x * 60, p.y + dir.y * 60, dt, !!IN.keys.sprint);
    } else if (S.mouseTarget) {
      PH.steerPlayer(p, S.mouseTarget.x, S.mouseTarget.y, dt, false);
      if (PH.dist(p.x, p.y, S.mouseTarget.x, S.mouseTarget.y) < 10) S.mouseTarget = null;
    } else {
      PH.steerPlayer(p, p.x, p.y, dt, false);
    }
    // Click: with the ball, aim it; without it, run to the spot.
    if (IN.mouse.clicked) {
      if (hasBall(p)) doClickShoot(p, IN.mouse.clickX, IN.mouse.clickY);
      else S.mouseTarget = { x: IN.mouse.clickX, y: IN.mouse.clickY };
    }
    if (IN.consumePressed('pass') && hasBall(p)) doPass(p);
    if (IN.consumePressed('shoot') && hasBall(p)) doShoot(p);
  }

  function stepBall(dt) {
    var b = S.ball;
    var ev = PH.stepBall(b, dt);
    if (ev === 'goal-home') { onGoal('home'); return; }
    if (ev === 'goal-away') { onGoal('away'); return; }
    if (ev === 'out-top' || ev === 'out-bottom') { restartAfterOut(ev, null); return; }
    if (ev === 'out-left') { restartAfterOut(ev, 'left'); return; }
    if (ev === 'out-right') { restartAfterOut(ev, 'right'); return; }
    // Dribbling contacts. While the restart shield is up, only the team
    // that owns the restart may touch the ball.
    for (var i = 0; i < S.players.length; i++) {
      if (S.shieldT > 0 && S.players[i].team !== b.lastTouch) continue;
      PH.dribbleContact(S.players[i], b, dt);
    }
  }

  function update(dt) {
    S.time += dt;
    if (S.bannerT > 0) {
      S.bannerT -= dt;
      if (S.bannerT <= 0) clearBanner();
    }
    S.crowd.excite = Math.max(0, S.crowd.excite - dt / 3);
    stepConfetti(dt);

    if (IN.consumePressed('mute')) {
      S.muted = AU.toggleMute();
    }

    if (S.phase === 'title') {
      if (IN.consumePressed('start') || IN.mouse.clicked) {
        AU.unlock();
        startMatch();
        AU.whistle(false);
      }
      return;
    }

    if (IN.consumePressed('pause') &&
        (S.phase === 'play' || S.phase === 'kickoff' || S.phase === 'goal' ||
         S.phase === 'out' || S.phase === 'paused')) {
      if (S.phase === 'paused') setPhase(S.pausedFrom || 'play');
      else { S.pausedFrom = S.phase; setPhase('paused'); }
      return;
    }
    if (S.phase === 'paused') return;

    if (S.phase === 'fulltime') {
      if (IN.consumePressed('restart')) { startMatch(); AU.whistle(false); }
      return;
    }

    if (S.phase === 'kickoff') {
      S.phaseT += dt;
      stepPlayers(dt, false);
      if (S.phaseT >= C.MATCH.kickoffPauseSec) {
        clearBanner();
        setPhase('play');
      }
      return;
    }

    if (S.phase === 'goal') {
      S.phaseT += dt;
      stepPlayers(dt, false);
      // The ball stays in the net: no goal is counted twice.
      if (S.phaseT >= C.MATCH.goalPauseSec) {
        startKickoff(S.scorer === 'home' ? 'away' : 'home');
      }
      return;
    }

    if (S.phase === 'out') {
      S.phaseT += dt;
      stepPlayers(dt, false);
      if (S.phaseT >= 1.2) {
        clearBanner();
        setPhase('play');
      }
      return;
    }

    // Phase 'play'.
    S.clockSec += dt;
    if (S.shieldT > 0) S.shieldT -= dt;
    updateClockText();
    S.lastSwitch += dt;
    if (S.lastSwitch > 0.25) {
      S.lastSwitch = 0;
      pickControlled();
    }
    stepControlled(dt);
    stepPlayers(dt, true);
    stepBall(dt);
    if (S.phase === 'play' && S.clockSec >= C.MATCH.durationSec) {
      S.clockSec = C.MATCH.durationSec;
      updateClockText();
      clearBanner();
      AU.whistle(true);
      setPhase('fulltime');
    }
  }

  // Testing / screenshot hook: the whole state, live.
  window.__soccer = S;
  window.CometGame = {
    state: S,
    newState: newState,
    update: update,
    startMatch: startMatch,
    onGoal: onGoal,
  };
})();
