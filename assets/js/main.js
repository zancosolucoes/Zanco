/* Zanco: comportamento do protótipo */
(function () {
  "use strict";

  /* Dados de contato. Número com DDI e DDD, só com dígitos: +55 (19) 93619-7147. */
  var CONFIG = {
    whatsapp: "5519936197147",
    defaultMessage: "Olá! Vim pelo site da Zanco e preciso de ajuda com um equipamento."
  };

  var root = document.documentElement;
  var hasMotion = root.classList.contains("motion");
  if (hasMotion) root.dataset.motionReady = "";

  function waUrl(message) {
    return "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(message);
  }

  function setWhatsapp(link, message) {
    link.href = waUrl(message);
    link.target = "_blank";
    link.rel = "noopener";
  }

  /* Sem JavaScript, esses links continuam levando à seção de contato. */
  document.querySelectorAll("[data-whatsapp]").forEach(function (link) {
    setWhatsapp(link, CONFIG.defaultMessage);
  });

  /* Revelação ao rolar */
  function initReveal() {
    document.querySelectorAll("[data-reveal-stagger]").forEach(function (group) {
      var step = Number(group.dataset.revealStagger) || 80;
      group.querySelectorAll("[data-reveal]").forEach(function (el, i) {
        if (!el.dataset.revealDelay) el.dataset.revealDelay = String(i * step);
      });
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.style.transitionDelay = (el.dataset.revealDelay || 0) + "ms";
        el.classList.add("is-in");
        observer.unobserve(el);
        el.addEventListener("transitionend", function () { el.style.transitionDelay = ""; }, { once: true });
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });

    document.querySelectorAll("[data-reveal]").forEach(function (el) { observer.observe(el); });
  }

  /* Parallax leve, calculado só para o que está visível */
  function initParallax() {
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-parallax-x]"));
    if (!els.length) return;
    var mobile = matchMedia("(max-width: 767px)");
    var visible = new Set();
    var queued = false;

    /* Observa o elemento pai: um item deslocado para fora de um pai com overflow
       escondido deixaria de ser detectado e ficaria preso fora da tela. */
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        els.forEach(function (el) {
          if (el.parentElement !== entry.target) return;
          if (entry.isIntersecting) visible.add(el);
          else visible.delete(el);
        });
      });
      request();
    }, { rootMargin: "20% 0px" });
    els.forEach(function (el) { io.observe(el.parentElement); });

    function request() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }

    function update() {
      queued = false;
      var factor = mobile.matches ? 0.5 : 1;
      visible.forEach(function (el) {
        var box = el.parentElement.getBoundingClientRect();
        var distance = Math.max(0, box.top + 200 - innerHeight * 0.6);
        el.style.translate = (distance * Number(el.dataset.parallaxX) * factor).toFixed(1) + "px 0";
      });
    }

    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request, { passive: true });
  }

  /* Menu suspenso e menu mobile */
  function initNav() {
    var nav = document.querySelector(".nav");
    var backdrop = document.querySelector(".nav-backdrop");
    var dropdowns = Array.prototype.slice.call(nav.querySelectorAll(".nav__dropdown"));
    var mobileMenu = nav.querySelector(".nav__menu");
    var closeTimer;

    function open(target) {
      clearTimeout(closeTimer);
      backdrop.classList.toggle("is-visible", !!target);
      dropdowns.forEach(function (dd) {
        var isTarget = dd === target;
        dd.querySelector("button").setAttribute("aria-expanded", String(isTarget));
        dd.querySelector(".nav__panel").hidden = !isTarget;
      });
    }

    dropdowns.forEach(function (dd) {
      var trigger = dd.querySelector("button");
      trigger.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "mouse") open(dd);
      });
      dd.addEventListener("pointerenter", function () { clearTimeout(closeTimer); });
      dd.addEventListener("pointerleave", function () {
        closeTimer = setTimeout(function () { open(); }, 160);
      });
      trigger.addEventListener("click", function () {
        open(trigger.getAttribute("aria-expanded") === "true" ? undefined : dd);
      });
      trigger.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowDown") return;
        e.preventDefault();
        open(dd);
        var first = dd.querySelector(".nav__panel a");
        if (first) first.focus();
      });
      dd.querySelectorAll(".nav__panel a").forEach(function (link) {
        link.addEventListener("click", function () { open(); });
      });
    });

    nav.querySelectorAll(".nav__links > li > a").forEach(function (link) {
      link.addEventListener("pointerenter", function () { open(); });
    });

    nav.addEventListener("focusout", function (e) {
      if (e.relatedTarget && !nav.contains(e.relatedTarget)) open();
    });

    document.addEventListener("click", function (e) {
      if (nav.contains(e.target)) return;
      open();
      mobileMenu.removeAttribute("open");
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      var active = dropdowns.find(function (dd) {
        return dd.querySelector("button").getAttribute("aria-expanded") === "true";
      });
      if (active) {
        open();
        active.querySelector("button").focus();
      }
      if (mobileMenu.open) {
        mobileMenu.open = false;
        mobileMenu.querySelector("summary").focus();
      }
    });

    mobileMenu.addEventListener("toggle", function () {
      mobileMenu.querySelector("summary").setAttribute("aria-label", mobileMenu.open ? "Fechar menu" : "Abrir menu");
    });
    mobileMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { mobileMenu.open = false; });
    });

    matchMedia("(max-width: 1023px)").addEventListener("change", function () {
      open();
      mobileMenu.open = false;
    });
  }

  /* Tabela de horários: destaca o dia de hoje e diz se a loja está aberta agora.
     Usa o horário de Brasília, para o resultado não mudar com o fuso de quem visita. */
  function initHours() {
    var box = document.querySelector("[data-hours]");
    if (!box) return;
    var status = box.querySelector("[data-hours-status]");
    var rows = box.querySelectorAll("tr[data-day]");
    var DAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

    function nowInBrasilia() {
      var parts = {};
      new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Sao_Paulo", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
      }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
      return { day: DAYS[parts.weekday], minutes: Number(parts.hour) * 60 + Number(parts.minute) };
    }

    function toMinutes(hhmm) {
      var t = hhmm.split(":");
      return Number(t[0]) * 60 + Number(t[1]);
    }

    function update() {
      var now;
      try { now = nowInBrasilia(); } catch (e) { return; }
      var isOpen = false;
      rows.forEach(function (row) {
        var today = Number(row.dataset.day) === now.day;
        row.classList.toggle("is-today", today);
        if (today) row.setAttribute("aria-current", "date");
        else row.removeAttribute("aria-current");
        if (today && row.dataset.open && row.dataset.close) {
          isOpen = now.minutes >= toMinutes(row.dataset.open) && now.minutes < toMinutes(row.dataset.close);
        }
      });
      status.textContent = isOpen ? "Aberto agora" : "Fechado agora";
      status.classList.toggle("is-open", isOpen);
      status.hidden = false;
    }

    update();
    setInterval(update, 60000);
  }

  var clamp01 = function (x) { return Math.min(1, Math.max(0, x)); };
  var smooth = function (x) { x = clamp01(x); return x * x * (3 - 2 * x); };

  /* Carrossel de logos: repete os itens até cobrirem a tela e duplica o conjunto,
     para a faixa deslizar sem emenda (anda metade da faixa e recomeça).
     A velocidade acompanha a rolagem: rolar a página acelera a faixa (para trás, se for para cima),
     e ela volta aos poucos ao ritmo normal. Com o mouse em cima, para. Só anda enquanto está na tela. */
  function initLogos() {
    var box = document.querySelector("[data-logos]");
    if (!box) return;
    var track = box.querySelector(".logos__track");
    var items = Array.prototype.slice.call(track.children);
    if (!items.length) return;

    function cloneSet() {
      items.forEach(function (item) {
        var copy = item.cloneNode(true);
        copy.setAttribute("aria-hidden", "true"); // leitores de tela leem só a lista original
        track.appendChild(copy);
      });
    }

    box.classList.add("is-running"); // antes de medir: tira o recuo lateral da faixa parada
    var setWidth = track.scrollWidth;
    var repeats = Math.max(0, Math.ceil(window.innerWidth / setWidth) - 1);
    for (var i = 0; i < repeats; i++) cloneSet();
    var full = Array.prototype.slice.call(track.children);
    full.forEach(function (item) {
      var copy = item.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.appendChild(copy);
    });

    var BASE = 40; // px por segundo, parado
    var half = track.scrollWidth / 2;
    var x = 0, boost = 0, hold = 1, holdTarget = 1;
    var lastY = window.scrollY, lastT = 0, visible = false, frame = 0;

    addEventListener("resize", function () { half = track.scrollWidth / 2; });
    box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") holdTarget = 0; });
    box.addEventListener("pointerleave", function () { holdTarget = 1; });

    function tick(t) {
      if (!visible) { frame = 0; return; }
      var dt = lastT ? Math.min(64, t - lastT) / 1000 : 0;
      lastT = t;
      var dy = window.scrollY - lastY;
      lastY = window.scrollY;
      if (dt) {
        /* Velocidade da rolagem em px/s, limitada; a faixa ganha até cerca de 20 vezes o ritmo normal. */
        var target = Math.max(-700, Math.min(800, (dy / dt) * 0.6));
        boost += (target - boost) * (Math.abs(target) > Math.abs(boost) ? 0.25 : 0.05);
        hold += (holdTarget - hold) * 0.12;
        x -= (BASE + boost) * hold * dt;
        if (x <= -half) x += half;
        if (x > 0) x -= half;
        track.style.transform = "translate3d(" + x.toFixed(2) + "px,0,0)";
      }
      frame = requestAnimationFrame(tick);
    }

    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible && !frame) {
        lastT = 0;
        lastY = window.scrollY;
        frame = requestAnimationFrame(tick);
      }
    }).observe(box);
  }

  /* Títulos com data-words: cada palavra vira um <span class="wd"> com --i (a ordem),
     mantendo o destaque (.accent) em volta das suas palavras. O CSS faz as palavras surgirem uma a uma. */
  function initWords() {
    document.querySelectorAll("[data-words]").forEach(function (el) {
      var n = 0;
      (function split(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (child) {
          if (child.nodeType === 1) return split(child);
          if (child.nodeType !== 3) return;
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(part));
            var w = document.createElement("span");
            w.className = "wd";
            w.style.setProperty("--i", n++);
            w.textContent = part;
            frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        });
      })(el);
      el.classList.add("is-split");
    });
  }

  /* Feedback em telas largas: a seção gruda na tela e o andamento da rolagem (0 a 1) vira, em ordem,
     "digitando", chegada do primeiro print, "digitando", chegada do segundo e a abertura em leque. */
  function initFeedback() {
    var sec = document.querySelector("[data-feedback]");
    if (!sec) return;
    var prints = sec.querySelectorAll(".feedback__print");
    var box = sec.querySelector(".feedback__prints");
    if (prints.length < 2 || !box) return;
    var wide = matchMedia("(min-width: 900px)");
    var queued = false;

    function request() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(update);
    }
    function set(el, name, v) { el.style.setProperty(name, v.toFixed(3)); }
    /* Sobe de 0 a 1 entre a e a + 0,04 e desce de novo entre b e b + 0,04. */
    function pulse(p, a, b) { return clamp01((p - a) / 0.04) * (1 - clamp01((p - b) / 0.04)); }

    function update() {
      queued = false;
      if (!root.classList.contains("has-feedseq")) return;
      var r = sec.getBoundingClientRect();
      var H = window.innerHeight;
      if (r.bottom < -H || r.top > 2 * H) return;
      /* Começa com o topo da seção a 55% da tela e termina quando ela para de grudar. */
      var start = H * 0.55, end = -(r.height - H);
      var p = clamp01((start - r.top) / (start - end));
      set(box, "--typing", Math.max(pulse(p, 0.06, 0.2), pulse(p, 0.36, 0.48)));
      set(prints[0], "--in", smooth((p - 0.2) / 0.14));
      set(prints[1], "--in", smooth((p - 0.48) / 0.14));
      var fan = smooth((p - 0.66) / 0.2);
      set(prints[0], "--fan", fan);
      set(prints[1], "--fan", fan);
    }

    wide.addEventListener("change", function () {
      root.classList.toggle("has-feedseq", wide.matches);
      request();
    });
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request, { passive: true });
    update();
  }

  /* Dúvidas: abrir e fechar com a altura animada. Uma pergunta aberta por vez (o script faz o papel
     do atributo name, que fecharia a anterior de uma vez, sem animação). */
  function initFaq() {
    var items = Array.prototype.slice.call(document.querySelectorAll(".faq details.item"));
    if (!items.length) return;
    var EASE = "cubic-bezier(.2, .8, .2, 1)";

    function animate(d, from, to, done) {
      if (d._anim) d._anim.cancel();
      d.classList.add("is-anim");
      var anim = d.animate([{ height: from + "px" }, { height: to + "px" }], { duration: 380, easing: EASE });
      d._anim = anim;
      anim.onfinish = function () {
        d._anim = null;
        d.classList.remove("is-anim");
        if (done) done();
      };
    }
    function open(d) {
      var from = d.offsetHeight;
      d.open = true;
      animate(d, from, d.offsetHeight);
      var text = d.querySelector("p");
      if (text) text.animate([{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 60, easing: EASE, fill: "backwards" });
    }
    function close(d) {
      var from = d.offsetHeight;
      d.open = false;
      var to = d.offsetHeight;
      d.open = true; // continua aberto durante a animação e fecha no fim
      d.dataset.closing = "";
      animate(d, from, to, function () { d.open = false; delete d.dataset.closing; });
    }

    items.forEach(function (d) {
      d.removeAttribute("name");
      d.querySelector("summary").addEventListener("click", function (e) {
        e.preventDefault();
        if (d.open && d.dataset.closing === undefined) return close(d);
        items.forEach(function (other) {
          if (other !== d && other.open && other.dataset.closing === undefined) close(other);
        });
        if (d.dataset.closing !== undefined) { delete d.dataset.closing; open(d); return; }
        open(d);
      });
    });
  }

  /* Tema escuro/claro. O escuro é o padrão; a escolha do visitante fica salva no navegador.
     O <head> já aplica o tema salvo antes da primeira pintura; aqui só tratamos o clique. */
  function initTheme() {
    var button = document.querySelector("[data-theme-toggle]");
    if (!button) return;
    var meta = document.querySelector('meta[name="theme-color"]');

    function apply(light) {
      if (light) root.dataset.theme = "light";
      else delete root.dataset.theme;
      var label = light ? "Voltar ao tema escuro" : "Ativar tema claro";
      button.setAttribute("aria-pressed", String(light));
      button.setAttribute("aria-label", label);
      button.title = label;
      if (meta) meta.content = light ? "#F5F5F5" : "#000000";
    }

    apply(root.dataset.theme === "light");
    button.addEventListener("click", function () {
      var light = root.dataset.theme !== "light";
      /* Troca suave das cores, só durante a mudança (não atrapalha as outras animações). */
      root.classList.add("theme-switching");
      apply(light);
      setTimeout(function () { root.classList.remove("theme-switching"); }, 450);
      try { localStorage.setItem("zanco-theme", light ? "light" : "dark"); } catch (e) {}
    });
  }

  initTheme();
  initNav();
  initHours();
  if (hasMotion) {
    initWords();
    initReveal();
    initParallax();
    initLogos();
    initFeedback();
    initFaq();
  }
})();
