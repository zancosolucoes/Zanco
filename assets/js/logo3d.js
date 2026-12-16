/* Zanco: logo 3D no hero e sequência de rolagem até o iPhone.
   Um canvas fixo cobre a tela (abaixo do header). No topo da página o logo é desenhado
   exatamente no lugar de .hero__logo; ao rolar ele se aproxima até quase cobrir a tela,
   vira a tela de um iPhone e o iPhone se afasta girando até o lugar marcado por [data-phone-slot].
   O contorno do logo foi extraído da transparência da arte em alta resolução (2048 px) e a face
   usa a própria arte como textura (assets/img/logo-zanco-tex.webp, já opaca nas bordas).
   O iPhone é o modelo assets/models/iphone-18-pro.glb ("Apple iPhone 18 Pro Max Black 2026",
   de extraakash, Sketchfab, licença Standard), com geometria e texturas reduzidas; a tela é desenhada aqui.
   É um extra: sem WebGL, em telas pequenas ou se a biblioteca não carregar,
   fica a imagem plana do logo e a seção da sequência some (classe has-scrolly).
   Os endereços de "three" vêm do importmap no <head> do index.html. */

const TEXTURE_URL = "assets/img/logo-zanco-tex.webp";
const MODEL_URL = "assets/models/iphone-18-pro.glb";

/* Contorno externo e vão da ampulheta, em unidades: a textura vai de -1 a 1 nos dois eixos (y para cima). */
const LOGO = {"outer":[[-0.4093,0.9604],[-0.4151,0.9597],[-0.4793,0.9597],[-0.5065,0.9575],[-0.5482,0.9524],[-0.5875,0.9449],[-0.6247,0.9354],[-0.6607,0.9224],[-0.6783,0.9149],[-0.6973,0.9056],[-0.7199,0.8923],[-0.7463,0.8742],[-0.775,0.8506],[-0.8011,0.8245],[-0.8235,0.7968],[-0.8452,0.7631],[-0.8612,0.7312],[-0.8741,0.6995],[-0.8813,0.6751],[-0.8844,0.6608],[-0.8884,0.6343],[-0.8884,0.6093],[-0.8877,0.6035],[-0.885,0.5942],[-0.878,0.5816],[-0.8729,0.5758],[-0.8661,0.5706],[-0.8478,0.5618],[-0.8446,0.5595],[-0.8094,0.5087],[-0.7768,0.4641],[-0.7495,0.4283],[-0.7119,0.3811],[-0.6705,0.331],[-0.6569,0.3164],[-0.6325,0.2875],[-0.5345,0.1787],[-0.5024,0.1456],[-0.4975,0.1395],[-0.4817,0.1238],[-0.4769,0.1178],[-0.3936,0.0346],[-0.3922,0.0311],[-0.3947,0.0274],[-0.4148,0.0074],[-0.4197,0.0013],[-0.4442,-0.0242],[-0.4599,-0.0422],[-0.4682,-0.0503],[-0.4969,-0.0835],[-0.5128,-0.1003],[-0.5916,-0.1913],[-0.5966,-0.1961],[-0.6057,-0.2076],[-0.6346,-0.2396],[-0.6449,-0.2522],[-0.651,-0.2581],[-0.7489,-0.3702],[-0.787,-0.4148],[-0.8256,-0.4621],[-0.8432,-0.4848],[-0.8734,-0.5285],[-0.8931,-0.5611],[-0.9036,-0.5821],[-0.9111,-0.5996],[-0.9237,-0.6371],[-0.9291,-0.661],[-0.9309,-0.6734],[-0.933,-0.692],[-0.933,-0.7246],[-0.93,-0.7488],[-0.9219,-0.7821],[-0.9112,-0.8106],[-0.9027,-0.8281],[-0.8962,-0.8391],[-0.8845,-0.8568],[-0.8729,-0.8713],[-0.8566,-0.8887],[-0.8388,-0.9036],[-0.8248,-0.9135],[-0.8071,-0.9241],[-0.7992,-0.9281],[-0.7848,-0.9344],[-0.7641,-0.942],[-0.7321,-0.9502],[-0.7201,-0.9524],[-0.6882,-0.9564],[-0.6621,-0.9575],[-0.6534,-0.9586],[-0.6142,-0.9586],[-0.6065,-0.9595],[-0.5979,-0.9586],[-0.5076,-0.9586],[-0.4989,-0.9575],[0.0452,-0.9575],[0.0539,-0.9586],[0.1812,-0.9586],[0.1899,-0.9597],[0.3727,-0.9597],[0.3814,-0.9607],[0.451,-0.9607],[0.4597,-0.9597],[0.4793,-0.9597],[0.5097,-0.9597],[0.5185,-0.9586],[0.5554,-0.9575],[0.6132,-0.9511],[0.6363,-0.947],[0.6551,-0.9429],[0.678,-0.9364],[0.7142,-0.9236],[0.7397,-0.9111],[0.7581,-0.9001],[0.7779,-0.8872],[0.7946,-0.8745],[0.8098,-0.8615],[0.8337,-0.8376],[0.8605,-0.8044],[0.8704,-0.7904],[0.8877,-0.762],[0.9014,-0.7344],[0.9132,-0.7048],[0.9205,-0.6795],[0.9265,-0.6441],[0.9265,-0.6224],[0.9247,-0.6111],[0.922,-0.6018],[0.9192,-0.5959],[0.9132,-0.5878],[0.9062,-0.5817],[0.8959,-0.5757],[0.8768,-0.5698],[0.857,-0.5668],[0.8541,-0.5653],[0.8484,-0.5601],[0.7108,-0.3985],[0.6754,-0.3588],[0.6662,-0.3473],[0.6601,-0.3414],[0.5998,-0.2733],[0.5661,-0.2374],[0.5519,-0.2211],[0.5165,-0.1847],[0.5117,-0.1787],[0.5042,-0.172],[0.4997,-0.1667],[0.3996,-0.0666],[0.3936,-0.0618],[0.3876,-0.0546],[0.3816,-0.0498],[0.3627,-0.0317],[0.3613,-0.0282],[0.3627,-0.0249],[0.4301,0.034],[0.4393,0.0433],[0.4747,0.0753],[0.4893,0.0901],[0.4954,0.0949],[0.5143,0.114],[0.5204,0.1188],[0.6264,0.2239],[0.6325,0.2287],[0.7239,0.3212],[0.7287,0.3273],[0.7467,0.3452],[0.7515,0.3512],[0.7608,0.3604],[0.7744,0.3762],[0.7804,0.3821],[0.8087,0.4159],[0.8409,0.4577],[0.8638,0.4913],[0.8844,0.5252],[0.9057,0.5692],[0.9174,0.6021],[0.9249,0.6294],[0.9278,0.6439],[0.933,0.6887],[0.933,0.7094],[0.9319,0.7225],[0.9279,0.7522],[0.9237,0.7697],[0.9174,0.7906],[0.9102,0.8084],[0.9018,0.8251],[0.891,0.8426],[0.8834,0.8535],[0.8686,0.8713],[0.8577,0.8822],[0.8381,0.8985],[0.82,0.9108],[0.8104,0.9165],[0.7894,0.927],[0.7708,0.9345],[0.7553,0.9397],[0.7181,0.9493],[0.6664,0.9564],[0.636,0.9586],[0.3792,0.9586],[0.3705,0.9597],[0.3455,0.9597],[0.3368,0.9586],[0.3248,0.9586],[0.3161,0.9597],[0.3063,0.9586],[0.2943,0.9597],[0.1746,0.9597],[0.1659,0.9586],[0.1257,0.9586],[0.117,0.9597],[0.08,0.9597],[0.0713,0.9607],[-0.2323,0.9607],[-0.241,0.9597],[-0.3095,0.9597],[-0.3183,0.9607]],"holes":[[[-0.3167,0.574],[0.2965,0.5745],[0.3347,0.5713],[0.3644,0.5663],[0.3746,0.5634],[0.3846,0.5593],[0.3915,0.5553],[0.3996,0.5481],[0.4034,0.5432],[0.4081,0.5316],[0.4095,0.5191],[0.408,0.5076],[0.4028,0.4922],[0.3862,0.4641],[0.3659,0.4398],[0.3463,0.4181],[0.3359,0.4078],[0.3311,0.4017],[0.2837,0.3545],[0.2788,0.3484],[0.2616,0.332],[0.2571,0.3267],[0.1868,0.2565],[0.182,0.2505],[0.1596,0.2282],[0.1548,0.2222],[0.1433,0.2108],[0.1243,0.1896],[0.0998,0.1641],[0.0672,0.1271],[0.0513,0.107],[0.0424,0.0942],[0.0317,0.0765],[0.0234,0.0598],[0.0192,0.0488],[0.0142,0.032],[0.0114,0.0131],[0.0114,-0.012],[0.0143,-0.033],[0.0192,-0.0499],[0.0288,-0.0729],[0.0383,-0.0918],[0.0534,-0.1158],[0.0715,-0.139],[0.0922,-0.163],[0.1015,-0.1722],[0.1303,-0.2043],[0.1559,-0.2309],[0.1738,-0.2511],[0.1972,-0.2755],[0.2119,-0.2924],[0.2625,-0.3462],[0.275,-0.361],[0.2821,-0.368],[0.3147,-0.405],[0.3523,-0.4523],[0.3601,-0.463],[0.3719,-0.4827],[0.3758,-0.4908],[0.3809,-0.5064],[0.3814,-0.5201],[0.3809,-0.524],[0.3781,-0.5321],[0.3724,-0.5405],[0.3633,-0.5489],[0.3487,-0.5571],[0.3338,-0.5618],[0.3154,-0.5661],[0.2791,-0.5701],[0.2715,-0.5701],[0.2464,-0.5723],[0.2094,-0.5723],[0.2007,-0.5734],[0.0005,-0.5734],[-0.0082,-0.5723],[-0.0887,-0.5723],[-0.0974,-0.5712],[-0.1289,-0.5712],[-0.1376,-0.5701],[-0.1822,-0.5701],[-0.2127,-0.568],[-0.229,-0.568],[-0.2377,-0.5669],[-0.2639,-0.5658],[-0.3087,-0.5606],[-0.3187,-0.5587],[-0.3375,-0.5535],[-0.3455,-0.5506],[-0.359,-0.5434],[-0.3702,-0.5329],[-0.3752,-0.5259],[-0.3792,-0.5179],[-0.3806,-0.5128],[-0.3824,-0.4983],[-0.3817,-0.4914],[-0.3797,-0.4815],[-0.3757,-0.4692],[-0.3676,-0.4523],[-0.3609,-0.4404],[-0.3296,-0.3956],[-0.3059,-0.3659],[-0.2892,-0.3435],[-0.2249,-0.2663],[-0.1874,-0.2189],[-0.1792,-0.2098],[-0.1427,-0.1647],[-0.1068,-0.1179],[-0.0882,-0.0919],[-0.0687,-0.0624],[-0.053,-0.0313],[-0.0448,-0.0036],[-0.0419,0.0228],[-0.0419,0.0326],[-0.0448,0.0569],[-0.0507,0.0793],[-0.0601,0.1014],[-0.0676,0.1157],[-0.0806,0.1365],[-0.0965,0.1564],[-0.1172,0.1793],[-0.1254,0.1863],[-0.139,0.2],[-0.145,0.2048],[-0.1683,0.2282],[-0.1744,0.2331],[-0.2266,0.2853],[-0.2315,0.2914],[-0.2549,0.3147],[-0.2728,0.3349],[-0.2973,0.3604],[-0.3322,0.3996],[-0.3611,0.4338],[-0.3851,0.4652],[-0.3945,0.4797],[-0.4007,0.491],[-0.4063,0.5028],[-0.409,0.5131],[-0.4107,0.5234],[-0.41,0.5302],[-0.4076,0.5387],[-0.4007,0.5492],[-0.3893,0.5574],[-0.3701,0.5654],[-0.3438,0.5717],[-0.3302,0.5734]]]};

/* Ajustes de cor por material do modelo, que já vem preto: as laterais um pouco mais claras,
   para o contorno do aparelho aparecer no fundo preto do site. */
const PHONE_COLORS = {
  COLOUR_Black_Side_Panel: 0x3a3a40,
  COLOUR_Black_Backpanel: 0x151517
};

const root = document.documentElement;
const heroLogo = document.querySelector("[data-logo3d]");
const slot = document.querySelector("[data-phone-slot]");
const scrolly = slot && slot.closest(".scrolly");

if (heroLogo) start();

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch (e) {
    return false;
  }
}

function giveUp() {
  root.classList.remove("has-scrolly");
  heroLogo.classList.remove("is-3d");
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function start() {
  /* has-scrolly vem do script no <head>: tela larga (a mesma em que o logo aparece ao lado
     do título) e sem pedido de menos movimento. Sem ela, fica a imagem plana. */
  if (!scrolly || !root.classList.contains("has-scrolly") || !hasWebGL()) return giveUp();

  /* As bibliotecas baixam já; a montagem espera a página carregar (ou 1,5 s) para não atrasar o conteúdo. */
  const libs = Promise.all([
    import("three"),
    import("three/addons/loaders/GLTFLoader.js"),
    import("three/addons/environments/RoomEnvironment.js")
  ]);
  await new Promise((resolve) => {
    if (document.readyState === "complete") resolve();
    else addEventListener("load", resolve, { once: true });
    setTimeout(resolve, 1500);
  });

  try {
    const [THREE, { GLTFLoader }, { RoomEnvironment }] = await libs;
    build(THREE, GLTFLoader, RoomEnvironment, await loadImage(TEXTURE_URL));
  } catch (e) {
    giveUp(); // sem rede, CDN fora do ar ou qualquer falha: volta para a imagem
  }
}

/* ---------- utilidades ---------- */
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
const range = (p, a, b) => clamp01((p - a) / (b - a)); // 0 → 1 entre a e b
const easeInOut = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - (1 - t) * (1 - t);
const TAU = Math.PI * 2;

const PHONE_H = 2; // altura do iPhone em unidades (o modelo é escalado para isso)

/* Fases da rolagem, em telas roladas desde o topo da página (1 = uma altura da janela). */
const LOGO_IN = [0, 1.1];         // logo se aproxima até quase cobrir a tela
const LOGO_OUT = [0.96, 1.3];     // logo some enquanto passa da tela
const PHONE_IN = [1.03, 1.37];    // o iPhone aparece atrás dele, quase cobrindo tudo
const PHONE_BACK = [1.3, 3.2];    // iPhone se afasta girando até o lugar final
const UI_ON = [3.15, 3.45];       // a tela do iPhone acende
const UI_START = 3.35;            // compromissos na tela: daqui até UI_HOLD telas antes da conversa
const UI_HOLD = 0.4;              // pausa com os compromissos completos
/* Fim da seção, contado para trás a partir do ponto em que ela para de grudar (E):
   a tela vira conversa, as mensagens chegam e, por último, o iPhone sai e as mensagens voam para o feedback. */
const CHAT_SWAP = [4.75, 4.45];   // de E-4,75 a E-4,45: compromissos dão lugar à conversa
const CHAT_MSGS = [4.45, 1.4];    // mensagens entrando pelos lados do aparelho
const EXIT = [1.15, 0.1];         // iPhone para a esquerda e some; mensagens voam para a direita

/* ---------- tela do iPhone ---------- */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/* Tela apagada (preto absoluto, igual ao fundo do site) com Dynamic Island, barra de status e
   indicador de início. `aspect` = largura / altura da tela do modelo, para nada sair esticado. */
function drawScreen(aspect) {
  const W = 1024, H = Math.round(W / aspect);
  const c = document.createElement("canvas");
  const K = 1.5; // desenho em resolução maior, para a hora e os ícones não borrarem no giro
  c.width = W * K; c.height = H * K;
  const ctx = c.getContext("2d");
  ctx.scale(K, K);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, H);

  /* Dynamic Island, com contorno sutil para não sumir na tela preta */
  const cy = 74, iw = 212, ih = 88;
  roundRect(ctx, (W - iw) / 2, cy - ih / 2, iw, ih, ih / 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#2a2a2e";
  ctx.stroke();

  /* Barra de status, igual à versão em HTML (.phone-status): hora e seta de localização */
  ctx.fillStyle = "#f5f5f5";
  ctx.font = '600 52px "Geist", system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText("9:41", 130, cy + 19);
  ctx.beginPath();
  ctx.moveTo(271, cy - 18); ctx.lineTo(238, cy - 1.5); ctx.lineTo(253.5, cy + 1.3); ctx.lineTo(256.5, cy + 17);
  ctx.closePath(); ctx.fill();

  /* Sinal: quatro barras */
  for (let i = 0; i < 4; i++) {
    const h = 12 + i * 7;
    roundRect(ctx, 724 + i * 13, cy + 15 - h, 9, h, 2.5);
    ctx.fill();
  }

  /* Wi-Fi: três arcos e o ponto */
  ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.strokeStyle = "#f5f5f5";
  const wx = 810, wy = cy + 14;
  [10, 20, 30].forEach((r) => {
    ctx.beginPath(); ctx.arc(wx, wy, r, -Math.PI * 0.75, -Math.PI * 0.25); ctx.stroke();
  });
  ctx.beginPath(); ctx.arc(wx, wy - 1, 3.5, 0, TAU); ctx.fill();

  /* Bateria */
  ctx.lineWidth = 3; ctx.strokeStyle = "#8e8e93";
  roundRect(ctx, 852, cy - 13, 50, 26, 8); ctx.stroke();
  roundRect(ctx, 856, cy - 9, 42, 18, 5); ctx.fill();
  ctx.fillStyle = "#8e8e93";
  roundRect(ctx, 905, cy - 5, 4, 10, 2); ctx.fill();

  /* Indicador de início */
  ctx.fillStyle = "#e6e6e6";
  roundRect(ctx, (W - 360) / 2, H - 40, 360, 14, 7);
  ctx.fill();

  return c;
}

/* ---------- iPhone: modelo, cores e orientação ---------- */
function preparePhone(THREE, gltf, renderer) {
  const model = gltf.scene;
  model.updateMatrixWorld(true);
  const meshes = [];
  model.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const byMat = (name) => meshes.filter((m) => m.material.name === name);
  const centerOf = (list) => {
    const b = new THREE.Box3();
    list.forEach((m) => b.expandByObject(m));
    return b.getCenter(new THREE.Vector3());
  };

  /* Orientação: o eixo mais fino vira a profundidade (tela para +z) e o mais longo vira a altura
     (câmeras para cima). Assim não depende de como o arquivo foi exportado. */
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3()).toArray();
  const mid = box.getCenter(new THREE.Vector3()).toArray();
  const axes = [0, 1, 2].sort((a, b) => size[a] - size[b]); // [fino, médio, longo]
  const unit = (axis, sign) => new THREE.Vector3().setComponent(axis, sign || 1);
  const screenAt = centerOf(byMat("COLOUR_Black_Screen")).toArray();
  const lensAt = centerOf(byMat("BASE_Cam_Lens01")).toArray();
  const front = unit(axes[0], Math.sign(screenAt[axes[0]] - mid[axes[0]]));
  const up = unit(axes[2], Math.sign(lensAt[axes[2]] - mid[axes[2]]));
  const right = new THREE.Vector3().crossVectors(up, front);
  const basis = new THREE.Matrix4().makeBasis(right, up, front);

  const turn = new THREE.Group();
  turn.quaternion.setFromRotationMatrix(basis).invert();
  turn.add(model);
  const fit = new THREE.Group();
  fit.add(turn);
  fit.updateMatrixWorld(true);
  const b2 = new THREE.Box3().setFromObject(fit);
  const k = PHONE_H / b2.getSize(new THREE.Vector3()).y;
  fit.scale.setScalar(k);
  fit.position.copy(b2.getCenter(new THREE.Vector3()).multiplyScalar(-k));
  fit.updateMatrixWorld(true);

  /* Materiais: o modelo já é preto; aqui a traseira fica opaca e a frente vira preto puro, sem luz,
     igual à tela em HTML. Câmera e sensores da frente também, para a Dynamic Island ficar lisa. */
  const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
  let screen = null;
  const front3d = [];
  meshes.forEach((m) => {
    const mat = m.material;
    if (PHONE_COLORS[mat.name] !== undefined) mat.color.setHex(PHONE_COLORS[mat.name]);
    if (mat.name === "COLOUR_Black_Backpanel") { mat.transparent = false; mat.opacity = 1; mat.depthWrite = true; }
    /* O logotipo é um recorte na traseira preenchido por outra peça: com o mesmo material e uma placa
       logo atrás, para fechar o vão do contorno, a traseira fica lisa. */
    if (mat.name === "COLOUR_Black_Apple") {
      m.material = byMat("COLOUR_Black_Backpanel")[0].material;
      m.geometry.computeBoundingBox();
      const gb = m.geometry.boundingBox, gs = gb.getSize(new THREE.Vector3());
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(gs.x * 1.15, gs.y * 1.15), m.material);
      gb.getCenter(plate.position);
      plate.position.z = gb.min.z + 0.00005;
      plate.rotation.y = Math.PI;
      m.add(plate);
    }
    if (mat.name === "COLOUR_Black_Screen") { screen = m; front3d.push(m); }
    if (mat.name === "BASE_Glass_Black") { m.material = black; front3d.push(m); }
    if (/^Front_(Cam|Sensor)/.test(m.parent.name)) m.material = black;
  });

  /* Tela desenhada aqui, no lugar do papel de parede do modelo. */
  if (screen) {
    const sb = new THREE.Box3().setFromObject(screen).getSize(new THREE.Vector3());
    const tex = new THREE.CanvasTexture(drawScreen(sb.x / sb.y));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false; // mesma convenção das coordenadas de textura do glTF
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    screen.material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  }

  /* Vidro da frente: uma película que só soma o reflexo do estúdio por cima da tela durante o giro. */
  const glass = new THREE.MeshStandardMaterial({
    color: 0x000000, roughness: 0.06, metalness: 0, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  front3d.forEach((m) => {
    const film = new THREE.Mesh(m.geometry, glass);
    film.renderOrder = 1;
    m.add(film);
    meshes.push(film);
  });

  /* Frente do aparelho, para alinhar a tela com o espaço marcado no HTML. */
  const frontZ = new THREE.Box3().setFromObject(screen || fit).max.z;
  const mats = [...new Set(meshes.map((m) => m.material))];
  /* Peças da traseira: ficam de fora enquanto o aparelho surge transparente, senão aparecem através da tela. */
  const back = meshes.filter((m) => m.parent.name.startsWith("Back_"));
  return { object: fit, frontZ, glass, mats, back };
}

/* ---------- cena ---------- */
function build(THREE, GLTFLoader, RoomEnvironment, logoImage) {
  const pointerFine = matchMedia("(pointer: fine)").matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.className = "scene3d";
  canvas.style.display = ""; // o Three.js põe display:block no estilo, o que anularia o atributo hidden
  canvas.setAttribute("aria-hidden", "true");

  const scene = new THREE.Scene();
  /* Reflexos de um "estúdio" gerado aqui mesmo: é o que dá cara de metal e vidro ao aparelho. */
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  pmrem.dispose();

  const FOV = 28;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 200);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x1f8a62, 0.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(3, 4, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8be0b8, 1.4);
  rim.position.set(-4, -2, -3);
  scene.add(rim);

  /* Logo: contorno em unidades, com o eixo y para cima. */
  const toVec = (p) => new THREE.Vector2(p[0], p[1]);
  const logoShape = new THREE.Shape(LOGO.outer.map(toVec));
  LOGO.holes.forEach((h) => logoShape.holes.push(new THREE.Path(h.map(toVec))));
  const logoGeo = new THREE.ExtrudeGeometry(logoShape, {
    depth: 0.2, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.02, bevelSegments: 5, curveSegments: 1
  });
  logoGeo.center();

  /* As coordenadas de textura das faces vão de -1 a 1; aqui viram 0 a 1. */
  const logoTex = new THREE.Texture(logoImage);
  logoTex.needsUpdate = true;
  logoTex.colorSpace = THREE.SRGBColorSpace;
  logoTex.repeat.set(0.5, 0.5);
  logoTex.offset.set(0.5, 0.5);
  logoTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const logoMats = [
    new THREE.MeshStandardMaterial({
      map: logoTex, emissive: 0xffffff, emissiveMap: logoTex,
      emissiveIntensity: 0.45, // mantém as cores do logo vivas mesmo no lado menos iluminado
      roughness: 0.35, metalness: 0.1, envMapIntensity: 0.6, transparent: true, toneMapped: false
    }),
    new THREE.MeshStandardMaterial({ color: 0x2aa577, roughness: 0.4, metalness: 0.2, envMapIntensity: 0.8, transparent: true })
  ];
  const logo = new THREE.Mesh(logoGeo, logoMats); // grupo 0: faces, grupo 1: laterais
  logo.renderOrder = 2; // na troca, o logo passa na frente do iPhone
  scene.add(logo);

  /* Segundo logo, o que pousa no card "A loja física está chegando" (mesma forma, materiais próprios
     para a transparência não afetar o do hero). */
  const landMats = logoMats.map((m) => m.clone());
  const landLogo = new THREE.Mesh(logoGeo, landMats);
  landLogo.renderOrder = 2;
  landLogo.visible = false;
  scene.add(landLogo);

  /* iPhone: entra na cena quando o modelo terminar de baixar (até lá, só o logo). */
  const phone = new THREE.Group();
  phone.visible = false;
  scene.add(phone);
  let model = null, base = null;
  new GLTFLoader().load(MODEL_URL, (gltf) => {
    model = preparePhone(THREE, gltf, renderer);
    phone.add(model.object);
    base = new Map(model.mats.map((m) => [m, { opacity: m.opacity, transparent: m.transparent }]));
  });

  const setOpacity = (mats, o) => mats.forEach((m) => { m.opacity = o; m.depthWrite = o > 0.98; });
  /* Aparelho: transparência só durante a entrada; depois volta ao normal de cada material. */
  let phoneFading = null;
  function setPhoneOpacity(o) {
    const fading = o < 0.999;
    model.mats.forEach((m) => {
      const b = base.get(m);
      const transparent = fading || b.transparent;
      if (m.transparent !== transparent) { m.transparent = transparent; m.needsUpdate = true; }
      m.opacity = b.opacity * o;
    });
    model.back.forEach((m) => { m.visible = !fading; });
    phoneFading = fading;
  }

  document.body.append(canvas);

  /* ---------- tamanho e posição ---------- */
  let W = 0, H = 0;
  function resize() {
    W = root.clientWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  addEventListener("resize", resize);
  resize();

  /* Distância da câmera para que `units` unidades do objeto ocupem `px` pixels na tela. */
  const depthFor = (units, px) => (units * H) / (2 * tanHalf * px);
  /* Põe o objeto na distância d, com o centro no ponto (cx, cy) da tela. */
  function place(obj, cx, cy, d) {
    const k = (2 * d * tanHalf) / H; // unidades por pixel nessa distância
    obj.position.set((cx - W / 2) * k, -(cy - H / 2) * k, -d);
  }
  const centerOf = (el) => {
    const b = el.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, bottom: b.bottom };
  };

  /* Rolagem em telas (0 no topo) e onde a seção da sequência termina de grudar. */
  const scrollEnd = () => Math.max(0, (scrolly.getBoundingClientRect().bottom + scrollY - H) / H);
  const scrollProgress = () => Math.min(scrollY / H, scrollEnd());

  /* Conteúdo da tela do iPhone: cada passo (linha do título, texto, itens) ganha --t de 0 a 1. */
  const ui = slot.querySelector("[data-phone-ui]");
  const steps = ui ? [...ui.querySelectorAll(".phone-ui__step")] : [];
  /* Separa as palavras das linhas do título e dos itens da lista, para surgirem uma a uma (ver .w no CSS). */
  if (ui) ui.querySelectorAll(".phone-ui__title .phone-ui__step, .phone-ui__text").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.style.setProperty("--n", words.length);
    el.replaceChildren(...words.flatMap((word, i) => {
      const w = document.createElement("span");
      w.className = "w";
      w.style.setProperty("--i", i);
      w.textContent = word;
      return i ? [" ", w] : [w];
    }));
  });
  /* Conversa que substitui os compromissos: cada mensagem ganha --t (o CSS divide em chegada, pausa na borda e encaixe). */
  const chat = slot.querySelector("[data-phone-chat]");
  const bubbles = chat ? [...chat.querySelectorAll(".bubble")] : [];
  bubbles.forEach((el, i) => el.style.setProperty("--i", i));

  const shown = new Map();
  function setVar(el, name, value) {
    const v = Math.round(value * 1000) / 1000;
    const key = el === slot ? name : el;
    if (shown.get(key) === v) return;
    shown.set(key, v);
    el.style.setProperty(name, v);
  }

  /* ---------- movimento ---------- */
  let canvasFilter = "";
  let pointerX = 0, pointerY = 0, rotX = 0.08, rotY = -0.3, eased = scrollProgress();
  if (pointerFine) {
    addEventListener("pointermove", (e) => {
      pointerX = Math.max(-1, Math.min(1, (e.clientX - W / 2) / (W / 2)));
      pointerY = Math.max(-1, Math.min(1, (e.clientY - H / 2) / (H / 2)));
    }, { passive: true });
  }

  function draw(t) {
    /* Rolagem suavizada; saltos grandes (links do menu) vão direto. */
    const target = scrollProgress();
    eased = Math.abs(target - eased) > 0.7 ? target : eased + (target - eased) * 0.14;
    const p = eased;

    /* Logo: parte do lugar dele no hero (com a página no topo) e vem para o centro, cada vez mais perto.
       O ponto de partida não sobe com o hero: o logo fica na tela enquanto o texto vai embora. */
    const box = centerOf(heroLogo);
    box.y += scrollY;
    const a = easeInOut(range(p, LOGO_IN[0], LOGO_IN[1]));
    const fade = range(p, LOGO_OUT[0], LOGO_OUT[1]);
    const logoOpacity = 1 - easeInOut(fade);
    logo.visible = logoOpacity > 0.001 && box.w > 0;
    if (logo.visible) {
      const dStart = depthFor(2.593, box.w);                // mesmo tamanho do logo no quadro do hero
      const dCover = depthFor(2, 1.15 * Math.max(W, H));    // quase cobrindo a tela
      const d = lerp(dStart, dCover, a) * lerp(1, 0.4, easeInOut(fade)); // e passa da tela ao sumir
      place(logo, lerp(box.x, W / 2, a), lerp(box.y, H / 2, a), d);

      /* No hero: balanço lento e inclinação para o mouse. Ao se aproximar, fica de frente. */
      const swing = Math.sin(t * 0.0006) * 0.38;
      rotY += (swing + pointerX * 0.35 - rotY) * 0.05;
      rotX += (0.08 + pointerY * 0.25 - rotX) * 0.05;
      const idle = 1 - easeOut(a);
      logo.rotation.set(rotX * idle, rotY * idle, 0);
      logo.position.y += Math.sin(t * 0.0011) * 0.04 * idle;
      setOpacity(logoMats, logoOpacity);
    }

    /* Fim da seção: a saída move o espaço marcado (o CSS usa --exit), e o iPhone, que segue esse espaço, vai junto. */
    const E = scrollEnd();
    const exit = easeInOut(range(p, E - EXIT[0], E - EXIT[1]));
    setVar(slot, "--exit", exit);

    /* iPhone: aparece quase cobrindo a tela e se afasta girando até o lugar marcado. */
    const phoneOpacity = easeInOut(range(p, PHONE_IN[0], PHONE_IN[1]));
    /* Na saída, some o quadro inteiro de uma vez: apagando peça por peça, dava para ver o aparelho por dentro. */
    const gone = easeInOut(range(exit, 0.5, 0.95));
    setVar(slot, "--gone", gone);
    phone.visible = !!model && phoneOpacity > 0.001 && gone < 0.999;
    const filter = phone.visible && gone > 0.001 ? `opacity(${(1 - gone).toFixed(3)})` : "";
    if (filter !== canvasFilter) renderer.domElement.style.filter = canvasFilter = filter;
    if (phone.visible) {
      const b = easeInOut(range(p, PHONE_BACK[0], PHONE_BACK[1]));
      const end = centerOf(slot);
      const coverPx = Math.max((0.92 * W) / 0.4816, 1.05 * H); // altura com que a largura quase cobre a tela
      /* No fim, a frente do aparelho (não o centro dele) fica exatamente do tamanho do espaço marcado,
         para o conteúdo em HTML coincidir com a tela desenhada. */
      const dEnd = depthFor(PHONE_H, end.h) + model.frontZ;
      const d = lerp(depthFor(PHONE_H, coverPx), dEnd, easeOut(b));
      place(phone, lerp(W / 2, end.x, b), lerp(H / 2, end.y, b), d);

      /* Uma volta inteira em torno do próprio eixo, terminando de frente e parado. */
      phone.rotation.set(Math.sin(b * Math.PI) * 0.18, -TAU * (1 - b), 0);
      if (phoneOpacity < 0.999 || phoneFading) setPhoneOpacity(phoneOpacity);
      /* O vidro reflete o estúdio durante o giro; parado de frente, some para a tela ficar no preto exato. */
      if (model.glass) model.glass.opacity = base.get(model.glass).opacity * phoneOpacity * (1 - easeInOut(range(b, 0.8, 1)));
    }

    /* Tela do iPhone: acende e o conteúdo vai se formando, um passo depois do outro. */
    setVar(slot, "--ui", easeInOut(range(p, UI_ON[0], UI_ON[1])));
    if (steps.length) {
      const q = range(p, UI_START, Math.max(UI_START + 0.5, E - CHAT_SWAP[0] - UI_HOLD));
      const slotLen = 1 / (steps.length + 0.8); // cada passo dura 1,8 "vagas": um começa antes do outro terminar
      steps.forEach((el, i) => setVar(el, "--t", easeOut(range(q, i * slotLen, (i + 1.8) * slotLen))));
    }
    /* Conversa: troca de tela e mensagens chegando uma a uma (--t linear; o CSS faz as fases). */
    setVar(slot, "--chat", easeInOut(range(p, E - CHAT_SWAP[0], E - CHAT_SWAP[1])));
    if (bubbles.length) {
      const q = range(p, E - CHAT_MSGS[0], E - CHAT_MSGS[1]);
      const len = 1 / (bubbles.length + 2); // cada uma dura 3 "vagas": as últimas ficam na borda enquanto outras chegam
      bubbles.forEach((el, i) => setVar(el, "--t", range(q, i * len, (i + 3) * len)));
    }

    drawLand(t);
    renderer.render(scene, camera);
  }

  /* ---------- logo que pousa no card da loja ---------- */
  const land = document.querySelector("[data-logo-land]");
  let landSeen = false, landQ = 0;
  if (land) {
    new IntersectionObserver(([entry]) => { landSeen = entry.isIntersecting; update(); }, { rootMargin: "15% 0px" }).observe(land);
  }
  const syncLand = () => land && land.classList.toggle("is-3d", W >= 900);

  /* Desce girando do alto da tela enquanto o card sobe, e termina de frente, no lugar da imagem.
     O andamento vai de 0 (centro do espaço logo abaixo da tela) a 1 (centro a 55% da altura). */
  function drawLand(t) {
    landLogo.visible = false;
    if (!land || !landSeen) return;
    const r = centerOf(land);
    if (!r.w) return;
    const target = clamp01((H * 1.05 - r.y) / (H * 0.5));
    landQ = Math.abs(target - landQ) > 0.5 ? target : landQ + (target - landQ) * 0.14;
    const e = easeOut(landQ);
    const o = easeOut(range(landQ, 0, 0.35));
    if (o < 0.001) return;
    landLogo.visible = true;
    const dEnd = depthFor(2, r.w);
    place(landLogo, lerp(Math.min(r.x + W * 0.08, W - r.w * 0.4), r.x, e), lerp(r.y - H * 0.6, r.y, e), lerp(dEnd * 0.55, dEnd, e));
    /* Uma volta e meia até parar de frente; parado, balança devagar. */
    const swing = Math.sin(t * 0.0007) * 0.28;
    landLogo.rotation.set(0.35 * (1 - e) + Math.sin(t * 0.0009) * 0.05 * e, -TAU * 1.5 * (1 - e) + swing * e, 0.25 * (1 - e));
    landLogo.position.y += Math.sin(t * 0.0011) * 0.03 * e;
    setOpacity(landMats, o);
  }

  /* ---------- quando desenhar ---------- */
  let running = false, frame = 0;
  /* Ativo enquanto o hero, a seção da sequência ou o card da loja estão na tela, em tela larga e com a aba aberta. */
  const active = () => !document.hidden && W >= 900 && (scrolly.getBoundingClientRect().bottom > 0 || landSeen);

  function loop(t) {
    draw(t);
    frame = requestAnimationFrame(loop);
  }
  function update() {
    const should = active();
    canvas.hidden = !should;
    if (should && !running) { running = true; frame = requestAnimationFrame(loop); }
    if (!should && running) { running = false; cancelAnimationFrame(frame); }
  }
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  addEventListener("resize", syncLand);
  document.addEventListener("visibilitychange", update);

  draw(performance.now());
  heroLogo.classList.add("is-3d");
  syncLand();
  requestAnimationFrame(() => canvas.classList.add("is-ready"));
  update();
}
