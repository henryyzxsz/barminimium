// Five eight-beat phrases at 96 BPM, with a four-second resolve.
const sampleRate = 32000, duration = 24, beat = 5 / 8;
const tau = Math.PI * 2, pitch = n => tau * 440 * 2 ** ((n - 69) / 12);
let recording;

// Render once, in short chunks, so even a seek into a chord preserves its tail.
async function compose() {
  const left = new Float32Array(sampleRate * duration), right = left.slice();
  let seed = 57;
  const noise = () => (seed = seed * 16807 % 2147483647) / 1073741824 - 1;
  const rest = () => new Promise(resolve => setTimeout(resolve, 0));

  function voice(at, length, gain, pan, sample) {
    const start = Math.round(at * sampleRate);
    const stop = Math.min(left.length, start + Math.round(length * sampleRate));
    const l = gain * Math.sqrt(1 - pan), r = gain * Math.sqrt(1 + pan);
    for (let i = start; i < stop; i++) {
      const t = (i - start) / sampleRate;
      const value = sample(t) * Math.min(1, t * 600, (stop - i) / 400);
      left[i] += l * value;
      right[i] += r * value;
    }
  }
  function bell(at, key, gain, pan) {
    const w = pitch(key);
    voice(at, 1.15, gain, pan, t => Math.exp(-5.4 * t) *
      (Math.sin(w * t) + .36 * Math.sin(2.006 * w * t) * Math.exp(-5 * t)
        + .17 * Math.sin(4.12 * w * t) * Math.exp(-33 * t)));
  }
  function brush(at, length, gain, pan, swell = false) {
    let smooth = 0, body = 0;
    voice(at, length, gain, pan, t => {
      smooth += .44 * (noise() - smooth);
      body += .14 * (smooth - body);
      const envelope = swell ? Math.sin(Math.PI * (t / length) ** 2) : Math.exp(-5 * t / length);
      return (smooth - body) * envelope;
    });
  }

  // Root, close keyboard voicing, and a shifting five-note mallet motif.
  const phrases = [
    [38, [57, 61, 64, 66], [78, 81, 76, 73, 76]],
    [35, [54, 57, 61, 62], [78, 73, 81, 78, 76]],
    [31, [54, 57, 59, 62], [74, 78, 81, 83, 81]],
    [33, [55, 59, 62, 64], [76, 74, 71, 76, 73]],
    [38, [54, 57, 59, 64], [74, 76, 78, 81, 86]]
  ];
  for (const [section, [root, chord, melody]] of phrases.entries()) {
    const start = section * 5, final = section === 4;
    if (section) brush(start - .52, .54, .072, .14, true);
    for (const step of (final ? [0, 3] : [0, 2.55, 4, 6.55])) {
      const down = step % 4 === 0;
      chord.forEach((key, i) => {
        const w = pitch(key);
        voice(start + step * beat + .009 * i, final ? 1.94 : 1.34, down ? .052 : .032, (i - 1.5) * .35,
          t => Math.min(1, t * 46) * Math.exp(-(final ? 2 : 3.5) * t) *
            (Math.sin(w * t) + .38 * Math.sin(w * 1.003 * t) + .2 * Math.sin(2 * w * t)));
      });
      const w = pitch(root + (down ? 0 : 7));
      voice(start + step * beat, down ? 1.14 : .45, down ? .19 : .12, 0,
        t => Math.min(1, t * 70) * Math.exp(-(down ? 3.3 : 7) * t) *
          (Math.sin(w * t) + .28 * Math.sin(2 * w * t) + .095 * Math.sin(3 * w * t)));
    }
    await rest();
    melody.forEach((key, i) => {
      const steps = final ? [0, .55, 1, 2, 3] : [0, 1.55, 2.55, 4, 6.55];
      bell(start + steps[i] * beat, key, [.12, .08, .095, .11, .092][i], (i % 2 ? .25 : -.2));
    });
    for (let i = 0; i < (final ? 3 : 8); i++) {
      const at = start + i * beat;
      if (i % 2 === 0) voice(at, .32, .22, 0,
        t => Math.sin(tau * (50 * t + 2.6 * (1 - Math.exp(-35 * t)))) * Math.exp(-16 * t));
      if (i % 2 && section) {
        brush(at + .01, .13, .13, -.12);
        brush(at + .024, .11, .08, .12);
        bell(at, 70, .042, .08);
      }
      if (section || i >= 4) brush(at + .55 * beat, .075, .072, i % 2 ? -.5 : .5);
    }
    await rest();
  }
  // Short stereo reflections and a dotted-eighth echo.
  for (let i = 0; i < left.length; i++) {
    left[i] += .113 * (right[i - 1080] || 0) + .144 * (right[i - 15000] || 0);
    right[i] += .115 * (left[i - 1520] || 0) + .147 * (left[i - 15000] || 0);
    const fade = Math.min(1, (left.length - i) / sampleRate);
    left[i] = fade * Math.tanh(left[i] * 1.3);
    right[i] = fade * Math.tanh(right[i] * 1.3);
  }
  return [left, right];
}

export function createScore() {
  let context, buffer, source, gain, playing = false, offset = 0, rate = 1, anchor = 0;
  function stop() {
    if (!source) return;
    const now = context.currentTime;
    gain.gain.setTargetAtTime(0, now, .004);
    source.stop(now + .025);
    source = null;
  }
  function play() {
    stop();
    if (!playing || !buffer) return;
    const position = offset + rate * (performance.now() - anchor) / 1000;
    if (position >= duration) return;
    source = context.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain = context.createGain();
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(.78, context.currentTime + .012);
    source.connect(gain).connect(context.destination);
    source.start(0, Math.max(0, position));
  }
  async function enable() {
    if (context) return true;
    try {
      const session = context = new AudioContext();
      const [channels] = await Promise.all([recording ??= compose(), session.resume()]);
      if (session !== context) return false;
      buffer = session.createBuffer(2, channels[0].length, sampleRate);
      channels.forEach((samples, i) => buffer.copyToChannel(samples, i));
      play();
      return true;
    } catch { disable(); return false; }
  }
  function disable() {
    stop();
    const session = context;
    context = buffer = null;
    if (session) setTimeout(() => session.close().catch(() => {}), 30);
  }
  return {
    enable, disable,
    sync(t, running, speed = 1) {
      offset = t;
      anchor = performance.now();
      playing = running;
      rate = speed;
      play();
    },
    destroy() { disable(); playing = false; }
  };
}
