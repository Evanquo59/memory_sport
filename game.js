// ====================================================================
//  Jeu développé par Aissani Hocine et Bottiaux Evan - L2 Informatique
//  game.js — Logique du jeu Memory Sport (2 joueurs)
//  Sauvegarde Firebase intégrée avec window.saveGame()
// ====================================================================

//  CONFIGURATION 
const EMOJIS = ['⚽', '🏀', '🎾', '🏊', '🎮', '🏆', '🏈', '🎯'];

//  ÉTAT DU JEU 
let state = {
  player1Name:  'Joueur 1',
  player2Name:  'Joueur 2',
  scores:       [0, 0],
  currentPlayer: 0,
  flippedCards: [],
  matchedPairs: 0,
  totalPairs:   EMOJIS.length,
  locked:       false,
  cards:        []
};

//  UTILITAIRES 

/**
 * Mélange un tableau (algorithme Fisher-Yates)
 */
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Affiche un toast temporaire en bas de l'écran
 */
function showToast(message, type) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast show ' + type;
  setTimeout(() => { toast.className = 'toast'; }, 1500);
}

/**
 * Affiche l'écran demandé et masque les autres
 * Si on va sur le profil, charge l'historique Firebase
 */
window.showScreen = function(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  // Charge le profil si on y navigue
  if (id === 'screen-profile' && window.loadProfile) {
    window.loadProfile();
  }
};

//  NAVIGATION 

window.startGame = function() {
  const n1 = document.getElementById('name1').value.trim();
  const n2 = document.getElementById('name2').value.trim();
  if (!n2) { alert('Entre le nom du Joueur 2 !'); return; }

  state.player1Name = n1 || 'Joueur 1';
  state.player2Name = n2 || 'Joueur 2';

  document.getElementById('display-name1').textContent = state.player1Name;
  document.getElementById('display-name2').textContent = state.player2Name;

  initBoard();
  showScreen('screen-game');
  updateTurnDisplay();
};

window.restartGame = function() {
  state.scores       = [0, 0];
  state.currentPlayer = 0;
  state.matchedPairs = 0;
  state.flippedCards = [];
  state.locked       = false;

  document.getElementById('score1').textContent = '0';
  document.getElementById('score2').textContent = '0';

  // Reset indicateur de sauvegarde
  const saveEl = document.getElementById('save-text');
  if (saveEl) saveEl.textContent = ' Sauvegarde en cours...';

  initBoard();
  showScreen('screen-game');
  updateTurnDisplay();
};

window.goToMenu = function() {
  showScreen('screen-start');
};

window.confirmRestart = function() {
  if (confirm('Relancer une nouvelle partie ?')) restartGame();
};

//  PLATEAU 

function initBoard() {
  state.scores        = [0, 0];
  state.currentPlayer = 0;
  state.matchedPairs  = 0;
  state.flippedCards  = [];
  state.locked        = false;
  state.cards         = shuffle([...EMOJIS, ...EMOJIS]);

  document.getElementById('score1').textContent     = '0';
  document.getElementById('score2').textContent     = '0';
  document.getElementById('pairs-left').textContent = state.totalPairs;

  const board = document.getElementById('board');
  board.innerHTML = '';

  state.cards.forEach((emoji, index) => {
    const card = document.createElement('div');
    card.className    = 'card';
    card.dataset.index = index;
    card.dataset.emoji = emoji;
    card.innerHTML = `
      <div class="card-inner">
        <div class="card-face card-back"></div>
        <div class="card-face card-front">${emoji}</div>
      </div>
    `;
    card.addEventListener('click', () => onCardClick(card));
    board.appendChild(card);
  });
}

//  LOGIQUE 

function onCardClick(card) {
  if (state.locked) return;
  if (card.classList.contains('flipped')) return;
  if (card.classList.contains('matched')) return;

  card.classList.add('flipped');
  state.flippedCards.push(card);

  if (state.flippedCards.length === 2) checkMatch();
}

function checkMatch() {
  state.locked = true;
  const [card1, card2] = state.flippedCards;
  card1.dataset.emoji === card2.dataset.emoji ? handleMatch(card1, card2) : handleMismatch(card1, card2);
}

function handleMatch(card1, card2) {
  card1.classList.add('matched');
  card2.classList.add('matched');

  state.scores[state.currentPlayer]++;
  const id = state.currentPlayer === 0 ? 'score1' : 'score2';
  document.getElementById(id).textContent = state.scores[state.currentPlayer];

  state.matchedPairs++;
  document.getElementById('pairs-left').textContent = state.totalPairs - state.matchedPairs;

  const name = state.currentPlayer === 0 ? state.player1Name : state.player2Name;
  showToast(`✅ Bravo ${name} ! Paire trouvée !`, 'success');

  state.flippedCards = [];
  state.locked       = false;

  if (state.matchedPairs === state.totalPairs) setTimeout(endGame, 800);
}

function handleMismatch(card1, card2) {
  card1.classList.add('wrong');
  card2.classList.add('wrong');

  const name = state.currentPlayer === 0 ? state.player1Name : state.player2Name;
  showToast(`❌ Raté ${name} !`, 'fail');

  setTimeout(() => {
    card1.classList.remove('flipped', 'wrong');
    card2.classList.remove('flipped', 'wrong');
    state.flippedCards  = [];
    state.currentPlayer = state.currentPlayer === 0 ? 1 : 0;
    updateTurnDisplay();
    state.locked = false;
  }, 900);
}

// AFFICHAGE TOUR 

function updateTurnDisplay() {
  const c1 = document.getElementById('card-p1');
  const c2 = document.getElementById('card-p2');
  if (state.currentPlayer === 0) {
    c1.classList.add('active-turn');
    c2.classList.remove('active-turn');
  } else {
    c2.classList.add('active-turn');
    c1.classList.remove('active-turn');
  }
}

//  FIN DE PARTIE 

async function endGame() {
  const [s1, s2] = state.scores;
  const n1 = state.player1Name;
  const n2 = state.player2Name;

  // Détermine le résultat du point de vue du Joueur 1 (compte connecté)
  let title, winner, result;
  if (s1 > s2) {
    title  = 'VICTOIRE !';
    winner = ` ${n1} remporte la partie !`;
    result = 'win';
  } else if (s2 > s1) {
    title  = 'DÉFAITE !';
    winner = ` ${n2} remporte la partie !`;
    result = 'loss';
  } else {
    title  = 'ÉGALITÉ !';
    winner = ` Match parfait entre ${n1} et ${n2} !`;
    result = 'draw';
  }

  // Met à jour l'écran de fin
  document.getElementById('end-title').textContent  = title;
  document.getElementById('end-winner').textContent = winner;
  document.getElementById('end-name1').textContent  = n1;
  document.getElementById('end-name2').textContent  = n2;
  document.getElementById('end-score1').textContent = s1;
  document.getElementById('end-score2').textContent = s2;
  document.getElementById('trophy-anim').textContent = '';

  // Affiche l'indicateur de sauvegarde
  const saveIndicator = document.getElementById('save-indicator');
  if (saveIndicator) saveIndicator.style.display = 'block';

  showScreen('screen-end');

  //  Sauvegarde dans Firebase 
  if (window.saveGame) {
    await window.saveGame({
      player1Name: n1,
      player2Name: n2,
      score1: s1,
      score2: s2,
      result  // 'win', 'loss', ou 'draw'
    });
  }
}