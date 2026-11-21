/* Zanco: diagnóstico 3D
   O cliente gira o equipamento e toca na parte com problema; a triagem do card é atualizada.
   É um extra: sem WebGL ou com falha de rede, o card funciona como antes. */
(function () {
  "use strict";

  /* Versão compactada e fixa da biblioteca (cerca de 160 KB transferidos). */
  var THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js";

  var root = document.querySelector("[data-diag]");
  var stage = root && root.querySelector("[data-diag-stage]");
  var hint = root && root.querySelector("[data-diag-hint]");
  if (!root || !stage || !window.zancoTriage) return;

  function hasWebGL() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) {
      return false;
    }
  }
  if (!hasWebGL()) return;

  var reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = matchMedia("(pointer: fine)").matches;

  /* Equipamentos: nome usado na dica, enquadramento da câmera, giro inicial e partes clicáveis.
     Cada parte corresponde a um problema da triagem (campo "part" em main.js). */
  var DEVICES = {
    notebook: {
      noun: "notebook",
      camera: { pos: [0, 3.1, 6.3], look: [0, 0.85, -0.2] },
      yaw: -0.35,
      parts: { tela: "Tela", teclado: "Teclado", ventilacao: "Ventilação", conector: "Carregador" }
    },
    computador: {
      noun: "computador",
      camera: { pos: [0.65, 2.7, 7.6], look: [0.65, 1.0, 0.25] },
      yaw: -0.3,
      parts: { monitor: "Monitor", energia: "Botão de energia", ventoinha: "Ventoinha", perifericos: "Teclado e mouse" }
    },
    celular: {
      noun: "celular",
      camera: { pos: [0, 2.3, 6.6], look: [0, 1.05, 0] },
      yaw: 0,
      parts: { tela: "Tela", conector: "Conector", camera: "Câmera", bateria: "Bateria" }
    },
    videogame: {
      noun: "video game",
      camera: { pos: [0.1, 3.1, 5.7], look: [0.1, 0.4, 0.6] },
      yaw: -0.45,
      parts: { controle: "Controle", hdmi: "HDMI", leitor: "Leitor de disco", ventilacao: "Ventilação" }
    }
  };

  function start() {
    import(THREE_URL).then(build).catch(function () {
      /* Sem a biblioteca, o diagnóstico 3D não aparece e o card segue normal. */
    });
  }

  function build(THREE) {
    var COLORS = {
      body: 0x279b70,
      bodyDark: 0x1f8a62,
      frame: 0x123d2e,
      key: 0xeef7f2,
      slot: 0x0c2a1f,
      glow: 0x5ac495
    };

    /* Cena, câmera e renderização com fundo transparente sobre o card escuro */
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.setAttribute("aria-hidden", "true");
    stage.append(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x0d3b2a, 1.4));
    var keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
    keyLight.position.set(3, 6, 5);
    scene.add(keyLight);
    var rim = new THREE.DirectionalLight(COLORS.glow, 2.2);
    rim.position.set(-5, 3, -4);
    scene.add(rim);

    /* ---------- Peças básicas ---------- */

    /* Bloco com cantos arredondados: largura (x), altura (y) e profundidade (z) */
    function rounded(w, h, d, r) {
      var s = new THREE.Shape();
      var x = -w / 2, z = -d / 2;
      s.moveTo(x + r, z);
      s.lineTo(x + w - r, z);
      s.quadraticCurveTo(x + w, z, x + w, z + r);
      s.lineTo(x + w, z + d - r);
      s.quadraticCurveTo(x + w, z + d, x + w - r, z + d);
      s.lineTo(x + r, z + d);
      s.quadraticCurveTo(x, z + d, x, z + d - r);
      s.lineTo(x, z + r);
      s.quadraticCurveTo(x, z, x + r, z);
      var bevel = Math.min(0.035, h / 3);
      var g = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 10 });
      g.rotateX(Math.PI / 2);
      g.center();
      return g;
    }
    /* Mesmo bloco, em pé: largura (x), altura (y) e espessura (z) */
    function panel(w, h, t, r) {
      var g = rounded(w, t, h, r);
      g.rotateX(Math.PI / 2);
      return g;
    }

    function glossy(color) {
      return new THREE.MeshPhysicalMaterial({ color: color, roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.18 });
    }
    function matte(color, roughness) {
      return new THREE.MeshStandardMaterial({ color: color, roughness: roughness || 0.7 });
    }

    /* Telas desenhadas no próprio código: sem imagens externas */
    var screenPainters = [];
    function screenMaterial(w, h, draw) {
      var canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      var tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      function paint() {
        var ctx = canvas.getContext("2d");
        var g = ctx.createRadialGradient(w / 2, h * 0.38, 10, w / 2, h / 2, Math.max(w, h) * 0.65);
        g.addColorStop(0, "#1f6b4f");
        g.addColorStop(0.55, "#0f2f24");
        g.addColorStop(1, "#06140f");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#5ac495";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        draw(ctx, w, h);
        tex.needsUpdate = true;
      }
      paint();
      screenPainters.push(paint);
      var mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55 });
      mat.userData.isScreen = true;
      return mat;
    }
    function zancoText(ctx, w, h, size) {
      ctx.font = "600 " + size + "px Geist, system-ui, sans-serif";
      ctx.fillText("Zanco", w / 2, h / 2);
    }

    /* Cada modelo guarda suas partes clicáveis e um ponto de ancoragem para cada etiqueta */
    function Model() {
      this.group = new THREE.Group();
      this.parts = {};
      this.anchors = {};
    }
    Model.prototype.add = function (part, mesh, parent) {
      (parent || this.group).add(mesh);
      if (part) {
        mesh.userData.part = part;
        (this.parts[part] = this.parts[part] || []).push(mesh);
      }
      return mesh;
    };
    Model.prototype.anchor = function (part, x, y, z, parent) {
      var o = new THREE.Object3D();
      o.position.set(x, y, z);
      (parent || this.group).add(o);
      this.anchors[part] = o;
    };
    /* Áreas de toque invisíveis: deixam peças pequenas fáceis de acertar */
    var hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    Model.prototype.hit = function (part, w, h, d, x, y, z, parent) {
      var box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMat);
      box.position.set(x, y, z);
      this.add(part, box, parent);
    };

    function keyboard(model, part, cols, rows, keyW, keyD, gap, y, z0, mat) {
      var geo = rounded(keyW, 0.05, keyD, 0.03);
      var keys = new THREE.InstancedMesh(geo, mat, cols * rows);
      var m = new THREE.Matrix4();
      var n = 0;
      var x0 = -((cols - 1) * (keyW + gap)) / 2;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          m.makeTranslation(x0 + c * (keyW + gap), y, z0 + r * (keyD + gap));
          keys.setMatrixAt(n++, m);
        }
      }
      return model.add(part, keys);
    }

    /* ---------- Notebook ---------- */
    function buildNotebook() {
      var md = new Model();
      md.add(null, new THREE.Mesh(rounded(3.4, 0.16, 2.3, 0.2), glossy(COLORS.body))).position.y = 0.08;

      var keyMat = matte(COLORS.key, 0.55);
      md.add("teclado", new THREE.Mesh(rounded(2.9, 0.02, 1.05, 0.08), matte(COLORS.slot))).position.set(0, 0.165, -0.42);
      keyboard(md, "teclado", 13, 5, 0.18, 0.16, 0.03, 0.2, -0.82, keyMat);
      md.add("teclado", new THREE.Mesh(rounded(0.95, 0.015, 0.55, 0.06), keyMat)).position.set(0, 0.17, 0.62);

      var hinge = new THREE.Group();
      hinge.position.set(0, 0.16, -1.12);
      hinge.rotation.x = -0.26;
      md.group.add(hinge);
      md.add("tela", new THREE.Mesh(panel(3.4, 2.2, 0.1, 0.2), glossy(COLORS.bodyDark)), hinge).position.set(0, 1.1, 0);
      md.add("tela", new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.82), screenMaterial(512, 320, function (ctx, w, h) { zancoText(ctx, w, h, 64); })), hinge).position.set(0, 1.12, 0.056);

      var ventMat = matte(COLORS.slot, 0.8);
      for (var i = 0; i < 7; i++) {
        md.add("ventilacao", new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.11), ventMat)).position.set(-1.705, 0.08, -0.85 + i * 0.16);
      }
      md.add("conector", new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.22), matte(COLORS.slot, 0.8))).position.set(1.705, 0.08, 0.45);
      md.hit("ventilacao", 0.3, 0.3, 1.3, -1.72, 0.1, -0.35);
      md.hit("conector", 0.3, 0.3, 0.6, 1.72, 0.1, 0.45);

      md.anchor("tela", 1.05, 2.0, -1.55);
      md.anchor("teclado", 0.55, 0.24, -0.15);
      md.anchor("ventilacao", -1.8, 0.12, -0.55);
      md.anchor("conector", 1.8, 0.12, 0.6);
      return md;
    }

    /* ---------- Computador: monitor, gabinete, teclado e mouse ---------- */
    function buildComputador() {
      var md = new Model();
      var mx = -0.45;

      /* Monitor */
      md.add("monitor", new THREE.Mesh(panel(3.0, 1.85, 0.12, 0.16), glossy(COLORS.bodyDark))).position.set(mx, 1.55, 0);
      md.add("monitor", new THREE.Mesh(new THREE.PlaneGeometry(2.74, 1.6), screenMaterial(512, 300, function (ctx, w, h) { zancoText(ctx, w, h, 60); }))).position.set(mx, 1.56, 0.066);
      md.add(null, new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.12), glossy(COLORS.body))).position.set(mx, 0.36, -0.06);
      md.add(null, new THREE.Mesh(rounded(0.95, 0.06, 0.55, 0.16), glossy(COLORS.body))).position.set(mx, 0.03, -0.02);

      /* Gabinete com botão de energia e ventoinha na frente */
      var tx = 1.75;
      md.add(null, new THREE.Mesh(rounded(0.8, 1.8, 1.6, 0.1), glossy(COLORS.body))).position.set(tx, 0.9, -0.15);
      var front = 0.655;
      var power = md.add("energia", new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 28), new THREE.MeshStandardMaterial({ color: COLORS.frame, roughness: 0.4, emissive: COLORS.glow, emissiveIntensity: 0.35 })));
      power.rotation.x = Math.PI / 2;
      power.position.set(tx, 1.5, front);
      md.hit("energia", 0.4, 0.4, 0.2, tx, 1.5, front);

      var fanMat = matte(COLORS.slot, 0.6);
      var ring = md.add("ventoinha", new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.035, 12, 40), glossy(COLORS.bodyDark)));
      ring.position.set(tx, 0.75, front);
      md.add("ventoinha", new THREE.Mesh(new THREE.CircleGeometry(0.25, 32), fanMat)).position.set(tx, 0.75, front - 0.005);
      for (var b = 0; b < 5; b++) {
        var blade = md.add("ventoinha", new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.01), matte(0x2a5a48, 0.5)));
        blade.position.set(tx, 0.75, front + 0.002);
        blade.rotation.z = (b / 5) * Math.PI * 2;
        blade.translateY(0.11);
      }
      md.hit("ventoinha", 0.6, 0.6, 0.2, tx, 0.75, front);

      /* Teclado e mouse */
      var keyMat = matte(COLORS.key, 0.55);
      md.add("perifericos", new THREE.Mesh(rounded(2.3, 0.08, 0.72, 0.1), glossy(COLORS.body))).position.set(mx, 0.04, 1.3);
      keyboard(md, "perifericos", 14, 4, 0.13, 0.12, 0.025, 0.1, 1.08, keyMat);
      md.add("perifericos", new THREE.Mesh(rounded(0.32, 0.1, 0.5, 0.15), glossy(COLORS.body))).position.set(1.25, 0.05, 1.35);

      md.anchor("monitor", mx + 1.0, 2.35, 0.1);
      /* Etiquetas ao lado do gabinete, para não cobrir o botão e a ventoinha */
      md.anchor("energia", tx + 0.75, 1.55, front);
      md.anchor("ventoinha", tx + 0.75, 0.75, front);
      md.anchor("perifericos", mx - 0.3, 0.12, 1.3);
      return md;
    }

    /* ---------- Celular: um de frente e outro de costas ---------- */
    function buildCelular() {
      var md = new Model();

      function phone(x, turn) {
        var g = new THREE.Group();
        g.position.set(x, 1.15, 0);
        g.rotation.set(-0.3, turn, 0, "YXZ");
        md.group.add(g);
        return g;
      }

      /* Frente: tela e conector de carga */
      var front = phone(-0.78, 0.32);
      md.add(null, new THREE.Mesh(panel(1.08, 2.2, 0.12, 0.2), glossy(COLORS.frame)), front);
      md.add("tela", new THREE.Mesh(new THREE.PlaneGeometry(0.96, 2.06), screenMaterial(256, 552, function (ctx, w, h) {
        ctx.font = "600 34px Geist, system-ui, sans-serif";
        ctx.fillText("9:41", w / 2, h * 0.16);
        zancoText(ctx, w, h, 46);
      })), front).position.set(0, 0, 0.063);
      md.add(null, new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), matte(0x000000, 0.3)), front).position.set(0, 0.95, 0.065);
      md.add("conector", new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.05), matte(COLORS.slot, 0.8)), front).position.set(0, -1.1, 0);
      md.hit("conector", 0.6, 0.3, 0.4, 0, -1.1, 0, front);

      /* Costas: câmera e bateria (a tampa traseira) */
      var back = phone(0.78, Math.PI - 0.32);
      md.add("bateria", new THREE.Mesh(panel(1.08, 2.2, 0.12, 0.2), glossy(COLORS.body)), back);
      var bump = md.add("camera", new THREE.Mesh(panel(0.46, 0.46, 0.06, 0.12), glossy(COLORS.bodyDark)), back);
      bump.position.set(0.22, 0.72, -0.085);
      var lensMat = new THREE.MeshPhysicalMaterial({ color: 0x050c09, roughness: 0.1, clearcoat: 1 });
      [[0.32, 0.82], [0.12, 0.62]].forEach(function (p) {
        var lens = md.add("camera", new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 24), lensMat), back);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(p[0], p[1], -0.12);
      });
      md.add("conector", new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.05), matte(COLORS.slot, 0.8)), back).position.set(0, -1.1, 0);

      md.anchor("tela", -0.25, 0.7, 0.1, front);
      md.anchor("conector", 0, -1.18, 0.05, front);
      md.anchor("camera", -0.7, 0.95, -0.1, back); // ao lado da câmera, sem cobri-la
      md.anchor("bateria", 0, -0.35, -0.1, back);
      return md;
    }

    /* ---------- Video game: console genérico e controle ---------- */
    function buildVideogame() {
      var md = new Model();

      /* Console deitado, sem imitar o formato de nenhuma marca */
      md.add(null, new THREE.Mesh(rounded(2.8, 0.5, 1.8, 0.22), glossy(COLORS.body))).position.set(0, 0.25, 0);
      md.add(null, new THREE.Mesh(rounded(2.6, 0.04, 1.6, 0.18), glossy(COLORS.bodyDark))).position.set(0, 0.52, 0);
      var front = 0.905;

      /* Leitor de disco: fenda na frente */
      md.add("leitor", new THREE.Mesh(rounded(1.45, 0.12, 0.03, 0.04), glossy(COLORS.bodyDark))).position.set(-0.35, 0.3, front - 0.005);
      md.add("leitor", new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.03), matte(COLORS.slot, 0.8))).position.set(-0.35, 0.3, front + 0.005);
      md.hit("leitor", 1.6, 0.3, 0.25, -0.35, 0.3, front);

      /* Luz de energia, só decorativa */
      var led = md.add(null, new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 20), new THREE.MeshStandardMaterial({ color: COLORS.glow, emissive: COLORS.glow, emissiveIntensity: 0.9 })));
      led.rotation.x = Math.PI / 2;
      led.position.set(1.05, 0.3, front);

      /* Saídas de vídeo e USB na lateral direita */
      md.add("hdmi", new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.26), matte(COLORS.slot, 0.8))).position.set(1.405, 0.26, 0.2);
      md.add("hdmi", new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.14), matte(COLORS.slot, 0.8))).position.set(1.405, 0.26, -0.25);
      md.hit("hdmi", 0.3, 0.4, 0.9, 1.45, 0.26, 0);

      /* Ventilação: grade no tampo */
      var ventMat = matte(COLORS.slot, 0.8);
      for (var i = 0; i < 8; i++) {
        md.add("ventilacao", new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.012, 0.05), ventMat)).position.set(0.55, 0.545, -0.6 + i * 0.12);
      }
      md.hit("ventilacao", 1.2, 0.12, 1.1, 0.55, 0.55, -0.18);

      /* Controle à frente do console */
      var pad = new THREE.Group();
      pad.position.set(-0.3, 0.12, 1.75);
      pad.rotation.y = 0.18;
      md.group.add(pad);
      var padMat = glossy(COLORS.bodyDark);
      md.add("controle", new THREE.Mesh(rounded(1.2, 0.18, 0.52, 0.22), padMat), pad);
      [-1, 1].forEach(function (side) {
        var grip = md.add("controle", new THREE.Mesh(rounded(0.38, 0.18, 0.6, 0.18), padMat), pad);
        grip.position.set(side * 0.5, -0.01, 0.2);
        grip.rotation.y = side * -0.4;
      });
      var stickMat = matte(COLORS.slot, 0.5);
      [[-0.24, 0.08], [0.18, 0.12]].forEach(function (p) {
        var stick = md.add("controle", new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.09, 20), stickMat), pad);
        stick.position.set(p[0], 0.13, p[1]);
      });
      var btnMat = matte(COLORS.key, 0.4);
      [[0.42, -0.08], [0.52, 0.02], [0.32, 0.02], [0.42, 0.12]].forEach(function (p) {
        md.add("controle", new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 10), btnMat), pad).position.set(p[0], 0.1, p[1]);
      });

      md.anchor("controle", -0.2, 0.2, 0.55, pad);
      md.anchor("leitor", -0.35, 0.72, front);
      md.anchor("hdmi", 1.5, 0.3, 0.6);
      md.anchor("ventilacao", 0.55, 0.62, -0.75);
      return md;
    }

    var models = {
      notebook: buildNotebook(),
      computador: buildComputador(),
      celular: buildCelular(),
      videogame: buildVideogame()
    };
    Object.keys(models).forEach(function (k) {
      models[k].group.visible = false;
      scene.add(models[k].group);
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { screenPainters.forEach(function (p) { p(); }); render(); });
    }

    /* ---------- Destaque verde nas partes ---------- */
    var original = new Map();
    Object.keys(models).forEach(function (k) {
      var md = models[k];
      md.materials = {};
      Object.keys(md.parts).forEach(function (name) {
        var list = [];
        md.parts[name].forEach(function (mesh) {
          if (mesh.material === hitMat || list.indexOf(mesh.material) >= 0) return;
          list.push(mesh.material);
          if (!original.has(mesh.material)) original.set(mesh.material, { color: mesh.material.emissive.clone(), intensity: mesh.material.emissiveIntensity });
        });
        md.materials[name] = list;
      });
    });

    var deviceKey = null;
    var model = null;
    var selected = null;
    var hovered = null;
    var labels = [];

    function paintHighlights() {
      original.forEach(function (orig, mat) {
        mat.emissive.copy(orig.color);
        mat.emissiveIntensity = orig.intensity;
      });
      if (model) {
        [hovered, selected].forEach(function (name, i) {
          if (!name || !model.materials[name]) return;
          model.materials[name].forEach(function (mat) {
            if (mat.userData.isScreen) {
              mat.emissiveIntensity = i === 1 ? 1.15 : 0.9;
              return;
            }
            mat.emissive.setHex(COLORS.glow);
            mat.emissiveIntensity = i === 1 ? 0.55 : 0.3;
          });
        });
      }
      labels.forEach(function (btn) {
        var on = btn.dataset.part === selected;
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", String(on));
      });
      render();
    }

    /* ---------- Etiquetas: botões de verdade presos ao modelo ---------- */
    function buildLabels() {
      labels.forEach(function (btn) { btn.remove(); });
      var parts = DEVICES[deviceKey].parts;
      labels = Object.keys(parts).map(function (name) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "diag__label";
        btn.dataset.part = name;
        btn.textContent = parts[name];
        btn.setAttribute("aria-pressed", "false");
        btn.addEventListener("click", function () { choose(name); });
        btn.addEventListener("pointerenter", function () { hovered = name; paintHighlights(); });
        btn.addEventListener("pointerleave", function () { hovered = null; paintHighlights(); });
        stage.append(btn);
        return btn;
      });
    }

    function choose(name) {
      window.zancoTriage.choose(deviceKey, name);
    }

    var v = new THREE.Vector3();
    function placeLabels() {
      if (!model) return;
      var w = stage.clientWidth, h = stage.clientHeight;
      model.group.updateMatrixWorld(true);
      labels.forEach(function (btn) {
        var a = model.anchors[btn.dataset.part];
        if (!a) return;
        a.getWorldPosition(v).project(camera);
        btn.style.left = ((v.x + 1) / 2 * w).toFixed(1) + "px";
        btn.style.top = ((1 - v.y) / 2 * h).toFixed(1) + "px";
      });
    }

    /* ---------- Troca de equipamento ---------- */
    var yaw = 0, targetYaw = 0, restYaw = 0; // restYaw: posição em que o cliente deixou o modelo
    var idleSince = 0;

    function showDevice(key) {
      if (key === deviceKey) return;
      deviceKey = key;
      Object.keys(models).forEach(function (k) { models[k].group.visible = k === key; });
      model = models[key];
      var d = DEVICES[key];
      camera.position.fromArray(d.camera.pos);
      camera.lookAt(d.camera.look[0], d.camera.look[1], d.camera.look[2]);
      yaw = targetYaw = restYaw = d.yaw;
      idleSince = 0;
      hovered = null;
      model.group.rotation.y = yaw;
      buildLabels();
      if (hint) hint.textContent = finePointer
        ? "Arraste para girar e clique na parte do " + d.noun + " que está com problema."
        : "Toque na parte do " + d.noun + " que está com problema.";
    }

    /* ---------- Tamanho ---------- */
    function resize() {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      render();
    }

    /* ---------- Giro e clique ---------- */
    var dragging = false, moved = 0, lastX = 0;
    var raycaster = new THREE.Raycaster();
    var pointer = new THREE.Vector2();
    var canvas = renderer.domElement;

    function pick(event) {
      if (!model) return null;
      var rect = canvas.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      /* Vale só a peça mais próxima da câmera: clicar numa parte neutra não escolhe o que está atrás. */
      var hits = raycaster.intersectObjects(model.group.children, true);
      return hits.length ? hits[0].object.userData.part || null : null;
    }

    canvas.addEventListener("pointerdown", function (e) {
      dragging = e.pointerType === "mouse";
      moved = 0;
      lastX = e.clientX;
      if (dragging) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", function (e) {
      if (dragging) {
        var dx = e.clientX - lastX;
        lastX = e.clientX;
        moved += Math.abs(dx);
        targetYaw = Math.max(-1.25, Math.min(1.25, targetYaw + dx * 0.008));
        restYaw = targetYaw;
        idleSince = performance.now();
        wake();
        return;
      }
      if (e.pointerType !== "mouse") return;
      var part = pick(e);
      if (part !== hovered) {
        hovered = part;
        canvas.style.cursor = part ? "pointer" : "grab";
        paintHighlights();
      }
    });
    canvas.addEventListener("pointerup", function (e) {
      var wasDrag = dragging && moved > 6;
      dragging = false;
      if (wasDrag) return;
      var part = pick(e);
      if (part) choose(part);
    });
    canvas.addEventListener("pointerleave", function () {
      if (hovered) { hovered = null; paintHighlights(); }
    });

    /* ---------- Animação: só roda com o card visível ---------- */
    var running = false, visible = true;
    function render() {
      placeLabels();
      renderer.render(scene, camera);
    }
    function frame(t) {
      if (!running) return;
      if (model) {
        if (!reduceMotion && !dragging && t - idleSince > 2500) {
          /* Balanço suave a partir de onde o cliente deixou, começando do zero para não dar tranco */
          var swayT = t - idleSince - 2500;
          targetYaw = restYaw + Math.sin(swayT / 2600) * 0.32 * Math.min(1, swayT / 1500);
        }
        yaw += (targetYaw - yaw) * 0.08;
        model.group.rotation.y = yaw;
        model.group.position.y = reduceMotion ? 0 : Math.sin(t / 1400) * 0.04;
      }
      render();
      requestAnimationFrame(frame);
    }
    function wake() {
      if (running || !visible) return;
      running = true;
      requestAnimationFrame(frame);
    }
    function sleep() { running = false; }

    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting && !root.hidden;
      if (visible && !reduceMotion) wake(); else sleep();
      if (visible && reduceMotion) render();
    }).observe(stage);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) sleep(); else if (visible && !reduceMotion) wake();
    });
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(stage);

    /* ---------- Sincronia com a triagem ---------- */
    window.zancoTriage.subscribe(function (s) {
      var known = !!DEVICES[s.device];
      root.hidden = !known;
      if (!known) { sleep(); return; }
      showDevice(s.device);
      selected = s.part;
      paintHighlights();
      resize();
      if (!reduceMotion) wake();
    });

    root.classList.add("is-ready");
    resize();
  }

  /* Carrega a biblioteca 3D só depois que a página terminou de abrir */
  function later() {
    if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 2000 });
    else setTimeout(start, 600);
  }
  if (document.readyState === "complete") later();
  else addEventListener("load", later, { once: true });
})();
