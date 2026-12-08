// Comet Cup Soccer: ball and player physics, kept free of any rendering.
// The ball has a height z (shots rise, then fall back) and a shadow on the
// ground; players are circles that push the ball when they dribble into it.
(function () {
  'use strict';

  var C = window.COMET;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function dist(ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function len(x, y) { return Math.sqrt(x * x + y * y); }

  function makeBall() {
    return {
      x: C.PITCH.cx, y: C.PITCH.cy, z: 0,
      vx: 0, vy: 0, vz: 0,
      lastTouch: null, // 'home' | 'away' | null
      rolling: false,
    };
  }

  function makePlayer(teamKey, spot, index) {
    var team = C.TEAM[teamKey];
    var fx = team.attacksRight ? spot.x : 1 - spot.x;
    return {
      team: teamKey, role: spot.role, index: index,
      homeX: C.PITCH.left + fx * C.PITCH.w,
      homeY: C.PITCH.top + spot.y * C.PITCH.h,
      x: 0, y: 0, vx: 0, vy: 0,
      faceX: team.attacksRight ? 1 : -1, faceY: 0,
      stamina: 100, sprinting: false,
      passCd: 0, shootCd: 0, controlled: false,
      speedBoost: 1,
    };
  }

  // Place every player on their formation spot, facing the way they attack.
  function resetPositions(players) {
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      p.x = p.homeX; p.y = p.homeY;
      p.vx = 0; p.vy = 0;
      p.faceX = C.TEAM[p.team].attacksRight ? 1 : -1;
      p.faceY = 0;
      p.stamina = 100;
      p.passCd = 0; p.shootCd = 0;
    }
  }

  // Move a player toward (tx, ty) with acceleration; sprinting costs stamina.
  function steerPlayer(p, tx, ty, dt, wantSprint) {
    var dx = tx - p.x, dy = ty - p.y;
    var d = len(dx, dy);
    var max = C.PLAYER.maxSpeed * p.speedBoost;
    var sprinting = false;
    if (wantSprint && p.stamina > 1 && d > 8) {
      max = C.PLAYER.sprintMaxSpeed * p.speedBoost;
      sprinting = true;
      p.stamina = Math.max(0, p.stamina - C.PLAYER.sprintDrain * dt);
    } else {
      p.stamina = Math.min(100, p.stamina + C.PLAYER.sprintRegen * dt);
    }
    p.sprinting = sprinting;
    if (d > 4) {
      var ux = dx / d, uy = dy / d;
      p.vx += ux * C.PLAYER.accel * dt;
      p.vy += uy * C.PLAYER.accel * dt;
      var sp = len(p.vx, p.vy);
      if (sp > max) { p.vx *= max / sp; p.vy *= max / sp; }
      p.faceX = ux; p.faceY = uy;
    } else {
      p.vx *= Math.pow(0.0001, dt);
      p.vy *= Math.pow(0.0001, dt);
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    keepOnPitch(p);
  }

  // Players stay inside the pitch (goal mouths included: keepers may step in).
  function keepOnPitch(p) {
    var m = C.PLAYER.r * 0.6;
    p.x = clamp(p.x, C.PITCH.left + m, C.PITCH.right - m);
    p.y = clamp(p.y, C.PITCH.top + m, C.PITCH.bottom - m);
  }

  // The ball rolls, slows, rises and falls; returns 'goal-home' | 'goal-away'
  // | 'out-left' | 'out-right' | 'out-top' | 'out-bottom' | null.
  function stepBall(b, dt) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    if (b.z > 0 || b.vz !== 0) {
      b.vz -= C.BALL.gravity * dt;
      if (b.z <= 0) { b.z = 0; b.vz = -b.vz * C.BALL.bounce; if (Math.abs(b.vz) < 40) b.vz = 0; }
    }
    var f = Math.pow(C.BALL.friction, dt * 60);
    b.vx *= f; b.vy *= f;
    if (len(b.vx, b.vy) < C.BALL.stopSpeed) { b.vx = 0; b.vy = 0; }
    b.rolling = len(b.vx, b.vy) > 20;

    var gw = C.GOAL.halfWidth;
    var cy = C.PITCH.cy;
    var inMouth = Math.abs(b.y - cy) < gw;
    // A low ball crossing the line inside the mouth is a goal. A ball that
    // clips a post bounces off it; anything else over the line is out.
    if (b.x < C.PITCH.left) {
      if (inMouth && b.z < 26) return 'goal-away';
      if (Math.abs(b.y - (cy - gw)) < 12 || Math.abs(b.y - (cy + gw)) < 12) {
        b.x = C.PITCH.left; b.vx = Math.abs(b.vx) * C.BALL.bounce;
      } else return 'out-left';
    }
    if (b.x > C.PITCH.right) {
      if (inMouth && b.z < 26) return 'goal-home';
      if (Math.abs(b.y - (cy - gw)) < 12 || Math.abs(b.y - (cy + gw)) < 12) {
        b.x = C.PITCH.right; b.vx = -Math.abs(b.vx) * C.BALL.bounce;
      } else return 'out-right';
    }
    if (b.y < C.PITCH.top) return 'out-top';
    if (b.y > C.PITCH.bottom) return 'out-bottom';
    return null;
  }

  // A player dribbling into a loose ball nudges it along; a player standing
  // on the ball traps it. Returns true when the ball is under this player.
  function dribbleContact(p, b, dt) {
    var d = dist(p.x, p.y, b.x, b.y);
    var reach = C.PLAYER.r + C.BALL.r + 2;
    if (d > reach + 6 || b.z > 18) return d < reach;
    var sp = len(p.vx, p.vy);
    if (sp > 30) {
      var ux = (b.x - p.x) / (d || 1), uy = (b.y - p.y) / (d || 1);
      var push = Math.min(C.BALL.dribblePush, sp * 0.9);
      b.vx += ux * push * dt * 8;
      b.vy += uy * push * dt * 8;
      var bs = len(b.vx, b.vy);
      if (bs > C.BALL.maxSpeed) { b.vx *= C.BALL.maxSpeed / bs; b.vy *= C.BALL.maxSpeed / bs; }
      b.lastTouch = p.team;
    } else if (len(b.vx, b.vy) < 60) {
      b.vx *= 0.8; b.vy *= 0.8;
    }
    return d < reach;
  }

  // Kick the ball from a player toward (tx, ty) with a given speed and lift.
  function kickBall(p, b, tx, ty, speed, lift) {
    var dx = tx - p.x, dy = ty - p.y;
    var d = len(dx, dy) || 1;
    b.vx = (dx / d) * speed;
    b.vy = (dy / d) * speed;
    b.vz = lift || 0;
    b.lastTouch = p.team;
    b.x = p.x + (dx / d) * (C.PLAYER.r + C.BALL.r + 2);
    b.y = p.y + (dy / d) * (C.PLAYER.r + C.BALL.r + 2);
  }

  window.CometPhysics = {
    clamp: clamp, dist: dist, len: len,
    makeBall: makeBall, makePlayer: makePlayer, resetPositions: resetPositions,
    steerPlayer: steerPlayer, stepBall: stepBall,
    dribbleContact: dribbleContact, kickBall: kickBall,
  };
})();
