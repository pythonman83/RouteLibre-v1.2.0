/**
 * RouteLibre - Panneau d'Administration
 * Gestion complète : utilisateurs, publications, messages, FAQ, statistiques
 * Accessible uniquement aux rôles admin et subadmin
 * ============================================================
 */

const AdminPanel = {

  activeTab: 'stats',

  render(el) {
    if (!Auth.canModerate()) { location.hash='home'; return; }

    el.innerHTML = `
    <div class="container-fluid py-4">
      <div class="row g-0">
        <!-- Sidebar Admin -->
        <div class="col-md-3 col-lg-2 mb-4 mb-md-0">
          <nav class="admin-sidebar card" aria-label="Navigation administration">
            <div class="admin-sidebar-header p-3 text-center">
              <span aria-hidden="true" class="fs-2">⚙️</span>
              <h1 class="h6 mt-1 mb-0">Administration</h1>
              <small class="text-muted">${Auth.isAdmin() ? 'Administrateur' : 'Modérateur'}</small>
            </div>
            <ul class="nav flex-column p-2" role="list">
              ${this.sidebarItem('stats',        '📊','Tableau de bord')}
              ${this.sidebarItem('users',        '👥','Utilisateurs')}
              ${this.sidebarItem('publications', '📝','Publications')}
              ${this.sidebarItem('messages',     '✉️','Messages')}
              ${this.sidebarItem('hotels',       '🏨','Hôtels')}
              ${this.sidebarItem('faq',          '❓','FAQ')}
              ${this.sidebarItem('videos', '🎬','Vidéos')}
              ${this.sidebarItem('offices', '🗺️','Offices de tourisme')}
              ${Auth.isAdmin() ? this.sidebarItem('navtabs', '🧭','Onglets Nav') : ''}
            </ul>
          </nav>
        </div>

        <!-- Contenu admin -->
        <div class="col-md-9 col-lg-10 ps-md-4">
          <div id="admin-content" aria-live="polite" aria-label="Contenu administration">
            ${this.renderStats()}
          </div>
        </div>
      </div>
    </div>`;

    // Initialisation des graphiques du tableau de bord
    this.bindStatsEvents();

    // Événements sidebar
    document.querySelectorAll('.admin-nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab;
        this.activeTab = tab;
        document.querySelectorAll('.admin-nav-btn').forEach(b => {
          b.classList.toggle('active', b.dataset.tab === tab);
          b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false');
        });
        const content = document.getElementById('admin-content');
        switch(tab) {
          case 'stats':        content.innerHTML = this.renderStats(); this.bindStatsEvents(); break;
          case 'users':        content.innerHTML = this.renderUsers(); this.bindUsersEvents(); break;
          case 'publications': content.innerHTML = this.renderPublications(); this.bindPubsEvents(); break;
          case 'messages':     content.innerHTML = this.renderMessages(); this.bindMessagesEvents(); break;
          case 'hotels':       content.innerHTML = this.renderHotels(); this.bindHotelsEvents(); break;
          case 'faq':          content.innerHTML = this.renderFAQ(); this.bindFAQEvents(); break;
          case 'videos':       content.innerHTML = this.renderAdminVideos(); this.bindAdminVideosEvents(); break;
          case 'offices':      content.innerHTML = this.renderOfficesTourisme(); this.bindOfficesTourismeEvents(); break;
          case 'navtabs':     content.innerHTML = this.renderNavTabs(); this.bindNavTabsEvents(); break;
        }
      });
    });
  },

  sidebarItem(tab, icon, label) {
    const active  = this.activeTab === tab ? 'active' : '';
    const current = this.activeTab === tab ? 'page' : 'false';
    return `<li role="listitem">
      <button class="admin-nav-btn nav-link w-100 text-start ${active}"
              data-tab="${tab}"
              aria-current="${current}">
        <span aria-hidden="true">${icon}</span> ${label}
      </button>
    </li>`;
  },

  // ── Tableau de bord ──────────────────────────────────────────
  renderStats() {
    const usersCount   = DB.count(DB.C.USERS);
    const pubsCount    = DB.count(DB.C.PUBLICATIONS);
    const activeCount  = DB.where(DB.C.PUBLICATIONS, { active:true }).length;
    const hotelsCount  = DB.count(DB.C.HOTELS);
    const commentsCount= DB.count(DB.C.COMMENTS);
    const msgsCount    = DB.where(DB.C.MESSAGES, { status:'pending' }).length;
    const recentUsers  = DB.get(DB.C.USERS).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5);
    const recentPubs   = DB.get(DB.C.PUBLICATIONS).filter(p=>p.active).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).slice(0,5);

    return `
    <div role="region" aria-label="Tableau de bord administration">
      <h2 class="h4 mb-4">📊 Tableau de bord</h2>

      <!-- KPIs -->
      <div class="row g-3 mb-5">
        ${this.kpiCard('👥','Utilisateurs',usersCount,'text-primary')}
        ${this.kpiCard('📝','Publications',pubsCount,'text-success')}
        ${this.kpiCard('🏨','Hôtels',hotelsCount,'text-warning')}
        ${this.kpiCard('💬','Commentaires',commentsCount,'text-info')}
        ${this.kpiCard('✅','Pubs actives',activeCount,'text-success')}
        ${this.kpiCard('⏳','Messages en attente',msgsCount,'text-danger')}
      </div>

      <!-- ── Graphiques statistiques temps réel ── -->
      <div class="row g-4 mb-5" aria-label="Graphiques statistiques">

        <!-- Barres : Publications / mois -->
        <div class="col-md-6">
          <div class="card h-100">
            <div class="card-body">
              <h3 class="h6 mb-3 d-flex align-items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" style="flex-shrink:0">
                  <rect x="1"   y="9" width="3" height="6" rx="1" fill="#0F766E"/>
                  <rect x="6.5" y="5" width="3" height="10" rx="1" fill="#0F766E"/>
                  <rect x="12"  y="2" width="3" height="13" rx="1" fill="#F59E0B"/>
                  <line x1="0" y1="15.2" x2="16" y2="15.2" stroke="#CBD5E1" stroke-width="1"/>
                </svg>
                Publications / mois
              </h3>
              <div style="background:#E6FAF6;border-radius:.6rem;padding:.65rem .65rem .25rem">
                <svg id="chart-bar-svg" width="100%" height="110"
                     viewBox="0 0 400 110" preserveAspectRatio="none"
                     style="display:block;overflow:visible"
                     role="img" aria-label="Histogramme publications par mois">
                  <line x1="0" y1="90" x2="400" y2="90" stroke="#80CBC4" stroke-width="1"/>
                  <line x1="0" y1="60" x2="400" y2="60" stroke="#B2DFDB" stroke-width="0.6" stroke-dasharray="3,3"/>
                  <line x1="0" y1="30" x2="400" y2="30" stroke="#B2DFDB" stroke-width="0.6" stroke-dasharray="3,3"/>
                  <g id="chart-bar-bars"></g>
                </svg>
                <div id="chart-bar-labels"
                     style="display:flex;justify-content:space-around;margin-top:.15rem"
                     aria-hidden="true"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Donut : Répartition catégories -->
        <div class="col-md-6">
          <div class="card h-100">
            <div class="card-body">
              <h3 class="h6 mb-3 d-flex align-items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" style="flex-shrink:0">
                  <circle cx="8" cy="8" r="6" stroke="#0F766E" stroke-width="2" fill="none"/>
                  <path d="M8 2A6 6 0 0 1 14 8" stroke="#F59E0B" stroke-width="2.5" fill="none" stroke-linecap="round"/>
                  <circle cx="8" cy="8" r="2.5" fill="white" stroke="#CBD5E1" stroke-width=".5"/>
                </svg>
                Répartition catégories
              </h3>
              <div style="display:flex;align-items:center;gap:1.25rem">
                <svg id="chart-donut-svg" width="130" height="130" viewBox="0 0 130 130"
                     style="flex-shrink:0"
                     role="img" aria-label="Anneau de répartition par catégorie">
                  <circle cx="65" cy="65" r="48" fill="none" stroke="#E8F5F3" stroke-width="26"/>
                  <g id="chart-donut-segs"
                     style="transform:rotate(-90deg);transform-origin:65px 65px"></g>
                  <circle cx="65" cy="65" r="33" fill="white"/>
                  <text id="chart-donut-total"
                        x="65" y="62"
                        text-anchor="middle"
                        font-size="15" font-weight="700"
                        fill="#0F766E"
                        font-family="var(--font-heading,serif)"></text>
                  <text x="65" y="75"
                        text-anchor="middle"
                        font-size="9" fill="#94A3B8"
                        font-family="var(--font-body,sans-serif)">publications</text>
                </svg>
                <div id="chart-donut-legend" style="flex:1;min-width:0"></div>
              </div>
            </div>
          </div>
        </div>

      </div><!-- /graphiques -->

      <!-- Activité récente -->
      <div class="row g-4">
        <div class="col-md-6">
          <div class="card">
            <div class="card-header">
              <h3 class="h6 mb-0">👥 Derniers inscrits</h3>
            </div>
            <div class="card-body p-0">
              <div class="table-responsive">
                <table class="table table-hover mb-0" aria-label="Derniers utilisateurs inscrits">
                  <thead>
                    <tr><th scope="col">Pseudo</th><th scope="col">Rôle</th><th scope="col">Date</th></tr>
                  </thead>
                  <tbody>
                    ${recentUsers.map(u => `
                    <tr>
                      <td>${App.esc(u.pseudo)}</td>
                      <td><span class="badge ${u.role==='admin'?'bg-danger':u.role==='subadmin'?'bg-warning text-dark':'bg-secondary'}">${u.role}</span></td>
                      <td><small>${new Date(u.createdAt).toLocaleDateString('fr-FR')}</small></td>
                    </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
        <div class="col-md-6">
          <div class="card">
            <div class="card-header">
              <h3 class="h6 mb-0">📝 Dernières publications</h3>
            </div>
            <div class="card-body p-0">
              <div class="table-responsive">
                <table class="table table-hover mb-0" aria-label="Dernières publications">
                  <thead>
                    <tr><th scope="col">Titre</th><th scope="col">Auteur</th><th scope="col">Note</th></tr>
                  </thead>
                  <tbody>
                    ${recentPubs.map(p => {
                      const u = DB.byId(DB.C.USERS, p.userId);
                      return `<tr>
                        <td><a href="#pub/${p.id}" class="text-decoration-none small">${App.esc(p.title).substr(0,30)}…</a></td>
                        <td><small>${App.esc(u?.pseudo||'?')}</small></td>
                        <td>${'⭐'.repeat(p.accessibilityScore)}</td>
                      </tr>`;
                    }).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>`;
  },

  kpiCard(icon, label, value, colorClass) {
    return `
    <div class="col-6 col-md-4 col-lg-2">
      <div class="kpi-card card text-center p-3">
        <div class="fs-3" aria-hidden="true">${icon}</div>
        <div class="kpi-value ${colorClass} fw-bold fs-4">${value}</div>
        <div class="kpi-label small text-muted">${label}</div>
      </div>
    </div>`;
  },

  // ── Graphiques du tableau de bord (barres + donut) ────────────
  // Lit les données réelles depuis DB (localStorage), génère les SVG
  // et s'adapte automatiquement à toutes les publications et catégories
  bindStatsEvents() {
    const MOIS = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];

    // ── Sécurité : éléments pas encore dans le DOM ──────────────
    const barsG  = document.getElementById('chart-bar-bars');
    const labDiv = document.getElementById('chart-bar-labels');
    const segsG  = document.getElementById('chart-donut-segs');
    const legDiv = document.getElementById('chart-donut-legend');
    const totEl  = document.getElementById('chart-donut-total');
    if (!barsG || !labDiv || !segsG || !legDiv) return;

    // ══════════════════════════════════════════════════════════════
    //  GRAPHIQUE BARRES — publications par mois (7 derniers mois)
    // ══════════════════════════════════════════════════════════════
    const pubs = DB.get(DB.C.PUBLICATIONS).filter(p => p.active);
    const now  = new Date();

    // Construit un tableau des 7 derniers mois
    const barData = [];
    for (let i = 6; i >= 0; i--) {
      const ref = new Date(now.getFullYear(), now.getMonth() - i, 1);
      // Compte les publications créées ce mois-là
      const cnt = pubs.filter(p => {
        const d = new Date(p.createdAt);
        return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth();
      }).length;
      barData.push({
        mois:      MOIS[ref.getMonth()],
        cnt,
        isCurrent: i === 0,   // dernier = mois en cours → barre amber
      });
    }

    // Rendu SVG barres
    const W = 400, H = 90, n = barData.length;
    const padX   = 12;
    const slot   = (W - 2 * padX) / n;
    const barW   = Math.round(slot * 0.58);
    const gapW   = slot - barW;
    const maxVal = Math.max(...barData.map(d => d.cnt), 1);

    let barsSVG = '';
    barData.forEach((d, i) => {
      const fill = d.isCurrent ? '#F59E0B' : '#0F766E';
      const h    = Math.max(3, Math.round((d.cnt / maxVal) * H));
      const x    = Math.round(padX + i * slot + gapW / 2);
      const y    = H - h;
      const r    = Math.min(3, barW / 2);
      // Path avec coins supérieurs arrondis uniquement
      const path = `M${x+r},${y} H${x+barW-r} Q${x+barW},${y} ${x+barW},${y+r} V${H} H${x} V${y+r} Q${x},${y} ${x+r},${y}`;
      barsSVG += `
        <path d="${path}" fill="${fill}">
          <animate attributeName="opacity" from="0" to="1" dur=".35s" begin="${(i * 0.07).toFixed(2)}s" fill="freeze"/>
          <animateTransform attributeName="transform" type="translate"
            from="0,${h}" to="0,0"
            dur=".4s" begin="${(i * 0.07).toFixed(2)}s" fill="freeze" additive="sum"/>
        </path>`;
      // Valeur numérique au-dessus (seulement si > 0)
      if (d.cnt > 0) {
        barsSVG += `<text x="${(x + barW / 2).toFixed(1)}" y="${y - 3}"
          text-anchor="middle" font-size="8"
          fill="${fill}" font-weight="700"
          font-family="var(--font-body,Nunito,sans-serif)">${d.cnt}</text>`;
      }
    });
    barsG.innerHTML = barsSVG;

    // Labels des mois sous le graphique
    labDiv.innerHTML = barData.map(d =>
      `<span style="flex:1;text-align:center;font-size:.62rem;
        color:${d.isCurrent ? '#F59E0B' : 'var(--text-muted,#64748B)'};
        font-weight:${d.isCurrent ? '700' : '400'};
        font-family:var(--font-body,Nunito,sans-serif)">${d.mois}</span>`
    ).join('');

    // ══════════════════════════════════════════════════════════════
    //  GRAPHIQUE DONUT — répartition par catégorie réelle
    // ══════════════════════════════════════════════════════════════
    const cats  = DB.get(DB.C.CATEGORIES);
    const total = pubs.length || 1;

    // Compte les publications par catégorie
    const byCat = {};
    pubs.forEach(p => { byCat[p.category] = (byCat[p.category] || 0) + 1; });

    // Construit les segments (uniquement catégories présentes, max 7)
    let donutData = cats
      .filter(c => byCat[c.id] > 0)
      .map(c => ({
        label: c.name,
        icon:  c.icon,
        color: c.color,
        cnt:   byCat[c.id],
        pct:   Math.round((byCat[c.id] / total) * 100),
      }))
      .sort((a, b) => b.cnt - a.cnt)
      .slice(0, 7);

    // Ajuste pour que la somme soit exactement 100 %
    if (donutData.length > 0) {
      const sumPct = donutData.reduce((s, d) => s + d.pct, 0);
      donutData[0].pct += (100 - sumPct);
    }

    // Rendu SVG anneau (stroke-dasharray sur cercle r=48)
    const r    = 48, cx = 65, cy = 65;
    const circ = 2 * Math.PI * r;   // ≈ 301.6
    let offset = 0;
    let segsSVG = '';

    donutData.forEach((seg, i) => {
      const dash = (seg.pct / 100) * circ;
      const gap  = circ - dash;
      segsSVG += `
        <circle cx="${cx}" cy="${cy}" r="${r}"
          fill="none" stroke="${seg.color}" stroke-width="26"
          stroke-dasharray="${dash.toFixed(2)} ${gap.toFixed(2)}"
          stroke-dashoffset="${(-offset).toFixed(2)}"
          stroke-linecap="butt">
          <animate attributeName="stroke-dasharray"
            from="0 ${circ.toFixed(2)}"
            to="${dash.toFixed(2)} ${gap.toFixed(2)}"
            dur=".55s" begin="${(i * 0.1).toFixed(2)}s" fill="freeze"/>
        </circle>`;
      offset += dash;
    });
    segsG.innerHTML = segsSVG;

    // Total central
    if (totEl) totEl.textContent = pubs.length;

    // Légende
    legDiv.innerHTML = donutData.map(seg =>
      `<div style="display:flex;align-items:center;gap:.45rem;margin-bottom:.3rem;font-size:.8rem">
        <span style="width:10px;height:10px;border-radius:50%;background:${seg.color};
          flex-shrink:0;display:inline-block"></span>
        <span style="color:var(--text-secondary,#334155)">${seg.icon} ${App.esc(seg.label)}</span>
        <span style="margin-left:auto;font-weight:700;color:${seg.color}">${seg.pct}%</span>
      </div>`
    ).join('');
  },

  // ── Gestion Utilisateurs ──────────────────────────────────────
  renderUsers() {
    const users = DB.get(DB.C.USERS);
    return `
    <div role="region" aria-label="Gestion des utilisateurs">
      <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 class="h4 mb-0">👥 Gestion des utilisateurs</h2>
        <button class="btn btn-accent btn-sm" id="btn-new-user">+ Nouvel utilisateur</button>
      </div>
      <div class="card">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0" aria-label="Liste des utilisateurs">
              <thead class="table-dark">
                <tr>
                  <th scope="col">Utilisateur</th>
                  <th scope="col">Adresse mail</th>
                  <th scope="col">Rôle</th>
                  <th scope="col">Statut</th>
                  <th scope="col">Inscrit le</th>
                  <th scope="col"><span class="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody id="users-table-body">
                ${users.map(u => this.userRow(u)).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;
  },

  userRow(u) {
    const initials = (u.firstName[0]+u.lastName[0]).toUpperCase();
    const isSelf   = Auth.currentUser.id === u.id;
    const isMainAdmin = u.id === 'admin-001';
    return `
    <tr data-user-id="${u.id}">
      <td>
        <div class="d-flex align-items-center gap-2">
          <span class="avatar-mini" aria-hidden="true">${initials}</span>
          <div>
            <strong>${App.esc(u.pseudo)}</strong>
            <small class="d-block text-muted">${App.esc(u.firstName)} ${App.esc(u.lastName)}</small>
          </div>
        </div>
      </td>
      <td><small>${App.esc(u.email)}</small></td>
      <td>
        <span class="badge ${u.role==='admin'?'bg-danger':u.role==='subadmin'?'bg-warning text-dark':'bg-secondary'}">
          ${u.role}
        </span>
      </td>
      <td>
        <span class="badge ${u.active&&!u.banned?'bg-success':u.banned?'bg-danger':'bg-secondary'}">
          ${u.banned?'Banni':u.active?'Actif':'Désactivé'}
        </span>
      </td>
      <td><small>${new Date(u.createdAt).toLocaleDateString('fr-FR')}</small></td>
      <td>
        <div class="d-flex gap-1 justify-content-end flex-wrap">
          <button class="btn btn-xs btn-outline-secondary btn-user-edit"
                  data-id="${u.id}" title="Modifier l'utilisateur" aria-label="Modifier ${App.esc(u.pseudo)}">✏️</button>
          ${!isSelf && !isMainAdmin ? `
          <button class="btn btn-xs btn-outline-warning btn-user-toggle"
                  data-id="${u.id}" data-active="${u.active}"
                  title="${u.active?'Désactiver le compte':'Activer le compte'}"
                  aria-label="${u.active?'Désactiver':'Activer'} ${App.esc(u.pseudo)}">
            ${u.active?'⏸️':'▶️'}
          </button>
          ${Auth.isAdmin() && u.role !== 'subadmin' && u.role !== 'admin' ? `
          <button class="btn btn-xs btn-outline-info btn-promote"
                  data-id="${u.id}" title="Promouvoir en modérateur" aria-label="Promouvoir modérateur ${App.esc(u.pseudo)}">⬆️</button>` : ''}
          ${Auth.isAdmin() && u.role === 'subadmin' ? `
          <button class="btn btn-xs btn-outline-secondary btn-demote"
                  data-id="${u.id}" title="Rétrograder l'utilisateur" aria-label="Rétrograder ${App.esc(u.pseudo)}">⬇️</button>` : ''}
          <button class="btn btn-xs btn-outline-danger btn-user-ban"
                  data-id="${u.id}" data-banned="${u.banned}"
                  title="${u.banned?'Débannir le compte':'Bannir le compte'}"
                  aria-label="${u.banned?'Débannir':'Bannir'} ${App.esc(u.pseudo)}">
            ${u.banned?'🔓':'🚫'}
          </button>
          ${Auth.isAdmin() ? `
          <button class="btn btn-xs btn-outline-danger btn-user-delete"
                  data-id="${u.id}" title="Supprimer définitivement" aria-label="Supprimer ${App.esc(u.pseudo)}">🗑️</button>` : ''}
          ` : '<span class="text-muted small">—</span>'}
        </div>
      </td>
    </tr>`;
  },

  bindUsersEvents() {
    const content = document.getElementById('admin-content');

    // Créer un utilisateur
    document.getElementById('btn-new-user')?.addEventListener('click', () => {
      this.showUserForm();
    });

    // Délégation d'événements sur le tableau
    document.getElementById('users-table-body')?.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const id = btn.dataset.id;

      if (btn.classList.contains('btn-user-edit')) {
        const u = DB.byId(DB.C.USERS, id);
        if (u) this.showUserForm(u);

      } else if (btn.classList.contains('btn-user-toggle')) {
        const u = DB.byId(DB.C.USERS, id);
        if (!u) return;
        DB.update(DB.C.USERS, id, { active: !u.active });
        App.showToast(`Utilisateur ${!u.active?'activé':'désactivé'}.`, 'success');
        content.innerHTML = this.renderUsers(); this.bindUsersEvents();

      } else if (btn.classList.contains('btn-user-ban')) {
        const u = DB.byId(DB.C.USERS, id);
        if (!u) return;
        DB.update(DB.C.USERS, id, { banned: !u.banned });
        App.showToast(`Utilisateur ${!u.banned?'banni':'débanni'}.`, 'success');
        content.innerHTML = this.renderUsers(); this.bindUsersEvents();

      } else if (btn.classList.contains('btn-promote')) {
        DB.update(DB.C.USERS, id, { role:'subadmin' });
        App.showToast('Utilisateur promu modérateur.','success');
        content.innerHTML = this.renderUsers(); this.bindUsersEvents();

      } else if (btn.classList.contains('btn-demote')) {
        DB.update(DB.C.USERS, id, { role:'user' });
        App.showToast('Utilisateur rétrogradé.','info');
        content.innerHTML = this.renderUsers(); this.bindUsersEvents();

      } else if (btn.classList.contains('btn-user-delete')) {
        App.showConfirm('Supprimer cet utilisateur ?', 'Toutes ses données seront supprimées.', () => {
          DB.delete(DB.C.USERS, id);
          App.showToast('Utilisateur supprimé.','success');
          content.innerHTML = this.renderUsers(); this.bindUsersEvents();
        });
      }
    });
  },

  showUserForm(existing = null) {
    const isEdit = !!existing;
    const u = existing || {};
    App.showModal(isEdit ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur', `
    <form id="form-admin-user" novalidate>
      <div class="row g-3">
        <div class="col-md-6">
          <label for="au-firstname" class="form-label">Prénom *</label>
          <input type="text" id="au-firstname" class="form-control" required value="${App.esc(u.firstName||'')}">
        </div>
        <div class="col-md-6">
          <label for="au-lastname" class="form-label">Nom *</label>
          <input type="text" id="au-lastname" class="form-control" required value="${App.esc(u.lastName||'')}">
        </div>
        <div class="col-md-6">
          <label for="au-pseudo" class="form-label">Pseudo *</label>
          <input type="text" id="au-pseudo" class="form-control" required value="${App.esc(u.pseudo||'')}">
        </div>
        <div class="col-md-6">
          <label for="au-email" class="form-label">Adresse mail *</label>
          <input type="email" id="au-email" class="form-control" required value="${App.esc(u.email||'')}">
        </div>
        ${!isEdit ? `
        <div class="col-12">
          <label for="au-pwd" class="form-label">Mot de passe *</label>
          <input type="password" id="au-pwd" class="form-control" required autocomplete="new-password">
        </div>` : ''}
        ${Auth.isAdmin() ? `
        <div class="col-12">
          <label for="au-role" class="form-label">Rôle</label>
          <select id="au-role" class="form-select">
            <option value="user" ${u.role==='user'?'selected':''}>Utilisateur</option>
            <option value="subadmin" ${u.role==='subadmin'?'selected':''}>Modérateur</option>
            ${Auth.isAdmin() ? `<option value="admin" ${u.role==='admin'?'selected':''}>Administrateur</option>` : ''}
          </select>
        </div>` : ''}
      </div>
      <div id="au-error" class="alert alert-danger d-none mt-3" role="alert"></div>
      <div class="d-flex gap-2 justify-content-end mt-3">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
        <button type="submit" class="btn btn-accent">${isEdit ? 'Modifier' : 'Créer'}</button>
      </div>
    </form>`);

    document.getElementById('form-admin-user')?.addEventListener('submit', e => {
      e.preventDefault();
      const data = {
        firstName: document.getElementById('au-firstname').value.trim(),
        lastName:  document.getElementById('au-lastname').value.trim(),
        pseudo:    document.getElementById('au-pseudo').value.trim(),
        email:     document.getElementById('au-email').value.toLowerCase().trim(),
        role:      document.getElementById('au-role')?.value || u.role || 'user',
      };
      if (!isEdit) {
        const pwd = document.getElementById('au-pwd').value;
        if (!pwd) return;
        data.password = DB.hashPwd(pwd);
        data.active = true; data.banned = false; data.bio = '';
        DB.insert(DB.C.USERS, data);
      } else {
        DB.update(DB.C.USERS, existing.id, data);
      }
      App.closeModal();
      App.showToast(isEdit ? 'Utilisateur modifié.' : 'Utilisateur créé.', 'success');
      const content = document.getElementById('admin-content');
      content.innerHTML = this.renderUsers(); this.bindUsersEvents();
    });
  },

  // ── Gestion Publications ──────────────────────────────────────
  renderPublications() {
    const pubs = DB.get(DB.C.PUBLICATIONS).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
    return `
    <div role="region" aria-label="Gestion des publications">
      <h2 class="h4 mb-4">📝 Gestion des publications</h2>
      <div class="card">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0" aria-label="Liste des publications">
              <thead class="table-dark">
                <tr>
                  <th scope="col">Titre</th>
                  <th scope="col">Auteur</th>
                  <th scope="col">Note</th>
                  <th scope="col">Statut</th>
                  <th scope="col">Date</th>
                  <th scope="col"><span class="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody id="pubs-admin-body">
                ${pubs.map(p => {
                  const u = DB.byId(DB.C.USERS, p.userId);
                  return `
                  <tr>
                    <td><a href="#pub/${p.id}" class="text-decoration-none small">${App.esc(p.title).substr(0,40)}</a></td>
                    <td><small>${App.esc(u?.pseudo||'?')}</small></td>
                    <td>${'⭐'.repeat(p.accessibilityScore)}</td>
                    <td><span class="badge ${p.active?'bg-success':'bg-secondary'}">${p.active?'Actif':'Inactif'}</span></td>
                    <td><small>${new Date(p.createdAt).toLocaleDateString('fr-FR')}</small></td>
                    <td>
                      <div class="d-flex gap-1">
                        <button class="btn btn-xs btn-outline-primary btn-pub-edit"
                                data-id="${p.id}"
                                title="Modifier la publication"
                                aria-label="Modifier la publication ${App.esc(p.title)}">✏️</button>
                        <button class="btn btn-xs btn-outline-secondary btn-pub-toggle"
                                data-id="${p.id}" data-active="${p.active}"
                                title="${p.active?'Désactiver la publication':'Activer la publication'}"
                                aria-label="${p.active?'Désactiver':'Activer'} la publication">
                          ${p.active?'⏸️':'▶️'}
                        </button>
                        <button class="btn btn-xs btn-outline-danger btn-pub-delete"
                                data-id="${p.id}"
                                title="Supprimer cette publication"
                                aria-label="Supprimer la publication">🗑️</button>
                      </div>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;
  },

  bindPubsEvents() {
    const content = document.getElementById('admin-content');
    document.getElementById('pubs-admin-body')?.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.classList.contains('btn-pub-edit')) {
        const p = DB.byId(DB.C.PUBLICATIONS, id);
        if (!p) return;
        // Utilise le formulaire de App, avec callback de retour admin
        App.showPublicationForm(p);
        // Après fermeture de la modal, réafficher l'onglet publications de l'admin
        const observer = new MutationObserver(() => {
          if (!document.querySelector('.modal-av')) {
            observer.disconnect();
            content.innerHTML = this.renderPublications();
            this.bindPubsEvents();
          }
        });
        observer.observe(document.body, { childList: true, subtree: false });
      } else if (btn.classList.contains('btn-pub-toggle')) {
        const p = DB.byId(DB.C.PUBLICATIONS, id);
        DB.update(DB.C.PUBLICATIONS, id, { active: !p.active });
        App.showToast(`Publication ${!p.active?'activée':'désactivée'}.`,'success');
        content.innerHTML = this.renderPublications(); this.bindPubsEvents();
      } else if (btn.classList.contains('btn-pub-delete')) {
        App.showConfirm('Supprimer ?','Cette publication sera définitivement supprimée.',() => {
          DB.delete(DB.C.PUBLICATIONS, id);
          App.showToast('Publication supprimée.','success');
          content.innerHTML = this.renderPublications(); this.bindPubsEvents();
        });
      }
    });
  },

  // ── Gestion Messages ──────────────────────────────────────────
  renderMessages() {
    const msgs = DB.get(DB.C.MESSAGES).filter(m=>!m.archived)
                  .sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
    return `
    <div role="region" aria-label="Gestion des messages">
      <h2 class="h4 mb-4">✉️ Messages & questions</h2>
      ${msgs.length === 0 ? '<div class="alert alert-info">Aucun message.</div>' :
      `<div class="d-flex flex-column gap-3" id="messages-admin-list">
        ${msgs.map(m => {
          const u = DB.byId(DB.C.USERS, m.userId);
          return `
          <div class="card message-admin-item" data-msg-id="${m.id}">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">
                <div>
                  <h3 class="h6 mb-1">${App.esc(m.subject)}</h3>
                  <small class="text-muted">De : ${App.esc(u?.pseudo||'Inconnu')} — ${new Date(m.createdAt).toLocaleDateString('fr-FR')}</small>
                </div>
                <div class="d-flex gap-2 align-items-center">
                  <span class="badge ${m.status==='responded'?'bg-success':'bg-warning text-dark'}">
                    ${m.status==='responded'?'Répondu':'En attente'}
                  </span>
                  <button class="btn btn-xs btn-outline-secondary btn-archive-msg"
                          data-id="${m.id}" title="Archiver ce message" aria-label="Archiver ce message">📁</button>
                  <button class="btn btn-xs btn-outline-danger btn-delete-msg"
                          data-id="${m.id}" title="Supprimer ce message" aria-label="Supprimer ce message">🗑️</button>
                </div>
              </div>
              <p class="mt-2 mb-2 small">${App.esc(m.content)}</p>
              ${m.response ? `
              <div class="p-2 bg-success-subtle rounded mb-2">
                <strong class="small">Votre réponse :</strong>
                <p class="mb-0 small">${App.esc(m.response)}</p>
              </div>` : ''}
              <div class="reply-area" id="reply-area-${m.id}" ${m.status==='responded'?'hidden':''}>
                <label for="reply-${m.id}" class="form-label small">Répondre</label>
                <textarea id="reply-${m.id}" class="form-control form-control-sm mb-2" rows="2"
                          placeholder="Votre réponse…">${m.response||''}</textarea>
                <button class="btn btn-sm btn-accent btn-send-reply" data-id="${m.id}">
                  Envoyer la réponse
                </button>
              </div>
              ${m.status==='responded' ? `
              <button class="btn btn-xs btn-outline-secondary btn-edit-reply" data-id="${m.id}">
                ✏️ Modifier la réponse
              </button>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>`}
    </div>`;
  },

  bindMessagesEvents() {
    const content = document.getElementById('admin-content');
    const list    = document.getElementById('messages-admin-list');
    if (!list) return;

    list.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const id = btn.dataset.id;

      if (btn.classList.contains('btn-send-reply')) {
        const reply = document.getElementById(`reply-${id}`)?.value.trim();
        if (!reply) { App.showToast('Réponse vide.','warning'); return; }
        DB.update(DB.C.MESSAGES, id, { response:reply, status:'responded' });
        App.showToast('Réponse envoyée !','success');
        content.innerHTML = this.renderMessages(); this.bindMessagesEvents();

      } else if (btn.classList.contains('btn-edit-reply')) {
        const area = document.getElementById(`reply-area-${id}`);
        if (area) area.removeAttribute('hidden');
        btn.remove();

      } else if (btn.classList.contains('btn-archive-msg')) {
        DB.update(DB.C.MESSAGES, id, { archived:true });
        App.showToast('Message archivé.','info');
        content.innerHTML = this.renderMessages(); this.bindMessagesEvents();

      } else if (btn.classList.contains('btn-delete-msg')) {
        App.showConfirm('Supprimer ce message ?','Action irréversible.', () => {
          DB.delete(DB.C.MESSAGES, id);
          App.showToast('Message supprimé.','success');
          content.innerHTML = this.renderMessages(); this.bindMessagesEvents();
        });
      }
    });
  },

  // ── Gestion Hôtels ───────────────────────────────────────────
  renderHotels() {
    const hotels = DB.get(DB.C.HOTELS);
    return `
    <div role="region" aria-label="Gestion des hôtels">
      <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 class="h4 mb-0">🏨 Gestion des hôtels</h2>
        <button class="btn btn-accent btn-sm" id="btn-new-hotel">+ Ajouter un hôtel</button>
      </div>
      <div class="card">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0" aria-label="Liste des hôtels">
              <thead class="table-dark">
                <tr>
                  <th scope="col" style="width:60px">Photo</th>
                  <th scope="col">Nom</th>
                  <th scope="col">Ville</th>
                  <th scope="col">Note access.</th>
                  <th scope="col">Statut</th>
                  <th scope="col"><span class="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody id="hotels-admin-body">
                ${hotels.map(h => `
                <tr>
                  <td style="width:60px">
                    ${h.image
                      ? `<img src="${h.image}" alt="" style="width:50px;height:40px;object-fit:cover;border-radius:6px" loading="lazy">`
                      : `<span style="display:inline-flex;align-items:center;justify-content:center;width:50px;height:40px;background:var(--bg-muted);border-radius:6px;font-size:1.4rem">🏨</span>`}
                  </td>
                  <td>${App.esc(h.name)}</td>
                  <td>${App.esc(h.city)}</td>
                  <td>${'♿'.repeat(h.accessibilityScore)} ${h.accessibilityScore}/5</td>
                  <td><span class="badge ${h.active?'bg-success':'bg-secondary'}">${h.active?'Actif':'Inactif'}</span></td>
                  <td>
                    <div class="d-flex gap-1">
                      <button class="btn btn-xs btn-outline-secondary btn-hotel-edit"
                              data-id="${h.id}" title="Modifier ${App.esc(h.name)}" aria-label="Modifier ${App.esc(h.name)}">✏️</button>
                      <button class="btn btn-xs btn-outline-warning btn-hotel-toggle"
                              data-id="${h.id}" title="${h.active?'Désactiver':'Activer'} ${App.esc(h.name)}" aria-label="${h.active?'Désactiver':'Activer'} ${App.esc(h.name)}">
                        ${h.active?'⏸️':'▶️'}
                      </button>
                      <button class="btn btn-xs btn-outline-danger btn-hotel-delete"
                              data-id="${h.id}" title="Supprimer ${App.esc(h.name)}" aria-label="Supprimer ${App.esc(h.name)}">🗑️</button>
                    </div>
                  </td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;
  },

  bindHotelsEvents() {
    const content = document.getElementById('admin-content');
    document.getElementById('btn-new-hotel')?.addEventListener('click', () => this.showHotelForm());
    document.getElementById('hotels-admin-body')?.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.classList.contains('btn-hotel-edit')) {
        const h = DB.byId(DB.C.HOTELS, id);
        if (h) this.showHotelForm(h);
      } else if (btn.classList.contains('btn-hotel-toggle')) {
        const h = DB.byId(DB.C.HOTELS, id);
        DB.update(DB.C.HOTELS, id, { active:!h.active });
        App.showToast(`Hôtel ${!h.active?'activé':'désactivé'}.`,'success');
        content.innerHTML = this.renderHotels(); this.bindHotelsEvents();
      } else if (btn.classList.contains('btn-hotel-delete')) {
        App.showConfirm('Supprimer cet hôtel ?','Action irréversible.', () => {
          DB.delete(DB.C.HOTELS, id);
          App.showToast('Hôtel supprimé.','success');
          content.innerHTML = this.renderHotels(); this.bindHotelsEvents();
        });
      }
    });
  },

  showHotelForm(existing = null) {
    const isEdit = !!existing;
    const h = existing || {};
    const amenityKeys = Object.keys(App.AMENITY_LABELS);
    App.showModal(isEdit ? 'Modifier l\'hôtel' : 'Ajouter un hôtel', `
    <form id="form-admin-hotel" novalidate>
      <div class="row g-3">
        <div class="col-md-8">
          <label for="ah-name" class="form-label">Nom *</label>
          <input type="text" id="ah-name" class="form-control" required value="${App.esc(h.name||'')}">
        </div>
        <div class="col-md-4">
          <label for="ah-stars" class="form-label">Étoiles</label>
          <select id="ah-stars" class="form-select">
            ${[1,2,3,4,5].map(n=>`<option value="${n}" ${h.stars===n?'selected':''}>${'⭐'.repeat(n)}</option>`).join('')}
          </select>
        </div>
        <div class="col-md-6">
          <label for="ah-city" class="form-label">Ville *</label>
          <input type="text" id="ah-city" class="form-control" required value="${App.esc(h.city||'')}">
        </div>
        <div class="col-md-6">
          <label for="ah-price" class="form-label">Gamme de prix</label>
          <select id="ah-price" class="form-select">
            ${['€','€€','€€€','€€€€'].map(p=>`<option value="${p}" ${h.price===p?'selected':''}>${p}</option>`).join('')}
          </select>
        </div>
        <div class="col-12">
          <label for="ah-address" class="form-label">Adresse</label>
          <input type="text" id="ah-address" class="form-control" value="${App.esc(h.address||'')}">
        </div>
        <div class="col-12">
          <label for="ah-desc" class="form-label">Description</label>
          <textarea id="ah-desc" class="form-control" rows="3">${App.esc(h.description||'')}</textarea>
        </div>
        <div class="col-md-6">
          <label for="ah-phone" class="form-label">Téléphone</label>
          <input type="tel" id="ah-phone" class="form-control" value="${App.esc(h.phone||'')}">
        </div>
        <div class="col-md-6">
          <label for="ah-score" class="form-label">Note accessibilité</label>
          <select id="ah-score" class="form-select">
            ${[1,2,3,4,5].map(n=>`<option value="${n}" ${h.accessibilityScore===n?'selected':''}>${n}/5</option>`).join('')}
          </select>
        </div>
        <!-- Image hôtel -->
        <div class="col-12">
          <label class="form-label">📸 Photo de l'hôtel</label>
          <div class="d-flex align-items-start gap-3 flex-wrap">
            <div id="ah-photo-preview" style="width:120px;height:90px;border-radius:8px;overflow:hidden;background:var(--bg-muted);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:2.5rem">
              ${h.image ? `<img src="${h.image}" alt="Aperçu" style="width:100%;height:100%;object-fit:cover">` : '🏨'}
            </div>
            <div class="flex-fill">
              <input type="file" class="form-control form-control-sm mb-1" id="ah-photo"
                     accept="image/jpeg,image/png,image/webp" aria-describedby="ah-photo-hint">
              <p class="form-text" id="ah-photo-hint">Formats : JPG, PNG, WebP — max 2 Mo. Laissez vide pour conserver la photo actuelle.</p>
              <div id="ah-photo-remove-wrap">
                ${h.image ? '<button type="button" class="btn btn-sm btn-outline-danger mt-1" id="ah-photo-remove">🗑️ Supprimer la photo</button>' : ''}
              </div>
            </div>
          </div>
        </div>
        <!-- Types de handicap -->
        <div class="col-12">
          <label class="form-label">Handicaps pris en charge</label>
          <div class="d-flex flex-wrap gap-2">
            ${Object.entries(App.HANDICAP_LABELS).map(([k,v]) => `
            <div class="form-check form-check-inline">
              <input class="form-check-input" type="checkbox" id="ah-h-${k}"
                     value="${k}" ${(h.handicapTypes||[]).includes(k)?'checked':''}>
              <label class="form-check-label" for="ah-h-${k}">${v.icon} ${v.label}</label>
            </div>`).join('')}
          </div>
        </div>
        <!-- Équipements -->
        <div class="col-12">
          <label class="form-label">Équipements</label>
          <div class="row g-2">
            ${amenityKeys.map(k => {
              const a = App.AMENITY_LABELS[k];
              return `
              <div class="col-6 col-md-4">
                <div class="form-check">
                  <input class="form-check-input" type="checkbox" id="ah-a-${k}"
                         name="amenity-${k}" ${(h.amenities||{})[k]?'checked':''}>
                  <label class="form-check-label" for="ah-a-${k}">${a.icon} ${a.label}</label>
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>
      <div class="d-flex gap-2 justify-content-end mt-3">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
        <button type="submit" class="btn btn-accent">${isEdit ? 'Modifier' : 'Ajouter'}</button>
      </div>
    </form>`, 'modal-lg');

    // ── Gestion photo hôtel ─────────────────────────────────────
    let hotelImageBase64 = h.image || '';
    function _clearAdminHotelImg() {
      hotelImageBase64 = '';
      const prev = document.getElementById('ah-photo-preview');
      if (prev) prev.innerHTML = '🏨';
      const inp = document.getElementById('ah-photo');
      if (inp) inp.value = '';
      const wrap = document.getElementById('ah-photo-remove-wrap');
      if (wrap) wrap.innerHTML = '';
    }
    document.getElementById('ah-photo')?.addEventListener('change', function() {
      const file = this.files[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) { App.showToast('Image trop lourde (max 2 Mo).', 'error'); this.value = ''; return; }
      const reader = new FileReader();
      reader.onload = ev => {
        hotelImageBase64 = ev.target.result;
        const prev = document.getElementById('ah-photo-preview');
        if (prev) prev.innerHTML = `<img src="${hotelImageBase64}" alt="Aperçu" style="width:100%;height:100%;object-fit:cover">`;
        const wrap = document.getElementById('ah-photo-remove-wrap');
        if (wrap) {
          wrap.innerHTML = '<button type="button" class="btn btn-sm btn-outline-danger mt-1" id="ah-photo-remove">🗑️ Supprimer la photo</button>';
          document.getElementById('ah-photo-remove')?.addEventListener('click', _clearAdminHotelImg);
        }
      };
      reader.readAsDataURL(file);
    });
    document.getElementById('ah-photo-remove')?.addEventListener('click', _clearAdminHotelImg);

    document.getElementById('form-admin-hotel')?.addEventListener('submit', e => {
      e.preventDefault();
      const amenities = {};
      Object.keys(App.AMENITY_LABELS).forEach(k => {
        amenities[k] = document.getElementById(`ah-a-${k}`)?.checked || false;
      });
      const handicapTypes = Object.keys(App.HANDICAP_LABELS)
        .filter(k => document.getElementById(`ah-h-${k}`)?.checked);

      const data = {
        name:              document.getElementById('ah-name').value.trim(),
        city:              document.getElementById('ah-city').value.trim(),
        address:           document.getElementById('ah-address').value.trim(),
        description:       document.getElementById('ah-desc').value.trim(),
        phone:             document.getElementById('ah-phone').value.trim(),
        stars:             parseInt(document.getElementById('ah-stars').value),
        accessibilityScore:parseInt(document.getElementById('ah-score').value),
        price:             document.getElementById('ah-price').value,
        image:             hotelImageBase64 || null,
        handicapTypes, amenities, active:true,
      };
      if (isEdit) { DB.update(DB.C.HOTELS, existing.id, data); App.showToast('Hôtel modifié.','success'); }
      else { DB.insert(DB.C.HOTELS, data); App.showToast('Hôtel ajouté.','success'); }
      App.closeModal();
      const content = document.getElementById('admin-content');
      content.innerHTML = this.renderHotels(); this.bindHotelsEvents();
    });
  },

  // ── Gestion FAQ ───────────────────────────────────────────────
  renderFAQ() {
    const faq = DB.get(DB.C.FAQ);
    return `
    <div role="region" aria-label="Gestion de la FAQ">
      <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 class="h4 mb-0">❓ Gestion de la FAQ</h2>
        <button class="btn btn-accent btn-sm" id="btn-new-faq">+ Ajouter une entrée</button>
      </div>
      <div class="d-flex flex-column gap-3" id="faq-admin-list">
        ${faq.map(f => `
        <div class="card">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">
              <div class="flex-grow-1">
                <h3 class="h6 mb-1">${App.esc(f.question)}</h3>
                <p class="small text-muted mb-0">${App.esc(f.answer).substr(0,100)}…</p>
              </div>
              <div class="d-flex gap-1">
                <button class="btn btn-xs btn-outline-secondary btn-faq-edit"
                        data-id="${f.id}" title="Modifier cette FAQ" aria-label="Modifier cette FAQ">✏️</button>
                <button class="btn btn-xs btn-outline-danger btn-faq-delete"
                        data-id="${f.id}" title="Supprimer cette FAQ" aria-label="Supprimer cette FAQ">🗑️</button>
              </div>
            </div>
          </div>
        </div>`).join('')}
      </div>
    </div>`;
  },

  bindFAQEvents() {
    const content = document.getElementById('admin-content');
    document.getElementById('btn-new-faq')?.addEventListener('click', () => this.showFAQForm());
    document.getElementById('faq-admin-list')?.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.classList.contains('btn-faq-edit')) {
        const f = DB.byId(DB.C.FAQ, id);
        if (f) this.showFAQForm(f);
      } else if (btn.classList.contains('btn-faq-delete')) {
        App.showConfirm('Supprimer cette entrée FAQ ?','', () => {
          DB.delete(DB.C.FAQ, id);
          App.showToast('Entrée supprimée.','success');
          content.innerHTML = this.renderFAQ(); this.bindFAQEvents();
        });
      }
    });
  },

  showFAQForm(existing = null) {
    const isEdit = !!existing;
    const f = existing || {};
    App.showModal(isEdit ? 'Modifier l\'entrée FAQ' : 'Nouvelle entrée FAQ', `
    <form id="form-admin-faq" novalidate>
      <div class="mb-3">
        <label for="af-question" class="form-label">Question *</label>
        <input type="text" id="af-question" class="form-control" required value="${App.esc(f.question||'')}">
      </div>
      <div class="mb-3">
        <label for="af-answer" class="form-label">Réponse *</label>
        <textarea id="af-answer" class="form-control" rows="4" required>${App.esc(f.answer||'')}</textarea>
      </div>
      <div class="mb-3">
        <label for="af-category" class="form-label">Catégorie</label>
        <input type="text" id="af-category" class="form-control" value="${App.esc(f.category||'')}"
               placeholder="général, utilisation, contact…">
      </div>
      <div class="d-flex gap-2 justify-content-end mt-3">
        <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
        <button type="submit" class="btn btn-accent">${isEdit ? 'Modifier' : 'Ajouter'}</button>
      </div>
    </form>`);

    document.getElementById('form-admin-faq')?.addEventListener('submit', e => {
      e.preventDefault();
      const data = {
        question: document.getElementById('af-question').value.trim(),
        answer:   document.getElementById('af-answer').value.trim(),
        category: document.getElementById('af-category').value.trim(),
        active:   true,
      };
      if (!data.question || !data.answer) { App.showToast('Champs requis.','error'); return; }
      if (isEdit) { DB.update(DB.C.FAQ, existing.id, data); App.showToast('FAQ modifiée.','success'); }
      else { DB.insert(DB.C.FAQ, data); App.showToast('FAQ ajoutée.','success'); }
      App.closeModal();
      const content = document.getElementById('admin-content');
      content.innerHTML = this.renderFAQ(); this.bindFAQEvents();
    });
  },
  // ══════════════════════════════════════════════════════════════
  //  GESTION OFFICES DE TOURISME (admin + modérateur)
  // ══════════════════════════════════════════════════════════════

  /**
   * Trouve l'onglet Offices de tourisme dans NAV_TABS.
   * Cherche d'abord par slug 'offices-tourisme', sinon prend le premier onglet actif.
   */
  _getOTTab() {
    const tabs = DB.get(DB.C.NAV_TABS);
    return tabs.find(t => t.slug === 'offices-tourisme') || tabs.find(t => t.active) || tabs[0] || null;
  },

  renderOfficesTourisme() {
    const tab = this._getOTTab();

    if (!tab) {
      return `
      <div role="region" aria-label="Offices de tourisme">
        <h2 class="h4 mb-4">🗺️ Offices de tourisme</h2>
        <div class="alert alert-warning">
          <strong>Aucun onglet "Offices de tourisme" configuré.</strong><br>
          Demandez à l'administrateur de créer l'onglet dans la section
          <em>Onglets Nav</em>.
        </div>
      </div>`;
    }

    const entries = DB.get(DB.C.NAV_ENTRIES)
      .filter(e => e.tabId === tab.id)
      .sort((a, b) => a.name.localeCompare(b.name, 'fr'));

    const rows = entries.length === 0
      ? `<tr><td colspan="6" class="text-center text-muted py-4">
           Aucun office de tourisme enregistré — cliquez sur <strong>+ Ajouter</strong> pour commencer.
         </td></tr>`
      : entries.map(e => {
          const mc   = DB.get(DB.C.ENTRY_MEDIA).filter(m => m.entryId === e.id).length;
          const stars = '★'.repeat(e.rating || 0) + '☆'.repeat(5 - (e.rating || 0));
          return `
          <tr data-entry-id="${e.id}">
            <td style="width:60px">
              ${e.photo
                ? `<img src="${e.photo}" alt="" style="width:50px;height:50px;object-fit:cover;border-radius:6px" loading="lazy">`
                : `<span style="display:inline-flex;align-items:center;justify-content:center;width:50px;height:50px;background:var(--bg-muted);border-radius:6px;font-size:1.5rem">🗺️</span>`}
            </td>
            <td>
              <strong>${App.esc(e.name)}</strong>
              <small class="d-block text-muted">${App.esc(e.city)}${e.postalCode ? ' — ' + App.esc(e.postalCode) : ''}</small>
            </td>
            <td><small class="text-muted">${App.esc(e.address)}</small></td>
            <td title="${App.esc(e.description || '')}" style="font-size:1rem;letter-spacing:1px">${stars}</td>
            <td>
              <span class="badge ${e.active ? 'bg-success' : 'bg-secondary'}">${e.active ? 'Actif' : 'Inactif'}</span>
              ${mc > 0 ? `<span class="badge bg-info text-dark ms-1" title="${mc} média(s)">🖼️ ${mc}</span>` : ''}
            </td>
            <td>
              <div class="d-flex gap-1 flex-wrap">
                <button class="btn btn-xs btn-outline-secondary btn-ot-edit"
                        data-id="${e.id}"
                        title="Modifier cet office de tourisme"
                        aria-label="Modifier ${App.esc(e.name)}">✏️</button>
                <button class="btn btn-xs btn-outline-warning btn-ot-toggle"
                        data-id="${e.id}"
                        title="${e.active ? 'Désactiver' : 'Activer'} cet office"
                        aria-label="${e.active ? 'Désactiver' : 'Activer'} ${App.esc(e.name)}">
                  ${e.active ? '⏸️' : '▶️'}
                </button>
                <button class="btn btn-xs btn-outline-danger btn-ot-delete"
                        data-id="${e.id}"
                        title="Supprimer cet office de tourisme"
                        aria-label="Supprimer ${App.esc(e.name)}">🗑️</button>
              </div>
            </td>
          </tr>`;
        }).join('');

    return `
    <div role="region" aria-label="Gestion des offices de tourisme">
      <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h2 class="h4 mb-1">🗺️ Offices de tourisme</h2>
          ${tab.description
            ? `<p class="text-muted small mb-0">${App.esc(tab.description)}</p>`
            : ''}
        </div>
        <button class="btn btn-accent btn-sm" id="btn-new-ot"
                aria-label="Ajouter un nouvel office de tourisme">
          ➕ Ajouter un office
        </button>
      </div>

      <div class="card">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0"
                   aria-label="Liste des offices de tourisme (${entries.length} enregistrement${entries.length > 1 ? 's' : ''})">
              <thead class="table-dark">
                <tr>
                  <th scope="col" style="width:60px">Photo</th>
                  <th scope="col">Nom / Ville</th>
                  <th scope="col">Adresse</th>
                  <th scope="col">Accessibilité</th>
                  <th scope="col">Statut</th>
                  <th scope="col"><span class="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody id="ot-table-body">
                ${rows}
              </tbody>
            </table>
          </div>
        </div>
        <div class="card-footer text-muted small">
          ${entries.length} office${entries.length > 1 ? 's' : ''} de tourisme —
          ${entries.filter(e => e.active).length} actif${entries.filter(e => e.active).length > 1 ? 's' : ''}
        </div>
      </div>
    </div>`;
  },

  bindOfficesTourismeEvents() {
    const content = document.getElementById('admin-content');
    const tab     = this._getOTTab();
    if (!tab) return;

    /** Rafraîchit la section Offices de tourisme sans changer d'onglet */
    const refresh = () => {
      content.innerHTML = this.renderOfficesTourisme();
      this.bindOfficesTourismeEvents();
    };

    // ── Bouton Ajouter ─────────────────────────────────────────
    document.getElementById('btn-new-ot')?.addEventListener('click', () => {
      this.showNavEntryForm(tab, null, refresh);
    });

    // ── Délégation sur le tableau ──────────────────────────────
    document.getElementById('ot-table-body')?.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const id    = btn.dataset.id;
      const entry = DB.byId(DB.C.NAV_ENTRIES, id);
      if (!entry) return;

      // ── Modifier ────────────────────────────────────────────
      if (btn.classList.contains('btn-ot-edit')) {
        this.showNavEntryForm(tab, entry, refresh);

      // ── Activer / Désactiver ────────────────────────────────
      } else if (btn.classList.contains('btn-ot-toggle')) {
        const newState = !entry.active;
        DB.update(DB.C.NAV_ENTRIES, id, { active: newState });
        App.showToast(
          `« ${App.esc(entry.name)} » ${newState ? 'activé' : 'désactivé'}.`,
          'success'
        );
        refresh();

      // ── Supprimer (avec confirmation) ───────────────────────
      } else if (btn.classList.contains('btn-ot-delete')) {
        App.showConfirm(
          `Supprimer « ${App.esc(entry.name)} » ?`,
          `Cet office de tourisme et tous ses médias associés (${
            DB.get(DB.C.ENTRY_MEDIA).filter(m => m.entryId === id).length
          } média(s)) seront définitivement supprimés. Cette action est irréversible.`,
          () => {
            // Supprimer l'entrée
            DB.delete(DB.C.NAV_ENTRIES, id);
            // Supprimer tous les médias liés
            const remaining = DB.get(DB.C.ENTRY_MEDIA).filter(m => m.entryId !== id);
            DB.set(DB.C.ENTRY_MEDIA, remaining);
            App.showToast(`« ${App.esc(entry.name)} » supprimé.`, 'success');
            refresh();
          }
        );
      }
    });
  },

  // ══════════════════════════════════════════════════════════════
  //  GESTION DES ONGLETS DE NAVIGATION
  // ══════════════════════════════════════════════════════════════

  renderNavTabs() {
    const tabs = DB.get(DB.C.NAV_TABS).sort((a,b) => (a.order||0)-(b.order||0));
    const rows = tabs.length === 0 ? `<tr><td colspan="5" class="text-center text-muted py-4">Aucun onglet personnalisé</td></tr>` :
      tabs.map(t => {
        const count = DB.get(DB.C.NAV_ENTRIES).filter(e => e.tabId === t.id).length;
        return `<tr>
          <td><span aria-hidden="true">${App.esc(t.icon)}</span> <strong>${App.esc(t.label)}</strong></td>
          <td><code style="font-size:.8rem">#tab/${App.esc(t.slug)}</code></td>
          <td><span class="badge-muted">${count} entrée${count>1?'s':''}</span></td>
          <td>${t.active ? '<span class="status-active">Actif</span>' : '<span class="status-inactive">Inactif</span>'}</td>
          <td>
            <div class="d-flex gap-1 flex-wrap">
              <button class="btn btn-sm btn-outline-primary btn-entries" data-id="${t.id}" title="Gérer les entrées" aria-label="Gérer les entrées de ${App.esc(t.label)}">📋 Entrées</button>
              <button class="btn btn-sm btn-outline-secondary btn-edit-tab" data-id="${t.id}" title="Modifier l'onglet" aria-label="Modifier l'onglet ${App.esc(t.label)}">✏️</button>
              <button class="btn btn-sm btn-outline-danger btn-del-tab" data-id="${t.id}" title="Supprimer l'onglet" aria-label="Supprimer l'onglet ${App.esc(t.label)}">🗑️</button>
              <button class="btn btn-sm ${t.active ? 'btn-outline-warning' : 'btn-outline-success'} btn-toggle-tab" data-id="${t.id}" title="${t.active ? 'Désactiver' : 'Activer'}">${t.active ? '⏸️' : '▶️'}</button>
            </div>
          </td>
        </tr>`;
      }).join('');

    return `
    <div class="d-flex justify-content-between align-items-center mb-3" style="flex-wrap:wrap;gap:.5rem">
      <h2 class="admin-section-title mb-0">🧭 Onglets de navigation</h2>
      <button class="btn btn-primary btn-sm" id="btn-add-tab">➕ Nouvel onglet</button>
    </div>
    <p class="text-muted mb-3" style="font-size:.9rem">
      Ajoutez des rubriques personnalisées dans la navbar (ex : Offices de tourisme, Restaurants, Plages…).<br>
      Chaque onglet peut contenir autant d'adresses que vous le souhaitez, avec photo et note d'accessibilité.
    </p>
    <div class="admin-table-wrap mb-4">
      <table class="admin-table" aria-label="Liste des onglets personnalisés">
        <thead>
          <tr>
            <th scope="col">Onglet</th>
            <th scope="col">URL</th>
            <th scope="col">Entrées</th>
            <th scope="col">Statut</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div id="nav-entries-panel"></div>`;
  },

  bindNavTabsEvents() {
    document.getElementById('btn-add-tab')?.addEventListener('click', () => this.showNavTabForm());

    document.querySelectorAll('.btn-edit-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = DB.byId(DB.C.NAV_TABS, btn.dataset.id);
        if (t) this.showNavTabForm(t);
      });
    });

    document.querySelectorAll('.btn-del-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        App.showConfirm(
          'Supprimer cet onglet ?',
          'Toutes ses entrées seront également supprimées.',
          () => {
            const id = btn.dataset.id;
            DB.delete(DB.C.NAV_TABS, id);
            // Supprimer les entrées liées
            const entries = DB.get(DB.C.NAV_ENTRIES).filter(e => e.tabId !== id);
            DB.set(DB.C.NAV_ENTRIES, entries);
            App.buildNavbar();
            App.showToast('Onglet supprimé.', 'success');
            const c = document.getElementById('admin-content');
            c.innerHTML = this.renderNavTabs(); this.bindNavTabsEvents();
          }
        );
      });
    });

    document.querySelectorAll('.btn-toggle-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = DB.byId(DB.C.NAV_TABS, btn.dataset.id);
        if (!t) return;
        DB.update(DB.C.NAV_TABS, t.id, { active: !t.active });
        App.buildNavbar();
        App.showToast(t.active ? 'Onglet désactivé.' : 'Onglet activé.', 'info');
        const c = document.getElementById('admin-content');
        c.innerHTML = this.renderNavTabs(); this.bindNavTabsEvents();
      });
    });

    document.querySelectorAll('.btn-entries').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = DB.byId(DB.C.NAV_TABS, btn.dataset.id);
        if (t) this.renderNavEntriesPanel(t);
      });
    });
  },

  // ── Formulaire Onglet ─────────────────────────────────────────
  showNavTabForm(existing = null) {
    const isEdit = !!existing;
    const t = existing || {};
    App.showModal(isEdit ? 'Modifier l\'onglet' : 'Nouvel onglet de navigation', `
    <form id="form-admin-tab" novalidate>
      <div class="mb-3">
        <label class="form-label-av" for="at-label">Nom de l\'onglet <span class="required" aria-hidden="true">*</span></label>
        <input type="text" class="form-control form-control-av" id="at-label" required
               value="${App.esc(t.label||'')}" placeholder="ex : Offices de tourisme" maxlength="50">
      </div>
      <div class="row g-3">
        <div class="col-6">
          <label class="form-label-av" for="at-icon">Icône (emoji)</label>
          <input type="text" class="form-control form-control-av" id="at-icon"
                 value="${App.esc(t.icon||'📍')}" placeholder="🗺️" maxlength="4">
        </div>
        <div class="col-6">
          <label class="form-label-av" for="at-order">Ordre d'affichage</label>
          <input type="number" class="form-control form-control-av" id="at-order"
                 value="${t.order||1}" min="1" max="99">
        </div>
      </div>
      <div class="mb-3 mt-3">
        <label class="form-label-av" for="at-slug">Identifiant URL (slug) <span class="required" aria-hidden="true">*</span></label>
        <div class="input-group">
          <span class="input-group-text" style="font-size:.85rem;color:var(--text-muted)">#tab/</span>
          <input type="text" class="form-control form-control-av" id="at-slug" required
                 value="${App.esc(t.slug||'')}" placeholder="offices-tourisme"
                 pattern="[a-z0-9-]+" maxlength="50"
                 ${isEdit ? 'readonly' : ''}>
        </div>
        <p class="form-hint">Minuscules, chiffres et tirets uniquement. Non modifiable après création.</p>
      </div>
      <div class="mb-3">
        <label class="form-label-av" for="at-desc">Description courte</label>
        <textarea class="form-control form-control-av" id="at-desc" rows="2"
                  placeholder="Description affichée en haut de la page de l\'onglet…" maxlength="200">${App.esc(t.description||'')}</textarea>
      </div>
      <div class="d-flex gap-2 justify-content-end mt-3">
        <button type="button" class="btn btn-outline-secondary" onclick="App.closeModal()">Annuler</button>
        <button type="submit" class="btn btn-primary">${isEdit ? 'Enregistrer' : 'Créer l\'onglet'}</button>
      </div>
    </form>`);

    // Auto-slug depuis le label
    if (!isEdit) {
      document.getElementById('at-label')?.addEventListener('input', function() {
        const slug = this.value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
        document.getElementById('at-slug').value = slug;
      });
    }

    document.getElementById('form-admin-tab')?.addEventListener('submit', e => {
      e.preventDefault();
      const label = document.getElementById('at-label').value.trim();
      const slug  = document.getElementById('at-slug').value.trim().toLowerCase();
      const icon  = document.getElementById('at-icon').value.trim() || '📍';
      const order = parseInt(document.getElementById('at-order').value) || 1;
      const desc  = document.getElementById('at-desc').value.trim();

      if (!label) { App.showToast('Le nom est requis.', 'error'); return; }
      if (!slug || !/^[a-z0-9-]+$/.test(slug)) { App.showToast('Slug invalide (minuscules + tirets).', 'error'); return; }

      // Vérifier unicité du slug (hors édition)
      if (!isEdit) {
        const exists = DB.get(DB.C.NAV_TABS).some(t => t.slug === slug);
        if (exists) { App.showToast('Ce slug est déjà utilisé.', 'error'); return; }
      }

      const data = { label, slug, icon, order, description: desc, active: existing?.active ?? true };
      if (isEdit) {
        DB.update(DB.C.NAV_TABS, existing.id, data);
        App.showToast('Onglet modifié.', 'success');
      } else {
        DB.insert(DB.C.NAV_TABS, data);
        App.showToast(`Onglet « ${label} » créé !`, 'success');
      }
      App.closeModal();
      App.buildNavbar();
      const c = document.getElementById('admin-content');
      c.innerHTML = this.renderNavTabs(); this.bindNavTabsEvents();
    });
  },

  // ── Panel gestion des entrées d'un onglet ─────────────────────
  renderNavEntriesPanel(tab) {
    const entries = DB.get(DB.C.NAV_ENTRIES).filter(e => e.tabId === tab.id);
    const panel   = document.getElementById('nav-entries-panel');
    if (!panel) return;

    const rows = entries.length === 0 ? `<tr><td colspan="5" class="text-center text-muted py-3">Aucune entrée</td></tr>` :
      entries.map(e => {
        const mc = DB.get(DB.C.ENTRY_MEDIA).filter(m => m.entryId === e.id).length;
        return `<tr>
          <td>
            ${e.photo ? `<img src="${e.photo}" alt="" style="width:40px;height:40px;object-fit:cover;border-radius:6px;margin-right:8px;vertical-align:middle">` : '<span style="display:inline-block;width:40px;height:40px;background:var(--bg-muted);border-radius:6px;margin-right:8px;vertical-align:middle;text-align:center;line-height:40px">🏢</span>'}
            <strong>${App.esc(e.name)}</strong>
          </td>
          <td style="font-size:.85rem">${App.esc(e.address)}, ${App.esc(e.city)}</td>
          <td>${'★'.repeat(e.rating||0)}${'☆'.repeat(5-(e.rating||0))}</td>
          <td>${e.active ? '<span class="status-active">Actif</span>' : '<span class="status-inactive">Inactif</span>'}</td>
          <td>
            <div class="d-flex gap-1 flex-wrap">
              <button class="btn btn-sm btn-outline-info btn-media-entry" data-id="${e.id}"
                      aria-label="Médias de ${App.esc(e.name)}">🖼️ ${mc}</button>
              <button class="btn btn-sm btn-outline-secondary btn-edit-entry" data-id="${e.id}" aria-label="Modifier ${App.esc(e.name)}">✏️</button>
              <button class="btn btn-sm btn-outline-danger btn-del-entry" data-id="${e.id}" aria-label="Supprimer ${App.esc(e.name)}">🗑️</button>
            </div>
          </td>
        </tr>`;
      }).join('');

    panel.innerHTML = `
    <div class="card shadow-sm">
      <div class="card-header d-flex justify-content-between align-items-center" style="background:var(--bg-muted)">
        <h3 class="mb-0" style="font-size:1rem;font-weight:700">${App.esc(tab.icon)} Entrées — ${App.esc(tab.label)}</h3>
        <button class="btn btn-sm btn-primary btn-add-entry" data-tab-id="${tab.id}">➕ Ajouter une adresse</button>
      </div>
      <div class="card-body p-0">
        <div class="admin-table-wrap">
          <table class="admin-table" aria-label="Entrées de l'onglet ${App.esc(tab.label)}">
            <thead>
              <tr>
                <th scope="col">Nom</th>
                <th scope="col">Adresse</th>
                <th scope="col">Note</th>
                <th scope="col">Statut</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    </div>`;

    // Ajouter zone pour médias (après le tableau entrées)
    if (!document.getElementById('nav-media-panel')) {
      const mediaDiv = document.createElement('div');
      mediaDiv.id = 'nav-media-panel';
      mediaDiv.className = 'mt-3';
      panel.after(mediaDiv);
    } else {
      document.getElementById('nav-media-panel').innerHTML = '';
    }

    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });

    panel.querySelector('.btn-add-entry')?.addEventListener('click', () => {
      this.showNavEntryForm(tab);
    });

    panel.querySelectorAll('.btn-media-entry').forEach(btn => {
      btn.addEventListener('click', () => {
        const entry = DB.byId(DB.C.NAV_ENTRIES, btn.dataset.id);
        if (entry) this.renderEntryMediaAdmin(entry, tab);
      });
    });

    panel.querySelectorAll('.btn-edit-entry').forEach(btn => {
      btn.addEventListener('click', () => {
        const entry = DB.byId(DB.C.NAV_ENTRIES, btn.dataset.id);
        if (entry) this.showNavEntryForm(tab, entry);
      });
    });

    panel.querySelectorAll('.btn-del-entry').forEach(btn => {
      btn.addEventListener('click', () => {
        App.showConfirm('Supprimer cette entrée ?', '', () => {
          DB.delete(DB.C.NAV_ENTRIES, btn.dataset.id);
          App.showToast('Entrée supprimée.', 'success');
          this.renderNavEntriesPanel(tab);
          const c = document.getElementById('admin-content');
          c.innerHTML = this.renderNavTabs(); this.bindNavTabsEvents();
          setTimeout(() => this.renderNavEntriesPanel(tab), 50);
        });
      });
    });
  },

  // ── Formulaire Entrée (adresse + photo + note) ─────────────────
  showNavEntryForm(tab, existing = null, onSaved = null) {
    const isEdit = !!existing;
    const e = existing || {};
    App.showModal(
      isEdit ? `Modifier — ${App.esc(e.name||'')}` : `Nouvelle adresse — ${App.esc(tab.label)}`,
      `<form id="form-admin-entry" novalidate>

        <div class="mb-3">
          <label class="form-label-av" for="ae-name">Nom <span class="required" aria-hidden="true">*</span></label>
          <input type="text" class="form-control form-control-av" id="ae-name" required
                 value="${App.esc(e.name||'')}" placeholder="ex : Office de Tourisme de Draguignan" maxlength="100">
        </div>

        <div class="row g-3 mb-3">
          <div class="col-md-8">
            <label class="form-label-av" for="ae-address">Adresse <span class="required" aria-hidden="true">*</span></label>
            <input type="text" class="form-control form-control-av" id="ae-address" required
                   value="${App.esc(e.address||'')}" placeholder="N° et nom de la voie" maxlength="120">
          </div>
          <div class="col-md-4">
            <label class="form-label-av" for="ae-postal">Code postal</label>
            <input type="text" class="form-control form-control-av" id="ae-postal"
                   value="${App.esc(e.postalCode||'')}" placeholder="83300" maxlength="10">
          </div>
        </div>

        <div class="row g-3 mb-3">
          <div class="col-md-6">
            <label class="form-label-av" for="ae-city">Ville <span class="required" aria-hidden="true">*</span></label>
            <input type="text" class="form-control form-control-av" id="ae-city" required
                   value="${App.esc(e.city||'')}" placeholder="Draguignan" maxlength="80">
          </div>
          <div class="col-md-6">
            <label class="form-label-av" for="ae-phone">Téléphone</label>
            <input type="tel" class="form-control form-control-av" id="ae-phone"
                   value="${App.esc(e.phone||'')}" placeholder="04 94 00 00 00" maxlength="20">
          </div>
        </div>

        <div class="mb-3">
          <label class="form-label-av" for="ae-website">Site web</label>
          <input type="url" class="form-control form-control-av" id="ae-website"
                 value="${App.esc(e.website||'')}" placeholder="https://…" maxlength="200">
        </div>

        <div class="mb-3">
          <label class="form-label-av">Note d'accessibilité <span class="required" aria-hidden="true">*</span></label>
          <div class="d-flex align-items-center gap-2" role="group" aria-label="Note de 1 à 5">
            ${[1,2,3,4,5].map(n => `
              <label class="d-flex flex-column align-items-center gap-1" style="cursor:pointer">
                <input type="radio" name="ae-rating" value="${n}" class="sr-only"
                       ${(e.rating||0)===n ? 'checked' : ''} required>
                <span class="star-radio" data-val="${n}" style="font-size:1.5rem;cursor:pointer;transition:.15s">
                  ${n <= (e.rating||0) ? '★' : '☆'}
                </span>
                <span style="font-size:.7rem;color:var(--text-muted)">${n}</span>
              </label>`).join('')}
            <span id="ae-rating-label" style="font-size:.85rem;color:var(--text-muted);margin-left:.5rem">${e.rating ? e.rating+'/5' : 'Choisir'}</span>
          </div>
        </div>

        <div class="mb-3">
          <label class="form-label-av" for="ae-desc">Description / accessibilité</label>
          <textarea class="form-control form-control-av" id="ae-desc" rows="3"
                    placeholder="Décrivez les équipements accessibles, services spéciaux…" maxlength="500">${App.esc(e.description||'')}</textarea>
        </div>

        <div class="mb-3">
          <label class="form-label-av" for="ae-photo">Photo
            <span class="form-hint d-block">JPEG / PNG · 2 Mo max · Stockée en base64</span>
          </label>
          <div class="entry-photo-wrap d-flex align-items-start gap-3 flex-wrap">
            <div id="ae-photo-preview" style="width:90px;height:90px;border-radius:8px;overflow:hidden;background:var(--bg-muted);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:2rem">
              ${e.photo ? `<img src="${e.photo}" alt="Aperçu" style="width:100%;height:100%;object-fit:cover">` : '🏢'}
            </div>
            <div style="flex:1;min-width:180px">
              <input type="file" class="form-control form-control-av" id="ae-photo"
                     accept="image/jpeg,image/png,image/webp"
                     aria-describedby="ae-photo-hint">
              <p class="form-hint" id="ae-photo-hint">Laissez vide pour conserver la photo actuelle.</p>
              ${e.photo ? '<button type="button" class="btn btn-sm btn-outline-danger mt-1" id="ae-photo-remove">🗑️ Supprimer la photo</button>' : ''}
            </div>
          </div>
        </div>

        <div class="d-flex gap-2 justify-content-end mt-3">
          <button type="button" class="btn btn-outline-secondary" onclick="App.closeModal()">Annuler</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Enregistrer' : 'Ajouter'}</button>
        </div>
      </form>`,
      'modal-lg'
    );

    // Étoiles interactives
    let currentRating = e.rating || 0;
    const stars = document.querySelectorAll('.star-radio');
    const ratingLabel = document.getElementById('ae-rating-label');
    function updateStars(val) {
      stars.forEach(s => { s.textContent = parseInt(s.dataset.val) <= val ? '★' : '☆'; s.style.color = parseInt(s.dataset.val) <= val ? 'var(--color-accent)' : 'var(--text-muted)'; });
      if (ratingLabel) ratingLabel.textContent = val ? val+'/5' : 'Choisir';
    }
    updateStars(currentRating);
    stars.forEach(s => {
      s.addEventListener('click', () => { currentRating = parseInt(s.dataset.val); updateStars(currentRating); document.querySelector(`input[name="ae-rating"][value="${currentRating}"]`).checked = true; });
      s.addEventListener('mouseover', () => updateStars(parseInt(s.dataset.val)));
      s.addEventListener('mouseout',  () => updateStars(currentRating));
    });

    // Aperçu photo
    let photoBase64 = e.photo || '';
    document.getElementById('ae-photo')?.addEventListener('change', function() {
      const file = this.files[0];
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) { App.showToast('Image trop lourde (max 2 Mo).', 'error'); this.value=''; return; }
      const reader = new FileReader();
      reader.onload = ev => {
        photoBase64 = ev.target.result;
        const prev = document.getElementById('ae-photo-preview');
        if (prev) prev.innerHTML = `<img src="${photoBase64}" alt="Aperçu" style="width:100%;height:100%;object-fit:cover">`;
      };
      reader.readAsDataURL(file);
    });
    document.getElementById('ae-photo-remove')?.addEventListener('click', () => {
      photoBase64 = '';
      const prev = document.getElementById('ae-photo-preview');
      if (prev) prev.innerHTML = '🏢';
      const inp = document.getElementById('ae-photo');
      if (inp) inp.value = '';
    });

    // Soumission
    document.getElementById('form-admin-entry')?.addEventListener('submit', ev => {
      ev.preventDefault();
      const name    = document.getElementById('ae-name').value.trim();
      const address = document.getElementById('ae-address').value.trim();
      const city    = document.getElementById('ae-city').value.trim();

      if (!name)    { App.showToast('Le nom est requis.', 'error');    return; }
      if (!address) { App.showToast("L'adresse est requise.", 'error'); return; }
      if (!city)    { App.showToast('La ville est requise.', 'error');  return; }
      if (!currentRating) { App.showToast('Choisissez une note.', 'error'); return; }

      const data = {
        tabId:       tab.id,
        name,
        address,
        city,
        postalCode:  document.getElementById('ae-postal').value.trim(),
        phone:       document.getElementById('ae-phone').value.trim(),
        website:     document.getElementById('ae-website').value.trim(),
        description: document.getElementById('ae-desc').value.trim(),
        rating:      currentRating,
        photo:       photoBase64,
        active:      existing?.active ?? true,
      };

      if (isEdit) {
        DB.update(DB.C.NAV_ENTRIES, existing.id, data);
        App.showToast(`« ${name} » modifié.`, 'success');
      } else {
        DB.insert(DB.C.NAV_ENTRIES, data);
        App.showToast(`« ${name} » ajouté !`, 'success');
      }
      App.closeModal();
      if (typeof onSaved === 'function') {
        onSaved();
      } else {
        const c = document.getElementById('admin-content');
        c.innerHTML = this.renderNavTabs(); this.bindNavTabsEvents();
        setTimeout(() => this.renderNavEntriesPanel(tab), 50);
      }
    });
  },


  // ══════════════════════════════════════════════════════════════
  //  GESTION DES MÉDIAS PAR LIEU (admin)
  // ══════════════════════════════════════════════════════════════

  renderEntryMediaAdmin(entry, tab) {
    const panel = document.getElementById('nav-media-panel');
    if (!panel) return;

    const allMedia = DB.get(DB.C.ENTRY_MEDIA)
      .filter(m => m.entryId === entry.id)
      .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

    const cards = allMedia.length === 0
      ? `<p class="text-muted fst-italic" style="font-size:.9rem">Aucun média publié pour ce lieu.</p>`
      : `<div class="admin-media-grid">
          ${allMedia.map(m => {
            const isVideo = m.type === 'video';
            const embed   = isVideo ? App._parseVideoEmbed(m.data) : null;
            const date    = new Date(m.createdAt).toLocaleDateString('fr-FR');
            return `<div class="admin-media-card ${m.active ? '' : 'inactive'}" data-id="${m.id}">
              ${isVideo
                ? `<div class="admin-media-card-video">🎬</div>`
                : (m.data ? `<img src="${m.data}" alt="${App.esc(m.caption||'Photo')}">` : `<div class="admin-media-card-video" style="background:var(--bg-muted);color:var(--text-muted)">🖼️</div>`)}
              <div class="admin-media-card-body">
                <p class="admin-media-card-caption">${App.esc(m.caption||'—')}</p>
                <div class="admin-media-card-meta">
                  <span>${isVideo ? '▶ Vidéo' : '📷 Photo'}</span>
                  <span>${App.esc(m.userPseudo||'?')}</span>
                </div>
                <div class="admin-media-card-meta">
                  <span>${date}</span>
                  ${m.active ? '<span class="status-active">Actif</span>' : '<span class="status-inactive">Inactif</span>'}
                </div>
                <div class="admin-media-card-actions mt-1">
                  <button class="btn btn-outline-secondary btn-adm-edit-media" data-id="${m.id}"
                          title="Modifier" aria-label="Modifier ce média">✏️</button>
                  <button class="btn ${m.active ? 'btn-outline-warning' : 'btn-outline-success'} btn-adm-toggle-media"
                          data-id="${m.id}" title="${m.active ? 'Désactiver' : 'Activer'}"
                          aria-label="${m.active ? 'Désactiver' : 'Activer'} ce média">
                    ${m.active ? '⏸️' : '▶️'}
                  </button>
                  <button class="btn btn-outline-danger btn-adm-del-media" data-id="${m.id}"
                          title="Supprimer" aria-label="Supprimer ce média">🗑️</button>
                </div>
              </div>
            </div>`;
          }).join('')}
        </div>`;

    panel.innerHTML = `
    <div class="card shadow-sm">
      <div class="card-header d-flex justify-content-between align-items-center flex-wrap gap-2" style="background:var(--bg-muted)">
        <div>
          <h3 class="mb-0" style="font-size:1rem;font-weight:700">
            🖼️ Médias — <span style="color:var(--color-primary)">${App.esc(entry.name)}</span>
          </h3>
          <small class="text-muted">${allMedia.length} média${allMedia.length>1?'s':''} · ${allMedia.filter(m=>m.active).length} actif${allMedia.filter(m=>m.active).length>1?'s':''}</small>
        </div>
        <button class="btn btn-sm btn-primary btn-adm-add-media" aria-label="Ajouter un média pour ce lieu">
          ➕ Ajouter un média
        </button>
      </div>
      <div class="card-body">${cards}</div>
    </div>`;

    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Ajouter
    panel.querySelector('.btn-adm-add-media')?.addEventListener('click', () => {
      this.showAdminMediaForm(entry, tab);
    });

    // Modifier
    panel.querySelectorAll('.btn-adm-edit-media').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = DB.byId(DB.C.ENTRY_MEDIA, btn.dataset.id);
        if (m) this.showAdminMediaForm(entry, tab, m);
      });
    });

    // Toggle actif / inactif
    panel.querySelectorAll('.btn-adm-toggle-media').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = DB.byId(DB.C.ENTRY_MEDIA, btn.dataset.id);
        if (!m) return;
        DB.update(DB.C.ENTRY_MEDIA, m.id, { active: !m.active });
        App.showToast(m.active ? 'Média désactivé.' : 'Média activé.', 'info');
        this.renderEntryMediaAdmin(entry, tab);
      });
    });

    // Supprimer
    panel.querySelectorAll('.btn-adm-del-media').forEach(btn => {
      btn.addEventListener('click', () => {
        App.showConfirm('Supprimer définitivement ce média ?', 'Cette action est irréversible.', () => {
          DB.delete(DB.C.ENTRY_MEDIA, btn.dataset.id);
          App.showToast('Média supprimé.', 'success');
          this.renderEntryMediaAdmin(entry, tab);
        });
      });
    });
  },

  // ── Formulaire admin : créer ou modifier un média ─────────────
  showAdminMediaForm(entry, tab, existing = null) {
    const isEdit  = !!existing;
    const m       = existing || {};
    let   mediaType   = m.type || 'photo';
    let   photoBase64 = m.type === 'photo' ? (m.data||'') : '';

    App.showModal(
      isEdit ? `Modifier le média` : `Ajouter un média — ${App.esc(entry.name)}`,
      `<form id="form-adm-media" novalidate>

        <!-- Toggle type -->
        <div class="mb-3">
          <label class="form-label-av">Type de média</label>
          <div class="media-type-toggle" role="group">
            <button type="button" class="media-type-btn ${mediaType==='photo'?'active':''}" data-mtype="photo">📷 Photo</button>
            <button type="button" class="media-type-btn ${mediaType==='video'?'active':''}" data-mtype="video">🎬 Vidéo</button>
          </div>
        </div>

        <!-- Zone photo -->
        <div id="adm-photo-zone" ${mediaType!=='photo'?'style="display:none"':''}>
          ${isEdit && m.type==='photo' && m.data ? `<img src="${m.data}" alt="Photo actuelle" style="width:100%;max-height:200px;object-fit:cover;border-radius:8px;margin-bottom:.75rem">` : ''}
          <div class="media-drop-zone" id="adm-drop-zone">
            <input type="file" id="adm-file-input" accept="image/jpeg,image/png,image/webp" aria-label="Choisir une photo">
            <span style="font-size:2rem" aria-hidden="true">📷</span>
            <p style="font-weight:700;margin:0">${isEdit && m.data ? 'Remplacer la photo' : 'Glissez une photo ici'}</p>
            <p style="font-size:.82rem;color:var(--text-muted);margin:0">JPEG / PNG / WebP · max 1,5 Mo</p>
          </div>
          <div id="adm-photo-preview" class="mt-2" style="display:none">
            <img id="adm-preview-img" src="" alt="Aperçu" style="width:100%;max-height:180px;object-fit:cover;border-radius:8px">
          </div>
        </div>

        <!-- Zone vidéo -->
        <div id="adm-video-zone" ${mediaType!=='video'?'style="display:none"':''}>
          <label class="form-label-av" for="adm-video-url">URL de la vidéo</label>
          <input type="url" class="form-control form-control-av" id="adm-video-url"
                 value="${App.esc(m.type==='video' ? m.data||'' : '')}"
                 placeholder="https://www.youtube.com/watch?v=… ou lien direct .mp4">
          <p class="form-hint">YouTube, Vimeo ou lien direct .mp4 acceptés.</p>
          <div id="adm-video-preview" style="display:${m.type==='video'&&m.data?'block':'none'};margin-top:.75rem">
            ${m.type==='video'&&m.data
              ? `<div class="media-viewer-iframe-wrap" style="max-width:100%;border-radius:8px;overflow:hidden">
                   ${App._parseVideoEmbed(m.data).type==='iframe'
                     ? `<iframe src="${App._parseVideoEmbed(m.data).src}" allowfullscreen></iframe>`
                     : `<video src="${App._parseVideoEmbed(m.data).src}" controls style="width:100%"></video>`}
                 </div>`
              : ''}
          </div>
        </div>

        <!-- Légende -->
        <div class="mt-3">
          <label class="form-label-av" for="adm-caption">Légende</label>
          <input type="text" class="form-control form-control-av" id="adm-caption"
                 value="${App.esc(m.caption||'')}" placeholder="Décrivez ce que l\'on voit…" maxlength="120">
        </div>

        <!-- Statut -->
        <div class="mt-3">
          <label class="check-av">
            <input type="checkbox" id="adm-active" ${(existing?.active ?? true) ? 'checked' : ''}>
            <span>Média actif (visible sur le site)</span>
          </label>
        </div>

        <div class="d-flex gap-2 justify-content-end mt-4">
          <button type="button" class="btn btn-outline-secondary" onclick="App.closeModal()">Annuler</button>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Enregistrer' : 'Publier'}</button>
        </div>
      </form>`,
      'modal-lg'
    );

    // Toggle type
    document.querySelectorAll('.media-type-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        mediaType = btn.dataset.mtype;
        document.querySelectorAll('.media-type-btn').forEach(b => b.classList.toggle('active', b.dataset.mtype===mediaType));
        document.getElementById('adm-photo-zone').style.display = mediaType==='photo' ? '' : 'none';
        document.getElementById('adm-video-zone').style.display = mediaType==='video' ? '' : 'none';
      });
    });

    // Drop zone photo
    const dz = document.getElementById('adm-drop-zone');
    const fi = document.getElementById('adm-file-input');
    const applyFile = file => {
      if (!file) return;
      if (file.size > 1.5*1024*1024) { App.showToast('Image trop lourde (max 1,5 Mo).','error'); return; }
      const r = new FileReader();
      r.onload = ev => {
        photoBase64 = ev.target.result;
        document.getElementById('adm-photo-preview').style.display = '';
        document.getElementById('adm-preview-img').src = photoBase64;
      };
      r.readAsDataURL(file);
    };
    fi?.addEventListener('change', e => applyFile(e.target.files[0]));
    dz?.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('drag-over'); });
    dz?.addEventListener('dragleave', () => dz.classList.remove('drag-over'));
    dz?.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('drag-over'); applyFile(e.dataTransfer.files[0]); });

    // Aperçu URL vidéo
    document.getElementById('adm-video-url')?.addEventListener('input', function() {
      const url   = this.value.trim();
      const wrap  = document.getElementById('adm-video-preview');
      if (!url) { wrap.style.display='none'; wrap.innerHTML=''; return; }
      const embed = App._parseVideoEmbed(url);
      wrap.style.display = '';
      wrap.innerHTML = `<div class="media-viewer-iframe-wrap" style="max-width:100%;border-radius:8px;overflow:hidden">
        ${embed.type==='iframe'
          ? `<iframe src="${embed.src}" allowfullscreen></iframe>`
          : `<video src="${embed.src}" controls style="width:100%"></video>`}
      </div>`;
    });

    // Soumission
    document.getElementById('form-adm-media')?.addEventListener('submit', ev => {
      ev.preventDefault();
      const caption = document.getElementById('adm-caption').value.trim();
      const active  = document.getElementById('adm-active').checked;

      let data;
      if (mediaType === 'photo') {
        if (!photoBase64 && !isEdit) { App.showToast('Ajoutez une photo.','error'); return; }
        data = { type:'photo', data: photoBase64 || (m.data||''), caption, active };
      } else {
        const url = document.getElementById('adm-video-url').value.trim();
        if (!url) { App.showToast("Entrez l'URL de la vidéo.",'error'); return; }
        data = { type:'video', data: url, caption, active };
      }

      if (isEdit) {
        DB.update(DB.C.ENTRY_MEDIA, existing.id, data);
        App.showToast('Média modifié.', 'success');
      } else {
        DB.insert(DB.C.ENTRY_MEDIA, {
          ...data,
          entryId: entry.id, tabId: tab.id,
          userId: Auth.currentUser?.id || 'admin',
          userPseudo: Auth.currentUser?.pseudo || 'admin',
        });
        App.showToast('Média ajouté !', 'success');
      }
      App.closeModal();
      this.renderEntryMediaAdmin(entry, tab);
    });
  },


  // ══════════════════════════════════════════════════════════════
  //  ADMINISTRATION DES VIDÉOS
  // ══════════════════════════════════════════════════════════════

  renderAdminVideos() {
    // Toutes les vidéos autonomes
    const standalone = DB.get(DB.C.VIDEOS)
      .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Toutes les vidéos des publications
    const pubVids = [];
    DB.get(DB.C.PUBLICATIONS).filter(p => p.active && p.videos?.length).forEach(p => {
      (p.videos||[]).forEach(v => {
        const nv = App.normalizeVideo(v);
        if (nv && nv.url) pubVids.push({
          ...nv,
          pubId: p.id, pubTitle: p.title,
          userId: p.userId,
          userPseudo: DB.byId(DB.C.USERS, p.userId)?.pseudo || '?',
          active: true,
          createdAt: p.createdAt,
        });
      });
    });

    const rowStandalone = standalone.length === 0
      ? `<tr><td colspan="6" class="text-center text-muted py-3">Aucune vidéo autonome</td></tr>`
      : standalone.map(v => {
          const u    = DB.byId(DB.C.USERS, v.userId);
          const date = new Date(v.createdAt).toLocaleDateString('fr-FR');
          return `<tr>
            <td><strong>${App.esc(v.title||'—')}</strong></td>
            <td class="small" style="max-width:180px"><span class="text-truncate d-block" title="${App.esc(v.url)}">${App.esc(v.url)}</span></td>
            <td><small>${App.esc(u?.pseudo||'?')}</small></td>
            <td><span class="badge ${v.active?'bg-success':'bg-secondary'}">${v.active?'Actif':'Inactif'}</span></td>
            <td><small>${date}</small></td>
            <td>
              <div class="d-flex gap-1">
                <button class="btn btn-xs btn-outline-primary btn-adm-vid-edit"
                        data-source="standalone" data-vid-id="${v.id}"
                        title="Modifier"
                        aria-label="Modifier ${App.esc(v.title)}">✏️</button>
                <button class="btn btn-xs btn-outline-${v.active?'warning':'success'} btn-adm-vid-toggle"
                        data-source="standalone" data-vid-id="${v.id}"
                        title="${v.active?'Désactiver':'Activer'}"
                        aria-label="${v.active?'Désactiver':'Activer'} la vidéo">
                  ${v.active?'⏸️':'▶️'}
                </button>
                <button class="btn btn-xs btn-outline-danger btn-adm-vid-delete"
                        data-source="standalone" data-vid-id="${v.id}"
                        title="Supprimer"
                        aria-label="Supprimer la vidéo">🗑️</button>
              </div>
            </td>
          </tr>`;
        }).join('');

    const rowPub = pubVids.length === 0
      ? `<tr><td colspan="6" class="text-center text-muted py-3">Aucune vidéo dans les publications</td></tr>`
      : pubVids.map(v => {
          const date = new Date(v.createdAt).toLocaleDateString('fr-FR');
          return `<tr>
            <td>
              <a href="#pub/${v.pubId}" class="text-decoration-none small">
                ${App.esc((v.pubTitle||'').substring(0,35))}${v.pubTitle&&v.pubTitle.length>35?'…':''}
              </a>
            </td>
            <td class="small" style="max-width:180px"><span class="text-truncate d-block" title="${App.esc(v.url)}">${App.esc(v.url)}</span></td>
            <td><small>${App.esc(v.userPseudo)}</small></td>
            <td><span class="badge bg-success">Actif</span></td>
            <td><small>${date}</small></td>
            <td>
              <div class="d-flex gap-1">
                <button class="btn btn-xs btn-outline-primary btn-adm-vid-edit"
                        data-source="pub" data-vid-id="${v.id}" title="Modifier" data-pub-id="${v.pubId}"
                        aria-label="Modifier cette vidéo">✏️</button>
                <button class="btn btn-xs btn-outline-danger btn-adm-vid-delete"
                        data-source="pub" data-vid-id="${v.id}" data-pub-id="${v.pubId}"
                        title="Supprimer"
                        aria-label="Supprimer cette vidéo">🗑️</button>
              </div>
            </td>
          </tr>`;
        }).join('');

    return `
    <div role="region" aria-label="Gestion des vidéos">
      <div class="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 class="h4 mb-0">🎬 Gestion des vidéos</h2>
        <button class="btn btn-accent btn-sm" id="btn-adm-add-video">+ Ajouter une vidéo</button>
      </div>

      <!-- Vidéos autonomes -->
      <h3 class="h5 mt-2 mb-3">Vidéos autonomes (${standalone.length})</h3>
      <div class="card mb-5">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0" aria-label="Vidéos autonomes">
              <thead class="table-dark">
                <tr>
                  <th scope="col">Titre</th>
                  <th scope="col">URL</th>
                  <th scope="col">Auteur</th>
                  <th scope="col">Statut</th>
                  <th scope="col">Date</th>
                  <th scope="col"><span class="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>${rowStandalone}</tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Vidéos des publications -->
      <h3 class="h5 mb-3">Vidéos dans les publications (${pubVids.length})</h3>
      <div class="card">
        <div class="card-body p-0">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0" aria-label="Vidéos des publications">
              <thead class="table-dark">
                <tr>
                  <th scope="col">Publication</th>
                  <th scope="col">URL</th>
                  <th scope="col">Auteur</th>
                  <th scope="col">Statut</th>
                  <th scope="col">Date</th>
                  <th scope="col"><span class="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>${rowPub}</tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;
  },

  bindAdminVideosEvents() {
    const content = document.getElementById('admin-content');
    const refresh = () => {
      content.innerHTML = this.renderAdminVideos();
      this.bindAdminVideosEvents();
    };

    // Ajouter une vidéo autonome
    document.getElementById('btn-adm-add-video')?.addEventListener('click', () => {
      this._adminVideoForm(refresh);
    });

    // Modifier
    content.querySelectorAll('.btn-adm-vid-edit').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.source === 'standalone') {
          const v = DB.byId(DB.C.VIDEOS, btn.dataset.vidId);
          if (v) this._adminVideoForm(refresh, v);
        } else {
          const pub = DB.byId(DB.C.PUBLICATIONS, btn.dataset.pubId);
          if (!pub) return;
          const vids = (pub.videos||[]).map(v => App.normalizeVideo(v)).filter(Boolean);
          const vid  = vids.find(v => v.id === btn.dataset.vidId);
          if (!vid) return;
          this._adminPubVideoForm(refresh, pub, vid);
        }
      });
    });

    // Toggle actif/inactif (vidéos autonomes seulement)
    content.querySelectorAll('.btn-adm-vid-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.source !== 'standalone') return;
        const v = DB.byId(DB.C.VIDEOS, btn.dataset.vidId);
        if (!v) return;
        DB.update(DB.C.VIDEOS, v.id, { active: !v.active });
        App.showToast(v.active ? 'Vidéo désactivée.' : 'Vidéo activée.','info');
        refresh();
      });
    });

    // Supprimer
    content.querySelectorAll('.btn-adm-vid-delete').forEach(btn => {
      btn.addEventListener('click', () => {
        App.showConfirm('Supprimer cette vidéo ?','Cette action est irréversible.', () => {
          if (btn.dataset.source === 'standalone') {
            DB.delete(DB.C.VIDEOS, btn.dataset.vidId);
          } else {
            const pub = DB.byId(DB.C.PUBLICATIONS, btn.dataset.pubId);
            if (!pub) return;
            const vids = (pub.videos||[]).map(v => App.normalizeVideo(v)).filter(v => v && v.id !== btn.dataset.vidId);
            DB.update(DB.C.PUBLICATIONS, pub.id, { videos: vids });
          }
          App.showToast('Vidéo supprimée.','success');
          refresh();
        });
      });
    });
  },

  // ── Formulaire admin : vidéo autonome ────────────────────────
  _adminVideoForm(onSave, existing = null) {
    const isEdit = !!existing;
    const v      = existing || {};
    App.showModal(isEdit ? 'Modifier la vidéo' : 'Ajouter une vidéo', `
      <form id="form-adm-standalone-video" novalidate>
        <div class="mb-3">
          <label class="form-label" for="asv-title">Titre <span class="text-danger">*</span></label>
          <input type="text" id="asv-title" class="form-control" required
                 value="${App.esc(v.title||'')}" placeholder="Titre de la vidéo" maxlength="100">
        </div>
        <div class="mb-3">
          <label class="form-label" for="asv-url">URL <span class="text-danger">*</span></label>
          <input type="url" id="asv-url" class="form-control" required
                 value="${App.esc(v.url||'')}" placeholder="https://www.youtube.com/watch?v=…">
          <div id="asv-preview" class="mt-2" style="display:none"></div>
        </div>
        <div class="mb-3">
          <label class="form-label" for="asv-caption">Description</label>
          <textarea id="asv-caption" class="form-control" rows="2"
                    placeholder="Description…" maxlength="300">${App.esc(v.caption||'')}</textarea>
        </div>
        <div class="mb-3">
          <label class="check-av">
            <input type="checkbox" id="asv-active" ${(existing?.active ?? true) ? 'checked' : ''}>
            <span>Vidéo active (visible sur le site)</span>
          </label>
        </div>
        <div id="asv-error" class="alert alert-danger d-none" role="alert"></div>
        <div class="d-flex gap-2 justify-content-end mt-3">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
          <button type="submit" class="btn btn-accent">${isEdit ? 'Enregistrer' : 'Publier'}</button>
        </div>
      </form>`);

    document.getElementById('asv-url')?.addEventListener('input', function() {
      const url = this.value.trim();
      const wrap = document.getElementById('asv-preview');
      if (!wrap || !url) { if(wrap) wrap.style.display='none'; return; }
      const parsed = App.parseVideoUrl(url);
      wrap.style.display = '';
      wrap.innerHTML = parsed.type === 'file'
        ? `<video src="${url}" controls style="max-width:100%;max-height:160px;border-radius:8px"></video>`
        : parsed.embed
          ? `<div style="position:relative;padding-bottom:40%;overflow:hidden;border-radius:8px;max-width:340px">
               <iframe src="${parsed.embed}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0" allowfullscreen></iframe>
             </div>`
          : '';
    });

    document.getElementById('form-adm-standalone-video')?.addEventListener('submit', e => {
      e.preventDefault();
      const errEl   = document.getElementById('asv-error');
      const title   = document.getElementById('asv-title')?.value.trim();
      const url     = document.getElementById('asv-url')?.value.trim();
      const caption = document.getElementById('asv-caption')?.value.trim()||'';
      const active  = document.getElementById('asv-active')?.checked ?? true;

      if (!title) { errEl.textContent='Titre requis.'; errEl.classList.remove('d-none'); return; }
      if (!url)   { errEl.textContent='URL requise.';  errEl.classList.remove('d-none'); return; }

      if (isEdit) {
        DB.update(DB.C.VIDEOS, existing.id, { title, url, caption, active, updatedAt: new Date().toISOString() });
        App.showToast('Vidéo modifiée !','success');
      } else {
        const cu = Auth.currentUser;
        DB.insert(DB.C.VIDEOS, {
          userId: cu.id, userPseudo: cu.pseudo,
          title, url, caption, active,
        });
        App.showToast('Vidéo ajoutée !','success');
      }
      App.closeModal();
      onSave();
    });
  },

  // ── Formulaire admin : vidéo liée à une publication ────────────
  _adminPubVideoForm(onSave, pub, vid) {
    App.showModal('Modifier la vidéo', `
      <form id="form-adm-pub-video" novalidate>
        <div class="mb-2">
          <span class="badge bg-info text-dark">Publication : ${App.esc((pub.title||'').substring(0,40))}</span>
        </div>
        <div class="mb-3">
          <label class="form-label" for="apv-url">URL <span class="text-danger">*</span></label>
          <input type="url" id="apv-url" class="form-control" required
                 value="${App.esc(vid.url)}" placeholder="YouTube, Vimeo, .mp4…">
          <div id="apv-preview" class="mt-2" style="display:none"></div>
        </div>
        <div class="mb-3">
          <label class="form-label" for="apv-caption">Légende</label>
          <input type="text" id="apv-caption" class="form-control"
                 value="${App.esc(vid.caption||'')}" placeholder="Légende…" maxlength="100">
        </div>
        <div id="apv-error" class="alert alert-danger d-none" role="alert"></div>
        <div class="d-flex gap-2 justify-content-end mt-3">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Annuler</button>
          <button type="submit" class="btn btn-accent">Enregistrer</button>
        </div>
      </form>`);

    document.getElementById('apv-url')?.addEventListener('input', function() {
      const url = this.value.trim();
      const wrap = document.getElementById('apv-preview');
      if (!wrap || !url) { if(wrap) wrap.style.display='none'; return; }
      const parsed = App.parseVideoUrl(url);
      wrap.style.display = '';
      wrap.innerHTML = parsed.type === 'file'
        ? `<video src="${url}" controls style="max-width:100%;max-height:160px;border-radius:8px"></video>`
        : parsed.embed
          ? `<div style="position:relative;padding-bottom:40%;overflow:hidden;border-radius:8px;max-width:340px">
               <iframe src="${parsed.embed}" style="position:absolute;top:0;left:0;width:100%;height:100%;border:0" allowfullscreen></iframe>
             </div>`
          : '';
    });

    document.getElementById('form-adm-pub-video')?.addEventListener('submit', e => {
      e.preventDefault();
      const errEl = document.getElementById('apv-error');
      const url   = document.getElementById('apv-url')?.value.trim();
      const cap   = document.getElementById('apv-caption')?.value.trim()||'';

      if (!url) { errEl.textContent='URL requise.'; errEl.classList.remove('d-none'); return; }

      const pub2 = DB.byId(DB.C.PUBLICATIONS, pub.id);
      const vids = (pub2.videos||[]).map(v => App.normalizeVideo(v)).filter(Boolean);
      const idx  = vids.findIndex(v => v.id === vid.id);
      if (idx > -1) vids[idx] = { id: vid.id, url, caption: cap };
      DB.update(DB.C.PUBLICATIONS, pub.id, { videos: vids });
      App.showToast('Vidéo modifiée !','success');
      App.closeModal();
      onSave();
    });
  },


};
