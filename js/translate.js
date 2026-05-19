/* ============================================================
   TRANSLATE.JS — Bascule FR ↔ EN (aucune ressource externe)
   RouteLibre · MODE 83 · Draguignan · Accessibilité 100 %
   Compatible SPA (routing par hash) — MutationObserver
   Couvre : côté utilisateur + panneau d'administration
   ============================================================ */
(function () {
  'use strict';

  /* ── Clé de stockage ─────────────────────────────────────── */
  const LS_KEY     = 'rl-lang';
  let   currentLang = localStorage.getItem(LS_KEY) || 'fr';

  /* ══════════════════════════════════════════════════════════
     DICTIONNAIRE FR → EN
     Clés = texte français APRÈS trim()
     Valeurs = traduction anglaise
  ══════════════════════════════════════════════════════════ */
  const FR_TO_EN = {

    /* ── Général / Navbar ───────────────────────────────── */
    'Aller au contenu principal'              : 'Skip to main content',
    'Accueil'                                  : 'Home',
    'Publications'                             : 'Publications',
    'Hôtels accessibles'                       : 'Accessible Hotels',
    'Hôtels'                                   : 'Hotels',
    'Vidéos'                                   : 'Videos',
    'Communauté'                               : 'Community',
    'Administration'                           : 'Administration',
    'Mon profil'                               : 'My Profile',
    'Se déconnecter'                           : 'Log Out',
    'Connexion'                                : 'Log In',
    'Inscription'                              : 'Register',
    'Se connecter'                             : 'Log In',
    'Chargement de RouteLibre…'               : 'Loading RouteLibre…',
    'Retourner en haut de page'               : 'Back to top',
    'Haut de page'                             : 'Top of page',
    'Notifications'                            : 'Notifications',

    /* ── Footer ─────────────────────────────────────────── */
    'Navigation'                               : 'Navigation',
    'Compte'                                   : 'Account',
    'Créer un compte'                          : 'Create Account',
    'Publier'                                  : 'Publish',
    'Accessibilité'                            : 'Accessibility',
    'La communauté des voyageurs en situation de handicap — parce que chaque aventure mérite d\'être partagée.'
      : 'The community for travelers with disabilities — because every adventure deserves to be shared.',
    'Ce site respecte les recommandations WCAG 2.2 niveau AA.'
      : 'This site complies with WCAG 2.2 level AA recommendations.',
    'Utilisez'                                 : 'Use',
    'pour naviguer au clavier,'               : 'to navigate by keyboard,',
    'pour aller au contenu principal.'        : 'to go to the main content.',
    'Signaler un problème d\'accessibilité'   : 'Report an accessibility issue',
    'Mentions légales'                         : 'Legal Notice',
    'Politique de confidentialité'             : 'Privacy Policy',
    ' RouteLibre — Application pédagogique MODE 83 · Draguignan'
      : ' RouteLibre — Educational application MODE 83 · Draguignan',

    /* ── Accueil / Hero ──────────────────────────────────── */
    '♿ Chaque route est la vôtre'             : '♿ Every route is yours',
    'Voyagez'                                  : 'Travel',
    'l\'esprit libre'                          : 'with peace of mind',
    'Le monde'                                 : 'The world',
    'est fait pour vous aussi'                : 'was made for you too',
    'La plateforme communautaire où les voyageurs en situation de handicap\n              partagent leurs expériences, recommandent des lieux accessibles\n              et s\'entraident pour vivre des aventures inoubliables.'
      : 'The community platform where travelers with disabilities\n              share their experiences, recommend accessible places,\n              and support each other to live unforgettable adventures.',
    '🌍 Localisation…'                        : '🌍 Locating…',
    'Rechercher un lieu, une ville, un handicap…'
      : 'Search a place, a city, a disability…',
    'Découvrir les publications'              : 'Discover Publications',
    'Rechercher'                               : 'Search',

    /* ── Stats bloc ─────────────────────────────────────── */
    'Voyageurs inscrits'                       : 'Registered Travelers',
    'Lieux partagés'                           : 'Shared Places',
    'Hôtels référencés'                        : 'Listed Hotels',
    'Commentaires'                             : 'Comments',
    'Statistiques de la plateforme'           : 'Platform Statistics',

    /* ── Hôtels vedette & publications ─────────────────── */
    'Hôtels les mieux notés'                  : 'Top-Rated Hotels',
    'Voir tous →'                              : 'View all →',
    'Aucun hôtel pour l\'instant.'            : 'No hotels yet.',
    'Dernières expériences partagées'         : 'Latest Shared Experiences',
    'Tout voir →'                              : 'See all →',
    'Aucune publication pour l\'instant.'     : 'No publications yet.',

    /* ── Témoignages ────────────────────────────────────── */
    'Ce que dit notre communauté'             : 'What Our Community Says',
    'AccessVoyage m\'a permis de préparer mon voyage à Paris sans stress. Les avis sont précis et vraiment utiles !'
      : 'AccessVoyage allowed me to prepare my trip to Paris stress-free. The reviews are accurate and genuinely useful!',
    'Enfin une plateforme qui comprend nos besoins réels. Les descriptions sont honnêtes, pas de faux espoirs !'
      : 'Finally a platform that understands our real needs. The descriptions are honest, no false hopes!',
    'Je recommande à tous les aidants ! On gagne tellement de temps dans la préparation des voyages.'
      : 'I recommend it to all caregivers! We save so much time preparing trips.',
    'Utilisatrice fauteuil roulant'           : 'Wheelchair user',
    'Malvoyant, voyageur passionné'           : 'Visually impaired, passionate traveler',
    'Aidante et modératrice'                  : 'Caregiver and moderator',

    /* ── CTA final ──────────────────────────────────────── */
    'Rejoignez notre communauté inclusive'    : 'Join Our Inclusive Community',
    'Des milliers de voyageurs partagent déjà leurs expériences accessibles.'
      : 'Thousands of travelers are already sharing their accessible experiences.',
    '✈️ Partager mon expérience'              : '✈️ Share My Experience',
    'S\'inscrire gratuitement →'              : 'Sign Up for Free →',

    /* ── Page Publications ──────────────────────────────── */
    '📝 Publications communautaires'          : '📝 Community Publications',
    'Partagez et découvrez des lieux accessibles vérifiés par la communauté.'
      : 'Share and discover accessible places verified by the community.',
    '+ Nouvelle publication'                   : '+ New Publication',
    'Rejoindre pour publier'                   : 'Join to Publish',
    'Titre, ville, description…'              : 'Title, city, description…',
    'Catégorie'                                : 'Category',
    'Toutes les catégories'                   : 'All Categories',
    'Note minimale'                            : 'Minimum Rating',
    'Toutes les notes'                         : 'All Ratings',
    '4 étoiles et plus'                        : '4 Stars and Above',
    '5 étoiles seulement'                      : '5 Stars Only',
    'Réinitialiser'                            : 'Reset',
    'Aucune publication trouvée.'             : 'No publications found.',
    'Anonyme'                                  : 'Anonymous',

    /* ── Carte publication ──────────────────────────────── */
    'Publié le'                                : 'Published on',

    /* ── Détail publication ─────────────────────────────── */
    'Photos'                                   : 'Photos',
    '✏️ Modifier'                              : '✏️ Edit',
    '🗑️ Supprimer'                             : '🗑️ Delete',
    '🔗 Partager'                              : '🔗 Share',
    '✏️ Modifier la publication'              : '✏️ Edit Publication',
    'Votre commentaire'                        : 'Your comment',
    'Partagez votre expérience ou posez une question…'
      : 'Share your experience or ask a question…',
    'Publier le commentaire'                   : 'Post Comment',
    'pour commenter.'                          : 'to comment.',
    'Aucun commentaire pour l\'instant.'      : 'No comments yet.',
    'Répondre'                                 : 'Reply',

    /* ── Page Hôtels ────────────────────────────────────── */
    '🏨 Hôtels accessibles'                   : '🏨 Accessible Hotels',
    'Trouvez des hôtels vraiment adaptés à votre handicap, vérifiés par notre communauté.'
      : 'Find hotels truly adapted to your disability, verified by our community.',
    'Nom, ville…'                              : 'Name, city…',
    'Ville'                                    : 'City',
    'Toutes les villes'                        : 'All Cities',
    'Type de handicap'                         : 'Disability Type',
    'Tous les handicaps'                       : 'All Disabilities',
    'Note min.'                                : 'Min. Rating',
    'Toutes'                                   : 'All',
    '5 ⭐ seulement'                           : '5 ⭐ Only',
    'Aucun hôtel trouvé.'                      : 'No hotels found.',

    /* ── Détail hôtel ───────────────────────────────────── */
    'Handicaps pris en charge'                 : 'Supported Disabilities',
    'Équipements accessibilité'               : 'Accessibility Features',
    'Contact'                                  : 'Contact',
    'Non renseigné'                            : 'Not provided',
    'Visiter le site web'                      : 'Visit Website',
    '← Retour aux hôtels'                     : '← Back to Hotels',
    'disponible'                               : 'available',
    'non disponible'                           : 'not available',

    /* ── Équipements (AMENITY_LABELS) ───────────────────── */
    'Ascenseur'                                : 'Elevator',
    'Rampe PMR'                                : 'Accessibility Ramp',
    'Chambre adaptée'                          : 'Adapted Room',
    'Douche accessible'                        : 'Accessible Shower',
    'Guidage tactile'                          : 'Tactile Guidance',
    'Personnel formé'                          : 'Trained Staff',
    'Boucle magnétique'                        : 'Hearing Loop',
    'Accès fauteuil'                           : 'Wheelchair Access',
    'Parking PMR'                              : 'Accessible Parking',
    'Piscine accessible'                       : 'Accessible Pool',

    /* ── Types de handicap (HANDICAP_LABELS) ────────────── */
    'Moteur'                                   : 'Motor',
    'Visuel'                                   : 'Visual',
    'Auditif'                                  : 'Hearing',
    'Cognitif'                                 : 'Cognitive',

    /* ── Page Vidéos ────────────────────────────────────── */
    '🎬 Vidéos accessibles'                   : '🎬 Accessible Videos',
    'Découvrez les aménagements réels en vidéo, partagés par la communauté.'
      : 'Discover real accessibility features on video, shared by the community.',
    '+ Ajouter une vidéo'                      : '+ Add a Video',
    'S\'inscrire pour partager'               : 'Sign Up to Share',
    'Aucune vidéo pour l\'instant'            : 'No videos yet',
    'Soyez le premier à partager une vidéo d\'un lieu accessible !'
      : 'Be the first to share a video of an accessible place!',
    'Vidéo autonome'                           : 'Standalone Video',
    'Ajouter une vidéo'                        : 'Add a Video',

    /* ── Page Communauté ────────────────────────────────── */
    '💬 Communauté'                            : '💬 Community',
    'Échangez, posez vos questions et entraidez-vous !'
      : 'Exchange, ask your questions and help each other!',
    '❓ FAQ'                                   : '❓ FAQ',
    '✉️ Questions & Réponses'                 : '✉️ Questions & Answers',
    'Foire aux questions'                      : 'Frequently Asked Questions',

    /* ── Q&A ────────────────────────────────────────────── */
    '✉️ Poser une question'                   : '✉️ Ask a Question',
    'Sujet'                                    : 'Subject',
    'Résumez votre question en quelques mots' : 'Summarize your question in a few words',
    'Message'                                  : 'Message',
    'Décrivez votre question en détail…'      : 'Describe your question in detail…',
    'Envoyer la question'                      : 'Send Question',
    'pour poser une question.'                : 'to ask a question.',
    '📩 Mes questions'                         : '📩 My Questions',
    'Connectez-vous pour voir vos messages.'  : 'Log in to see your messages.',
    'Aucune question envoyée pour l\'instant.': 'No questions sent yet.',
    '✅ Répondu'                               : '✅ Answered',
    '⏳ En attente'                            : '⏳ Pending',
    '💬 Réponse :'                             : '💬 Reply:',

    /* ── Page Profil ────────────────────────────────────── */
    '👤 Mon profil'                            : '👤 My Profile',
    'Administrateur'                           : 'Administrator',
    'Modérateur'                               : 'Moderator',
    'Membre'                                   : 'Member',
    'Membre depuis'                            : 'Member since',
    '✏️ Modifier le profil'                   : '✏️ Edit Profile',
    '🔒 Changer le mot de passe'              : '🔒 Change Password',
    'J\'aime reçus'                            : 'Likes Received',
    '📝 Mes publications'                      : '📝 My Publications',

    /* ── Connexion ──────────────────────────────────────── */
    'Accédez à votre espace AccessVoyage'     : 'Access your AccessVoyage account',
    'Adresse email'                            : 'Email Address',
    'votre@email.fr'                           : 'your@email.com',
    'Mot de passe'                             : 'Password',
    '🔑 Comptes de démonstration'             : '🔑 Demo Accounts',
    'Pas encore de compte ?'                   : "Don't have an account yet?",
    'S\'inscrire'                              : 'Sign Up',

    /* ── Inscription ────────────────────────────────────── */
    'Rejoignez notre communauté de voyageurs inclusifs'
      : 'Join our community of inclusive travelers',
    'Prénom'                                   : 'First Name',
    'Nom'                                      : 'Last Name',
    'Pseudo'                                   : 'Username',
    'Visible par la communauté'               : 'Visible to the community',
    'Email'                                    : 'Email',
    'Confirmer le mot de passe'               : 'Confirm Password',
    'Minimum 8 caractères.'                   : 'Minimum 8 characters.',
    'Créer mon compte'                         : 'Create My Account',
    'Déjà un compte ?'                         : 'Already have an account?',

    /* ── 404 ────────────────────────────────────────────── */
    'Page introuvable'                         : 'Page Not Found',
    'La page que vous cherchez n\'existe pas ou a été déplacée.'
      : 'The page you are looking for does not exist or has been moved.',
    'Retour à l\'accueil'                      : 'Back to Home',

    /* ── Formulaire publication ──────────────────────────── */
    'Modifier la publication'                  : 'Edit Publication',
    'Nouvelle publication'                     : 'New Publication',
    'Titre du lieu'                            : 'Place Title',
    'Ex : Hôtel Mercure Nice Centre'           : 'Ex: Mercure Nice Centre Hotel',
    'Note d\'accessibilité'                    : 'Accessibility Rating',
    'Choisir une catégorie'                    : 'Choose a Category',
    'Nice, Paris…'                             : 'Nice, Paris…',
    'Adresse complète'                         : 'Full Address',
    '1 Rue Example, 75001 Paris'              : '1 Example Street, 75001 Paris',
    'Description détaillée'                   : 'Detailed Description',
    'Décrivez l\'accessibilité du lieu, les aménagements disponibles, votre expérience…'
      : 'Describe the accessibility of the place, available facilities, your experience…',
    'Tags (séparés par des virgules)'         : 'Tags (comma-separated)',
    'fauteuil roulant, PMR, ascenseur…'       : 'wheelchair, accessible, elevator…',
    'Photos (facultatif)'                      : 'Photos (optional)',
    'Glissez vos photos ici ou'               : 'Drag your photos here or',
    'cliquez pour choisir'                    : 'click to choose',
    'JPG, PNG, WebP — max 5 Mo'               : 'JPG, PNG, WebP — max 5 MB',
    '🎬 Vidéos (facultatif)'                  : '🎬 Videos (optional)',
    'URL YouTube, Vimeo ou lien .mp4…'        : 'YouTube, Vimeo URL or .mp4 link…',
    'Légende (facultatif)'                     : 'Caption (optional)',
    '+ Ajouter'                                : '+ Add',
    'Formats supportés : YouTube, Vimeo, lien direct .mp4'
      : 'Supported formats: YouTube, Vimeo, direct .mp4 link',
    'Annuler'                                  : 'Cancel',
    'Modifier'                                 : 'Edit',
    'Titre requis.'                            : 'Title required.',
    'Catégorie requise.'                       : 'Category required.',
    'Description requise.'                     : 'Description required.',

    /* ── Formulaire vidéo ───────────────────────────────── */
    'Modifier la vidéo'                        : 'Edit Video',
    'Titre'                                    : 'Title',
    'Titre de la vidéo'                        : 'Video Title',
    'URL de la vidéo'                          : 'Video URL',
    'YouTube, Vimeo ou lien direct .mp4 acceptés.'
      : 'YouTube, Vimeo or direct .mp4 link accepted.',
    'Description'                              : 'Description',
    'Décrivez ce que montre la vidéo…'        : 'Describe what the video shows…',
    'Enregistrer'                              : 'Save',

    /* ── Modifier profil ────────────────────────────────── */
    'Modifier mon profil'                      : 'Edit My Profile',
    'Bio'                                      : 'Bio',
    'Parlez-vous de vous, de votre handicap, de vos voyages…'
      : 'Tell us about yourself, your disability, your travels…',

    /* ── Changer mot de passe ───────────────────────────── */
    'Changer le mot de passe'                  : 'Change Password',
    'Mot de passe actuel'                      : 'Current Password',
    'Nouveau mot de passe'                     : 'New Password',
    'Confirmer le nouveau mot de passe'       : 'Confirm New Password',
    'Changer'                                  : 'Change',
    'Les nouveaux mots de passe ne correspondent pas.'
      : 'The new passwords do not match.',

    /* ── Confirmations ──────────────────────────────────── */
    'Confirmer'                                : 'Confirm',
    'Supprimer cette publication ?'           : 'Delete this publication?',
    'Cette action est irréversible.'          : 'This action is irreversible.',
    'Supprimer cette vidéo ?'                 : 'Delete this video?',
    'La vidéo sera retirée de cette publication.'
      : 'The video will be removed from this publication.',
    'Fermer la fenêtre modale'                : 'Close dialog',

    /* ── Médias / bandeau miniatures ────────────────────── */
    'Aucun média — connectez-vous pour en ajouter'
      : 'No media — log in to add some',
    'Soyez le premier à partager une photo !'
      : 'Be the first to share a photo!',
    'Médias partagés'                          : 'Shared media',
    '🖼️ Galerie'                              : '🖼️ Gallery',
    '➕ Ajouter'                               : '➕ Add',
    'Aucun média'                              : 'No media',
    'Soyez le premier à partager une photo ou vidéo de ce lieu !'
      : 'Be the first to share a photo or video of this place!',
    '📷 Photo'                                 : '📷 Photo',
    '🎬 Vidéo'                                 : '🎬 Video',
    '▶ Vidéo'                                  : '▶ Video',
    'Glissez vos photos ici'                   : 'Drag your photos here',
    'ou cliquez pour parcourir — JPEG / PNG / WebP · max 1,5 Mo / photo'
      : 'or click to browse — JPEG / PNG / WebP · max 1.5 MB / photo',
    'Légende'                                  : 'Caption',
    'Décrivez ce que l\'on voit…'             : 'Describe what can be seen…',
    '(facultatif)'                             : '(optional)',
    '📤 Publier'                               : '📤 Publish',
    'Connectez-vous pour ajouter des médias.' : 'Log in to add media.',
    'Connectez-vous'                           : 'Log in',
    'Zone de dépôt pour les images. Glissez-déposez ou cliquez pour sélectionner.'
      : 'Drop zone for images. Drag and drop or click to select.',

    /* ── Onglet personnalisé ─────────────────────────────── */
    'Aucune adresse pour le moment'           : 'No addresses yet',
    'Les administrateurs peuvent ajouter des adresses depuis le panneau d\'administration.'
      : 'Administrators can add addresses from the administration panel.',
    'Site web'                                 : 'Website',

    /* ── Admin sidebar ──────────────────────────────────── */
    '📊 Tableau de bord'                       : '📊 Dashboard',
    '👥 Utilisateurs'                          : '👥 Users',
    '📝 Publications'                          : '📝 Publications',
    '✉️ Messages'                              : '✉️ Messages',
    '🏨 Hôtels'                                : '🏨 Hotels',
    '🎬 Vidéos'                                : '🎬 Videos',
    '🧭 Onglets Nav'                           : '🧭 Nav Tabs',

    /* ── Admin tableau de bord ──────────────────────────── */
    'Tableau de bord administration'          : 'Administration dashboard',
    'Utilisateurs'                             : 'Users',
    'Pubs actives'                             : 'Active Publications',
    'Messages en attente'                      : 'Pending Messages',
    '👥 Derniers inscrits'                     : '👥 Latest Registrations',
    'Rôle'                                     : 'Role',
    'Date'                                     : 'Date',
    '📝 Dernières publications'               : '📝 Latest Publications',
    'Auteur'                                   : 'Author',
    'Note'                                     : 'Rating',
    'Derniers utilisateurs inscrits'           : 'Latest registered users',
    'Dernières publications'                   : 'Latest publications',

    /* ── Admin utilisateurs ─────────────────────────────── */
    '👥 Gestion des utilisateurs'             : '👥 User Management',
    '+ Nouvel utilisateur'                     : '+ New User',
    'Utilisateur'                              : 'User',
    'Adresse mail'                             : 'Email Address',
    'Statut'                                   : 'Status',
    'Inscrit le'                               : 'Registered On',
    'Banni'                                    : 'Banned',
    'Actif'                                    : 'Active',
    'Désactivé'                                : 'Disabled',
    'Modifier l\'utilisateur'                 : 'Edit User',
    'Nouvel utilisateur'                       : 'New User',
    'Prénom *'                                 : 'First Name *',
    'Nom *'                                    : 'Last Name *',
    'Pseudo *'                                 : 'Username *',
    'Adresse mail *'                           : 'Email Address *',
    'Mot de passe *'                           : 'Password *',
    'Créer'                                    : 'Create',
    'Gestion des utilisateurs'                : 'User management',
    'Liste des utilisateurs'                   : 'User list',

    /* ── Admin publications ─────────────────────────────── */
    '📝 Gestion des publications'             : '📝 Publication Management',
    'Inactif'                                  : 'Inactive',
    'Gestion des publications'                : 'Publication management',
    'Liste des publications'                   : 'Publication list',

    /* ── Admin messages ─────────────────────────────────── */
    '✉️ Messages & questions'                 : '✉️ Messages & Questions',
    'Aucun message.'                           : 'No messages.',
    'De :'                                     : 'From:',
    'Répondu'                                  : 'Answered',
    'En attente'                               : 'Pending',
    'Votre réponse :'                          : 'Your reply:',
    'Répondre'                                 : 'Reply',
    'Envoyer la réponse'                       : 'Send Reply',
    '✏️ Modifier la réponse'                  : '✏️ Edit Reply',
    'Gestion des messages'                     : 'Message management',

    /* ── Admin hôtels ───────────────────────────────────── */
    '🏨 Gestion des hôtels'                   : '🏨 Hotel Management',
    '+ Ajouter un hôtel'                       : '+ Add a Hotel',
    'Note access.'                             : 'Access. Rating',
    'Modifier l\'hôtel'                        : 'Edit Hotel',
    'Ajouter un hôtel'                         : 'Add a Hotel',
    'Étoiles'                                  : 'Stars',
    'Gamme de prix'                            : 'Price Range',
    'Adresse'                                  : 'Address',
    'Téléphone'                                : 'Phone',
    'Note accessibilité'                       : 'Accessibility Rating',
    'Équipements'                              : 'Equipment',
    'Ajouter'                                  : 'Add',
    'Gestion des hôtels'                       : 'Hotel management',
    'Liste des hôtels'                         : 'Hotel list',

    /* ── Admin FAQ ──────────────────────────────────────── */
    '❓ Gestion de la FAQ'                     : '❓ FAQ Management',
    '+ Ajouter une entrée'                     : '+ Add an Entry',
    'Modifier l\'entrée FAQ'                   : 'Edit FAQ Entry',
    'Nouvelle entrée FAQ'                      : 'New FAQ Entry',
    'Question *'                               : 'Question *',
    'Réponse *'                                : 'Answer *',
    'général, utilisation, contact…'          : 'general, usage, contact…',
    'Gestion de la FAQ'                        : 'FAQ management',

    /* ── Admin onglets de navigation ────────────────────── */
    '🧭 Onglets de navigation'                : '🧭 Navigation Tabs',
    '➕ Nouvel onglet'                          : '➕ New Tab',
    'Onglet'                                   : 'Tab',
    'Entrées'                                  : 'Entries',
    '📋 Entrées'                               : '📋 Entries',
    'Modifier l\'onglet'                       : 'Edit Tab',
    'Nouvel onglet de navigation'             : 'New Navigation Tab',
    'Nom de l\'onglet'                         : 'Tab Name',
    'Icône (emoji)'                            : 'Icon (emoji)',
    'Ordre d\'affichage'                       : 'Display Order',
    'Identifiant URL (slug)'                   : 'URL Identifier (slug)',
    'Minuscules, chiffres et tirets uniquement. Non modifiable après création.'
      : 'Lowercase letters, numbers and hyphens only. Cannot be changed after creation.',
    'Description courte'                       : 'Short Description',
    'Créer l\'onglet'                          : 'Create Tab',
    'Aucun onglet personnalisé'               : 'No custom tabs',
    'Ajoutez des rubriques personnalisées dans la navbar (ex : Offices de tourisme, Restaurants, Plages…).'
      : 'Add custom sections to the navbar (ex: Tourist Offices, Restaurants, Beaches…).',
    'Chaque onglet peut contenir autant d\'adresses que vous le souhaitez, avec photo et note d\'accessibilité.'
      : 'Each tab can contain as many addresses as you want, with photos and accessibility ratings.',
    'Liste des onglets personnalisés'         : 'Custom tabs list',
    'Actions'                                  : 'Actions',

    /* ── Admin entrées de navigation ────────────────────── */
    '➕ Ajouter une adresse'                   : '➕ Add an Address',
    'Aucune entrée'                            : 'No entries',
    'Nom'                                      : 'Name',
    'Code postal'                              : 'Postal Code',
    'Description / accessibilité'            : 'Description / Accessibility',
    'Décrivez les équipements accessibles, services spéciaux…'
      : 'Describe the accessible facilities, special services…',
    'Photo'                                    : 'Photo',
    'JPEG / PNG · 2 Mo max · Stockée en base64'
      : 'JPEG / PNG · 2 MB max · Stored in base64',
    'Laissez vide pour conserver la photo actuelle.'
      : 'Leave empty to keep the current photo.',
    '🗑️ Supprimer la photo'                   : '🗑️ Delete Photo',
    'Choisir'                                  : 'Choose',

    /* ── Admin vidéos ───────────────────────────────────── */
    '🎬 Gestion des vidéos'                   : '🎬 Video Management',
    'Vidéos autonomes'                         : 'Standalone Videos',
    'Aucune vidéo autonome'                    : 'No standalone videos',
    'URL'                                      : 'URL',
    'Vidéos dans les publications'            : 'Videos in Publications',
    'Aucune vidéo dans les publications'      : 'No videos in publications',
    'Publication'                              : 'Publication',
    'Vidéo active (visible sur le site)'      : 'Active video (visible on the site)',
    'Vidéos autonomes'                         : 'Standalone Videos',
    'Gestion des vidéos'                       : 'Video management',
    'Vidéos autonomes'                         : 'Standalone videos',

    /* ── Admin médias ───────────────────────────────────── */
    'Aucun média publié pour ce lieu.'        : 'No media published for this place.',
    '➕ Ajouter un média'                      : '➕ Add Media',
    'Modifier le média'                        : 'Edit Media',
    'Ajouter un média'                         : 'Add Media',
    'Type de média'                            : 'Media Type',
    'Remplacer la photo'                       : 'Replace Photo',
    'Glissez une photo ici'                    : 'Drag a photo here',
    'JPEG / PNG / WebP · max 1,5 Mo'          : 'JPEG / PNG / WebP · max 1.5 MB',
    'Média actif (visible sur le site)'       : 'Active media (visible on the site)',
    'médias'                                   : 'media',

    /* ── Messages toast ─────────────────────────────────── */
    'Connectez-vous pour accéder à cette page.'  : 'Log in to access this page.',
    'Accès refusé.'                              : 'Access denied.',
    'Déconnexion réussie. À bientôt !'           : 'Successfully logged out. See you soon!',
    'Mode sombre activé'                          : 'Dark mode enabled',
    'Mode clair activé'                           : 'Light mode enabled',
    'Taille de texte normale'                     : 'Normal text size',
    'Connectez-vous pour liker.'                  : 'Log in to like.',
    'Lien copié !'                                : 'Link copied!',
    'Publication modifiée !'                      : 'Publication updated!',
    'Publication créée ! Merci pour votre contribution.'
      : 'Publication created! Thank you for your contribution.',
    'Vidéo ajoutée.'                              : 'Video added.',
    'Entrez une URL de vidéo.'                    : 'Enter a video URL.',
    'Commentaire ajouté !'                        : 'Comment added!',
    'Vidéo supprimée.'                            : 'Video deleted.',
    'Vidéo modifiée !'                            : 'Video updated!',
    'Profil mis à jour !'                         : 'Profile updated!',
    'Mot de passe changé !'                       : 'Password changed!',
    'Réponse vide.'                               : 'Empty reply.',
    'Réponse envoyée !'                           : 'Reply sent!',
    'Message archivé.'                            : 'Message archived.',
    'Message supprimé.'                           : 'Message deleted.',
    'Hôtel modifié.'                              : 'Hotel updated.',
    'Hôtel ajouté.'                               : 'Hotel added.',
    'Hôtel supprimé.'                             : 'Hotel deleted.',
    'FAQ modifiée.'                               : 'FAQ updated.',
    'FAQ ajoutée.'                                : 'FAQ added.',
    'Entrée supprimée.'                           : 'Entry deleted.',
    'Utilisateur modifié.'                        : 'User updated.',
    'Utilisateur créé.'                           : 'User created.',
    'Utilisateur supprimé.'                       : 'User deleted.',
    'Publication supprimée.'                      : 'Publication deleted.',
    'Onglet supprimé.'                            : 'Tab deleted.',
    'Onglet modifié.'                             : 'Tab updated.',
    'Onglet désactivé.'                           : 'Tab disabled.',
    'Onglet activé.'                              : 'Tab enabled.',
    'Vidéo désactivée.'                           : 'Video disabled.',
    'Vidéo activée.'                              : 'Video enabled.',
    'Média désactivé.'                            : 'Media disabled.',
    'Média activé.'                               : 'Media enabled.',
    'Média modifié.'                              : 'Media updated.',
    'Média ajouté !'                              : 'Media added!',
    'Média supprimé.'                             : 'Media deleted.',
    'Remplissez tous les champs.'                 : 'Fill in all fields.',
    'Champs requis.'                              : 'Required fields.',
    'Ce slug est déjà utilisé.'                   : 'This slug is already in use.',
    'Slug invalide (minuscules + tirets).'        : 'Invalid slug (lowercase + hyphens).',
    'Le nom est requis.'                          : 'Name is required.',
    'La ville est requise.'                       : 'City is required.',
    'Choisissez une note.'                        : 'Choose a rating.',
    'Image trop lourde (max 2 Mo).'              : 'Image too large (max 2 MB).',
    'Image trop lourde (max 1,5 Mo).'            : 'Image too large (max 1.5 MB).',
    'Ajoutez au moins une photo.'                : 'Add at least one photo.',
    'Ajoutez une photo.'                         : 'Add a photo.',
    'Supprimer cet utilisateur ?'                : 'Delete this user?',
    'Toutes ses données seront supprimées.'       : 'All their data will be deleted.',
    'Supprimer cet hôtel ?'                       : 'Delete this hotel?',
    'Action irréversible.'                        : 'Irreversible action.',
    'Supprimer ?'                                 : 'Delete?',
    'Cette publication sera définitivement supprimée.'
      : 'This publication will be permanently deleted.',
    'Supprimer définitivement ce média ?'         : 'Permanently delete this media?',
    'Toutes ses entrées seront également supprimées.'
      : 'All its entries will also be deleted.',
    'Supprimer cet onglet ?'                      : 'Delete this tab?',
    'Supprimer cette entrée ?'                    : 'Delete this entry?',
    'Supprimer cette entrée FAQ ?'                : 'Delete this FAQ entry?',
    'URL requise.'                                : 'URL required.',
    'Le titre est requis.'                        : 'Title is required.',
    "L'URL est requise."                          : 'URL is required.',
    "L'adresse est requise."                      : 'Address is required.',

    /* ── Vidéo player ───────────────────────────────────── */
    'Votre navigateur ne supporte pas la vidéo.' : 'Your browser does not support video.',
    'Télécharger'                                 : 'Download',
    '▶ Ouvrir sur YouTube'                        : '▶ Open on YouTube',
  };

  /* ══════════════════════════════════════════════════════════
     DICTIONNAIRE ATTRIBUTS aria-label / placeholder / title
  ══════════════════════════════════════════════════════════ */
  const ATTR_FR_TO_EN = {
    'Aller au contenu principal'              : 'Skip to main content',
    'Navigation principale'                   : 'Main navigation',
    'RouteLibre — Retour à l\'accueil'        : 'RouteLibre — Back to home',
    'RouteLibre – Accueil'                    : 'RouteLibre – Home',
    'Ouvrir ou fermer le menu de navigation'  : 'Open or close navigation menu',
    'Ouvrir le menu de navigation'            : 'Open navigation menu',
    'Retourner en haut de page'               : 'Back to top of page',
    'Haut de page'                            : 'Top of page',
    'Agrandir ou réduire la taille du texte'  : 'Enlarge or reduce text size',
    'Ajuster la taille du texte'              : 'Adjust text size',
    'Ajuster la taille du texte (actuellement normale)'
      : 'Adjust text size (currently normal)',
    'Taille du texte'                         : 'Text size',
    'Basculer le thème clair / sombre'        : 'Toggle light / dark theme',
    'Basculer entre le thème clair et sombre' : 'Toggle between light and dark theme',
    'Basculer mode sombre / mode clair'       : 'Toggle dark / light mode',
    'Changer le thème'                        : 'Change theme',
    'Contenu principal'                       : 'Main content',
    'Pied de page'                            : 'Footer',
    'Notifications'                           : 'Notifications',
    'Facebook RouteLibre'                     : 'Facebook RouteLibre',
    'Twitter RouteLibre'                      : 'Twitter RouteLibre',
    'Instagram RouteLibre'                    : 'Instagram RouteLibre',
    'Navigation administration'               : 'Administration navigation',
    'Contenu administration'                  : 'Administration content',
    'Météo et heure locales'                  : 'Local weather and time',
    'Rechercher un lieu accessible'           : 'Search for an accessible place',
    'Lancer la recherche'                     : 'Launch search',
    'Filtres des publications'                : 'Publication filters',
    'Rechercher dans les publications'        : 'Search publications',
    'Filtrer par catégorie'                   : 'Filter by category',
    "Filtrer par note d'accessibilité"        : 'Filter by accessibility rating',
    'Créer une nouvelle publication'          : 'Create a new publication',
    'Filtres des hôtels'                      : 'Hotel filters',
    'Liste des publications'                  : 'Publication list',
    'Liste des hôtels accessibles'            : 'List of accessible hotels',
    'Ajouter une nouvelle vidéo'              : 'Add a new video',
    'Sections de la communauté'               : 'Community sections',
    "Envoyer une question à l'administration" : 'Send a question to the administration',
    'Fermer la fenêtre modale'                : 'Close dialog',
    'Fermer la notification'                  : 'Close notification',
    'Afficher ou masquer le mot de passe'     : 'Show or hide password',
    'Zone de dépôt pour les images. Glissez-déposez ou cliquez pour sélectionner.'
      : 'Drop zone for images. Drag and drop or click to select.',
    /* Placeholders */
    'Rechercher un lieu, une ville, un handicap…'
      : 'Search a place, a city, a disability…',
    'Titre, ville, description…'              : 'Title, city, description…',
    'Nom, ville…'                             : 'Name, city…',
    'votre@email.fr'                          : 'your@email.com',
    'Résumez votre question en quelques mots' : 'Summarize your question in a few words',
    'Décrivez votre question en détail…'      : 'Describe your question in detail…',
    'Partagez votre expérience ou posez une question…'
      : 'Share your experience or ask a question…',
    'Décrivez ce que l\'on voit…'             : 'Describe what can be seen…',
  };

  /* ── Dictionnaire inversé EN → FR ─────────────────────────── */
  const ATTR_EN_TO_FR = Object.fromEntries(
    Object.entries(ATTR_FR_TO_EN).map(([k,v]) => [v,k])
  );

  /* ══════════════════════════════════════════════════════════
     MAP DES NŒUDS TEXTE  TextNode → texte FR d'origine
  ══════════════════════════════════════════════════════════ */
  const nodeMap = new Map();

  /* ── Zones à exclure ───────────────────────────────────────── */
  const SKIP = new Set(['CODE','PRE','SCRIPT','STYLE','TEXTAREA','KBD','SVG','MATH']);
  function inCodeZone(n) {
    let el = n.parentElement;
    while (el) { if (SKIP.has(el.tagName)) return true; el = el.parentElement; }
    return false;
  }

  /* ── Collecte des nœuds texte traduisibles ─────────────────── */
  function collectNodes(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        if (!n.nodeValue.trim())  return NodeFilter.FILTER_REJECT;
        if (inCodeZone(n))        return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (!nodeMap.has(n)) nodeMap.set(n, n.nodeValue);
    }
  }

  /* ── Nettoyage des nœuds détachés du DOM ───────────────────── */
  function purgeDeadNodes() {
    nodeMap.forEach((_, n) => {
      if (!document.contains(n)) nodeMap.delete(n);
    });
  }

  /* ── Application de la langue sur tous les nœuds ──────────── */
  function applyLang(lang) {
    const toEN = (lang === 'en');
    nodeMap.forEach((frText, n) => {
      if (!n.parentNode) return;
      if (toEN) {
        const trimmed = frText.trim();
        const en      = FR_TO_EN[trimmed];
        if (en !== undefined) {
          const lead  = frText.match(/^\s*/)[0];
          const trail = frText.match(/\s*$/)[0];
          n.nodeValue = lead + en + trail;
        }
      } else {
        n.nodeValue = frText;
      }
    });
    applyAttrs(lang);
    document.documentElement.lang = lang;
  }

  /* ── Traduction des attributs aria-label / placeholder / title */
  function applyAttrs(lang) {
    const map = (lang === 'en') ? ATTR_FR_TO_EN : ATTR_EN_TO_FR;
    document.querySelectorAll('[aria-label],[placeholder],[title]').forEach(el => {
      ['aria-label','placeholder','title'].forEach(attr => {
        const val = el.getAttribute(attr);
        if (!val) return;
        const t = map[val.trim()];
        if (t !== undefined) el.setAttribute(attr, t);
      });
    });
  }

  /* ══════════════════════════════════════════════════════════
     BOUTON DE TRADUCTION
  ══════════════════════════════════════════════════════════ */
  function injectButton() {
    if (document.getElementById('langToggle')) return;
    const themeBtn = document.getElementById('btn-theme');
    if (!themeBtn || !themeBtn.parentNode)    return;

    const btn = document.createElement('button');
    btn.id    = 'langToggle';
    btn.type  = 'button';
    btn.className = 'btn btn-sm btn-outline-secondary';
    btn.style.cssText =
      'display:inline-flex;align-items:center;gap:.25rem;' +
      'font-size:.78rem;padding:.28rem .6rem;white-space:nowrap;';
    btn.setAttribute('aria-pressed', String(currentLang === 'en'));
    btn.setAttribute('title',        'Translate / Traduire');
    btn.setAttribute('aria-label',   currentLang === 'en'
      ? 'Switch to French / Passer en français'
      : 'Switch to English / Passer en anglais');
    btn.innerHTML =
      '<span aria-hidden="true">🌐</span>' +
      '<span id="langLabel" aria-live="polite" aria-atomic="true">' +
      (currentLang === 'en' ? 'FR' : 'EN') +
      '</span>';

    themeBtn.parentNode.insertBefore(btn, themeBtn.nextSibling);
    btn.addEventListener('click', toggleLang);
  }

  /* ── Mise à jour de l'état visuel du bouton ────────────────── */
  function updateButton() {
    const btn = document.getElementById('langToggle');
    const lbl = document.getElementById('langLabel');
    if (btn) {
      btn.setAttribute('aria-pressed', String(currentLang === 'en'));
      btn.setAttribute('aria-label', currentLang === 'en'
        ? 'Switch to French / Passer en français'
        : 'Switch to English / Passer en anglais');
    }
    if (lbl) lbl.textContent = (currentLang === 'en') ? 'FR' : 'EN';
  }

  /* ── Bascule FR ↔ EN ───────────────────────────────────────── */
  function toggleLang() {
    currentLang = (currentLang === 'fr') ? 'en' : 'fr';
    localStorage.setItem(LS_KEY, currentLang);
    purgeDeadNodes();
    collectNodes(document.body);
    applyLang(currentLang);
    updateButton();
  }

  /* ── Utilitaire debounce ───────────────────────────────────── */
  function debounce(fn, ms) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }

  /* ══════════════════════════════════════════════════════════
     OBSERVATION SPA — MutationObserver
     L'application recrée le DOM à chaque navigation hash.
     On re-collecte et ré-applique après chaque changement.
  ══════════════════════════════════════════════════════════ */
  function observeSPA() {

    /* ── Contenu principal (routes, pages) ──────────────── */
    const mc = document.getElementById('main-content');
    if (mc) {
      new MutationObserver(debounce(() => {
        purgeDeadNodes();
        collectNodes(mc);
        if (currentLang === 'en') applyLang('en');
      }, 120)).observe(mc, { childList: true, subtree: true });
    }

    /* ── Navbar (reconstruite au login/logout/admin) ─────── */
    const nb = document.getElementById('main-navbar');
    if (nb) {
      new MutationObserver(debounce(() => {
        injectButton();
        purgeDeadNodes();
        collectNodes(nb);
        if (currentLang === 'en') applyLang('en');
        updateButton();
      }, 100)).observe(nb, { childList: true, subtree: true });
    }

    /* ── Toasts (ajoutés dynamiquement à #toast-container) ── */
    const tc = document.getElementById('toast-container');
    if (tc) {
      new MutationObserver(debounce(() => {
        collectNodes(tc);
        if (currentLang === 'en') applyLang('en');
      }, 60)).observe(tc, { childList: true, subtree: true });
    }

    /* ── Modales (ajoutées/supprimées sur document.body) ──── */
    new MutationObserver(debounce(() => {
      const modal = document.getElementById('app-modal');
      if (modal) {
        collectNodes(modal);
        if (currentLang === 'en') applyLang('en');
      }
    }, 100)).observe(document.body, { childList: true });
  }

  /* ══════════════════════════════════════════════════════════
     INITIALISATION
  ══════════════════════════════════════════════════════════ */
  function init() {
    collectNodes(document.body);
    injectButton();
    observeSPA();
    if (currentLang === 'en') applyLang('en');
    console.log(
      '%c[i18n] RouteLibre FR↔EN prêt — ' +
      Object.keys(FR_TO_EN).length + ' entrées',
      'color:#0F766E;font-weight:700;font-family:monospace;'
    );
  }

  /* Lancer APRÈS App.init() (DOMContentLoaded de l'inline script) */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(init, 400));
  } else {
    setTimeout(init, 400);
  }

})();
