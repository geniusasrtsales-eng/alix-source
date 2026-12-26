(function () {
  'use strict';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const effects = {
    '❤️': 'heart', '💚': 'heart', '💖': 'heart', '😍': 'love', '🫶': 'love',
    '😂': 'laugh', '🤣': 'laugh', '🔥': 'fire', '😭': 'cry', '🥹': 'cry',
    '😮': 'surprise', '😲': 'surprise', '👏': 'clap',
    '🎉': 'party', '🥳': 'party', '🙌': 'party',
  };
  let active;
  function burst(symbol, event, container = document.body) {
    if (motion.matches || !container?.isConnected) return;
    active?.remove();
    const tip = document.createElement('span');
    tip.className = 'alix-expression-burst';
    const target = event?.currentTarget?.getBoundingClientRect?.();
    const x = event?.detail && Number.isFinite(event.clientX) ? event.clientX : target ? target.x + target.width / 2 : innerWidth / 2;
    const y = event?.detail && Number.isFinite(event.clientY) ? event.clientY : target ? target.y + target.height / 2 : innerHeight * .68;
    tip.style.left = Math.max(27, Math.min(innerWidth - 27, x)) + 'px';
    tip.style.top = Math.max(56, Math.min(innerHeight - 27, y)) + 'px';
    tip.dataset.effect = effects[symbol] || 'float';
    tip.setAttribute('aria-hidden', 'true');
    const emoji = document.createElement('b');
    emoji.textContent = symbol;
    tip.append(emoji);
    if (['party', 'love', 'heart'].includes(tip.dataset.effect)) {
      for (let i = 0; i < (tip.dataset.effect === 'party' ? 4 : 2); i++) tip.append(document.createElement('i'));
    }
    container.append(tip);
    active = tip;
    setTimeout(() => { tip.remove(); if (active === tip) active = null; }, 740);
  }
  function press(button, liked) {
    if (motion.matches) return;
    const icon = button?.querySelector?.('svg') || button;
    if (!icon?.animate) return;
    const frames = liked ? [.86, 1.26, 1] : [1.08, .86, 1];
    icon.animate(frames.map(scale => ({ transform: 'scale(' + scale + ')' })), {
      duration: 220, easing: 'cubic-bezier(.22,1,.36,1)'
    });
  }
  window.addEventListener('alix:notification-arrived', () => {
    if (motion.matches) return;
    requestAnimationFrame(() => {
      for (const badge of document.querySelectorAll('[data-alix-unread-pulse]')) {
        badge.animate([{ opacity: .6, scale: .73 }, { opacity: 1, scale: 1.2 }, { opacity: 1, scale: 1 }], { duration: 270, easing: 'ease-out' });
      }
    });
  });
  window.AlixEngagement = { burst, press };
})();
