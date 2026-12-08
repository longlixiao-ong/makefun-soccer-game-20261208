// Comet Cup Soccer: the brains. Teammates hold a shape and offer passing
// lanes; opponents press the ball, mark goalside, and their keeper tracks
// the ball along the line and rushes a shot that comes close.
(function () {
  'use strict';

  var C = window.COMET;
  var PH = window.CometPhysics;

  // Where a player wants to be when their team has the ball: their formation
  // spot, pushed up the pitch toward the goal they attack, spread wide.
  function attackingSpot(p, ball) {
    var team = C.TEAM[p.team];
    var dir = team.attacksRight ? 1 : -1;
    var push = 90;
    var tx = p.homeX + dir * push;
    var ty = p.homeY;
    // The two forwards drift toward the ball's lane to offer a pass.
    if (p.role === 'FW' || p.role === 'MF') {
      ty = p.homeY * 0.65 + ball.y * 0.35;
      tx = p.homeX + dir * (push + 40);
    }
    return { x: tx, y: ty };
  }

  // Without the ball: drop back toward your own goal, stay goalside of the
  // ball, and keep the shape compact.
  function defendingSpot(p, ball) {
    var team = C.TEAM[p.team];
    var dir = team.attacksRight ? 1 : -1;
    var drop = 70;
    var tx = p.homeX - dir * drop;
    var ty = p.homeY * 0.8 + ball.y * 0.2;
    return { x: tx, y: ty };
  }

  // The keeper shuffles along the goal line tracking the ball, and charges a
  // shot that is heading for the goal mouth.
  function keeperTarget(p, ball) {
    var team = C.TEAM[p.team];
    var goalX = team.attacksRight ? C.PITCH.left + 26 : C.PITCH.right - 26;
    var ty = C.PITCH.cy + (ball.y - C.PITCH.cy) * 0.42;
    ty = PH.clamp(ty, C.PITCH.cy - 58, C.PITCH.cy + 58);
    var dx = ball.x - goalX;
    var closing = team.attacksRight ? ball.vx < -160 : ball.vx > 160;
    var distToGoal = Math.abs(dx);
    if (closing && distToGoal < 260 && Math.abs(ball.y - C.PITCH.cy) < 110) {
      // Rush out to cut the angle.
      var rush = team.attacksRight ? goalX + 70 : goalX - 70;
      return { x: rush, y: ball.y, sprint: true };
    }
    return { x: goalX, y: ty, sprint: false };
  }

  // Pick the outfield player of `teamKey` closest to the ball.
  function closestToBall(players, teamKey, ball) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (p.team !== teamKey || p.role === 'GK') continue;
      var d = PH.dist(p.x, p.y, ball.x, ball.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  // One AI decision per player per frame. `controlled` is the human's player.
  function decidePlayer(p, players, ball, controlled, dt) {
    var team = C.TEAM[p.team];
    var hasBall = ball.lastTouch === p.team &&
      PH.dist(p.x, p.y, ball.x, ball.y) < 46 &&
      PH.len(ball.vx, ball.vy) < 200;
    var target, sprint = false;

    if (p.role === 'GK') {
      target = keeperTarget(p, ball);
      sprint = target.sprint;
    } else if (p === controlled) {
      return; // the human drives this one; input.js steers it.
    } else if (hasBall && p.team === 'away') {
      // The AI with the ball: dribble upfield, pass if pressed, shoot close.
      var goalX = team.attacksRight ? C.PITCH.right : C.PITCH.left;
      var goalY = C.PITCH.cy;
      var distGoal = PH.dist(p.x, p.y, goalX, goalY);
      var presser = closestToBall(players, 'home', ball);
      var pressed = presser && PH.dist(presser.x, presser.y, p.x, p.y) < 70;
      if (distGoal < 240 && p.shootCd <= 0) {
        p.wantShoot = true;
      } else if (pressed && p.passCd <= 0) {
        p.wantPass = true;
      }
      target = { x: goalX, y: goalY + (p.y - goalY) * 0.4 };
      sprint = distGoal > 300;
    } else if (ball.lastTouch === p.team) {
      target = attackingSpot(p, ball);
    } else {
      // Defending: the closest outfielder presses the ball, the rest hold.
      var presser2 = closestToBall(players, p.team, ball);
      if (p === presser2) {
        target = { x: ball.x, y: ball.y };
        sprint = PH.dist(p.x, p.y, ball.x, ball.y) > 120;
      } else {
        target = defendingSpot(p, ball);
      }
    }

    PH.steerPlayer(p, target.x, target.y, dt, sprint);
  }

  // The AI's pass/shoot wishes are consumed by game.js once a frame.
  function consumeWish(p) {
    var w = null;
    if (p.wantShoot) w = 'shoot';
    else if (p.wantPass) w = 'pass';
    p.wantShoot = false;
    p.wantPass = false;
    return w;
  }

  window.CometAI = {
    decidePlayer: decidePlayer,
    consumeWish: consumeWish,
    closestToBall: closestToBall,
    attackingSpot: attackingSpot,
    defendingSpot: defendingSpot,
  };
})();
