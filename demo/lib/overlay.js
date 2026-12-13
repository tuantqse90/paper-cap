// Runs inside the recorded page. Everything the video adds on top of the site
// lives here: the caption band, the cursor, the share card, the fast-forward
// mark. The site itself is not changed, except that the two panels that fill
// the screen height stop above the band instead of under it.
(() => {
  if (window.__demo || window.top !== window) return;
  const BAND = 96; // css px kept free at the bottom for the captions
  const HOT = "#FF5A1F";
  const PAPER = "#F2EFE6";
  const INK = "#0A0A0A";
  const MUTE = "#9A968C";

  const css = `
    html { scroll-behavior: auto !important; }
    body { padding-bottom: ${BAND}px !important; }
    ::-webkit-scrollbar { width: 0 !important; height: 0 !important; }
    @media (min-width: 1800px) {
      .explore .scatter { height: calc(100vh - 132px - ${BAND}px) !important; }
      .explore .treemap { height: calc(100vh - 150px - ${BAND}px) !important; }
    }

    #demo-layer { position: fixed; inset: 0; z-index: 2147483000; pointer-events: none; font-family: var(--font-geist), system-ui, sans-serif; color: ${PAPER}; -webkit-font-smoothing: antialiased; }
    #demo-band { position: absolute; left: 0; right: 0; bottom: 0; height: ${BAND}px; background: ${INK}; border-top: 1px solid #2c2c29; display: flex; align-items: center; padding: 0 58px; gap: 44px; }
    #demo-brand { flex: none; display: flex; align-items: center; gap: 12px; font-size: 23px; font-weight: 800; letter-spacing: -0.02em; white-space: nowrap; }
    #demo-brand i { width: 20px; height: 20px; border: 1.5px solid ${PAPER}; position: relative; display: block; }
    #demo-brand i::after { content: ''; position: absolute; left: 0; bottom: 0; width: 7px; height: 7px; background: ${HOT}; }
    #demo-cap { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; height: 44px; }
    #demo-line { font-size: 31px; line-height: 44px; height: 44px; font-weight: 700; letter-spacing: -0.02em; white-space: nowrap; transition: opacity .25s; }
    #demo-line span { display: inline-block; opacity: 0; transform: translateY(7px); transition: opacity .12s ease-out, transform .16s ease-out, color .25s; margin-right: .26em; }
    #demo-line span.dm-on { opacity: 1; transform: none; color: ${HOT}; }
    #demo-line span.dm-done { opacity: 1; transform: none; color: ${PAPER}; }
    #demo-url { flex: none; font-size: 19px; color: ${MUTE}; white-space: nowrap; }

    #demo-ff { display: none; height: 44px; align-items: center; gap: 14px; font-size: 27px; font-weight: 700; letter-spacing: -0.02em; white-space: nowrap; }
    #demo-ff.dm-show { display: flex; }
    #demo-ff.dm-show + #demo-line { display: none; }
    #demo-ff small { font-size: 16px; font-weight: 700; color: ${INK}; background: ${HOT}; padding: 4px 10px; }

    #demo-cursor { position: absolute; left: 0; top: 0; width: 28px; height: 28px; transform: translate(-200px,-200px); will-change: transform; filter: drop-shadow(0 2px 3px rgba(0,0,0,.6)); }
    #demo-ripple { position: absolute; left: 0; top: 0; width: 46px; height: 46px; margin: -23px 0 0 -23px; border-radius: 50%; border: 3px solid ${HOT}; opacity: 0; }
    #demo-ripple.go { animation: demo-ripple .5s ease-out; }
    @keyframes demo-ripple { 0% { opacity: .95; transform: var(--at) scale(.25) } 100% { opacity: 0; transform: var(--at) scale(1.25) } }

    #demo-card { position: absolute; left: 0; right: 0; top: 0; bottom: ${BAND}px; display: flex; align-items: center; justify-content: center; background: rgba(10,10,10,.93); opacity: 0; transition: opacity .35s; }
    #demo-card.dm-show { opacity: 1; }
    #demo-card img { display: block; width: 1320px; height: auto; border: 1px solid #3a3a36; transform: translateY(14px); transition: transform .45s ease-out; }
    #demo-card.dm-show img { transform: none; }
  `;

  const style = document.createElement("style");
  style.id = "demo-style";
  style.textContent = css;
  const layer = document.createElement("div");
  layer.id = "demo-layer";
  layer.innerHTML = `
    <div id="demo-card"></div>
    <div id="demo-band">
      <div id="demo-brand"><i></i>Paper Cap</div>
      <div id="demo-cap"><div id="demo-ff"><small>Fast forward</small><span></span></div><div id="demo-line"></div></div>
      <div id="demo-url">papercap.nerfdev.com</div>
    </div>
    <div id="demo-ripple"></div>
    <svg id="demo-cursor" viewBox="0 0 26 26"><path d="M4 2 L4 20.5 L8.9 16.2 L12.1 23.6 L15.2 22.3 L12 15 L18.6 15 Z" fill="#fff" stroke="#0A0A0A" stroke-width="1.6" stroke-linejoin="round"/></svg>
  `;
  // The site renders the whole document; the layer sits beside <body> and is put back if it ever drops out.
  const mount = () => {
    if (!document.head || !document.body) return;
    if (!style.isConnected) document.head.appendChild(style);
    if (!layer.isConnected) document.documentElement.appendChild(layer);
  };
  mount();
  document.addEventListener("DOMContentLoaded", mount);
  setInterval(mount, 150);

  const $ = (id) => layer.querySelector(id);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const stageH = () => window.innerHeight - BAND;

  // The cursor follows the real pointer, which the recorder moves a step at a time.
  const cur = { x: -200, y: -200 };
  const place = () => ($("#demo-cursor").style.transform = `translate(${cur.x - 4}px, ${cur.y - 2}px)`);
  window.addEventListener("mousemove", (e) => { cur.x = e.clientX; cur.y = e.clientY; place(); }, true);
  window.addEventListener("mousedown", () => {
    const el = $("#demo-ripple");
    el.style.setProperty("--at", `translate(${cur.x}px, ${cur.y}px)`);
    el.classList.remove("go");
    void el.offsetWidth;
    el.classList.add("go");
  }, true);

  let scrollRun = 0;
  async function scrollToY(y, ms) {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const to = Math.max(0, Math.min(max, y));
    const from = window.scrollY;
    const d = to - from;
    if (Math.abs(d) < 2) return;
    const time = ms ?? Math.min(1500, 480 + Math.abs(d) * 0.5);
    const run = ++scrollRun;
    const start = performance.now();
    await new Promise((done) => {
      const step = (now) => {
        if (run !== scrollRun) return done();
        const t = Math.min(1, (now - start) / time);
        window.scrollTo(0, from + d * ease(t));
        if (t < 1) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });
  }
  /** Scroll until `el` starts `top` px below the top of the picture. */
  const scrollToEl = (el, top = 24, ms) => scrollToY(el.getBoundingClientRect().top + window.scrollY - top, ms);
  /** Make sure `el` shows above the band, with some room around it. */
  async function reveal(el, margin = 70) {
    const r = el.getBoundingClientRect();
    if (r.top < margin) await scrollToY(window.scrollY + r.top - margin * 1.6);
    else if (r.bottom > stageH() - margin) await scrollToY(window.scrollY + Math.min(r.bottom - (stageH() - margin * 1.6), r.top - margin));
  }

  let capRun = 0;
  /** tokens: [{w, t}] with t in seconds from now. Shown a phrase at a time, each word as it is spoken. */
  function caption(tokens, total) {
    const run = ++capRun;
    const line = $("#demo-line");
    const chunks = [];
    let chunk = [];
    let len = 0;
    const LIMIT = 58;
    const flush = () => {
      if (chunk.length) chunks.push(chunk);
      chunk = [];
      len = 0;
    };
    tokens.forEach((tok, i) => {
      const next = tokens[i + 1];
      if (len + tok.w.length + 1 > LIMIT && chunk.length) flush();
      chunk.push(tok);
      len += tok.w.length + 1;
      const end = /[.!?:]$/.test(tok.w);
      const soft = /[,;]$/.test(tok.w);
      if (end || (soft && len > 30) || (next && len + next.w.length > LIMIT)) flush();
    });
    flush();
    const t0 = performance.now();
    chunks.forEach((words) => {
      const startAt = words[0].t * 1000;
      setTimeout(() => {
        if (run !== capRun) return;
        line.textContent = "";
        const spans = words.map((tok) => {
          const span = document.createElement("span");
          span.textContent = tok.w;
          line.appendChild(span);
          return span;
        });
        words.forEach((tok, wi) => {
          setTimeout(() => {
            if (run !== capRun) return;
            if (wi > 0) spans[wi - 1].className = "dm-done";
            spans[wi].className = "dm-on";
          }, Math.max(0, tok.t * 1000 - (performance.now() - t0)));
        });
      }, Math.max(0, startAt - 60));
    });
    setTimeout(() => {
      if (run !== capRun) return;
      line.querySelectorAll("span").forEach((s) => (s.className = "dm-done"));
    }, total * 1000);
    // A line that was said does not stay on screen while nothing is said.
    setTimeout(() => {
      if (run !== capRun) return;
      line.style.opacity = "0";
      setTimeout(() => {
        if (run !== capRun) return;
        line.textContent = "";
        line.style.opacity = "1";
      }, 260);
    }, total * 1000 + 900);
    line.style.opacity = "1";
  }

  window.__demo = {
    BAND,
    caption,
    clearCaption() {
      capRun++;
      $("#demo-line").textContent = "";
    },
    scrollToY,
    scrollToEl,
    reveal,
    ff(on, label) {
      const el = $("#demo-ff");
      el.querySelector("span").textContent = label ?? "";
      el.classList.toggle("dm-show", !!on);
    },
    /** A picture laid over the page: the card a shared link shows. */
    card(src) {
      const el = $("#demo-card");
      if (src) {
        const img = new Image();
        img.onload = () => {
          el.textContent = "";
          el.appendChild(img);
          requestAnimationFrame(() => el.classList.add("dm-show"));
        };
        img.src = src;
      } else el.classList.remove("dm-show");
    },
  };
})();
