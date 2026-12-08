// Comet Cup Soccer: every sound is synthesized live with WebAudio.
// No audio files, no network. Created lazily on the first user gesture.
(function () {
  'use strict';

  var ctx = null;
  var muted = false;
  var noiseBuf = null;

  function ensureCtx() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      var len = Math.floor(ctx.sampleRate * 0.7);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch (e) { ctx = null; }
    return ctx;
  }

  function unlock() {
    var c = ensureCtx();
    if (c && c.state === 'suspended') c.resume();
  }

  function tone(freq, dur, type, gain, when) {
    var c = ensureCtx();
    if (!c || muted) return;
    var t0 = c.currentTime + (when || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain || 0.15, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain, filterFreq, when) {
    var c = ensureCtx();
    if (!c || muted || !noiseBuf) return;
    var t0 = c.currentTime + (when || 0);
    var src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    var f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filterFreq || 1200;
    f.Q.value = 0.6;
    var g = c.createGain();
    g.gain.setValueAtTime(gain || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(c.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  // A kick: short low thump, pitch rises a little with power.
  function kick(power) {
    tone(150 + power * 90, 0.09, 'triangle', 0.28);
    noise(0.06, 0.12, 500);
  }

  // A pass: softer, shorter knock.
  function pass() {
    tone(220, 0.06, 'triangle', 0.14);
  }

  // The referee's whistle: two blasts, or one long blast at full time.
  function whistle(long) {
    tone(2350, long ? 0.9 : 0.28, 'square', 0.07);
    tone(2480, long ? 0.9 : 0.28, 'square', 0.05);
    if (!long) {
      tone(2350, 0.3, 'square', 0.07, 0.38);
      tone(2480, 0.3, 'square', 0.05, 0.38);
    }
  }

  // The crowd erupts: a swell of noise plus a little rising cheer tone.
  function cheer() {
    noise(1.6, 0.32, 900);
    noise(1.2, 0.2, 1800, 0.12);
    tone(520, 0.5, 'sine', 0.05, 0.05);
    tone(660, 0.6, 'sine', 0.05, 0.2);
    tone(780, 0.7, 'sine', 0.05, 0.35);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  window.CometAudio = {
    unlock: unlock,
    kick: kick,
    pass: pass,
    whistle: whistle,
    cheer: cheer,
    toggleMute: toggleMute,
    isMuted: function () { return muted; },
  };
})();
