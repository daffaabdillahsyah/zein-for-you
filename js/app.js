(function () {
  "use strict";

  var body = document.body;
  var cfg = window.APP_CONFIG || {};
  var params = new URLSearchParams(location.search);
  var $ = function (id) { return document.getElementById(id); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  // ---- Supabase (loaded lazily so the intro never waits on a CDN) ----
  var _dbPromise = null;
  function getDb() {
    if (_dbPromise) return _dbPromise;
    _dbPromise = new Promise(function (res, rej) {
      if (!cfg.SUPABASE_URL || !cfg.SUPABASE_PUBLISHABLE_KEY) { rej(new Error("no config")); return; }
      if (window.supabase) { res(window.supabase); return; }
      var s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
      s.onload = function () { window.supabase ? res(window.supabase) : rej(new Error("sdk missing")); };
      s.onerror = function () { rej(new Error("cdn blocked")); };
      document.head.appendChild(s);
    }).then(function (sb) { return sb.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY); });
    return _dbPromise;
  }

  // ---- neon heart particles on canvas ----
  var cv = $("fx"), ctx = cv.getContext("2d"), parts = [], raf = null;
  function sizeCanvas() {
    var d = window.devicePixelRatio || 1;
    cv.width = innerWidth * d; cv.height = innerHeight * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  sizeCanvas();
  addEventListener("resize", sizeCanvas);

  function burst(n, opts) {
    opts = opts || {};
    for (var i = 0; i < n; i++) {
      parts.push({
        x: innerWidth * (0.5 + (Math.random() - 0.5) * (opts.spread || 0.3)),
        y: opts.y != null ? opts.y : innerHeight * 0.74,
        vx: (Math.random() - 0.5) * 1.1,
        vy: -(1.3 + Math.random() * 2.1),
        life: 0, ttl: 70 + Math.random() * 50,
        size: 11 + Math.random() * 16,
        hue: Math.random() < 0.5 ? "#ff4d7e" : (Math.random() < 0.5 ? "#46ff8d" : "#ffd36b")
      });
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life++; p.vy += 0.012; p.x += p.vx; p.y += p.vy;
      var a = 1 - p.life / p.ttl;
      if (a <= 0) { parts.splice(i, 1); continue; }
      ctx.globalAlpha = Math.max(0, a);
      ctx.shadowBlur = 14; ctx.shadowColor = p.hue;
      ctx.fillStyle = p.hue;
      ctx.font = p.size + "px serif";
      ctx.fillText("\u2665", p.x, p.y);
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    if (parts.length) raf = requestAnimationFrame(tick);
    else { raf = null; ctx.clearRect(0, 0, cv.width, cv.height); }
  }

  // ---- timeline ----
  var started = false, doneIntro = false;
  function runIntro() {
    if (started) return; started = true;
    body.classList.add("walk");
    var m = $("mover");
    m.addEventListener("animationend", onArrived, { once: true });
    setTimeout(onArrived, 3000);
  }
  var arrived = false;
  function onArrived() {
    if (arrived) return; arrived = true;
    body.classList.remove("walk"); body.classList.add("arrived");
    burst(6, { spread: 0.18 });
    wait(450).then(function () { body.classList.add("rose-dropped"); burst(5, { spread: 0.14 }); return wait(1000); })
             .then(function () { body.classList.add("show-term"); doneIntro = true; });
  }
  function skip() {
    if (doneIntro) return; doneIntro = true;
    body.classList.remove("walk");
    body.classList.add("arrived", "rose-dropped", "show-term");
  }
  $("stage").addEventListener("click", function (ev) {
    if (ev.target.closest(".term")) return;
    if (!doneIntro) skip();
  });

  // ---- shy no ----
  var noBtn = $("noBtn"), toast = $("toast"), nd = 0;
  var lines = ["catch me", "nope", "too slow", "try yes", "almost", "hehe"];
  function dodge() {
    nd++;
    var x = (Math.random() * 2 - 1) * 96, y = (Math.random() * 2 - 1) * 40 - 6;
    noBtn.style.position = "relative";
    var s = Math.max(0.55, 1 - nd * 0.1);
    noBtn.style.transform = "translate(" + x.toFixed(0) + "px," + y.toFixed(0) + "px) scale(" + s.toFixed(2) + ")";
    noBtn.style.opacity = Math.max(0.35, 1 - nd * 0.12);
    toast.textContent = lines[Math.min(nd - 1, lines.length - 1)];
    toast.classList.add("show");
    clearTimeout(dodge._t); dodge._t = setTimeout(function () { toast.classList.remove("show"); }, 1000);
  }
  noBtn.addEventListener("mouseenter", dodge);
  noBtn.addEventListener("touchstart", function (e) { e.preventDefault(); dodge(); }, { passive: false });
  noBtn.addEventListener("click", function (e) { e.preventDefault(); dodge(); });

  // ---- yes ----
  $("yesBtn").addEventListener("click", function () {
    $("yesChk").textContent = "x";
    $("yesBtn").classList.add("checked");
    burst(10, { spread: 0.35 });
    setTimeout(function () {
      body.classList.add("show-form");
      setTimeout(function () { var n = $("nameInput"); if (n) n.focus(); }, 250);
    }, 260);
  });

  // ---- submit ----
  var sending = false;
  $("nameForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    var err = $("err"), name = ($("nameInput").value || "").trim();
    if (!name) { err.textContent = "type your name first :)"; return; }
    // only zein may open this one
    var norm = name.toLowerCase().replace(/[^a-z]/g, "");
    if (norm.indexOf("zein") !== 0) { err.textContent = "aw, this one is only for zein :)"; return; }
    err.textContent = ""; sending = true;
    var b = $("sendBtn"); b.disabled = true; b.textContent = "[ sending... ]";

    // optimistic: show the happy ending fast, let the save finish in the background
    var shown = false;
    function reveal() { if (shown) return; shown = true; finish(); }
    var t = setTimeout(reveal, 750);

    save(name)
      .then(function () { clearTimeout(t); reveal(); })
      .catch(function (ex) {
        console.warn("save failed, kept local copy:", ex);
        try { localStorage.setItem("zein_reply", JSON.stringify({ name: name, answer: "yes", at: Date.now() })); } catch (_) {}
        clearTimeout(t); reveal();
      });
  });
  function save(name) {
    return getDb().then(function (db) {
      return db.from("responses").insert({
        name: name, answer: "yes", question: cfg.QUESTION || null, user_agent: navigator.userAgent
      }).select();
    }).then(function (r) { if (r.error) throw r.error; return r.data; });
  }
  function finish() {
    body.classList.add("is-done");
    burst(18, { spread: 0.5 });
    setTimeout(function () { burst(14, { spread: 0.6 }); }, 650);
    setTimeout(function () { burst(12, { spread: 0.7 }); }, 1300);
  }

  // ---- demo jumps ----
  var demo = params.get("demo");
  function boot() {
    if (demo === "term") body.classList.add("arrived", "rose-dropped", "show-term");
    else if (demo === "form") body.classList.add("arrived", "rose-dropped", "show-term", "show-form");
    else if (demo === "done") body.classList.add("arrived", "rose-dropped", "show-term", "is-done");
    else if (demo === "arrived") body.classList.add("arrived");
    else runIntro();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

  // warm the database client in the background so "send" is instant later
  setTimeout(function () { getDb().catch(function () {}); }, 1500);
})();
