/* Modules courts du Strategy Lab : une stratégie = explication, exemple commenté, activités, transfert, à retenir.
   Types d'activités : select (surligner), cut (décomposer), match (associer), listen (écouter et prendre des notes). */
window.Module = (() => {
  const {esc, icon, speak} = EC;
  const TOKEN = /\[([^\]]+)\]|[A-Za-z’'-]+|\d+%?|[^\sA-Za-z\[\]\d]+|\s+/g;
  const key = s => s.toLowerCase().replace(/[’]/g, "'");
  const fb = (ok, html) => `<div class="fb ${ok ? 'ok' : 'ko'}">${html}</div>`;
  // Ordre d'affichage mélangé mais stable (la bonne réponse n'est pas toujours en premier)
  const order = (n, seed) => { const a = [...Array(n).keys()]; let h = 0; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0; for (let i = n - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function select(a, box) {
    let n = 0;
    const toks = [...a.text.matchAll(TOKEN)].map(m => { const w = m[1] || (/[A-Za-z0-9]/.test(m[0]) ? m[0] : null); return w ? {id: n++, text: w, k: key(w)} : {text: m[0]}; });
    const marked = new Set();
    box.insertAdjacentHTML('beforeend', `<div class="doc" lang="en">${toks.map(t => t.id !== undefined ? `<button type="button" class="w" data-id="${t.id}">${esc(t.text)}</button>` : esc(t.text)).join('')}</div>
      <button type="button" class="primary ck">Vérifier</button><div class="out"></div>`);
    box.querySelector('.doc').onclick = e => { const w = e.target.closest('.w'); if (!w) return; const id = +w.dataset.id; marked.has(id) ? marked.delete(id) : marked.add(id); w.classList.toggle('m-sel', marked.has(id)); };
    box.querySelector('.ck').onclick = () => {
      const T = new Set(a.targets.map(key)), traps = a.traps || {};
      const sel = toks.filter(t => marked.has(t.id));
      const good = [...new Set(sel.filter(t => T.has(t.k)).map(t => t.k))];
      const trapHit = [...new Set(sel.filter(t => traps[t.k]).map(t => t.k))];
      const other = [...new Set(sel.filter(t => !T.has(t.k) && !traps[t.k]).map(t => t.text))];
      const missed = [...T].filter(k => !good.includes(k));
      const enough = good.length >= (a.min || T.size);
      const out = box.querySelector('.out');
      out.innerHTML = fb(enough, `<b>${enough ? 'Great job!' : 'Keep going!'}</b> ${good.length} sur ${T.size} trouvé${good.length > 1 ? 's' : ''}${a.min && a.min < T.size ? ` (objectif : ${a.min})` : ''}.`) +
        trapHit.map(k => fb(false, `<b>Attention :</b> ${esc(traps[k])}`)).join('') +
        (other.length ? `<p class="small">Pas dans la liste attendue : ${other.map(o => `<span class="chip" lang="en">${esc(o)}</span>`).join(' ')}${a.otherNote ? ' — ' + esc(a.otherNote) : ''}</p>` : '') +
        (missed.length ? `<button type="button" class="hintbtn show">${icon('bulb')} Montrer ceux que je n'ai pas trouvés</button>` : '') +
        (a.explain ? `<p class="small" style="margin-top:8px">${esc(a.explain)}</p>` : '');
      const s = out.querySelector('.show');
      if (s) s.onclick = () => { toks.filter(t => missed.includes(t.k)).forEach(t => box.querySelector(`.w[data-id="${t.id}"]`).classList.add('miss')); s.remove(); };
    };
  }

  function cut(a, box) {
    a.words.forEach(b => {
      const el = document.createElement('div');
      el.className = 'bd';
      el.innerHTML = `<div class="letters" lang="en">${[...b.word].map((ch, j) => `${j ? `<button type="button" class="cut" data-j="${j}" aria-label="Couper avant la lettre ${j + 1}"></button>` : ''}<span>${esc(ch)}</span>`).join('')}</div>
        <button type="button" class="ckcut">Vérifier le découpage</button><div class="bdfb"></div>`;
      box.append(el);
      const out = el.querySelector('.bdfb');
      let tries = 0;
      el.querySelector('.letters').onclick = e => { const c = e.target.closest('.cut'); if (c) c.classList.toggle('on'); };
      const show = ok => {
        el.querySelectorAll('.cut').forEach(c => { c.classList.toggle('on', b.cuts.includes(+c.dataset.j)); c.disabled = true; });
        el.querySelector('.ckcut').remove();
        out.innerHTML = fb(!!ok, `<b>${ok ? 'Spot on!' : 'Voici le découpage :'}</b> <span lang="en">${b.parts.map(p => `<b>${esc(p[0])}</b>`).join(' + ')}</span>`) +
          `<table class="tbl parts"><tbody>${b.parts.map(p => `<tr><td lang="en"><b>${esc(p[0])}</b></td><td>${esc(p[1])}</td></tr>`).join('')}</tbody></table>
          <p style="margin:12px 0 6px"><b>Sens probable de « <span lang="en">${esc(b.word)}</span> » ?</b></p>
          <div class="choices">${order(b.options.length, b.word).map(k => `<button type="button" class="opt" data-k="${k}">${esc(b.options[k])}</button>`).join('')}</div><div class="mfb"></div>`;
        out.querySelector('.choices').onclick = e => {
          const o = e.target.closest('.opt'); if (!o) return;
          const good = +o.dataset.k === b.answer;
          o.classList.add(good ? 'good' : 'bad');
          out.querySelector('.mfb').innerHTML = good ? fb(true, `<b>Exactly!</b> ${esc(b.context)}`) : fb(false, `<b>Not quite!</b> Assemble le sens des morceaux.`);
        };
      };
      el.querySelector('.ckcut').onclick = () => {
        const cuts = [...el.querySelectorAll('.cut.on')].map(c => +c.dataset.j).sort((x, y) => x - y);
        if (cuts.join() === b.cuts.join()) return show(true);
        tries++;
        const known = b.parts.reduce((m, p) => p[0].length > m.length ? p[0] : m, '');
        out.innerHTML = fb(false, `<b>Not quite!</b> ${tries === 1 ? "Cherche d'abord un mot que tu connais à l'intérieur." : `Indice : le mot connu est « <span lang="en">${esc(known)}</span> ».`}`);
        if (tries >= 3) show(false);
      };
    });
  }

  function match(a, box) {
    box.insertAdjacentHTML('beforeend', `${a.context ? `<div class="doc" lang="en">${esc(a.context)}</div>` : ''}
      <ol class="mlist">${a.items.map((it, i) => `<li><span class="mtext" lang="en">${esc(it.text)}</span>
        <select data-i="${i}" aria-label="Ta réponse"><option value="">— choisir —</option>${(it.choices ? order(it.choices.length, it.text) : [...(a.choices).keys()]).map(k => `<option value="${k}">${esc((it.choices || a.choices)[k])}</option>`).join('')}</select><div class="mfb"></div></li>`).join('')}</ol>
      <button type="button" class="primary ck">Vérifier</button><p class="score small"></p>`);
    box.querySelector('.ck').onclick = () => {
      let ok = 0, done = 0;
      box.querySelectorAll('.mlist select').forEach(s => {
        const it = a.items[+s.dataset.i], m = s.parentElement.querySelector('.mfb');
        if (s.value === '') { m.innerHTML = ''; return; }
        done++;
        const good = +s.value === it.answer;
        if (good) ok++;
        s.classList.toggle('good', good); s.classList.toggle('bad', !good);
        m.innerHTML = good ? `<span class="okline">✓ ${esc(it.why)}</span>` : `<span class="koline">Not quite! ${esc(it.hint || 'Relis le passage et cherche l\'indice.')}</span>`;
      });
      box.querySelector('.score').textContent = `${ok} / ${a.items.length} correct${ok > 1 ? 's' : ''}${done < a.items.length ? ` · ${a.items.length - done} sans réponse` : ''}`;
    };
  }

  function listen(a, box) {
    let plays = 0, rate = 0.85;
    box.insertAdjacentHTML('beforeend', `<div class="player"><button type="button" class="primary play">${icon('speaker')} Écouter</button>
      <label class="small">Vitesse <select class="rate"><option value="0.7">lente</option><option value="0.85" selected>normale</option><option value="1">rapide</option></select></label>
      <span class="small muted plays">Écoute 0 / 3</span></div>
      <p class="small muted">${esc(a.listenTip || 'Première écoute : le sujet. Deuxième : les détails. Troisième : vérifie et complète.')}</p>
      <p class="small"><b>Symboles utiles :</b> ${(a.symbols || []).map(s => `<span class="chip">${esc(s)}</span>`).join(' ')}</p>
      <textarea rows="6" placeholder="Mes notes : mots-clés, nombres, noms, symboles…"></textarea>
      <button type="button" class="primary ck">Comparer mes notes</button><div class="out"></div>`);
    box.querySelector('.rate').onchange = e => rate = +e.target.value;
    box.querySelector('.play').onclick = () => {
      plays++;
      box.querySelector('.plays').textContent = `Écoute ${plays} / 3`;
      try { const u = new SpeechSynthesisUtterance(a.text); u.lang = 'en-GB'; u.rate = rate; const v = speechSynthesis.getVoices().find(v => /en-GB/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^en/i.test(v.lang)); if (v) u.voice = v; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
    };
    box.querySelector('.ck').onclick = () => {
      const notes = key(box.querySelector('textarea').value);
      const res = a.keywords.map(g => ({label: g.label, ok: g.any.some(w => notes.includes(key(w)))}));
      const n = res.filter(r => r.ok).length;
      box.querySelector('.out').innerHTML = fb(n >= Math.ceil(a.keywords.length / 2), `<b>${n} information${n > 1 ? 's' : ''} clé${n > 1 ? 's' : ''} sur ${a.keywords.length}</b> repérée${n > 1 ? 's' : ''} dans tes notes.`) +
        `<ul class="conn">${res.map(r => `<li class="${r.ok ? 'f' : ''}">${r.ok ? '✓' : '○'} ${esc(r.label)}</li>`).join('')}</ul>
        <details class="tipbox"><summary>${icon('pen')} Voir des notes modèles</summary><pre class="notes-model">${esc(a.model)}</pre></details>
        <details class="tipbox"><summary>${icon('vocab')} Lire la transcription</summary><p lang="en">${esc(a.text)}</p></details>`;
    };
  }

  const ENGINES = {select, cut, match, listen};

  function render(m, root) {
    const sec = [];
    sec.push(['pourquoi', 'Pourquoi cette stratégie ?', `<p>${esc(m.why)}</p><ol class="how">${m.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol>`]);
    sec.push(['exemple', 'Exemple commenté', `${m.example.intro ? `<p>${esc(m.example.intro)}</p>` : ''}<div class="ex-lines">${m.example.lines.map(l => `<div class="exl"><p lang="en" class="en">${esc(l.en)}</p><p class="note">${icon('bulb')}<span>${esc(l.note)}</span></p></div>`).join('')}</div>`]);
    m.activities.forEach((a, i) => sec.push(['act' + i, a.title, `<div class="act" data-i="${i}">${a.transfer ? '<span class="chip tr">Transfert : nouveau document</span>' : ''}<p>${esc(a.prompt)}</p></div>`]));
    sec.push(['retenir', 'À retenir', `<ul class="learn">${m.takeaway.map(t => `<li>${icon('check')}<span>${esc(t)}</span></li>`).join('')}</ul>`]);
    root.innerHTML = `<nav class="toc">${sec.map((s, i) => `<a href="#${s[0]}">${i + 1}. ${esc(s[1])}</a>`).join('')}</nav>` +
      sec.map((s, i) => `<section class="sec" id="${s[0]}"><h2><span class="num">${i + 1}</span>${esc(s[1])}</h2>${s[2]}</section>`).join('');
    root.querySelector('.toc').onclick = e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); document.getElementById(a.getAttribute('href').slice(1)).scrollIntoView({behavior: 'smooth'}); };
    root.querySelectorAll('.act').forEach(box => { const a = m.activities[+box.dataset.i]; ENGINES[a.type](a, box); });
  }
  return {render};
})();
