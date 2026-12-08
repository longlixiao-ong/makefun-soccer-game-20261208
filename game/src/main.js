// Comet Cup Soccer: boot and the fixed-step loop. The canvas is always
// 1280x720 internally; CSS scales it to the window.
(function () {
  'use strict';

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var S = window.__soccer;

  window.CometInput.install(canvas);

  // A staged screenshot (`?shot=...`) freezes the simulation after one
  // render, so the capture is a stable frame of the real game.
  var frozen = window.CometShots.stage(S);

  var last = performance.now();
  var STEP = 1 / 60;
  var acc = 0;

  function frame(now) {
    var dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    if (!frozen) {
      acc += dt;
      var n = 0;
      while (acc >= STEP && n < 5) {
        window.CometGame.update(STEP);
        acc -= STEP;
        n++;
      }
      if (n === 5) acc = 0;
    }
    window.CometRender.drawScene(ctx, S);
    if (frozen) {
      // One rendered frame is enough for the screenshot; say so.
      if (!window.__shotReady) window.__shotReady = true;
    }
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
