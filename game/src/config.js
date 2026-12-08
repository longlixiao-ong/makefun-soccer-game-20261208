// Comet Cup Soccer: every tuning number in one place.
// Canvas is 1280x720. The pitch runs left-right; home attacks right.
(function () {
  'use strict';

  var W = 1280;
  var H = 720;

  var PITCH = {
    left: 110, right: 1170, top: 118, bottom: 602,
    line: '#e9f7ec', stripeA: '#37a854', stripeB: '#2f9e44',
  };
  PITCH.cx = (PITCH.left + PITCH.right) / 2;
  PITCH.cy = (PITCH.top + PITCH.bottom) / 2;
  PITCH.w = PITCH.right - PITCH.left;
  PITCH.h = PITCH.bottom - PITCH.top;

  // Goals sit on the pitch's left and right edges, centred vertically.
  var GOAL = { halfWidth: 62, depth: 26, postR: 5 };

  var TEAM = {
    home: {
      key: 'home', name: 'Crimson Comets', short: 'COM',
      shirt: '#e03131', shorts: '#ffffff', socks: '#e03131',
      trim: '#ffffff', attacksRight: true,
    },
    away: {
      key: 'away', name: 'Azure Arrows', short: 'AZU',
      shirt: '#2563eb', shorts: '#ffffff', socks: '#2563eb',
      trim: '#ffffff', attacksRight: false,
    },
  };

  // 5-a-side: one keeper plus four outfielders. Spots are fractions of the
  // pitch, measured from the team's own goal, so one table serves both sides.
  var FORMATION = [
    { role: 'GK', x: 0.045, y: 0.50, home: true },
    { role: 'DF', x: 0.26, y: 0.28, home: true },
    { role: 'DF', x: 0.26, y: 0.72, home: true },
    { role: 'MF', x: 0.50, y: 0.50, home: true },
    { role: 'FW', x: 0.72, y: 0.50, home: true },
  ];

  var MATCH = {
    // A full match lasts 120 real seconds; the clock runs 0:00 -> 90:00.
    durationSec: 120,
    clockMinutes: 90,
    kickoffPauseSec: 1.1,
    goalPauseSec: 2.6,
    afterGoalKickoffSec: 1.2,
  };

  var BALL = {
    r: 9, friction: 0.985, stopSpeed: 6,
    dribblePush: 150, maxSpeed: 640,
    passSpeed: 430, shootSpeed: 620, shootLift: 260,
    bounce: 0.55, gravity: 900,
  };

  var PLAYER = {
    r: 15, accel: 1500, maxSpeed: 235, sprintMaxSpeed: 305,
    sprintDrain: 34, sprintRegen: 22, tackleReach: 26,
    passCooldown: 0.45, shootCooldown: 0.6,
  };

  var CROWD = { rowsTop: 3, rowsBottom: 3, cols: 64, jumpMs: 900 };

  window.COMET = {
    W: W, H: H, PITCH: PITCH, GOAL: GOAL, TEAM: TEAM,
    FORMATION: FORMATION, MATCH: MATCH, BALL: BALL, PLAYER: PLAYER,
    CROWD: CROWD,
  };
})();
