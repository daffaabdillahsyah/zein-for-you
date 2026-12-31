(function () {
  "use strict";

  var body = document.body;
  var cfg = window.APP_CONFIG || {};
  var params = new URLSearchParams(location.search);

  // ----- Supabase client (guarded so the page still runs with no network) -----
  var db = null;
  try {
    if (window.supabase && cfg.SUPABASE_URL && cfg.SUPABASE_PUBLISHABLE_KEY) {
      db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_PUBLISHABLE_KEY);
    }
  } catch (e) {
    console.warn("Supabase did not start:", e);
  }

  // ----- little helpers -----
  function $(id) { return document.getElementById(id); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  var hearts = $("hearts");
  function popHearts(n) {
    for (var i = 0; i < n; i++) {
      (function (i) {
        setTimeout(function () {
          var h = document.createElement("span");
          h.className = "heart";
          h.textContent = Math.random() > .5 ? "\u2665" : "\u2764";
          h.style.left = (38 + Math.random() * 24) + "%";
          h.style.fontSize = (16 + Math.random() * 16) + "px";
          h.style.animationDuration = (2.2 + Math.random() * 1.2) + "s";
          hearts.appendChild(h);
          setTimeout(function () { h.remove(); }, 3600);
        }, i * 160);
      })(i);
    }
  }

  // ----- the story timeline -----
  var started = false;
  var finishedIntro = false;

  function runIntro() {
    if (started) return;
    started = true;
    body.classList.add("walk");

    // when the cat finishes walking in
    var mover = $("catMover");
    mover.addEventListener("animationend", onArrived, { once: true });
    // safety net in case animationend is missed
    setTimeout(onArrived, 4200);
  }

  var arrivedDone = false;
  function onArrived() {
    if (arrivedDone) return;
    arrivedDone = true;
    body.classList.remove("walk");
    body.classList.add("arrived");
    popHearts(5);

    wait(650)
      .then(function () { body.classList.add("rose-dropped"); popHearts(3); return wait(1500); })
      .then(function () { body.classList.add("show-letter"); finishedIntro = true; });
  }

  // tap anywhere to skip straight to the letter
  function skipIntro() {
    if (finishedIntro) return;
    finishedIntro = true;
    body.classList.remove("walk");
    body.classList.add("arrived", "rose-dropped", "show-letter");
  }
  $("stage").addEventListener("click", function (ev) {
    // do not treat clicks on the letter buttons as a skip
    if (ev.target.closest(".letter")) return;
    if (!finishedIntro) skipIntro();
  });

  // ----- the shy No button -----
  var noBtn = $("noBtn");
  var toast = $("toast");
  var dodges = 0;
  var toastLines = ["catch me if you can", "nope, over here", "too slow", "say yes instead", "almost"];
  function dodge() {
    dodges++;
    var card = noBtn.closest(".letter-card");
    var maxX = Math.min(120, card.clientWidth / 2 - 40);
    var x = (Math.random() * 2 - 1) * maxX;
    var y = (Math.random() * 2 - 1) * 42 - 10;
    noBtn.style.position = "relative";
    noBtn.style.transform = "translate(" + x.toFixed(0) + "px," + y.toFixed(0) + "px)";
    if (dodges > 2) {
      var s = Math.max(0.55, 1 - dodges * 0.12);
      noBtn.style.opacity = Math.max(0.3, 1 - dodges * 0.14);
      noBtn.style.transform += " scale(" + s.toFixed(2) + ")";
    }
    toast.textContent = toastLines[Math.min(dodges - 1, toastLines.length - 1)];
    toast.classList.add("show");
    clearTimeout(dodge._t);
    dodge._t = setTimeout(function () { toast.classList.remove("show"); }, 1100);
  }
  noBtn.addEventListener("mouseenter", dodge);
  noBtn.addEventListener("touchstart", function (e) { e.preventDefault(); dodge(); }, { passive: false });
  noBtn.addEventListener("click", function (e) { e.preventDefault(); dodge(); });

  // ----- Yes -> name form -----
  $("yesBtn").addEventListener("click", function () {
    body.classList.add("show-form");
    popHearts(6);
    setTimeout(function () { var n = $("nameInput"); if (n) n.focus(); }, 300);
  });

  // ----- submit the name -> save -----
  var sending = false;
  $("nameForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    var err = $("err");
    var name = ($("nameInput").value || "").trim();
    if (name.length < 1) {
      err.textContent = "please pop your name in first";
      return;
    }
    err.textContent = "";
    sending = true;
    var btn = $("sendBtn");
    btn.disabled = true;
    btn.textContent = "sending love";

    saveAnswer(name)
      .then(function () { finish(); })
      .catch(function (ex) {
        console.warn("save failed, keeping a local copy:", ex);
        try {
          localStorage.setItem("zein_reply", JSON.stringify({ name: name, answer: "yes", at: Date.now() }));
        } catch (_) {}
        // the gesture matters more than the database: celebrate anyway
        finish();
      });
  });

  function saveAnswer(name) {
    if (!db) return Promise.reject(new Error("no database client"));
    return db.from("responses").insert({
      name: name,
      answer: "yes",
      question: cfg.QUESTION || null,
      user_agent: navigator.userAgent
    }).select().then(function (res) {
      if (res.error) throw res.error;
      return res.data;
    });
  }

  function finish() {
    body.classList.add("is-done");
    popHearts(14);
    setTimeout(function () { popHearts(10); }, 700);
  }

  // ----- demo jumps for previewing: ?demo=letter / form / done -----
  var demo = params.get("demo");

  window.addEventListener("load", function () {
    if (demo === "letter") {
      body.classList.add("arrived", "rose-dropped", "show-letter");
    } else if (demo === "form") {
      body.classList.add("arrived", "rose-dropped", "show-letter", "show-form");
    } else if (demo === "done") {
      body.classList.add("arrived", "rose-dropped", "show-letter", "is-done");
    } else if (demo === "arrived") {
      body.classList.add("arrived", "rose-dropped");
    } else {
      runIntro();
    }
  });
})();
