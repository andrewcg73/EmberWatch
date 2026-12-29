'use strict';
/* ---------- Visitor counter ----------
   Counts game opens and first presses of Play with GoatCounter. No names, no cookies.
   ACCOUNT is the first part of the address: ACCOUNT.goatcounter.com. Blank turns the counter off.
   Runs only on the public site, so copies opened from a folder stay offline and uncounted. */
{
  const ACCOUNT = '', SITE = 'andrewcg73.github.io';
  if (ACCOUNT && location.hostname === SITE) {
    const s = document.createElement('script');
    s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = `https://${ACCOUNT}.goatcounter.com/count`;
    document.head.append(s);
    document.getElementById('play').addEventListener('click', () => {
      const send = () => window.goatcounter.count({ path: 'pressed-play', title: 'Pressed Play', event: true });
      if (window.goatcounter && window.goatcounter.count) send(); else s.addEventListener('load', send, { once: true });
    }, { once: true });
  }
}
