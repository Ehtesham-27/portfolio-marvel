// Fold the decaying tail over the attack. The final sample before the
// loop point leads directly into the first sample of the folded tail.
function foldTail(buffer, seconds) {
  const overlap = Math.floor(buffer.sampleRate * seconds);
  const end = buffer.length - overlap;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const samples = buffer.getChannelData(c);
    for (let i = 0; i < overlap; i++) {
      samples[i] += samples[end + i] * Math.cos(Math.PI * .5 * i / overlap);
    }
  }
  return end / buffer.sampleRate;
}

export function setupSounds(controls) {
  const ctx = new AudioContext();
  const toggle = document.createElement("button");
  toggle.className = "sound-toggle";
  toggle.type = "button";
  toggle.title = "Toggle helmet and hammer sounds";
  document.querySelector(".resume").before(toggle);
  const events = new AbortController();
  const options = {signal: events.signal};
  let enabled = true, active = null, wanted = null;

  function fade(seconds = .32) {
    if (!active) return;
    const {source, gain, start} = active;
    active = null;
    const now = ctx.currentTime;
    const level = .55 * Math.min(1, (now - start) / .015);
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level, now);
    gain.linearRampToValueAtTime(0, now + seconds);
    source.stop(now + seconds);
  }

  function setEnabled(value) {
    enabled = value;
    wanted = null;
    toggle.textContent = value ? "Sound on" : "Sound off";
    toggle.setAttribute("aria-pressed", String(value));
    fade(.025);
  }
  setEnabled(true);
  const clips = ["suit-charge", "thunder"].map(async (name,i) => {
    try {
      const response = await fetch("assets/" + name + ".wav", options);
      if (!response.ok) throw new Error(response.statusText);
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      return {buffer, end:foldTail(buffer, i ? 1.35 : .85)};
    } catch (error) {
      if (!events.signal.aborted) console.warn("Sound unavailable", error);
      return null;
    }
  });

  async function play(index) {
    if (!enabled || document.hidden || active?.index === index) return;
    wanted = index;
    if (ctx.state === "suspended") await ctx.resume().catch(()=>{});
    const clip = await clips[index];
    if (!clip || wanted !== index || active?.index === index || ctx.state !== "running") return;
    fade(.09);
    const source = ctx.createBufferSource();
    source.buffer = clip.buffer;
    source.loop = true;
    source.loopEnd = clip.end;
    const volume = ctx.createGain();
    source.connect(volume).connect(ctx.destination);
    const start = ctx.currentTime;
    volume.gain.setValueAtTime(0, start);
    volume.gain.linearRampToValueAtTime(.55, start + .015);
    source.onended = () => { source.disconnect(); volume.disconnect(); };
    active = {index, source, gain:volume.gain, start};
    source.start(start);
  }

  toggle.onclick = () => setEnabled(!enabled);
  for (const type of ["pointerdown", "keydown", "click"]) {
    document.addEventListener(type, () => {
      if (ctx.state === "suspended") ctx.resume().catch(()=>{});
    }, options);
  }
  controls.forEach((el,i) => {
    function stop() {
      if (wanted === i) wanted = null;
      if (active?.index === i) fade();
    }
    el.addEventListener("pointerleave", stop, options);
    el.addEventListener("pointercancel", stop, options);
    el.addEventListener("blur", () => {
      if (!el.matches(":hover")) stop();
    }, options);
    el.addEventListener("pointerenter", () => play(i), options);
    el.addEventListener("focus", () => {
      if(el.matches(":focus-visible")) play(i);
    }, options);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { wanted = null; fade(.025); }
  }, options);
  return () => {
    events.abort();
    setEnabled(false);
    ctx.close();
    toggle.remove();
  };
}
