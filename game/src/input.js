// Comet Cup Soccer: keyboard and mouse. The human drives one player at a
// time (the closest home outfielder to the ball, ringed in gold); the mouse
// sets a run target, or aims a pass/shot at the clicked spot when the human
// has the ball.
(function () {
  'use strict';

  var keys = {};
  var mouse = { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 };
  var pressed = {}; // edge-triggered keys, consumed once per frame

  var KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    KeyJ: 'pass', KeyZ: 'pass',
    KeyK: 'shoot', KeyX: 'shoot',
    KeyP: 'pause', KeyM: 'mute', KeyR: 'restart', Enter: 'start', Space: 'start',
  };

  function install(canvas) {
    window.addEventListener('keydown', function (e) {
      var action = KEYMAP[e.code];
      if (!action) return;
      if (action === 'up' || action === 'down' || action === 'left' ||
          action === 'right' || action === 'start') e.preventDefault();
      if (!keys[action]) pressed[action] = true;
      keys[action] = true;
      if (window.CometAudio) window.CometAudio.unlock();
    });
    window.addEventListener('keyup', function (e) {
      var action = KEYMAP[e.code];
      if (action) keys[action] = false;
    });
    window.addEventListener('blur', function () { keys = {}; });

    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', function (e) {
      if (window.CometAudio) window.CometAudio.unlock();
      var r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      mouse.down = true;
      mouse.clicked = true;
      mouse.clickX = mouse.x;
      mouse.clickY = mouse.y;
    });
    window.addEventListener('mouseup', function () { mouse.down = false; });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  // The direction the human is holding, or null when idle.
  function moveDir() {
    var x = 0, y = 0;
    if (keys.left) x -= 1;
    if (keys.right) x += 1;
    if (keys.up) y -= 1;
    if (keys.down) y += 1;
    if (x === 0 && y === 0) return null;
    var l = Math.sqrt(x * x + y * y);
    return { x: x / l, y: y / l };
  }

  function consumePressed(action) {
    var v = !!pressed[action];
    pressed[action] = false;
    return v;
  }

  function endFrame() {
    pressed = {};
    mouse.clicked = false;
  }

  window.CometInput = {
    install: install,
    keys: keys,
    mouse: mouse,
    moveDir: moveDir,
    consumePressed: consumePressed,
    endFrame: endFrame,
  };
})();
