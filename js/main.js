// Fabián Carvajal · gulupa: idioma, filtros de la galería, copiar correo e imágenes pendientes
(function () {
  var root = document.documentElement;
  var LANG_KEY = "gulupa-lang";
  var CAT_KEY = "gulupa-cat";

  function get(store, k) { try { return window[store].getItem(k); } catch (e) { return null; } }
  function put(store, k, v) { try { window[store].setItem(k, v); } catch (e) {} }

  // Idioma
  // WhatsApp: el número se arma en partes para que los programas que recogen números no lo encuentren en el código
  function waBase() {
    var p = ["8270", "403", "311", "57"].reverse().join("");
    return "https://api." + "whats" + "app.com/send?phone=" + p + "&text=";
  }
  // Correo: se arma al abrir la página para que los programas que recogen correos no lo encuentren en el código
  function mailAddr() {
    return ["carvajal0", "fabian"].reverse().join("") + String.fromCharCode(64) + "gmail" + "." + "com";
  }
  document.querySelectorAll("[data-mail]").forEach(function (el) {
    var a = mailAddr();
    if (el.tagName === "A") el.setAttribute("href", "mai" + "lto:" + a);
    if (el.hasAttribute("data-copy")) el.setAttribute("data-copy", a);
    if (el.classList.contains("mail")) el.textContent = a;
  });
  function setLang(lang) {
    root.setAttribute("data-lang", lang);
    root.setAttribute("lang", lang);
    document.querySelectorAll(".lang button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.set === lang));
    });
    document.querySelectorAll("[data-alt-" + lang + "]").forEach(function (el) {
      el.setAttribute("alt", el.getAttribute("data-alt-" + lang));
    });
    document.querySelectorAll("[data-aria-" + lang + "]").forEach(function (el) {
      el.setAttribute("aria-label", el.getAttribute("data-aria-" + lang));
    });
    document.querySelectorAll("[data-title-" + lang + "]").forEach(function (el) {
      el.setAttribute("title", el.getAttribute("data-title-" + lang));
    });
    document.querySelectorAll("[data-href-" + lang + "]").forEach(function (el) {
      el.setAttribute("href", el.getAttribute("data-href-" + lang));
    });
    document.querySelectorAll("[data-wa-" + lang + "]").forEach(function (el) {
      el.setAttribute("href", waBase() + el.getAttribute("data-wa-" + lang));
    });
    var t = document.querySelector("meta[name='title-" + lang + "']");
    if (t) document.title = t.content;
    announceCount();
  }

  // Filtros
  var gallery = document.querySelector(".gallery");
  var chips = Array.prototype.slice.call(document.querySelectorAll(".chip"));
  var cats = chips.map(function (c) { return c.dataset.cat; });
  var current = "todo";
  var tiles = gallery ? Array.prototype.slice.call(gallery.children) : [];
  var EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)", EASE_IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";
  var ENTER_DELAYS = [30, 60, 85, 105, 120, 130];
  function inCat(li, cat) { return cat === "todo" || (" " + li.dataset.cats + " ").indexOf(" " + cat + " ") !== -1; }
  function reducedMotion() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }

  // Contadores de los filtros: se calculan con las tarjetas de la galería, así no se desactualizan
  if (gallery) chips.forEach(function (c) {
    var el = c.querySelector(".n");
    if (el) el.textContent = tiles.filter(function (li) { return inCat(li, c.dataset.cat); }).length;
  });

  function announceCount() {
    var s = document.getElementById("filter-status");
    if (!s || !gallery) return;
    var n = tiles.filter(function (li) { return !li.hidden; }).length;
    var en = root.getAttribute("data-lang") === "en";
    var chip = chips.filter(function (c) { return c.dataset.cat === current; })[0];
    var name = chip ? chip.querySelector("[data-l='" + (en ? "en" : "es") + "']").textContent : "";
    if (current === "todo") s.textContent = en ? "Showing all " + n + " projects" : "Mostrando los " + n + " proyectos";
    else s.textContent = en ? "Showing " + n + (n === 1 ? " project" : " projects") + " in " + name : "Mostrando " + n + (n === 1 ? " proyecto" : " proyectos") + " de " + name;
  }

  // Al filtrar, tres grupos se mueven a la vez (unos 300 ms): las tarjetas que salen se desvanecen
  // fuera del flujo, las que se quedan se deslizan a su nuevo lugar y las que entran aparecen en ola.
  // Si se toca otro filtro a mitad de camino, todo sigue desde donde va.
  function setCat(cat, remember, animate) {
    if (cats.indexOf(cat) === -1) cat = "todo";
    if (animate && cat === current) return;
    current = cat;
    chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c.dataset.cat === cat)); });
    if (gallery) {
      var motion = animate && typeof gallery.animate === "function";
      var still = motion && reducedMotion();
      var box = null;
      if (motion) {
        box = gallery.getBoundingClientRect();
        tiles.forEach(function (li) { li._from = li.hidden ? null : li.getBoundingClientRect(); });
        if (gallery.getAnimations) gallery.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
        Array.prototype.slice.call(gallery.querySelectorAll(".ghost")).forEach(function (g) { g.remove(); });
      }
      tiles.forEach(function (li) { li.hidden = !inCat(li, cat); });
      if (motion) {
        var k = 0;
        tiles.forEach(function (li) {
          var from = li._from, shown = !li.hidden;
          li._from = null;
          if (from && !shown) {
            if (still) return;
            var gh = li.cloneNode(true);
            gh.hidden = false; gh.classList.add("ghost");
            gh.setAttribute("aria-hidden", "true"); gh.setAttribute("inert", ""); gh.removeAttribute("data-cats");
            gh.style.left = (from.left - box.left) + "px"; gh.style.top = (from.top - box.top) + "px";
            gh.style.width = from.width + "px"; gh.style.height = from.height + "px";
            gallery.appendChild(gh);
            gh.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.96)" }],
              { duration: 150, easing: EASE_OUT, fill: "forwards" }).onfinish = function () { gh.remove(); };
          } else if (from && shown) {
            if (still) return;
            var to = li.getBoundingClientRect(), dx = from.left - to.left, dy = from.top - to.top;
            if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
              li.style.zIndex = "2"; // la tarjeta que viaja pasa por encima de las que entran
              var mv = li.animate([{ transform: "translate(" + dx + "px, " + dy + "px)" }, { transform: "none" }],
                { duration: 280, easing: EASE_IN_OUT });
              mv.onfinish = mv.oncancel = (function (el) { return function () { el.style.zIndex = ""; }; })(li);
            }
          } else if (!from && shown) {
            var delay = still ? 0 : ENTER_DELAYS[Math.min(k, ENTER_DELAYS.length - 1)];
            k++;
            li.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: "scale(0.96)" }, { opacity: 1, transform: "none" }],
              { duration: still ? 150 : 180, delay: delay, easing: EASE_OUT, fill: "backwards" });
          }
        });
      }
    }
    if (remember) put("sessionStorage", CAT_KEY, cat);
    announceCount();
  }

  setLang(get("localStorage", LANG_KEY) || root.getAttribute("data-lang") || "es");

  if (gallery) {
    var fromHash = location.hash.replace("#", "");
    if (cats.indexOf(fromHash) !== -1) {
      setCat(fromHash, true);
      var g = document.getElementById("trabajo");
      if (g) g.scrollIntoView();
    } else {
      setCat(get("sessionStorage", CAT_KEY) || "todo", false);
    }
  }

  document.addEventListener("click", function (ev) {
    var b = ev.target.closest(".lang button");
    if (b) { setLang(b.dataset.set); put("localStorage", LANG_KEY, b.dataset.set); return; }

    var chip = ev.target.closest(".chip");
    if (chip) { setCat(chip.dataset.cat, true, true); return; }

    var op = ev.target.closest("[data-open]");
    if (op) { if (!op.closest("dialog")) opener = op; openStory(op.getAttribute("data-open")); return; }
    var cl = ev.target.closest("[data-close]");
    if (cl) { cl.closest("dialog").close(); return; }
    if (ev.target.matches && ev.target.matches("dialog.lb")) { ev.target.close(); return; }

    var c = ev.target.closest("[data-copy]");
    if (c) {
      var text = c.getAttribute("data-copy");
      var status = document.getElementById("copy-status");
      var en = root.getAttribute("data-lang") === "en";
      var ok = en ? "Email copied" : "Correo copiado";
      var fail = en ? "Select the email above and copy it" : "Selecciona el correo de arriba y cópialo";
      var done = function (msg) { if (status) status.textContent = msg; };
      try {
        navigator.clipboard.writeText(text).then(function () { done(ok); if (c.classList.contains("copy-btn")) copiedAnim(c); }, function () { selectMail(); done(fail); });
      } catch (e) { selectMail(); done(fail); }
    }
  });

  // Carrusel de inicio: cambia solo cada 10 segundos; se puede pausar, elegir con los puntos o arrastrar
  var hero = document.querySelector(".hero .slides");
  if (hero) {
    var slides = Array.prototype.slice.call(hero.querySelectorAll(".slide"));
    var dots = Array.prototype.slice.call(document.querySelectorAll(".h-dot"));
    var pauseBtn = document.querySelector(".h-pause");
    var cur = 0, timer = null, paused = false, hovering = false;
    // Píldora de los puntos: dos bordes con resorte propio (A izquierdo, B derecho)
    var dotsWrap = document.querySelector(".h-dots"), pill = dotsWrap && dotsWrap.querySelector(".h-pill");
    var pA = { x: 0 }, pB = { x: 0 }, pillIdx = 0;
    function dotC(i) { var d = dots[i]; return d.offsetLeft + d.offsetWidth / 2; }
    function drawPill() { pill.style.transform = "translateX(" + pA.x + "px)"; pill.style.width = Math.max(8, pB.x - pA.x) + "px"; }
    function pillTo(i) {
      var dir;
      if (!pill || i === pillIdx) return;
      pillIdx = i;
      var c = dotC(i), a = c - 10, b = c + 10;
      dir = c < (pA.x + pB.x) / 2 ? -1 : 1; // el borde que va adelante es el rígido
      var fast = [520, 34], soft = [140, 18], ka = dir < 0 ? fast : soft, kb = dir < 0 ? soft : fast;
      pA = spring(pA.x, a, ka[0], ka[1], function (x) { pA.x = x; drawPill(); }, pA);
      pB = spring(pB.x, b, kb[0], kb[1], function (x) { pB.x = x; drawPill(); }, pB);
    }
    function pillSet(i) { if (!pill) return; if (pA.id) cancelAnimationFrame(pA.id); if (pB.id) cancelAnimationFrame(pB.id); pillIdx = i; var c = dotC(i); pA = { x: c - 10 }; pB = { x: c + 10 }; drawPill(); }
    if (pill) { pillSet(0); window.addEventListener("resize", function () { pillSet(cur); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { pillSet(cur); }); }
    function show(k) {
      var prev = cur;
      cur = (k + slides.length) % slides.length;
      pillTo(cur);
      slides.forEach(function (s, i) {
        var on = i === cur;
        s.classList.toggle("is-active", on);
        if (on) { s.removeAttribute("aria-hidden"); s.removeAttribute("tabindex"); }
        else { s.setAttribute("aria-hidden", "true"); s.setAttribute("tabindex", "-1"); }
      });
      dots.forEach(function (d, i) { d.setAttribute("aria-current", String(i === cur)); });
    }
    function schedule() {
      clearInterval(timer); timer = null;
      if (!paused && !hovering && !document.hidden) timer = setInterval(function () { if (!busy && startX === null) show(cur + 1); }, 10000);
    }
    // Paso manual: la imagen nueva entra deslizándose (de derecha a izquierda al avanzar), sin fundido
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var busy = false;
    var finishNow = null; // termina al instante el paso en curso, para que un gesto nuevo nunca quede ignorado
    function place(el, x, anim) {
      el.style.transition = anim ? "transform .4s cubic-bezier(0.23, 1, 0.32, 1)" : "none";
      el.style.visibility = "visible"; el.style.opacity = "1"; el.style.zIndex = "1";
      el.style.transform = "translateX(" + x + "px)";
    }
    function settle(els, k) {
      els.forEach(function (el) { el.style.transition = "none"; });
      show(k);
      void hero.offsetWidth;
      els.forEach(function (el) { el.style.transform = ""; el.style.visibility = ""; el.style.opacity = ""; el.style.zIndex = ""; });
      void hero.offsetWidth;
      els.forEach(function (el) { el.style.transition = ""; });
      busy = false;
      finishNow = null;
    }
    function slideTo(k, dir, fromDx) {
      k = (k + slides.length) % slides.length;
      if (busy && finishNow) finishNow();
      if (k === cur || busy) return;
      if (still) { show(k); return; }
      pillTo(k); // la píldora arranca a la vez que la imagen
      busy = true;
      var W = hero.clientWidth, a = slides[cur], n = slides[k];
      place(a, fromDx || 0, false); place(n, dir * W + (fromDx || 0), false);
      void hero.offsetWidth;
      place(a, -dir * W, true); place(n, 0, true);
      var done = false;
      function fin() { if (done) return; done = true; settle([a, n], k); }
      finishNow = fin;
      n.addEventListener("transitionend", fin, { once: true });
      setTimeout(fin, 700);
    }
    dots.forEach(function (d) { d.addEventListener("click", function () {
      var k = +d.dataset.go; slideTo(k, k > cur ? 1 : -1); schedule();
    }); });
    if (pauseBtn) pauseBtn.addEventListener("click", function () {
      paused = !paused; pauseBtn.setAttribute("aria-pressed", String(paused));
      var en = root.getAttribute("data-lang") === "en";
      pauseBtn.querySelector('[data-l="es"]').textContent = paused ? "Reanudar" : "Pausar";
      pauseBtn.querySelector('[data-l="en"]').textContent = paused ? "Play" : "Pause";
      schedule();
    });
    var area = document.querySelector(".hero");
    area.addEventListener("mouseenter", function () { hovering = true; schedule(); });
    area.addEventListener("mouseleave", function () { hovering = false; schedule(); });
    area.addEventListener("focusin", function () { hovering = true; schedule(); });
    area.addEventListener("focusout", function () { hovering = false; schedule(); });
    document.addEventListener("visibilitychange", schedule);

    // Arrastrar con el mouse o deslizar con el dedo: la imagen sigue el gesto y deja ver la siguiente
    var startX = null, startY = 0, startT = 0, dx = 0, dragging = false, moved = false, peek = null, dir = 0;
    hero.addEventListener("dragstart", function (e) { e.preventDefault(); });
    hero.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (busy && finishNow) finishNow();
      if (busy) return;
      startX = e.clientX; startY = e.clientY; startT = Date.now(); dx = 0; dragging = false; moved = false; peek = null; dir = 0;
    });
    hero.addEventListener("pointermove", function (e) {
      if (startX === null) return;
      dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (!dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        dragging = true; hero.classList.add("is-dragging");
        try { hero.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (!dragging) return;
      var W = hero.clientWidth, d = dx < 0 ? 1 : -1;
      if (d !== dir) {
        if (peek) { peek.style.transform = ""; peek.style.visibility = ""; peek.style.opacity = ""; peek.style.zIndex = ""; }
        dir = d; peek = slides[(cur + d + slides.length) % slides.length];
      }
      place(slides[cur], dx, false);
      place(peek, dir * W + dx, false);
    });
    function endDrag() {
      if (startX === null) return;
      var W = hero.clientWidth, a = slides[cur];
      if (dragging) {
        moved = true;
        // Avanza si el arrastre es largo o si es un gesto rápido (más de 0,11 px por milisegundo)
        var fast = Math.abs(dx) / Math.max(1, Date.now() - startT) > 0.11;
        if (Math.abs(dx) > Math.min(80, W * 0.12) || (fast && Math.abs(dx) > 20)) {
          busy = true;
          var k = (cur + dir + slides.length) % slides.length, n = peek;
          place(a, -dir * W, true); place(n, 0, true);
          var done = false;
          var fin = function () { if (done) return; done = true; settle([a, n], k); };
          finishNow = fin;
          n.addEventListener("transitionend", fin, { once: true });
          setTimeout(fin, 700);
          schedule();
        } else {
          busy = true;
          var p2 = peek;
          place(a, 0, true); if (p2) place(p2, dir * W, true);
          var back = false;
          var finBack = function () { if (back) return; back = true; settle(p2 ? [a, p2] : [a], cur); };
          finishNow = finBack;
          setTimeout(finBack, 450);
        }
      }
      hero.classList.remove("is-dragging");
      startX = null; dragging = false;
    }
    hero.addEventListener("pointerup", endDrag);
    hero.addEventListener("pointercancel", endDrag);
    // si se arrastró, no abrir el proyecto al soltar
    hero.addEventListener("click", function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);

    schedule();
  }

  // Botones flotantes: aparecen al bajar; el de escribir se oculta cuando se ve la sección de contacto
  function onScroll() { root.classList.toggle("scrolled", window.scrollY > window.innerHeight * 0.8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  var contacto = document.getElementById("contacto");
  if (contacto && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { root.classList.toggle("at-contact", es[0].isIntersecting); }).observe(contacto);
  }
  document.addEventListener("click", function (ev) {
    if (!ev.target.closest("[data-top]")) return;
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    var b = document.querySelector(".brand");
    if (b) b.focus({ preventScroll: true });
  });

  // Relatos: ventana con las páginas de cada relato
  var opener = null;
  function openStory(id) {
    var d = document.getElementById(id);
    if (!d || typeof d.showModal !== "function") return;
    var cur = document.querySelector("dialog.lb[open]");
    if (cur && cur !== d) cur.close();
    if (!d.open) d.showModal();
    var body = d.querySelector(".lb-body");
    if (body) body.scrollTop = 0;
    root.classList.add("lb-open");
  }
  document.querySelectorAll("dialog.lb").forEach(function (d) {
    d.addEventListener("close", function () {
      setTimeout(function () {
        if (!document.querySelector("dialog.lb[open]")) {
          root.classList.remove("lb-open");
          if (opener) opener.focus();
        }
      }, 0);
    });
  });


  // Botón «Copiar correo»: tres resortes en paralelo, con los valores del componente Copy button
  // (etiqueta 260/20, ícono 420/18, ancho 300/24; masa 1). Con movimiento reducido, sin rebote.
  var reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function spring(from, to, k, d, onUpdate, state) {
    if (reduceMotion) d = Math.max(d, 2 * Math.sqrt(k));
    var x = from, v = (state && state.v) || 0, last = null, id;
    if (state && state.id) cancelAnimationFrame(state.id);
    state = state || {};
    function frame(t) {
      var dt = last === null ? 1 / 60 : Math.min((t - last) / 1000, 1 / 30); last = t;
      var steps = Math.ceil(dt / (1 / 240)), h = dt / steps;
      for (var s = 0; s < steps; s++) { v += (-k * (x - to) - d * v) * h; x += v * h; }
      state.x = x; state.v = v;
      if (Math.abs(x - to) < 0.001 && Math.abs(v) < 0.001) { onUpdate(to); state.id = 0; state.v = 0; return; }
      onUpdate(x); state.id = requestAnimationFrame(frame);
    }
    state.id = requestAnimationFrame(frame);
    return state;
  }
  document.querySelectorAll(".copy-btn").forEach(function (btn) {
    var label = btn.querySelector(".cb-label"), roll = btn.querySelector(".cb-roll");
    var lines = btn.querySelectorAll(".cb-line"), copyI = btn.querySelector(".cb-copy"), checkI = btn.querySelector(".cb-check");
    var st = { roll: {}, icon: {}, w: {} }, cur = { roll: 0, icon: 0, w: null }, timer = null;
    function widths() { return [lines[0].scrollWidth, lines[1].scrollWidth]; }
    function fit() { var w = widths(); cur.w = btn.classList.contains("is-copied") ? w[1] : w[0]; label.style.width = cur.w + "px"; }
    function setRoll(p) { cur.roll = p; roll.style.transform = "translateY(" + (-p * label.offsetHeight) + "px)"; }
    function setIcon(p) {
      cur.icon = p; var q = Math.max(0, Math.min(1, p));
      copyI.style.opacity = 1 - q; copyI.style.transform = "scale(" + (1 - 0.5 * p) + ") rotate(" + (-40 * p) + "deg)";
      checkI.style.opacity = q; checkI.style.transform = "scale(" + (0.4 + 0.6 * p) + ")";
    }
    function go(on) {
      var w = widths(), target = on ? 1 : 0;
      btn.classList.toggle("is-copied", on);
      lines[0].setAttribute("aria-hidden", String(on)); lines[1].setAttribute("aria-hidden", String(!on));
      st.roll = spring(cur.roll, target, 260, 20, setRoll, st.roll);
      st.icon = spring(cur.icon, target, 420, 18, setIcon, st.icon);
      st.w = spring(cur.w === null ? w[0] : cur.w, on ? w[1] : w[0], 300, 24, function (x) { cur.w = x; label.style.width = x + "px"; }, st.w);
    }
    btn._copied = function () { clearTimeout(timer); go(true); timer = setTimeout(function () { go(false); }, 1800); };
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    new MutationObserver(fit).observe(root, { attributes: true, attributeFilter: ["data-lang"] });
  });
  function copiedAnim(btn) { if (btn._copied) btn._copied(); }

  // Franja de inicio (Word roll): las palabras ruedan letra por letra con resortes y el hueco se ajusta al ancho.
  // Letras 420/26, ancho 320/30, una palabra cada 2,4 s; un solo recorrido que termina en la frase completa.
  var wrSlot = document.querySelector(".wr-slot");
  if (wrSlot) {
    var WR = { es: ["contar", "jugar", "enseñar", "contar, jugar y enseñar"], en: ["tell", "play", "teach", "tell, play and teach"] };
    var wrLang = function () { return root.getAttribute("data-lang") === "en" ? "en" : "es"; };
    var wrCur = null, wrW = { x: 0 }, wrTimer = null, wrIdx = 0;
    var wrMake = function (text) {
      var w = document.createElement("span"); w.className = "wr-w";
      w._c = Array.prototype.map.call(text, function (ch) {
        var c = document.createElement("span"); c.className = "wr-c"; c.textContent = ch === " " ? "\u00a0" : ch; w.appendChild(c); return c;
      });
      return w;
    };
    var wrSetY = function (c, y) { c.style.transform = "translateY(" + (y * 105) + "%)"; c.style.opacity = Math.max(0, Math.min(1, 1 - Math.abs(y) * 0.9)); };
    var wrPlace = function (text, animate) {
      var w = wrMake(text); wrSlot.appendChild(w);
      var width = w.offsetWidth, old = wrCur; wrCur = w;
      if (!animate || reduceMotion) {
        wrSlot.querySelectorAll(".wr-w").forEach(function (x) { if (x !== w) x.remove(); });
        wrW.x = width; wrSlot.style.width = width + "px"; return;
      }
      w._c.forEach(function (c, k) {
        wrSetY(c, 1); var st = {};
        setTimeout(function () { spring(1, 0, 420, 26, function (y) { wrSetY(c, y); }, st); }, (0.06 + k * 0.028) * 1000);
      });
      if (old) {
        old._c.forEach(function (c, k) {
          var st = {};
          setTimeout(function () { spring(0, -1, 420, 26, function (y) { wrSetY(c, y); }, st); }, k * 22);
        });
        setTimeout(function () { old.remove(); }, 1000);
      }
      wrW = spring(wrW.x, width, 320, 30, function (x) { wrW.x = x; wrSlot.style.width = x + "px"; }, wrW);
    };
    var wrNext = function () {
      wrIdx++; var list = WR[wrLang()];
      if (wrIdx >= list.length) return;
      wrPlace(list[wrIdx], true);
      if (wrIdx < list.length - 1) wrTimer = setTimeout(wrNext, 2400);
    };
    // en la portada rueda siempre; en las demás páginas, solo la primera vez de cada visita
    var wrHome = !!wrSlot.closest("h1"), wrSeen = get("sessionStorage", "gulupa-wr") === "1";
    put("sessionStorage", "gulupa-wr", "1");
    var wrStart = function () {
      clearTimeout(wrTimer);
      var st = wrSlot.querySelector(".wr-static"); if (st) st.remove();
      var list = WR[wrLang()];
      if (reduceMotion || (!wrHome && wrSeen)) { wrIdx = list.length - 1; wrPlace(list[wrIdx], false); return; }
      wrIdx = 0; wrPlace(list[0], false);
      wrTimer = setTimeout(wrNext, 2400);
    };
    var wrGo = function () { if (document.fonts && document.fonts.ready) document.fonts.ready.then(wrStart); else wrStart(); };
    // al cambiar de idioma, muestra la frase completa en el idioma nuevo, sin animación
    new MutationObserver(function () { clearTimeout(wrTimer); var list = WR[wrLang()]; wrIdx = list.length - 1; wrPlace(list[wrIdx], false); })
      .observe(root, { attributes: true, attributeFilter: ["data-lang"] });
    if (document.hidden) document.addEventListener("visibilitychange", function once() { if (!document.hidden) { document.removeEventListener("visibilitychange", once); wrGo(); } });
    else wrGo();
  }

  // Botón «Comentarios» del pie (Morph popover de Kokonut UI, MIT, rehecho sin librerías).
  // La forma (ancho, alto y esquinas) usa un resorte de 0,42 s con rebote 0,14; los contenidos entran con 0,2 s.
  // El texto se envía con Web3Forms a la clave de data-key; sin clave, abre el correo de quien escribe.
  document.querySelectorAll("[data-fb]").forEach(function (fb) {
    var shell = fb.querySelector(".fb-shell"), head = fb.querySelector(".fb-head"), open = fb.querySelector(".fb-open");
    var form = fb.querySelector(".fb-form"), ta = form.querySelector("textarea"), send = form.querySelector(".fb-send");
    var bar = form.querySelector(".fb-bar"), sent = fb.querySelector(".fb-sent"), err = fb.querySelector(".fb-err");
    var H = 44, K = 365, D = 33, FADE = "cubic-bezier(.23,1,.32,1)";
    var phase = "idle", st = { w: {}, h: {}, r: {} }, now = { w: 0, h: H, r: 22 }, timer = null;
    if (/Mac|iPhone|iPad/.test(navigator.platform)) fb.querySelector(".fb-mod").textContent = "⌘";
    function draw() { shell.style.width = now.w + "px"; shell.style.height = now.h + "px"; shell.style.borderRadius = now.r + "px"; }
    function idleW() { return head.offsetWidth + 2; }
    function sentW() { return sent.querySelector(".fb-sent-in").offsetWidth + 34; }
    function openW() { return Math.min(340, document.documentElement.clientWidth - 32); }
    function morph(w, h, r) {
      if (reduceMotion) { now = { w: w, h: h, r: r }; draw(); return; }
      st.w = spring(now.w, w, K, D, function (x) { now.w = x; draw(); }, st.w);
      st.h = spring(now.h, h, K, D, function (x) { now.h = x; draw(); }, st.h);
      st.r = spring(now.r, r, K, D, function (x) { now.r = x; draw(); }, st.r);
    }
    function fade(el, on, delay) {
      el.style.transition = on ? "opacity .2s " + FADE + " " + (delay || 0) + "s, transform .2s " + FADE + " " + (delay || 0) + "s, filter .2s " + FADE + " " + (delay || 0) + "s"
                               : "opacity .1s linear, transform .1s linear, filter .1s linear";
      el.style.opacity = on ? "1" : "0"; el.style.transform = on ? "none" : "translateY(4px)"; el.style.filter = on ? "none" : "blur(4px)";
    }
    function setPhase(p) {
      phase = p;
      fb.className = "fb is-" + p + (fb.classList.contains("is-left") ? " is-left" : "");
      open.setAttribute("aria-expanded", String(p === "open" || p === "sending"));
    }
    function fit() { if (phase === "idle") { now.w = idleW(); now.h = H; now.r = 22; draw(); fb.style.width = now.w + "px"; } }
    function show() {
      clearTimeout(timer); err.textContent = "";
      var W = openW();
      // si no cabe hacia la izquierda, crece hacia la derecha
      fb.classList.remove("is-left");
      var r = fb.getBoundingClientRect(); if (r.right - W < 12) fb.classList.add("is-left");
      form.hidden = false; form.style.width = (W - 2) + "px"; form.style.opacity = "1";
      var h = 40 + form.offsetHeight + 2;
      setPhase("open");
      open.hidden = true;
      morph(W, h, 16);
      fade(ta, true, 0.08); fade(bar, true, 0.08);
      ta.focus({ preventScroll: true });
    }
    function hide(back) {
      setPhase("idle");
      fade(ta, false); fade(bar, false);
      head.style.opacity = "1"; sent.style.opacity = "0"; sent.style.filter = "blur(4px)";
      morph(idleW(), H, 22);
      setTimeout(function () { if (phase === "idle") form.hidden = true; }, 120);
      open.hidden = false;
      if (back) open.focus({ preventScroll: true });
    }
    function done() {
      ta.value = ""; send.disabled = true; ta.disabled = false;
      setPhase("sent");
      fade(ta, false); fade(bar, false);
      head.style.opacity = "0";
      sent.style.transition = "opacity .2s " + FADE + " .1s, filter .2s " + FADE + " .1s";
      sent.style.opacity = "1"; sent.style.filter = "none";
      morph(sentW(), H, 22);
      setTimeout(function () { if (phase === "sent") form.hidden = true; }, 120);
      timer = setTimeout(function () { var ae = document.activeElement; hide(!ae || ae === document.body || fb.contains(ae)); }, 1600);
    }
    function submit(e) {
      if (e) e.preventDefault();
      var text = ta.value.trim();
      if (!text || phase !== "open") return;
      var en = root.getAttribute("data-lang") === "en";
      var key = fb.getAttribute("data-key");
      if (!key) {
        location.href = "mai" + "lto:" + mailAddr() + "?subject=" + encodeURIComponent("Comentarios del portafolio") + "&body=" + encodeURIComponent(text);
        done(); return;
      }
      setPhase("sending"); ta.disabled = true; send.disabled = true;
      fetch("https://api.web3forms.com/submit", {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ access_key: key, subject: "Comentarios del portafolio", from_name: "Portafolio gulupa",
          message: text, pagina: location.href, botcheck: form.querySelector(".fb-bot").checked })
      }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.success) throw new Error("no");
        done();
      }).catch(function () {
        setPhase("open"); ta.disabled = false; send.disabled = !ta.value.trim(); ta.focus();
        err.textContent = en ? "It could not be sent. Please try again." : "No se pudo enviar. Inténtalo de nuevo.";
      });
    }
    open.addEventListener("click", show);
    form.addEventListener("submit", submit);
    ta.addEventListener("input", function () { send.disabled = !ta.value.trim() || phase !== "open"; err.textContent = ""; });
    shell.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && phase === "open") { e.stopPropagation(); hide(true); }
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(); }
    });
    document.addEventListener("pointerdown", function (e) { if (phase === "open" && !fb.contains(e.target)) hide(false); });
    function placeholder() { var l = root.getAttribute("data-lang") === "en" ? "en" : "es"; ta.placeholder = ta.getAttribute("data-ph-" + l); }
    placeholder(); setPhase("idle"); form.hidden = true; fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    new MutationObserver(function () { placeholder(); fit(); }).observe(root, { attributes: true, attributeFilter: ["data-lang"] });
  });

  function selectMail() {
    var m = document.querySelector(".mail");
    if (!m || !window.getSelection) return;
    var r = document.createRange(); r.selectNodeContents(m);
    var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
  }

  // Imágenes que todavía no existen: se muestra el espacio reservado
  function markEmpty(img) {
    var f = img.closest(".fig, .tile");
    if (f) f.classList.add("is-empty");
  }
  document.querySelectorAll("img[data-ph]").forEach(function (img) {
    if (img.complete && img.naturalWidth === 0) markEmpty(img);
    img.addEventListener("error", function () { markEmpty(img); });
  });
  // Menú de celular
  var menuBtn = document.querySelector(".menu-btn");
  if (menuBtn) {
    var setMenu = function (open) {
      root.classList.toggle("menu-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
    };
    menuBtn.addEventListener("click", function () { setMenu(!root.classList.contains("menu-open")); });
    document.querySelectorAll(".nav-links a").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("click", function (e) {
      if (root.classList.contains("menu-open") && !e.target.closest(".top")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("menu-open")) { setMenu(false); menuBtn.focus(); }
    });
    var wide = window.matchMedia("(min-width: 1161px)");
    var onWide = function (e) { if (e.matches) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener("change", onWide); else if (wide.addListener) wide.addListener(onWide);
  }
  // Animaciones en video: se mueven solas (salvo con movimiento reducido) y se pueden pausar
  document.querySelectorAll("video[data-anim]").forEach(function (v) {
    var btn = v.parentNode.querySelector(".anim-btn");
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var userPaused = still;
    function sync() { if (btn) btn.classList.toggle("is-paused", v.paused); }
    function tryPlay() { var p = v.play(); if (p && p.catch) p.catch(function () { sync(); }); }
    v.addEventListener("play", sync);
    v.addEventListener("pause", sync);
    if (btn) btn.addEventListener("click", function () {
      if (v.paused) { userPaused = false; tryPlay(); } else { userPaused = true; v.pause(); }
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { if (!userPaused) tryPlay(); }
          else if (!v.paused) { v.pause(); }
        });
      }, { threshold: 0.25 }).observe(v);
    } else if (!userPaused) { tryPlay(); }
    sync();
  });
  // Modo oscuro: el botón guarda la elección; sin elección se sigue el tema del sistema
  var THEME_KEY = "gulupa-theme";
  var themeBtns = document.querySelectorAll(".theme-btn");
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  function applyTheme(t, save) {
    root.setAttribute("data-theme", t);
    if (themeMeta) themeMeta.setAttribute("content", t === "dark" ? "#17111c" : "#f2ebf7");
    themeBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(t === "dark")); });
    if (save) put("localStorage", THEME_KEY, t);
  }
  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light", false);
  themeBtns.forEach(function (b) {
    b.addEventListener("click", function () { applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true); });
  });
  if (window.matchMedia) {
    var sys = window.matchMedia("(prefers-color-scheme: dark)");
    var onSys = function (e) { var saved = get("localStorage", THEME_KEY); if (saved !== "light" && saved !== "dark") applyTheme(e.matches ? "dark" : "light", false); };
    if (sys.addEventListener) sys.addEventListener("change", onSys); else if (sys.addListener) sys.addListener(onSys);
  }
  // Tienda: las miniaturas cambian la foto principal del producto
  document.querySelectorAll(".pm-thumbs").forEach(function (g) {
    var main = g.parentNode.querySelector(".pm-main");
    if (!main) return;
    g.addEventListener("click", function (e) {
      var b = e.target.closest(".pm-thumb");
      if (!b) return;
      main.srcset = b.getAttribute("data-srcset");
      main.src = b.getAttribute("data-src");
      main.style.objectPosition = b.getAttribute("data-pos") || "50% 50%";
      ["es", "en"].forEach(function (l) { main.setAttribute("data-alt-" + l, b.getAttribute("data-main-alt-" + l)); });
      main.alt = main.getAttribute("data-alt-" + (root.getAttribute("data-lang") === "en" ? "en" : "es"));
      g.querySelectorAll(".pm-thumb").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
  });
  // Tienda: galería emergente con las fotos grandes del producto
  var pg = document.getElementById("galeria-tienda");
  if (pg) {
    var pgItems = [], pgIdx = 0;
    var pgImg = pg.querySelector(".pg-img"), pgName = pg.querySelector(".pg-name"), pgCount = pg.querySelector(".pg-count");
    var pgPrev = pg.querySelector(".pg-prev"), pgNext = pg.querySelector(".pg-next");
    var pgShow = function (i) {
      pgIdx = (i + pgItems.length) % pgItems.length;
      var it = pgItems[pgIdx];
      pgImg.setAttribute("srcset", it.srcset || "");
      pgImg.setAttribute("src", it.src);
      pgImg.setAttribute("data-alt-es", it.es);
      pgImg.setAttribute("data-alt-en", it.en);
      pgImg.alt = root.getAttribute("data-lang") === "en" ? it.en : it.es;
      var many = pgItems.length > 1;
      pgPrev.hidden = !many; pgNext.hidden = !many;
      pgCount.textContent = many ? (pgIdx + 1) + " / " + pgItems.length : "";
    };
    document.querySelectorAll(".pm-open").forEach(function (b) {
      b.addEventListener("click", function () {
        var li = b.closest(".product");
        var th = li.querySelectorAll(".pm-thumb");
        pgItems = [];
        var start = 0;
        if (th.length) {
          th.forEach(function (t, k) {
            pgItems.push({ src: t.getAttribute("data-src"), srcset: t.getAttribute("data-srcset"), es: t.getAttribute("data-main-alt-es"), en: t.getAttribute("data-main-alt-en") });
            if (t.getAttribute("aria-pressed") === "true") start = k;
          });
        } else {
          var m = li.querySelector(".pm-main");
          pgItems.push({ src: m.getAttribute("src"), srcset: m.getAttribute("srcset"), es: m.getAttribute("data-alt-es"), en: m.getAttribute("data-alt-en") });
        }
        if (b.hasAttribute("data-start")) start = parseInt(b.getAttribute("data-start"), 10) || 0;
        pgName.innerHTML = li.querySelector("h2, h3").innerHTML;
        pgShow(start);
      });
    });
    pgPrev.addEventListener("click", function () { pgShow(pgIdx - 1); });
    pgNext.addEventListener("click", function () { pgShow(pgIdx + 1); });
    pg.addEventListener("keydown", function (e) {
      if (pgItems.length < 2) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); pgShow(pgIdx - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); pgShow(pgIdx + 1); }
    });
    var pgX = null;
    var pgFig = pg.querySelector(".pg-fig");
    pgFig.addEventListener("pointerdown", function (e) { pgX = e.clientX; });
    pgFig.addEventListener("pointerup", function (e) {
      if (pgX === null || pgItems.length < 2) { pgX = null; return; }
      var dx = e.clientX - pgX; pgX = null;
      if (Math.abs(dx) > 40) pgShow(pgIdx + (dx < 0 ? 1 : -1));
    });
    pgFig.addEventListener("pointercancel", function () { pgX = null; });

    // Lupa de vidrio: sigue el puntero con dos resortes (x, y) y aparece con otro (escala).
    // Con mouse aparece al pasar sobre la foto; en pantallas táctiles, al mantenerla presionada.
    var lens = pg.querySelector(".lens"), layers = lens.querySelectorAll(".lens-l");
    var ZOOM = [2.5]; // un solo aumento, nítido hasta el borde
    var lx = {}, ly = {}, ls = {}, lPos = { x: 0, y: 0 }, lScale = 0.5, lOn = false, lTouch = false, holdT = null, holding = false;
    function lensDraw() {
      var r = pgImg.getBoundingClientRect(), f = pgFig.getBoundingClientRect(), d = lens.offsetWidth;
      var cx = lPos.x + r.left - f.left, cy = lPos.y + r.top - f.top;
      if (lTouch) {
        // con el dedo, la lupa sube por encima de él para que no tape lo que se amplía;
        // si no cabe arriba, se corre hacia el lado con más espacio
        var s = pgFig.parentElement.getBoundingClientRect(), m = 6, A = d / 2 + 40;
        var top = s.top - f.top + d / 2 + m, left = s.left - f.left + d / 2 + m, right = s.right - f.left - d / 2 - m;
        var ty = cy - A, def = Math.max(0, top - ty), k = Math.min(1, def / A);
        var dir = (cx - left) > (right - cx) ? -1 : 1;
        cx = Math.max(left, Math.min(right, cx + dir * k * (d / 2 + 48)));
        cy = Math.max(top, ty);
      }
      lens.style.transform = "translate(" + cx + "px," + cy + "px) scale(" + lScale + ")";
      lens.style.opacity = Math.max(0, Math.min(1, (lScale - 0.5) / 0.5));
      for (var i = 0; i < layers.length; i++) {
        var z = ZOOM[i];
        layers[i].style.backgroundSize = (r.width * z) + "px " + (r.height * z) + "px";
        layers[i].style.backgroundPosition = (d / 2 - lPos.x * z) + "px " + (d / 2 - lPos.y * z) + "px";
      }
    }
    function lensSrc() {
      // la versión más grande de la foto, para que el aumento se vea nítido
      var u = pgImg.getAttribute("src"), best = 0;
      (pgImg.getAttribute("srcset") || "").split(",").forEach(function (c) { var p = c.trim().split(/\s+/), w = parseInt(p[1], 10) || 0; if (p[0] && w > best) { best = w; u = p[0]; } });
      // si hay versión de alta resolución (fotos de 2400 px), va encima y se ve en cuanto carga
      var m = /img\/tienda\/([a-z0-9-]+)\.webp$/.exec(u), hi = "";
      if (m && zoomSet.indexOf(m[1]) > -1) hi = 'url("img/tienda/' + m[1] + '-zoom.webp"), ';
      for (var i = 0; i < layers.length; i++) layers[i].style.backgroundImage = hi + 'url("' + u + '")'; }
    var zoomSet = (pg.getAttribute("data-zoom") || "").split(" ");
    function lensMove(e, jump) {
      var r = pgImg.getBoundingClientRect();
      var x = Math.max(0, Math.min(r.width, e.clientX - r.left)), y = Math.max(0, Math.min(r.height, e.clientY - r.top));
      if (jump || reduceMotion) { lPos.x = x; lPos.y = y; if (lx.id) cancelAnimationFrame(lx.id); if (ly.id) cancelAnimationFrame(ly.id); lx = {}; ly = {}; lensDraw(); return; }
      lx = spring(lPos.x, x, 320, 30, function (v) { lPos.x = v; lensDraw(); }, lx);
      ly = spring(lPos.y, y, 320, 30, function (v) { lPos.y = v; lensDraw(); }, ly);
    }
    function lensShow(on) {
      if (on === lOn) return; lOn = on;
      pgFig.classList.toggle("lens-on", on);
      if (on) lensSrc();
      if (reduceMotion) { lScale = on ? 1 : 0.5; lensDraw(); return; }
      ls = spring(lScale, on ? 1 : 0.5, 420, 26, function (v) { lScale = v; lensDraw(); }, ls);
    }
    function inImg(e) { var r = pgImg.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }
    pgFig.addEventListener("pointermove", function (e) {
      if (e.pointerType === "mouse" || e.pointerType === "pen") {
        var inside = inImg(e);
        if (inside && !lOn) { lTouch = false; lensMove(e, true); lensShow(true); }
        else if (!inside && lOn) lensShow(false);
        if (inside) lensMove(e);
      } else if (holding) { e.preventDefault(); lensMove(e); }
      else if (holdT && pgX !== null && Math.abs(e.clientX - pgX) > 8) { clearTimeout(holdT); holdT = null; }
    });
    pgFig.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") lensShow(false); });
    pgFig.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "touch" || !inImg(e)) return;
      clearTimeout(holdT);
      holdT = setTimeout(function () { holding = true; lTouch = true; pgX = null; pgFig.style.touchAction = "none"; lensMove(e, true); lensShow(true); }, 260);
    });
    function endHold() { clearTimeout(holdT); holdT = null; if (holding) { holding = false; pgFig.style.touchAction = ""; lensShow(false); } }
    pgFig.addEventListener("pointerup", endHold);
    pgFig.addEventListener("pointercancel", endHold);
    pgFig.addEventListener("contextmenu", function (e) { if (holding) e.preventDefault(); });
    pgImg.addEventListener("load", function () { if (lOn) lensSrc(); });
    pg.addEventListener("close", function () { lensShow(false); });
  }
  // Portada: fila de productos con flechas
  var mTrack = document.getElementById("mini-track");
  if (mTrack) {
    var mPrev = document.querySelector(".ms-prev"), mNext = document.querySelector(".ms-next");
    var mSlider = mTrack.parentNode;
    var mReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var mSync = function () {
      var max = mTrack.scrollWidth - mTrack.clientWidth - 2;
      mPrev.disabled = mTrack.scrollLeft <= 2;
      mNext.disabled = mTrack.scrollLeft >= max;
      var media = mTrack.querySelector(".mp-media");
      if (media) mSlider.style.setProperty("--mp-h", media.offsetHeight + "px");
    };
    var mStep = function (dir) {
      var li = mTrack.querySelector("li");
      var step = li ? li.getBoundingClientRect().width + parseFloat(getComputedStyle(mTrack).columnGap || 16) : mTrack.clientWidth * 0.8;
      mTrack.scrollBy({ left: dir * step, behavior: mReduce ? "auto" : "smooth" });
    };
    mPrev.addEventListener("click", function () { mStep(-1); });
    mNext.addEventListener("click", function () { mStep(1); });
    mTrack.addEventListener("scroll", function () { window.requestAnimationFrame(mSync); }, { passive: true });
    window.addEventListener("resize", mSync);
    window.addEventListener("load", mSync);
    mSync();
  }

  // Videos decorativos (franja «en manada»): se reproducen sin sonido solo mientras se ven, y nunca con movimiento reducido
  (function () {
    var vids = document.querySelectorAll("video[data-autoplay]");
    if (!vids.length) return;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { v.preload = "auto"; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.15 });
    vids.forEach(function (v) { v.muted = true; io.observe(v); });
  })();
})();
