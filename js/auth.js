/**
 * AccessVoyage - Système d'Authentification
 * Gestion complète des utilisateurs : inscription, connexion, déconnexion
 * Session persistante via localStorage
 * ============================================================
 */

const Auth = {

  // ── État courant ─────────────────────────────────────────────
  currentUser: null,

  // ── Initialiser depuis la session ────────────────────────────
  init() {
    const session = DB.getSession();
    if (session && session.userId) {
      const user = DB.byId(DB.C.USERS, session.userId);
      if (user && user.active && !user.banned) {
        this.currentUser = user;
      } else {
        DB.setSession(null);
      }
    }
  },

  // ── Inscription ──────────────────────────────────────────────
  register(data) {
    const { firstName, lastName, pseudo, email, password, confirmPassword, avatar } = data;

    // Validations
    if (!firstName?.trim()) return { ok: false, error: 'Le prénom est requis.' };
    if (!lastName?.trim())  return { ok: false, error: 'Le nom est requis.' };
    if (!pseudo?.trim())    return { ok: false, error: 'Le pseudo est requis.' };
    if (!email?.trim())     return { ok: false, error: 'L\'adresse mail est requise.' };
    if (!this.isValidEmail(email)) return { ok: false, error: 'Format d\'adresse mail invalide.' };
    if (!password)          return { ok: false, error: 'Le mot de passe est requis.' };
    if (password.length < 8) return { ok: false, error: 'Le mot de passe doit contenir au moins 8 caractères.' };
    if (password !== confirmPassword) return { ok: false, error: 'Les mots de passe ne correspondent pas.' };

    // Vérifier email et pseudo uniques
    if (DB.first(DB.C.USERS, { email: email.toLowerCase().trim() })) {
      return { ok: false, error: 'Cete adresse mail est déjà utilisée.' };
    }
    if (DB.first(DB.C.USERS, { pseudo: pseudo.trim() })) {
      return { ok: false, error: 'Ce pseudo est déjà pris.' };
    }

    // Créer l'utilisateur
    const user = DB.insert(DB.C.USERS, {
      firstName: firstName.trim(),
      lastName:  lastName.trim(),
      pseudo:    pseudo.trim(),
      email:     email.toLowerCase().trim(),
      password:  DB.hashPwd(password),
      role:      'user',
      avatar:    avatar || null,
      bio:       '',
      active:    true,
      banned:    false,
    });

    // Démarrer la session
    this._startSession(user);
    return { ok: true, user };
  },

  // ── Connexion ────────────────────────────────────────────────
  login(email, password) {
    if (!email?.trim() || !password) {
      return { ok: false, error: 'Adresse mail et mot de passe requis.' };
    }

    const user = DB.first(DB.C.USERS, { email: email.toLowerCase().trim() });
    if (!user) return { ok: false, error: 'Adresse mail ou mot de passe incorrect.' };
    if (!DB.checkPwd(password, user.password)) {
      return { ok: false, error: 'Adresse mail ou mot de passe incorrect.' };
    }
    if (!user.active) return { ok: false, error: 'Compte désactivé. Contactez l\'administration.' };
    if (user.banned)  return { ok: false, error: 'Compte suspendu. Contactez l\'administration.' };

    this._startSession(user);
    return { ok: true, user };
  },

  // ── Déconnexion ──────────────────────────────────────────────
  logout() {
    this.currentUser = null;
    DB.setSession(null);
  },

  // ── Mise à jour du profil ────────────────────────────────────
  updateProfile(userId, changes) {
    if (!this.currentUser || this.currentUser.id !== userId) {
      return { ok: false, error: 'Non autorisé.' };
    }
    // Ne pas permettre de changer le rôle via cette méthode
    const safe = { ...changes };
    delete safe.role;
    delete safe.id;
    delete safe.password;

    const updated = DB.update(DB.C.USERS, userId, safe);
    if (updated) {
      this.currentUser = updated;
      const session = DB.getSession();
      DB.setSession({ ...session, updatedAt: new Date().toISOString() });
    }
    return { ok: !!updated, user: updated };
  },

  // ── Changer le mot de passe ──────────────────────────────────
  changePassword(userId, oldPwd, newPwd) {
    const user = DB.byId(DB.C.USERS, userId);
    if (!user) return { ok: false, error: 'Utilisateur introuvable.' };
    if (!DB.checkPwd(oldPwd, user.password)) {
      return { ok: false, error: 'Mot de passe actuel incorrect.' };
    }
    if (newPwd.length < 8) {
      return { ok: false, error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' };
    }
    DB.update(DB.C.USERS, userId, { password: DB.hashPwd(newPwd) });
    return { ok: true };
  },

  // ── Vérifications ────────────────────────────────────────────
  isLoggedIn()  { return !!this.currentUser; },
  isAdmin()     { return this.currentUser?.role === 'admin'; },
  isSubAdmin()  { return ['admin','subadmin'].includes(this.currentUser?.role); },
  canModerate() { return this.isSubAdmin(); },

  // ── Interne : démarrer une session ───────────────────────────
  _startSession(user) {
    this.currentUser = user;
    DB.setSession({
      userId:    user.id,
      role:      user.role,
      startedAt: new Date().toISOString(),
    });
  },

  // ── Validation email ─────────────────────────────────────────
  isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  },
};
