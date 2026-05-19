/**
 * RouteLibre - Contrôleur Principal de l'Application
 * SPA complète : routing hash, rendu des pages, gestion globale
 * Toutes les vues HTML sont générées dynamiquement en JavaScript
 * ============================================================
 */

const App = {

  // ── État global ──────────────────────────────────────────────
  currentPage: 'home',
  textScale:   1,
  darkMode:    false,
  dragTarget:  null,

  // ── Constantes ───────────────────────────────────────────────
  AMENITY_LABELS: {
    elevator:       { icon:'🛗', label:'Ascenseur' },
    ramp:           { icon:'♿', label:'Rampe PMR' },
    adaptedRoom:    { icon:'🛏️', label:'Chambre adaptée' },
    accessibleShower:{ icon:'🚿', label:'Douche accessible' },
    tactileGuidance:{ icon:'👣', label:'Guidage tactile' },
    trainedStaff:   { icon:'👨‍💼', label:'Personnel formé' },
    hearingLoop:    { icon:'🔊', label:'Boucle magnétique' },
    wheelchairAccess:{ icon:'🦽', label:'Accès fauteuil' },
    parkingPMR:     { icon:'🅿️', label:'Parking PMR' },
    poolAccess:     { icon:'🏊', label:'Piscine accessible' },
  },

  HANDICAP_LABELS: {
    moteur:   { icon:'🦽', label:'Moteur' },
    visuel:   { icon:'👁️', label:'Visuel' },
    auditif:  { icon:'👂', label:'Auditif' },
    cognitif: { icon:'🧠', label:'Cognitif' },
  },

  // ── Normaliser une entrée vidéo (string ou objet) ──────────────
  normalizeVideo(v) {
    if (!v) return null;
    if (typeof v === 'string') return { id: DB.uid(), url: v.trim(), caption: '' };
    return { id: v.id || DB.uid(), url: (v.url || v).trim(), caption: v.caption || '' };
  },

  // ── Parser URL vidéo → embed (version app.js) ─────────────────
  // Enrichi avec videoId + thumb + watchUrl pour compatibilité file://
  parseVideoUrl(url) {
    if (!url) return { type:'unknown', embed:'', videoId:null, thumb:null, watchUrl:null };
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]+)/);
    if (yt) {
      const id = yt[1];
      return { type:'youtube', embed:`https://www.youtube.com/embed/${id}?rel=0`,
               videoId:id, thumb:`https://img.youtube.com/vi/${id}/hqdefault.jpg`,
               watchUrl:`https://www.youtube.com/watch?v=${id}` };
    }
    const vi = url.match(/vimeo\.com\/(\d+)/);
    if (vi) return { type:'vimeo', embed:`https://player.vimeo.com/video/${vi[1]}`,
                     videoId:null, thumb:null, watchUrl:`https://vimeo.com/${vi[1]}` };
    if (url.includes('youtube.com/embed')) {
      const idM = url.match(/embed\/([\w-]+)/);
      const id2 = idM ? idM[1] : null;
      return { type:'iframe', embed:url, videoId:id2,
               thumb: id2 ? `https://img.youtube.com/vi/${id2}/hqdefault.jpg` : null,
               watchUrl: id2 ? `https://www.youtube.com/watch?v=${id2}` : url };
    }
    if (url.includes('player.vimeo.com'))
      return { type:'iframe', embed:url, videoId:null, thumb:null, watchUrl:url };
    if (/\.(mp4|webm|ogg)(\?|$)/i.test(url))
      return { type:'file', embed:url, videoId:null, thumb:null, watchUrl:null };
    return { type:'iframe', embed:url, videoId:null, thumb:null, watchUrl:url };
  },

  // ── Initialisation ───────────────────────────────────────────
  init() {
    // Initialiser la base de données de démo
    DB.init();
    // Initialiser l'authentification
    Auth.init();
    // Charger les préférences utilisateur
    this.textScale = parseFloat(DB.getSetting('textScale') || '1');
    this.darkMode  = DB.getSetting('darkMode') === true;
    // Appliquer le thème
    this.applyTheme();
    this.applyTextScale();
    // Construire la navbar
    this.buildNavbar();
    // Router
    this.route();
    // Écouter les changements de hash
    window.addEventListener('hashchange', () => this.route());

    // ── Sync multi-utilisateurs / multi-onglets ──────────────────
    // Le localStorage est partagé entre tous les onglets du même
    // navigateur. L'événement 'storage' se déclenche dans les
    // AUTRES onglets dès qu'une clé est modifiée. On l'utilise pour
    // rafraîchir les compteurs de likes en temps réel sans rechargement.
    window.addEventListener('storage', e => {
      if (e.key === DB.C.PUBLICATIONS) {
        this._refreshAllLikeCounters();
      }
      // ── Sync temps réel des commentaires ──────────────────────
      // Quand un autre onglet (ou un autre utilisateur connecté sur
      // le même navigateur) publie un commentaire ou une réponse,
      // localStorage déclenche cet événement. On recharge la liste
      // des commentaires si la page de détail d'une publication est
      // actuellement affichée.
      if (e.key === DB.C.COMMENTS) {
        const pubIdMatch = location.hash.match(/^#pub\/(.+)$/);
        if (pubIdMatch) {
          this._refreshCommentsList(pubIdMatch[1]);
        }
      }
    });
    // Fermer modales avec Échap
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.closeModal();
    });
    // Focus sur le contenu principal au clic sur skip link
    document.querySelector('#skip-link')?.addEventListener('click', e => {
      e.preventDefault();
      document.getElementById('main-content')?.focus();
    });
  },

  // ── Routing par hash ─────────────────────────────────────────
  route() {
    const hash = location.hash.replace('#','') || 'home';
    const [page, ...params] = hash.split('/');
    this.currentPage = page;
    this.updateNavActive(page);

    // Pages nécessitant une connexion
    const privatePages = ['profile','admin'];
    if (privatePages.includes(page) && !Auth.isLoggedIn()) {
      this.showToast('Connectez-vous pour accéder à cette page.', 'warning');
      location.hash = 'login';
      return;
    }
    // Page admin réservée aux admins/subadmins
    if (page === 'admin' && !Auth.canModerate()) {
      this.showToast('Accès refusé.', 'error');
      location.hash = 'home';
      return;
    }

    // Nettoyer l'horloge si on quitte l'accueil
    if (App._clockInterval) { clearInterval(App._clockInterval); App._clockInterval = null; }

    const container = document.getElementById('main-content');
    container.innerHTML = '';
    container.removeAttribute('tabindex');

    switch(page) {
      case 'home':         this.renderHome(container); break;
      case 'publications': this.renderPublications(container, params[0]); break;
      case 'hotels':       this.renderHotels(container); break;
      case 'videos':       this.renderVideos(container); break;
      case 'community':    this.renderCommunity(container); break;
      case 'profile':      this.renderProfile(container); break;
      case 'admin':        AdminPanel.render(container); break;
      case 'login':        this.renderLogin(container); break;
      case 'register':     this.renderRegister(container); break;
      case 'pub':          this.renderPublicationDetail(container, params[0]); break;
      case 'hotel':        this.renderHotelDetail(container, params[0]); break;
      case 'tab':          this.renderCustomTab(container, params[0]); break;
      default:             this.render404(container);
    }

    // Scroll en haut et annoncer la page aux lecteurs d'écran
    window.scrollTo({ top:0, behavior:'smooth' });
    this.announce(`Page ${page} chargée`);
  },

  // ── Navbar ───────────────────────────────────────────────────
  buildNavbar() {
    const nav = document.getElementById('main-navbar');
    if (!nav) return;
    nav.innerHTML = this.navbarHTML();
    this.bindNavEvents();
  },

  navbarHTML() {
    const u  = Auth.currentUser;
    const initials = u ? (u.firstName[0] + u.lastName[0]).toUpperCase() : '';
    return `
    <div class="container-fluid px-3">
      <a class="navbar-brand d-flex align-items-center gap-2 fw-bold" href="#home"
         aria-label="RouteLibre – Accueil">
        <span class="brand-icon" aria-hidden="true">♿</span>
        <span class="brand-text">Route<span class="text-accent">Libre</span></span>
      </a>

      <button class="navbar-toggler" type="button"
              data-bs-toggle="collapse" data-bs-target="#navCollapse"
              aria-controls="navCollapse" aria-expanded="false"
              aria-label="Ouvrir le menu de navigation">
        <span class="navbar-toggler-icon"></span>
      </button>

      <div class="collapse navbar-collapse" id="navCollapse">
        <ul class="navbar-nav me-auto mb-2 mb-lg-0" role="list">
          ${this.navItem('home',         '🏠','Accueil')}
          ${this.navItem('publications', '📝','Publications')}
          ${this.navItem('hotels',       '🏨','Hôtels accessibles')}
          ${this.navItem('videos',       '🎬','Vidéos')}
          ${this.navItem('community',    '💬','Communauté')}
          ${DB.get(DB.C.NAV_TABS).filter(t=>t.active).sort((a,b)=>(a.order||0)-(b.order||0)).map(t=>this.navItem('tab/'+t.slug, t.icon, t.label)).join('')}
          ${Auth.canModerate() ? this.navItem('admin','⚙️','Administration') : ''}
        </ul>

        <div class="d-flex align-items-center gap-2 flex-wrap">
          <!-- Agrandissement texte -->
          <button id="btn-text-size" class="btn btn-sm btn-outline-secondary"
                  aria-label="Agrandir ou réduire la taille du texte"
                  title="Taille du texte">
            <span aria-hidden="true">Aa</span>
          </button>

          <!-- Mode sombre/clair -->
          <button id="btn-theme" class="btn btn-sm btn-outline-secondary"
                  aria-label="Basculer mode sombre / mode clair"
                  title="Changer le thème">
            <span id="theme-icon" aria-hidden="true">${this.darkMode ? '☀️':'🌙'}</span>
          </button>

          <!-- Profil / Auth -->
          ${u ? `
          <div class="dropdown">
            <button class="btn btn-primary btn-sm dropdown-toggle d-flex align-items-center gap-2"
                    type="button" data-bs-toggle="dropdown"
                    aria-expanded="false" aria-haspopup="true"
                    aria-label="Menu utilisateur ${u.pseudo}">
              <span class="avatar-mini" aria-hidden="true">${initials}</span>
              <span class="d-none d-md-inline">${this.esc(u.pseudo)}</span>
            </button>
            <ul class="dropdown-menu dropdown-menu-end">
              <li><a class="dropdown-item" href="#profile">Mon profil</a></li>
              ${Auth.canModerate() ? '<li><a class="dropdown-item" href="#admin">Administration</a></li>' : ''}
              <li><hr class="dropdown-divider"></li>
              <li><button class="dropdown-item text-danger" id="btn-logout">Se déconnecter</button></li>
            </ul>
          </div>
          ` : `
          <a href="#login"    class="btn btn-outline-primary btn-sm">Connexion</a>
          <a href="#register" class="btn btn-primary btn-sm">Inscription</a>
          `}
        </div>
      </div>
    </div>`;
  },

  navItem(hash, icon, label) {
    const active = this.currentPage === hash ? 'active' : '';
    const current = this.currentPage === hash ? 'aria-current="page"' : '';
    return `<li class="nav-item" role="listitem">
      <a class="nav-link ${active}" href="#${hash}" ${current}>
        <span aria-hidden="true">${icon}</span> ${label}
      </a>
    </li>`;
  },

  updateNavActive(page) {
    document.querySelectorAll('.nav-link').forEach(a => {
      const target = a.getAttribute('href')?.replace('#','');
      const isActive = target === page;
      a.classList.toggle('active', isActive);
      isActive ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current');
    });
  },

  bindNavEvents() {
    document.getElementById('btn-logout')?.addEventListener('click', () => {
      Auth.logout();
      this.buildNavbar();
      this.showToast('Déconnexion réussie. À bientôt !', 'success');
      location.hash = 'home';
    });

    document.getElementById('btn-theme')?.addEventListener('click', () => {
      this.darkMode = !this.darkMode;
      DB.setSetting('darkMode', this.darkMode);
      this.applyTheme();
      document.getElementById('theme-icon').textContent = this.darkMode ? '☀️' : '🌙';
      this.showToast(this.darkMode ? 'Mode sombre activé' : 'Mode clair activé', 'info');
    });

    document.getElementById('btn-text-size')?.addEventListener('click', () => {
      this.textScale = this.textScale >= 1.25 ? 1 : this.textScale + 0.125;
      DB.setSetting('textScale', this.textScale);
      this.applyTextScale();
      this.showToast(
        this.textScale === 1
          ? 'Taille de texte normale'
          : `Texte agrandi (×${this.textScale.toFixed(2)})`,
        'info'
      );
    });
  },

  // ── Thème ────────────────────────────────────────────────────
  applyTheme() {
    document.documentElement.setAttribute('data-theme', this.darkMode ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark-mode', this.darkMode);
  },

  applyTextScale() {
    document.documentElement.style.setProperty('--text-scale', this.textScale);
    document.body.style.fontSize = (this.textScale * 16) + 'px';
  },

  // ── PAGE : Accueil ───────────────────────────────────────────
  renderHome(el) {
    const pubs   = DB.get(DB.C.PUBLICATIONS).filter(p=>p.active).slice(-6).reverse();
    const hotels = DB.get(DB.C.HOTELS).filter(h=>h.active && h.accessibilityScore >= 4).slice(0,4);
    const stats  = {
      users:   DB.count(DB.C.USERS),
      pubs:    DB.count(DB.C.PUBLICATIONS),
      hotels:  DB.count(DB.C.HOTELS),
      comments:DB.count(DB.C.COMMENTS),
    };

    el.innerHTML = `
    <!-- Hero -->
    <!-- ═══════════════════════════════════════════════
        ANIMATIONS LOGO — à placer dans ton <style>
        ou dans un <style> juste avant la section
    ═══════════════════════════════════════════════ -->
    <style>
    @keyframes floatLogo {
      0%, 100% { transform: translateY(0px) rotate(0deg); }
      50%       { transform: translateY(-14px) rotate(1.5deg); }
    }
    @keyframes pulseRing {
      0%   { transform: scale(1);    opacity: 0.7; }
      70%  { transform: scale(1.18); opacity: 0;   }
      100% { transform: scale(1.18); opacity: 0;   }
    }
    @keyframes pulseRing2 {
      0%   { transform: scale(1);    opacity: 0.5; }
      70%  { transform: scale(1.28); opacity: 0;   }
      100% { transform: scale(1.28); opacity: 0;   }
    }
    @keyframes fadeInScale {
      0%   { opacity: 0; transform: scale(0.75) translateY(20px); }
      100% { opacity: 1; transform: scale(1)    translateY(0px);  }
    }
    </style>

    <!-- ═══════════════════════════════════════════════
        SECTION HERO
    ═══════════════════════════════════════════════ -->
    <section class="hero-section" aria-labelledby="hero-title">
      <div class="hero-bg" aria-hidden="true"></div>
      <div class="container hero-content">

        <!-- Wrapper flex : texte à gauche, logo à droite -->
        <div style="
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 2rem;
          flex-wrap: wrap;
        ">

          <!-- Colonne texte -->
          <div style="flex: 1 1 400px; text-align: left;">
            <div class="hero-badge" aria-hidden="true">♿ Chaque route est la vôtre</div>
            <h1 id="hero-title" class="hero-title">
              Voyagez <span class="text-accent">l\'esprit libre</span>,<br>
              Le monde <span class="text-accent">est fait pour vous aussi</span>
            </h1>
            <p class="hero-subtitle">
              La plateforme communautaire où les voyageurs en situation de handicap
              partagent leurs expériences, recommandent des lieux accessibles
              et s'entraident pour vivre des aventures inoubliables.
            </p>

            <!-- ── Météo géolocalisée + Horloge temps réel ── -->
            <div id="hero-infobar" style="
              display:flex; align-items:center; gap:0.75rem; flex-wrap:wrap;
              margin-bottom:1.75rem;
              background:rgba(255,255,255,0.12);
              border:1px solid rgba(255,255,255,0.25);
              border-radius:12px; padding:0.55rem 1rem;
              backdrop-filter:blur(8px);
              max-width:580px;
              font-size:0.9rem; color:white; font-weight:500;
            " aria-label="Météo et heure locales">
              <span id="hero-weather" aria-live="polite" style="display:flex;align-items:center;gap:0.35rem;">
                <span style="opacity:0.65;font-size:0.82rem;">🌍 Localisation…</span>
              </span>
              <span aria-hidden="true" style="opacity:0.3;font-size:1rem;">|</span>
              <time id="hero-clock" aria-live="off" style="
                font-variant-numeric:tabular-nums;
                letter-spacing:0.02em;
                font-size:0.88rem;
                white-space:nowrap;
              "></time>
            </div>

            <div class="hero-actions d-flex gap-3 flex-wrap">
              <a href="#publications" class="btn btn-accent btn-lg">
                <span aria-hidden="true">📝</span> Découvrir les publications
              </a>
              <a href="#hotels" class="btn btn-outline-light btn-lg">
                <span aria-hidden="true">🏨</span> Hôtels accessibles
              </a>
            </div>
          </div>

          <!-- Colonne logo avec animations -->
          <div style="
            flex: 0 0 auto;
            display: flex;
            justify-content: center;
            align-items: center;
          ">
            <!-- Wrapper position:relative pour superposer les anneaux -->
            <div style="
              position: relative;
              width: clamp(180px, 22vw, 300px);
              height: clamp(180px, 22vw, 300px);
              animation: fadeInScale 0.9s cubic-bezier(.22,1,.36,1) both;
            ">

              <!-- Anneau pulsant bleu -->
              <div aria-hidden="true" style="
                position: absolute;
                inset: 0;
                border-radius: 50%;
                border: 3px solid rgba(30, 120, 220, 0.55);
                animation: pulseRing 2.8s ease-out infinite;
                pointer-events: none;
              "></div>

              <!-- Anneau pulsant orange (décalé) -->
              <div aria-hidden="true" style="
                position: absolute;
                inset: 0;
                border-radius: 50%;
                border: 2px solid rgba(249, 115, 22, 0.50);
                animation: pulseRing2 2.8s ease-out 0.9s infinite;
                pointer-events: none;
              "></div>

              <!-- Logo flottant -->
              <img
                src="assets/images/favicon-3.png"
                alt="RouteLibre — Le monde est fait pour vous aussi"
                style="
                  position: relative;
                  z-index: 2;
                  width: 100%;
                  height: 100%;
                  border-radius: 50%;
                  object-fit: cover;
                  border: 3px solid rgba(255,255,255,0.55);
                  box-shadow:
                    0 12px 40px rgba(30, 80, 180, 0.22),
                    0  4px 12px rgba(0, 0, 0, 0.15);
                  animation: floatLogo 4s ease-in-out infinite;
                  transition: transform 0.35s cubic-bezier(.22,1,.36,1);
                  cursor: default;
                "
                onmouseover="this.style.transform='scale(1.07) rotate(-2deg)'"
                onmouseout="this.style.transform=''"
              >
            </div>
          </div>

        </div><!-- fin flex wrapper -->

        <!-- Barre de recherche -->
        <div class="search-bar-hero mt-5" role="search">
          <label for="hero-search" class="visually-hidden">
            Rechercher un lieu, une ville, un type d'accessibilité
          </label>
          <div class="input-group input-group-lg search-group">
            <input
              type="search"
              id="hero-search"
              class="form-control"
              placeholder="Rechercher un lieu, une ville, un handicap…"
              aria-label="Rechercher un lieu accessible"
            >
            <button
              class="btn btn-accent"
              type="button"
              id="btn-hero-search"
              aria-label="Lancer la recherche"
            >
              <span aria-hidden="true">🔍</span> Rechercher
            </button>
          </div>
        </div>

      </div>
    </section>

    <!-- Statistiques -->
    <section class="stats-section py-4" aria-labelledby="stats-title">
      <div class="container">
        <h2 id="stats-title" class="visually-hidden">Statistiques de la plateforme</h2>
        <div class="row g-3 text-center">
          ${this.statCard(stats.users,   '👥', 'Voyageurs inscrits')}
          ${this.statCard(stats.pubs,    '📍', 'Lieux partagés')}
          ${this.statCard(stats.hotels,  '🏨', 'Hôtels référencés')}
          ${this.statCard(stats.comments,'💬', 'Commentaires')}
        </div>
      </div>
    </section>

    <!-- Hôtels mis en avant -->
    <section class="section-featured py-5" aria-labelledby="hotels-title">
      <div class="container">
        <div class="section-header d-flex justify-content-between align-items-center mb-4">
          <h2 id="hotels-title" class="section-title">
            <span aria-hidden="true">🏨</span> Hôtels les mieux notés
          </h2>
          <a href="#hotels" class="btn btn-outline-primary btn-sm">Voir tous →</a>
        </div>
        <div class="row g-4">
          ${hotels.map(h => this.hotelCard(h)).join('')}
          ${hotels.length === 0 ? '<p class="text-muted">Aucun hôtel pour l\'instant.</p>' : ''}
        </div>
      </div>
    </section>

    <!-- Dernières publications -->
    <section class="section-pubs py-5 bg-subtle" aria-labelledby="pubs-title">
      <div class="container">
        <div class="section-header d-flex justify-content-between align-items-center mb-4">
          <h2 id="pubs-title" class="section-title">
            <span aria-hidden="true">📝</span> Dernières expériences partagées
          </h2>
          <a href="#publications" class="btn btn-outline-primary btn-sm">Tout voir →</a>
        </div>
        <div class="row g-4">
          ${pubs.map(p => this.pubCard(p)).join('')}
          ${pubs.length === 0 ? '<p class="text-muted">Aucune publication pour l\'instant.</p>' : ''}
        </div>
      </div>
    </section>

    <!-- Témoignages -->
    <section class="section-testimonials py-5" aria-labelledby="testi-title">
      <div class="container">
        <h2 id="testi-title" class="section-title text-center mb-5">
          <span aria-hidden="true">💬</span> Ce que dit notre communauté
        </h2>
        <div class="row g-4">
          ${this.testimonials().map(t => `
          <div class="col-md-4">
            <blockquote class="testimonial-card">
              <p class="testimonial-text">"${this.esc(t.text)}"</p>
              <footer class="testimonial-author">
                <span class="author-avatar" aria-hidden="true">${t.initials}</span>
                <cite class="author-info">
                  <strong>${this.esc(t.name)}</strong>
                  <span class="author-desc">${this.esc(t.desc)}</span>
                </cite>
              </footer>
            </blockquote>
          </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- CTA final -->
    <section class="cta-section py-5 text-center" aria-labelledby="cta-title">
      <div class="container">
        <h2 id="cta-title">Rejoignez notre communauté inclusive</h2>
        <p class="lead mb-4">Des milliers de voyageurs partagent déjà leurs expériences accessibles.</p>
        ${Auth.isLoggedIn()
          ? `<a href="#publications" class="btn btn-accent btn-lg">✈️ Partager mon expérience</a>`
          : `<a href="#register" class="btn btn-accent btn-lg">S'inscrire gratuitement →</a>`
        }
      </div>
    </section>`;

    // Lier les boutons j'aime des cartes publications de l'accueil
    this.bindPubCardEvents();

    // Recherche hero
    document.getElementById('btn-hero-search')?.addEventListener('click', () => {
      const q = document.getElementById('hero-search').value.trim();
      if (q) {
        location.hash = 'publications';
        setTimeout(() => {
          const input = document.getElementById('search-pubs');
          if (input) { input.value = q; this.filterPublications(); }
        }, 200);
      }
    });
    document.getElementById('hero-search')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') document.getElementById('btn-hero-search').click();
    });

    // ── Horloge temps réel (mise à jour chaque seconde) ──────────
    (function startClock() {
      const clockEl = document.getElementById('hero-clock');
      if (!clockEl) return;
      const tick = () => {
        const now  = new Date();
        const date = now.toLocaleDateString('fr-FR', {
          weekday: 'long', day: '2-digit', month: 'long', year: 'numeric'
        });
        const time = now.toLocaleTimeString('fr-FR', {
          hour: '2-digit', minute: '2-digit', second: '2-digit'
        });
        clockEl.textContent = date + ' · ' + time;
      };
      tick();
      App._clockInterval = setInterval(tick, 1000);
    })();

    // ── Météo géolocalisée — compatible file:// via cache DB ─────
    // Architecture localStorage (pattern DB/InnoDB) :
    //   1) Cache WEATHER frais (<10 min) → affichage immédiat
    //   2) Contexte sécurisé (localhost/HTTPS) → géo navigateur
    //      └─ refus → cache GEO (<4 h) ou IP fallback
    //   3) file:// → cache GEO ou ip-api.com (CORS null autorisé)
    (function loadWeather() {
      const weatherEl = document.getElementById('hero-weather');
      if (!weatherEl) return;

      const API_KEY  = 'a98b748d666d3943fe39fb54ad882d9e';
      const TTL_WTH  = 10 * 60 * 1000;       // 10 min
      const TTL_GEO  =  4 * 60 * 60 * 1000;  // 4 h
      const GEO_OPTS = { timeout: 8000, maximumAge: 300_000 };

      /* ── Rendu météo (identique au rendu original) ─────────── */
      const renderWeather = (d, fromCache) => {
        if (!d.main) return;
        const icon = d.weather[0].icon;
        const desc = d.weather[0].description;
        const temp = Math.round(d.main.temp);
        const feel = Math.round(d.main.feels_like);
        const city = d.name;
        const wind = Math.round((d.wind?.speed || 0) * 3.6);
        const badge = fromCache
          ? '<span style="opacity:.5;font-size:.72rem;" title="Données en cache">●</span>' : '';
        weatherEl.innerHTML =
          '<img src="https://openweathermap.org/img/wn/' + icon + '.png"' +
          ' alt="' + desc + '" width="26" height="26"' +
          ' style="filter:drop-shadow(0 1px 3px rgba(0,0,0,.35));flex-shrink:0;">' +
          '<strong>' + temp + '°C</strong>' +
          '<span>' + desc + '</span>' +
          '<span style="opacity:.7;font-size:.82rem;">· Ressenti ' + feel + '°C · 💨 ' + wind + '&nbsp;km/h</span>' +
          '<span style="opacity:.7;font-size:.82rem;">📍 ' + city + '</span>' + badge;
      };

      /* ── Fetch + mise en cache DB ──────────────────────────── */
      const fetchWeather = (lat, lon) => {
        const url = 'https://api.openweathermap.org/data/2.5/weather?lat=' + lat
          + '&lon=' + lon + '&appid=' + API_KEY + '&units=metric&lang=fr';
        return fetch(url)
          .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
          .then(d => {
            if (!d.main) throw new Error('Données invalides');
            DB.setOne(DB.C.WEATHER, { data: d, lat, lon });
            renderWeather(d, false);
          })
          .catch(() => {
            const wc = DB.getOne(DB.C.WEATHER);
            if (wc?.data) renderWeather(wc.data, true);
            else weatherEl.innerHTML =
              '<span style="opacity:.65;font-size:.82rem;">🌍 Météo indisponible</span>';
          });
      };

      /* ── Fallback niveau 3 : géo par IP (fonctionne sur file://) */
      const tryIpGeo = () => {
        weatherEl.innerHTML =
          '<span style="opacity:.65;font-size:.82rem;">🌐 Détection IP…</span>';
        fetch('https://ip-api.com/json/?fields=status,lat,lon')
          .then(r => r.json())
          .then(d => {
            if (d.status !== 'success') throw new Error('ip-api KO');
            DB.setOne(DB.C.GEO, { lat: d.lat, lon: d.lon });
            fetchWeather(d.lat, d.lon);
          })
          .catch(() => {
            // Dernier recours absolu : Draguignan (ville du formateur)
            fetchWeather(43.5469, 6.3766);
          });
      };

      /* ── Orchestration ─────────────────────────────────────── */
      const initWeather = () => {

        // Niveau 1 — cache météo frais
        if (DB.isFresh(DB.C.WEATHER, TTL_WTH)) {
          const wc = DB.getOne(DB.C.WEATHER);
          renderWeather(wc.data, false);
          // Refresh discret en fond si contexte sécurisé
          if (window.isSecureContext && navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
              p => fetchWeather(p.coords.latitude, p.coords.longitude),
              () => {}
            );
          }
          return;
        }

        // Niveau 2 — géo navigateur (localhost / HTTPS)
        if (window.isSecureContext && navigator.geolocation) {
          weatherEl.innerHTML =
            '<span style="opacity:.65;font-size:.82rem;">📍 Localisation…</span>';
          navigator.geolocation.getCurrentPosition(
            pos => {
              const lat = pos.coords.latitude;
              const lon = pos.coords.longitude;
              DB.setOne(DB.C.GEO, { lat, lon });
              fetchWeather(lat, lon);
            },
            () => {
              if (DB.isFresh(DB.C.GEO, TTL_GEO)) {
                const gc = DB.getOne(DB.C.GEO);
                fetchWeather(gc.lat, gc.lon);
              } else {
                tryIpGeo();
              }
            },
            GEO_OPTS
          );
          return;
        }

        // Niveau 3 — file:// : cache GEO ou ip-api.com
        if (DB.isFresh(DB.C.GEO, TTL_GEO)) {
          const gc = DB.getOne(DB.C.GEO);
          fetchWeather(gc.lat, gc.lon);
        } else {
          tryIpGeo();
        }
      };

      initWeather();
      // Rafraîchir toutes les 10 min
      setInterval(() => {
        const gc = DB.getOne(DB.C.GEO);
        if (gc?.lat) fetchWeather(gc.lat, gc.lon);
        else tryIpGeo();
      }, TTL_WTH);

    })();
  },

  statCard(value, icon, label) {
    return `<div class="col-6 col-md-3">
      <div class="stat-card p-3" role="img" aria-label="${value} ${label}">
        <div class="stat-icon" aria-hidden="true">${icon}</div>
        <div class="stat-value">${value}</div>
        <div class="stat-label">${label}</div>
      </div>
    </div>`;
  },

  testimonials() {
    return [
      { text:"RouteLibre m'a permis de préparer mon voyage à Paris sans stress. Les avis sont précis et vraiment utiles !", name:'Sophie M.', initials:'SM', desc:'Utilisatrice fauteuil roulant' },
      { text:"Enfin une plateforme qui comprend nos besoins réels. Les descriptions sont honnêtes, pas de faux espoirs !", name:'Thomas D.', initials:'TD', desc:'Malvoyant, voyageur passionné' },
      { text:"Je recommande à tous les aidants ! On gagne tellement de temps dans la préparation des voyages.", name:'Marie L.', initials:'ML', desc:'Aidante et modératrice' },
    ];
  },

  // ── PAGE : Publications ───────────────────────────────────────
  renderPublications(el, focusId = null) {
    const categories = DB.get(DB.C.CATEGORIES);
    el.innerHTML = `
    <div class="container py-5">
      <div class="page-header d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
        <div>
          <h1 class="page-title"><span aria-hidden="true">📝</span> Publications communautaires</h1>
          <p class="page-subtitle">Partagez et découvrez des lieux accessibles vérifiés par la communauté.</p>
        </div>
        ${Auth.isLoggedIn() ? `
        <button class="btn btn-accent" id="btn-new-pub"
                aria-label="Créer une nouvelle publication">
          <span aria-hidden="true">+</span> Nouvelle publication
        </button>` : `<a href="#register" class="btn btn-accent">Rejoindre pour publier</a>`}
      </div>

      <!-- Filtres et recherche -->
      <div class="filters-bar card p-3 mb-4" role="search" aria-label="Filtres des publications">
        <div class="row g-3 align-items-end">
          <div class="col-md-4">
            <label for="search-pubs" class="form-label">Rechercher</label>
            <input type="search" id="search-pubs" class="form-control"
                   placeholder="Titre, ville, description…"
                   aria-label="Rechercher dans les publications">
          </div>
          <div class="col-md-3">
            <label for="filter-cat" class="form-label">Catégorie</label>
            <select id="filter-cat" class="form-select" aria-label="Filtrer par catégorie">
              <option value="">Toutes les catégories</option>
              ${categories.map(c => `<option value="${c.id}">${c.icon} ${this.esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="col-md-3">
            <label for="filter-score" class="form-label">Note minimale</label>
            <select id="filter-score" class="form-select" aria-label="Filtrer par note d'accessibilité">
              <option value="0">Toutes les notes</option>
              <option value="4">4 étoiles et plus</option>
              <option value="5">5 étoiles seulement</option>
            </select>
          </div>
          <div class="col-md-2">
            <button class="btn btn-outline-secondary w-100" id="btn-reset-filters">
              Réinitialiser
            </button>
          </div>
        </div>
      </div>

      <!-- Liste publications -->
      <div id="pubs-list" class="row g-4" aria-live="polite" aria-label="Liste des publications">
        ${this.renderPubCards()}
      </div>
    </div>`;

    // Événements
    ['search-pubs','filter-cat','filter-score'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', () => this.filterPublications());
    });
    document.getElementById('btn-reset-filters')?.addEventListener('click', () => {
      document.getElementById('search-pubs').value = '';
      document.getElementById('filter-cat').value = '';
      document.getElementById('filter-score').value = '0';
      this.filterPublications();
    });
    document.getElementById('btn-new-pub')?.addEventListener('click', () => {
      this.showPublicationForm();
    });
    // Lier les boutons j'aime du rendu initial (avant tout filtre)
    this.bindPubCardEvents();
  },

  renderPubCards(pubs = null) {
    const all = pubs || DB.get(DB.C.PUBLICATIONS).filter(p=>p.active);
    if (all.length === 0) {
      return `<div class="col-12"><div class="alert alert-info" role="status">Aucune publication trouvée.</div></div>`;
    }
    return all.map(p => `<div class="col-md-6 col-lg-4">${this.pubCard(p)}</div>`).join('');
  },

  filterPublications() {
    const q     = document.getElementById('search-pubs')?.value.toLowerCase().trim() || '';
    const cat   = document.getElementById('filter-cat')?.value || '';
    const score = parseInt(document.getElementById('filter-score')?.value || '0');
    const all   = DB.get(DB.C.PUBLICATIONS).filter(p => p.active);
    const filtered = all.filter(p => {
      const matchQ     = !q || [p.title,p.description,p.city,...(p.tags||[])].join(' ').toLowerCase().includes(q);
      const matchCat   = !cat || p.category === cat;
      const matchScore = p.accessibilityScore >= score;
      return matchQ && matchCat && matchScore;
    });
    const list = document.getElementById('pubs-list');
    if (list) list.innerHTML = this.renderPubCards(filtered);
    this.bindPubCardEvents();
  },

  pubCard(pub) {
    const user = DB.byId(DB.C.USERS, pub.userId);
    const cat  = DB.byId(DB.C.CATEGORIES, pub.category);
    const initials = user ? (user.firstName[0]+user.lastName[0]).toUpperCase() : '?';
    const stars    = '⭐'.repeat(pub.accessibilityScore) + '☆'.repeat(5-pub.accessibilityScore);
    const date     = new Date(pub.createdAt).toLocaleDateString('fr-FR');
    const likes    = (pub.likes || []).length;
    const isLiked  = !!(Auth.currentUser && pub.likes?.includes(Auth.currentUser.id));
    return `
    <article class="pub-card card h-100" data-pub-id="${pub.id}">
      <div class="card-body d-flex flex-column gap-2">
        ${cat ? `<span class="cat-badge" style="background:${cat.color}20;color:${cat.color}">
          ${cat.icon} ${this.esc(cat.name)}</span>` : ''}
        <h3 class="pub-title h5 mb-1">
          <a href="#pub/${pub.id}" class="stretched-link text-decoration-none">
            ${this.esc(pub.title)}
          </a>
        </h3>
        <p class="pub-desc text-muted small mb-2">${this.esc(pub.description).substr(0,120)}…</p>
        <div class="pub-meta d-flex gap-2 flex-wrap align-items-center mt-auto">
          <span class="stars" aria-label="Note d'accessibilité : ${pub.accessibilityScore} sur 5">${stars}</span>
          <span class="badge bg-light text-dark border" aria-label="Ville : ${pub.city}">
            📍 ${this.esc(pub.city)}
          </span>
        </div>
        <div class="pub-footer d-flex justify-content-between align-items-center mt-2 pt-2 border-top">
          <div class="author d-flex align-items-center gap-2">
            <span class="avatar-mini" aria-hidden="true">${initials}</span>
            <small>${this.esc(user?.pseudo || 'Anonyme')}</small>
          </div>
          <div class="d-flex gap-2 align-items-center">
            <small class="text-muted">${date}</small>
            ${(Auth.currentUser && (Auth.currentUser.id === pub.userId || Auth.isAdmin())) ? `
            <button class="btn-edit-card btn btn-sm btn-outline-secondary"
                    data-pub-id="${pub.id}"
                    aria-label="Modifier la publication ${this.esc(pub.title)}"
                    title="Modifier">✏️</button>` : ''}
            <button class="btn-like btn btn-sm ${isLiked ? 'btn-danger' : 'btn-outline-secondary'}"
                    data-pub-id="${pub.id}"
                    aria-label="${likes} j'aime${isLiked ? ' — vous avez aimé cette publication' : ' — cliquer pour aimer'}"
                    aria-pressed="${isLiked}">
              ❤️ ${likes}
            </button>
          </div>
        </div>
      </div>
    </article>`;
  },

  bindPubCardEvents() {
    // Bouton modifier sur les cartes (auteur ou admin)
    document.querySelectorAll('.btn-edit-card').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        const pub = DB.byId(DB.C.PUBLICATIONS, btn.dataset.pubId);
        if (pub) this.showPublicationForm(pub);
      });
    });

    document.querySelectorAll('.btn-like').forEach(btn => {
      btn.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        if (!Auth.isLoggedIn()) {
          this.showToast('Connectez-vous pour liker.', 'warning');
          return;
        }
        const pubId = btn.dataset.pubId;
        const pub   = DB.byId(DB.C.PUBLICATIONS, pubId);
        if (!pub) return;
        const uid   = Auth.currentUser.id;
        const likes = pub.likes || [];
        if (likes.includes(uid)) return; // déjà aimé — le compteur ne se décrémente pas
        const newLikes = [...likes, uid];
        DB.update(DB.C.PUBLICATIONS, pubId, { likes: newLikes });
        this._syncLikeButtons(pubId, newLikes, uid);
      });
    });
  },

  // ── Formulaire : Nouvelle publication ───────────────────────
  showPublicationForm(existing = null) {
    const categories = DB.get(DB.C.CATEGORIES);
    const isEdit = !!existing;
    const title = isEdit ? 'Modifier la publication' : 'Nouvelle publication';
    const p = existing || {};

    // Pré-générer la liste des vidéos existantes (évite les templates imbriqués)
    const _initVidsHTML = (p.videos||[]).map(v => {
      const nv = this.normalizeVideo(v);
      if (!nv) return '';
      const capBadge = nv.caption
        ? '<span class="badge bg-secondary text-truncate" style="max-width:120px">' + this.esc(nv.caption) + '</span>'
        : '';
      return '<div class="d-flex gap-2 align-items-center p-2 border rounded bg-light pub-video-item" data-vid-id="' + this.esc(nv.id) + '">' +
             '<span class="flex-grow-1 small text-truncate" title="' + this.esc(nv.url) + '">' + this.esc(nv.url) + '</span>' +
             capBadge +
             '<button type="button" class="btn btn-sm btn-outline-danger btn-remove-video" data-vid-id="' + this.esc(nv.id) + '" aria-label="Supprimer cette vidéo">🗑️</button>' +
             '</div>';
    }).join('');

    this.showModal(title, `
    <form id="form-pub" novalidate aria-label="Formulaire de publication">
      <div class="mb-3">
        <label for="pub-title" class="form-label">Titre du lieu <span aria-hidden="true" class="text-danger">*</span></label>
        <input type="text" id="pub-title" class="form-control" required
               value="${this.esc(p.title||'')}"
               placeholder="Ex : Hôtel Mercure Nice Centre"
               aria-required="true">
      </div>
      <div class="row g-3 mb-3">
        <div class="col-md-6">
          <label for="pub-cat" class="form-label">Catégorie <span aria-hidden="true" class="text-danger">*</span></label>
          <select id="pub-cat" class="form-select" required aria-required="true">
            <option value="">Choisir une catégorie</option>
            ${categories.map(c=>`<option value="${c.id}" ${p.category===c.id?'selected':''}>${c.icon} ${this.esc(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="col-md-6">
          <label for="pub-score" class="form-label">Note d'accessibilité <span aria-hidden="true" class="text-danger">*</span></label>
          <select id="pub-score" class="form-select" required aria-required="true">
            ${[1,2,3,4,5].map(n=>`<option value="${n}" ${p.accessibilityScore===n?'selected':''}>${'⭐'.repeat(n)} ${n}/5</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="row g-3 mb-3">
        <div class="col-md-6">
          <label for="pub-city" class="form-label">Ville</label>
          <input type="text" id="pub-city" class="form-control"
                 value="${this.esc(p.city||'')}" placeholder="Nice, Paris…">
        </div>
        <div class="col-md-6">
          <label for="pub-address" class="form-label">Adresse complète</label>
          <input type="text" id="pub-address" class="form-control"
                 value="${this.esc(p.address||'')}" placeholder="1 Rue Example, 75001 Paris">
        </div>
      </div>
      <div class="mb-3">
        <label for="pub-desc" class="form-label">Description détaillée <span aria-hidden="true" class="text-danger">*</span></label>
        <textarea id="pub-desc" class="form-control" rows="5" required aria-required="true"
                  placeholder="Décrivez l'accessibilité du lieu, les aménagements disponibles, votre expérience…">${this.esc(p.description||'')}</textarea>
      </div>
      <div class="mb-3">
        <label for="pub-tags" class="form-label">Tags (séparés par des virgules)</label>
        <input type="text" id="pub-tags" class="form-control"
               value="${(p.tags||[]).join(', ')}"
               placeholder="fauteuil roulant, PMR, ascenseur…">
      </div>

      <!-- Drag & Drop Images -->
      <div class="mb-3">
        <label class="form-label">Photos (facultatif)</label>
        <div class="drop-zone" id="drop-images" role="region"
             aria-label="Zone de dépôt pour les images. Glissez-déposez ou cliquez pour sélectionner."
             tabindex="0">
          <div class="drop-zone-content" aria-hidden="true">
            <span class="drop-icon">📸</span>
            <span>Glissez vos photos ici ou <strong>cliquez pour choisir</strong></span>
            <small>JPG, PNG, WebP — max 5 Mo</small>
          </div>
          <input type="file" id="input-images" accept="image/*" multiple class="visually-hidden"
                 aria-label="Sélectionner des images">
        </div>
        <div id="preview-images" class="media-preview mt-2 d-flex flex-wrap gap-2"
             aria-live="polite" aria-label="Aperçu des images sélectionnées"></div>
      </div>

      <!-- Section Vidéos -->
      <div class="mb-3">
        <label class="form-label">🎬 Vidéos (facultatif)</label>
        <div id="pub-videos-list" class="d-flex flex-column gap-2 mb-2"
             aria-live="polite" aria-label="Vidéos ajoutées">
          ${_initVidsHTML}
        </div>
        <div class="input-group mb-1">
          <input type="url" id="pub-video-url" class="form-control form-control-sm"
                 placeholder="URL YouTube, Vimeo ou lien .mp4…"
                 aria-label="URL de la vidéo">
          <input type="text" id="pub-video-caption" class="form-control form-control-sm"
                 placeholder="Légende (facultatif)" maxlength="100"
                 aria-label="Légende de la vidéo">
          <button type="button" class="btn btn-outline-secondary btn-sm" id="btn-add-pub-video"
                  aria-label="Ajouter cette vidéo à la liste">+ Ajouter</button>
        </div>
        <div id="pub-video-preview" class="mt-2" style="display:none"></div>
        <small class="text-muted">Formats supportés : YouTube, Vimeo, lien direct .mp4</small>
      </div>

      <div id="pub-form-error" class="alert alert-danger d-none" role="alert" aria-live="assertive"></div>

      <div class="d-flex gap-2 justify-content-end mt-3">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
        <button type="submit" class="btn btn-accent" id="btn-submit-pub">
          ${isEdit ? 'Modifier' : 'Publier'}
        </button>
      </div>
    </form>`, 'modal-lg');

    // Drag & drop images
    this.initDropZone('drop-images', 'input-images', 'preview-images', 'image');

    // ── Gestion des vidéos dans le formulaire ─────────────────
    // Charger les vidéos existantes en mémoire (normalisées)
    const _formVideos = (p.videos||[]).map(v => this.normalizeVideo(v)).filter(Boolean);

    const _refreshVideoList = () => {
      const listEl = document.getElementById('pub-videos-list');
      if (!listEl) return;
      if (!_formVideos.length) { listEl.innerHTML = ''; return; }
      listEl.innerHTML = _formVideos.map(nv => `
        <div class="d-flex gap-2 align-items-center p-2 border rounded bg-light pub-video-item"
             data-vid-id="${this.esc(nv.id)}">
          <span class="flex-grow-1 small text-truncate" title="${this.esc(nv.url)}">
            ${this.esc(nv.url)}
          </span>
          ${nv.caption ? `<span class="badge bg-secondary text-truncate"
            style="max-width:120px" title="${this.esc(nv.caption)}">${this.esc(nv.caption)}</span>` : ''}
          <button type="button" class="btn btn-sm btn-outline-danger btn-remove-video"
                  data-vid-id="${this.esc(nv.id)}" aria-label="Supprimer cette vidéo">🗑️</button>
        </div>`).join('');

      // Rebinder les boutons supprimer
      listEl.querySelectorAll('.btn-remove-video').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = _formVideos.findIndex(v => v.id === btn.dataset.vidId);
          if (idx > -1) { _formVideos.splice(idx, 1); _refreshVideoList(); }
        });
      });
    };
    _refreshVideoList();

    // Bouton "Ajouter une vidéo"
    document.getElementById('btn-add-pub-video')?.addEventListener('click', () => {
      const urlEl  = document.getElementById('pub-video-url');
      const capEl  = document.getElementById('pub-video-caption');
      const url    = urlEl?.value.trim();
      if (!url) { this.showToast('Entrez une URL de vidéo.','warning'); return; }
      _formVideos.push({ id: DB.uid(), url, caption: capEl?.value.trim()||'' });
      _refreshVideoList();
      if (urlEl) urlEl.value = '';
      if (capEl) capEl.value = '';
      document.getElementById('pub-video-preview').style.display = 'none';
      this.showToast('Vidéo ajoutée.','success');
    });

    // Aperçu URL vidéo en temps réel
    document.getElementById('pub-video-url')?.addEventListener('input', function() {
      const url = this.value.trim();
      const wrap = document.getElementById('pub-video-preview');
      if (!wrap) return;
      if (!url) { wrap.style.display='none'; wrap.innerHTML=''; return; }
      const parsed = App.parseVideoUrl(url);
      wrap.style.display = '';
      wrap.innerHTML = parsed.type === 'unknown' ? '' : App._videoHTML(parsed, url, '40%');
      if (!wrap.innerHTML) wrap.style.display='none';
    });

    document.getElementById('form-pub')?.addEventListener('submit', e => {
      e.preventDefault();
      const errEl = document.getElementById('pub-form-error');
      const data  = {
        title:              document.getElementById('pub-title').value.trim(),
        category:           document.getElementById('pub-cat').value,
        accessibilityScore: parseInt(document.getElementById('pub-score').value),
        city:               document.getElementById('pub-city').value.trim(),
        address:            document.getElementById('pub-address').value.trim(),
        description:        document.getElementById('pub-desc').value.trim(),
        tags:               document.getElementById('pub-tags').value.split(',').map(t=>t.trim()).filter(Boolean),
        images:             this.collectMedia('preview-images'),
        videos:             [..._formVideos],
        likes:              p.likes  || [],
        active:             isEdit ? (p.active ?? true) : true,
        featured:           p.featured || false,
      };

      if (!data.title)       { errEl.textContent='Titre requis.';       errEl.classList.remove('d-none'); return; }
      if (!data.category)    { errEl.textContent='Catégorie requise.';  errEl.classList.remove('d-none'); return; }
      if (!data.description) { errEl.textContent='Description requise.';errEl.classList.remove('d-none'); return; }

      if (isEdit) {
        DB.update(DB.C.PUBLICATIONS, existing.id, data);
        this.showToast('Publication modifiée !', 'success');
      } else {
        DB.insert(DB.C.PUBLICATIONS, { ...data, userId: Auth.currentUser.id });
        this.showToast('Publication créée ! Merci pour votre contribution.', 'success');
      }
      this.closeModal();
      // Rafraîchir la vue courante selon le contexte
      const hash = location.hash.replace('#','') || 'home';
      if (hash.startsWith('pub/') && isEdit) {
        this.renderPublicationDetail(document.getElementById('main-content'), existing.id);
      } else if (hash === 'profile') {
        this.renderProfile(document.getElementById('main-content'));
      } else if (hash === 'videos') {
        this.renderVideos(document.getElementById('main-content'));
      } else if (document.getElementById('pubs-list')) {
        this.filterPublications();
      } else {
        location.hash = 'publications';
      }
    });
  },

  // ── Détail d'une publication ──────────────────────────────────
  renderPublicationDetail(el, pubId) {
    const pub = DB.byId(DB.C.PUBLICATIONS, pubId);
    if (!pub || !pub.active) { this.render404(el); return; }

    const user     = DB.byId(DB.C.USERS, pub.userId);
    const cat      = DB.byId(DB.C.CATEGORIES, pub.category);
    const comments = DB.where(DB.C.COMMENTS, { publicationId: pubId, active:true });
    const stars    = '⭐'.repeat(pub.accessibilityScore) + '☆'.repeat(5-pub.accessibilityScore);
    const likes    = (pub.likes||[]).length;
    const isLiked  = !!(Auth.currentUser && pub.likes?.includes(Auth.currentUser.id));
    const initials = user ? (user.firstName[0]+user.lastName[0]).toUpperCase() : '?';

    el.innerHTML = `
    <div class="container py-5" style="max-width:860px">
      <nav aria-label="Fil d'Ariane">
        <ol class="breadcrumb">
          <li class="breadcrumb-item"><a href="#home">Accueil</a></li>
          <li class="breadcrumb-item"><a href="#publications">Publications</a></li>
          <li class="breadcrumb-item active" aria-current="page">${this.esc(pub.title).substr(0,50)}</li>
        </ol>
      </nav>

      <article aria-labelledby="pub-detail-title">
        <header class="pub-detail-header mb-4">
          ${cat ? `<span class="cat-badge mb-2" style="background:${cat.color}20;color:${cat.color}">${cat.icon} ${this.esc(cat.name)}</span>` : ''}
          <h1 id="pub-detail-title" class="h2 mb-2">${this.esc(pub.title)}</h1>
          <div class="d-flex flex-wrap gap-3 align-items-center mb-3">
            <span class="stars fs-5" aria-label="Note : ${pub.accessibilityScore}/5">${stars}</span>
            ${pub.city ? `<span>📍 ${this.esc(pub.city)}</span>` : ''}
            ${pub.address ? `<span class="text-muted small">🗺️ ${this.esc(pub.address)}</span>` : ''}
          </div>
          <div class="author-row d-flex align-items-center gap-3">
            <span class="avatar-lg" aria-hidden="true">${initials}</span>
            <div>
              <strong>${this.esc(user?.pseudo||'Anonyme')}</strong>
              <small class="text-muted d-block">Publié le ${new Date(pub.createdAt).toLocaleDateString('fr-FR')}</small>
            </div>
          </div>
        </header>

        <div class="pub-detail-body mb-4">
          <p class="lead">${this.esc(pub.description)}</p>
          ${pub.tags?.length ? `
          <div class="tags-list mt-3" aria-label="Tags">
            ${pub.tags.map(t=>`<span class="badge bg-secondary me-1">${this.esc(t)}</span>`).join('')}
          </div>` : ''}
        </div>

        <!-- Images -->
        ${pub.images?.length ? `
        <div class="pub-images mb-4">
          <h2 class="h5">Photos</h2>
          <div class="row g-2">
            ${pub.images.map((img,i) => `
            <div class="col-6 col-md-4">
              <img src="${img}" alt="Photo ${i+1} de ${this.esc(pub.title)}"
                   class="img-fluid rounded" loading="lazy">
            </div>`).join('')}
          </div>
        </div>` : ''}

        <!-- Vidéos — HTML pré-généré pour éviter les templates imbriqués -->
        ${this._pubVideosHTML(pub)}

        <!-- Actions -->
        <div class="pub-actions d-flex gap-2 flex-wrap mb-5">
          <button class="btn ${isLiked ? 'btn-danger' : 'btn-outline-danger'} btn-like-detail"
                  data-pub-id="${pub.id}"
                  aria-label="${likes} personnes ont aimé${isLiked ? ' — vous avez aimé cette publication' : ' — cliquer pour aimer'}."
                  aria-pressed="${isLiked}">
            ${isLiked ? `❤️ ${likes} J'aime ✓` : `❤️ ${likes} J'aime`}
          </button>
          ${Auth.isLoggedIn() && (pub.userId === Auth.currentUser.id || Auth.isAdmin()) ? `
          <button class="btn btn-outline-secondary" id="btn-edit-pub"
                  aria-label="Modifier la publication">✏️ Modifier</button>` : ''}
          ${Auth.isLoggedIn() && (pub.userId === Auth.currentUser.id || Auth.isAdmin()) ? `
          <button class="btn btn-outline-danger" id="btn-delete-pub"
                  aria-label="Supprimer la publication">🗑️ Supprimer</button>` : ''}
          <button class="btn btn-outline-secondary" id="btn-share-pub" aria-label="Copier le lien de cette publication">
            🔗 Partager
          </button>
        </div>

        <!-- Section commentaires -->
        <section aria-labelledby="comments-title">
          <h2 id="comments-title" class="h4 mb-3">
            💬 Commentaires (${comments.length})
          </h2>

          ${Auth.isLoggedIn() ? `
          <form id="form-comment" class="mb-4" aria-label="Ajouter un commentaire">
            <div class="mb-2">
              <label for="new-comment" class="form-label">Votre commentaire</label>
              <textarea id="new-comment" class="form-control" rows="3"
                        placeholder="Partagez votre expérience ou posez une question…"
                        aria-required="true"></textarea>
            </div>
            <button type="submit" class="btn btn-accent">Publier le commentaire</button>
          </form>` : `
          <p class="text-muted"><a href="#login">Connectez-vous</a> pour commenter.</p>`}

          <div id="comments-list" aria-live="polite" aria-label="Commentaires">
            ${this.renderComments(comments, null)}
          </div>
        </section>
      </article>
    </div>`;

    // Événements
    document.querySelector('.btn-like-detail')?.addEventListener('click', e => {
      e.preventDefault();
      if (!Auth.isLoggedIn()) { this.showToast('Connectez-vous pour liker.','warning'); return; }
      const p2  = DB.byId(DB.C.PUBLICATIONS, pubId);
      const uid = Auth.currentUser.id;
      const likes = p2.likes || [];
      if (likes.includes(uid)) return; // déjà aimé — le compteur ne se décrémente pas
      const newLikes = [...likes, uid];
      DB.update(DB.C.PUBLICATIONS, pubId, { likes: newLikes });
      this._syncLikeButtons(pubId, newLikes, uid);
    });

    document.getElementById('btn-share-pub')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(location.href);
      this.showToast('Lien copié !','success');
    });

    document.getElementById('btn-edit-pub')?.addEventListener('click', () => {
      this.showPublicationForm(pub);
    });

    document.getElementById('btn-delete-pub')?.addEventListener('click', () => {
      this.showConfirm('Supprimer cette publication ?', 'Cette action est irréversible.', () => {
        DB.update(DB.C.PUBLICATIONS, pubId, { active: false });
        this.showToast('Publication supprimée.','success');
        location.hash = 'publications';
      });
    });

    // Modifier une vidéo d'une publication depuis le détail
    el.querySelectorAll('.btn-edit-pub-video').forEach(btn => {
      btn.addEventListener('click', () => {
        const p2 = DB.byId(DB.C.PUBLICATIONS, btn.dataset.pubId);
        if (!p2) return;
        const vids = (p2.videos||[]).map(v => this.normalizeVideo(v)).filter(Boolean);
        const vid  = vids.find(v => v.id === btn.dataset.vidId);
        if (!vid) return;
        this.showModal('Modifier la vidéo', `
          <div class="mb-3">
            <label class="form-label" for="edit-vid-url">URL de la vidéo</label>
            <input type="url" id="edit-vid-url" class="form-control"
                   value="${this.esc(vid.url)}" placeholder="YouTube, Vimeo, .mp4…">
          </div>
          <div class="mb-3">
            <label class="form-label" for="edit-vid-cap">Légende</label>
            <input type="text" id="edit-vid-cap" class="form-control"
                   value="${this.esc(vid.caption||'')}" placeholder="Légende (facultatif)" maxlength="100">
          </div>
          <div id="edit-vid-preview" class="mb-3" style="display:none"></div>
          <div class="d-flex gap-2 justify-content-end mt-3">
            <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
            <button class="btn btn-accent" id="btn-save-vid-edit">Enregistrer</button>
          </div>`);

        document.getElementById('edit-vid-url')?.addEventListener('input', function() {
          const url = this.value.trim();
          const wrap = document.getElementById('edit-vid-preview');
          if (!wrap || !url) { if(wrap) wrap.style.display='none'; return; }
          const parsed = App.parseVideoUrl(url);
          wrap.style.display = '';
          wrap.innerHTML = parsed.type === 'unknown' ? '' : App._videoHTML(parsed, url, '40%');
        });

        document.getElementById('btn-save-vid-edit')?.addEventListener('click', () => {
          const newUrl = document.getElementById('edit-vid-url')?.value.trim();
          const newCap = document.getElementById('edit-vid-cap')?.value.trim()||'';
          if (!newUrl) { this.showToast('URL requise.','error'); return; }
          const p3   = DB.byId(DB.C.PUBLICATIONS, btn.dataset.pubId);
          const vids2 = (p3.videos||[]).map(v => this.normalizeVideo(v)).filter(Boolean);
          const idx   = vids2.findIndex(v => v.id === btn.dataset.vidId);
          if (idx > -1) vids2[idx] = { id: btn.dataset.vidId, url: newUrl, caption: newCap };
          DB.update(DB.C.PUBLICATIONS, btn.dataset.pubId, { videos: vids2 });
          this.showToast('Vidéo modifiée !','success');
          this.closeModal();
          this.renderPublicationDetail(el, pubId);
        });
      });
    });

    // Supprimer une vidéo d'une publication depuis le détail
    el.querySelectorAll('.btn-del-pub-video').forEach(btn => {
      btn.addEventListener('click', () => {
        this.showConfirm('Supprimer cette vidéo ?', 'La vidéo sera retirée de cette publication.', () => {
          const p2 = DB.byId(DB.C.PUBLICATIONS, btn.dataset.pubId);
          const vids = (p2.videos||[]).map(v => this.normalizeVideo(v)).filter(v => v && v.id !== btn.dataset.vidId);
          DB.update(DB.C.PUBLICATIONS, btn.dataset.pubId, { videos: vids });
          this.showToast('Vidéo supprimée.','success');
          this.renderPublicationDetail(el, pubId);
        });
      });
    });

    // ── Soumission du formulaire principal (nouveau commentaire) ──
    document.getElementById('form-comment')?.addEventListener('submit', e => {
      e.preventDefault();
      const content = document.getElementById('new-comment').value.trim();
      if (!content) return;
      DB.insert(DB.C.COMMENTS, {
        publicationId: pubId,
        userId:  Auth.currentUser.id,
        content, likes:[], parentId:null, active:true, reported:false,
      });
      document.getElementById('new-comment').value = '';
      this._refreshCommentsList(pubId);
      this.showToast('Commentaire ajouté !','success');
    });

    // ── Délégation d'événements sur la liste des commentaires ────
    // Un seul listener sur le conteneur parent gère TOUS les clics :
    // bouton Répondre, like commentaire, soumission de réponse.
    // Cela fonctionne même après un re-rendu dynamique de la liste.
    document.getElementById('comments-list')?.addEventListener('click', e => {

      // ── LIKE sur un commentaire ────────────────────────────────
      const btnLike = e.target.closest('.btn-like-comment');
      if (btnLike) {
        e.preventDefault();
        if (!Auth.isLoggedIn()) {
          this.showToast('Connectez-vous pour liker un commentaire.', 'warning');
          return;
        }
        const comId = btnLike.dataset.comId;
        const com   = DB.byId(DB.C.COMMENTS, comId);
        if (!com) return;
        const uid   = Auth.currentUser.id;
        const likes = com.likes || [];
        // Toggle : un clic ajoute, un second clic retire le like
        const newLikes = likes.includes(uid)
          ? likes.filter(id => id !== uid)
          : [...likes, uid];
        DB.update(DB.C.COMMENTS, comId, { likes: newLikes });
        // Mise à jour inline du bouton sans re-rendu complet
        btnLike.innerHTML = `❤️ ${newLikes.length}`;
        btnLike.setAttribute('aria-label', `${newLikes.length} j'aime`);
        btnLike.setAttribute('aria-pressed', newLikes.includes(uid).toString());
        return;
      }

      // ── RÉPONDRE : ouvrir / fermer le formulaire de réponse ───
      const btnReply = e.target.closest('.btn-reply-comment');
      if (btnReply) {
        e.preventDefault();
        const comId    = btnReply.dataset.comId;
        const container = document.getElementById(`reply-${comId}`);
        if (!container) return;

        // Toggle : si déjà ouvert, on referme
        const isOpen = !container.hidden;
        if (isOpen) {
          container.hidden = true;
          container.innerHTML = '';
          btnReply.setAttribute('aria-expanded', 'false');
          btnReply.textContent = 'Répondre';
          return;
        }

        // Fermer tous les autres formulaires de réponse ouverts
        document.querySelectorAll('.reply-form-container:not([hidden])').forEach(fc => {
          fc.hidden = true;
          fc.innerHTML = '';
          const btn = document.querySelector(`.btn-reply-comment[data-com-id="${fc.id.replace('reply-','')}"]`);
          if (btn) { btn.setAttribute('aria-expanded','false'); btn.textContent = 'Répondre'; }
        });

        // Injecter le formulaire de réponse inline
        const parentUser = DB.byId(DB.C.USERS,
          DB.byId(DB.C.COMMENTS, comId)?.userId);
        const pseudoCible = parentUser?.pseudo || 'cet utilisateur';

        container.innerHTML = `
          <div class="reply-form mt-2 p-3 rounded border-start border-2 border-accent">
            <label for="reply-text-${comId}" class="form-label small fw-semibold">
              Répondre à <span class="text-accent">@${this.esc(pseudoCible)}</span>
            </label>
            <textarea id="reply-text-${comId}"
                      class="form-control form-control-sm mb-2"
                      rows="2"
                      placeholder="Votre réponse…"
                      maxlength="2000"
                      aria-label="Votre réponse à ${this.esc(pseudoCible)}"></textarea>
            <div class="d-flex gap-2 justify-content-end">
              <button type="button"
                      class="btn btn-sm btn-outline-secondary btn-cancel-reply"
                      data-com-id="${comId}"
                      aria-label="Annuler la réponse">Annuler</button>
              <button type="button"
                      class="btn btn-sm btn-accent btn-submit-reply"
                      data-com-id="${comId}"
                      data-pub-id="${pubId}"
                      aria-label="Publier votre réponse">Publier la réponse</button>
            </div>
          </div>`;
        container.hidden = false;
        btnReply.setAttribute('aria-expanded', 'true');
        btnReply.textContent = 'Fermer';
        // Focus automatique sur le textarea pour accessibilité
        document.getElementById(`reply-text-${comId}`)?.focus();
        return;
      }

      // ── ANNULER une réponse ────────────────────────────────────
      const btnCancel = e.target.closest('.btn-cancel-reply');
      if (btnCancel) {
        e.preventDefault();
        const comId    = btnCancel.dataset.comId;
        const container = document.getElementById(`reply-${comId}`);
        if (container) { container.hidden = true; container.innerHTML = ''; }
        const btnR = document.querySelector(`.btn-reply-comment[data-com-id="${comId}"]`);
        if (btnR) { btnR.setAttribute('aria-expanded','false'); btnR.textContent = 'Répondre'; }
        return;
      }

      // ── SOUMETTRE une réponse ──────────────────────────────────
      const btnSubmit = e.target.closest('.btn-submit-reply');
      if (btnSubmit) {
        e.preventDefault();
        const comId  = btnSubmit.dataset.comId;
        const pId    = btnSubmit.dataset.pubId;
        const ta     = document.getElementById(`reply-text-${comId}`);
        const content = ta?.value.trim();
        if (!content) {
          ta?.focus();
          this.showToast('Le champ de réponse est vide.', 'warning');
          return;
        }
        if (!Auth.isLoggedIn()) {
          this.showToast('Connectez-vous pour répondre.', 'warning');
          return;
        }
        // Enregistrer la réponse en DB (localStorage)
        DB.insert(DB.C.COMMENTS, {
          publicationId: pId,
          userId:   Auth.currentUser.id,
          content,
          likes:    [],
          parentId: comId,   // ← rattachement au commentaire parent
          active:   true,
          reported: false,
        });
        // Re-rendu complet de la liste (inclut la nouvelle réponse)
        this._refreshCommentsList(pId);
        this.showToast('Réponse publiée !', 'success');
        return;
      }
    });
  },

  // ── Helper : re-rend la liste des commentaires d'une publication ──
  // Appelé après tout ajout (commentaire ou réponse) et par le sync
  // temps réel via l'événement 'storage' (autre onglet / utilisateur).
  _refreshCommentsList(pubId) {
    const list = document.getElementById('comments-list');
    if (!list) return;
    const allComments = DB.where(DB.C.COMMENTS, { publicationId: pubId, active:true });
    list.innerHTML = this.renderComments(allComments, null);
    // Mettre à jour le compteur dans le titre de la section
    const titleEl = document.getElementById('comments-title');
    if (titleEl) {
      titleEl.textContent = `💬 Commentaires (${allComments.length})`;
    }
  },

  // ── Génère l'HTML des vidéos d'une publication (sans templates imbriqués) ──
  _pubVideosHTML(pub) {
    if (!pub.videos || !pub.videos.length) return '';
    const cu     = Auth.currentUser;
    const canEdit = Auth.isLoggedIn() && (pub.userId === cu?.id || Auth.isAdmin());
    const items  = pub.videos.map((v, i) => {
      const nv = this.normalizeVideo(v);
      if (!nv || !nv.url) return '';
      const parsed = this.parseVideoUrl(nv.url);

      let playerHTML;
      playerHTML = this._videoHTML(parsed, 'Vidéo ' + (i+1) + (nv.caption ? ' : ' + this.esc(nv.caption) : ''));

      const capHTML = nv.caption
        ? '<p class="text-muted small mb-0">' + this.esc(nv.caption) + '</p>'
        : '<span></span>';

      const editHTML = canEdit
        ? '<div class="d-flex gap-1">' +
          '<button class="btn btn-sm btn-outline-secondary btn-edit-pub-video"' +
          ' data-pub-id="' + pub.id + '" data-vid-id="' + this.esc(nv.id) + '"' +
          ' aria-label="Modifier cette vidéo">✏️ Modifier</button>' +
          '<button class="btn btn-sm btn-outline-danger btn-del-pub-video"' +
          ' data-pub-id="' + pub.id + '" data-vid-id="' + this.esc(nv.id) + '"' +
          ' aria-label="Supprimer cette vidéo">🗑️ Supprimer</button>' +
          '</div>'
        : '';

      return '<div class="pub-video-item-detail" data-vid-id="' + this.esc(nv.id) + '">' +
             playerHTML +
             '<div class="d-flex justify-content-between align-items-center mt-2 flex-wrap gap-2">' +
             capHTML + editHTML +
             '</div></div>';
    }).filter(Boolean);

    if (!items.length) return '';
    return '<div class="pub-videos mb-4">' +
           '<h2 class="h5">🎬 Vidéos (' + items.length + ')</h2>' +
           '<div class="d-flex flex-column gap-3">' +
           items.join('') +
           '</div></div>';
  },

  // ── Rafraîchissement multi-onglets des compteurs j'aime ────────
  // Appelé via l'événement 'storage' quand un autre onglet modifie
  // av_publications. Re-lit le DB (localStorage) et met à jour tous
  // les boutons like visibles dans l'onglet courant.
  _refreshAllLikeCounters() {
    const uid = Auth.currentUser?.id || null;

    // Boutons sur les cartes (accueil, liste publications)
    document.querySelectorAll('.btn-like[data-pub-id]').forEach(btn => {
      const pub = DB.byId(DB.C.PUBLICATIONS, btn.dataset.pubId);
      if (!pub) return;
      const isLiked = !!(uid && (pub.likes || []).includes(uid));
      const count   = (pub.likes || []).length;
      btn.innerHTML = `❤️ ${count}`;
      btn.setAttribute('aria-pressed', isLiked.toString());
      btn.setAttribute('aria-label',
        `${count} j'aime${isLiked ? ' — vous avez aimé cette publication' : ' — cliquer pour aimer'}`);
      btn.classList.toggle('btn-outline-secondary', !isLiked);
      btn.classList.toggle('btn-danger',            isLiked);
    });

    // Bouton sur la page de détail
    document.querySelectorAll('.btn-like-detail[data-pub-id]').forEach(btn => {
      const pub = DB.byId(DB.C.PUBLICATIONS, btn.dataset.pubId);
      if (!pub) return;
      const isLiked = !!(uid && (pub.likes || []).includes(uid));
      const count   = (pub.likes || []).length;
      btn.innerHTML = isLiked ? `❤️ ${count} J'aime ✓` : `❤️ ${count} J'aime`;
      btn.setAttribute('aria-pressed', isLiked.toString());
      btn.setAttribute('aria-label',
        `${count} personnes ont aimé${isLiked ? ' — vous avez aimé cette publication' : ' — cliquer pour aimer'}.`);
      btn.classList.toggle('btn-outline-danger', !isLiked);
      btn.classList.toggle('btn-danger',          isLiked);
    });
  },

  // ── Sync temps réel de TOUS les compteurs j'aime visibles ──────
  // Appelé après chaque ajout de like pour mettre à jour toutes les
  // instances du même bouton encore présentes dans le DOM.
  _syncLikeButtons(pubId, newLikes, uid) {
    const isLiked = newLikes.includes(uid);
    // Boutons sur les cartes (accueil, liste publications)
    document.querySelectorAll(`.btn-like[data-pub-id="${pubId}"]`).forEach(btn => {
      btn.innerHTML = `❤️ ${newLikes.length}`;
      btn.setAttribute('aria-pressed', isLiked.toString());
      btn.setAttribute('aria-label', `${newLikes.length} j'aime${isLiked ? ' — vous avez aimé cette publication' : ' — cliquer pour aimer'}`);
      // Feedback visuel : rouge plein si aimé, outline sinon
      btn.classList.toggle('btn-outline-secondary', !isLiked);
      btn.classList.toggle('btn-danger',            isLiked);
    });
    // Bouton sur la page de détail
    document.querySelectorAll(`.btn-like-detail[data-pub-id="${pubId}"]`).forEach(btn => {
      btn.innerHTML = isLiked ? `❤️ ${newLikes.length} J'aime ✓` : `❤️ ${newLikes.length} J'aime`;
      btn.setAttribute('aria-pressed', isLiked.toString());
      btn.setAttribute('aria-label', `${newLikes.length} personnes ont aimé${isLiked ? ' — vous avez aimé cette publication' : ' — cliquer pour aimer'}.`);
      btn.classList.toggle('btn-outline-danger', !isLiked);
      btn.classList.toggle('btn-danger',          isLiked);
    });
  },

  renderComments(comments, parentId) {
    const roots = comments.filter(c => c.parentId === parentId);
    if (!roots.length) return parentId ? '' : '<p class="text-muted">Aucun commentaire pour l\'instant.</p>';
    return roots.map(c => {
      const user    = DB.byId(DB.C.USERS, c.userId);
      const initials = user ? (user.firstName[0]+user.lastName[0]).toUpperCase() : '?';
      const likes   = (c.likes||[]).length;
      const replies = comments.filter(r=>r.parentId===c.id);
      return `
      <div class="comment-item ${parentId ? 'comment-reply ms-4' : ''} mb-3"
           role="article" aria-label="Commentaire de ${this.esc(user?.pseudo||'Anonyme')}">
        <div class="comment-card p-3 rounded">
          <div class="comment-header d-flex align-items-center gap-2 mb-2">
            <span class="avatar-mini" aria-hidden="true">${initials}</span>
            <strong>${this.esc(user?.pseudo||'Anonyme')}</strong>
            <small class="text-muted ms-auto">${new Date(c.createdAt).toLocaleDateString('fr-FR')}</small>
          </div>
          <p class="comment-text mb-2">${this.esc(c.content)}</p>
          <div class="comment-actions d-flex gap-2">
            <button class="btn btn-sm btn-outline-secondary btn-like-comment"
                    data-com-id="${c.id}"
                    aria-label="${likes} j'aime"
                    aria-pressed="${Auth.currentUser && c.likes?.includes(Auth.currentUser.id)?'true':'false'}">
              ❤️ ${likes}
            </button>
            ${Auth.isLoggedIn() ? `
            <button class="btn btn-sm btn-outline-secondary btn-reply-comment"
                    data-com-id="${c.id}"
                    aria-label="Répondre à ce commentaire"
                    aria-expanded="false">Répondre</button>` : ''}
          </div>
          <div class="reply-form-container" id="reply-${c.id}" hidden></div>
        </div>
        ${replies.length ? `<div class="replies">${this.renderComments(comments, c.id)}</div>` : ''}
      </div>`;
    }).join('');
  },

  // ── PAGE : Hôtels ────────────────────────────────────────────
  renderHotels(el) {
    const cities = [...new Set(DB.get(DB.C.HOTELS).map(h=>h.city))].sort();
    el.innerHTML = `
    <div class="container py-5">
      <div class="page-header mb-4">
        <h1 class="page-title"><span aria-hidden="true">🏨</span> Hôtels accessibles</h1>
        <p class="page-subtitle">Trouvez des hôtels vraiment adaptés à votre handicap, vérifiés par notre communauté.</p>
      </div>

      <!-- Filtres -->
      <div class="filters-bar card p-3 mb-4" role="search" aria-label="Filtres des hôtels">
        <div class="row g-3 align-items-end">
          <div class="col-md-3">
            <label for="hotel-search" class="form-label">Rechercher</label>
            <input type="search" id="hotel-search" class="form-control" placeholder="Nom, ville…">
          </div>
          <div class="col-md-2">
            <label for="hotel-city" class="form-label">Ville</label>
            <select id="hotel-city" class="form-select">
              <option value="">Toutes les villes</option>
              ${cities.map(c=>`<option value="${c}">${c}</option>`).join('')}
            </select>
          </div>
          <div class="col-md-3">
            <label for="hotel-handicap" class="form-label">Type de handicap</label>
            <select id="hotel-handicap" class="form-select">
              <option value="">Tous les handicaps</option>
              ${Object.entries(this.HANDICAP_LABELS).map(([k,v])=>`<option value="${k}">${v.icon} ${v.label}</option>`).join('')}
            </select>
          </div>
          <div class="col-md-2">
            <label for="hotel-stars" class="form-label">Note min.</label>
            <select id="hotel-stars" class="form-select">
              <option value="0">Toutes</option>
              <option value="4">4+ ⭐</option>
              <option value="5">5 ⭐ seulement</option>
            </select>
          </div>
          <div class="col-md-2">
            <button class="btn btn-outline-secondary w-100" id="btn-reset-hotels">Réinitialiser</button>
          </div>
        </div>
      </div>

      <!-- Résultats -->
      <div id="hotels-list" class="row g-4" aria-live="polite" aria-label="Liste des hôtels accessibles">
        ${this.renderHotelCards()}
      </div>
    </div>`;

    ['hotel-search','hotel-city','hotel-handicap','hotel-stars'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', () => this.filterHotels());
    });
    document.getElementById('btn-reset-hotels')?.addEventListener('click', () => {
      ['hotel-search','hotel-city','hotel-handicap','hotel-stars'].forEach(id => {
        const el2 = document.getElementById(id);
        if (el2) el2.value = el2.tagName==='SELECT'?'':'';
      });
      this.filterHotels();
    });
  },

  renderHotelCards(hotels = null) {
    const all = hotels || DB.get(DB.C.HOTELS).filter(h=>h.active);
    if (!all.length) return `<div class="col-12"><div class="alert alert-info">Aucun hôtel trouvé.</div></div>`;
    return all.map(h => `<div class="col-md-6 col-lg-4">${this.hotelCard(h)}</div>`).join('');
  },

  filterHotels() {
    const q        = document.getElementById('hotel-search')?.value.toLowerCase().trim() || '';
    const city     = document.getElementById('hotel-city')?.value || '';
    const handicap = document.getElementById('hotel-handicap')?.value || '';
    const score    = parseInt(document.getElementById('hotel-stars')?.value || '0');
    const all      = DB.get(DB.C.HOTELS).filter(h=>h.active);
    const filtered = all.filter(h => {
      const matchQ = !q || [h.name,h.city,h.description].join(' ').toLowerCase().includes(q);
      const matchCity = !city || h.city === city;
      const matchH = !handicap || (h.handicapTypes||[]).includes(handicap);
      const matchS = h.accessibilityScore >= score;
      return matchQ && matchCity && matchH && matchS;
    });
    const list = document.getElementById('hotels-list');
    if (list) list.innerHTML = this.renderHotelCards(filtered);
  },

  hotelCard(hotel) {
    const stars     = '⭐'.repeat(hotel.stars);
    const accStars  = '♿'.repeat(hotel.accessibilityScore);
    const topAm     = Object.entries(hotel.amenities||{}).filter(([,v])=>v).slice(0,4);
    return `
    <article class="hotel-card card h-100" aria-label="Hôtel : ${this.esc(hotel.name)}">
      ${hotel.image
        ? `<img src="${hotel.image}" alt="${this.esc(hotel.name)}" class="card-img-top" style="height:160px;object-fit:cover" loading="lazy">`
        : `<div aria-hidden="true" style="height:80px;background:linear-gradient(135deg,rgba(15,118,110,.15),var(--bg-muted,#1e293b));display:flex;align-items:center;justify-content:center;font-size:2.5rem">🏨</div>`}
      <div class="card-body d-flex flex-column gap-2">
        <div class="d-flex justify-content-between align-items-start">
          <div>
            <h3 class="hotel-name h5 mb-1">
              <a href="#hotel/${hotel.id}" class="stretched-link text-decoration-none">
                ${this.esc(hotel.name)}
              </a>
            </h3>
            <p class="text-muted small mb-1">📍 ${this.esc(hotel.city)}</p>
          </div>
          <span class="price-badge">${hotel.price}</span>
        </div>
        <div class="d-flex gap-2 align-items-center">
          <span aria-label="${hotel.stars} étoiles">${stars}</span>
          <span class="vr" aria-hidden="true"></span>
          <span class="text-success" aria-label="Accessibilité ${hotel.accessibilityScore}/5">${accStars}</span>
        </div>
        <p class="hotel-desc small text-muted">${this.esc(hotel.description).substr(0,100)}…</p>
        <!-- Tags handicap -->
        <div class="d-flex flex-wrap gap-1">
          ${(hotel.handicapTypes||[]).map(h2 => {
            const hInfo = this.HANDICAP_LABELS[h2];
            return hInfo ? `<span class="badge bg-info-subtle text-info-emphasis">${hInfo.icon} ${hInfo.label}</span>` : '';
          }).join('')}
        </div>
        <!-- Aménagements clés -->
        <div class="amenities-mini d-flex flex-wrap gap-1 mt-auto">
          ${topAm.map(([k]) => {
            const a = this.AMENITY_LABELS[k];
            return a ? `<span class="amenity-tag" title="${a.label}" aria-label="${a.label}">${a.icon}</span>` : '';
          }).join('')}
        </div>
      </div>
    </article>`;
  },

  // ── Détail Hôtel ─────────────────────────────────────────────
  renderHotelDetail(el, hotelId) {
    const h = DB.byId(DB.C.HOTELS, hotelId);
    if (!h || !h.active) { this.render404(el); return; }
    const stars    = '⭐'.repeat(h.stars);
    const accStars = '⭐'.repeat(h.accessibilityScore) + '☆'.repeat(5-h.accessibilityScore);
    el.innerHTML = `
    <div class="container py-5" style="max-width:860px">
      <nav aria-label="Fil d'Ariane">
        <ol class="breadcrumb">
          <li class="breadcrumb-item"><a href="#home">Accueil</a></li>
          <li class="breadcrumb-item"><a href="#hotels">Hôtels</a></li>
          <li class="breadcrumb-item active" aria-current="page">${this.esc(h.name)}</li>
        </ol>
      </nav>
      <article aria-labelledby="hotel-detail-title">
        ${h.image
          ? `<img src="${h.image}" id="hotel-detail-banner" alt="${this.esc(h.name)}" class="w-100 rounded mb-4" style="max-height:340px;object-fit:cover" loading="lazy">`
          : `<div id="hotel-detail-banner" aria-hidden="true" class="w-100 rounded mb-4 d-flex align-items-center justify-content:center" style="height:160px;background:linear-gradient(135deg,rgba(15,118,110,.18),var(--bg-muted,#1e293b));display:flex;align-items:center;justify-content:center;font-size:4rem">🏨</div>`}
        <h1 id="hotel-detail-title" class="mb-1">${this.esc(h.name)}</h1>
        <div class="d-flex flex-wrap gap-3 mb-3">
          <span aria-label="${h.stars} étoiles hôtel">${stars}</span>
          <span class="text-success" aria-label="Accessibilité ${h.accessibilityScore}/5">${accStars}</span>
          <span class="price-badge">${h.price}</span>
        </div>
        <p class="text-muted">📍 ${this.esc(h.address)}</p>
        <p class="lead mt-3">${this.esc(h.description)}</p>

        <!-- Types de handicap pris en charge -->
        <h2 class="h4 mt-4 mb-3">Handicaps pris en charge</h2>
        <div class="d-flex flex-wrap gap-2 mb-4">
          ${(h.handicapTypes||[]).map(ht => {
            const info = this.HANDICAP_LABELS[ht];
            return info ? `<span class="badge bg-primary fs-6 p-2">${info.icon} ${info.label}</span>` : '';
          }).join('')}
        </div>

        <!-- Équipements -->
        <h2 class="h4 mt-4 mb-3">Équipements accessibilité</h2>
        <div class="row g-3">
          ${Object.entries(h.amenities||{}).map(([k,v]) => {
            const a = this.AMENITY_LABELS[k];
            return a ? `
            <div class="col-6 col-md-4">
              <div class="amenity-item d-flex align-items-center gap-2 p-2 rounded ${v?'amenity-ok':'amenity-no'}">
                <span aria-hidden="true" class="fs-5">${a.icon}</span>
                <span>${a.label}</span>
                <span class="ms-auto" aria-hidden="true">${v ? '✅' : '❌'}</span>
                <span class="visually-hidden">${v ? 'disponible' : 'non disponible'}</span>
              </div>
            </div>` : '';
          }).join('')}
        </div>

        <!-- Contact -->
        <h2 class="h4 mt-4 mb-3">Contact</h2>
        <p>📞 ${h.phone ? `<a href="tel:${h.phone}">${this.esc(h.phone)}</a>` : 'Non renseigné'}</p>
        ${h.website && h.website !== '#' ? `<p>🌐 <a href="${h.website}" target="_blank" rel="noopener noreferrer" aria-label="Site web de ${this.esc(h.name)} (nouvelle fenêtre)">Visiter le site web</a></p>` : ''}

        <!-- Gestion photo hôtel (utilisateurs connectés & admins) -->
        ${Auth.isLoggedIn() ? `
        <div class="mt-5 p-4 rounded" style="background:var(--bg-muted,#1e293b);border:1px dashed var(--border-color,#334)" aria-label="Gestion de la photo de l'hôtel">
          <h2 class="h5 mb-3">📸 Photo de l'hôtel</h2>
          <div class="d-flex align-items-start gap-3 flex-wrap">
            <div id="hd-img-preview" style="width:120px;height:90px;border-radius:8px;overflow:hidden;background:var(--bg-card,#0f172a);display:flex;align-items:center;justify-content:center;font-size:2.5rem;flex-shrink:0">
              ${h.image ? `<img src="${h.image}" alt="Photo actuelle" style="width:100%;height:100%;object-fit:cover">` : '🏨'}
            </div>
            <div class="flex-fill">
              <label for="hd-img-input" class="form-label fw-semibold">Ajouter / remplacer la photo</label>
              <input type="file" id="hd-img-input" class="form-control form-control-sm mb-2"
                     accept="image/jpeg,image/png,image/webp" aria-describedby="hd-img-hint">
              <p class="text-muted small mb-2" id="hd-img-hint">Formats acceptés : JPG, PNG, WebP — max 2 Mo</p>
              <div class="d-flex gap-2 flex-wrap">
                <button type="button" class="btn btn-sm btn-primary" id="hd-img-save" disabled aria-label="Enregistrer la nouvelle photo">💾 Enregistrer</button>
                ${h.image ? `<button type="button" class="btn btn-sm btn-outline-danger" id="hd-img-delete" aria-label="Supprimer la photo de cet hôtel">🗑️ Supprimer la photo</button>` : ''}
              </div>
            </div>
          </div>
        </div>` : ''}

        <a href="#hotels" class="btn btn-outline-secondary mt-4">← Retour aux hôtels</a>
      </article>
    </div>`;

    // ── Gestion photo hôtel côté utilisateur / admin ──────────
    if (Auth.isLoggedIn()) {
      let newHotelImg = '';
      document.getElementById('hd-img-input')?.addEventListener('change', function() {
        const file = this.files[0];
        if (!file) return;
        if (file.size > 2 * 1024 * 1024) { App.showToast('Image trop lourde (max 2 Mo).', 'error'); this.value = ''; return; }
        const reader = new FileReader();
        reader.onload = ev => {
          newHotelImg = ev.target.result;
          const prev = document.getElementById('hd-img-preview');
          if (prev) prev.innerHTML = `<img src="${newHotelImg}" alt="Aperçu" style="width:100%;height:100%;object-fit:cover">`;
          const saveBtn = document.getElementById('hd-img-save');
          if (saveBtn) saveBtn.disabled = false;
        };
        reader.readAsDataURL(file);
      });
      document.getElementById('hd-img-save')?.addEventListener('click', () => {
        if (!newHotelImg) return;
        DB.update(DB.C.HOTELS, hotelId, { image: newHotelImg });
        App.showToast('Photo enregistrée avec succès !', 'success');
        this.renderHotelDetail(el, hotelId);
      });
      document.getElementById('hd-img-delete')?.addEventListener('click', () => {
        App.showConfirm('Supprimer la photo ?', 'La photo de l\'hôtel sera définitivement supprimée.', () => {
          DB.update(DB.C.HOTELS, hotelId, { image: null });
          App.showToast('Photo supprimée.', 'success');
          this.renderHotelDetail(el, hotelId);
        });
      });
    }
  },

  // ── PAGE : Vidéos ────────────────────────────────────────────
  renderVideos(el) {
    // ── Collecter toutes les vidéos : autonomes + celles des publications ──
    const standaloneVids = DB.get(DB.C.VIDEOS).filter(v => v.active);
    const pubVidsRaw     = [];
    DB.get(DB.C.PUBLICATIONS).filter(p => p.active && p.videos?.length).forEach(p => {
      (p.videos||[]).forEach(v => {
        const nv = this.normalizeVideo(v);
        if (nv && nv.url) pubVidsRaw.push({ ...nv, pubId: p.id, pubTitle: p.title, userId: p.userId });
      });
    });

    const cu = Auth.currentUser;
    const isLogged = Auth.isLoggedIn();

    // ── Génère une carte vidéo ──────────────────────────────────
    const makeCard = (vid, source) => {
      // source = 'standalone' | 'pub'
      const parsed    = this.parseVideoUrl(vid.url);
      const canEdit   = isLogged && (vid.userId === cu?.id || Auth.isAdmin());
      const userLabel = source === 'standalone'
        ? this.esc(vid.userPseudo||'?')
        : (DB.byId(DB.C.USERS, vid.userId)?.pseudo||'?');
      const title     = source === 'standalone' ? vid.title : vid.pubTitle;

      const playerHTML = this._videoHTML(parsed, vid.caption||title);

      const sourceTag = source === 'pub'
        ? `<a href="#pub/${vid.pubId}" class="badge bg-info text-dark text-decoration-none small">
             📝 ${this.esc((title||'').substring(0,30))}${title&&title.length>30?'…':''}
           </a>`
        : `<span class="badge bg-secondary small">Vidéo autonome</span>`;

      const editBtns = canEdit ? `
        <div class="d-flex gap-1 mt-2">
          <button class="btn btn-sm btn-outline-secondary btn-vid-edit"
                  data-source="${source}"
                  data-vid-id="${this.esc(vid.id)}"
                  data-pub-id="${source==='pub'?vid.pubId:''}"
                  aria-label="Modifier cette vidéo">✏️ Modifier</button>
          <button class="btn btn-sm btn-outline-danger btn-vid-delete"
                  data-source="${source}"
                  data-vid-id="${this.esc(vid.id)}"
                  data-pub-id="${source==='pub'?vid.pubId:''}"
                  aria-label="Supprimer cette vidéo">🗑️ Supprimer</button>
        </div>` : '';

      return `<div class="col-md-6 col-xl-4">
        <article class="video-card card h-100">
          <div class="card-body">
            <h3 class="h6 mb-2">${this.esc(title||'Vidéo sans titre')}</h3>
            <div class="mb-2">${playerHTML}</div>
            ${vid.caption ? `<p class="text-muted small mb-2">${this.esc(vid.caption)}</p>` : ''}
            <div class="d-flex justify-content-between align-items-center flex-wrap gap-1 mt-auto">
              <small class="text-muted">👤 ${this.esc(userLabel)}</small>
              ${sourceTag}
            </div>
            ${editBtns}
          </div>
        </article>
      </div>`;
    };

    const allCards = [
      ...standaloneVids.map(v => makeCard(v, 'standalone')),
      ...pubVidsRaw.map(v => makeCard(v, 'pub')),
    ];

    el.innerHTML = `
    <div class="container py-5">
      <div class="page-header d-flex justify-content-between align-items-start flex-wrap gap-3 mb-4">
        <div>
          <h1 class="page-title"><span aria-hidden="true">🎬</span> Vidéos accessibles</h1>
          <p class="page-subtitle">Découvrez les aménagements réels en vidéo, partagés par la communauté.</p>
        </div>
        ${isLogged ? `
        <button class="btn btn-accent" id="btn-add-video" aria-label="Ajouter une nouvelle vidéo">
          + Ajouter une vidéo
        </button>` : `<a href="#register" class="btn btn-accent">S'inscrire pour partager</a>`}
      </div>

      ${allCards.length > 0
        ? `<div class="row g-4" id="videos-grid">${allCards.join('')}</div>`
        : `<div class="empty-state text-center py-5">
             <div class="empty-icon" aria-hidden="true">🎬</div>
             <h2 class="h4 mt-3">Aucune vidéo pour l'instant</h2>
             <p class="text-muted">Soyez le premier à partager une vidéo d'un lieu accessible !</p>
             ${isLogged ? `<button class="btn btn-accent mt-2" id="btn-add-video">Ajouter une vidéo</button>` : ''}
           </div>`}
    </div>`;

    // ── Bouton Ajouter ──────────────────────────────────────────
    el.querySelectorAll('#btn-add-video').forEach(btn => {
      btn.addEventListener('click', () => this.showStandaloneVideoForm(el));
    });

    // ── Bouton Modifier ─────────────────────────────────────────
    el.querySelectorAll('.btn-vid-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.source === 'standalone') {
          const vid = DB.byId(DB.C.VIDEOS, btn.dataset.vidId);
          if (vid) this.showStandaloneVideoForm(el, vid);
        } else {
          // Vidéo liée à une publication → éditer via pub
          const pub = DB.byId(DB.C.PUBLICATIONS, btn.dataset.pubId);
          if (!pub) return;
          const vids = (pub.videos||[]).map(v => this.normalizeVideo(v)).filter(Boolean);
          const vid  = vids.find(v => v.id === btn.dataset.vidId);
          if (!vid) return;
          this.showPubVideoEditModal(el, pub, vid);
        }
      });
    });

    // ── Bouton Supprimer ────────────────────────────────────────
    el.querySelectorAll('.btn-vid-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        this.showConfirm('Supprimer cette vidéo ?','Cette action est irréversible.', () => {
          if (btn.dataset.source === 'standalone') {
            DB.delete(DB.C.VIDEOS, btn.dataset.vidId);
          } else {
            const pub = DB.byId(DB.C.PUBLICATIONS, btn.dataset.pubId);
            if (!pub) return;
            const vids = (pub.videos||[]).map(v => this.normalizeVideo(v)).filter(v => v && v.id !== btn.dataset.vidId);
            DB.update(DB.C.PUBLICATIONS, btn.dataset.pubId, { videos: vids });
          }
          this.showToast('Vidéo supprimée.','success');
          this.renderVideos(el);
        });
      });
    });
  },

  // ── Formulaire : vidéo autonome (ajout / modification) ─────────
  showStandaloneVideoForm(el, existing = null) {
    const isEdit = !!existing;
    const v = existing || {};
    this.showModal(isEdit ? 'Modifier la vidéo' : 'Ajouter une vidéo', `
      <form id="form-standalone-video" novalidate>
        <div class="mb-3">
          <label for="sv-title" class="form-label">Titre <span class="text-danger">*</span></label>
          <input type="text" id="sv-title" class="form-control" required
                 value="${this.esc(v.title||'')}" placeholder="Titre de la vidéo" maxlength="100">
        </div>
        <div class="mb-3">
          <label for="sv-url" class="form-label">URL de la vidéo <span class="text-danger">*</span></label>
          <input type="url" id="sv-url" class="form-control" required
                 value="${this.esc(v.url||'')}" placeholder="https://www.youtube.com/watch?v=…">
          <div class="form-text">YouTube, Vimeo ou lien direct .mp4 acceptés.</div>
          <div id="sv-preview" class="mt-2" style="display:none"></div>
        </div>
        <div class="mb-3">
          <label for="sv-caption" class="form-label">Description</label>
          <textarea id="sv-caption" class="form-control" rows="2"
                    placeholder="Décrivez ce que montre la vidéo…" maxlength="300">${this.esc(v.caption||'')}</textarea>
        </div>
        <div id="sv-error" class="alert alert-danger d-none" role="alert"></div>
        <div class="d-flex gap-2 justify-content-end mt-3">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
          <button type="submit" class="btn btn-accent">${isEdit ? 'Enregistrer' : 'Publier'}</button>
        </div>
      </form>`);

    // Aperçu URL
    document.getElementById('sv-url')?.addEventListener('input', function() {
      const url = this.value.trim();
      const wrap = document.getElementById('sv-preview');
      if (!wrap || !url) { if(wrap) wrap.style.display='none'; return; }
      const parsed = App.parseVideoUrl(url);
      wrap.style.display = '';
      wrap.innerHTML = parsed.type === 'unknown' ? '' : App._videoHTML(parsed, url, '40%');
    });

    document.getElementById('form-standalone-video')?.addEventListener('submit', e => {
      e.preventDefault();
      const errEl   = document.getElementById('sv-error');
      const title   = document.getElementById('sv-title')?.value.trim();
      const url     = document.getElementById('sv-url')?.value.trim();
      const caption = document.getElementById('sv-caption')?.value.trim()||'';

      if (!title) { errEl.textContent='Le titre est requis.'; errEl.classList.remove('d-none'); return; }
      if (!url)   { errEl.textContent="L'URL est requise.";  errEl.classList.remove('d-none'); return; }

      const cu2 = Auth.currentUser;
      if (isEdit) {
        DB.update(DB.C.VIDEOS, existing.id, { title, url, caption, updatedAt: new Date().toISOString() });
        this.showToast('Vidéo modifiée !','success');
      } else {
        DB.insert(DB.C.VIDEOS, {
          userId: cu2.id, userPseudo: cu2.pseudo,
          title, url, caption, active: true,
        });
        this.showToast('Vidéo ajoutée !','success');
      }
      this.closeModal();
      this.renderVideos(el);
    });
  },

  // ── Modal modifier une vidéo liée à une publication ────────────
  showPubVideoEditModal(el, pub, vid) {
    this.showModal('Modifier la vidéo', `
      <form id="form-pub-video-edit" novalidate>
        <div class="mb-3">
          <label for="pve-url" class="form-label">URL de la vidéo <span class="text-danger">*</span></label>
          <input type="url" id="pve-url" class="form-control" required
                 value="${this.esc(vid.url)}" placeholder="YouTube, Vimeo, .mp4…">
          <div id="pve-preview" class="mt-2" style="display:none"></div>
        </div>
        <div class="mb-3">
          <label for="pve-caption" class="form-label">Légende</label>
          <input type="text" id="pve-caption" class="form-control"
                 value="${this.esc(vid.caption||'')}" placeholder="Légende…" maxlength="100">
        </div>
        <div id="pve-error" class="alert alert-danger d-none" role="alert"></div>
        <div class="d-flex gap-2 justify-content-end mt-3">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
          <button type="submit" class="btn btn-accent">Enregistrer</button>
        </div>
      </form>`);

    document.getElementById('pve-url')?.addEventListener('input', function() {
      const url = this.value.trim();
      const wrap = document.getElementById('pve-preview');
      if (!wrap || !url) { if(wrap) wrap.style.display='none'; return; }
      const parsed = App.parseVideoUrl(url);
      wrap.style.display = '';
      wrap.innerHTML = parsed.type === 'unknown' ? '' : App._videoHTML(parsed, url, '40%');
    });

    document.getElementById('form-pub-video-edit')?.addEventListener('submit', e => {
      e.preventDefault();
      const errEl = document.getElementById('pve-error');
      const url   = document.getElementById('pve-url')?.value.trim();
      const cap   = document.getElementById('pve-caption')?.value.trim()||'';
      if (!url) { errEl.textContent="L'URL est requise."; errEl.classList.remove('d-none'); return; }

      const pub2 = DB.byId(DB.C.PUBLICATIONS, pub.id);
      const vids = (pub2.videos||[]).map(v => this.normalizeVideo(v)).filter(Boolean);
      const idx  = vids.findIndex(v => v.id === vid.id);
      if (idx > -1) vids[idx] = { id: vid.id, url, caption: cap };
      DB.update(DB.C.PUBLICATIONS, pub.id, { videos: vids });
      this.showToast('Vidéo modifiée !','success');
      this.closeModal();
      this.renderVideos(el);
    });
  },



  // ── PAGE : Communauté ─────────────────────────────────────────
  renderCommunity(el) {
    el.innerHTML = `
    <div class="container py-5">
      <div class="page-header mb-4">
        <h1 class="page-title"><span aria-hidden="true">💬</span> Communauté</h1>
        <p class="page-subtitle">Échangez, posez vos questions et entraidez-vous !</p>
      </div>

      <!-- Onglets -->
      <ul class="nav nav-tabs mb-4" role="tablist" aria-label="Sections de la communauté">
        <li class="nav-item" role="presentation">
          <button class="nav-link active" id="tab-faq-btn"
                  data-bs-toggle="tab" data-bs-target="#tab-faq"
                  type="button" role="tab" aria-controls="tab-faq" aria-selected="true">
            ❓ FAQ
          </button>
        </li>
        <li class="nav-item" role="presentation">
          <button class="nav-link" id="tab-qa-btn"
                  data-bs-toggle="tab" data-bs-target="#tab-qa"
                  type="button" role="tab" aria-controls="tab-qa" aria-selected="false">
            ✉️ Questions & Réponses
          </button>
        </li>
      </ul>

      <div class="tab-content" id="communityTabs">
        <!-- FAQ -->
        <div class="tab-pane fade show active" id="tab-faq" role="tabpanel" aria-labelledby="tab-faq-btn">
          ${this.renderFAQ()}
        </div>
        <!-- Q&A -->
        <div class="tab-pane fade" id="tab-qa" role="tabpanel" aria-labelledby="tab-qa-btn">
          ${this.renderQA()}
        </div>
      </div>
    </div>`;

    // Liaison formulaire Q&A
    document.getElementById('form-qa')?.addEventListener('submit', e => {
      e.preventDefault();
      if (!Auth.isLoggedIn()) { this.showToast('Connectez-vous d\'abord.','warning'); return; }
      const subject = document.getElementById('qa-subject').value.trim();
      const content = document.getElementById('qa-content').value.trim();
      if (!subject || !content) { this.showToast('Remplissez tous les champs.','error'); return; }
      DB.insert(DB.C.MESSAGES, {
        userId: Auth.currentUser.id,
        subject, content,
        response: null, status:'pending', archived:false,
      });
      e.target.reset();
      this.showToast('Question envoyée ! L\'équipe répondra rapidement.','success');
      // Recharger la section
      const qaDiv = document.getElementById('qa-my-messages');
      if (qaDiv) qaDiv.innerHTML = this.renderMyMessages();
    });
  },

  renderFAQ() {
    const faq = DB.get(DB.C.FAQ).filter(f=>f.active);
    return `
    <div class="faq-container" role="region" aria-label="Foire aux questions">
      <div class="accordion" id="accordionFAQ">
        ${faq.map((f,i) => `
        <div class="accordion-item">
          <h2 class="accordion-header">
            <button class="accordion-button ${i>0?'collapsed':''}"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target="#faq-${f.id}"
                    aria-expanded="${i===0?'true':'false'}"
                    aria-controls="faq-${f.id}">
              ${this.esc(f.question)}
            </button>
          </h2>
          <div id="faq-${f.id}" class="accordion-collapse collapse ${i===0?'show':''}"
               data-bs-parent="#accordionFAQ">
            <div class="accordion-body">
              ${this.esc(f.answer)}
            </div>
          </div>
        </div>`).join('')}
      </div>
    </div>`;
  },

  renderQA() {
    const myMessages = Auth.isLoggedIn()
      ? DB.where(DB.C.MESSAGES, { userId: Auth.currentUser.id }).filter(m=>!m.archived)
      : [];
    return `
    <div class="row g-4">
      <div class="col-md-6">
        <div class="card">
          <div class="card-body">
            <h2 class="h5 card-title">✉️ Poser une question</h2>
            ${Auth.isLoggedIn() ? `
            <form id="form-qa" novalidate aria-label="Envoyer une question à l'administration">
              <div class="mb-3">
                <label for="qa-subject" class="form-label">Sujet <span class="text-danger" aria-hidden="true">*</span></label>
                <input type="text" id="qa-subject" class="form-control" required
                       placeholder="Résumez votre question en quelques mots"
                       aria-required="true">
              </div>
              <div class="mb-3">
                <label for="qa-content" class="form-label">Message <span class="text-danger" aria-hidden="true">*</span></label>
                <textarea id="qa-content" class="form-control" rows="4" required
                          placeholder="Décrivez votre question en détail…"
                          aria-required="true"></textarea>
              </div>
              <button type="submit" class="btn btn-accent">Envoyer la question</button>
            </form>` : `
            <p><a href="#login">Connectez-vous</a> pour poser une question.</p>`}
          </div>
        </div>
      </div>

      <div class="col-md-6">
        <div class="card">
          <div class="card-body">
            <h2 class="h5 card-title">📩 Mes questions</h2>
            <div id="qa-my-messages" aria-live="polite">
              ${this.renderMyMessages()}
            </div>
          </div>
        </div>
      </div>
    </div>`;
  },

  renderMyMessages() {
    if (!Auth.isLoggedIn()) return '<p class="text-muted">Connectez-vous pour voir vos messages.</p>';
    const msgs = DB.where(DB.C.MESSAGES, { userId: Auth.currentUser.id }).filter(m=>!m.archived);
    if (!msgs.length) return '<p class="text-muted">Aucune question envoyée pour l\'instant.</p>';
    return msgs.map(m => `
    <div class="message-item mb-3 p-3 rounded border">
      <div class="d-flex justify-content-between mb-1">
        <strong>${this.esc(m.subject)}</strong>
        <span class="badge ${m.status==='responded'?'bg-success':'bg-warning text-dark'}">
          ${m.status==='responded' ? '✅ Répondu' : '⏳ En attente'}
        </span>
      </div>
      <p class="small text-muted mb-2">${this.esc(m.content)}</p>
      ${m.response ? `
      <div class="response-box p-2 bg-success-subtle rounded mt-2">
        <strong>💬 Réponse :</strong>
        <p class="mb-0 small">${this.esc(m.response)}</p>
      </div>` : ''}
      <small class="text-muted">${new Date(m.createdAt).toLocaleDateString('fr-FR')}</small>
    </div>`).join('');
  },

  // ── PAGE : Profil ─────────────────────────────────────────────
  renderProfile(el) {
    const u = Auth.currentUser;
    const initials = (u.firstName[0]+u.lastName[0]).toUpperCase();
    const myPubs   = DB.where(DB.C.PUBLICATIONS, { userId:u.id, active:true });
    const myComments = DB.where(DB.C.COMMENTS, { userId:u.id, active:true });
    el.innerHTML = `
    <div class="container py-5">
      <h1 class="page-title mb-4"><span aria-hidden="true">👤</span> Mon profil</h1>
      <div class="row g-4">
        <!-- Carte profil -->
        <div class="col-md-4">
          <div class="card profile-card text-center p-4">
            <div class="avatar-xl mx-auto mb-3" aria-hidden="true">${initials}</div>
            <h2 class="h4 mb-1">${this.esc(u.firstName)} ${this.esc(u.lastName)}</h2>
            <p class="text-muted mb-1">@${this.esc(u.pseudo)}</p>
            <p class="small text-muted">${this.esc(u.email)}</p>
            <span class="badge ${u.role==='admin'?'bg-danger':u.role==='subadmin'?'bg-warning text-dark':'bg-primary'} mb-2">
              ${u.role==='admin'?'Administrateur':u.role==='subadmin'?'Modérateur':'Membre'}
            </span>
            ${u.bio ? `<p class="mt-2 text-muted fst-italic small">"${this.esc(u.bio)}"</p>` : ''}
            <p class="small text-muted mt-2">Membre depuis ${new Date(u.createdAt).toLocaleDateString('fr-FR')}</p>
            <div class="d-grid gap-2 mt-3">
              <button class="btn btn-outline-primary btn-sm" id="btn-edit-profile">✏️ Modifier le profil</button>
              <button class="btn btn-outline-secondary btn-sm" id="btn-change-pwd">🔒 Changer le mot de passe</button>
            </div>
          </div>
        </div>

        <!-- Statistiques et publications -->
        <div class="col-md-8">
          <!-- Stats -->
          <div class="row g-3 mb-4">
            <div class="col-4"><div class="stat-mini text-center p-3 card">
              <div class="stat-value">${myPubs.length}</div>
              <div class="stat-label small">Publications</div>
            </div></div>
            <div class="col-4"><div class="stat-mini text-center p-3 card">
              <div class="stat-value">${myComments.length}</div>
              <div class="stat-label small">Commentaires</div>
            </div></div>
            <div class="col-4"><div class="stat-mini text-center p-3 card">
              <div class="stat-value">${myPubs.reduce((s,p)=>(s+(p.likes?.length||0)),0)}</div>
              <div class="stat-label small">J'aime reçus</div>
            </div></div>
          </div>

          <!-- Mes publications -->
          <h2 class="h5 mb-3">📝 Mes publications</h2>
          ${myPubs.length > 0 ? `
          <div class="row g-3">
            ${myPubs.map(p => `
            <div class="col-12">
              <div class="card p-3 d-flex flex-row gap-3 align-items-start">
                <div class="flex-grow-1">
                  <h3 class="h6 mb-1"><a href="#pub/${p.id}" class="text-decoration-none">${this.esc(p.title)}</a></h3>
                  <small class="text-muted">${new Date(p.createdAt).toLocaleDateString('fr-FR')}</small>
                </div>
                <div class="d-flex gap-1">
                  <button class="btn btn-sm btn-outline-secondary" onclick="App.showPublicationForm(DB.byId(DB.C.PUBLICATIONS,'${p.id}'))">✏️</button>
                  <button class="btn btn-sm btn-outline-danger" onclick="App.deletePub('${p.id}')">🗑️</button>
                </div>
              </div>
            </div>`).join('')}
          </div>` : '<p class="text-muted">Aucune publication pour l\'instant.</p>'}
        </div>
      </div>
    </div>`;

    document.getElementById('btn-edit-profile')?.addEventListener('click', () => {
      this.showEditProfile();
    });
    document.getElementById('btn-change-pwd')?.addEventListener('click', () => {
      this.showChangePwd();
    });
  },

  deletePub(pubId) {
    this.showConfirm('Supprimer cette publication ?', 'Cette action est irréversible.', () => {
      DB.update(DB.C.PUBLICATIONS, pubId, { active:false });
      this.showToast('Publication supprimée.','success');
      this.renderProfile(document.getElementById('main-content'));
    });
  },

  showEditProfile() {
    const u = Auth.currentUser;
    this.showModal('Modifier mon profil', `
    <form id="form-edit-profile" novalidate>
      <div class="row g-3">
        <div class="col-md-6">
          <label for="ep-firstname" class="form-label">Prénom</label>
          <input type="text" id="ep-firstname" class="form-control" value="${this.esc(u.firstName)}">
        </div>
        <div class="col-md-6">
          <label for="ep-lastname" class="form-label">Nom</label>
          <input type="text" id="ep-lastname" class="form-control" value="${this.esc(u.lastName)}">
        </div>
        <div class="col-12">
          <label for="ep-bio" class="form-label">Bio</label>
          <textarea id="ep-bio" class="form-control" rows="3"
                    placeholder="Parlez-vous de vous, de votre handicap, de vos voyages…">${this.esc(u.bio||'')}</textarea>
        </div>
      </div>
      <div id="ep-error" class="alert alert-danger d-none mt-3" role="alert"></div>
      <div class="d-flex gap-2 justify-content-end mt-3">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
        <button type="submit" class="btn btn-accent">Enregistrer</button>
      </div>
    </form>`);

    document.getElementById('form-edit-profile')?.addEventListener('submit', e => {
      e.preventDefault();
      const result = Auth.updateProfile(u.id, {
        firstName: document.getElementById('ep-firstname').value.trim(),
        lastName:  document.getElementById('ep-lastname').value.trim(),
        bio:       document.getElementById('ep-bio').value.trim(),
      });
      if (result.ok) {
        this.closeModal();
        this.buildNavbar();
        this.showToast('Profil mis à jour !','success');
        this.renderProfile(document.getElementById('main-content'));
      } else {
        document.getElementById('ep-error').textContent = result.error;
        document.getElementById('ep-error').classList.remove('d-none');
      }
    });
  },

  showChangePwd() {
    this.showModal('Changer le mot de passe', `
    <form id="form-pwd" novalidate>
      <div class="mb-3">
        <label for="old-pwd" class="form-label">Mot de passe actuel</label>
        <input type="password" id="old-pwd" class="form-control" autocomplete="current-password">
      </div>
      <div class="mb-3">
        <label for="new-pwd" class="form-label">Nouveau mot de passe</label>
        <input type="password" id="new-pwd" class="form-control" autocomplete="new-password">
      </div>
      <div class="mb-3">
        <label for="confirm-pwd" class="form-label">Confirmer le nouveau mot de passe</label>
        <input type="password" id="confirm-pwd" class="form-control" autocomplete="new-password">
      </div>
      <div id="pwd-error" class="alert alert-danger d-none" role="alert"></div>
      <div class="d-flex gap-2 justify-content-end mt-3">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
        <button type="submit" class="btn btn-accent">Changer</button>
      </div>
    </form>`);

    document.getElementById('form-pwd')?.addEventListener('submit', e => {
      e.preventDefault();
      const old = document.getElementById('old-pwd').value;
      const nw  = document.getElementById('new-pwd').value;
      const cnf = document.getElementById('confirm-pwd').value;
      if (nw !== cnf) {
        document.getElementById('pwd-error').textContent = 'Les nouveaux mots de passe ne correspondent pas.';
        document.getElementById('pwd-error').classList.remove('d-none');
        return;
      }
      const res = Auth.changePassword(Auth.currentUser.id, old, nw);
      if (res.ok) { this.closeModal(); this.showToast('Mot de passe changé !','success'); }
      else {
        document.getElementById('pwd-error').textContent = res.error;
        document.getElementById('pwd-error').classList.remove('d-none');
      }
    });
  },

  // ── PAGE : Login ─────────────────────────────────────────────
  renderLogin(el) {
    if (Auth.isLoggedIn()) { location.hash='home'; return; }
    el.innerHTML = `
    <div class="auth-container">
      <div class="auth-card card">
        <div class="auth-logo text-center mb-4">
          <span aria-hidden="true" class="brand-icon-lg">♿</span>
          
          
        </div>

        <form id="form-login" novalidate aria-label="Formulaire de connexion">
          <div class="mb-3">
            <label for="login-email" class="form-label">Adresse email <span class="text-danger" aria-hidden="true">*</span></label>
            <input type="email" id="login-email" class="form-control"
                   autocomplete="email" required aria-required="true"
                   placeholder="Entrez votre adresse mail ici...">
          </div>
          <div class="mb-3">
            <label for="login-pwd" class="form-label">Mot de passe <span class="text-danger" aria-hidden="true">*</span></label>
            <div class="input-group">
              <input type="password" id="login-pwd" class="form-control"
                     autocomplete="current-password" required aria-required="true"
                     placeholder="Entrez votre mot de passe ici...">
              <button class="btn btn-outline-secondary" type="button"
                      id="toggle-pwd" aria-label="Afficher ou masquer le mot de passe"
                      aria-pressed="false">👁️</button>
            </div>
          </div>
          <div id="login-error" class="alert alert-danger d-none" role="alert" aria-live="assertive"></div>
          <button type="submit" class="btn btn-accent w-100 py-2 mt-2">Se connecter</button>
        </form>

        <!-- Comptes démo -->
        <div class="demo-accounts mt-4 p-3 bg-info-subtle rounded">
          <h2 class="h6 mb-2">🔑 Comptes de démonstration</h2>
          <div class="d-flex flex-column gap-1">
            <button class="btn btn-sm btn-outline-secondary demo-login"
                    title="Cliquez ici pour vous connecter directement"
                    data-email="admin@accessvoyage.fr" data-pwd="Admin2026!">
              ⚙️ Admin — admin@accessvoyage.fr/Admin2026!
            </button>
            <button class="btn btn-sm btn-outline-secondary demo-login"
                    title="Cliquez ici pour vous connecter directement"
                    data-email="sophie@demo.fr" data-pwd="Demo2026!">
              👤 Sophie — sophie@demo.fr/Demo2026!
            </button>
            <button class="btn btn-sm btn-outline-secondary demo-login"
                    title="Cliquez ici pour vous connecter directement"
                    data-email="thomas@demo.fr" data-pwd="Demo2026!">
              👤 Thomas — thomas@demo.fr/Demo2026!
            </button>
            <button class="btn btn-sm btn-outline-secondary demo-login"
                    title="Cliquez ici pour vous connecter directement"
                    data-email="marie@demo.fr " data-pwd="Demo2026!">
              👌 Marie modérateur — marie@demo.fr /Demo2026!
            </button>
          </div>
        </div>

        <p class="text-center mt-3">
          Pas encore de compte ? <a href="#register" class="text-accent fw-bold">S'inscrire</a>
        </p>
      </div>
    </div>`;

    document.getElementById('form-login')?.addEventListener('submit', e => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const pwd   = document.getElementById('login-pwd').value;
      const res   = Auth.login(email, pwd);
      if (res.ok) {
        this.buildNavbar();
        this.showToast(`Bienvenue, ${res.user.firstName} !`, 'success');
        location.hash = 'home';
      } else {
        const errEl = document.getElementById('login-error');
        errEl.textContent = res.error;
        errEl.classList.remove('d-none');
      }
    });

    document.getElementById('toggle-pwd')?.addEventListener('click', () => {
      const input = document.getElementById('login-pwd');
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      document.getElementById('toggle-pwd').setAttribute('aria-pressed', isHidden.toString());
    });

    document.querySelectorAll('.demo-login').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('login-email').value = btn.dataset.email;
        document.getElementById('login-pwd').value   = btn.dataset.pwd;
        document.getElementById('form-login').dispatchEvent(new Event('submit'));
      });
    });
  },

  // ── PAGE : Inscription ────────────────────────────────────────
  renderRegister(el) {
    if (Auth.isLoggedIn()) { location.hash='home'; return; }
    el.innerHTML = `
    <div class="auth-container">
      <div class="auth-card card" style="max-width:540px">
        <div class="auth-logo text-center mb-4">
          <span aria-hidden="true" class="brand-icon-lg">♿</span>
          
        </div>

        <form id="form-register" novalidate aria-label="Formulaire d'inscription">
          <div class="row g-3 mb-3">
            <div class="col-md-6">
              <label for="reg-firstname" class="form-label">Prénom <span class="text-danger" aria-hidden="true">*</span></label>
              <input type="text" id="reg-firstname" class="form-control"
                     autocomplete="given-name" required aria-required="true">
            </div>
            <div class="col-md-6">
              <label for="reg-lastname" class="form-label">Nom <span class="text-danger" aria-hidden="true">*</span></label>
              <input type="text" id="reg-lastname" class="form-control"
                     autocomplete="family-name" required aria-required="true">
            </div>
          </div>
          <div class="mb-3">
            <label for="reg-pseudo" class="form-label">Pseudo <span class="text-danger" aria-hidden="true">*</span></label>
            <input type="text" id="reg-pseudo" class="form-control"
                   autocomplete="username" required aria-required="true"
                   placeholder="Visible par la communauté">
          </div>
          <div class="mb-3">
            <label for="reg-email" class="form-label">Adresse mail <span class="text-danger" aria-hidden="true">*</span></label>
            <input type="email" id="reg-email" class="form-control"
                   autocomplete="email" required aria-required="true">
          </div>
          <div class="mb-3">
            <label for="reg-pwd" class="form-label">Mot de passe <span class="text-danger" aria-hidden="true">*</span></label>
            <input type="password" id="reg-pwd" class="form-control"
                   autocomplete="new-password" required aria-required="true"
                   aria-describedby="pwd-hint">
            <small id="pwd-hint" class="form-text text-muted">Minimum 8 caractères.</small>
          </div>
          <div class="mb-3">
            <label for="reg-confirm" class="form-label">Confirmer le mot de passe <span class="text-danger" aria-hidden="true">*</span></label>
            <input type="password" id="reg-confirm" class="form-control"
                   autocomplete="new-password" required aria-required="true">
          </div>
          <div id="reg-error" class="alert alert-danger d-none" role="alert" aria-live="assertive"></div>
          <button type="submit" class="btn btn-accent w-100 py-2 mt-2">Créer mon compte</button>
        </form>

        <p class="text-center mt-3">
          Déjà un compte ? <a href="#login" class="text-accent fw-bold">Se connecter</a>
        </p>
      </div>
    </div>`;

    document.getElementById('form-register')?.addEventListener('submit', e => {
      e.preventDefault();
      const data = {
        firstName:       document.getElementById('reg-firstname').value,
        lastName:        document.getElementById('reg-lastname').value,
        pseudo:          document.getElementById('reg-pseudo').value,
        email:           document.getElementById('reg-email').value,
        password:        document.getElementById('reg-pwd').value,
        confirmPassword: document.getElementById('reg-confirm').value,
      };
      const res = Auth.register(data);
      if (res.ok) {
        this.buildNavbar();
        this.showToast(`Bienvenue ${res.user.firstName} ! Votre compte est créé.`, 'success');
        location.hash = 'home';
      } else {
        const errEl = document.getElementById('reg-error');
        errEl.textContent = res.error;
        errEl.classList.remove('d-none');
      }
    });
  },

  // ── PAGE : 404 ───────────────────────────────────────────────
  render404(el) {
    el.innerHTML = `
    <div class="container text-center py-5">
      <div class="error-page">
        <div class="error-code" aria-hidden="true">404</div>
        <h1>Page introuvable</h1>
        <p class="text-muted">La page que vous cherchez n'existe pas ou a été déplacée.</p>
        <a href="#home" class="btn btn-accent mt-3">Retour à l'accueil</a>
      </div>
    </div>`;
  },

  // ── Drag & Drop ──────────────────────────────────────────────
  initDropZone(zoneId, inputId, previewId, type) {
    const zone    = document.getElementById(zoneId);
    const input   = document.getElementById(inputId);
    const preview = document.getElementById(previewId);
    if (!zone || !input || !preview) return;

    // Clic
    zone.addEventListener('click', () => input.click());
    zone.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
    });

    // Drag
    ['dragenter','dragover'].forEach(ev => {
      zone.addEventListener(ev, e => {
        e.preventDefault();
        zone.classList.add('drop-zone--over');
        zone.setAttribute('aria-label', 'Relâchez pour déposer votre fichier');
      });
    });
    ['dragleave','dragend','drop'].forEach(ev => {
      zone.addEventListener(ev, e => {
        e.preventDefault();
        zone.classList.remove('drop-zone--over');
      });
    });
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('drop-zone--over');
      this.handleFiles(Array.from(e.dataTransfer.files), preview, type);
    });

    // Sélection fichier
    input.addEventListener('change', () => {
      this.handleFiles(Array.from(input.files), preview, type);
    });
  },

  handleFiles(files, previewEl, type) {
    const maxSize  = 5 * 1024 * 1024; // 5 Mo
    const imgTypes = ['image/jpeg','image/png','image/webp','image/gif'];
    const vidTypes = ['video/mp4','video/webm','video/ogg'];
    const allowed  = type === 'image' ? imgTypes : vidTypes;

    files.forEach(file => {
      if (!allowed.includes(file.type)) {
        this.showToast(`Format non supporté : ${file.name}`, 'error'); return;
      }
      if (file.size > maxSize) {
        this.showToast(`Fichier trop volumineux (max 5 Mo) : ${file.name}`, 'error'); return;
      }
      const reader = new FileReader();
      reader.onload = ev => {
        const src   = ev.target.result;
        const uid   = DB.uid();
        const item  = document.createElement('div');
        item.className = 'media-item position-relative';
        item.dataset.src = src;
        item.innerHTML = type === 'image'
          ? `<img src="${src}" alt="Aperçu image" class="media-thumb" loading="lazy">
             <button class="btn-remove-media" aria-label="Supprimer cette image" data-uid="${uid}" type="button">×</button>`
          : `<video src="${src}" class="media-thumb" aria-label="Aperçu vidéo" muted></video>
             <button class="btn-remove-media" aria-label="Supprimer cette vidéo" data-uid="${uid}" type="button">×</button>`;
        item.dataset.uid = uid;
        previewEl.appendChild(item);
        this.showToast(`${file.name} ajouté.`, 'success');
      };
      reader.readAsDataURL(file);
    });

    // Boutons suppression
    previewEl.addEventListener('click', e => {
      const btn = e.target.closest('.btn-remove-media');
      if (btn) {
        const uid  = btn.dataset.uid;
        const item = previewEl.querySelector(`[data-uid="${uid}"]`);
        item?.remove();
        this.showToast('Fichier supprimé.','info');
      }
    });
  },

  collectMedia(previewId) {
    const preview = document.getElementById(previewId);
    if (!preview) return [];
    return Array.from(preview.querySelectorAll('.media-item')).map(item => item.dataset.src).filter(Boolean);
  },

  // ── Modal générique ──────────────────────────────────────────
  showModal(title, bodyHTML, sizeClass = '') {
    const existing = document.getElementById('app-modal');
    existing?.remove();

    const modal = document.createElement('div');
    modal.id = 'app-modal';
    modal.innerHTML = `
    <div class="modal fade" id="appModalEl" tabindex="-1"
         aria-labelledby="modal-title" aria-modal="true" role="dialog">
      <div class="modal-dialog modal-dialog-scrollable ${sizeClass}">
        <div class="modal-content">
          <div class="modal-header">
            <h2 class="modal-title h5" id="modal-title">${this.esc(title)}</h2>
            <button type="button" class="btn-close" data-bs-dismiss="modal"
                    aria-label="Fermer la fenêtre modale"></button>
          </div>
          <div class="modal-body">${bodyHTML}</div>
        </div>
      </div>
    </div>`;
    document.body.appendChild(modal);

    const bsModal = new bootstrap.Modal(document.getElementById('appModalEl'), { backdrop:'static' });
    bsModal.show();
    this._currentModal = bsModal;

    // Focus trap : retourner le focus à l'élément qui a ouvert la modal
    document.getElementById('appModalEl').addEventListener('hidden.bs.modal', () => {
      modal.remove();
    });
  },

  closeModal() {
    this._currentModal?.hide();
  },

  // ── Confirmation ─────────────────────────────────────────────
  showConfirm(title, message, onConfirm) {
    this.showModal(title, `
    <p>${this.esc(message)}</p>
    <div class="d-flex gap-2 justify-content-end mt-3">
      <button class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
      <button class="btn btn-danger" id="btn-confirm-action">Confirmer</button>
    </div>`);
    document.getElementById('btn-confirm-action')?.addEventListener('click', () => {
      onConfirm();
      this.closeModal();
    });
  },

  // ── Toast notifications ───────────────────────────────────────
  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const icons = { success:'✅', error:'❌', warning:'⚠️', info:'ℹ️' };
    const colors = { success:'bg-success', error:'bg-danger', warning:'bg-warning text-dark', info:'bg-info text-dark' };
    const id  = 'toast-' + DB.uid();
    const div = document.createElement('div');
    div.id   = id;
    div.role = 'status';
    div.setAttribute('aria-live', 'polite');
    div.setAttribute('aria-atomic', 'true');
    div.className = `toast align-items-center text-white border-0 ${colors[type]} show`;
    div.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">
        <span aria-hidden="true">${icons[type]}</span> ${this.esc(message)}
      </div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto"
              aria-label="Fermer la notification"></button>
    </div>`;
    container.appendChild(div);
    div.querySelector('.btn-close').addEventListener('click', () => div.remove());
    setTimeout(() => div.remove(), 5000);
  },

  // ── Annonce lecteur d'écran ───────────────────────────────────
  announce(message) {
    const region = document.getElementById('sr-announcer');
    if (region) {
      region.textContent = '';
      setTimeout(() => { region.textContent = message; }, 100);
    }
  },


  // ── Page d\'onglet personnalisé ─────────────────────────────
  renderCustomTab(el, slug) {
    const tab = DB.get(DB.C.NAV_TABS).find(t => t.slug === slug && t.active);
    if (!tab) { this.render404(el); return; }

    const entries = DB.get(DB.C.NAV_ENTRIES)
      .filter(e => e.tabId === tab.id && e.active)
      .sort((a, b) => (b.rating || 0) - (a.rating || 0));

    const starsHTML = n => '★'.repeat(n) + '☆'.repeat(5 - n);
    const totalMedia = DB.get(DB.C.ENTRY_MEDIA).filter(m => m.tabId === tab.id && m.active).length;

    const cards = entries.length === 0 ? `
      <div class="col-12">
        <div class="empty-state">
          <span class="empty-state-icon">${this.esc(tab.icon)}</span>
          <h3>Aucune adresse pour le moment</h3>
          <p>Les administrateurs peuvent ajouter des adresses depuis le panneau d\'administration.</p>
        </div>
      </div>` :
      entries.map(e => {
        const strip = this._mediaStrip(e.id, tab.id);
        return `
        <div class="col-md-6 col-xl-4">
          <article class="card-av" style="height:auto" aria-label="${this.esc(e.name)}">
            <div class="card-av-img-placeholder" style="aspect-ratio:16/9;overflow:hidden">
              ${e.photo
                ? `<img src="${e.photo}" alt="${this.esc(e.name)}" style="width:100%;height:100%;object-fit:cover">`
                : `<span style="font-size:3rem" aria-hidden="true">🏢</span>`}
            </div>
            <div class="card-av-body">
              <h3 class="card-av-title">${this.esc(e.name)}</h3>
              <p class="card-av-meta"><span aria-hidden="true">📍</span>
                <span>${this.esc(e.address)}${e.postalCode ? ', '+this.esc(e.postalCode) : ''} ${this.esc(e.city)}</span>
              </p>
              ${e.phone   ? `<p class="card-av-meta"><span aria-hidden="true">📞</span><a href="tel:${this.esc(e.phone)}">${this.esc(e.phone)}</a></p>` : ''}
              ${e.website ? `<p class="card-av-meta"><span aria-hidden="true">🌐</span><a href="${this.esc(e.website)}" target="_blank" rel="noopener noreferrer">Site web</a></p>` : ''}
              ${e.description ? `<p class="card-av-excerpt mt-2">${this.esc(e.description)}</p>` : ''}
            </div>
            <div class="card-av-footer">
              <div class="star-rating" aria-label="Note : ${e.rating||0}/5">
                <span style="color:var(--color-accent);font-size:1rem">${starsHTML(e.rating||0)}</span>
              </div>
              <span class="badge-primary">${e.rating||0}/5</span>
            </div>
            ${strip}
          </article>
        </div>`;
      }).join('');

    el.innerHTML = `
    <section style="background:linear-gradient(135deg,var(--color-primary-dark),var(--color-primary));padding:3rem 0 4rem;position:relative;overflow:hidden" aria-labelledby="tab-title">
      <div class="container-xl" style="position:relative;z-index:1">
        <div class="d-flex flex-wrap gap-2 mb-2">
          <span class="hero-badge" style="width:fit-content">
            <span aria-hidden="true">${this.esc(tab.icon)}</span> ${entries.length} adresse${entries.length>1?'s':''}
          </span>
          ${totalMedia > 0 ? `<span class="hero-badge" style="width:fit-content">📷 ${totalMedia} média${totalMedia>1?'s':''} partagé${totalMedia>1?'s':''}</span>` : ''}
        </div>
        <h1 id="tab-title" class="hero-title">${this.esc(tab.label)}</h1>
        ${tab.description ? `<p class="hero-subtitle">${this.esc(tab.description)}</p>` : ''}
        ${Auth.isLoggedIn() ? '' : '<p class="hero-subtitle" style="font-size:.9rem;opacity:.8">Connectez-vous pour partager vos photos et vidéos !</p>'}
      </div>
    </section>
    <div class="container-xl py-5">
      <div class="row g-4">${cards}</div>
    </div>`;

    // Bind events après injection
    el.querySelectorAll('.media-thumb-btn').forEach(btn => {
      btn.addEventListener('click', () => this._openViewer(btn.dataset.id));
    });
    el.querySelectorAll('.media-more-btn').forEach(btn => {
      btn.addEventListener('click', () => this.showMediaModal(btn.dataset.entry, btn.dataset.tab, 'gallery'));
    });
    el.querySelectorAll('.media-add-btn').forEach(btn => {
      btn.addEventListener('click', () => this.showMediaModal(btn.dataset.entry, btn.dataset.tab, 'add'));
    });
  },

  // ── Bandeau miniatures médias ─────────────────────────────────
  _mediaStrip(entryId, tabId) {
    const media = DB.get(DB.C.ENTRY_MEDIA).filter(m => m.entryId===entryId && m.active);
    const shown = media.slice(0, 4);
    const rest  = media.length - shown.length;
    const isLogged = Auth.isLoggedIn();

    const thumbs = shown.map(m => {
      if (m.type === 'photo') {
        return m.data
          ? `<button class="media-thumb-btn" data-id="${m.id}" aria-label="${this.esc(m.caption||'Photo')}" style="background:none;border:none;padding:0">
               <img class="media-strip-thumb" src="${m.data}" alt="${this.esc(m.caption||'Photo')}">
             </button>`
          : `<button class="media-thumb-btn" data-id="${m.id}" aria-label="Photo" style="background:none;border:none;padding:0">
               <span class="media-strip-thumb" style="display:flex;align-items:center;justify-content:center;font-size:1.4rem;background:var(--bg-surface)">🖼️</span>
             </button>`;
      } else {
        return `<button class="media-strip-video-thumb media-thumb-btn" data-id="${m.id}" aria-label="${this.esc(m.caption||'Vidéo')}">🎬</button>`;
      }
    }).join('');

    const moreBtn = rest > 0
      ? `<button class="media-strip-more media-more-btn" data-entry="${entryId}" data-tab="${tabId}" aria-label="${rest} médias supplémentaires">+${rest}</button>`
      : '';

    const addBtn = isLogged
      ? `<button class="media-strip-add media-add-btn" data-entry="${entryId}" data-tab="${tabId}" title="Ajouter une photo ou vidéo" aria-label="Ajouter un média pour ce lieu">＋</button>`
      : '';

    const emptyMsg = !shown.length && !isLogged
      ? '<span class="media-strip-empty">Aucun média — connectez-vous pour en ajouter</span>'
      : (!shown.length ? '<span class="media-strip-empty">Soyez le premier à partager une photo !</span>' : '');

    if (!shown.length && !isLogged) return `<div class="media-strip">${emptyMsg}</div>`;

    return `<div class="media-strip" role="region" aria-label="Médias partagés">
      ${thumbs}${moreBtn}${addBtn}${emptyMsg}
    </div>`;
  },

  // ── Visionneuse plein écran ───────────────────────────────────
  _openViewer(mediaId) {
    const m = DB.byId(DB.C.ENTRY_MEDIA, mediaId);
    if (!m) return;
    const embed = m.type === 'video' ? this._parseVideoEmbed(m.data) : null;

    const viewer = document.createElement('div');
    viewer.className = 'media-viewer-backdrop';
    viewer.setAttribute('role', 'dialog');
    viewer.setAttribute('aria-modal', 'true');
    viewer.setAttribute('aria-label', m.caption || (m.type==='photo' ? 'Photo' : 'Vidéo'));

    viewer.innerHTML = `
      <button class="media-viewer-close" aria-label="Fermer la visionneuse">✕</button>
      ${m.type === 'photo'
        ? (m.data ? `<img src="${m.data}" alt="${this.esc(m.caption||'Photo')}">` : '<div style="color:white;font-size:4rem">🖼️</div>')
        : `<div class="media-viewer-iframe-wrap">${this._videoHTML(embed, m.caption||'Vidéo')}</div>`}
      ${m.caption ? `<div class="media-viewer-caption">${this.esc(m.caption)}</div>` : ''}`;

    document.body.appendChild(viewer);
    viewer.querySelector('.media-viewer-close').focus();

    const close = () => { viewer.remove(); };
    viewer.querySelector('.media-viewer-close').addEventListener('click', close);
    viewer.addEventListener('click', e => { if (e.target === viewer) close(); });
    const esc = e => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); } };
    document.addEventListener('keydown', esc);
  },

  // ── Modal galerie + ajout de médias ──────────────────────────
  showMediaModal(entryId, tabId, startTab = 'gallery') {
    const entry = DB.byId(DB.C.NAV_ENTRIES, entryId);
    const tab   = DB.byId(DB.C.NAV_TABS, tabId);
    if (!entry) return;

    const allMedia  = DB.get(DB.C.ENTRY_MEDIA).filter(m => m.entryId === entryId && m.active);
    const photos    = allMedia.filter(m => m.type === 'photo');
    const videos    = allMedia.filter(m => m.type === 'video');

    const galleryGrid = allMedia.length === 0
      ? `<div class="empty-state" style="padding:2rem">
           <span class="empty-state-icon">📷</span>
           <h3>Aucun média</h3>
           <p>Soyez le premier à partager une photo ou vidéo de ce lieu !</p>
         </div>`
      : `<div class="media-gallery-grid">
           ${allMedia.map(m => {
             const isVideo = m.type === 'video';
             return `<div class="media-gallery-item" role="button" tabindex="0"
                         data-media-id="${m.id}" aria-label="${this.esc(m.caption || m.type)}">
               ${isVideo
                 ? `<div class="media-gallery-video-cover">🎬</div>`
                 : (m.data ? `<img src="${m.data}" alt="${this.esc(m.caption||'Photo')}">` : `<div class="media-gallery-video-cover" style="background:var(--bg-muted);color:var(--text-muted)">🖼️</div>`)}
               <span class="media-type-pill">${isVideo ? '▶ Vidéo' : '📷 Photo'}</span>
               ${m.caption ? `<div class="media-gallery-caption">${this.esc(m.caption)}</div>` : ''}
             </div>`;
           }).join('')}
         </div>`;

    const addForm = Auth.isLoggedIn() ? `
      <div class="media-type-toggle" role="group" aria-label="Type de média">
        <button class="media-type-btn active" data-mtype="photo" type="button">📷 Photo</button>
        <button class="media-type-btn" data-mtype="video" type="button">🎬 Vidéo</button>
      </div>

      <!-- Zone photo -->
      <div id="add-photo-zone">
        <div class="media-drop-zone" id="media-drop-zone" role="region" aria-label="Zone de dépôt de photos">
          <input type="file" id="media-file-input" accept="image/jpeg,image/png,image/webp" multiple
                 aria-label="Choisir des photos (ou glisser-déposer)">
          <span style="font-size:2.2rem" aria-hidden="true">📷</span>
          <p style="font-weight:700;margin:0">Glissez vos photos ici</p>
          <p style="font-size:.85rem;color:var(--text-muted);margin:0">ou cliquez pour parcourir — JPEG / PNG / WebP · max 1,5 Mo / photo</p>
        </div>
        <div id="media-photos-preview" class="media-gallery-grid mt-3" style="display:none"></div>
      </div>

      <!-- Zone vidéo -->
      <div id="add-video-zone" style="display:none">
        <label class="form-label-av" for="media-video-url">URL de la vidéo</label>
        <input type="url" class="form-control form-control-av" id="media-video-url"
               placeholder="https://www.youtube.com/watch?v=… ou https://vimeo.com/…">
        <p class="form-hint">YouTube, Vimeo ou lien direct .mp4 acceptés.</p>
        <div id="video-preview-wrap" style="display:none;margin-top:.75rem"></div>
      </div>

      <div class="mb-3 mt-3">
        <label class="form-label-av" for="media-caption">Légende <span class="form-hint d-inline">(facultatif)</span></label>
        <input type="text" class="form-control form-control-av" id="media-caption"
               placeholder="Décrivez ce que l\'on voit…" maxlength="120">
      </div>

      <div class="d-flex justify-content-end gap-2 mt-2">
        <button type="button" class="btn btn-outline-secondary btn-sm" onclick="App.closeModal()">Annuler</button>
        <button type="button" class="btn btn-primary btn-sm" id="btn-submit-media">📤 Publier</button>
      </div>` : `<p class="text-muted text-center py-3"><a href="#login">Connectez-vous</a> pour ajouter des médias.</p>`;

    this.showModal(
      `${this.esc(tab?.icon||'📍')} ${this.esc(entry.name)} — Photos & Vidéos`,
      `<div>
        <div class="media-modal-tabs" role="tablist">
          <button class="media-modal-tab-btn ${startTab==='gallery'?'active':''}" data-panel="panel-gallery"
                  role="tab" aria-selected="${startTab==='gallery'}" aria-controls="panel-gallery">
            🖼️ Galerie <span class="badge-muted ms-1">${allMedia.length}</span>
          </button>
          ${Auth.isLoggedIn() ? `<button class="media-modal-tab-btn ${startTab==='add'?'active':''}" data-panel="panel-add"
                  role="tab" aria-selected="${startTab==='add'}" aria-controls="panel-add">
            ➕ Ajouter
          </button>` : ''}
        </div>
        <div id="panel-gallery" class="media-modal-panel ${startTab==='gallery'?'active':''}" role="tabpanel">${galleryGrid}</div>
        ${Auth.isLoggedIn() ? `<div id="panel-add" class="media-modal-panel ${startTab==='add'?'active':''}" role="tabpanel">${addForm}</div>` : ''}
      </div>`,
      'modal-lg'
    );

    // Onglets galerie / ajout
    document.querySelectorAll('.media-modal-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.media-modal-tab-btn').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected','false'); });
        document.querySelectorAll('.media-modal-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active'); btn.setAttribute('aria-selected','true');
        document.getElementById(btn.dataset.panel)?.classList.add('active');
      });
    });

    // Click sur élément galerie → visionneuse
    document.querySelectorAll('.media-gallery-item').forEach(item => {
      const open = () => { this.closeModal(); setTimeout(() => this._openViewer(item.dataset.mediaId), 150); };
      item.addEventListener('click', open);
      item.addEventListener('keydown', e => { if (e.key==='Enter'||e.key===' ') { e.preventDefault(); open(); } });
    });

    if (!Auth.isLoggedIn()) return;

    // Toggle Photo / Vidéo
    let mediaType = 'photo';
    let pendingPhotos = []; // [{base64, name}]

    document.querySelectorAll('.media-type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        mediaType = btn.dataset.mtype;
        document.querySelectorAll('.media-type-btn').forEach(b => b.classList.toggle('active', b.dataset.mtype===mediaType));
        document.getElementById('add-photo-zone').style.display = mediaType==='photo' ? '' : 'none';
        document.getElementById('add-video-zone').style.display = mediaType==='video' ? '' : 'none';
      });
    });

    // Drag & drop photos
    const dz  = document.getElementById('media-drop-zone');
    const inp = document.getElementById('media-file-input');
    const prev= document.getElementById('media-photos-preview');

    const addPhotos = files => {
      [...files].forEach(f => {
        if (f.size > 1.5*1024*1024) { this.showToast(`${f.name} trop lourd (max 1,5 Mo).`, 'warning'); return; }
        const reader = new FileReader();
        reader.onload = ev => {
          pendingPhotos.push({ base64: ev.target.result, name: f.name });
          prev.style.display = '';
          const div = document.createElement('div');
          div.className = 'media-gallery-item';
          div.innerHTML = `<img src="${ev.target.result}" alt="${this.esc(f.name)}">
            <div class="media-gallery-caption">${this.esc(f.name)}</div>`;
          prev.appendChild(div);
        };
        reader.readAsDataURL(f);
      });
    };

    inp?.addEventListener('change', e => addPhotos(e.target.files));
    dz?.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('drag-over'); });
    dz?.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
    dz?.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('drag-over'); addPhotos(e.dataTransfer.files); });

    // Aperçu vidéo
    document.getElementById('media-video-url')?.addEventListener('input', function() {
      const url = this.value.trim();
      const wrap = document.getElementById('video-preview-wrap');
      if (!url) { wrap.style.display='none'; return; }
      const embed = App._parseVideoEmbed(url);
      wrap.style.display = '';
      wrap.innerHTML = App._videoHTML(embed, 'Aperçu vidéo');
    });

    // Soumettre
    document.getElementById('btn-submit-media')?.addEventListener('click', () => {
      const caption = document.getElementById('media-caption')?.value.trim() || '';
      const u = Auth.currentUser;
      if (!u) return;

      if (mediaType === 'photo') {
        if (!pendingPhotos.length) { this.showToast('Ajoutez au moins une photo.', 'error'); return; }
        pendingPhotos.forEach(p => {
          DB.insert(DB.C.ENTRY_MEDIA, {
            entryId: entryId, tabId: tabId,
            userId: u.id, userPseudo: u.pseudo,
            type: 'photo', data: p.base64,
            caption, active: true,
          });
        });
        this.showToast(`${pendingPhotos.length} photo${pendingPhotos.length>1?'s':''} publiée${pendingPhotos.length>1?'s':''} !`, 'success');
      } else {
        const url = document.getElementById('media-video-url')?.value.trim();
        if (!url) { this.showToast('Entrez une URL de vidéo.', 'error'); return; }
        DB.insert(DB.C.ENTRY_MEDIA, {
          entryId: entryId, tabId: tabId,
          userId: u.id, userPseudo: u.pseudo,
          type: 'video', data: url,
          caption, active: true,
        });
        this.showToast('Vidéo publiée !', 'success');
      }

      this.closeModal();
      // Rafraîchir la page courante
      const el = document.getElementById('main-content');
      const slug = location.hash.replace('#tab/','');
      this.renderCustomTab(el, slug);
    });
  },

  // ── Rendu vidéo universel — iframe (localhost) ou miniature (file://)
  // Résout l'erreur YouTube 153 sur file:// (protocole non sécurisé)
  _videoHTML(parsed, label, ratio) {
    ratio = ratio || '56.25%';
    const lbl      = String(label||'Vidéo').substring(0,80);
    const embedUrl = parsed.embed || parsed.src || '';
    const videoId  = parsed.videoId || null;
    const thumb    = parsed.thumb   || null;
    const watchUrl = parsed.watchUrl || embedUrl || '#';

    // Vidéo directe (mp4/webm/ogg) — fonctionne partout
    if (parsed.type === 'file' || parsed.type === 'video') {
      return `<video src="${this.esc(embedUrl)}" controls class="w-100 rounded"
                     style="max-height:250px" aria-label="${this.esc(lbl)}">
                <p>Votre navigateur ne supporte pas la vidéo.
                   <a href="${this.esc(embedUrl)}" download>Télécharger</a></p>
              </video>`;
    }

    if (!embedUrl) {
      return `<p class="text-muted small"><a href="${this.esc(watchUrl)}" target="_blank" rel="noopener noreferrer">🔗 Voir la vidéo</a></p>`;
    }

    // file:// ou contexte non sécurisé → miniature YouTube cliquable
    if ((location.protocol === 'file:' || !window.isSecureContext) && videoId && thumb) {
      return `<div style="position:relative;padding-bottom:${ratio};overflow:hidden;border-radius:8px;background:#0d0d0d;cursor:pointer"
                   onclick="window.open('${this.esc(watchUrl)}','_blank')"
                   onkeydown="if(event.key==='Enter'||event.key===' ')window.open('${this.esc(watchUrl)}','_blank')"
                   role="button" tabindex="0"
                   aria-label="Ouvrir ${this.esc(lbl)} sur YouTube (nouvel onglet)">
                <img src="${thumb}" alt="${this.esc(lbl)}"
                     style="position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;opacity:.82"
                     loading="lazy" onerror="this.style.opacity=0">
                <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none">
                  <div style="width:62px;height:62px;background:rgba(255,0,0,.92);border-radius:50%;
                              display:flex;align-items:center;justify-content:center;
                              box-shadow:0 4px 16px rgba(0,0,0,.5)">
                    <svg viewBox="0 0 24 24" fill="white" width="30" height="30" aria-hidden="true">
                      <path d="M8 5v14l11-7z"/>
                    </svg>
                  </div>
                </div>
                <div style="position:absolute;bottom:8px;right:8px;background:rgba(0,0,0,.72);
                            color:#fff;font-size:.7rem;padding:.25rem .55rem;border-radius:4px;pointer-events:none">
                  ▶ Ouvrir sur YouTube
                </div>
              </div>`;
    }

    // Contexte sécurisé (localhost / HTTPS) → iframe classique
    return `<div style="position:relative;padding-bottom:${ratio};overflow:hidden;border-radius:8px">
              <iframe src="${this.esc(embedUrl)}"
                      style="position:absolute;top:0;left:0;width:100%;height:100%;border:0"
                      allowfullscreen loading="lazy" title="${this.esc(lbl)}"></iframe>
            </div>`;
  },

  // ── Parser URL vidéo → embed ─────────────────────────────────
  // Enrichi avec videoId + thumb + watchUrl pour compatibilité file://
  _parseVideoEmbed(url) {
    if (!url) return { type:'iframe', src:'', videoId:null, thumb:null, watchUrl:null };
    const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]+)/);
    if (yt) {
      const id = yt[1];
      return { type:'iframe', src:`https://www.youtube.com/embed/${id}?rel=0`,
               videoId:id, thumb:`https://img.youtube.com/vi/${id}/hqdefault.jpg`,
               watchUrl:`https://www.youtube.com/watch?v=${id}` };
    }
    const vi = url.match(/vimeo\.com\/(\d+)/);
    if (vi) return { type:'iframe', src:`https://player.vimeo.com/video/${vi[1]}`,
                     videoId:null, thumb:null, watchUrl:`https://vimeo.com/${vi[1]}` };
    if (url.includes('youtube.com/embed')) {
      const idM = url.match(/embed\/([\w-]+)/);
      const id2 = idM ? idM[1] : null;
      return { type:'iframe', src:url, videoId:id2,
               thumb: id2 ? `https://img.youtube.com/vi/${id2}/hqdefault.jpg` : null,
               watchUrl: id2 ? `https://www.youtube.com/watch?v=${id2}` : url };
    }
    if (url.includes('player.vimeo.com')) return { type:'iframe', src:url, videoId:null, thumb:null, watchUrl:url };
    return { type:'video', src:url, videoId:null, thumb:null, watchUrl:null };
  },

  // ── Echapper HTML ─────────────────────────────────────────────
  esc(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;')
      .replace(/'/g,'&#039;');
  },
};
