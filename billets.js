// La nuée de billets du site : quelques centaines de billets en 3D, dessinés en WebGL2 sans bibliothèque.
// Ils passent d'une formation à l'autre (pluie, prix écrit en lettres, bords de l'écran, tas) selon la page.
// Le fond coloré est peint ici aussi : la couleur suivante arrive dans une étiquette de prix qui grandit.
(() => {
  const VS_FOND = `#version 300 es
  out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=p*2.-1.; gl_Position=vec4(v,.9999,1.); }`;
  const FS_FOND = `#version 300 es
  precision highp float; in vec2 v; out vec4 o;
  uniform vec3 uA,uB; uniform float uE,uAspect,uNeon; uniform vec3 uI;
  // Une étiquette de prix : un rectangle dont la gauche est taillée en pointe, percé d'un trou.
  float etiquette(vec2 p){
    vec2 q=abs(p-vec2(.12,0.))-vec2(.62,.42); float r=max(q.x,q.y);
    float pointe=dot(vec2(-p.x,abs(p.y)),normalize(vec2(1.,.9)))-.44;
    return max(r,pointe);
  }
  void main(){
    vec2 p=v*vec2(uAspect,1.); vec3 c=uA;
    // La lumière des tubes sur le mur du plateau, au tout début.
    if(uNeon>0.){
      vec2 n=p-vec2(uAspect>1.?-uAspect*.42:0.,uAspect>1.?0.:.42);
      c+=uNeon*(vec3(1.,.24,.65)*uI.x*exp(-dot(n-vec2(0,.35),n-vec2(0,.35))*1.5)+vec3(1.,.8,.2)*uI.z*exp(-dot(n+vec2(0,.35),n+vec2(0,.35))*1.5))*.13;
    }
    if(uE>0.){
      float a=(1.-uE)*-.9; mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));
      float s=.02+pow(uE,2.2)*(3.4*max(uAspect,1.25)); vec2 q=m*p/s; float d=etiquette(q)*s;
      float trou=(.085-length(q+vec2(.36,0.)))*s; d=max(d,trou);
      float k=smoothstep(.004,-.004,d); c=mix(c,uB,uE>=1.?1.:k);
    }
    o=vec4(c,1.);
  }`;
  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 aCoin; layout(location=1) in vec4 aP; layout(location=2) in vec4 aR;
  layout(location=3) in vec4 bP; layout(location=4) in vec4 bR; layout(location=5) in vec4 aG;
  uniform float uM,uT,uAspect,uChuteA,uChuteB,uVitesse,uSalve; uniform vec3 uOrigine; uniform vec4 uDoigt; uniform vec2 uContraste;
  out vec2 vUv; out vec3 vN; out vec3 vP; out float vC; flat out float vG;
  mat3 rot(vec3 a){ vec3 s=sin(a),c=cos(a);
    return mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.)*mat3(c.y,0.,-s.y,0.,1.,0.,s.y,0.,c.y)*mat3(1.,0.,0.,0.,c.x,s.x,0.,-s.x,c.x); }
  float boucle(float y,float v){ return mod(y-v+1.4,2.8)-1.4; }
  void main(){
    float m=clamp(uM*1.7-aG.x*.7,0.,1.); m=m*m*(3.-2.*m); float vol=sin(3.14159*m);
    vec3 a=aP.xyz,b=bP.xyz; float v=uT*(.09+.12*aG.y);
    a.y=mix(a.y,boucle(a.y,v),uChuteA); b.y=mix(b.y,boucle(b.y,v),uChuteB);
    vec3 p=mix(a,b,m);
    // En route, les billets tournent autour du centre et s'approchent de l'œil.
    float t=vol*(aG.y-.35)*2.4; p.xy=mat2(cos(t),sin(t),-sin(t),cos(t))*p.xy; p.z+=vol*(.2+aG.z*1.1);
    vec3 r=mix(aR.xyz,bR.xyz,m)+vol*(aG.xyz-.5)*14.;
    float vie=mix(aR.w,bR.w,m);
    r+=vie*vec3(sin(uT*(.7+aG.x)+aG.y*40.),cos(uT*(.6+aG.z)+aG.x*40.),sin(uT*.5+aG.z*30.)*.4);
    p.xy+=vie*.02*vec2(sin(uT*.8+aG.z*50.),cos(uT*.7+aG.x*50.)); p.y+=uVitesse*(aG.z-.2)*.5;
    float e=mix(aP.w,bP.w,m), k=mix(uContraste.x,uContraste.y,m);
    // Le doigt (ou la souris) pousse les billets.
    vec2 d=p.xy-uDoigt.xy; float f=exp(-dot(d,d)*14.)*uDoigt.z; p.xy+=normalize(d+1e-4)*f*.2; p.z+=f*.35; r+=f*(aG.xyz-.5)*7.;
    // La salve : une partie des billets jaillit de la carte quand on donne son prix.
    float s=uSalve; if(uOrigine.z>0.&&aG.w<uOrigine.z&&s<2.2){
      float an=aG.x*6.283,vi=.7+aG.y*2.1; vec3 q=vec3(uOrigine.xy,0.)+vec3(cos(an)*vi*.8,sin(an)*vi*.55+1.15,aG.z*1.3)*(1.-exp(-s*1.9))*.75;
      q.y-=s*s*(.5+.25*aG.z); q.x+=sin(s*5.+aG.y*9.)*.05;
      p=q; r=vec3(aG.x*6.+s*7.*(aG.y-.3),aG.y*6.+s*6.*(aG.z-.4),aG.z*6.+s*2.); k=1.;
      e=.075*(.7+.6*aG.z)*smoothstep(0.,.1,s)*(1.-smoothstep(1.7,2.2,s));
    }
    mat3 R=rot(r); vec2 c=aCoin*vec2(1.,.5);
    float pli=.35*sin(uT*1.6+aG.x*30.)*min(1.,vie+vol); vec3 l=vec3(c,pli*(c.x*c.x-.3));
    vec3 n=normalize(vec3(-2.*pli*c.x,0.,1.));
    p+=R*l*e; vN=R*n; vP=p; vUv=aCoin*.5+.5; vC=k; vG=aG.z;
    float D=3.; gl_Position=vec4(p.x*D/uAspect,p.y*D,(D-p.z)*.98-.1,D-p.z);
  }`;
  const FS = `#version 300 es
  precision highp float; in vec2 vUv; in vec3 vN; in vec3 vP; in float vC; flat in float vG; out vec4 o;
  uniform sampler2D uTex; uniform vec3 uFond,uEncre; uniform float uNuit,uAmbiance; uniform vec2 uFoyer; uniform vec3 uI;
  void main(){
    vec2 uv=gl_FrontFacing?vUv:vec2(1.-vUv.x,vUv.y); vec4 t=texture(uTex,uv); if(t.a<.5) discard;
    vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; float jour=.45+.55*abs(n.z);
    // Le jour (fonds de couleur) : billets encre, dos teinté ; en retrait, ton sur ton pour laisser lire le texte.
    vec3 papier=gl_FrontFacing?uEncre:mix(uEncre,uFond,.3), trait=mix(uFond,vec3(1.),.12);
    vec3 net=mix(papier,trait,t.r*.92); net=mix(net,uFond,gl_FrontFacing?vG*vG*.26:.1);
    vec3 doux=uFond*(.8+.13*jour)*(1.-.07*t.r);
    vec3 c=mix(doux,net,vC);
    // La nuit (plateau) : billets de couleur, éclairés seulement par les trois tubes du logo.
    vec3 teinte=vG<.2?vec3(.31,.76,1.):vG<.4?vec3(.24,.88,.63):vG<.55?vec3(.78,.95,.3):vG<.75?vec3(1.,.88,.3):vG<.88?vec3(1.,.54,.24):vec3(1.,.35,.6);
    vec3 pn=mix(teinte*.5,teinte,t.r); vec2 q=vP.xy-uFoyer;
    vec3 l1=vec3(q-vec2(0,.35),vP.z-.1),l2=vec3(q+vec2(0,.35),vP.z-.1);
    vec3 lum=vec3(uAmbiance)+vec3(1.,.4,.75)*uI.x*.95/(1.+dot(l1,l1)*3.)*(.35+.65*abs(dot(n,normalize(l1))))
      +vec3(1.,.88,.45)*uI.z*.95/(1.+dot(l2,l2)*3.)*(.35+.65*abs(dot(n,normalize(l2))))+vec3(.3,.7,1.)*uI.y*.25/(1.+dot(q,q)*4.);
    c=mix(c,pn*lum*smoothstep(-2.2,.2,vP.z)+uFond*.35,uNuit);
    o=vec4(c,1.);
  }`;

  const hasard = (() => {
    let g = 20261227;
    return () => (g = (g * 16807) % 2147483647) / 2147483647;
  })();
  const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  function programme(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  /** Le dessin d'un billet imaginaire (aucune vraie monnaie) : blanc = l'encre du billet. */
  function gravure() {
    const c = Object.assign(document.createElement('canvas'), { width: 512, height: 256 });
    const x = c.getContext('2d');
    x.fillStyle = '#000';
    x.beginPath();
    x.roundRect(4, 4, 504, 248, 34);
    x.fill();
    x.strokeStyle = x.fillStyle = '#fff';
    x.lineWidth = 7;
    x.beginPath();
    x.roundRect(26, 26, 460, 204, 20);
    x.stroke();
    x.beginPath();
    x.arc(256, 128, 70, 0, 7);
    x.stroke();
    x.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      for (const s of [-1, 1]) {
        x.beginPath();
        x.ellipse(256 + s * 150, 128, 14 + i * 7, 10 + i * 9, 0, 0, 7);
        if (i % 3 === 0) x.stroke();
      }
    }
    x.font = '112px Bungee, sans-serif';
    x.textAlign = 'center';
    x.fillText('?', 256, 168);
    return c;
  }

  window.creerBillets = (toile, { nombre }) => {
    const gl = toile.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const fond = programme(gl, VS_FOND, FS_FOND);
    const nuee = programme(gl, VS, FS);
    const N = nombre;
    const germes = new Float32Array(N * 4).map(() => hasard());

    gl.frontFace(gl.CW); // l'ordre des coins de la bande, vue de face
    const vaoFond = gl.createVertexArray();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const COLS = 5;
    const coins = [];
    for (let i = 0; i <= COLS; i++) coins.push((i / COLS) * 2 - 1, -1, (i / COLS) * 2 - 1, 1);
    const attribut = (loc, taille, pas, decalage, instance) => {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, taille, gl.FLOAT, false, pas, decalage);
      if (instance) gl.vertexAttribDivisor(loc, 1);
    };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(coins), gl.STATIC_DRAW);
    attribut(0, 2, 0, 0);
    const tampons = [gl.createBuffer(), gl.createBuffer()];
    tampons.forEach((b, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, N * 32, gl.DYNAMIC_DRAW);
      attribut(1 + i * 2, 4, 32, 0, true);
      attribut(2 + i * 2, 4, 32, 16, true);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, germes, gl.STATIC_DRAW);
    attribut(5, 4, 0, 0, true);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gravure());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    if (aniso) gl.texParameteri(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);

    let aspect = 1;
    let cache = {};
    /** Une formation : N billets (position, échelle, rotation, agitation). */
    const remplir = (f) => {
      const t = new Float32Array(N * 8);
      for (let i = 0; i < N; i++) t.set(f(i), i * 8);
      return t;
    };
    const entre = (a, b) => a + hasard() * (b - a);
    const formations = {
      // Une pluie lente dans tout le plateau. Un billet sur trois seulement, pour laisser de l'air.
      pluie: () =>
        remplir((i) => {
          const z = entre(-2.4, 0.7);
          return [entre(-1, 1) * aspect * (1.25 - z * 0.45), entre(-1.4, 1.4), z, i % 3 ? 0 : 0.085, entre(0, 6), entre(0, 6), entre(0, 6), 1];
        }),
      // Ton sur ton, loin derrière le texte.
      bord: () =>
        remplir((i) => {
          const z = entre(-2.2, -0.4);
          return [entre(-1, 1) * aspect * (1.1 - z * 0.4), entre(-1.4, 1.4), z, i % 6 ? 0 : 0.13, entre(0, 6), entre(0, 6), entre(0, 6), 1];
        }),
      // Le tas de la fin : une dune de billets en bas de l'écran.
      tas: () =>
        remplir(() => {
          const x = entre(-1.15, 1.15) * aspect;
          const haut = (aspect > 1 ? 0.2 : 0.32) + 0.13 * Math.sin(x * 2.3 + 1) + 0.07 * Math.sin(x * 5.1);
          return [x, -1.12 + haut * Math.sqrt(hasard()), entre(-0.35, 0.3), 0.085, entre(-1.2, 0.2), entre(-0.5, 0.5), entre(0, 6), 0.05];
        }),
    };
    /** Un texte écrit en billets : on dessine le mot, puis on répartit les billets sur l'encre. */
    const ecrire = (lignes) => {
      const H = 420;
      const c = Object.assign(document.createElement('canvas'), { width: Math.max(2, Math.round(H * aspect)), height: H });
      const x = c.getContext('2d', { willReadFrequently: true });
      x.font = '100px Bungee, sans-serif';
      const large = Math.max(...lignes.map((l) => x.measureText(l).width));
      const corps = Math.min((c.width * 0.9 * 100) / large, (H * 0.74) / lignes.length);
      x.font = `${corps}px Bungee, sans-serif`;
      x.textAlign = 'center';
      x.textBaseline = 'alphabetic';
      lignes.forEach((l, i) => x.fillText(l, c.width / 2, H * 0.47 + corps * (0.36 + (i - (lignes.length - 1) / 2) * 0.94)));
      const px = x.getImageData(0, 0, c.width, H).data;
      const dedans = (X, Y) => X >= 0 && Y >= 0 && X < c.width && Y < H && px[(Math.floor(Y) * c.width + Math.floor(X)) * 4 + 3] > 128;
      // Le pas de la grille qui donne à peu près un billet par case d'encre.
      let encre = 0;
      for (let i = 3; i < px.length; i += 4) if (px[i] > 128) encre++;
      let pas = Math.sqrt(encre / N);
      let points = [];
      for (let essai = 0; essai < 12; essai++) {
        points = [];
        for (let Y = 0, l = 0; Y < H; Y += pas * 0.72, l++) for (let X = (l % 2) * pas * 0.7; X < c.width; X += pas * 1.39) if (dedans(X, Y)) points.push([X, Y]);
        if (points.length <= N) break;
        pas *= 1.025;
      }
      const e = ((pas * 1.39) / H) * 1.42;
      for (let i = points.length - 1; i > 0; i--) {
        const j = Math.floor(hasard() * (i + 1));
        [points[i], points[j]] = [points[j], points[i]];
      }
      return remplir((i) => {
        const [X, Y] = points[i % points.length] ?? [0, 0];
        const trop = i >= points.length;
        return [(X / H) * 2 - aspect, 1 - (Y / H) * 2, trop ? -0.05 : entre(0, 0.05), e, entre(-0.25, 0.25), entre(-0.3, 0.3), entre(-0.16, 0.16), 0.16];
      });
    };
    const donnees = (cle) => (cache[cle] ??= cle.startsWith('=') ? ecrire(cle.slice(1).split('|')) : formations[cle]());
    const charge = [null, null];
    const charger = (i, cle) => {
      if (charge[i] === cle) return;
      charge[i] = cle;
      gl.bindBuffer(gl.ARRAY_BUFFER, tampons[i]);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, donnees(cle));
    };

    return {
      get aspect() {
        return aspect;
      },
      taille(l, h, echelle) {
        toile.width = Math.round(l * echelle);
        toile.height = Math.round(h * echelle);
        gl.viewport(0, 0, toile.width, toile.height);
        if (Math.abs(l / h - aspect) > 1e-4) {
          aspect = l / h;
          cache = {};
          charge.fill(null);
        }
      },
      /** Prépare une formation d'avance, pour ne pas saccader au moment où elle sert. */
      preparer: donnees,
      dessiner(e) {
        gl.disable(gl.DEPTH_TEST);
        gl.useProgram(fond.p);
        gl.bindVertexArray(vaoFond);
        const A = rvb(e.fondA);
        const B = rvb(e.fondB);
        gl.uniform3fv(fond.u.uA, A);
        gl.uniform3fv(fond.u.uB, B);
        gl.uniform1f(fond.u.uE, e.etiquette);
        gl.uniform1f(fond.u.uAspect, aspect);
        gl.uniform1f(fond.u.uNeon, e.neon);
        gl.uniform3fv(fond.u.uI, e.tubes);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.enable(gl.DEPTH_TEST);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.bindVertexArray(vao);
        charger(0, e.de);
        charger(1, e.vers);
        const u = nuee.u;
        gl.useProgram(nuee.p);
        gl.uniform1f(u.uM, e.m);
        gl.uniform1f(u.uT, e.t);
        gl.uniform1f(u.uAspect, aspect);
        gl.uniform1f(u.uChuteA, e.de === 'pluie' ? 1 : e.de === 'bord' ? 0.3 : 0);
        gl.uniform1f(u.uChuteB, e.vers === 'pluie' ? 1 : e.vers === 'bord' ? 0.3 : 0);
        gl.uniform1f(u.uVitesse, e.vitesse);
        gl.uniform1f(u.uSalve, e.salve);
        gl.uniform3fv(u.uOrigine, e.origine);
        gl.uniform4fv(u.uDoigt, e.doigt);
        gl.uniform2f(u.uContraste, e.de === 'bord' ? 0 : 1, e.vers === 'bord' ? 0 : 1);
        gl.uniform3fv(u.uFond, e.etiquette > 0.55 ? B : A);
        gl.uniform3fv(u.uEncre, [0.075, 0.075, 0.086]);
        gl.uniform1f(u.uNuit, e.nuit);
        gl.uniform1f(u.uAmbiance, e.ambiance);
        gl.uniform2f(u.uFoyer, e.fin || aspect <= 1 ? 0 : -aspect * 0.42, e.fin || aspect <= 1 ? 0.42 : 0);
        gl.uniform3fv(u.uI, e.tubes);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (COLS + 1) * 2, N);
      },
    };
  };
})();
