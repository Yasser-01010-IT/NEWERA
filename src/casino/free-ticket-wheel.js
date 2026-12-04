const TAU = Math.PI * 2;
const SPIN_TURNS = 5;
const SPIN_MS = 3200;
const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];
const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const WHEEL_POCKETS = WHEEL_ORDER.map(number => ({
  number,
  color: number === 0 ? '#087343' : RED_NUMBERS.has(number) ? '#c51e2d' : '#080808',
  colorName: number === 0 ? 'vert' : RED_NUMBERS.has(number) ? 'rouge' : 'noir',
}));
const WHEEL_START = -TAU / (2 * WHEEL_POCKETS.length);

function point(radius, angle) {
  return [50 + radius * Math.sin(angle), 50 - radius * Math.cos(angle)];
}

function pocketMarkup(pocket, index) {
  const angle = TAU / WHEEL_POCKETS.length;
  const start = WHEEL_START + index * angle;
  const end = start + angle;
  const middle = (start + end) / 2;
  const [outerStartX, outerStartY] = point(49, start);
  const [outerEndX, outerEndY] = point(49, end);
  const [innerEndX, innerEndY] = point(38.5, end);
  const [innerStartX, innerStartY] = point(38.5, start);
  const [labelX, labelY] = point(43.7, middle);
  const angleDegrees = middle * (180 / Math.PI);
  const labelRotation = angleDegrees > 90 && angleDegrees < 270 ? angleDegrees + 180 : angleDegrees;
  return `
    <g class="free-ticket-pocket-choice" data-number="${pocket.number}">
      <path d="M${outerStartX.toFixed(2)} ${outerStartY.toFixed(2)}A49 49 0 0 1 ${outerEndX.toFixed(2)} ${outerEndY.toFixed(2)}L${innerEndX.toFixed(2)} ${innerEndY.toFixed(2)}A38.5 38.5 0 0 0 ${innerStartX.toFixed(2)} ${innerStartY.toFixed(2)}Z" fill="${pocket.color}" class="free-ticket-pocket"></path>
      <text x="${labelX.toFixed(2)}" y="${labelY.toFixed(2)}" transform="rotate(${labelRotation.toFixed(2)} ${labelX.toFixed(2)} ${labelY.toFixed(2)})" class="free-ticket-number">${pocket.number}</text>
    </g>
  `;
}

function wheelMarkup() {
  const separators = WHEEL_POCKETS.map((_, index) => {
    const angle = WHEEL_START + index * TAU / WHEEL_POCKETS.length;
    const [outerX, outerY] = point(38.5, angle);
    const [innerX, innerY] = point(20, angle);
    return `<line x1="${outerX.toFixed(2)}" y1="${outerY.toFixed(2)}" x2="${innerX.toFixed(2)}" y2="${innerY.toFixed(2)}"></line>`;
  }).join('');
  const spokes = [45, 135, 225, 315].map(degrees => {
    const [x, y] = point(15, degrees * (Math.PI / 180));
    return `<line class="free-ticket-hub-spoke" x1="50" y1="50" x2="${x.toFixed(2)}" y2="${y.toFixed(2)}"></line><circle class="free-ticket-hub-pin" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.45"></circle>`;
  }).join('');

  return `
    <circle class="free-ticket-wheel-bed" cx="50" cy="50" r="49.5"></circle>
    <g class="free-ticket-separators">${separators}</g>
    ${WHEEL_POCKETS.map(pocketMarkup).join('')}
    <circle class="free-ticket-inner-ring" cx="50" cy="50" r="21"></circle>
    <g class="free-ticket-hub-details">${spokes}<circle class="free-ticket-hub" cx="50" cy="50" r="5.6"></circle><circle class="free-ticket-hub-core" cx="50" cy="50" r="2.8"></circle></g>
    <circle class="free-ticket-wheel-rim" cx="50" cy="50" r="49.5"></circle>
  `;
}

export function mountFreeTicketWheel(root, {
  dialog,
  onWin,
  alreadyWon = false,
  alreadyUsed = false,
} = {}) {
  if (!root || !dialog || typeof onWin !== 'function') {
    throw new Error('La roulette gratuite requiert son panneau, son dialogue et son action de gain.');
  }

  const wheel = root.querySelector('#free-ticket-wheel');
  const rotor = root.querySelector('.free-ticket-rotor');
  const heading = root.querySelector('#free-ticket-heading');
  const wheelControl = root.querySelector('#free-ticket-wheel-control');
  const numberSelect = root.querySelector('#free-ticket-number');
  const spinButton = root.querySelector('#free-ticket-spin');
  const status = root.querySelector('#free-ticket-status');
  const odds = root.querySelector('#free-ticket-odds');
  const dialogTitle = dialog.querySelector('#free-ticket-dialog-title');
  const dialogCopy = dialog.querySelector('#free-ticket-dialog-copy');
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  if (!wheel || !rotor || !heading || !wheelControl || !numberSelect || !spinButton || !status || !odds || !dialogTitle || !dialogCopy) {
    throw new Error('La roulette gratuite est incomplète dans la page du musée.');
  }

  const winPercentage = (100 / WHEEL_POCKETS.length)
    .toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  rotor.innerHTML = wheelMarkup();
  numberSelect.innerHTML = `<option value="">Choisissez un numéro…</option>${WHEEL_POCKETS
    .map(pocket => `<option value="${pocket.number}">${pocket.number} · ${pocket.colorName}</option>`)
    .join('')}`;
  odds.textContent = `Une chance sur ${WHEEL_POCKETS.length} · ${winPercentage} % si le numéro choisi sort.`;

  let rotation = 0;
  let spinning = false;
  let won = alreadyWon;
  let selectedNumber = null;

  if (won) {
    wheelControl.disabled = true;
    numberSelect.disabled = true;
    spinButton.disabled = true;
    spinButton.textContent = alreadyUsed ? 'Billet bonus utilisé' : 'Billet bonus obtenu';
    status.textContent = alreadyUsed
      ? 'Votre billet bonus a déjà été utilisé pendant cette session d’onglet.'
      : 'Vous avez déjà obtenu le billet bonus de cette session d’onglet.';
  } else {
    spinButton.disabled = true;
    status.textContent = 'Choisissez un numéro de 0 à 36 avant de lancer la roulette.';
  }

  dialog.addEventListener('close', () => {
    if (spinButton.disabled) heading.focus();
    else spinButton.focus();
  });

  async function spin() {
    if (spinning || won) return;
    if (selectedNumber === null) {
      status.textContent = 'Choisissez un numéro de 0 à 36 avant de lancer la roulette.';
      numberSelect.focus();
      return;
    }

    spinning = true;
    wheelControl.disabled = true;
    numberSelect.disabled = true;
    spinButton.disabled = true;
    spinButton.textContent = 'La roue tourne…';
    status.textContent = 'La roulette tourne. Bonne chance !';

    const resultIndex = Math.floor(Math.random() * WHEEL_POCKETS.length);
    const sectorDegrees = 360 / WHEEL_POCKETS.length;
    const targetAngle = (360 - resultIndex * sectorDegrees) % 360;
    const currentAngle = ((rotation % 360) + 360) % 360;
    const alignment = (targetAngle - currentAngle + 360) % 360;
    const spinDistance = reducedMotion?.matches ? alignment : SPIN_TURNS * 360 + alignment;
    rotation += spinDistance;
    wheel.style.transition = reducedMotion?.matches
      ? 'none'
      : `transform ${SPIN_MS}ms cubic-bezier(.16,.84,.26,1)`;
    wheel.style.transform = `rotate(${rotation}deg)`;

    if (!reducedMotion?.matches) {
      await new Promise(resolve => window.setTimeout(resolve, SPIN_MS));
    }

    spinning = false;
    const pocket = WHEEL_POCKETS[resultIndex];
    if (pocket.number === selectedNumber) {
      won = true;
      onWin();
      spinButton.textContent = 'Billet gratuit gagné';
      status.textContent = `Le ${pocket.number} ${pocket.colorName} est sorti : vous avez gagné un billet gratuit !`;
      dialogCopy.textContent = `Le ${pocket.number} ${pocket.colorName} est sorti : félicitations, c’est le numéro que vous aviez choisi ! Vous avez gagné un billet gratuit pour le musée.`;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      dialogTitle.focus();
      return;
    }

    numberSelect.disabled = false;
    wheelControl.disabled = false;
    spinButton.disabled = false;
    spinButton.textContent = 'Réessayer';
    status.textContent = `Le ${pocket.number} ${pocket.colorName} est sorti, mais vous aviez choisi le ${selectedNumber}. Choisissez un autre numéro ou réessayez.`;
  }

  function updateSelection(value) {
    selectedNumber = value === '' ? null : Number(value);
    rotor.querySelectorAll('.free-ticket-pocket-choice').forEach(pocket => {
      pocket.classList.toggle('is-selected', Number(pocket.dataset.number) === selectedNumber);
    });
    const canSpin = selectedNumber !== null && !won && !spinning;
    spinButton.disabled = !canSpin;
    if (selectedNumber !== null) {
      const selectedPocket = WHEEL_POCKETS.find(pocket => pocket.number === selectedNumber);
      status.textContent = `Vous avez choisi le ${selectedNumber} ${selectedPocket.colorName}. Faites tourner la roue.`;
    } else {
      status.textContent = 'Choisissez un numéro de 0 à 36 avant de lancer la roulette.';
    }
  }

  numberSelect.addEventListener('change', () => updateSelection(numberSelect.value));
  wheel.addEventListener('click', event => {
    if (spinning || won) return;
    const pocket = event.target.closest?.('.free-ticket-pocket-choice');
    if (pocket) updateSelection(pocket.dataset.number);
  });
  wheelControl.addEventListener('click', spin);
  spinButton.addEventListener('click', spin);

  return {
    markUsed() {
      won = true;
      wheelControl.disabled = true;
      numberSelect.disabled = true;
      spinButton.disabled = true;
      spinButton.textContent = 'Billet bonus utilisé';
      status.textContent = 'Votre billet gratuit a été utilisé. Merci de votre visite !';
    },
  };
}
