const TAU = Math.PI * 2;
const SPIN_TURNS = 5;
const SPIN_MS = 3200;
const segments = [
  { label: 'GRATUIT', wins: true, color: '#55d6ff' },
  { label: 'GRATUIT', wins: true, color: '#8ee7aa' },
  { label: 'GRATUIT', wins: true, color: '#9e91ff' },
  { label: 'GRATUIT', wins: true, color: '#f5c96a' },
  { label: 'REJOUER', wins: false, color: '#283754' },
];

function point(radius, angle) {
  return [50 + radius * Math.sin(angle), 50 - radius * Math.cos(angle)];
}

function segmentMarkup(segment, index) {
  const angle = TAU / segments.length;
  const start = index * angle;
  const end = start + angle;
  const middle = (start + end) / 2;
  const [startX, startY] = point(46, start);
  const [endX, endY] = point(46, end);
  const [labelX, labelY] = point(30, middle);
  const labelClass = segment.wins ? 'free-ticket-label' : 'free-ticket-label free-ticket-label-light';
  return `
    <path d="M50 50L${startX.toFixed(2)} ${startY.toFixed(2)}A46 46 0 0 1 ${endX.toFixed(2)} ${endY.toFixed(2)}Z" fill="${segment.color}" class="free-ticket-segment"></path>
    <text x="${labelX.toFixed(2)}" y="${labelY.toFixed(2)}" class="${labelClass}">${segment.label}</text>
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
  const spinButton = root.querySelector('#free-ticket-spin');
  const status = root.querySelector('#free-ticket-status');
  const odds = root.querySelector('#free-ticket-odds');
  const dialogTitle = dialog.querySelector('#free-ticket-dialog-title');
  const dialogCopy = dialog.querySelector('#free-ticket-dialog-copy');
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  if (!wheel || !rotor || !heading || !spinButton || !status || !odds || !dialogTitle || !dialogCopy) {
    throw new Error('La roulette gratuite est incomplète dans la page du musée.');
  }

  const winningSegments = segments.filter(segment => segment.wins).length;
  const winPercentage = Math.round((winningSegments / segments.length) * 100);
  rotor.innerHTML = segments.map(segmentMarkup).join('');
  odds.textContent = `${winningSegments} cases gagnantes sur ${segments.length} · ${winPercentage} % de chances par tour.`;

  let rotation = 0;
  let spinning = false;
  let won = alreadyWon;

  if (won) {
    spinButton.disabled = true;
    spinButton.textContent = alreadyUsed ? 'Billet bonus utilisé' : 'Billet bonus obtenu';
    status.textContent = alreadyUsed
      ? 'Votre billet bonus a déjà été utilisé pendant cette session d’onglet.'
      : 'Vous avez déjà obtenu le billet bonus de cette session d’onglet.';
  }

  dialog.addEventListener('close', () => {
    if (spinButton.disabled) heading.focus();
    else spinButton.focus();
  });

  async function spin() {
    if (spinning || won) return;
    spinning = true;
    spinButton.disabled = true;
    spinButton.textContent = 'La roue tourne…';
    status.textContent = 'La roulette tourne. Bonne chance !';

    const resultIndex = Math.floor(Math.random() * segments.length);
    const sectorDegrees = 360 / segments.length;
    const targetAngle = (360 - (resultIndex + 0.5) * sectorDegrees) % 360;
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
    if (segments[resultIndex].wins) {
      won = true;
      onWin();
      spinButton.textContent = 'Billet gratuit gagné';
      status.textContent = 'Félicitations ! Votre billet gratuit est prêt à la billetterie.';
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      dialogTitle.focus();
      return;
    }

    spinButton.disabled = false;
    spinButton.textContent = 'Réessayer';
    status.textContent = `Pas cette fois ! Vous avez ${winPercentage} % de chances de gagner à chaque tour.`;
  }

  spinButton.addEventListener('click', spin);

  return {
    markUsed() {
      won = true;
      spinButton.disabled = true;
      spinButton.textContent = 'Billet bonus utilisé';
      status.textContent = 'Votre billet gratuit a été utilisé. Merci de votre visite !';
    },
  };
}
