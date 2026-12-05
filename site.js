/* The English Corner — éléments communes à toutes les pages */
window.EC = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // Icônes fines (traits), dessinées à la main
  const ICONS = {
    toolbox:  '<path d="M4 9h16v10H4z"/><path d="M9 9V6h6v3"/><path d="M4 13h16"/>',
    vocab:    '<path d="M5 4h10l4 4v12H5z"/><path d="M15 4v4h4"/><path d="M8 13h8M8 16h5"/>',
    sound:    '<path d="M5 10v4h3l4 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
    strat:    '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/><path d="M9 11h4M11 9v4"/>',
    practice: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/>',
    level:    '<path d="M4 20h16"/><path d="M6 20v-5M11 20V10M16 20V5"/>',
    play:     '<rect x="3" y="8" width="18" height="10" rx="5"/><path d="M8 11v4M6 13h4"/><circle cx="15.5" cy="12" r=".8"/><circle cx="17.5" cy="14" r=".8"/>',
    extra:    '<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z"/>',
    rescue:   '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M6.5 6.5l3 3M17.5 6.5l-3 3M6.5 17.5l3-3M17.5 17.5l-3-3"/>',
    compass:  '<circle cx="12" cy="12" r="8"/><path d="M15 9l-2 4-4 2 2-4z"/>',
    clock:    '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    speaker:  '<path d="M5 10v4h3l4 4V6L8 10z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
    search:   '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    bulb:     '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    check:    '<path d="M5 12.5l4.5 4.5L19 7"/>',
    pen:      '<path d="M4 20l4-1 11-11-3-3L5 16z"/>'
  };
  const icon = (n, cls = 'icon') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  // Les huit rubriques du site (noms provisoires du cahier des charges)
  const RUBRICS = [
    {id:'toolbox',  name:'Language Toolbox',   fr:'Grammaire et syntaxe',             tag:'Understand how English works.',       href:'toolbox.html'},
    {id:'vocab',    name:'Vocabulary',         fr:'Vocabulaire',                      tag:'Find the right words.'},
    {id:'sound',    name:'Sound & Speak',      fr:'Phonologie et prononciation',      tag:'Speak clearly. Speak confidently.'},
    {id:'strat',    name:'Learning Strategies',fr:'Méthodologie',                     tag:'Learn how to learn.',                 href:'strategies.html'},
    {id:'practice', name:'Practice Zone',      fr:'Exercices et entraînements',       tag:'Practise. Make mistakes. Improve.'},
    {id:'level',    name:'Level Up',           fr:'Niveaux et attendus',              tag:"Know where you are. Know where you're going."},
    {id:'play',     name:'English Playground', fr:'Jeux et activités interactives',   tag:'Play your way to better English.'},
    {id:'extra',    name:'Extra Challenges',   fr:'Travaux facultatifs',              tag:'Go further. Challenge yourself.'}
  ];

  const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="3" y="3" width="34" height="34" rx="11" fill="var(--toolbox)"/><path d="M13 12h9M13 12v16h9M13 20h7" stroke="var(--toolbox-ink)" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M30 13a7 7 0 1 0 0 14" stroke="var(--vocab-ink)" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`;

  function header(current) {
    const links = [['index.html','Accueil'],['toolbox.html','Language Toolbox'],['strategies.html','Strategy Lab'],['index.html#rubriques','Toutes les rubriques'],['index.html#archive','Word of the Day — Archive']];
    return `<header class="top"><div class="wrap">
      <a class="logo" href="index.html">${LOGO}<span>The English Corner</span></a>
      <nav class="nav" aria-label="Navigation principale">${links.map(([h,t]) => `<a href="${h}"${h===current?' aria-current="page"':''}>${t}</a>`).join('')}</nav>
    </div></header>`;
  }
  function footer() {
    return `<footer class="foot"><div class="wrap">
      <span><strong>The English Corner</strong> — Small steps, big progress.</span>
      <span>Explications en français · exemples en anglais · de A1 à B2+</span>
    </div></footer>`;
  }
  function frame(current) {
    document.body.insertAdjacentHTML('afterbegin', header(current));
    document.body.insertAdjacentHTML('beforeend', footer());
  }

  async function data(path) {
    const r = await fetch(path, {cache:'no-cache'});
    if (!r.ok) throw new Error(path + ' : ' + r.status);
    return r.json();
  }

  // Petite mémoire locale (facultative : le site fonctionne sans)
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ec:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('ec:' + k, JSON.stringify(v)); } catch {} }
  };

  // Date du jour locale (jamais toISOString)
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const dayIndex = d => Math.round((d - new Date(d.getFullYear(), 0, 1)) / 864e5) + d.getFullYear() * 366;
  const fmtDate = d => d.toLocaleDateString('fr-FR', {weekday:'long', day:'numeric', month:'long'});

  // Prononciation par la synthèse vocale du navigateur (en attendant des audios enregistrés)
  function speak(text) {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB'; u.rate = .9;
      const v = speechSynthesis.getVoices().find(v => /en-GB/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^en/i.test(v.lang));
      if (v) u.voice = v;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch {}
  }

  // Fond décoratif : quelques halos pastel + icônes flottantes, placés de façon fixe (pas d'aléatoire au chargement)
  function deco(el, names = ['vocab', 'sound', 'bulb', 'pen', 'extra', 'play']) {
    const blobs = [['toolbox', 4, 8, 340, 60, -30], ['vocab', 62, -10, 300, -50, 40], ['sound', 80, 55, 260, -40, -40], ['strat', 30, 70, 280, 50, -20]];
    const spots = [[1.2, 14, 34], [1, 70, 30], [96.5, 8, 34], [96, 74, 30], [38, 93, 24], [58, 3, 26]];
    const inks = ['toolbox', 'vocab', 'sound', 'strat', 'practice', 'extra'];
    el.classList.add('has-deco');
    el.insertAdjacentHTML('afterbegin', `<div class="deco" aria-hidden="true">
      ${blobs.map(([c, x, y, s, dx, dy], i) => `<span class="blob" style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;background:var(--${c});--dx:${dx}px;--dy:${dy}px;animation-delay:-${i * 6}s"></span>`).join('')}
      ${spots.map(([x, y, s], i) => `<span class="float" style="left:${x}%;top:${y}%;width:${s}px;height:${s}px;color:var(--${inks[i]}-ink);animation-delay:-${i * 1.7}s">${icon(names[i % names.length])}</span>`).join('')}
    </div>`);
  }

  return {esc, icon, RUBRICS, frame, data, store, today, dayIndex, fmtDate, speak, deco};
})();
