// Blackjack Game Logic
let balance = 1000;
let bet = 0;
let deck = [];
let dealerHand = [];
let playerHands = [[]];
let currentHand = 0;
let isSplit = false;
let doubled = [false, false];
let gameActive = false;

const suits = ['hearts', 'diamonds', 'spades', 'clubs'];
const suitSymbols = { hearts: '♥', diamonds: '♦', spades: '♠', clubs: '♣' };
const values = [
  {name: 'A', val: 11}, {name: '2', val: 2}, {name: '3', val: 3}, {name: '4', val: 4},
  {name: '5', val: 5}, {name: '6', val: 6}, {name: '7', val: 7}, {name: '8', val: 8},
  {name: '9', val: 9}, {name: '10', val: 10}, {name: 'J', val: 10}, {name: 'Q', val: 10}, {name: 'K', val: 10}
];

function createDeck() {
  let d = [];
  for (let s of suits) for (let v of values) d.push({suit: s, name: v.name, val: v.val});
  return shuffle([...d, ...d]); // 2 decks
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function handValue(hand) {
  let val = 0, aces = 0;
  for (let c of hand) { val += c.val; if (c.name === 'A') aces++; }
  while (val > 21 && aces > 0) { val -= 10; aces--; }
  return val;
}
function handValueDisplay(hand) {
  let val = 0, aces = 0;
  for (let c of hand) { val += c.val; if (c.name === 'A') aces++; }
  let minVal = val;
  let aceCount = aces;
  while (aceCount > 0) {
    minVal -= 10;
    aceCount--;
  }
  // If there is an ace and both values are valid and different, show both
  if (hand.some(c => c.name === 'A')) {
    let values = [];
    let soft = val;
    let hard = val;
    let acesLeft = aces;
    while (acesLeft > 0) {
      hard -= 10;
      acesLeft--;
    }
    if (hard !== soft && hard > 0 && hard <= 21 && soft <= 21) {
      return `${hard} / ${soft}`;
    } else if (soft <= 21) {
      return `${soft}`;
    } else if (hard > 0 && hard <= 21) {
      return `${hard}`;
    } else {
      return `${hard}`;
    }
  } else {
    return `${val}`;
  }
}
function isBlackjack(hand) { return hand.length === 2 && handValue(hand) === 21; }
function canSplit(hand) { return hand.length === 2 && hand[0].name === hand[1].name; }
function hasSoft17(hand) {
  let val = handValue(hand);
  if (val !== 17) return false;
  let total = 0, aces = 0;
  for (let c of hand) { total += c.val; if (c.name === 'A') aces++; }
  return aces > 0 && total - 10 * aces + 11 <= 21;
}

// --- UI Functions ---
function renderBalance() { document.getElementById('balance').textContent = `$${balance}`; }
function renderBet() { document.getElementById('current-bet').textContent = `$${bet}`; }
function renderHands() {
  // Dealer
  const dealerDiv = document.getElementById('dealer-cards');
  dealerDiv.innerHTML = '';
  dealerHand.forEach((c, i) => {
    let show = (gameActive && i === 1) ? {name: '?', suit: 'spades'} : c;
    if (dealerDiv.childElementCount < dealerHand.length - 1) {
      dealerDiv.appendChild(cardElem(show));
    } else {
      addCardWithSlide(dealerDiv, show);
    }
  });
  // Show dealer's upcard value if hidden, otherwise show full value
  let dealerVal;
  if (gameActive && dealerHand.length > 1) {
    // Only show upcard value
    dealerVal = handValueDisplay([dealerHand[0]]);
  } else {
    dealerVal = handValueDisplay(dealerHand);
  }
  document.getElementById('dealer-value').textContent = dealerVal;
  // Player
  for (let h = 0; h < 2; h++) {
    const handDiv = document.getElementById(`player-cards-${h}`);
    if (handDiv) {
      handDiv.innerHTML = '';
      if (playerHands[h] && playerHands[h].length) {
        playerHands[h].forEach((c, idx) => {
          if (handDiv.childElementCount < playerHands[h].length - 1) {
            handDiv.appendChild(cardElem(c));
          } else {
            addCardWithSlide(handDiv, c);
          }
        });
      }
    }
  }
  document.getElementById('hand-0').style.display = 'block';
  if (isSplit) {
    if (!document.getElementById('hand-1')) {
      let handDiv = document.createElement('div');
      handDiv.className = 'hand';
      handDiv.id = 'hand-1';
      handDiv.innerHTML = '<div class="cards-container" id="player-cards-1"></div>';
      document.getElementById('player-hands').appendChild(handDiv);
    }
    document.getElementById('hand-1').style.display = 'block';
  } else if (document.getElementById('hand-1')) {
    document.getElementById('hand-1').style.display = 'none';
  }
  // Show both values for current hand if Ace is present
  document.getElementById('player-value').textContent = handValueDisplay(playerHands[currentHand]);
}
function cardElem(card) {
  let div = document.createElement('div');
  div.className = `card suit-${card.suit}`;
  div.innerHTML = `${card.name}<span style="font-size:1.1em;">${suitSymbols[card.suit]||''}</span>`;
  return div;
}
function renderControls() {
  const hit = document.getElementById('hit-btn');
  const stand = document.getElementById('stand-btn');
  const doubleBtn = document.getElementById('double-btn');
  const splitBtn = document.getElementById('split-btn');
  if (!gameActive) {
    hit.disabled = stand.disabled = doubleBtn.disabled = true;
    splitBtn.style.display = 'none';
    return;
  }
  hit.disabled = handValue(playerHands[currentHand]) >= 21;
  stand.disabled = false;
  doubleBtn.disabled = playerHands[currentHand].length !== 2 || balance < bet || doubled[currentHand];
  splitBtn.style.display = canSplit(playerHands[currentHand]) && !isSplit && balance >= bet ? '' : 'none';
}
function renderMessage(msg = '') { document.getElementById('game-message').textContent = msg; }
function showModal(title, msg) {
  // Detect win
  const isWin = msg.includes('Win $') || msg.includes('Blackjack!');
  document.getElementById('result-title').textContent = isWin ? 'You won!' : title;
  document.getElementById('result-message').textContent = msg;
  document.getElementById('result-modal').classList.add('show');
  if (isWin) {
    playWin();
    showWinMotion();
    showFireworks();
  }
}
function hideModal() { document.getElementById('result-modal').classList.remove('show'); }

// --- Game Logic ---
function startGame() {
  if (balance < bet || bet < 1) return;
  deck = createDeck();
  dealerHand = [deck.pop(), deck.pop()];
  playerHands = [[deck.pop(), deck.pop()]];
  currentHand = 0;
  isSplit = false;
  doubled = [false, false];
  gameActive = true;
  balance -= bet;
  renderBalance();
  renderBet();
  renderHands();
  renderControls();
  document.getElementById('betting-controls').style.display = 'none';
  document.getElementById('game-controls').style.display = 'flex';
  renderMessage();
  if (isBlackjack(playerHands[0])) setTimeout(() => finishGame(), 800);
}
function playerHit() {
  if (!gameActive) return;
  playerHands[currentHand].push(deck.pop());
  renderHands();
  renderControls();
  if (handValue(playerHands[currentHand]) >= 21) setTimeout(() => nextHandOrFinish(), 600);
}
function playerStand() {
  if (!gameActive) return;
  nextHandOrFinish();
}
function playerDouble() {
  if (!gameActive || balance < bet) return;
  balance -= bet;
  doubled[currentHand] = true;
  playerHands[currentHand].push(deck.pop());
  renderBalance();
  renderHands();
  renderControls();
  setTimeout(() => nextHandOrFinish(), 600);
}
function playerSplit() {
  if (!gameActive || !canSplit(playerHands[0]) || balance < bet) return;
  balance -= bet;
  isSplit = true;
  playerHands = [
    [playerHands[0][0], deck.pop()],
    [playerHands[0][1], deck.pop()]
  ];
  doubled = [false, false];
  renderBalance();
  renderHands();
  renderControls();
}
function nextHandOrFinish() {
  if (isSplit && currentHand === 0) {
    currentHand = 1;
    renderControls();
    renderHands();
  } else {
    finishGame();
  }
}
function finishGame() {
  gameActive = false;
  renderHands();
  // Dealer AI: hit until 17+ (stand on hard 17, hit on soft 17)
  while (handValue(dealerHand) < 17 || (handValue(dealerHand) === 17 && hasSoft17(dealerHand))) {
    dealerHand.push(deck.pop());
  }
  renderHands();
  let results = [];
  let totalWin = 0;
  for (let h = 0; h < playerHands.length; h++) {
    let pVal = handValue(playerHands[h]);
    let dVal = handValue(dealerHand);
    let win = 0;
    let msg = '';
    let wager = bet * (doubled[h] ? 2 : 1);
    if (isBlackjack(playerHands[h]) && !isBlackjack(dealerHand)) {
      win = Math.floor(wager * 2.5);
      msg = 'Blackjack! Win $' + win;
    } else if (pVal > 21) {
      win = 0;
      msg = 'Bust! Lose $' + wager;
    } else if (dVal > 21 || pVal > dVal) {
      win = wager * 2;
      msg = 'Win $' + win;
    } else if (pVal === dVal) {
      win = wager;
      msg = 'Push. $' + win + ' returned';
    } else {
      win = 0;
      msg = 'Lose $' + wager;
    }
    totalWin += win;
    results.push(msg);
  }
  balance += totalWin;
  renderBalance();
  renderBet();
  renderControls();
  document.getElementById('betting-controls').style.display = 'block';
  document.getElementById('game-controls').style.display = 'none';
  showModal('Game Over', results.join(' | '));
  // Show recharge modal if balance is zero
  if (balance === 0) {
    setTimeout(() => {
      const rechargeModal = document.getElementById('recharge-modal');
      if (rechargeModal) rechargeModal.classList.add('show');
    }, 800);
  }
  // If balance is zero, prompt recharge
  setTimeout(() => {
    if (balance <= 0) {
      showRechargeModal();
    }
  }, 600);
}
function showRechargeModal() {
  let modal = document.getElementById('recharge-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'recharge-modal';
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100vw';
    modal.style.height = '100vh';
    modal.style.background = 'rgba(0,0,0,0.7)';
    modal.style.display = 'flex';
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';
    modal.style.zIndex = '1000';
    modal.innerHTML = `
      <div style="background:#222;padding:32px 28px;border-radius:16px;box-shadow:0 2px 16px #000;text-align:center;min-width:300px;">
        <h2 style='color:#fff;margin-bottom:16px;'>Out of Money!</h2>
        <div style='color:#eee;margin-bottom:12px;'>Enter recharge amount:</div>
        <input id='recharge-input' type='number' min='1' style='padding:8px 12px;font-size:1.1em;border-radius:6px;border:none;width:120px;text-align:center;margin-bottom:12px;'><br>
        <button id='recharge-btn' style='padding:8px 24px;font-size:1.1em;background:#43e97b;color:#222;border:none;border-radius:6px;cursor:pointer;'>Recharge</button>
      </div>
    `;
    document.body.appendChild(modal);
    document.getElementById('recharge-btn').onclick = function() {
      const val = parseInt(document.getElementById('recharge-input').value);
      if (isNaN(val) || val < 1) {
        document.getElementById('recharge-input').style.border = '2px solid #e74c3c';
        return;
      }
      balance = val;
      renderBalance();
      modal.style.display = 'none';
      renderMessage('Place your bet to start!');
    };
    document.getElementById('recharge-input').onkeydown = function(e) {
      if (e.key === 'Enter') document.getElementById('recharge-btn').click();
    };
  } else {
    modal.style.display = 'flex';
    document.getElementById('recharge-input').value = '';
    document.getElementById('recharge-input').style.border = '';
  }
  setTimeout(() => document.getElementById('recharge-input').focus(), 100);
}

// --- Sound and Animation ---
const clickSound = new Audio('https://cdn.pixabay.com/audio/2022/07/26/audio_124bfa4c3e.mp3');
const winSound = new Audio('https://cdn.pixabay.com/audio/2022/03/15/audio_115b9b7bfa.mp3');

function playClick() {
  clickSound.currentTime = 0;
  clickSound.play();
}
function playWin() {
  winSound.currentTime = 0;
  winSound.play();
}

function showWinMotion() {
  const modal = document.getElementById('result-modal');
  modal.classList.add('win-animate');
  setTimeout(() => modal.classList.remove('win-animate'), 1200);
}

// Fireworks effect for win celebration
function showFireworks() {
  removeFireworks();
  const modal = document.getElementById('result-modal');
  const fwContainer = document.createElement('div');
  fwContainer.className = 'fireworks-container';
  fwContainer.style.position = 'fixed';
  fwContainer.style.left = '0';
  fwContainer.style.top = '0';
  fwContainer.style.width = '100vw';
  fwContainer.style.height = '100vh';
  fwContainer.style.pointerEvents = 'none';
  fwContainer.style.zIndex = '1100';
  for (let i = 0; i < 7; i++) {
    const fw = document.createElement('div');
    fw.className = 'firework';
    fw.style.left = (40 + Math.random() * 20) + '%';
    fw.style.top = (35 + Math.random() * 25) + '%';
    fw.style.animationDelay = (Math.random() * 0.7) + 's';
    fwContainer.appendChild(fw);
  }
  document.body.appendChild(fwContainer);
  setTimeout(removeFireworks, 2200);
}
function removeFireworks() {
  document.querySelectorAll('.fireworks-container').forEach(e => e.remove());
}

// --- Event Listeners ---
document.querySelectorAll('.chip').forEach(btn => {
  btn.onclick = () => {
    playClick();
    let amt = parseInt(btn.getAttribute('data-amount'));
    if (amt <= balance) bet += amt;
    renderBet();
  };
});
document.getElementById('deal-btn').onclick = () => {
  playClick();
  if (bet > 0 && bet <= balance) startGame();
};
document.getElementById('clear-bet-btn').onclick = () => {
  playClick();
  bet = 0;
  renderBet();
};
document.getElementById('hit-btn').onclick = () => { playClick(); playerHit(); };
document.getElementById('stand-btn').onclick = () => { playClick(); playerStand(); };
document.getElementById('double-btn').onclick = () => { playClick(); playerDouble(); };
document.getElementById('split-btn').onclick = () => { playClick(); playerSplit(); };
document.getElementById('new-game-btn').onclick = () => {
  playClick();
  hideModal();
  // Do not reset bet here, keep previous bet
  renderBet();
  renderMessage('Place your bet to start!');
};
document.getElementById('all-in-btn').onclick = () => {
  playClick();
  bet = balance;
  renderBet();
};

// --- Probability Functions ---
function getNextCardProbabilities(hand) {
  // Calculate the probability of each possible next score if you hit
  if (!deck || deck.length === 0) return null;
  let counts = {};
  let total = 0;
  for (let c of deck) {
    let newHand = hand.concat([c]);
    let val = handValue(newHand);
    if (val > 21) val = 'Bust';
    counts[val] = (counts[val] || 0) + 1;
    total++;
  }
  // Convert to percentage
  let result = [];
  for (let k in counts) {
    result.push({score: k, pct: ((counts[k] / total) * 100).toFixed(1)});
  }
  // Sort: numbers ascending, then 'Bust'
  result.sort((a, b) => {
    if (a.score === 'Bust') return 1;
    if (b.score === 'Bust') return -1;
    return parseInt(a.score) - parseInt(b.score);
  });
  return result;
}
function getNextCardExpectation(hand) {
  if (!deck || deck.length === 0) return null;
  let sum = 0;
  let total = 0;
  for (let c of deck) {
    let newHand = hand.concat([c]);
    let val = handValue(newHand);
    if (val > 21) val = 0; // Bust is 0 expectation
    sum += val;
    total++;
  }
  if (total === 0) return null;
  return (sum / total).toFixed(2);
}
function getDealerExpectation() {
  // Estimate dealer's expected final score by simulating all possible dealer plays from current hand and deck
  if (!deck || deck.length === 0 || dealerHand.length === 0) return null;
  // If both cards are revealed (after game), just return the value
  if (!gameActive && dealerHand.length > 1 && dealerHand[0].name !== '?' && dealerHand[1].name !== '?') {
    return handValue(dealerHand).toFixed(2);
  }
  // Simulate all possible dealer hands, following dealer rules, from current upcard and all possible second cards
  let total = 0, sum = 0;
  let upcard = dealerHand[0];
  for (let i = 0; i < deck.length; i++) {
    let c = deck[i];
    let simHand = [upcard, c];
    // Remove the simulated second card from the deck for this simulation
    let simDeck = deck.slice(0, i).concat(deck.slice(i + 1));
    // Simulate dealer play
    let finalVal = simulateDealerPlay(simHand, simDeck);
    sum += finalVal;
    total++;
  }
  if (total === 0) return null;
  return (sum / total).toFixed(2);
}
function simulateDealerPlay(hand, simDeck) {
  // Dealer hits until 17+ (hit on soft 17)
  let d = hand.slice();
  let deckCopy = simDeck.slice();
  while (handValue(d) < 17 || (handValue(d) === 17 && hasSoft17(d))) {
    if (deckCopy.length === 0) break;
    d.push(deckCopy.pop());
  }
  let val = handValue(d);
  if (val > 21) val = 0;
  return val;
}
function renderNextHitProbabilities() {
  const probDivId = 'next-hit-prob';
  let probDiv = document.getElementById(probDivId);
  if (!probDiv) {
    probDiv = document.createElement('div');
    probDiv.id = probDivId;
    probDiv.style.position = 'absolute';
    probDiv.style.top = '60px';
    probDiv.style.right = '-210px';
    probDiv.style.width = '200px';
    probDiv.style.background = 'rgba(0,0,0,0.7)';
    probDiv.style.borderRadius = '10px';
    probDiv.style.padding = '12px 10px';
    probDiv.style.fontSize = '1rem';
    probDiv.style.color = '#fff';
    probDiv.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
    probDiv.style.zIndex = '10';
    probDiv.style.textAlign = 'left';
    probDiv.style.display = 'block';
    // Attach to .player-section (relative parent)
    const playerSection = document.querySelector('.player-section');
    playerSection.style.position = 'relative';
    playerSection.appendChild(probDiv);
  }
  if (!gameActive) {
    probDiv.innerHTML = '';
    probDiv.style.display = 'none';
    return;
  }
  const probs = getNextCardProbabilities(playerHands[currentHand]);
  const exp = getNextCardExpectation(playerHands[currentHand]);
  const dealerExp = getDealerExpectation();
  if (!probs) {
    probDiv.innerHTML = '';
    probDiv.style.display = 'none';
    return;
  }
  probDiv.style.display = 'block';
  probDiv.innerHTML = `<b>Next Hit Odds</b><br><span style='font-size:0.95em;color:#b3c6e7;'>Exp. Score: <b>${exp}</b></span><br><span style='font-size:0.95em;color:#b3c6e7;'>Dealer Exp.: <b>${dealerExp}</b></span><table style='width:100%;margin-top:8px;border-collapse:collapse;'>` +
    probs.map(p => `<tr><td style='padding:2px 0;'>${p.score}</td><td style='text-align:right;padding:2px 0;'><span style='color:${p.score==='Bust'?'#e74c3c':'#43e97b'}'>${p.pct}%</span></td></tr>`).join('') +
    `</table>`;
}

// Update probabilities after every action
['hit-btn','stand-btn','double-btn','split-btn','deal-btn'].forEach(id => {
  const btn = document.getElementById(id);
  if (btn) {
    const orig = btn.onclick;
    btn.onclick = function(...args) {
      if (orig) orig.apply(this, args);
      setTimeout(renderNextHitProbabilities, 100);
    };
  }
});
// Also update on initial render and after new game
setTimeout(renderNextHitProbabilities, 100);
document.getElementById('new-game-btn').onclick = () => {
  playClick();
  hideModal();
  renderBet();
  renderMessage('Place your bet to start!');
  setTimeout(renderNextHitProbabilities, 100);
};

// --- Initial Render ---
renderBalance();
renderBet();
renderHands();
renderControls();
renderMessage('Place your bet to start!');

function addCardWithSlide(targetDiv, card, callback) {
  // Create card element off-screen
  let cardDiv = cardElem(card);
  cardDiv.classList.add('slide-in-card');
  cardDiv.style.position = 'absolute';
  cardDiv.style.left = '-80px';
  cardDiv.style.top = '0';
  cardDiv.style.opacity = '0';
  targetDiv.appendChild(cardDiv);
  // Animate slide-in
  setTimeout(() => {
    cardDiv.style.transition = 'left 0.35s cubic-bezier(.4,1.4,.6,1), opacity 0.35s';
    cardDiv.style.left = (targetDiv.children.length * 54 - 54) + 'px';
    cardDiv.style.opacity = '1';
  }, 10);
  setTimeout(() => {
    cardDiv.style.position = '';
    cardDiv.style.left = '';
    cardDiv.style.top = '';
    cardDiv.style.opacity = '';
    cardDiv.classList.remove('slide-in-card');
    if (callback) callback();
  }, 370);
}

// Add rules modal HTML at the end of body
const rulesModalHtml = `
  <div id="rules-modal">
    <div class="rules-content">
      <button class="rules-close" id="rules-close-btn">&times;</button>
      <h2>Blackjack Rules</h2>
      <ul style="padding-left:18px;">
        <li>Try to get as close to 21 as possible without going over (bust).</li>
        <li>Number cards are worth their value, face cards (J/Q/K) are worth 10, and Aces are worth 1 or 11.</li>
        <li>If your first two cards are an Ace and a 10-value card, that's a "Blackjack" and pays 3:2.</li>
        <li>You can choose to Hit (take another card), Stand (end your turn), Double Down (double your bet, take one card), or Split (if you have a pair).</li>
        <li>The dealer must hit until reaching 17 or higher (dealer hits on soft 17).</li>
        <li>If you bust, you lose your bet. If the dealer busts, you win.</li>
        <li>If both you and the dealer have the same total, it's a push (bet returned).</li>
        <li>Splitting creates two hands, each played separately.</li>
        <li>Double Down is only available on your first two cards.</li>
        <li>All-In bets your entire balance for the round.</li>
      </ul>
    </div>
  </div>
`;
document.body.insertAdjacentHTML('beforeend', rulesModalHtml);
// Show/hide rules modal logic
const helpIcon = document.getElementById('help-icon');
const rulesModal = document.getElementById('rules-modal');
const rulesCloseBtn = document.getElementById('rules-close-btn');
if (helpIcon && rulesModal && rulesCloseBtn) {
  helpIcon.onclick = () => { rulesModal.classList.add('show'); };
  rulesCloseBtn.onclick = () => { rulesModal.classList.remove('show'); };
  rulesModal.onclick = (e) => { if (e.target === rulesModal) rulesModal.classList.remove('show'); };
}
