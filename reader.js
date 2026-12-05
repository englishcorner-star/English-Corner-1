/* Lecteur actif du Strategy Lab — parcours IDENTIFY → CONNECT → DEDUCE en étapes.
   Le contenu (texte, réponses, modèles) vient d'un fichier lab-<id>.json. */
window.Reader = (() => {
  const {esc, icon, store} = EC;
  const STEPS = [
    ['anticipate', 'Anticipate', 'Anticiper'],
    ['skim', 'Discover', 'Survoler'],
    ['identify', 'Identify', 'Repérer'],
    ['breakdown', 'Break it down', 'Décomposer'],
    ['annotate', 'Annotate', 'Annoter'],
    ['deduce', 'Deduce', 'Justifier'],
    ['reflect', 'Reflect', 'Faire le bilan']
  ];
  const TOOLS = [
    ['known', 'Mots que je connais', 'level'],
    ['transparent', 'Mots transparents', 'sound'],
    ['connector', 'Connecteurs', 'strat'],
    ['erase', 'Gomme', null]
  ];
  const TOKEN = /\[([^\]]+)\]|[A-Za-z’'-]+|\d+|[^\sA-Za-z\[\]\d]+|\s+/g;
  const key = s => s.toLowerCase().replace(/[’]/g, "'");

  function start(lab, root) {
    const S = lab.steps, sk = 'lab:' + lab.id;
    const st = Object.assign({step: 0, marks: {}, notes: [], ant: '', reflect: []}, store.get(sk, {}));
    const save = () => store.set(sk, st);
    let tool = 'transparent';

    // Découpage du texte en jetons cliquables (les [groupes] forment un seul jeton)
    let n = 0;
    const paras = lab.doc.paragraphs.map(p => [...p.matchAll(TOKEN)].map(m => {
      const word = m[1] || (/[A-Za-z]/.test(m[0]) ? m[0] : null);
      return word ? {id: 't' + n++, text: word, k: key(word)} : {text: m[0]};
    }));
    const tokHTML = (t, click) => t.id
      ? `<${click ? 'button type="button"' : 'span'} class="w${st.marks[t.id] ? ' m-' + st.marks[t.id] : ''}" data-id="${t.id}" lang="en">${esc(t.text)}</${click ? 'button' : 'span'}>`
      : esc(t.text);
    const docHTML = click => `<article class="doc"><p class="doc-type">${esc(lab.doc.type)}</p><h3 lang="en">${esc(lab.doc.title)}</h3>${paras.map(p => `<p>${p.map(t => tokHTML(t, click)).join('')}</p>`).join('')}</article>`;
    const allTokens = paras.flat().filter(t => t.id);

    root.innerHTML = `<nav class="stepper" aria-label="Étapes du parcours">${STEPS.map(([id, en, fr], i) => `<button type="button" data-i="${i}"><span class="sn">${i + 1}</span><span><b>${en}</b><small>${fr}</small></span></button>`).join('')}</nav>
      <div class="panel" id="panel" tabindex="-1"></div>
      <div class="nextprev"><button type="button" id="prev">← Étape précédente</button><button type="button" class="primary" id="next">Étape suivante →</button></div>`;
    const panel = root.querySelector('#panel');
    root.querySelector('.stepper').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
    root.querySelector('#prev').onclick = () => go(st.step - 1);
    root.querySelector('#next').onclick = () => go(st.step + 1);

    const fb = (ok, html) => `<div class="fb ${ok ? 'ok' : 'ko'}">${html}</div>`;
    const R = {};

    R.anticipate = () => `<h2>Avant de lire</h2>
      <div class="titlecard"><span class="small muted">${esc(lab.doc.type)}</span><p lang="en">${esc(lab.doc.title)}</p></div>
      <p>${esc(S.anticipate.prompt)}</p>
      <textarea id="ant" rows="3" placeholder="Mes hypothèses…">${esc(st.ant)}</textarea>
      <details class="tipbox"><summary>${icon('bulb')} Un coup de pouce</summary><p>${esc(S.anticipate.tip)}</p></details>
      <p class="small muted">Garde tes hypothèses en tête : tu les vérifieras à l'étape suivante.</p>`;

    R.skim = () => `<h2>Première lecture : le sujet général</h2>
      <p>${esc(S.skim.prompt)}</p>
      ${st.ant ? `<p class="small"><b>Tes hypothèses :</b> ${esc(st.ant)}</p>` : ''}
      ${docHTML(false)}
      <div class="choices" id="skim">${S.skim.options.map((o, i) => `<button type="button" class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div><div id="skimfb"></div>`;

    R.identify = () => `<h2>Repère ce qui t'aide à comprendre</h2>
      <p>Choisis un surligneur, puis clique sur les mots du texte. Commence par les <b>mots transparents</b> (au moins ${S.identify.targetTransparent}), puis les <b>connecteurs</b> (au moins ${S.identify.targetConnectors}). Les mots que tu connais déjà, c'est pour toi : ils ne sont pas corrigés.</p>
      <div class="tools" role="toolbar" aria-label="Surligneurs">${TOOLS.map(([id, label, c]) => `<button type="button" class="tool${tool === id ? ' on' : ''}" data-t="${id}" aria-pressed="${tool === id}">${c ? `<span class="sw" style="background:var(--${c})"></span>` : icon('pen')}${label}</button>`).join('')}</div>
      ${docHTML(true)}
      <div class="checks2"><button type="button" id="ckT">Vérifier mes mots transparents</button><button type="button" id="ckC">Vérifier mes connecteurs</button></div>
      <div id="idfb"></div>`;

    R.breakdown = () => `<h2>Break the word down!</h2>
      <p>Face à un mot inconnu, cherche d'abord un mot que tu connais <i>à l'intérieur</i>. Clique entre les lettres pour couper chaque mot en morceaux, puis vérifie.</p>
      ${S.breakdown.map((b, i) => `<div class="bd" data-i="${i}">
        <div class="letters" lang="en">${[...b.word].map((ch, j) => `${j ? `<button type="button" class="cut" data-j="${j}" aria-label="Couper avant la lettre ${j + 1}"></button>` : ''}<span>${esc(ch)}</span>`).join('')}</div>
        <button type="button" class="ckcut">Vérifier le découpage</button><div class="bdfb"></div></div>`).join('')}`;

    R.annotate = () => `<h2>One paragraph, one main idea</h2>
      <p>${esc(S.annotate.prompt)}</p>
      <div class="annot">${paras.map((p, i) => `<div class="arow"><p class="apar" lang="en">${p.map(t => tokHTML(t, false)).join('')}</p>
        <div class="anote"><svg class="brace" viewBox="0 0 24 100" preserveAspectRatio="none" aria-hidden="true"><path d="M4 2 Q14 2 14 14 L14 40 Q14 50 22 50 Q14 50 14 60 L14 86 Q14 98 4 98"/></svg>
        <label><span class="small muted">Paragraphe ${i + 1}</span><textarea data-i="${i}" rows="3" placeholder="Idée principale…">${esc(st.notes[i] || '')}</textarea></label></div></div>`).join('')}</div>
      <button type="button" class="primary" id="cmp">Comparer avec une proposition</button><div id="cmpfb"></div>`;

    R.deduce = () => `<h2>How do you know?</h2>
      <p><b>${esc(S.deduce.question)}</b></p>
      <div class="choices" id="dq">${S.deduce.options.map((o, i) => `<button type="button" class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div><div id="dqfb"></div>
      <div id="ev" hidden><p style="margin-top:18px"><b>${esc(S.deduce.evidencePrompt)}</b></p>
      <div class="evid">${S.deduce.evidence.map((e, i) => `<button type="button" class="ev" data-i="${i}" aria-pressed="false" lang="en">« ${esc(e.text)} »</button>`).join('')}</div>
      <button type="button" class="primary" id="ckev">Vérifier mes preuves</button><div id="evfb"></div></div>`;

    R.reflect = () => `<h2>Qu'est-ce qui t'a aidé à comprendre ?</h2>
      <p>Coche les stratégies que tu as vraiment utilisées. Ce sont elles que tu pourras réutiliser face à n'importe quel nouveau texte.</p>
      <ul class="checks">${S.reflect.strategies.map((s, i) => `<li><label><input type="checkbox" data-i="${i}"${st.reflect.includes(i) ? ' checked' : ''}> ${esc(s)}</label></li>`).join('')}</ul>
      <p id="refsum" class="small"></p>
      <p class="small muted">Pour aller plus loin : revois les connecteurs dans la <a href="toolbox.html">Language Toolbox</a>.</p>`;

    // Comportements de chaque étape
    const B = {};
    B.anticipate = () => panel.querySelector('#ant').oninput = e => { st.ant = e.target.value; save(); };

    B.skim = () => panel.querySelector('#skim').onclick = e => {
      const b = e.target.closest('.opt'); if (!b) return;
      const ok = +b.dataset.i === S.skim.answer;
      b.classList.add(ok ? 'good' : 'bad');
      panel.querySelector('#skimfb').innerHTML = ok ? fb(true, `<b>Exactly!</b> ${esc(S.skim.why)}`) : fb(false, `<b>Not quite!</b> Relis le titre et la première phrase de chaque paragraphe, puis choisis à nouveau.`);
    };

    B.identify = () => {
      panel.querySelector('.tools').onclick = e => { const b = e.target.closest('.tool'); if (!b) return; tool = b.dataset.t; panel.querySelectorAll('.tool').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); };
      panel.querySelector('.doc').onclick = e => {
        const w = e.target.closest('.w'); if (!w) return;
        const id = w.dataset.id;
        if (tool === 'erase' || st.marks[id] === tool) delete st.marks[id]; else st.marks[id] = tool;
        w.className = 'w' + (st.marks[id] ? ' m-' + st.marks[id] : '');
        save();
      };
      const out = panel.querySelector('#idfb');
      panel.querySelector('#ckT').onclick = () => {
        const exp = new Set(S.identify.transparent.map(key));
        const marked = allTokens.filter(t => st.marks[t.id] === 'transparent');
        const good = [...new Set(marked.filter(t => exp.has(t.k)).map(t => t.k))];
        const ff = marked.filter(t => S.identify.falseFriends[t.k]);
        const other = [...new Set(marked.filter(t => !exp.has(t.k) && !S.identify.falseFriends[t.k]).map(t => t.text))];
        const missed = [...exp].filter(k => !good.includes(k));
        const enough = good.length >= S.identify.targetTransparent;
        out.innerHTML = fb(enough, `<b>${enough ? 'Great job!' : 'Keep going!'}</b> Tu as repéré <b>${good.length}</b> mots transparents sur ${exp.size}.`) +
          ff.map(t => fb(false, `<b>Attention :</b> ${esc(S.identify.falseFriends[t.k])}`)).join('') +
          (other.length ? `<p class="small">À vérifier : ${other.map(o => `<span class="chip" lang="en">${esc(o)}</span>`).join(' ')} — la ressemblance avec le français n'est pas évidente ici.</p>` : '') +
          (missed.length ? `<button type="button" class="hintbtn" id="showT">${icon('bulb')} Montrer ceux que je n'ai pas vus</button>` : '');
        const sb = out.querySelector('#showT');
        if (sb) sb.onclick = () => { allTokens.filter(t => missed.includes(t.k)).forEach(t => panel.querySelector(`[data-id="${t.id}"]`).classList.add('miss')); sb.remove(); };
      };
      panel.querySelector('#ckC').onclick = () => {
        const C = S.identify.connectors, ck = Object.keys(C);
        const marked = new Set(allTokens.filter(t => st.marks[t.id] === 'connector').map(t => t.k));
        const found = ck.filter(c => marked.has(key(c)));
        const enough = found.length >= S.identify.targetConnectors;
        out.innerHTML = fb(enough, `<b>${enough ? 'Well done!' : 'Keep going!'}</b> ${found.length} connecteur${found.length > 1 ? 's' : ''} sur ${ck.length}. Chaque connecteur annonce ce qui va suivre :`) +
          `<ul class="conn">${ck.map(c => `<li class="${found.includes(c) ? 'f' : ''}"><b lang="en">${esc(c)}</b> → ${esc(C[c])}${found.includes(c) ? '' : ' <span class="small muted">(pas encore surligné)</span>'}</li>`).join('')}</ul>`;
      };
    };

    B.breakdown = () => panel.querySelectorAll('.bd').forEach(box => {
      const b = S.breakdown[+box.dataset.i], out = box.querySelector('.bdfb');
      let tries = 0;
      box.querySelector('.letters').onclick = e => { const c = e.target.closest('.cut'); if (c) c.classList.toggle('on'); };
      box.querySelector('.ckcut').onclick = () => {
        const cuts = [...box.querySelectorAll('.cut.on')].map(c => +c.dataset.j).sort((a, z) => a - z);
        const ok = cuts.join() === b.cuts.join();
        if (!ok) {
          tries++;
          out.innerHTML = fb(false, `<b>Not quite!</b> ${tries === 1 ? 'Cherche d\'abord un mot que tu connais à l\'intérieur.' : `Indice : le mot que tu connais est « <span lang="en">${esc(b.parts.find(p => p[0].length > 2)[0])}</span> ».`}`);
          if (tries >= 3) show();
          return;
        }
        show(true);
      };
      const show = ok => {
        box.querySelectorAll('.cut').forEach(c => { c.classList.toggle('on', b.cuts.includes(+c.dataset.j)); c.disabled = true; });
        box.querySelector('.ckcut').remove();
        out.innerHTML = fb(!!ok, `<b>${ok ? 'Spot on!' : 'Voici le découpage :'}</b> <span lang="en">${b.parts.map(p => `<b>${esc(p[0])}</b>`).join(' + ')}</span>`) +
          `<table class="tbl parts"><tbody>${b.parts.map(p => `<tr><td lang="en"><b>${esc(p[0])}</b></td><td>${esc(p[1])}</td></tr>`).join('')}</tbody></table>
          <p style="margin:12px 0 6px"><b>Alors, que veut probablement dire « <span lang="en">${esc(b.word)}</span> » ?</b></p>
          <div class="choices">${[1, 0, 2].filter(k => k < b.options.length).map(k => `<button type="button" class="opt" data-k="${k}">${esc(b.options[k])}</button>`).join('')}</div><div class="mfb"></div>`;
        out.querySelector('.choices').onclick = e => {
          const o = e.target.closest('.opt'); if (!o) return;
          const good = +o.dataset.k === b.answer;
          o.classList.add(good ? 'good' : 'bad');
          out.querySelector('.mfb').innerHTML = good ? fb(true, `<b>Vérifié dans le contexte :</b> ${esc(b.context)}`) : fb(false, `<b>Not quite!</b> Assemble le sens des morceaux, puis relis la phrase du texte.`);
        };
      };
    });

    B.annotate = () => {
      panel.querySelectorAll('.anote textarea').forEach(t => t.oninput = () => { st.notes[+t.dataset.i] = t.value; save(); });
      panel.querySelector('#cmp').onclick = () => {
        const A = S.annotate;
        panel.querySelectorAll('.anote').forEach((a, i) => {
          if (a.querySelector('.model')) return;
          a.insertAdjacentHTML('beforeend', `<div class="model"><span class="small"><b>Une proposition</b></span><p>${esc(A.models[i])}</p>
            <div class="self" role="group" aria-label="Autoévaluation">${['Proche de la mienne', 'En partie', 'Différente'].map(l => `<button type="button" class="chip selfb">${l}</button>`).join('')}</div></div>`);
        });
        panel.querySelector('#cmpfb').innerHTML = `<div class="fb ok"><b>Relis tes trois accolades à la suite :</b> elles racontent la progression du texte.<br>${esc(A.progression)}<br><span class="small">D'autres formulations sont tout aussi justes : compare les idées, pas les mots.</span></div>`;
        panel.querySelectorAll('.self').forEach(g => g.onclick = e => { const b = e.target.closest('.selfb'); if (!b) return; g.querySelectorAll('.selfb').forEach(x => x.classList.toggle('on', x === b)); });
      };
    };

    B.deduce = () => {
      const D = S.deduce;
      panel.querySelector('#dq').onclick = e => {
        const b = e.target.closest('.opt'); if (!b) return;
        const ok = +b.dataset.i === D.answer;
        panel.querySelectorAll('#dq .opt').forEach(x => x.classList.remove('good', 'bad'));
        b.classList.add(ok ? 'good' : 'bad');
        panel.querySelector('#ev').hidden = !ok;
        panel.querySelector('#dqfb').innerHTML = ok ? '' : fb(false, `<b>Not quite!</b> Relis le dernier paragraphe : quels mots décrivent le bilan de l'expérience ?`);
      };
      panel.querySelector('.evid').onclick = e => { const b = e.target.closest('.ev'); if (!b) return; b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); };
      panel.querySelector('#ckev').onclick = () => {
        const picks = [...panel.querySelectorAll('.ev')].map(b => b.getAttribute('aria-pressed') === 'true');
        const allOk = D.evidence.every((ev, i) => ev.ok === picks[i]);
        panel.querySelector('#evfb').innerHTML = fb(allOk, `<b>${allOk ? 'Case closed!' : 'Presque.'}</b> ${allOk ? 'Tes deux preuves justifient bien ta réponse.' : 'Regarde l\'explication pour chaque passage :'}`) +
          `<ul class="conn">${D.evidence.map((ev, i) => `<li class="${ev.ok ? 'f' : ''}"><span lang="en">« ${esc(ev.text)} »</span> — ${ev.ok ? '<b>preuve</b>' : 'pas une preuve'} : ${esc(ev.why)}</li>`).join('')}</ul>`;
      };
    };

    B.reflect = () => {
      const sum = () => { const n = st.reflect.length; panel.querySelector('#refsum').textContent = n ? `Tu as mobilisé ${n} stratégie${n > 1 ? 's' : ''}. Bravo : c'est exactement ce qui te rendra autonome face à un nouveau texte.` : ''; };
      panel.querySelector('.checks').onchange = () => { st.reflect = [...panel.querySelectorAll('.checks input:checked')].map(c => +c.dataset.i); save(); sum(); };
      sum();
    };

    let first = true;
    function go(i) {
      i = Math.max(0, Math.min(STEPS.length - 1, i));
      st.step = i; save();
      const id = STEPS[i][0];
      panel.innerHTML = R[id]();
      B[id]();
      root.querySelectorAll('.stepper button').forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('past', k < i); b.setAttribute('aria-current', k === i ? 'step' : 'false'); });
      root.querySelector('#prev').disabled = i === 0;
      const nx = root.querySelector('#next');
      nx.hidden = i === STEPS.length - 1;
      const sp = root.querySelector('.stepper'), on = sp.querySelector('.on');
      sp.scrollTo({left: on.offsetLeft - sp.clientWidth / 2 + on.clientWidth / 2, behavior: 'smooth'});
      if (!first) root.scrollIntoView({behavior: 'smooth', block: 'start'});
      first = false;
    }
    go(st.step);
    return {go};
  }
  return {start};
})();
