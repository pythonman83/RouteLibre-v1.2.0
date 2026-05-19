/**
 * AccessVoyage - Couche de Stockage LocalStorage
 * Simule une architecture base de données relationnelle (type InnoDB)
 * Toutes les données sont persistantes via localStorage
 * ============================================================
 */

const DB = {

  // ── Noms des collections ────────────────────────────────────
  C: {
    USERS:        'av_users',
    SESSION:      'av_session',
    PUBLICATIONS: 'av_publications',
    HOTELS:       'av_hotels',
    COMMENTS:     'av_comments',
    MESSAGES:     'av_messages',
    SETTINGS:     'av_settings',
    REPORTS:      'av_reports',
    FAVORITES:    'av_favorites',
    FAQ:          'av_faq',
    CATEGORIES:   'av_categories',
    TAGS:         'av_tags',
    NOTIFICATIONS:'av_notifications',
    NAV_TABS:     'av_nav_tabs',     // Onglets personnalisés de la navbar
    NAV_ENTRIES:  'av_nav_entries',  // Entrées de chaque onglet (adresse, photo, note)
    ENTRY_MEDIA:  'av_entry_media',  // Photos/vidéos publiées par les utilisateurs
    VIDEOS:       'av_videos',       // Vidéos autonomes (page Vidéos)
    // ── Cache météo / géo — compatibilité file:// ──────────────
    GEO:          'rl_geo_v1',       // Dernières coordonnées géolocalisées
    WEATHER:      'rl_weather_v1',   // Cache météo OpenWeatherMap (TTL 10 min)
  },

  // ── CRUD générique ──────────────────────────────────────────

  /** Lire une collection entière */
  get(name) {
    try {
      return JSON.parse(localStorage.getItem(name) || '[]');
    } catch { return []; }
  },

  /** Écrire une collection entière */
  set(name, data) {
    try {
      localStorage.setItem(name, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error('DB.set error:', e);
      return false;
    }
  },

  /** Insérer un enregistrement avec ID auto-généré */
  insert(col, record) {
    const data = this.get(col);
    const now  = new Date().toISOString();
    const newR = { ...record, id: this.uid(), createdAt: now, updatedAt: now };
    data.push(newR);
    this.set(col, data);
    return newR;
  },

  /** Mettre à jour par ID */
  update(col, id, changes) {
    const data  = this.get(col);
    const idx   = data.findIndex(r => r.id === id);
    if (idx === -1) return null;
    data[idx] = { ...data[idx], ...changes, updatedAt: new Date().toISOString() };
    this.set(col, data);
    return data[idx];
  },

  /** Supprimer par ID */
  delete(col, id) {
    const data = this.get(col);
    const next = data.filter(r => r.id !== id);
    this.set(col, next);
    return next.length < data.length;
  },

  /** Trouver par ID */
  byId(col, id) {
    return this.get(col).find(r => r.id === id) || null;
  },

  /** Filtrer par critères */
  where(col, criteria) {
    return this.get(col).filter(r =>
      Object.keys(criteria).every(k => r[k] === criteria[k])
    );
  },

  /** Premier résultat correspondant */
  first(col, criteria) {
    return this.where(col, criteria)[0] || null;
  },

  /** Compter les enregistrements */
  count(col, criteria = null) {
    return (criteria ? this.where(col, criteria) : this.get(col)).length;
  },

  // ── Cache TTL (pour file:// compatibility) ──────────────────

  /**
   * Vérifier si un enregistrement scalaire est encore frais
   * @param {string} col  - clé de collection (scalaire, pas tableau)
   * @param {number} ttlMs - durée de vie en millisecondes
   */
  isFresh(col, ttlMs) {
    try {
      const raw = localStorage.getItem(col);
      if (!raw) return false;
      const r = JSON.parse(raw);
      return typeof r.ts === 'number' && (Date.now() - r.ts < ttlMs);
    } catch { return false; }
  },

  /** Lire un enregistrement scalaire (non-tableau) */
  getOne(col) {
    try {
      const raw = localStorage.getItem(col);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  },

  /** Écrire un enregistrement scalaire avec timestamp automatique */
  setOne(col, record) {
    try {
      localStorage.setItem(col, JSON.stringify({
        ...record,
        ts: Date.now(),
        updatedAt: new Date().toISOString()
      }));
      return true;
    } catch (e) {
      console.warn('[DB.setOne]', e.message);
      return false;
    }
  },

  // ── Session ─────────────────────────────────────────────────

  getSession() {
    try { return JSON.parse(localStorage.getItem(this.C.SESSION)); }
    catch { return null; }
  },

  setSession(data) {
    if (data) localStorage.setItem(this.C.SESSION, JSON.stringify(data));
    else localStorage.removeItem(this.C.SESSION);
  },

  // ── Paramètres ───────────────────────────────────────────────

  getSetting(key) {
    try {
      return JSON.parse(localStorage.getItem(this.C.SETTINGS) || '{}')[key];
    } catch { return null; }
  },

  setSetting(key, val) {
    try {
      const s = JSON.parse(localStorage.getItem(this.C.SETTINGS) || '{}');
      s[key] = val;
      localStorage.setItem(this.C.SETTINGS, JSON.stringify(s));
    } catch {}
  },

  // ── Utilitaires ──────────────────────────────────────────────

  /** Générer un identifiant unique */
  uid() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  },

  /** Hash simple du mot de passe (demo — utiliser bcrypt en prod) */
  hashPwd(password) {
    let h = 0;
    for (let i = 0; i < password.length; i++) {
      h = Math.imul(31, h) + password.charCodeAt(i) | 0;
    }
    return 'av$' + Math.abs(h).toString(16) + '_' + btoa(unescape(encodeURIComponent(password)));
  },

  /** Vérifier un mot de passe */
  checkPwd(password, hash) {
    return this.hashPwd(password) === hash;
  },

  // ── Initialisation des données de démo ──────────────────────

  init() {
    if (this.getSetting('initialized')) {
      this.migrate(); // Appliquer les migrations manquantes
      return;
    }

    // ── Utilisateurs ────────────────────────────────────────
    const users = [
      {
        id: 'admin-001',
        firstName: 'Admin', lastName: 'Principal',
        pseudo: 'admin',
        email: 'admin@accessvoyage.fr',
        password: this.hashPwd('Admin2026!'),
        role: 'admin',
        avatar: null,
        bio: 'Administrateur principal de la plateforme RouteLibre.',
        active: true, banned: false,
        createdAt: new Date(Date.now()-86400000*60).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'user-001',
        firstName: 'Sophie', lastName: 'Martin',
        pseudo: 'sophie_voyage',
        email: 'sophie@demo.fr',
        password: this.hashPwd('Demo2026!'),
        role: 'user',
        avatar: null,
        bio: 'Voyageuse en fauteuil roulant depuis 15 ans. Je partage mes bons plans accessibles !',
        active: true, banned: false,
        createdAt: new Date(Date.now()-86400000*30).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'user-002',
        firstName: 'Thomas', lastName: 'Dubois',
        pseudo: 'thomas_malvoyant',
        email: 'thomas@demo.fr',
        password: this.hashPwd('Demo2026!'),
        role: 'user',
        avatar: null,
        bio: 'Malvoyant et passionné de voyage. Spécialiste des destinations audio-guidées.',
        active: true, banned: false,
        createdAt: new Date(Date.now()-86400000*20).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: 'user-003',
        firstName: 'Marie', lastName: 'Laurent',
        pseudo: 'marie_moderatrice',
        email: 'marie@demo.fr',
        password: this.hashPwd('Demo2026!'),
        role: 'subadmin',
        avatar: null,
        bio: 'Modératrice et voyageuse dyslexique. Je voyage différemment et j\'adore ça !',
        active: true, banned: false,
        createdAt: new Date(Date.now()-86400000*15).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    this.set(this.C.USERS, users);

    // ── Catégories ──────────────────────────────────────────
    const categories = [
      { id:'cat-1', name:'Hôtel',      icon:'🏨', color:'#0F766E' },
      { id:'cat-2', name:'Restaurant', icon:'🍽️', color:'#D97706' },
      { id:'cat-3', name:'Transport',  icon:'🚆', color:'#2563EB' },
      { id:'cat-4', name:'Activité',   icon:'🎭', color:'#7C3AED' },
      { id:'cat-5', name:'Musée',      icon:'🏛️', color:'#DC2626' },
      { id:'cat-6', name:'Nature',     icon:'🌿', color:'#16A34A' },
      { id:'cat-7', name:'Plage',      icon:'🏖️', color:'#0284C7' },
      { id:'cat-8', name:'Shopping',   icon:'🛍️', color:'#DB2777' },
    ].map(c => ({...c, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString()}));
    this.set(this.C.CATEGORIES, categories);

    // ── Publications ────────────────────────────────────────
    const pubs = [
      {
        id:'pub-001', userId:'user-001',
        title:'Hôtel Mercure Nice Centre – Parfait pour les fauteuils roulants',
        description:'J\'ai séjourné 3 nuits en décembre 2025. Tout est vraiment accessible : ascenseur large, rampe d\'accès, chambre PMR spacieuse avec douche à l\'italienne et siège rabattable. Personnel formé et très attentionné. Je recommande vivement !',
        category:'cat-1', address:'Nice, Alpes-Maritimes, France', city:'Nice',
        accessibilityScore:5,
        tags:['fauteuil roulant','PMR','ascenseur','douche adaptée'],
        images:[], videos:[], likes:['user-002','user-003'],
        active:true, featured:true,
        createdAt: new Date(Date.now()-86400000*5).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id:'pub-002', userId:'user-002',
        title:'Musée d\'Orsay Paris – Guidage audio exceptionnel pour malvoyants',
        description:'En tant que malvoyant, j\'ai été agréablement surpris par les services du Musée d\'Orsay. Audioguides gratuits, visites tactiles programmées, personnel très formé. Accès parfaits pour fauteuils roulants aussi. Une référence en accessibilité culturelle !',
        category:'cat-5', address:'Paris 7ème, Paris, France', city:'Paris',
        accessibilityScore:5,
        tags:['malvoyant','audio-guide','tactile','culture','paris'],
        images:[], videos:[], likes:['user-001','user-003'],
        active:true, featured:true,
        createdAt: new Date(Date.now()-86400000*10).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id:'pub-003', userId:'user-003',
        title:'Restaurant Le Jardin des Sens Montpellier – Menus en grands caractères',
        description:'Restaurant gastronomique proposant des menus en grands caractères, éclairage adapté pour malvoyants, personnel sensibilisé aux besoins cognitifs. Tables bien espacées pour fauteuils. Très belle expérience !',
        category:'cat-2', address:'Montpellier, Hérault, France', city:'Montpellier',
        accessibilityScore:4,
        tags:['restaurant','grands caractères','cognitif','gastronomie'],
        images:[], videos:[], likes:['user-001','user-002'],
        active:true, featured:false,
        createdAt: new Date(Date.now()-86400000*3).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id:'pub-004', userId:'user-001',
        title:'TGV Paris-Lyon – Voiture UFR et personnel attentif',
        description:'Le TGV 6643 dispose d\'une voiture UFR excellente avec espace pour 2 fauteuils roulants côte à côte. La réservation se fait via le site SNCF ou par téléphone. L\'équipe à bord est formée et vraiment serviable.',
        category:'cat-3', address:'Gare de Lyon, Paris, France', city:'Paris',
        accessibilityScore:4,
        tags:['train','SNCF','TGV','UFR','fauteuil roulant'],
        images:[], videos:[], likes:['user-002'],
        active:true, featured:false,
        createdAt: new Date(Date.now()-86400000*7).toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    this.set(this.C.PUBLICATIONS, pubs);

    // ── Hôtels ──────────────────────────────────────────────
    const hotels = [
      {
        id:'hotel-001', name:'Hôtel Mercure Nice Centre',
        city:'Nice', address:'91 Quai des États-Unis, 06300 Nice',
        stars:4, accessibilityScore:5, price:'€€€',
        description:'Hôtel 4★ sur la Promenade des Anglais. Aménagements PMR exemplaires, vue mer depuis les chambres adaptées.',
        phone:'04 93 80 00 00', website:'https://www.mercure.com', image:null,
        handicapTypes:['moteur','visuel','auditif'],
        amenities:{ elevator:true, ramp:true, adaptedRoom:true, accessibleShower:true, tactileGuidance:false, trainedStaff:true, hearingLoop:true, wheelchairAccess:true, parkingPMR:true, poolAccess:false },
        active:true, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
      },
      {
        id:'hotel-002', name:'Novotel Paris Tour Eiffel',
        city:'Paris', address:'61 Quai de Grenelle, 75015 Paris',
        stars:4, accessibilityScore:4, price:'€€€',
        description:'Face à la Tour Eiffel, chambres PMR avec vue. Accès piscine adapté et guidage tactile au sol.',
        phone:'01 40 58 20 00', website:'https://www.novotel.com', image:null,
        handicapTypes:['moteur','visuel'],
        amenities:{ elevator:true, ramp:true, adaptedRoom:true, accessibleShower:true, tactileGuidance:true, trainedStaff:true, hearingLoop:false, wheelchairAccess:true, parkingPMR:true, poolAccess:true },
        active:true, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
      },
      {
        id:'hotel-003', name:'Ibis Styles Lyon Centre Perrache',
        city:'Lyon', address:'4 Cours de Verdun, 69002 Lyon',
        stars:3, accessibilityScore:4, price:'€€',
        description:'Au cœur de Lyon, idéal pour les petits budgets. Équipements accessibilité complets, proche gare TGV.',
        phone:'04 78 37 79 79', website:'https://www.ibis.com', image:null,
        handicapTypes:['moteur','auditif'],
        amenities:{ elevator:true, ramp:true, adaptedRoom:true, accessibleShower:true, tactileGuidance:false, trainedStaff:true, hearingLoop:true, wheelchairAccess:true, parkingPMR:false, poolAccess:false },
        active:true, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
      },
      {
        id:'hotel-004', name:'Sofitel Marseille Vieux-Port',
        city:'Marseille', address:'36 Bd Charles Livon, 13007 Marseille',
        stars:5, accessibilityScore:5, price:'€€€€',
        description:'Palace 5★ avec vue sur le Vieux-Port. Accessibilité luxury : spa adapté, guidage tactile complet, personnel hautement formé.',
        phone:'04 91 15 59 00', website:'https://www.sofitel.com', image:null,
        handicapTypes:['moteur','visuel','auditif','cognitif'],
        amenities:{ elevator:true, ramp:true, adaptedRoom:true, accessibleShower:true, tactileGuidance:true, trainedStaff:true, hearingLoop:true, wheelchairAccess:true, parkingPMR:true, poolAccess:true },
        active:true, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
      },
      {
        id:'hotel-005', name:'Best Western Bordeaux Gare Saint-Jean',
        city:'Bordeaux', address:'1 Rue de la Benauge, 33100 Bordeaux',
        stars:3, accessibilityScore:3, price:'€€',
        description:'À deux pas de la gare TGV Bordeaux. Accès fauteuil, parking PMR. Personnel à sensibiliser davantage.',
        phone:'05 57 02 72 72', website:'https://www.bestwestern.fr', image:null,
        handicapTypes:['moteur'],
        amenities:{ elevator:true, ramp:true, adaptedRoom:true, accessibleShower:false, tactileGuidance:false, trainedStaff:false, hearingLoop:false, wheelchairAccess:true, parkingPMR:true, poolAccess:false },
        active:true, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
      },
      {
        id:'hotel-006', name:'La Calade Boutique Hôtel & Spa – Arles',
        city:'Arles', address:'Place du Forum, 13200 Arles',
        stars:4, accessibilityScore:5, price:'€€€',
        description:'Boutique hôtel provençal spécialisé en accueil handicap. Spa entièrement accessible, jardins de plain-pied, ambiance zen.',
        phone:'04 90 96 11 89', website:'#', image:null,
        handicapTypes:['moteur','visuel','auditif','cognitif'],
        amenities:{ elevator:true, ramp:true, adaptedRoom:true, accessibleShower:true, tactileGuidance:true, trainedStaff:true, hearingLoop:true, wheelchairAccess:true, parkingPMR:true, poolAccess:true },
        active:true, createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
      },
    ];
    this.set(this.C.HOTELS, hotels);

    // ── Commentaires ─────────────────────────────────────────
    const comments = [
      {
        id:'com-001', publicationId:'pub-001', userId:'user-002',
        content:'Merci pour ce retour ! J\'ai justement prévu d\'aller à Nice en mars. Quelle chambre PMR recommandez-vous ?',
        likes:['user-001'], parentId:null, active:true, reported:false,
        createdAt:new Date(Date.now()-86400000*4).toISOString(), updatedAt:new Date().toISOString(),
      },
      {
        id:'com-002', publicationId:'pub-001', userId:'user-001',
        content:'La chambre 205 au 2ème étage est parfaite ! L\'ascenseur est juste en face, le couloir très large. Bonne visite !',
        likes:['user-002','user-003'], parentId:'com-001', active:true, reported:false,
        createdAt:new Date(Date.now()-86400000*3).toISOString(), updatedAt:new Date().toISOString(),
      },
      {
        id:'com-003', publicationId:'pub-002', userId:'user-003',
        content:'Je confirme ! J\'y suis allée avec ma mère malvoyante, le personnel était vraiment attentionné et bien formé.',
        likes:['user-001','user-002'], parentId:null, active:true, reported:false,
        createdAt:new Date(Date.now()-86400000*8).toISOString(), updatedAt:new Date().toISOString(),
      },
    ];
    this.set(this.C.COMMENTS, comments);

    // ── Messages / Q&R ───────────────────────────────────────
    const messages = [
      {
        id:'msg-001', userId:'user-001',
        subject:'Problème de connexion',
        content:'Bonjour, j\'ai du mal à me connecter depuis mon téléphone. L\'application se bloque au chargement.',
        response:'Bonjour Sophie ! Le problème venait d\'un cache navigateur. Videz le cache (Réglages > Safari/Chrome > Données de navigation) puis réessayez. N\'hésitez pas à nous recontacter !',
        status:'responded', archived:false,
        createdAt:new Date(Date.now()-86400000*2).toISOString(), updatedAt:new Date().toISOString(),
      },
      {
        id:'msg-002', userId:'user-002',
        subject:'Suggestion : ajouter les offices de tourisme',
        content:'Serait-il possible d\'ajouter une catégorie "Office de tourisme" pour signaler ceux qui sont vraiment accessibles ?',
        response:null, status:'pending', archived:false,
        createdAt:new Date(Date.now()-86400000*1).toISOString(), updatedAt:new Date().toISOString(),
      },
    ];
    this.set(this.C.MESSAGES, messages);

    // ── FAQ ──────────────────────────────────────────────────
    const faq = [
      {
        id:'faq-1',
        question:'Comment publier une recommandation de lieu accessible ?',
        answer:'Connectez-vous, puis cliquez sur "+ Nouvelle publication" dans la section Publications. Remplissez le formulaire avec le nom du lieu, sa description, sa note d\'accessibilité et ajoutez des photos si possible.',
        category:'utilisation', active:true,
        createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
      },
      {
        id:'faq-2',
        question:'Qui peut s\'inscrire sur RouteLibre ?',
        answer:'Tout le monde ! La plateforme est ouverte aux personnes handicapées, aidants, familles, professionnels du tourisme souhaitant améliorer leur accessibilité.',
        category:'général', active:true,
        createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
      },
      {
        id:'faq-3',
        question:'Comment contacter l\'équipe ?',
        answer:'Utilisez la section "Communauté" puis l\'onglet "Questions & Réponses". Notre équipe répond généralement sous 24h.',
        category:'contact', active:true,
        createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
      },
      {
        id:'faq-4',
        question:'Les notes d\'accessibilité sont-elles vérifiées ?',
        answer:'Les notes sont attribuées par notre communauté et vérifiées par nos modérateurs. Une note de 5/5 signifie que l\'endroit est exemplaire sur tous les critères d\'accessibilité.',
        category:'utilisation', active:true,
        createdAt:new Date().toISOString(), updatedAt:new Date().toISOString(),
      },
    ];
    this.set(this.C.FAQ, faq);

    // ── Onglets navbar personnalisés ─────────────────────────
    const navTabs = [
      {
        id: 'ntab-1',
        label: 'Offices de tourisme',
        icon: '🗺️',
        slug: 'offices-tourisme',
        description: 'Offices de tourisme accessibles répertoriés par notre communauté.',
        active: true,
        order: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    this.set(this.C.NAV_TABS, navTabs);

    // ── Entrées démo ─────────────────────────────────────────
    const navEntries = [
      {
        id: 'ne-001', tabId: 'ntab-1',
        name: 'Office de Tourisme de Draguignan',
        address: '2 Avenue Lazare Carnot', city: 'Draguignan', postalCode: '83300',
        phone: '04 98 10 51 05', website: 'https://www.dracenie.com',
        photo: '', rating: 4,
        description: 'Accueil PMR, plan en grands caractères, boucle magnétique disponible.',
        active: true,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      },
      {
        id: 'ne-002', tabId: 'ntab-1',
        name: 'Office de Tourisme de Fréjus',
        address: '249 Rue Jean Jaurès', city: 'Fréjus', postalCode: '83600',
        phone: '04 94 51 83 83', website: 'https://www.frejus.fr',
        photo: '', rating: 5,
        description: 'Accès fauteuil roulant, personnel formé LSF, documents Braille sur demande.',
        active: true,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
      },
    ];
    this.set(this.C.NAV_ENTRIES, navEntries);

    // ── Médias utilisateurs (photos / vidéos par lieu) ──────────
    const entryMedia = [
      {
        id:'em-001', entryId:'ne-001', tabId:'ntab-1', userId:'user-002', userPseudo:'sophie_var',
        type:'photo', data:'',
        caption:"Hall d'entrée avec rampe amovible bien signalée",
        active:true,
        createdAt:new Date(Date.now()-86400000*2).toISOString(),
        updatedAt:new Date().toISOString(),
      },
      {
        id:'em-002', entryId:'ne-001', tabId:'ntab-1', userId:'user-003', userPseudo:'thomas_pmr',
        type:'video', data:'https://www.youtube.com/embed/jNQXAC9IVRw',
        caption:"Visite courte de l'accueil accessible",
        active:true,
        createdAt:new Date(Date.now()-86400000*1).toISOString(),
        updatedAt:new Date().toISOString(),
      },
      {
        id:'em-003', entryId:'ne-002', tabId:'ntab-1', userId:'user-002', userPseudo:'sophie_var',
        type:'photo', data:'',
        caption:"Parking PMR à 50m de l'entrée principale",
        active:false,
        createdAt:new Date(Date.now()-3600000*5).toISOString(),
        updatedAt:new Date().toISOString(),
      },
    ];
    this.set(this.C.ENTRY_MEDIA, entryMedia);

    // ── Vidéos autonomes ────────────────────────────────────────
    const videos = [
      {
        id:'vid-001', userId:'user-002', userPseudo:'sophie_var',
        title:'Accès fauteuil à la Gare de Lyon',
        url:'https://www.youtube.com/embed/jNQXAC9IVRw',
        caption:"Démonstration complète de l'accès PMR depuis le parvis.",
        active:true,
        createdAt:new Date(Date.now()-86400000*4).toISOString(),
        updatedAt:new Date().toISOString(),
      },
      {
        id:'vid-002', userId:'user-003', userPseudo:'thomas_pmr',
        title:"Musée d'Orsay – visite tactile",
        url:'https://www.youtube.com/embed/dQw4w9WgXcQ',
        caption:'Une visite guidée pour les personnes malvoyantes.',
        active:true,
        createdAt:new Date(Date.now()-86400000*2).toISOString(),
        updatedAt:new Date().toISOString(),
      },
    ];
    this.set(this.C.VIDEOS, videos);

    this.setSetting('initialized', true);
    this.setSetting('version', '1.2.0');
    console.log('✅ RouteLibre — Données de démo initialisées');
  },
  // ── Migrations — appliquées à chaque chargement si nécessaire ──
  migrate() {
    const v = this.getSetting('version') || '1.0.0';

    // Migration 1.0.0 → 1.1.0 : ajout onglets nav + entrées + médias
    if (v === '1.0.0') {
      console.log('🔄 Migration 1.0.0 → 1.1.0 : ajout NAV_TABS, NAV_ENTRIES, ENTRY_MEDIA');

      // Onglet démo
      if (!this.get(this.C.NAV_TABS).length) {
        const now = new Date().toISOString();
        this.set(this.C.NAV_TABS, [{
          id:'ntab-1', label:'Offices de tourisme', icon:'🗺️',
          slug:'offices-tourisme',
          description:'Offices de tourisme accessibles répertoriés par notre communauté.',
          active:true, order:1, createdAt:now, updatedAt:now,
        }]);
      }

      // Entrées démo
      if (!this.get(this.C.NAV_ENTRIES).length) {
        const now = new Date().toISOString();
        this.set(this.C.NAV_ENTRIES, [
          {
            id:'ne-001', tabId:'ntab-1',
            name:'Office de Tourisme de Draguignan',
            address:'2 Avenue Lazare Carnot', city:'Draguignan', postalCode:'83300',
            phone:'04 98 10 51 05', website:'https://www.dracenie.com',
            photo:'', rating:4,
            description:"Accueil PMR, plan en grands caractères, boucle magnétique disponible.",
            active:true, createdAt:now, updatedAt:now,
          },
          {
            id:'ne-002', tabId:'ntab-1',
            name:'Office de Tourisme de Fréjus',
            address:'249 Rue Jean Jaurès', city:'Fréjus', postalCode:'83600',
            phone:'04 94 51 83 83', website:'https://www.frejus.fr',
            photo:'', rating:5,
            description:"Accès fauteuil roulant, personnel formé LSF, documents Braille sur demande.",
            active:true, createdAt:now, updatedAt:now,
          },
        ]);
      }

      // Médias démo
      if (!this.get(this.C.ENTRY_MEDIA).length) {
        const now = new Date().toISOString();
        this.set(this.C.ENTRY_MEDIA, [
          {
            id:'em-001', entryId:'ne-001', tabId:'ntab-1',
            userId:'user-002', userPseudo:'sophie_var',
            type:'photo', data:'',
            caption:"Hall d'entrée avec rampe amovible bien signalée",
            active:true, createdAt:now, updatedAt:now,
          },
          {
            id:'em-002', entryId:'ne-001', tabId:'ntab-1',
            userId:'user-003', userPseudo:'thomas_pmr',
            type:'video', data:'https://www.youtube.com/embed/jNQXAC9IVRw',
            caption:"Visite courte de l'accueil accessible",
            active:true, createdAt:now, updatedAt:now,
          },
        ]);
      }

      this.setSetting('version', '1.1.0');
      console.log('✅ Migration 1.1.0 terminée');
    }

    // Migration 1.1.0 → 1.2.0 : ajout collection VIDEOS autonomes
    if (v === '1.1.0') {
      console.log('🔄 Migration 1.1.0 → 1.2.0 : ajout VIDEOS');
      if (!this.get(this.C.VIDEOS).length) {
        const now = new Date().toISOString();
        this.set(this.C.VIDEOS, [
          {
            id:'vid-001', userId:'user-002', userPseudo:'sophie_var',
            title:'Accès fauteuil à la Gare de Lyon',
            url:'https://www.youtube.com/embed/jNQXAC9IVRw',
            caption:"Démonstration complète de l'accès PMR depuis le parvis.",
            active:true, createdAt:now, updatedAt:now,
          },
          {
            id:'vid-002', userId:'user-003', userPseudo:'thomas_pmr',
            title:"Musée d'Orsay – visite tactile",
            url:'https://www.youtube.com/embed/dQw4w9WgXcQ',
            caption:'Une visite guidée pour les personnes malvoyantes.',
            active:true, createdAt:now, updatedAt:now,
          },
        ]);
      }
      this.setSetting('version', '1.2.0');
      console.log('✅ Migration 1.2.0 terminée');
    }
  },


};
