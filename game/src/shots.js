// Comet Cup Soccer: staged screenshots. `?shot=start|play|goal|end` puts the
// real game into a photogenic state and freezes the simulation, so the
// screenshot is a true render of the game's own code, not a mock-up.
// `?seed=N` is accepted and ignored for now: crowd colours are already fixed.
(function () {
  'use strict';

  var C = window.COMET;
  var PH = window.CometPhysics;

  function place(players, team, role, x, y) {
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (p.team === team && p.role === role) {
        p.x = x; p.y = y; p.vx = 0; p.vy = 0;
        p.faceX = team === 'home' ? 1 : -1; p.faceY = 0;
        return p;
      }
    }
    return null;
  }

  function find(players, team, role) {
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (p.team === team && p.role === role) return p;
    }
    return null;
  }

  // A lively mid-match frame: 2-1, 63rd minute, the home forward driving at
  // goal with the ball at his feet and the away keeper set.
  function stagePlay(S) {
    S.phase = 'play';
    S.score.home = 2; S.score.away = 1;
    S.clockSec = (63.4 / 90) * C.MATCH.durationSec;
    S.clockText = '63:24';
    S.halfText = '2ND HALF';
    var P = C.PITCH;
    PH.resetPositions(S.players);
    var fw = place(S.players, 'home', 'FW', P.right - 300, P.cy + 30);
    var mf = place(S.players, 'home', 'MF', P.cx + 120, P.cy - 90);
    place(S.players, 'home', 'DF', P.cx - 120, P.cy + 110);
    place(S.players, 'away', 'DF', P.right - 210, P.cy - 40);
    place(S.players, 'away', 'DF', P.right - 180, P.cy + 120);
    place(S.players, 'away', 'MF', P.cx + 260, P.cy + 40);
    place(S.players, 'away', 'FW', P.cx - 60, P.cy - 60);
    var gk = place(S.players, 'away', 'GK', P.right - 30, P.cy + 10);
    if (gk) gk.faceX = -1;
    var hgk = place(S.players, 'home', 'GK', P.left + 30, P.cy);
    if (hgk) hgk.faceX = 1;
    var b = S.ball;
    b.x = P.right - 260; b.y = P.cy + 18; b.z = 0;
    b.vx = 180; b.vy = -30; b.vz = 0;
    b.lastTouch = 'home';
    if (fw) {
      fw.controlled = true;
      S.controlled = fw;
      fw.faceX = 1; fw.faceY = -0.2;
      fw.stamina = 62;
    }
    if (mf) mf.faceX = 1;
  }

  // The moment after a goal: banner, confetti, crowd on its feet.
  function stageGoal(S) {
    stagePlay(S);
    S.score.home = 3;
    S.clockText = '78:10';
    S.clockSec = (78.2 / 90) * C.MATCH.durationSec;
    S.phase = 'goal';
    S.phaseT = 0.6;
    S.banner = {
      text: 'GOAL!',
      sub: 'Crimson Comets  3 – 1  Azure Arrows',
      color: C.TEAM.home.shirt,
    };
    S.bannerT = 99;
    S.crowd.excite = 1;
    // Confetti already mid-air over the away goal.
    for (var i = 0; i < 90; i++) {
      S.confetti.push({
        x: C.PITCH.right - 120 + (Math.random() - 0.5) * 500,
        y: 120 + Math.random() * 320,
        vx: (Math.random() - 0.5) * 120,
        vy: Math.random() * 120,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 8,
        color: ['#ffd43b', '#ff6b6b', '#4dabf7', '#69db7c', '#ffffff'][i % 5],
        life: 5,
      });
    }
    var b = S.ball;
    b.x = C.PITCH.right + 10; b.y = C.PITCH.cy - 10; b.z = 0;
    b.vx = 0; b.vy = 0; b.vz = 0;
  }

  // Full time: 3-2 to the Comets, the result screen up.
  function stageEnd(S) {
    S.phase = 'fulltime';
    S.score.home = 3; S.score.away = 2;
    S.clockSec = C.MATCH.durationSec;
    S.clockText = '90:00';
    S.halfText = '2ND HALF';
    var P = C.PITCH;
    PH.resetPositions(S.players);
    var b = S.ball;
    b.x = P.cx; b.y = P.cy; b.z = 0;
    b.vx = 0; b.vy = 0; b.vz = 0;
    var fw = find(S.players, 'home', 'FW');
    if (fw) { fw.controlled = true; S.controlled = fw; }
  }

  function stage(S) {
    var q = new URLSearchParams(window.location.search);
    var shot = q.get('shot');
    if (!shot) return false;
    if (shot === 'start') {
      S.phase = 'title';
      PH.resetPositions(S.players);
      var b = S.ball;
      b.x = C.PITCH.cx; b.y = C.PITCH.cy; b.z = 0;
      b.vx = 0; b.vy = 0; b.vz = 0;
      var fw = find(S.players, 'home', 'FW');
      if (fw) { fw.controlled = true; S.controlled = fw; }
    } else if (shot === 'play') stagePlay(S);
    else if (shot === 'goal') stageGoal(S);
    else if (shot === 'end') stageEnd(S);
    else return false;
    return true;
  }

  window.CometShots = { stage: stage };
})();
