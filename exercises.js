/* Moteurs d'exercices — chaque exercice est décrit en JSON et rendu ici.
   Types : mcq (choix), gap (trou à compléter), detective (repérer l'erreur), write (production + autoévaluation).
   Principe du référentiel : aides progressives (indice 1, 2… puis correction expliquée), jamais un simple « Wrong answer ». */
window.Exercises = (() => {
  const {esc, icon, store} = EC;
  const norm = s => String(s).toLowerCase().replace(/[’‘]/g, "'").replace(/[.?!,;]+$/g, '').replace(/\s+/g, ' ').trim();
  const OK = ['Well done!', 'Great job!', 'Exactly!', 'Spot on!'];
  const okWord = () => OK[Math.floor(Math.random() * OK.length)];

  // Bloc d'aide progressive commun : indices un par un, puis correction
  function helper(item, onReveal) {
    let n = 0;
    const box = document.createElement('div');
    box.className = 'help';
    box.innerHTML = `<div class="hints"></div><button type="button" class="hintbtn">${icon('bulb')} Un indice</button>`;
    const btn = box.querySelector('.hintbtn'), list = box.querySelector('.hints');
    const next = () => {
      const hints = item.hints || [];
      if (n < hints.length) {
        list.insertAdjacentHTML('beforeend', `<p class="hint"><b>Indice ${n + 1}</b> ${esc(hints[n])}</p>`);
        n++;
        if (n === hints.length) btn.innerHTML = `${icon('check')} Voir la correction`;
      } else { onReveal(); btn.remove(); }
    };
    btn.onclick = next;
    return {box, next, used: () => n};
  }
  const feedback = (el, ok, html) => { el.className = 'fb ' + (ok ? 'ok' : 'ko'); el.innerHTML = html; el.hidden = false; };

  function mcq(ex, root, score) {
    ex.items.forEach((it, i) => {
      const li = document.createElement('li');
      li.className = 'item';
      li.innerHTML = `<p class="q" lang="en">${esc(it.q)}</p><div class="opts">${it.options.map((o, k) => `<button type="button" class="opt" data-k="${k}" lang="en">${esc(o)}</button>`).join('')}</div><div class="fb" hidden></div>`;
      const fb = li.querySelector('.fb');
      let tries = 0, done = false;
      const finish = (ok) => {
        done = true;
        li.querySelectorAll('.opt').forEach(b => { b.disabled = true; if (+b.dataset.k === it.answer) b.classList.add('good'); });
        feedback(fb, ok, `<b>${ok ? okWord() : 'Voici la bonne réponse.'}</b> ${esc(it.why)}`);
        h.box.remove(); score(i, ok && tries === 0 && h.used() === 0);
      };
      const h = helper(it, () => finish(false));
      li.append(h.box);
      li.querySelector('.opts').addEventListener('click', e => {
        const b = e.target.closest('.opt'); if (!b || done) return;
        if (+b.dataset.k === it.answer) return finish(true);
        tries++; b.classList.add('bad'); b.disabled = true;
        feedback(fb, false, `<b>Not quite!</b> Relis la phrase et cherche l'indice de temps.`);
        if (!(it.options.length - tries > 1)) finish(false); else h.next();
      });
      root.append(li);
    });
  }

  function gap(ex, root, score) {
    ex.items.forEach((it, i) => {
      const li = document.createElement('li');
      li.className = 'item';
      li.innerHTML = `<form class="gapline"><span lang="en">${esc(it.before)}</span>
        <input type="text" aria-label="Réponse" autocomplete="off" autocapitalize="off" spellcheck="false" lang="en" placeholder="(${esc(it.verb)})">
        <span lang="en">${esc(it.after)}</span><button class="primary" type="submit">Vérifier</button></form><div class="fb" hidden></div>`;
      const inp = li.querySelector('input'), fb = li.querySelector('.fb');
      let tries = 0, done = false;
      const finish = ok => {
        done = true; inp.disabled = true; li.querySelector('button[type=submit]').disabled = true;
        if (!ok) inp.value = it.answers[0];
        inp.classList.add(ok ? 'good' : 'shown');
        const alt = it.answers.filter(a => !/[’]/.test(a));
        feedback(fb, ok, `<b>${ok ? okWord() : 'Voici la correction :'}</b> <span lang="en">${esc(it.answers[0])}</span>${alt.length > 1 ? ` <span class="small">(accepté aussi : ${alt.slice(1).map(esc).join(', ')})</span>` : ''}<br>${esc(it.why)}`);
        h.box.remove(); score(i, ok && tries === 0 && h.used() === 0);
      };
      const h = helper(it, () => finish(false));
      li.append(h.box);
      li.querySelector('form').addEventListener('submit', e => {
        e.preventDefault(); if (done || !inp.value.trim()) return;
        if (it.answers.some(a => norm(a) === norm(inp.value))) return finish(true);
        tries++; feedback(fb, false, `<b>Not quite!</b> Ce n'est pas encore ça. Lis l'indice et réessaie.`); h.next();
      });
      root.append(li);
    });
  }

  function detective(ex, root, score) {
    ex.items.forEach((it, i) => {
      const li = document.createElement('li');
      li.className = 'item';
      li.innerHTML = `<p class="tokens" lang="en">${it.tokens.map((t, k) => `<button type="button" class="tok" data-k="${k}">${esc(t)}</button>`).join(' ')}</p><div class="fb" hidden></div>`;
      const fb = li.querySelector('.fb');
      let tries = 0, done = false;
      const finish = ok => {
        done = true;
        li.querySelectorAll('.tok').forEach(b => { b.disabled = true; if (+b.dataset.k === it.error) b.classList.add('bad'); });
        feedback(fb, ok, `<b>${ok ? 'Case solved!' : "Voici l'erreur."}</b> Correction : <span lang="en"><b>${esc(it.fix)}</b></span><br>${esc(it.why)}`);
        h.box.remove(); score(i, ok && tries === 0 && h.used() === 0);
      };
      const h = helper(it, () => finish(false));
      li.append(h.box);
      li.querySelector('.tokens').addEventListener('click', e => {
        const b = e.target.closest('.tok'); if (!b || done) return;
        if (+b.dataset.k === it.error) return finish(true);
        tries++; b.classList.add('clean'); b.disabled = true;
        feedback(fb, false, `<b>Not quite!</b> « ${esc(b.textContent)} » est correct. Cherche ailleurs.`);
        h.next();
      });
      root.append(li);
    });
  }

  function write(ex, root, _score, key) {
    const draft = store.get('draft:' + key, '');
    const done = store.get('crit:' + key, []);
    root.innerHTML = `<li class="item">
      <p>${esc(ex.task)}</p>
      <p class="small"><b>Toolbox :</b> ${ex.toolbox.map(t => `<span class="chip" lang="en">${esc(t)}</span>`).join(' ')}</p>
      <textarea rows="7" lang="en" aria-label="Ta production" placeholder="Write your message here…">${esc(draft)}</textarea>
      <p class="small muted" aria-live="polite"><span class="wc">0</span> mots · objectif ${ex.min} à ${ex.max}</p>
      <h4>Relis-toi : coche ce que tu as fait</h4>
      <ul class="crit">${ex.criteria.map((c, k) => `<li><label><input type="checkbox" data-k="${k}"${done.includes(k) ? ' checked' : ''}> ${esc(c)}</label></li>`).join('')}</ul>
      <button type="button" class="model-btn" disabled>Voir une production modèle</button>
      <div class="model" hidden><p class="small muted">Une production possible parmi d'autres — compare la structure et les temps, pas les mots exacts.</p><p lang="en">${esc(ex.model)}</p></div>
    </li>`;
    const ta = root.querySelector('textarea'), wc = root.querySelector('.wc'), mb = root.querySelector('.model-btn');
    const count = () => {
      const n = (ta.value.match(/[A-Za-zÀ-ÿ'’-]+/g) || []).length;
      wc.textContent = n; wc.parentElement.classList.toggle('good-count', n >= ex.min && n <= ex.max);
      mb.disabled = n < Math.round(ex.min / 2);
      mb.title = mb.disabled ? 'Écris au moins une partie de ton message avant de comparer.' : '';
      store.set('draft:' + key, ta.value);
    };
    ta.addEventListener('input', count); count();
    root.querySelector('.crit').addEventListener('change', () => store.set('crit:' + key, [...root.querySelectorAll('.crit input:checked')].map(c => +c.dataset.k)));
    mb.onclick = () => { root.querySelector('.model').hidden = false; mb.remove(); };
  }

  const ENGINES = {mcq, gap, detective, write};

  function render(ex, container, key) {
    const list = document.createElement('ol');
    list.className = 'items';
    const total = ex.items ? ex.items.length : 0;
    const res = new Map();
    const bar = document.createElement('p');
    bar.className = 'score small';
    const score = (i, first) => {
      res.set(i, first);
      const firsts = [...res.values()].filter(Boolean).length;
      bar.textContent = `${res.size} / ${total} terminé${res.size > 1 ? 's' : ''} · ${firsts} réussi${firsts > 1 ? 's' : ''} du premier coup, sans indice`;
      if (res.size === total) {
        bar.insertAdjacentHTML('beforeend', ` <button type="button" class="again">Recommencer</button>`);
        bar.querySelector('.again').onclick = () => { container.innerHTML = ''; render(ex, container, key); };
      }
    };
    ENGINES[ex.type](ex, list, score, key);
    container.append(list);
    if (total && ex.type !== 'write') { bar.textContent = `0 / ${total} terminé`; container.append(bar); }
  }
  return {render};
})();
