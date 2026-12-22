/* ================================================================
   THE DRUNKEN BEAN — the WebGL stage
   One cup, one moon, one column of steam, living in a fixed canvas
   behind the whole page. Scroll drives where the cup goes.
   ================================================================ */
window.TDB = window.TDB || {};

(function () {
  var canvas = document.getElementById("stage");
  if (!canvas || typeof THREE === "undefined") {
    document.body.classList.add("no-webgl");
    return;
  }

  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mobile = document.documentElement.clientWidth < 760;

  /* ---------------------------------------------------------------
     THE LABEL — drawn to a canvas, wrapped round the cup.
     Skull above, wordmark below: the real cup's layout.
  ----------------------------------------------------------------*/
  function drawSkull(g, cx, cy, s) {
    g.save(); g.translate(cx, cy); g.scale(s, s);

    /* cranium + jaw, one silhouette */
    g.fillStyle = "#EDE6DC";
    g.beginPath();
    g.ellipse(0, -14, 86, 82, 0, Math.PI, 0);
    g.bezierCurveTo(86, 44, 68, 72, 43, 84);
    g.bezierCurveTo(39, 114, 23, 130, 0, 130);
    g.bezierCurveTo(-23, 130, -39, 114, -43, 84);
    g.bezierCurveTo(-68, 72, -86, 44, -86, -14);
    g.closePath(); g.fill();

    /* forehead flower */
    g.save(); g.translate(0, -54);
    for (var f = 0; f < 6; f++) {
      g.save(); g.rotate(f * Math.PI / 3);
      g.fillStyle = f % 2 ? "#8B1118" : "#C2622A";
      g.beginPath(); g.ellipse(0, -11, 4.6, 8.6, 0, 0, 6.2832); g.fill();
      g.restore();
    }
    g.fillStyle = "#0A0A0A";
    g.beginPath(); g.arc(0, 0, 4.4, 0, 6.2832); g.fill();
    g.restore();

    /* eyes: marigold petal rings round a black socket */
    [-42, 42].forEach(function (ex) {
      for (var i = 0; i < 12; i++) {
        g.save(); g.translate(ex, 2); g.rotate(i * Math.PI / 6);
        g.fillStyle = i % 3 === 0 ? "#2B7E8C" : (i % 3 === 1 ? "#C2622A" : "#8B1118");
        g.beginPath(); g.ellipse(0, -31, 5.4, 11, 0, 0, 6.2832); g.fill();
        g.restore();
      }
      g.fillStyle = "#0A0A0A";
      g.beginPath(); g.arc(ex, 2, 21, 0, 6.2832); g.fill();
      g.strokeStyle = "#8B1118"; g.lineWidth = 2;
      g.beginPath(); g.arc(ex, 2, 21, 0, 6.2832); g.stroke();
    });

    /* nose: inverted heart */
    g.fillStyle = "#0A0A0A";
    g.beginPath();
    g.moveTo(0, 58); g.bezierCurveTo(-14, 42, -18, 34, -18, 29);
    g.bezierCurveTo(-18, 23, -12, 21, -8, 25);
    g.bezierCurveTo(-5, 28, -2, 30, 0, 33);
    g.bezierCurveTo(2, 30, 5, 28, 8, 25);
    g.bezierCurveTo(12, 21, 18, 23, 18, 29);
    g.bezierCurveTo(18, 34, 14, 42, 0, 58);
    g.closePath(); g.fill();

    /* stitched mouth */
    g.strokeStyle = "#0A0A0A"; g.lineCap = "round";
    g.lineWidth = 3.4;
    g.beginPath(); g.moveTo(-38, 90); g.lineTo(38, 90); g.stroke();
    g.lineWidth = 2.6;
    for (var t = -30; t <= 30; t += 10) {
      g.beginPath(); g.moveTo(t, 78); g.lineTo(t, 102); g.stroke();
    }
    /* cheek flourishes */
    g.strokeStyle = "#2B7E8C"; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(-74, 36); g.quadraticCurveTo(-64, 48, -66, 62); g.stroke();
    g.beginPath(); g.moveTo(74, 36); g.quadraticCurveTo(64, 48, 66, 62); g.stroke();
    g.restore();
  }

  function buildLabel() {
    var c = document.createElement("canvas");
    c.width = 2048; c.height = 1024;
    var g = c.getContext("2d");
    g.fillStyle = "#0A0A0A"; g.fillRect(0, 0, c.width, c.height);

    /* The lettering is printed ONCE, at the middle of the texture, so it can
       never meet itself: two copies left only 4px between them and the wrap
       point read as "...en BeanThe Dru...". The mark alone goes on the
       opposite face, which cannot collide with type, so the cup still has
       something to show from behind. */
    drawSkull(g, 0, 520, 1.9);
    drawSkull(g, 2048, 520, 1.9);
    [1024].forEach(function (cx) {
      drawSkull(g, cx, 400, 1.55);

      g.textAlign = "center";
      g.fillStyle = "#EDE6DC";
      g.font = '400 132px "UnifrakturMaguntia", Georgia, serif';
      g.fillText("The Drunken Bean", cx, 760);

      g.fillStyle = "#B9A58A";
      g.font = '400 30px "Jost", Helvetica, sans-serif';
      if (g.letterSpacing !== undefined) g.letterSpacing = "16px";
      g.fillText("EST. 2025", cx, 830);
      if (g.letterSpacing !== undefined) g.letterSpacing = "0px";
    });

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  /* ---------------------------------------------------------------
     SCENE
  ----------------------------------------------------------------*/
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  camera.position.set(0, 0, 9);

  var renderer = new THREE.WebGLRenderer({
    canvas: canvas, alpha: true, antialias: !mobile,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  /* ---- the moon, far behind everything ---- */
  var moonMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader:
      "varying vec2 vUv;" +
      "void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:
      "varying vec2 vUv;uniform float uTime;uniform float uAlpha;" +
      "float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
      "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);" +
      "return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}" +
      "void main(){" +
      "  vec2 p=vUv-0.5; float d=length(p);" +
      "  float disc=smoothstep(0.50,0.47,d);" +
      "  float halo=smoothstep(0.50,0.12,d)*0.55;" +
      /* mottled surface so it reads as a moon, not a radial gradient */
      "  float m=noise(p*9.0+uTime*0.01)*0.5+noise(p*22.0)*0.3;" +
      "  vec3 deep=vec3(0.345,0.047,0.062);" +
      "  vec3 lit=vec3(0.62,0.10,0.12);" +
      "  vec3 col=mix(deep,lit,m);" +
      "  col*=0.72+0.45*smoothstep(0.5,0.0,length(p-vec2(-0.08,0.09)));" +
      "  float a=disc*0.95+halo*0.5;" +
      "  gl_FragColor=vec4(col,a*uAlpha);" +
      "}"
  });
  var moon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), moonMat);
  moon.position.set(0, -1.5, -14);
  moon.scale.setScalar(9);
  moon.renderOrder = -1;
  scene.add(moon);

  /* ---------------------------------------------------------------
     THE CUP.  Orientation is explicit:
       rim  (wide, r=0.90) at the TOP, y = +1.15
       base (narrow, r=0.56) at the BOTTOM, y = -1.15
       lid sits ON the rim; steam rises FROM the lid.
  ----------------------------------------------------------------*/
  var cup = new THREE.Group();

  var R_TOP = 0.90, R_BASE = 0.56, H = 2.30, Y_RIM = H / 2, Y_BASE = -H / 2;

  /* FrontSide, not DoubleSide. The cup is sealed -- lid on top, disc at the
     bottom -- so its interior is never legitimately in view. With DoubleSide
     the far wall's inside face is drawn too, and the moment opacity drops
     below 1 (which is most of the page, as the cup recedes) the near and far
     walls blend together and the cup reads as glass. */
  var bodyMat = new THREE.MeshStandardMaterial({
    map: buildLabel(), roughness: 0.68, metalness: 0.04, side: THREE.FrontSide
  });
  var body = new THREE.Mesh(
    new THREE.CylinderGeometry(R_TOP, R_BASE, H, 128, 1, true), bodyMat
  );
  cup.add(body);

  var plastic = new THREE.MeshStandardMaterial({
    color: 0x121011, roughness: 0.34, metalness: 0.18
  });

  /* rolled paper rim */
  var rim = new THREE.Mesh(new THREE.TorusGeometry(R_TOP + 0.015, 0.042, 14, 128),
    new THREE.MeshStandardMaterial({ color: 0x15100F, roughness: 0.6 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = Y_RIM;
  cup.add(rim);

  /* lid: skirt + dome + sip hole, all above the rim */
  var skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.955, 0.945, 0.17, 128), plastic);
  skirt.position.y = Y_RIM + 0.06; cup.add(skirt);
  var dome = new THREE.Mesh(new THREE.CylinderGeometry(0.70, 0.94, 0.20, 128), plastic);
  dome.position.y = Y_RIM + 0.24; cup.add(dome);
  var deck = new THREE.Mesh(new THREE.CircleGeometry(0.70, 128), plastic);
  deck.rotation.x = -Math.PI / 2; deck.position.y = Y_RIM + 0.34; cup.add(deck);
  var sip = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1 }));
  sip.position.set(0.40, Y_RIM + 0.345, 0.06); cup.add(sip);

  /* base disc */
  var base = new THREE.Mesh(new THREE.CircleGeometry(R_BASE, 128),
    new THREE.MeshStandardMaterial({ color: 0x0C0A0A, roughness: 0.9 }));
  base.rotation.x = Math.PI / 2; base.position.y = Y_BASE;
  cup.add(base);

  /* ---- steam: a twisted plane sampling scrolling noise ---- */
  var steamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uFade: { value: 1 } },
    vertexShader:
      "uniform float uTime;varying vec2 vUv;" +
      "mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}" +
      "void main(){" +
      "  vUv=uv; vec3 p=position;" +
      "  float tw=(uv.y-0.5)*1.5 + uTime*0.12;" +
      "  p.xz = rot(tw) * p.xz;" +
      "  p.x += sin(uv.y*5.0 + uTime*0.7)*0.16*uv.y;" +
      "  p.z += cos(uv.y*4.0 + uTime*0.5)*0.14*uv.y;" +
      "  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);" +
      "}",
    fragmentShader:
      "uniform float uTime;uniform float uFade;varying vec2 vUv;" +
      "float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
      "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);" +
      "return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}" +
      "float fbm(vec2 p){float v=0.0,a=0.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.02;a*=0.5;}return v;}" +
      "void main(){" +
      "  vec2 uv=vUv; uv.y -= uTime*0.075; uv.x *= 1.6;" +
      "  float n=fbm(uv*4.0);" +
      "  n=smoothstep(0.36,0.92,n);" +
      "  n*=smoothstep(0.0,0.18,vUv.y);" +          /* born at the lid */
      "  n*=smoothstep(1.0,0.42,vUv.y);" +          /* dissolves high up */
      "  n*=smoothstep(0.0,0.22,vUv.x)*smoothstep(1.0,0.78,vUv.x);" +
      "  gl_FragColor=vec4(vec3(0.91,0.87,0.80),n*0.30*uFade);" +
      "}"
  });
  var steam = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.2, 20, 80), steamMat);
  steam.position.y = Y_RIM + 0.34 + 1.6;
  cup.add(steam);

  scene.add(cup);

  /* ---- light: cold key from the left, ember fill, red bounce ---- */
  scene.add(new THREE.AmbientLight(0x241C1C, 1.0));
  var key = new THREE.DirectionalLight(0xF2E7D6, 2.0); key.position.set(-5, 4, 4);
  scene.add(key);
  var fill = new THREE.DirectionalLight(0xB9A58A, 0.85); fill.position.set(5, 1, -2);
  scene.add(fill);
  var bounce = new THREE.PointLight(0x8B1118, 3.2, 14); bounce.position.set(0, -1.9, 2.4);
  scene.add(bounce);
  var rimL = new THREE.DirectionalLight(0x8B1118, 1.5); rimL.position.set(0, 2, -6);
  scene.add(rimL);

  /* ---------------------------------------------------------------
     CHOREOGRAPHY — where the cup is at each point of the scroll
  ----------------------------------------------------------------*/
  var KEYS = [
    /* p      x      y      z     rotX   rotZ   scale  opacity steam */
    { p: 0.00, x: 0.00, y: -0.15, z: 0.0, rx: 0.06, rz: 0.02, s: 1.00, o: 1.0, st: 1.0 },
    { p: 0.14, x: 2.05, y: -0.25, z: -1.2, rx: 0.14, rz: -0.10, s: 0.86, o: 1.0, st: 0.7 },
    { p: 0.30, x: -2.15, y: -0.05, z: -0.8, rx: -0.08, rz: 0.12, s: 0.92, o: 1.0, st: 0.8 },
    { p: 0.46, x: 0.00, y: 0.35, z: -5.2, rx: 0.10, rz: 0.00, s: 1.20, o: 0.9, st: 0.4 },
    { p: 0.57, x: 0.00, y: 0.60, z: -7.0, rx: 0.10, rz: 0.00, s: 1.20, o: 0.0, st: 0.0 },
    { p: 0.68, x: 2.40, y: 0.00, z: -3.0, rx: 0.12, rz: -0.14, s: 0.72, o: 0.55, st: 0.3 },
    { p: 0.82, x: -2.60, y: 0.15, z: -3.4, rx: -0.10, rz: 0.16, s: 0.72, o: 0.45, st: 0.3 },
    { p: 0.95, x: 0.00, y: -0.10, z: 0.6, rx: 0.04, rz: 0.00, s: 1.18, o: 1.0, st: 1.0 },
    { p: 1.00, x: 0.00, y: -0.10, z: 0.6, rx: 0.04, rz: 0.00, s: 1.18, o: 1.0, st: 1.0 }
  ];
  var MOON = [
    { p: 0.00, y: -2.6, z: -15, s: 8.0, o: 0.55 },
    { p: 0.30, y: -1.0, z: -14, s: 10.0, o: 0.7 },
    { p: 0.46, y: 0.6, z: -11, s: 15.0, o: 1.0 },
    { p: 0.57, y: 1.2, z: -11, s: 15.0, o: 0.0 },
    { p: 0.72, y: 0.4, z: -13, s: 11.0, o: 0.6 },
    { p: 0.95, y: 0.5, z: -10, s: 17.0, o: 1.0 },
    { p: 1.00, y: 0.5, z: -10, s: 17.0, o: 1.0 }
  ];

  function sample(keys, p) {
    var a = keys[0], b = keys[keys.length - 1];
    for (var i = 0; i < keys.length - 1; i++) {
      if (p >= keys[i].p && p <= keys[i + 1].p) { a = keys[i]; b = keys[i + 1]; break; }
    }
    var span = b.p - a.p;
    var t = span <= 0 ? 0 : (p - a.p) / span;
    t = t * t * (3 - 2 * t);                       /* smoothstep between keys */
    var out = {};
    for (var k in a) if (k !== "p") out[k] = a[k] + (b[k] - a[k]) * t;
    return out;
  }

  /* ---------------------------------------------------------------
     DRIVE
  ----------------------------------------------------------------*/
  var prog = 0, progT = 0;
  var mx = 0, my = 0, cmx = 0, cmy = 0;
  /* The lettering sits at u=0.5, which is the back of the cylinder at
     rotation 0, so the anchor is a half turn. Two full turns across the
     page then puts the front of the cup toward the reader at the top, the
     middle and the bottom. */
  var FRONT = Math.PI, TURNS = 2, TAU = Math.PI * 2;

  function readScroll() {
    var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    progT = Math.min(1, Math.max(0, scrollY / max));
  }
  readScroll();
  addEventListener("scroll", readScroll, { passive: true });

  addEventListener("mousemove", function (e) {
    mx = e.clientX / innerWidth - 0.5;
    my = e.clientY / innerHeight - 0.5;
  });

  /* declared ahead of resize(), which assigns them on first call */
  var spread = 1, phoneScale = 1, narrow = false;

  function resize() {
    /* the layout viewport, not innerWidth: when they disagree the canvas
       ends up wider than the page and the cup drifts off centre */
    var w = document.documentElement.clientWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    /* keep the cup a sensible size on narrow screens */
    var portrait = w / h < 0.85;
    camera.position.z = portrait ? 11.8 : 9;
    phoneScale = portrait ? 0.78 : 1;
    narrow = w < 760;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    camera.updateProjectionMatrix();
    mobile = w < 760;
  }
  resize();
  addEventListener("resize", resize);

  function layoutSpread() {
    spread = document.documentElement.clientWidth < 980 ? 0.25 : 1;
  }
  layoutSpread();
  addEventListener("resize", layoutSpread);

  /* On a phone the cup cannot swing clear of the text the way it does on a
     wide screen, so it would sit dead centre behind every section. Let it
     hold the hero and the finale, where it has the screen to itself, and
     drop back to atmosphere everywhere in between. */
  function smooth(e0, e1, x) {
    var t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }
  function phoneDim(p) {
    if (!narrow) return 1;
    var hero = 1 - smooth(0.03, 0.14, p);
    var end = smooth(0.93, 0.995, p);   /* the archive sits at ~0.91, so the
                                           finale window has to start after it */
    return Math.max(0.18, hero, end);
  }

  var clock = new THREE.Clock();
  var visible = true;
  document.addEventListener("visibilitychange", function () {
    visible = !document.hidden;
  });

  function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;

    var t = clock.getElapsedTime();

    prog += (progT - prog) * (reduce ? 1 : 0.075);   /* this is the smooth scroll */
    cmx += (mx - cmx) * 0.05;
    cmy += (my - cmy) * 0.05;

    var k = sample(KEYS, prog);
    var m = sample(MOON, prog);


    cup.position.set(k.x * spread + cmx * 0.5, k.y - cmy * 0.25, k.z);
    /* Driven by scroll rather than a clock: a time-based spin took ~24s
       per turn, so a reader scrolling through in ten seconds saw half a
       revolution and could miss the logo entirely. The small sine is an
       idle breath so the cup is not frozen when the page is still; it does
       not accumulate, so the anchor holds. */
    var idle = reduce ? 0 : Math.sin(t * 0.28) * 0.07;
    cup.rotation.set(k.rx + cmy * 0.12,
                     FRONT + prog * TURNS * TAU + cmx * 0.35 + idle,
                     k.rz);
    cup.scale.setScalar(k.s * phoneScale);

    var dim = phoneDim(prog);
    var op = k.o * dim;
    bodyMat.opacity = op; bodyMat.transparent = op < 1;
    [rim, skirt, dome, deck, sip, base].forEach(function (p) {
      p.material.opacity = op; p.material.transparent = op < 1;
    });
    steamMat.uniforms.uTime.value = t;
    steamMat.uniforms.uFade.value = k.st * op;

    moon.position.set(cmx * -0.9, m.y, m.z);
    /* the moon is a backdrop on a wide screen and a red wash on a
       narrow one, so it is pulled in and quietened on phones */
    moon.scale.setScalar(m.s * (narrow ? 0.58 : 1));
    moon.visible = m.o * dim > 0.004;
    moonMat.uniforms.uTime.value = t;
    moonMat.uniforms.uAlpha.value =
      m.o * (0.35 + 0.65 * dim) * (narrow ? 0.55 : 1);

    renderer.render(scene, camera);
  }

  /* fonts first, so the blackletter actually lands on the cup */
  if (document.fonts && document.fonts.load) {
    document.fonts.load('400 132px "UnifrakturMaguntia"').then(function () {
      return document.fonts.load('400 30px "Jost"');
    }).then(function () {
      bodyMat.map = buildLabel();
      bodyMat.needsUpdate = true;
    }).catch(function () {});
  }

  tick();

  TDB.scene = { camera: camera, cup: cup, renderer: renderer };
})();
