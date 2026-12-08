// Comet Cup Soccer: everything the eye sees, drawn on one canvas.
// Big readable scoreboard, marked pitch, two goals with nets, readable kits,
// a ball that reads at speed, and a crowd that jumps when a goal goes in.
(function () {
  'use strict';

  var C = window.COMET;
  var PH = window.CometPhysics;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCrowd(ctx, crowd, t) {
    var cols = C.CROWD.cols;
    for (var s = 0; s < 2; s++) {
      var top = s === 0;
      var y0 = top ? 14 : 624;
      var rows = top ? C.CROWD.rowsTop : C.CROWD.rowsBottom;
      for (var r = 0; r < rows; r++) {
        for (var i = 0; i < cols; i++) {
          var x = 60 + (i + (r % 2) * 0.5) * ((C.W - 120) / cols);
          var y = y0 + r * 26;
          var fan = crowd[(s * rows + r) * cols + i];
          var jump = 0;
          if (crowd.excite > 0) {
            var ph = (t * 6 + i * 0.37 + r) % (Math.PI * 2);
            jump = -Math.abs(Math.sin(ph)) * 14 * crowd.excite;
          }
          ctx.fillStyle = fan.color;
          ctx.beginPath();
          ctx.arc(x, y + jump, 6, 0, Math.PI * 2);
          ctx.fill();
          // Head.
          ctx.fillStyle = fan.skin;
          ctx.beginPath();
          ctx.arc(x, y + jump - 7, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawPitch(ctx) {
    var P = C.PITCH;
    // Mowing stripes.
    var stripes = 10;
    for (var i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? P.stripeA : P.stripeB;
      ctx.fillRect(P.left + (i * P.w) / stripes, P.top, P.w / stripes + 1, P.h);
    }
    ctx.strokeStyle = P.line;
    ctx.lineWidth = 3;
    ctx.strokeRect(P.left, P.top, P.w, P.h);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(P.cx, P.top);
    ctx.lineTo(P.cx, P.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(P.cx, P.cy, 72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = P.line;
    ctx.beginPath();
    ctx.arc(P.cx, P.cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (var s = 0; s < 2; s++) {
      var left = s === 0;
      var x0 = left ? P.left : P.right - 150;
      ctx.strokeRect(x0, P.cy - 110, 150, 220);
      var x1 = left ? P.left : P.right - 58;
      ctx.strokeRect(x1, P.cy - 62, 58, 124);
      // Penalty spot.
      ctx.beginPath();
      ctx.arc(left ? P.left + 104 : P.right - 104, P.cy, 4, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs.
      ctx.beginPath();
      ctx.arc(left ? P.left : P.right, P.top, 14, left ? 0 : Math.PI / 2, left ? Math.PI / 2 : Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(left ? P.left : P.right, P.bottom, 14, left ? -Math.PI / 2 : Math.PI, left ? 0 : Math.PI * 1.5);
      ctx.stroke();
    }
  }

  function drawGoal(ctx, left) {
    var P = C.PITCH;
    var gw = C.GOAL.halfWidth;
    var depth = C.GOAL.depth;
    var xEdge = left ? P.left : P.right;
    var xOut = left ? xEdge - depth : xEdge + depth;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(xEdge, xOut), P.cy - gw, depth, gw * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (var i = 1; i < 5; i++) {
      var y = P.cy - gw + (i * gw * 2) / 5;
      ctx.beginPath(); ctx.moveTo(xOut, y); ctx.lineTo(xEdge, y); ctx.stroke();
    }
    for (var j = 1; j < 3; j++) {
      var x = xOut + ((xEdge - xOut) * j) / 3;
      ctx.beginPath(); ctx.moveTo(x, P.cy - gw); ctx.lineTo(x, P.cy + gw); ctx.stroke();
    }
    // Posts and crossbar.
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(xEdge, P.cy - gw, C.GOAL.postR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(xEdge, P.cy + gw, C.GOAL.postR, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(Math.min(xEdge, xOut) - 2, P.cy - gw - 3, depth + 4, 6);
  }

  function drawPlayer(ctx, p, t) {
    var team = C.TEAM[p.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + C.PLAYER.r * 0.75, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player: gold ring, arrow above, stamina bar below.
    if (p.controlled) {
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, C.PLAYER.r + 5, 0, Math.PI * 2);
      ctx.stroke();
      var bob = Math.sin(t * 5) * 3;
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - C.PLAYER.r - 16 + bob);
      ctx.lineTo(p.x - 8, p.y - C.PLAYER.r - 28 + bob);
      ctx.lineTo(p.x + 8, p.y - C.PLAYER.r - 28 + bob);
      ctx.closePath();
      ctx.fill();
      // Stamina bar.
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      rr(ctx, p.x - 20, p.y + C.PLAYER.r + 8, 40, 6, 3);
      ctx.fill();
      ctx.fillStyle = p.stamina > 30 ? '#69db7c' : '#ffa94d';
      rr(ctx, p.x - 19, p.y + C.PLAYER.r + 9, 38 * (p.stamina / 100), 4, 2);
      ctx.fill();
    }
    // Body: shirt circle, shorts band, number, facing tick.
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(p.x, p.y, C.PLAYER.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, C.PLAYER.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = team.shorts;
    ctx.fillRect(p.x - C.PLAYER.r + 2, p.y + 2, (C.PLAYER.r - 2) * 2, 7);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.index + 1), p.x, p.y - 3);
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + p.faceX * (C.PLAYER.r - 2), p.y + p.faceY * (C.PLAYER.r - 2));
    ctx.lineTo(p.x + p.faceX * (C.PLAYER.r + 6), p.y + p.faceY * (C.PLAYER.r + 6));
    ctx.stroke();
    // Sprint puff.
    if (p.sprinting) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(p.x - p.faceX * 18, p.y - p.faceY * 18, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBall(ctx, b) {
    var lift = b.z;
    var scale = 1 + lift / 260;
    // Shadow shrinks as the ball rises.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 8, 9 * (1 - Math.min(0.5, lift / 300)), 4, 0, 0, Math.PI * 2);
    ctx.fill();
    var y = b.y - lift * 0.55;
    var r = C.BALL.r * scale;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(b.x, y, r, 0, Math.PI * 2);
    ctx.stroke();
    // Pentagon patches so the ball reads while it moves.
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(b.x, y, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x - r * 0.62, y - r * 0.45, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x + r * 0.62, y + r * 0.45, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x + r * 0.55, y - r * 0.55, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
    // Speed streak.
    var sp = PH.len(b.vx, b.vy);
    if (sp > 260) {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x - (b.vx / sp) * 26, y - (b.vy / sp) * 26);
      ctx.lineTo(b.x - (b.vx / sp) * 8, y - (b.vy / sp) * 8);
      ctx.stroke();
    }
  }

  function drawScoreboard(ctx, s) {
    var home = C.TEAM.home, away = C.TEAM.away;
    var cx = C.W / 2;
    // Solid panel: the crowd stands behind it and must not show through.
    ctx.fillStyle = '#0a140e';
    rr(ctx, cx - 250, 18, 500, 64, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    rr(ctx, cx - 250, 18, 500, 64, 10);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = home.shirt;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(home.short, cx - 168, 40);
    ctx.fillStyle = away.shirt;
    ctx.fillText(away.short, cx + 168, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(s.score.home + '  –  ' + s.score.away, cx, 40);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#ffd43b';
    ctx.fillText(s.clockText + '  ·  ' + s.halfText, cx, 68);
  }

  function drawBanner(ctx, text, sub, color) {
    var cx = C.W / 2, cy = C.H / 2 - 40;
    ctx.fillStyle = 'rgba(8,18,12,0.82)';
    var w = Math.max(420, text.length * 34);
    rr(ctx, cx - w / 2, cy - 64, w, 128, 16);
    ctx.fill();
    ctx.strokeStyle = color || '#ffd43b';
    ctx.lineWidth = 3;
    rr(ctx, cx - w / 2, cy - 64, w, 128, 16);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#ffd43b';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(text, cx, cy - 16);
    if (sub) {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText(sub, cx, cy + 32);
    }
  }

  function drawConfetti(ctx, pieces) {
    for (var i = 0; i < pieces.length; i++) {
      var pc = pieces[i];
      ctx.save();
      ctx.translate(pc.x, pc.y);
      ctx.rotate(pc.rot);
      ctx.fillStyle = pc.color;
      ctx.fillRect(-4, -3, 8, 6);
      ctx.restore();
    }
  }

  function drawTitle(ctx, s, t) {
    ctx.fillStyle = 'rgba(6,24,12,0.82)';
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var bob = Math.sin(t * 2) * 6;
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.fillText('COMET CUP', C.W / 2, 190 + bob);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('5-A-SIDE SOCCER', C.W / 2, 262 + bob);
    // The two teams, facing off.
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = C.TEAM.home.shirt;
    ctx.fillText('CRIMSON COMETS', C.W / 2 - 230, 340);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('VS', C.W / 2, 340);
    ctx.fillStyle = C.TEAM.away.shirt;
    ctx.fillText('AZURE ARROWS', C.W / 2 + 230, 340);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('A 90-minute match in two real minutes. First to the final whistle wins.', C.W / 2, 400);
    var pulse = 0.65 + Math.sin(t * 4) * 0.35;
    ctx.fillStyle = 'rgba(255,212,59,' + pulse.toFixed(2) + ')';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO KICK OFF', C.W / 2, 470);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Move: WASD / arrows      Pass: J      Shoot: K      Sprint: Shift (watch stamina)', C.W / 2, 540);
    ctx.fillText('Mouse: click to run there — click where the ball should go when you have it', C.W / 2, 570);
    ctx.fillText('P pause   ·   M mute   ·   R restart after full time', C.W / 2, 600);
  }

  function drawFullTime(ctx, s) {
    ctx.fillStyle = 'rgba(6,24,12,0.86)';
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.fillText('FULL TIME', C.W / 2, 200);
    var home = C.TEAM.home, away = C.TEAM.away;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText(home.short + '  ' + s.score.home + '  –  ' + s.score.away + '  ' + away.short, C.W / 2, 310);
    var result;
    if (s.score.home > s.score.away) result = home.name + ' WIN THE COMET CUP!';
    else if (s.score.away > s.score.home) result = away.name + ' WIN THE COMET CUP!';
    else result = 'A HARD-FOUGHT DRAW';
    ctx.fillStyle = '#69db7c';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(result, C.W / 2, 400);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillText('Goals: ' + home.name + ' ' + s.score.home + ' — ' + away.name + ' ' + s.score.away, C.W / 2, 460);
    var pulse = 0.65 + Math.sin(s.time * 4) * 0.35;
    ctx.fillStyle = 'rgba(255,212,59,' + pulse.toFixed(2) + ')';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('PRESS R TO PLAY AGAIN', C.W / 2, 540);
  }

  function drawPaused(ctx) {
    ctx.fillStyle = 'rgba(6,24,12,0.6)';
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('PAUSED', C.W / 2, C.H / 2);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Press P to resume', C.W / 2, C.H / 2 + 48);
  }

  function drawScene(ctx, s) {
    ctx.clearRect(0, 0, C.W, C.H);
    ctx.fillStyle = '#1d5c2e';
    ctx.fillRect(0, 0, C.W, C.H);
    drawCrowd(ctx, s.crowd, s.time);
    drawPitch(ctx);
    drawGoal(ctx, true);
    drawGoal(ctx, false);
    for (var i = 0; i < s.players.length; i++) drawPlayer(ctx, s.players[i], s.time);
    drawBall(ctx, s.ball);
    drawConfetti(ctx, s.confetti);
    drawScoreboard(ctx, s);
    if (s.banner) drawBanner(ctx, s.banner.text, s.banner.sub, s.banner.color);
    if (s.phase === 'title') drawTitle(ctx, s, s.time);
    else if (s.phase === 'fulltime') drawFullTime(ctx, s);
    else if (s.phase === 'paused') drawPaused(ctx);
    if (s.muted) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('MUTED (M)', C.W - 16, C.H - 16);
    }
  }

  window.CometRender = { drawScene: drawScene };
})();
