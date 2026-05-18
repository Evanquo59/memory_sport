//  firebase.js — Authentification + Sauvegarde des parties
//  Firebase Auth (email/password) + Firestore

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";

//  CONFIG FIREBASE (ta config personnelle) 
const firebaseConfig = {
  apiKey: "AIzaSyAmR4pice90fMSi10Ety557XDyM3Ppd0wk",
  authDomain: "memory-sport.firebaseapp.com",
  projectId: "memory-sport",
  storageBucket: "memory-sport.firebasestorage.app",
  messagingSenderId: "995102303955",
  appId: "1:995102303955:web:e6d55b6ded046265b71626"
};

// INITIALISATION 
const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);

// ÉTAT UTILISATEUR COURANT 
// Exposé globalement pour que game.js puisse y accéder
window.currentUser = null;

// SURVEILLANCE DE LA CONNEXION 
// Appelé automatiquement quand l'état auth change
onAuthStateChanged(auth, (user) => {
  if (user) {
    // Utilisateur connecté
    window.currentUser = user;
    // Pré-remplit le champ Joueur 1 avec le pseudo du compte
    const nameField = document.getElementById('name1');
    if (nameField) nameField.value = user.displayName || user.email.split('@')[0];
    // Met à jour la barre utilisateur
    const displayEl = document.getElementById('user-display-name');
    if (displayEl) displayEl.textContent = user.displayName || user.email.split('@')[0];
    // Va directement à l'écran d'accueil si on était sur auth
    if (document.getElementById('screen-auth').classList.contains('active')) {
      window.showScreen('screen-start');
    }
  } else {
    // Utilisateur déconnecté → retour à l'auth
    window.currentUser = null;
    window.showScreen('screen-auth');
  }
});

//  AUTHENTIFICATION

/**
 * Bascule entre les onglets Connexion / Inscription
 * @param {string} tab - 'login' ou 'register'
 */
window.switchTab = function(tab) {
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  // Vide les erreurs
  document.getElementById('login-error').textContent = '';
  document.getElementById('register-error').textContent = '';
};

/**
 * Connexion avec email + mot de passe
 */
window.loginUser = async function() {
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const errorEl  = document.getElementById('login-error');
  errorEl.textContent = '';

  if (!email || !password) {
    errorEl.textContent = 'Remplis tous les champs.';
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, password);
    // onAuthStateChanged s'occupe de la navigation
  } catch (err) {
    errorEl.textContent = traduireErreurFirebase(err.code);
  }
};

/**
 * Inscription avec pseudo + email + mot de passe
 */
window.registerUser = async function() {
  const name     = document.getElementById('register-name').value.trim();
  const email    = document.getElementById('register-email').value.trim();
  const password = document.getElementById('register-password').value;
  const errorEl  = document.getElementById('register-error');
  errorEl.textContent = '';

  if (!name || !email || !password) {
    errorEl.textContent = 'Remplis tous les champs.';
    return;
  }
  if (password.length < 6) {
    errorEl.textContent = 'Le mot de passe doit contenir au moins 6 caractères.';
    return;
  }

  try {
    // Crée le compte
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    // Enregistre le pseudo sur le profil Firebase
    await updateProfile(userCredential.user, { displayName: name });
    window.currentUser = userCredential.user;
    // onAuthStateChanged s'occupe de la navigation
  } catch (err) {
    errorEl.textContent = traduireErreurFirebase(err.code);
  }
};

/**
 * Déconnexion
 */
window.logoutUser = async function() {
  await signOut(auth);
  // onAuthStateChanged redirige vers screen-auth
};

/**
 * Traduit les codes d'erreur Firebase en messages lisibles
 */
function traduireErreurFirebase(code) {
  const messages = {
    'auth/invalid-email':            'Adresse email invalide.',
    'auth/user-not-found':           'Aucun compte avec cet email.',
    'auth/wrong-password':           'Mot de passe incorrect.',
    'auth/email-already-in-use':     'Cet email est déjà utilisé.',
    'auth/weak-password':            'Mot de passe trop faible (min. 6 caractères).',
    'auth/too-many-requests':        'Trop de tentatives. Réessaie plus tard.',
    'auth/invalid-credential':       'Email ou mot de passe incorrect.',
    'auth/network-request-failed':   'Problème de connexion réseau.',
  };
  return messages[code] || 'Une erreur est survenue. Réessaie.';
}
//  FIRESTORE — SAUVEGARDE & RÉCUPÉRATION DES PARTIES

/**
 * Sauvegarde une partie terminée dans Firestore
 * Appelée depuis game.js après chaque fin de partie
 *
 * @param {Object} gameData - Données de la partie
 * @param {string} gameData.player1Name - Pseudo Joueur 1
 * @param {string} gameData.player2Name - Pseudo Joueur 2
 * @param {number} gameData.score1 - Score Joueur 1
 * @param {number} gameData.score2 - Score Joueur 2
 * @param {string} gameData.result - 'win', 'loss', ou 'draw'
 */
window.saveGame = async function(gameData) {
  if (!window.currentUser) return; // pas connecté, on skip

  const saveEl = document.getElementById('save-text');
  try {
    await addDoc(collection(db, 'parties'), {
      userId:      window.currentUser.uid,
      username:    window.currentUser.displayName || window.currentUser.email,
      player1:     gameData.player1Name,
      player2:     gameData.player2Name,
      score1:      gameData.score1,
      score2:      gameData.score2,
      result:      gameData.result,    // 'win', 'loss', 'draw'
      date:        serverTimestamp(),  // timestamp serveur Firebase
    });
    if (saveEl) saveEl.textContent = '✅ Partie sauvegardée !';
  } catch (err) {
    console.error('Erreur sauvegarde:', err);
    if (saveEl) saveEl.textContent = '⚠️ Sauvegarde échouée.';
  }
};

/**
 * Charge l'historique des parties de l'utilisateur connecté
 * et met à jour l'écran Profil
 */
window.loadProfile = async function() {
  if (!window.currentUser) return;

  // Infos du compte
  document.getElementById('profile-username').textContent =
    window.currentUser.displayName || window.currentUser.email.split('@')[0];
  document.getElementById('profile-email').textContent = window.currentUser.email;

  const listEl = document.getElementById('history-list');
  listEl.innerHTML = '<div class="history-loading">Chargement...</div>';

  try {
    // Requête Firestore : toutes les parties de cet utilisateur, triées par date
    const q = query(
      collection(db, 'parties'),
      where('userId', '==', window.currentUser.uid),
      orderBy('date', 'desc')
    );
    const snapshot = await getDocs(q);
    const parties  = [];
    snapshot.forEach(doc => parties.push(doc.data()));

    // Calcul des stats globales
    const total   = parties.length;
    const wins    = parties.filter(p => p.result === 'win').length;
    const losses  = parties.filter(p => p.result === 'loss').length;
    const winrate = total > 0 ? Math.round((wins / total) * 100) : 0;

    document.getElementById('stat-total').textContent   = total;
    document.getElementById('stat-wins').textContent    = wins;
    document.getElementById('stat-losses').textContent  = losses;
    document.getElementById('stat-winrate').textContent = winrate + '%';

    // Affichage de la liste des parties
    if (parties.length === 0) {
      listEl.innerHTML = '<div class="history-empty">Aucune partie jouée pour l\'instant. Lance une partie ! 🎮</div>';
      return;
    }

    listEl.innerHTML = parties.map(p => {
      // Formate la date
      const date = p.date ? new Date(p.date.seconds * 1000) : new Date();
      const dateStr = date.toLocaleDateString('fr-FR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });

      // Badge résultat
      const badge = p.result === 'win'  ? '<span class="badge-win">VICTOIRE</span>'
                  : p.result === 'loss' ? '<span class="badge-loss">DÉFAITE</span>'
                  :                       '<span class="badge-draw">ÉGALITÉ</span>';

      return `
        <div class="history-card ${p.result}">
          <div class="history-card-left">
            ${badge}
            <div class="history-date">${dateStr}</div>
          </div>
          <div class="history-card-center">
            <span class="history-p1">${p.player1}</span>
            <span class="history-score">${p.score1} — ${p.score2}</span>
            <span class="history-p2">${p.player2}</span>
          </div>
        </div>
      `;
    }).join('');

  } catch (err) {
    console.error('Erreur chargement historique:', err);
    listEl.innerHTML = '<div class="history-empty">Erreur de chargement. Vérifie ta connexion.</div>';
  }
};
