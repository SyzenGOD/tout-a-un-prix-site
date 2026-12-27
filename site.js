// Le mouvement du site. Tout suit le défilement natif de la page : rien ne le bloque ni ne le détourne.
// Sans JavaScript, sans WebGL ou avec « réduire les animations », le site reste complet et lisible.
(() => {
  const racine = document.documentElement;
  const $ = (s, d = document) => d.querySelector(s);
  const $$ = (s, d = document) => [...d.querySelectorAll(s)];
  const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const entre = (x, a, b) => borne((x - a) / (b - a));
  const doux = (x) => x * x * (3 - 2 * x);
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tactile = matchMedia('(pointer: coarse)').matches;
  if (!calme) racine.classList.add('anime');

  // ——— Les apparitions (une seule fois) ———
  const oeil = new IntersectionObserver(
    (es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('vu'), oeil.unobserve(e.target))),
    { rootMargin: '0px 0px -14% 0px' },
  );
  $$('[data-vu]').forEach((e) => oeil.observe(e));

  // ——— Le sommaire de la confidentialité suit la lecture ———
  const sommaire = $$('.sommaire a');
  if (sommaire.length) {
    const actif = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && sommaire.forEach((a) => a.toggleAttribute('data-actif', a.hash === `#${e.target.id}`))),
      { rootMargin: '-20% 0px -65% 0px' },
    );
    sommaire.forEach((a) => actif.observe($(a.hash)));
  }

  // ——— La langue choisie dans le menu est retenue ———
  $$('[data-langue]').forEach((a) =>
    a.addEventListener('click', () => {
      try {
        localStorage.setItem('langue', a.dataset.langue);
      } catch {}
      if (location.search) a.href = a.getAttribute('href') + location.search;
    }),
  );
  const menu = $('.langues');
  if (menu) addEventListener('click', (e) => menu.contains(e.target) || (menu.open = false));
  if (menu) addEventListener('scroll', () => (menu.open = false), { passive: true });

  // ——— Les exemples de défis de l'accueil se succèdent ———
  const tirage = $$('.tirage p');
  if (tirage.length && !calme) {
    let i = 0;
    setInterval(() => {
      if (scrollY > innerHeight || document.hidden) return;
      tirage[i].className = 'parti';
      i = (i + 1) % tirage.length;
      tirage[i].className = 'la';
    }, 3400);
  }

  // ——— Les tubes du logo : ils grésillent, puis tiennent ———
  const lettres = $$('.enseigne [data-lettre]').map((el, i) => ({ el, debut: 350 + +el.dataset.lettre * 170, g: i * 7.3, tube: +el.dataset.tube, avant: -1 }));
  const tubes = [0, 0, 0];
  const bruit = (n) => {
    const s = Math.sin(n * 127.1) * 43758.5453;
    return s - Math.floor(s);
  };
  function allumer(ms) {
    const somme = [0, 0, 0];
    const nb = [0, 0, 0];
    for (const l of lettres) {
      const t = ms - l.debut;
      let i = 1;
      if (calme) i = 1;
      else if (t < 0) i = 0;
      else if (t < 620) i = bruit(Math.floor(t / 48) + l.g) > 0.62 - t / 1500 ? 0.55 + 0.45 * bruit(Math.floor(t / 30) + l.g) : 0.06;
      else if (l.el.hasAttribute('data-fatigue')) {
        const c = ms % 6400;
        if (c > 5900 && c < 6250) i = bruit(Math.floor(c / 44)) > 0.45 ? 1 : 0.2;
      }
      if (Math.abs(i - l.avant) > 0.02) l.el.style.opacity = l.avant = i;
      somme[l.tube] += i;
      nb[l.tube]++;
    }
    for (let k = 0; k < 3; k++) tubes[k] = nb[k] ? somme[k] / nb[k] : 1;
  }
  if (calme) allumer(9e9);

  // ——— La nuée de billets ———
  const toile = $('#toile');
  let billets = null;
  const nombre = tactile || innerWidth < 760 ? 620 : 1050;
  let VH = innerHeight;
  let VL = innerWidth;
  let echelle = Math.min(devicePixelRatio || 1, 1.75);

  // Les moments de la page : à quel défilement quelle couleur et quelle formation.
  let couleurs = [];
  let formes = [];
  let paliers = [];
  const sauts = $$('.saut');
  const haut = (e) => e.getBoundingClientRect().top + scrollY;
  function mesurer() {
    VH = innerHeight;
    VL = innerWidth;
    const portrait = VL / VH < 0.9;
    couleurs = [{ y: -1, fin: 0, c: '#1A1B1F' }];
    formes = [{ a: -2, b: -1, f: 'pluie' }];
    paliers = [];
    for (const s of sauts) {
      const y = haut(s);
      couleurs.push({ y: y - VH * 0.3, fin: y + VH * 0.3, c: s.dataset.couleur });
      if (s.dataset.mot) {
        formes.push({ a: y - VH * 0.25, b: y + VH * 0.4, f: `=${portrait ? s.dataset.motHaut : s.dataset.mot}` });
        formes.push({ a: y + VH * 0.92, b: y + VH * 1.6, f: 'bord' });
        paliers.push({ y: y - VH * 0.2, fin: y + VH * 0.4, v: +s.dataset.valeur, nom: s.dataset.nom });
      } else {
        formes.push({ a: y - VH * 0.2, b: y + VH * 0.5, f: 'pluie' });
      }
    }
    const fin = $('#fin');
    if (fin) formes.push({ a: haut(fin) - VH * 0.35, b: haut(fin) + VH * 0.12, f: 'tas' });
    if (billets) {
      billets.taille(toile.clientWidth, toile.clientHeight, echelle);
      // Préparer chaque formation pendant les temps morts, une à la fois.
      const reste = [...new Set(formes.map((f) => f.f))];
      const suite = () => {
        const f = reste.shift();
        if (!f) return;
        billets.preparer(f);
        setTimeout(suite, 30);
      };
      setTimeout(suite, 60);
    }
    scenes.forEach((s) => s.mesurer?.());
  }

  const doigt = { x: 9, y: 9, X: 9, Y: 9, f: 0, vu: 0 };
  addEventListener(
    'pointermove',
    (e) => {
      doigt.X = ((e.clientX / VL) * 2 - 1) * (VL / VH);
      doigt.Y = 1 - (e.clientY / VH) * 2;
      if (doigt.x === 9) ((doigt.x = doigt.X), (doigt.y = doigt.Y));
      doigt.vu = performance.now();
    },
    { passive: true },
  );
  const salve = { t: 9, x: 0, y: 0, part: 0 };
  const tirer = (el, part) => {
    const r = el.getBoundingClientRect();
    salve.x = (((r.left + r.width / 2) / VL) * 2 - 1) * (VL / VH);
    salve.y = 1 - ((r.top + r.height / 2) / VH) * 2;
    salve.part = part;
    salve.t = 0;
  };

  // ——— Le compteur : la page a un prix qui monte ———
  const compteur = $('#compteur');
  const barreaux = $$('.echelle a');
  const somme = compteur && new Intl.NumberFormat(compteur.dataset.locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: 'always' });
  let affiche = '';
  let section = '';
  function compter(y) {
    if (!compteur) return;
    racine.classList.toggle('descendu', y > VH * 0.5);
    let v = 0;
    let rang = 0;
    paliers.forEach((p, i) => {
      const k = entre(y, p.y, p.fin);
      if (k > 0) {
        rang = k > 0.5 ? i + 1 : rang;
        const de = i ? paliers[i - 1].v : 0;
        v = p.v < 0 ? (k > 0.3 ? -1 : de) : k >= 1 ? p.v : de + (p.v - de) * k * k * k;
      }
    });
    const fin = finY && y > finY - VH * 0.5;
    if (fin) ((v = 0), (rang = 0));
    const pas = v > 1e6 ? 1e4 : v > 1e5 ? 1e3 : v > 1e4 ? 100 : 1;
    const texte = v < 0 ? compteur.dataset.jamais : somme.format(Math.round(v / pas) * pas).replace(/\s/g, '\u00A0');
    if (texte !== affiche) compteur.lastElementChild.textContent = affiche = texte;
    const nom = rang ? paliers[rang - 1].nom : compteur.dataset.nom;
    if (nom !== section) compteur.firstElementChild.textContent = section = nom;
    barreaux.forEach((b, i) => b.toggleAttribute('data-actif', i === rang));
  }
  let finY = 0;

  // ——— Les scènes qui suivent le défilement ———
  const scenes = [];
  const scene = (sel, faire) => {
    const el = $(sel);
    if (!el || calme) return;
    const s = { el, y: 0, h: 0, mesurer: () => ((s.y = haut(el)), (s.h = el.offsetHeight), s.prete?.()), faire: null };
    Object.assign(s, faire(el, s));
    scenes.push(s);
  };

  // Le téléphone tourne sur lui-même et change d'écran quand il est de dos.
  scene('.manege', (el, s) => {
    const tel = $('.tel3d', el);
    const ecrans = $$('.tel3d img', el);
    const mots = $$('.geste', el);
    let vu = -1;
    return {
      faire(y) {
        const n = mots.length;
        const p = entre(y, s.y, s.y + s.h - VH) * n;
        const i = Math.min(n - 1, Math.floor(p));
        const f = i === n - 1 ? 0 : doux(entre(p - i, 0.62, 1));
        const tour = (i + f) * 360;
        const ecran = f > 0.5 ? i + 1 : i;
        if (ecran !== vu) ecrans.forEach((im, k) => (im.style.visibility = k === (vu = ecran) ? 'visible' : 'hidden'));
        const arrivee = 1 - doux(entre(y, s.y - VH * 0.7, s.y));
        tel.style.transform = `translate3d(0,${arrivee * 40}vh,0) rotateX(${6 + arrivee * 40}deg) rotateY(${tour - 16 + (p - i) * 26 * (1 - f)}deg) rotateZ(${-4 + Math.sin(p * 2) * 3}deg)`;
        mots.forEach((m, k) => {
          const d = p - k;
          const e = k === n - 1 ? Math.min(d, 0.5) : d;
          const x = e < 0.2 ? (1 - doux(entre(e, -0.22, 0.2))) * 100 : e > 0.66 ? -doux(entre(e, 0.66, 1.05)) * 100 : 0;
          const visible = e > -0.25 && e < 1.08;
          m.style.visibility = visible ? 'visible' : 'hidden';
          if (!visible) return;
          m.firstElementChild.style.transform = `translate3d(${x + (0.43 - e) * 62}vw,0,0)`;
          m.lastElementChild.style.opacity = 1 - Math.abs(x) / 45;
          m.lastElementChild.style.transform = `translate3d(0,${x * 0.6}px,0)`;
        });
      },
    };
  });

  // Les packs défilent de côté et penchent avec la vitesse.
  scene('.rayon', (el, s) => {
    const file = $('.file', el);
    const cartes = $$('.pack', el);
    let course = 0;
    let penche = 0;
    s.prete = () => {
      course = Math.max(0, file.scrollWidth - VL);
      el.style.height = `${course + VH}px`;
      s.h = course + VH;
    };
    return {
      faire(y, v) {
        const x = borne(y - s.y, 0, course);
        penche += (borne(v * 0.35, -11, 11) - penche) * 0.12;
        file.style.transform = `translate3d(${-x}px,0,0)`;
        cartes.forEach((c, i) => (c.style.transform = `rotate(${(i % 2 ? 1.6 : -1.6) - penche * 0.5}deg) skewX(${-penche * 0.5}deg) translateY(${Math.sin(x / 190 + i * 1.7) * 11}px)`));
      },
    };
  });

  // Les noms de profils glissent en sens contraires ; celui du milieu s'allume.
  scene('.profils', (el, s) => {
    const lignes = $$('.profil', el).map((l) => ({ l, nom: $('.nom span', l), y: 0, h: 0 }));
    s.prete = () => lignes.forEach((o) => ((o.y = haut(o.l)), (o.h = o.l.offsetHeight)));
    return {
      faire(y) {
        let mieux = null;
        let d0 = 1e9;
        lignes.forEach((o, i) => {
          const c = (o.y + o.h / 2 - y) / VH - 0.5;
          o.nom.style.transform = `translate3d(${borne(c, -0.7, 0.7) * (i % 2 ? -22 : 22)}%,0,0)`;
          if (Math.abs(c) < d0) ((d0 = Math.abs(c)), (mieux = o.l));
        });
        lignes.forEach((o) => o.l.classList.toggle('allume', o.l === mieux && d0 < 0.4));
      },
    };
  });

  // Les phrases des paliers.
  if (!calme)
    sauts.forEach((el) => {
      const mot = $('.mot', el);
      if (!mot) return;
      const s = { el, y: 0, h: 0, mesurer: () => ((s.y = haut(el)), (s.h = el.offsetHeight)) };
      s.faire = (y) => {
        const k = doux(entre(y, s.y + VH * 0.12, s.y + VH * 0.42));
        mot.style.opacity = k;
        mot.style.transform = `translate3d(0,${(1 - k) * 60}px,0) rotate(${(1 - k) * 4}deg)`;
      };
      scenes.push(s);
    });

  // ——— La boucle ———
  let lisse = scrollY;
  let avantY = scrollY;
  let vitesse = 0;
  let avant = 0;
  let lent = 0;
  let mesures = 0;
  const depart = performance.now();
  function image(t) {
    requestAnimationFrame(image);
    const dt = Math.min(50, t - avant || 16);
    avant = t;
    const y = scrollY;
    vitesse += ((y - avantY) * (16 / dt) - vitesse) * 0.2;
    avantY = y;
    lisse += (y - lisse) * (1 - Math.exp(-dt / 70));
    if (Math.abs(y - lisse) > VH * 3) lisse = y;
    for (const s of scenes) if (y > s.y - VH * 1.3 && y < s.y + s.h + VH * 0.3) s.faire(y, vitesse);
    compter(lisse);
    if (y < VH * 1.2) allumer(t - depart);
    else if (finY && y > finY - VH) allumer(t - depart + 4000);
    if (!billets) return;

    let c = couleurs.length - 1;
    while (c > 0 && lisse < couleurs[c].y) c--;
    let f = formes.length - 1;
    while (f > 0 && lisse < formes[f].a) f--;
    const etiquette = c ? doux(entre(lisse, couleurs[c].y, couleurs[c].fin)) : 0;
    const F = formes[f];
    const nuitDe = (x) => (x === '#1A1B1F' ? 1 : 0);
    const nuit = c ? nuitDe(couleurs[c - 1].c) * (1 - etiquette) + nuitDe(couleurs[c].c) * etiquette : 1;
    doigt.f += ((performance.now() - doigt.vu < 900 ? 1 : 0) - doigt.f) * 0.08;
    doigt.x += (doigt.X - doigt.x) * 0.16;
    doigt.y += (doigt.Y - doigt.y) * 0.16;
    salve.t += dt / 1000;
    const loin = c === 0 ? 1 - entre(lisse, 0, VH) * 0.5 : 0.75;
    billets.dessiner({
      fondA: couleurs[Math.max(0, c - 1)].c,
      fondB: couleurs[c].c,
      etiquette,
      neon: c === 0 ? 1 - entre(lisse, 0, VH * 0.6) : 0,
      tubes: tubes.map((x) => x * loin),
      nuit,
      fin: c > 0,
      ambiance: c > 0 ? 0.4 : VL < VH ? 0.1 : 0.17,
      de: formes[Math.max(0, f - 1)].f,
      vers: F.f,
      m: calme ? 1 : entre(lisse, F.a, F.b),
      t: (t - depart) / 1000 + 20,
      vitesse: borne(vitesse / 90, -1, 1),
      salve: salve.t,
      origine: [salve.x, salve.y, salve.part],
      doigt: [doigt.x, doigt.y, doigt.f, 0],
    });
    // Un appareil qui peine reçoit une image moins fine, jamais des saccades.
    if (t - depart > 3000 && document.visibilityState === 'visible') {
      lent += dt > 24 ? 1 : 0;
      if (++mesures === 90) {
        if (lent > 40 && echelle > 0.8) ((echelle *= 0.75), billets.taille(toile.clientWidth, toile.clientHeight, echelle));
        lent = mesures = 0;
      }
    }
  }

  async function demarrer() {
    try {
      await Promise.all([document.fonts.load('40px Bungee', $$('.saut').map((s) => s.dataset.mot || '').join('') + '0€'), document.fonts.ready]);
    } catch {}
    if (toile && !calme && window.creerBillets) {
      try {
        billets = window.creerBillets(toile, { nombre });
        if (billets) racine.classList.add('billets');
        toile.addEventListener('webglcontextlost', () => ((billets = null), racine.classList.remove('billets')));
      } catch (e) {
        console.warn('Billets indisponibles :', e);
      }
    }
    const tout = () => {
      mesurer();
      if (calme) return;
      // Le rayon des packs fixe sa hauteur : on remesure ce qui le suit.
      mesurer();
      finY = $('#fin') ? haut($('#fin')) : 0;
    };
    tout();
    let l = innerWidth;
    let h = innerHeight;
    let attente;
    new ResizeObserver(() => {
      clearTimeout(attente);
      attente = setTimeout(tout, 120);
    }).observe(document.body);
    addEventListener('resize', () => {
      // Sur téléphone, la barre du navigateur change la hauteur en défilant : on n'y touche pas.
      if (innerWidth === l && tactile && Math.abs(innerHeight - h) < 160) return;
      l = innerWidth;
      h = innerHeight;
      clearTimeout(attente);
      attente = setTimeout(tout, 80);
    });
    if (!calme) requestAnimationFrame(image);
    else {
      addEventListener('scroll', () => compter(scrollY), { passive: true });
      finY = $('#fin') ? haut($('#fin')) : 0;
    }
  }

  // ——— Choisir son prix = descendre jusqu'à lui ———
  let voyage = 0;
  const arreter = () => cancelAnimationFrame(voyage);
  ['wheel', 'touchstart', 'keydown'].forEach((e) => addEventListener(e, arreter, { passive: true }));
  $$('a[data-palier]').forEach((a) =>
    a.addEventListener('click', (ev) => {
      const but = $(a.hash);
      if (!but || calme) return;
      ev.preventDefault();
      const de = scrollY;
      const vers = a.hash === '#gratuit' ? 0 : haut(but) + (but.classList.contains('saut') ? VH * 0.6 : 0);
      const duree = 900 + Math.min(2600, Math.abs(vers - de) / 9);
      const t0 = performance.now();
      const pas = (t) => {
        const k = borne((t - t0) / duree);
        scrollTo({ top: de + (vers - de) * (k < 0.5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2), behavior: 'instant' });
        if (k < 1) voyage = requestAnimationFrame(pas);
      };
      arreter();
      voyage = requestAnimationFrame(pas);
    }),
  );

  // ——— La mini-partie : cinq vraies cartes, le vrai calcul du profil ———
  const jeu = $('#jeu');
  if (jeu) {
    const { cartes, profils, prix, mots } = JSON.parse($('#donnees').textContent);
    const carte = $('.defi', jeu);
    const texte = $('.defi-texte', jeu);
    const tampon = $('.tampon', jeu);
    const boutons = $$('.prix button', jeu);
    const points = $$('.points i', jeu);
    const bilan = $('.bilan', jeu);
    let i = 0;
    let reponses = [];
    let bloque = false;
    const attendre = (ms) => new Promise((ok) => setTimeout(ok, calme ? Math.min(ms, 500) : ms));
    const montrer = () => {
      texte.textContent = cartes[i];
      points.forEach((p, k) => p.toggleAttribute('data-fait', k <= i));
      carte.style.setProperty('--c', ['#FF3EA5', '#4FC3FF', '#3EE0A0', '#FFE14D', '#FF8A3D'][i]);
    };
    const finir = () => {
      // Mêmes règles que `profil()` et `resumeSerie()` de l'app (src/lib/jeu.ts, vérifié par tests/site.test.mjs).
      const non = reponses.filter((r) => r === 6).length;
      const moyenne = reponses.reduce((s, r) => s + r, 0) / reponses.length;
      const p = profils[non * 2 > reponses.length ? 4 : moyenne < 1.5 ? 0 : moyenne < 2.5 ? 1 : moyenne < 3.75 ? 2 : moyenne < 5 ? 3 : 4];
      $('.bilan-nom', jeu).textContent = p.nom;
      $('.bilan-phrase', jeu).textContent = p.phrase;
      $('.bilan-moyen', jeu).textContent = prix[Math.round(moyenne)];
      $('.bilan-refus', jeu).textContent = `${non} / ${reponses.length}`;
      bilan.dataset.partage = p.partage;
      jeu.classList.add('fini');
      bilan.hidden = false;
      bilan.focus({ preventScroll: true });
      tirer(bilan, 0.5);
    };
    boutons.forEach((b) =>
      b.addEventListener('click', async () => {
        if (bloque) return;
        bloque = true;
        const r = +b.dataset.rang;
        reponses.push(r);
        tampon.textContent = prix[r];
        tampon.style.setProperty('--t', b.style.getPropertyValue('--c'));
        b.dataset.choisi = '';
        jeu.classList.add('frappe');
        if (r === 6) jeu.classList.add('non');
        setTimeout(() => tirer(carte, r === 6 ? 0 : [0, 0.05, 0.12, 0.22, 0.38, 0.6][r]), 150);
        await attendre(1050);
        jeu.classList.remove('frappe', 'non');
        jeu.classList.add('jette');
        await attendre(300);
        delete b.dataset.choisi;
        i++;
        if (i < cartes.length) montrer();
        jeu.classList.remove('jette');
        if (i === cartes.length) finir();
        else {
          jeu.classList.add('arrive');
          await attendre(420);
          jeu.classList.remove('arrive');
        }
        bloque = false;
      }),
    );
    $('.rejouer', jeu).addEventListener('click', () => {
      i = 0;
      reponses = [];
      jeu.classList.remove('fini');
      bilan.hidden = true;
      montrer();
      boutons[0].focus({ preventScroll: true });
    });
    const partager = $('.partager', jeu);
    partager.addEventListener('click', async () => {
      const donnees = { text: bilan.dataset.partage, url: location.href.split('#')[0] };
      try {
        if (navigator.share) await navigator.share(donnees);
        else {
          await navigator.clipboard.writeText(`${donnees.text} ${donnees.url}`);
          partager.textContent = mots.copie;
        }
      } catch {}
    });
    montrer();
  }

  // ——— La tablée : tout le monde retourne sa carte d'un coup ———
  const table = $('#table');
  if (table) {
    const { tablees, mots } = JSON.parse($('#donnees').textContent);
    const verdict = $('.verdict', table);
    const bouton = $('.reveler', table);
    const mains = $$('.main', table);
    let n = 0;
    const poser = () => {
      const q = tablees[n % tablees.length];
      $('.question', table).textContent = q.texte;
      mains.forEach((m, k) => {
        $('.dos-prix', m).textContent = q.prix[k].libelle;
        m.style.setProperty('--c', q.prix[k].couleur);
      });
    };
    bouton.addEventListener('click', () => {
      if (table.classList.contains('ouverte')) {
        table.classList.remove('ouverte');
        verdict.textContent = '';
        bouton.textContent = mots.reveler;
        n++;
        setTimeout(poser, calme ? 0 : 260);
      } else {
        table.classList.add('ouverte');
        verdict.textContent = tablees[n % tablees.length].verdict;
        bouton.textContent = mots.suivante;
        tirer(table, 0.18);
      }
    });
    poser();
  }

  demarrer();
})();
