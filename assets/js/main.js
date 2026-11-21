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
    var els = Array.prototype.slice.call(document.querySelectorAll("[data-parallax-x], [data-parallax-dock]"));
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
        if (el.dataset.parallaxDock) {
          var parent = (el.parentElement || el).getBoundingClientRect();
          var rest = Math.max(0, parent.bottom - innerHeight);
          el.style.translate = "0 " + (rest * Number(el.dataset.parallaxDock) * factor).toFixed(1) + "px";
          return;
        }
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

  /* Triagem: orientação inicial por equipamento e problema */
  function initTriage() {
    var tool = document.querySelector("[data-triage]");
    if (!tool) return;

    var water = "Desligue agora, não coloque para carregar e não tente ligar. Traga o quanto antes.";
    var devices = {
      notebook: {
        label: "notebook",
        problems: [
          { label: "Não liga", causes: ["Fonte ou carregador", "Bateria", "Placa-mãe"], tip: "Teste outra tomada e, se tiver, outro carregador compatível. Se nada mudar, ele precisa de diagnóstico." },
          { label: "Não carrega", part: "conector", causes: ["Conector de carga", "Carregador", "Bateria"], tip: "Teste outro carregador compatível e veja se a luz de carga acende. Não force o conector." },
          { label: "Está lento", causes: ["Armazenamento cheio ou gasto", "Pouca memória", "Vírus ou excesso de programas"], tip: "Faça uma cópia dos arquivos importantes enquanto ele ainda funciona bem." },
          { label: "Esquenta ou desliga sozinho", part: "ventilacao", causes: ["Poeira na ventilação", "Pasta térmica ressecada", "Ventoinha com defeito"], tip: "Evite usar sobre cama ou almofada e faça pausas até a avaliação." },
          { label: "Tela quebrada ou com defeito", part: "tela", causes: ["Tela danificada", "Cabo da tela", "Placa de vídeo"], tip: "Conecte um monitor externo. Se a imagem aparecer, aproveite para copiar seus arquivos." },
          { label: "Teclado ou touchpad falhando", part: "teclado", causes: ["Teclas desgastadas", "Resíduos ou líquido", "Cabo do teclado"], tip: "Conecte um teclado USB para testar. Se ele funcionar, o defeito está no teclado do notebook." },
          { label: "Caiu líquido", causes: ["Oxidação", "Curto na placa", "Teclado danificado"], tip: water }
        ]
      },
      computador: {
        label: "computador",
        problems: [
          { label: "Não liga", part: "energia", causes: ["Fonte de alimentação", "Placa-mãe", "Cabos ou botão"], tip: "Confira o cabo de força e a tomada. Se continuar sem sinal de vida, ele precisa de diagnóstico." },
          { label: "Liga, mas fica sem imagem", part: "monitor", causes: ["Cabo ou monitor", "Memória", "Placa de vídeo"], tip: "Teste outro cabo de vídeo ou outro monitor para descartar a causa mais simples." },
          { label: "Está lento", causes: ["Armazenamento antigo", "Pouca memória", "Vírus ou excesso de programas"], tip: "Faça uma cópia dos arquivos importantes enquanto ele ainda funciona bem." },
          { label: "Esquenta ou faz barulho", part: "ventoinha", causes: ["Poeira nas ventoinhas", "Ventoinha com defeito", "Pasta térmica ressecada"], tip: "Desligue e deixe esfriar. Evite usar o computador com as saídas de ar encostadas na parede." },
          { label: "Reinicia ou mostra tela de erro", causes: ["Memória", "Armazenamento", "Superaquecimento ou sistema"], tip: "Anote a mensagem de erro, se aparecer. Isso ajuda a encurtar o diagnóstico." },
          { label: "Teclado ou mouse falhando", part: "perifericos", causes: ["Cabo ou receptor sem fio", "Pilhas ou bateria", "Porta USB"], tip: "Teste em outra porta USB e, se forem sem fio, troque as pilhas antes de trazer." },
          { label: "Vírus ou janelas estranhas", causes: ["Programa malicioso", "Extensões do navegador", "Sistema comprometido"], tip: "Evite acessar banco e digitar senhas nesse computador até a avaliação." }
        ]
      },
      celular: {
        label: "celular",
        problems: [
          { label: "Tela quebrada", part: "tela", causes: ["Vidro", "Display", "Sensor de toque"], tip: "Se a tela ainda responde, faça uma cópia dos seus dados antes de trazer." },
          { label: "Não carrega", part: "conector", causes: ["Conector sujo ou danificado", "Cabo ou carregador", "Bateria"], tip: "Teste outro cabo e outro carregador. Não force o conector nem use objetos para limpar." },
          { label: "Bateria dura pouco", part: "bateria", causes: ["Desgaste natural", "Aplicativos em segundo plano", "Atualização do sistema"], tip: "Veja nas configurações quais aplicativos mais consomem bateria e conte para a equipe." },
          { label: "Câmera com defeito", part: "camera", causes: ["Lente riscada ou quebrada", "Módulo da câmera", "Sistema ou aplicativo"], tip: "Teste a câmera em outro aplicativo e limpe a lente com um pano macio." },
          { label: "Está travando ou sem espaço", causes: ["Armazenamento cheio", "Sistema desatualizado", "Aplicativos com problema"], tip: "Faça uma cópia dos dados e veja quanto espaço livre ainda resta." },
          { label: "Caiu na água", causes: ["Oxidação", "Curto na placa", "Bateria danificada"], tip: water }
        ]
      },
      videogame: {
        label: "video game",
        problems: [
          { label: "Não liga", causes: ["Fonte de alimentação", "Cabo de força", "Placa"], tip: "Confira o cabo de força e a tomada. Se nada acontecer, ele precisa de diagnóstico." },
          { label: "Liga, mas fica sem imagem", part: "hdmi", causes: ["Porta HDMI danificada", "Cabo HDMI", "Chip de vídeo"], tip: "Teste outro cabo HDMI e outra entrada da TV antes de trazer." },
          { label: "Não lê disco", part: "leitor", causes: ["Lente do leitor suja ou gasta", "Motor do leitor", "Disco riscado"], tip: "Teste outro disco. Se nenhum funcionar, não insista, para não forçar o leitor." },
          { label: "Esquenta ou desliga sozinho", part: "ventilacao", causes: ["Poeira nas saídas de ar", "Pasta térmica ressecada", "Ventoinha com defeito"], tip: "Deixe o console em local arejado, longe de paredes e de estantes fechadas." },
          { label: "Controle com defeito", part: "controle", causes: ["Analógico andando sozinho", "Botões gastos", "Bateria ou cabo do controle"], tip: "Teste o controle com cabo ou em outro console e anote quais botões falham." }
        ]
      }
    };

    var tabs = tool.querySelector(".tabs");
    var tabButtons = tabs.querySelectorAll("button");
    var select = tool.querySelector("[data-problem]");
    var result = tool.querySelector(".tool__result");
    var causes = tool.querySelector("[data-causes]");
    var tip = tool.querySelector("[data-tip]");
    var cta = tool.querySelector("[data-triage-cta]");
    var current = "notebook";

    function fillSelect() {
      select.innerHTML = "";
      devices[current].problems.forEach(function (problem, i) {
        var option = document.createElement("option");
        option.value = String(i);
        option.textContent = problem.label;
        select.append(option);
      });
    }

    function renderResult() {
      var device = devices[current];
      var problem = device.problems[Number(select.value) || 0];
      causes.innerHTML = "";
      problem.causes.forEach(function (cause) {
        var li = document.createElement("li");
        li.textContent = cause;
        causes.append(li);
      });
      tip.textContent = problem.tip;
      setWhatsapp(cta, "Olá, Zanco! Preciso de ajuda com meu " + device.label + ". Problema: " + problem.label.toLowerCase() + ".");
      result.classList.remove("is-swap");
      void result.offsetWidth;
      result.classList.add("is-swap");
      notify();
    }

    function setDevice(key) {
      var index = Array.prototype.findIndex.call(tabButtons, function (b) { return b.dataset.tab === key; });
      if (index < 0) return;
      current = key;
      tabs.style.setProperty("--tab", index);
      tabButtons.forEach(function (b, i) {
        var on = i === index;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", String(on));
      });
      fillSelect();
    }

    /* Ponte com o diagnóstico 3D (assets/js/diagnostico3d.js). Sem ele, a triagem funciona igual. */
    var listeners = [];
    function state() {
      var problem = devices[current].problems[Number(select.value) || 0];
      return { device: current, part: problem.part || null };
    }
    function notify() {
      var s = state();
      listeners.forEach(function (fn) { fn(s); });
    }
    window.zancoTriage = {
      choose: function (deviceKey, part) {
        if (deviceKey !== current) setDevice(deviceKey);
        var index = devices[current].problems.findIndex(function (p) { return p.part === part; });
        if (index < 0) return;
        select.value = String(index);
        renderResult();
      },
      subscribe: function (fn) {
        listeners.push(fn);
        fn(state());
      }
    };

    tabButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        setDevice(button.dataset.tab);
        renderResult();
      });
    });

    select.addEventListener("change", renderResult);
    fillSelect();
    renderResult();
    result.classList.remove("is-swap");
  }

  initNav();
  initTriage();
  if (hasMotion) {
    initReveal();
    initParallax();
  }
})();
