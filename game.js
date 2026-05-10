// ============================================================
//  MEMORY SPORT — Logique du jeu (2 joueurs, même écran)
//  Fichier : game.js
// ============================================================

// --- CONFIGURATION ---
// Thème : sports. 8 emojis = 8 paires = 16 cartes (grille 4x4)
const EMOJIS = ['⚽', '🏀', '🎾', '🏊', '🎮', '🏆', '🏈', '🎯'];

// --- ÉTAT DU JEU ---
// Toutes les variables qui décrivent la situation actuelle
let state = {
  player1Name: 'Joueur 1',
  player2Name: 'Joueur 2',
  scores: [0, 0],          // scores[0] = P1, scores[1] = P2
  currentPlayer: 0,        // 0 = P1, 1 = P2
  flippedCards: [],        // cartes actuellement retournées (max 2)
  matchedPairs: 0,         // nombre de paires trouvées
  totalPairs: EMOJIS.length, // 8 paires au total
  locked: false,           // bloque les clics pendant l'animation
  cards: []                // liste des emojis mélangés
};

// --- UTILITAIRES ---

/**
 * Mélange un tableau en place (algorithme Fisher-Yates)
 * Utilisé pour mélanger les cartes à chaque nouvelle partie
 */
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Affiche un message temporaire (toast) en bas de l'écran
 * @param {string} message - Texte à afficher
 * @param {string} type - 'success' (vert) ou 'fail' (rouge)
 */
function showToast(message, type) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast show ' + type;
  // Masque le toast après 1.5 secondes
  setTimeout(() => { toast.className = 'toast'; }, 1500);
}

/**
 * Passe vers un autre écran (start / game / end)
 * @param {string} id - ID de l'écran cible
 */
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

// --- NAVIGATION ---

/** Démarre la partie depuis l'écran d'accueil */
function startGame() {
  // Récupère les noms entrés (ou noms par défaut)
  const n1 = document.getElementById('name1').value.trim();
  const n2 = document.getElementById('name2').value.trim();
  state.player1Name = n1 || 'Joueur 1';
  state.player2Name = n2 || 'Joueur 2';

  // Met à jour l'affichage des noms dans l'en-tête
  document.getElementById('display-name1').textContent = state.player1Name;
  document.getElementById('display-name2').textContent = state.player2Name;

  initBoard();
  showScreen('screen-game');
  updateTurnDisplay();
}

/** Relance une partie sans repasser par le menu */
function restartGame() {
  state.scores = [0, 0];
  state.currentPlayer = 0;
  state.matchedPairs = 0;
  state.flippedCards = [];
  state.locked = false;

  // Remet les scores à 0 dans l'affichage
  document.getElementById('score1').textContent = '0';
  document.getElementById('score2').textContent = '0';

  initBoard();
  showScreen('screen-game');
  updateTurnDisplay();
}

/** Retour au menu principal */
function goToMenu() {
  showScreen('screen-start');
}

/** Demande confirmation avant de relancer (évite les clics accidentels) */
function confirmRestart() {
  if (confirm('Relancer une nouvelle partie ?')) {
    restartGame();
  }
}

// --- INITIALISATION DU PLATEAU ---

/**
 * Crée et mélange les cartes, puis les injecte dans le DOM
 * Chaque emoji est doublé pour former une paire
 */
function initBoard() {
  // Remet l'état du plateau à zéro
  state.scores = [0, 0];
  state.currentPlayer = 0;
  state.matchedPairs = 0;
  state.flippedCards = [];
  state.locked = false;

  // Crée le tableau de cartes : chaque emoji en double
  state.cards = shuffle([...EMOJIS, ...EMOJIS]);

  // Mise à jour de l'interface
  document.getElementById('score1').textContent = '0';
  document.getElementById('score2').textContent = '0';
  document.getElementById('pairs-left').textContent = state.totalPairs;

  // Génère les éléments HTML des cartes
  const board = document.getElementById('board');
  board.innerHTML = '';

  state.cards.forEach((emoji, index) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.index = index;
    card.dataset.emoji = emoji;

    // Structure HTML d'une carte (dos + face)
    card.innerHTML = `
      <div class="card-inner">
        <div class="card-face card-back"></div>
        <div class="card-face card-front">${emoji}</div>
      </div>
    `;

    // Attache l'événement de clic
    card.addEventListener('click', () => onCardClick(card));
    board.appendChild(card);
  });
}

// --- LOGIQUE DE JEU ---

/**
 * Gère le clic sur une carte
 * @param {HTMLElement} card - La carte cliquée
 */
function onCardClick(card) {
  // Ignore le clic si : plateau verrouillé, carte déjà retournée, ou déjà matchée
  if (state.locked) return;
  if (card.classList.contains('flipped')) return;
  if (card.classList.contains('matched')) return;

  // Retourne la carte
  card.classList.add('flipped');
  state.flippedCards.push(card);

  // Si c'est la 2ème carte retournée, on vérifie
  if (state.flippedCards.length === 2) {
    checkMatch();
  }
}

/**
 * Vérifie si les 2 cartes retournées forment une paire
 */
function checkMatch() {
  state.locked = true; // Bloque les clics pendant la vérification

  const [card1, card2] = state.flippedCards;
  const isMatch = card1.dataset.emoji === card2.dataset.emoji;

  if (isMatch) {
    handleMatch(card1, card2);
  } else {
    handleMismatch(card1, card2);
  }
}

/**
 * Traite une paire trouvée
 */
function handleMatch(card1, card2) {
  // Marque les cartes comme matchées
  card1.classList.add('matched');
  card2.classList.add('matched');

  // Incrémente le score du joueur actuel
  state.scores[state.currentPlayer]++;
  const scoreId = state.currentPlayer === 0 ? 'score1' : 'score2';
  document.getElementById(scoreId).textContent = state.scores[state.currentPlayer];

  // Incrémente le nombre de paires trouvées
  state.matchedPairs++;
  document.getElementById('pairs-left').textContent = state.totalPairs - state.matchedPairs;

  const name = state.currentPlayer === 0 ? state.player1Name : state.player2Name;
  showToast(`✅ Bravo ${name} ! Paire trouvée !`, 'success');

  // Réinitialise les cartes sélectionnées
  state.flippedCards = [];
  state.locked = false;

  // Le joueur qui trouve une paire rejoue (on ne change pas de joueur)
  // Vérifie si la partie est terminée
  if (state.matchedPairs === state.totalPairs) {
    setTimeout(endGame, 800);
  }
}

/**
 * Traite un mauvais appariement
 */
function handleMismatch(card1, card2) {
  // Ajoute l'animation d'erreur
  card1.classList.add('wrong');
  card2.classList.add('wrong');

  const name = state.currentPlayer === 0 ? state.player1Name : state.player2Name;
  showToast(`❌ Raté ${name} !`, 'fail');

  // Après 1 seconde, on retourne les cartes face cachée
  setTimeout(() => {
    card1.classList.remove('flipped', 'wrong');
    card2.classList.remove('flipped', 'wrong');
    state.flippedCards = [];

    // Change de joueur (seulement en cas d'erreur)
    state.currentPlayer = state.currentPlayer === 0 ? 1 : 0;
    updateTurnDisplay();

    state.locked = false;
  }, 1000);
}

// --- AFFICHAGE DU TOUR ---

/**
 * Met à jour l'indicateur visuel du joueur actif
 */
function updateTurnDisplay() {
  const card1 = document.getElementById('card-p1');
  const card2 = document.getElementById('card-p2');

  if (state.currentPlayer === 0) {
    card1.classList.add('active-turn');
    card2.classList.remove('active-turn');
  } else {
    card2.classList.add('active-turn');
    card1.classList.remove('active-turn');
  }
}

// --- FIN DE PARTIE ---

/**
 * Affiche l'écran de fin de partie avec le gagnant
 */
function endGame() {
  const [s1, s2] = state.scores;
  const n1 = state.player1Name;
  const n2 = state.player2Name;

  // Détermine le résultat
  let title, winner;
  if (s1 > s2) {
    title = 'VICTOIRE !';
    winner = `🥇 ${n1} remporte la partie !`;
  } else if (s2 > s1) {
    title = 'VICTOIRE !';
    winner = `🥇 ${n2} remporte la partie !`;
  } else {
    title = 'ÉGALITÉ !';
    winner = `🤝 Match parfait entre ${n1} et ${n2} !`;
  }

  // Met à jour l'écran de fin
  document.getElementById('end-title').textContent = title;
  document.getElementById('end-winner').textContent = winner;
  document.getElementById('end-name1').textContent = n1;
  document.getElementById('end-name2').textContent = n2;
  document.getElementById('end-score1').textContent = s1;
  document.getElementById('end-score2').textContent = s2;

  // Change l'emoji selon le résultat
  document.getElementById('trophy-anim').textContent = s1 === s2 ? '🤝' : '🏆';

  showScreen('screen-end');
}
