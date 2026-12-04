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

  /* Triagem: o cliente completa a frase "Meu [equipamento] [problema]."
     Cada problema é escrito para continuar a frase, já em minúsculas. */
  function initTriage() {
    var tool = document.querySelector("[data-triage]");
    if (!tool) return;

    var water = "Desligue agora, não coloque para carregar e não tente ligar. Traga o quanto antes.";
    var devices = {
      notebook: {
        label: "notebook",
        problems: [
          { label: "não liga", causes: ["Fonte ou carregador", "Bateria", "Placa-mãe"], tip: "Teste outra tomada e, se tiver, outro carregador compatível. Se nada mudar, ele precisa de diagnóstico." },
          { label: "não carrega", causes: ["Conector de carga", "Carregador", "Bateria"], tip: "Teste outro carregador compatível e veja se a luz de carga acende. Não force o conector." },
          { label: "está lento", causes: ["Armazenamento cheio ou gasto", "Pouca memória", "Vírus ou excesso de programas"], tip: "Faça uma cópia dos arquivos importantes enquanto ele ainda funciona bem." },
          { label: "esquenta ou desliga sozinho", causes: ["Poeira na ventilação", "Pasta térmica ressecada", "Ventoinha com defeito"], tip: "Evite usar sobre cama ou almofada e faça pausas até a avaliação." },
          { label: "está com a tela quebrada ou com defeito", causes: ["Tela danificada", "Cabo da tela", "Placa de vídeo"], tip: "Conecte um monitor externo. Se a imagem aparecer, aproveite para copiar seus arquivos." },
          { label: "está com o teclado ou touchpad falhando", causes: ["Teclas desgastadas", "Resíduos ou líquido", "Cabo do teclado"], tip: "Conecte um teclado USB para testar. Se ele funcionar, o defeito está no teclado do notebook." },
          { label: "molhou", causes: ["Oxidação", "Curto na placa", "Teclado danificado"], tip: water }
        ]
      },
      computador: {
        label: "computador",
        problems: [
          { label: "não liga", causes: ["Fonte de alimentação", "Placa-mãe", "Cabos ou botão"], tip: "Confira o cabo de força e a tomada. Se continuar sem sinal de vida, ele precisa de diagnóstico." },
          { label: "liga, mas fica sem imagem", causes: ["Cabo ou monitor", "Memória", "Placa de vídeo"], tip: "Teste outro cabo de vídeo ou outro monitor para descartar a causa mais simples." },
          { label: "está lento", causes: ["Armazenamento antigo", "Pouca memória", "Vírus ou excesso de programas"], tip: "Faça uma cópia dos arquivos importantes enquanto ele ainda funciona bem." },
          { label: "esquenta ou faz barulho", causes: ["Poeira nas ventoinhas", "Ventoinha com defeito", "Pasta térmica ressecada"], tip: "Desligue e deixe esfriar. Evite usar o computador com as saídas de ar encostadas na parede." },
          { label: "reinicia ou mostra tela de erro", causes: ["Memória", "Armazenamento", "Superaquecimento ou sistema"], tip: "Anote a mensagem de erro, se aparecer. Isso ajuda a encurtar o diagnóstico." },
          { label: "está com o teclado ou mouse falhando", causes: ["Cabo ou receptor sem fio", "Pilhas ou bateria", "Porta USB"], tip: "Teste em outra porta USB e, se forem sem fio, troque as pilhas antes de trazer." },
          { label: "está com vírus ou janelas estranhas", causes: ["Programa malicioso", "Extensões do navegador", "Sistema comprometido"], tip: "Evite acessar banco e digitar senhas nesse computador até a avaliação." }
        ]
      },
      celular: {
        label: "celular",
        problems: [
          { label: "está com a tela quebrada", causes: ["Vidro", "Display", "Sensor de toque"], tip: "Se a tela ainda responde, faça uma cópia dos seus dados antes de trazer." },
          { label: "não carrega", causes: ["Conector sujo ou danificado", "Cabo ou carregador", "Bateria"], tip: "Teste outro cabo e outro carregador. Não force o conector nem use objetos para limpar." },
          { label: "descarrega muito rápido", causes: ["Desgaste natural", "Aplicativos em segundo plano", "Atualização do sistema"], tip: "Veja nas configurações quais aplicativos mais consomem bateria e conte para a equipe." },
          { label: "está com a câmera com defeito", causes: ["Lente riscada ou quebrada", "Módulo da câmera", "Sistema ou aplicativo"], tip: "Teste a câmera em outro aplicativo e limpe a lente com um pano macio." },
          { label: "está travando ou sem espaço", causes: ["Armazenamento cheio", "Sistema desatualizado", "Aplicativos com problema"], tip: "Faça uma cópia dos dados e veja quanto espaço livre ainda resta." },
          { label: "caiu na água", causes: ["Oxidação", "Curto na placa", "Bateria danificada"], tip: water }
        ]
      },
      videogame: {
        label: "video game",
        problems: [
          { label: "não liga", causes: ["Fonte de alimentação", "Cabo de força", "Placa"], tip: "Confira o cabo de força e a tomada. Se nada acontecer, ele precisa de diagnóstico." },
          { label: "liga, mas fica sem imagem", causes: ["Porta HDMI danificada", "Cabo HDMI", "Chip de vídeo"], tip: "Teste outro cabo HDMI e outra entrada da TV antes de trazer." },
          { label: "não lê disco", causes: ["Lente do leitor suja ou gasta", "Motor do leitor", "Disco riscado"], tip: "Teste outro disco. Se nenhum funcionar, não insista, para não forçar o leitor." },
          { label: "esquenta ou desliga sozinho", causes: ["Poeira nas saídas de ar", "Pasta térmica ressecada", "Ventoinha com defeito"], tip: "Deixe o console em local arejado, longe de paredes e de estantes fechadas." },
          { label: "está com o controle com defeito", causes: ["Analógico andando sozinho", "Botões gastos", "Bateria ou cabo do controle"], tip: "Teste o controle com cabo ou em outro console e anote quais botões falham." }
        ]
      }
    };

    var deviceSelect = tool.querySelector("[data-device]");
    var problemSelect = tool.querySelector("[data-problem]");
    var deviceText = tool.querySelector("[data-device-text]");
    var problemText = tool.querySelector("[data-problem-text]");
    var result = tool.querySelector("[data-result]");
    var causes = tool.querySelector("[data-causes]");
    var tip = tool.querySelector("[data-tip]");
    var cta = tool.querySelector("[data-triage-cta]");

    /* Reinicia uma animação de troca, só quando há movimento ativado. */
    function swap(el) {
      if (!hasMotion) return;
      el.classList.remove("is-swap");
      void el.offsetWidth;
      el.classList.add("is-swap");
    }

    function fillProblems() {
      problemSelect.innerHTML = "";
      devices[deviceSelect.value].problems.forEach(function (problem, i) {
        var option = document.createElement("option");
        option.value = String(i);
        option.textContent = problem.label;
        problemSelect.append(option);
      });
    }

    function render(animate) {
      var device = devices[deviceSelect.value];
      var problem = device.problems[Number(problemSelect.value) || 0];
      deviceText.textContent = device.label;
      problemText.textContent = problem.label;
      causes.innerHTML = "";
      problem.causes.forEach(function (cause) {
        var li = document.createElement("li");
        li.textContent = cause;
        causes.append(li);
      });
      tip.textContent = problem.tip;
      setWhatsapp(cta, "Olá, Zanco! Meu " + device.label + " " + problem.label + ". Podem me ajudar?");
      if (animate) swap(result);
    }

    deviceSelect.addEventListener("change", function () {
      fillProblems();
      swap(deviceText);
      swap(problemText);
      render(true);
    });
    problemSelect.addEventListener("change", function () {
      swap(problemText);
      render(true);
    });

    /* Ao voltar pelo histórico, o navegador pode manter o equipamento escolhido. */
    fillProblems();
    render(false);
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

  /* Tema claro/escuro. O claro é sempre o padrão; a escolha do visitante fica salva no navegador.
     O <head> já aplica o tema salvo antes da primeira pintura; aqui só tratamos o clique. */
  function initTheme() {
    var button = document.querySelector("[data-theme-toggle]");
    if (!button) return;
    var meta = document.querySelector('meta[name="theme-color"]');

    function apply(dark) {
      if (dark) root.dataset.theme = "dark";
      else delete root.dataset.theme;
      var label = dark ? "Voltar ao tema claro" : "Ativar tema escuro";
      button.setAttribute("aria-pressed", String(dark));
      button.setAttribute("aria-label", label);
      button.title = label;
      if (meta) meta.content = dark ? "#0E1110" : "#F5F5F5";
    }

    apply(root.dataset.theme === "dark");
    button.addEventListener("click", function () {
      var dark = root.dataset.theme !== "dark";
      apply(dark);
      try { localStorage.setItem("zanco-theme", dark ? "dark" : "light"); } catch (e) {}
    });
  }

  initTheme();
  initNav();
  initTriage();
  initHours();
  if (hasMotion) {
    initReveal();
    initParallax();
  }
})();
