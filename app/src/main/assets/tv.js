// Camada de TV: navegação por controle remoto sobre o player web oficial.
// Só mexe em foco, cliques e estilo. Reprodução e DRM ficam com a página da Apple.
(() => {
  if (window.__tv || window.top !== window) return;

  const CSS = `
    *:focus,*:focus-visible,[data-tv-focus]{outline:none!important}
    .button--shuffle,.button--repeat{color:rgba(255,255,255,.6)!important;fill:currentColor!important;background-color:transparent!important}
    .button--shuffle[aria-checked=true],.button--repeat.mode--1,.button--repeat.mode--2{color:#4db2ff!important}
    .button--shuffle[data-tv-kind],.button--repeat[data-tv-kind]{background-color:rgba(255,255,255,.24)!important}
    [data-tv-kind=card]{transform:scale(1.04)!important;z-index:5;position:relative;
      background:#48484a;border-radius:10px;box-shadow:0 0 0 5px #48484a,0 0 0 9px #fff!important}
    .live-radio-lockup[data-tv-kind=card]{border-radius:22px}
    .navigation{background-color:#262628!important}
    /* Desfoque como na web. WebViews antigos (Fire OS 7) não pedem o escuro e ficam com o sólido. */
    @media (prefers-color-scheme:dark){
      nav.navigation{backdrop-filter:blur(24px) saturate(1.4)!important;background-color:rgba(38,38,40,.72)!important}
    }
    .shelf-grid__list{scroll-padding:0 48px 0 292px!important;scroll-behavior:auto!important}
    main [data-testid="section-container"]:nth-child(n+6):not([data-tv-show]){display:none!important}
    [data-tv-kind=row]{background-color:rgba(255,255,255,.17)!important;border-radius:10px!important}
    [data-tv-kind=button]{background-color:rgba(255,255,255,.24)!important;border-radius:10px!important;
      box-shadow:0 0 0 5px rgba(255,255,255,.24)!important}
    [data-tv-kind=solid]{transform:scale(1.07)!important;box-shadow:0 0 0 3px rgba(255,255,255,.75)!important}
    /* Capas claras deixam a página inteira clara (is-light-theme). O menu continua escuro, então
       volta às cores claras de texto; e o foco, que é branco, precisa escurecer para aparecer. */
    .is-light-theme .navigation{--systemPrimary:var(--systemPrimary-onDark)!important;
      --systemSecondary:var(--systemSecondary-onDark)!important;--systemTertiary:var(--systemTertiary-onDark)!important;
      --systemQuaternary:var(--systemQuaternary-onDark)!important;--systemQuinary:var(--systemQuinary-onDark)!important}
    .is-light-theme .navigation .navigation-item--selected{--navSidebarSelectedState:#ffffff14!important}
    .is-light-theme main [data-tv-kind=card]{background:#fff;box-shadow:0 0 0 5px #fff,0 0 0 9px #1f1f1f!important}
    .is-light-theme main [data-tv-kind=row]{background-color:rgba(0,0,0,.14)!important}
    .is-light-theme main [data-tv-kind=button]{background-color:rgba(0,0,0,.18)!important;
      box-shadow:0 0 0 5px rgba(0,0,0,.18)!important}
    .is-light-theme main [data-tv-kind=solid]{box-shadow:0 0 0 4px #fff,0 0 0 8px rgba(0,0,0,.6)!important}
    .upsell-banner,[data-testid="banner-container"],[data-testid="native-cta-button"],.shelf-grid-nav__arrow{display:none!important}
    *{backdrop-filter:none!important}
    .player-bar>*{background-color:#2b2b2d!important;border-radius:28px!important}
    #tv-np{position:fixed;inset:0;z-index:2147483000;overflow:hidden;color:#fff;background:#3a3a3e;
      font-family:-apple-system,"SF Pro Display",Roboto,sans-serif}
    #tv-np canvas{position:absolute;inset:0;width:100%;height:100%}
    #tv-np .shade{position:absolute;inset:0;background:rgba(0,0,0,.34)}
    #tv-np .left{position:absolute;left:10.5vw;top:0;bottom:0;width:29vw;display:flex;flex-direction:column;
      justify-content:center;transition:transform 2s}
    #tv-np .cover{width:29vw;height:29vw;border-radius:10px;background:#555 center/cover;
      box-shadow:0 14px 44px rgba(0,0,0,.45)}
    #tv-np h1{font-size:3.3vh;line-height:1.25;margin:2.6vh 0 0;font-weight:700}
    #tv-np .by{margin:0;font-size:2.7vh;line-height:1.35;opacity:.85}
    #tv-np h1,#tv-np .by{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #tv-np .bar{height:5px;border-radius:3px;background:rgba(255,255,255,.35);margin:2.4vh 0 1vh;overflow:hidden}
    #tv-np .bar i{display:block;height:100%;background:#fff;transform-origin:0 50%;transform:scaleX(0)}
    #tv-np .bar[data-on]{height:11px;margin:calc(2.4vh - 3px) 0 calc(1vh - 3px);border-radius:6px}
    #tv-np .time{display:flex;justify-content:space-between;font-size:2.1vh;opacity:.75;font-variant-numeric:tabular-nums}
    #tv-np .ctl{display:flex;align-items:center;justify-content:center;gap:1vw;margin-top:1.4vh;transition:opacity .5s}
    #tv-np .ctl b{width:8.4vh;height:8.4vh;border-radius:50%;display:flex;align-items:center;justify-content:center;
      transition:transform .14s,background-color .14s}
    #tv-np .ctl b:first-child{margin-right:auto}
    #tv-np .ctl b:last-child{margin-left:auto}
    #tv-np .ctl svg{width:5vh;height:5vh;fill:currentColor}
    #tv-np .ctl b:first-child svg,#tv-np .ctl b:last-child svg{width:3.6vh;height:3.6vh}
    #tv-np .ctl b[data-off]{opacity:.5}
    #tv-np .ctl b[data-active]{color:#4db2ff}
    #tv-np .ctl b[data-on]{background:#fff;color:#111;transform:scale(1.06);opacity:1}
    #tv-np .ctl b[data-on][data-active]{color:#0a6fe0}
    #tv-np[data-idle] .ctl{opacity:0}
    #tv-np .lyrics{position:absolute;left:49vw;right:4vw;top:0;will-change:transform;
      transition:transform .55s cubic-bezier(.3,.1,.2,1)}
    #tv-np .lyrics div{font-size:5.3vh;line-height:1.22;font-weight:700;padding:0 0 4.2vh;
      color:transparent;text-shadow:0 0 5px rgba(255,255,255,.55);transition:color .3s}
    #tv-np .lyrics div[data-on],#tv-np .lyrics[data-plain] div{color:#fff;text-shadow:none}
    #tv-np .lyrics .credit{font-size:2.4vh;font-weight:500;opacity:.7}
    #tv-np[data-nolyrics] .left{left:50%;width:36vw;margin-left:-18vw}
    #tv-np[data-nolyrics] .cover{width:32vw;height:32vw;margin:0 auto}
    ::-webkit-scrollbar{display:none}
    *{cursor:none!important}`;
  const SELECTOR = 'a[href],button,input,textarea,select,[role=button],[role=menuitem],' +
    '[role=slider],.songs-list-row,.track-lockup,.navigation-item__pin';
  const CARD = '.shelf-grid__list-item,.live-radio-lockup';
  const LOGIN = 'iframe[src*="/includes/commerce/"],iframe[src*="idmsa.apple.com"],iframe[src*="auth"]';

  // O site consulta o estilo calculado a cada capa carregada, e isso recalcula a página
  // inteira: na TV, dezenas de segundos parada. Para essas imagens basta o estilo inline.
  const realStyle = window.getComputedStyle;
  window.getComputedStyle = function (e, pseudo) {
    if (!pseudo && e instanceof HTMLImageElement && e.classList.contains('artwork-component__image')) {
      return new Proxy({}, {
        get: (_, k) => {
          if (k === 'opacity') return e.style.opacity || '1';
          const real = realStyle.call(window, e);
          return typeof real[k] === 'function' ? real[k].bind(real) : real[k];
        },
      });
    }
    return realStyle.call(window, e, pseudo);
  };

  // Só serve às prévias de quem não assina, e criá-lo parava a TV por mais de 1 s por página.
  try { window.AudioContext = undefined; } catch (_) { /* segue com o original */ }

  // Só as primeiras fileiras existem na tela; as outras entram conforme o foco desce.
  const ROWS = '[data-testid="section-container"]';
  // Um atributo por fileira: trocar a folha de estilo recalcularia a página inteira.
  function showRows(list, n) {
    for (let i = 5; i < n && i < list.length; i++) {
      if (!list[i].hasAttribute('data-tv-show')) list[i].setAttribute('data-tv-show', '');
    }
  }
  // Revelar uma fileira custa ~0,3 s na TV. Faz isso adiantado, uma por vez, só quando
  // nenhuma tecla foi apertada há pouco, para a seta não pagar esse preço.
  let lastKey = 0;
  setInterval(() => {
    if (np || document.hidden || performance.now() - lastKey < 700) return;
    const all = [...document.querySelectorAll('main ' + ROWS)];
    const at = cur && cur.isConnected ? Math.max(0, all.indexOf(cur.closest('main ' + ROWS))) : 0;
    const next = all.findIndex((s, i) => i > 4 && !s.hasAttribute('data-tv-show'));
    if (next > 0 && next <= at + 8) all[next].setAttribute('data-tv-show', '');
  }, 450);

  let waiting = 0;
  /** Próxima fileira abaixo de `e`, revelando mais se preciso; null no fim da página. */
  function moreRows(e) {
    const section = e.closest && e.closest('main ' + ROWS);
    if (!section) return null;
    const all = [...section.parentElement.children];
    const at = all.indexOf(section);
    showRows(all, at + 3);
    return all.slice(at + 1).find((s) => s.matches(ROWS)) || null;
  }
  let cur = null;
  let marked = null;
  const remembered = new Map();

  function addStyle() {
    if (document.getElementById('tv-style') || !document.head) return;
    const s = document.createElement('style');
    s.id = 'tv-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  // WebViews antigos (Fire OS 7) sempre pedem o tema claro. Copia as regras escuras da
  // página para um bloco só: alterar cada @media custa ~100 ms por regra no Fire TV Stick.
  const themed = new WeakSet();
  function forceDark() {
    if (matchMedia('(prefers-color-scheme: dark)').matches) return;
    const DARK = /\(prefers-color-scheme:\s*dark\)/;
    const pull = (rules) => {
      let out = '';
      for (const rule of rules) {
        if (!rule.cssRules || !rule.cssRules.length || rule.selectorText) continue;
        const media = rule.media && rule.media.mediaText;
        if (media && DARK.test(media)) {
          out += '@media ' + media.replace(DARK, '(min-width: 0px)') + '{' +
            [...rule.cssRules].map((r) => r.cssText).join('') + '}';
        } else {
          const inner = pull(rule.cssRules);
          if (inner && media) out += '@media ' + media + '{' + inner + '}';
          else if (inner && rule.conditionText) out += '@supports ' + rule.conditionText + '{' + inner + '}';
        }
      }
      return out;
    };
    let css = '';
    for (const sheet of document.styleSheets) {
      if (themed.has(sheet) || (sheet.ownerNode && /^tv-/.test(sheet.ownerNode.id))) continue;
      try { css += pull(sheet.cssRules); themed.add(sheet); } catch (_) { /* ainda carregando */ }
    }
    if (!css) return;
    const el = document.createElement('style');
    el.id = 'tv-dark-' + Math.round(performance.now());
    el.textContent = ':root{color-scheme:dark}' + css;
    document.head.appendChild(el);
    // O estilo do app precisa continuar por último.
    const own = document.getElementById('tv-style');
    if (own) document.head.appendChild(own);
  }

  // querySelectorAll que também entra em shadow roots abertos.
  function deepAll(root, sel, out = []) {
    out.push(...root.querySelectorAll(sel));
    for (const el of root.querySelectorAll('*')) if (el.shadowRoot) deepAll(el.shadowRoot, sel, out);
    return out;
  }

  const composedParent = (e) => e.parentElement || (e.getRootNode && e.getRootNode().host) || null;
  function closest(e, sel) {
    for (; e; e = composedParent(e)) if (e.matches(sel)) return e;
    return null;
  }

  function sized(e) {
    if (!e || !e.isConnected || e.disabled) return false;
    const r = e.getBoundingClientRect();
    // Mais de duas telas de distância nunca é o próximo alvo.
    return r.width >= 8 && r.height >= 8 && r.bottom > -2 * innerHeight && r.top < 3 * innerHeight;
  }

  function visible(e) {
    if (!e || !e.isConnected || e.disabled) return false;
    const r = e.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return false;
    return e.checkVisibility
      ? e.checkVisibility({ visibilityProperty: true })
      : getComputedStyle(e).visibility !== 'hidden';
  }

  function openLayer() {
    const layers = [...document.querySelectorAll(
      'dialog[open],[role=dialog],[role=menu],amp-contextual-menu,.contextual-menu')].filter(visible);
    return layers[layers.length - 1] || null;
  }

  function zone(e) {
    if (closest(e, '.player-bar')) return 'player';
    if (closest(e, 'nav,.navigation')) return 'nav';
    return 'main';
  }

  // Um item de lista vira um único alvo; as ações extras ficam no OK longo.
  function wanted(e) {
    if (e.matches('.songs-list-row,.track-lockup,.navigation-item__pin')) return true;
    // No menu, o fixado é um alvo só; "editar" e a pasta não interessam na TV.
    if (e.getAttribute('role') === 'img' || e.matches('.edit-toggle-button') || e.closest('.navigation-item__pin')) return false;
    if (closest(composedParent(e), '.songs-list-row,.track-lockup')) return false;
    const item = closest(e, CARD);
    if (item) {
      const link = item.querySelector('a[href]');
      return e === (link || item.querySelector('.play-button') || item.querySelector('button'));
    }
    return true;
  }

  function candidates() {
    const layer = openLayer();
    if (layer) return deepAll(layer.shadowRoot || layer, SELECTOR).filter(visible);
    const bar = document.querySelector('.player-bar');
    // Fileiras a mais de duas telas são descartadas inteiras: medir centenas de
    // cartões a cada tecla é o que deixa a TV lenta.
    const near = new Map();
    const list = [...document.querySelectorAll(SELECTOR)].filter((e) => {
      const ul = e.closest('.shelf-grid__list');
      if (!ul) return !bar || !bar.contains(e);
      if (!near.has(ul)) near.set(ul, sized(ul));
      return near.get(ul) && (e.matches('.track-lockup') || !e.closest('.track-lockup'));
    });
    return list.filter((e) => wanted(e) && sized(e));
  }

  const keyOf = (e) => (e.getAttribute('href') || '') + '|' +
    (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 80);

  // O destaque vai no cartão inteiro, não só no link dentro dele.
  function mark(e) {
    if (marked) marked.removeAttribute('data-tv-kind');
    const item = closest(e, CARD);
    let kind = 'button';
    marked = e;
    if (e.matches('.songs-list-row,.track-lockup')) kind = 'row';
    else if (item && !openLayer()) { kind = 'card'; marked = item.matches('.live-radio-lockup') ? item : item.firstElementChild || item; }
    else {
      const m = /rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?/.exec(getComputedStyle(e).backgroundColor);
      if (m && (m[4] === undefined || +m[4] > 0.5) && zone(e) !== 'player') kind = 'solid';
    }
    marked.setAttribute('data-tv-kind', kind);
    // O CSS da página não entra em shadow roots: leva o estilo junto.
    const root = marked.getRootNode();
    if (root !== document && !root.querySelector('#tv-style')) {
      const st = document.createElement('style');
      st.id = 'tv-style';
      st.textContent = CSS;
      root.appendChild(st);
    }
  }

  function focus(e) {
    if (!e) return;
    slot = null;
    if (cur && cur !== e) {
      cur.removeAttribute('data-tv-focus');
      if (cur.matches('input,textarea')) cur.blur();
    }
    cur = e;
    e.setAttribute('data-tv-focus', '');
    mark(e);
    if (openLayer()) {
      e.scrollIntoView({ block: 'nearest' });
    } else if (zone(e) === 'main') {
      remembered.set(location.pathname, keyOf(e));
      marked.scrollIntoView({ block: 'center', inline: 'nearest' });
    }
    else if (zone(e) === 'nav') {
      e.scrollIntoView({ block: 'center' });
    }
  }

  function focusDefault() {
    const all = candidates();
    if (openLayer()) return focus(all[0]);
    const main = all.filter((e) => zone(e) === 'main');
    const key = remembered.get(location.pathname);
    focus((key && main.find((e) => keyOf(e) === key)) ||
      main.find((e) => e.matches('button.click-action')) || main[0] || all[0]);
  }

  // ---- Mini player: ordem fixa, porque a página empilha e troca os botões dele. ----
  const BAR = ['shuffle', 'previous', 'toggle', 'next', 'repeat', 'cover', 'volume'];
  let slot = null;

  function barItems() {
    const bar = document.querySelector('.player-bar');
    if (!bar) return {};
    const one = (sel) => deepAll(bar, sel).find(visible);
    const skip = deepAll(bar, '.skip__button').filter(visible);
    const all = {
      shuffle: one('.button--shuffle'), previous: skip[0], toggle: one('amp-playback-controls-play'),
      next: skip[1], repeat: one('.button--repeat'), cover: one('.player-lcd__artwork'),
      volume: one('.chrome-volume__button'),
    };
    for (const k of BAR) if (!all[k]) delete all[k];
    return all;
  }

  function focusBar(name) {
    const items = barItems();
    const pickName = items[name] ? name : BAR.find((k) => items[k]);
    if (!pickName) return false;
    focus(items[pickName]);
    slot = pickName;
    return true;
  }

  function moveBar(dir) {
    if (dir === 'up') { focusMain(); return 'zone'; }
    if (dir === 'down') return 'bar';
    const items = barItems();
    const names = BAR.filter((k) => items[k]);
    const next = names[names.indexOf(slot) + (dir === 'right' ? 1 : -1)];
    if (next) focusBar(next);
    else if (dir === 'left') focusNav();
    return 'bar';
  }

  function selectBar() {
    const name = slot;
    if (name === 'cover') {
      if (!openNowPlaying()) { const b = deepAll(cur, 'button')[0]; if (b) b.click(); }
    } else if (name === 'toggle' || name === 'next' || name === 'previous') media(name);
    else cur.click();
    // A página redesenha os botões depois do comando: devolve o destaque ao mesmo lugar.
    for (const t of [150, 600]) setTimeout(() => { if (slot === name && !np) focusBar(name); }, t);
  }

  function focusNav() {
    const nav = candidates().filter((e) => zone(e) === 'nav');
    focus(nav.find((e) => closest(e, '[aria-current=page],.navigation-item--selected')) || nav[0]);
  }

  const current = () => {
    if (slot && !openLayer()) {
      const e = barItems()[slot];
      if (e) { cur = e; return e; }
      slot = null;
    }
    if (!visible(cur)) return null;
    const layer = openLayer();
    return layer && !closest(cur, 'dialog,[role=dialog],[role=menu],amp-contextual-menu,.contextual-menu')
      ? null : cur;
  };

  function pick(from, dir, list) {
    const a = from.getBoundingClientRect();
    const horizontal = dir === 'left' || dir === 'right';
    const ranked = [];
    for (const e of list) {
      if (e === from) continue;
      const b = e.getBoundingClientRect();
      // Cartões rolados para fora da prateleira não contam no movimento vertical.
      if (!horizontal && (b.right <= 0 || b.left >= innerWidth)) continue;
      const dist = {
        left: a.left - b.right, right: b.left - a.right,
        up: a.top - b.bottom, down: b.top - a.bottom,
      }[dir];
      if (dist < -6) continue;
      const cross = horizontal
        ? Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom))
        : Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right));
      if (horizontal && cross > 0) continue;
      const align = horizontal ? Math.abs((a.top + a.bottom - b.top - b.bottom) / 2)
        : Math.abs(a.left - b.left);
      const score = Math.max(0, dist) + cross * 2 + align * 0.1;
      ranked.push([score, e]);
    }
    ranked.sort((x, y) => x[0] - y[0]);
    const hit = ranked.find(([, e]) => visible(e));
    return hit ? hit[1] : null;
  }

  // Seção que contém ao mesmo tempo o título e a lista de cartões.
  function shelfOf(e) {
    for (let p = e.parentElement; p && p.tagName !== 'MAIN'; p = p.parentElement) {
      if (p.querySelector('.title__button') && p.querySelector('.shelf-grid__list-item')) return p;
    }
    return null;
  }

  // Depois de escolher no menu, leva o foco ao conteúdo assim que a página troca.
  let entering = 0;
  function enterContent() {
    clearInterval(entering);
    const before = location.pathname;
    let tries = 0;
    entering = setInterval(() => {
      const ready = document.querySelector('main a[href],main .songs-list-row');
      if (location.pathname !== before && ready && ++tries > 2) { clearInterval(entering); focusDefault(); }
      else if (++tries > 40) clearInterval(entering);
    }, 200);
  }

  function move(dir) {
    lastKey = performance.now();
    clearInterval(entering);
    if (np) return moveNowPlaying(dir);
    const from = current();
    if (slot) return moveBar(dir);
    if (!from) { focusDefault(); return 'focus'; }
    if (from.matches('input[type=range],[role=slider]') && (dir === 'left' || dir === 'right')) {
      from.dispatchEvent(new KeyboardEvent('keydown',
        { key: dir === 'left' ? 'ArrowLeft' : 'ArrowRight', bubbles: true, composed: true }));
      return 'slider';
    }
    const all = candidates();
    if (openLayer()) { focus(pick(from, dir, all)); return 'layer'; }
    const z = zone(from);
    const title = (e) => z === 'main' && e.matches('.title__button') && shelfOf(e);
    // Os títulos das fileiras não param a seta; ficam à direita do último cartão.
    const next = pick(from, dir, all.filter((e) => zone(e) === z && !title(e)));
    if (next) { waiting = 0; focus(next); return 'move'; }
    if (z === 'main' && dir === 'down') {
      // Ainda há fileiras: mostra mais e desce, em vez de cair no mini player.
      const below = moreRows(from);
      if (below) {
        const later = pick(from, dir, candidates().filter((e) => zone(e) === z && !title(e)));
        if (later) { waiting = 0; focus(later); return 'move'; }
        // A fileira existe, mas a página ainda não a montou. Espera um pouco, sem prender o foco.
        waiting = waiting || performance.now();
        if (performance.now() - waiting < 2000) {
          below.scrollIntoView({ block: 'center' });
          return 'wait';
        }
      }
      waiting = 0;
    }
    if (z === 'main' && dir === 'right') {
      // Em lista de músicas não há nada à direita: atalho para a barra. Nas fileiras de cartões
      // não, para quem segura a seta não cair na barra sem querer.
      if (from.matches('.songs-list-row') && focusPlayer()) return 'player';
      const shelf = shelfOf(from);
      const more = shelf && !from.matches('.title__button') && all.find((e) => title(e) === shelf);
      if (more) { focus(more); return 'title'; }
    }
    if (z === 'nav' && dir === 'left') {
      if (openNowPlaying()) return 'playing';
      focusPlayer();
      return 'player';
    }
    // Saídas entre áreas: menu lateral <-> conteúdo <-> barra do player.
    if (z === 'main' && dir === 'left') {
      const nav = all.filter((e) => zone(e) === 'nav');
      focus(nav.find((e) => closest(e, '[aria-current=page],.navigation-item--selected')) || nav[0]);
    } else if (z === 'nav' && dir === 'right') {
      focusMain();
    } else if (dir === 'down' && z !== 'player') {
      focusPlayer();
    } else if (z === 'nav' && dir === 'up') {
      focusPlayer();
    }
    return 'zone';
  }

  function focusMain() {
    const main = candidates().filter((e) => zone(e) === 'main');
    const key = remembered.get(location.pathname);
    focus((key && main.find((e) => keyOf(e) === key)) ||
      main.find((e) => e.getBoundingClientRect().top >= 0) || main[0]);
  }

  const focusPlayer = () => focusBar('toggle');

  /** Atalho de qualquer lugar para a barra. Devolve 'cursor' se já estava nela ou se não há barra. */
  function shortcut() {
    lastKey = performance.now();
    clearInterval(entering);
    if (np) { closeNowPlaying(); focusBar('cover'); return 'player'; }
    if (slot || openLayer()) return 'cursor';
    return focusPlayer() ? 'player' : 'cursor';
  }

  // Devolve {tap:[x,y]} quando é preciso um toque real (abre o teclado da TV).
  function select() {
    lastKey = performance.now();
    if (np) { selectNowPlaying(); return null; }
    const e = current();
    if (!e) { focusDefault(); return null; }
    if (slot) { selectBar(); return null; }
    if (e.matches('input:not([type=range]):not([type=checkbox]),textarea')) {
      return tapAt(e);
    }
    if (zone(e) === 'nav') {
      // Já está na página: OK leva direto ao conteúdo.
      if (e.href && new URL(e.href).pathname === location.pathname) { focusMain(); return null; }
      enterContent();
    }
    if (e.matches('.navigation-item__pin')) return tapAt(e);
    const play = e.matches('.songs-list-row,.track-lockup') && e.querySelector('.play-button');
    (play || e).click();
    return null;
  }

  const tapAt = (e) => {
    const r = e.getBoundingClientRect();
    return { tap: [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight] };
  };

  // O site só preenche este menu com um toque real; clique por script abre vazio.
  function options() {
    if (np) return null;
    const e = current();
    const box = e && closest(e, '.songs-list-row,.track-lockup,' + CARD);
    const trigger = box && deepAll(box, '.contextual-menu__trigger')[0];
    if (!trigger) return null;
    let tries = 0;
    const wait = setInterval(() => {
      if (openLayer() && candidates().length) { clearInterval(wait); focusDefault(); }
      else if (++tries > 40) clearInterval(wait);
    }, 100);
    return tapAt(trigger);
  }

  function back() {
    if (np) { closeNowPlaying(); focusBar('cover'); return 'handled'; }
    // Cobre também o menu que abriu mas ainda está vazio (altura zero).
    if (document.querySelector('amp-contextual-menu')) {
      document.dispatchEvent(new KeyboardEvent('keydown',
        { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
      setTimeout(focusDefault, 300);
      return 'handled';
    }
    const layer = openLayer();
    if (layer) {
      const target = cur && cur.isConnected ? cur : document.body;
      target.dispatchEvent(new KeyboardEvent('keydown',
        { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true, composed: true }));
      setTimeout(() => {
        if (openLayer() === layer) {
          const close = deepAll(layer, '[class*=close]')[0];
          if (close) close.click(); else document.body.click();
        }
      }, 200);
      return 'handled';
    }
    const from = current();
    if (from && zone(from) === 'player') { focusMain(); return 'handled'; }
    const top = /^\/[a-z]{2}\/(home|new|radio|search|browse)?\/?$/.test(location.pathname);
    if (!top) return 'history';
    if (from && zone(from) === 'nav') return 'exit';
    const nav = candidates().filter((e) => zone(e) === 'nav');
    if (!nav.length) return 'exit';
    focus(nav.find((e) => closest(e, '[aria-current=page],.navigation-item--selected')) || nav[0]);
    return 'handled';
  }

  const music = () => {
    try { return window.MusicKit && window.MusicKit.getInstance(); } catch (_) { return null; }
  };

  function media(cmd, arg) {
    const m = music();
    if (!m) return;
    const run = {
      play: () => m.play(), pause: () => m.pause(), stop: () => m.stop(),
      toggle: () => (m.isPlaying ? m.pause() : m.play()),
      next: () => m.skipToNextItem(), previous: () => m.skipToPreviousItem(),
      seek: () => m.seekToTime(arg),
      forward: () => m.seekToTime(Math.min(m.currentPlaybackDuration, m.currentPlaybackTime + 10)),
      rewind: () => m.seekToTime(Math.max(0, m.currentPlaybackTime - 10)),
    }[cmd];
    if (run) Promise.resolve().then(run).catch((e) => console.warn('tv media', cmd, e));
  }

  // ---- Tocando agora -------------------------------------------------------------------

  const ICONS = {
    shuffle: 'M10.6 9.2 5.4 4 4 5.4l5.2 5.2 1.4-1.4zM14.5 4l2 2L4 18.6 5.4 20 18 7.5l2 2V4h-5.5zm.3 9.4-1.4 1.4 3.1 3.1-2 2.1H20v-5.5l-2 2-3.2-3.1z',
    previous: 'M6 6h2v12H6zm3.5 6 8.5 6V6z',
    play: 'M8 5v14l11-7z',
    pause: 'M6 5h4v14H6zm8 0h4v14h-4z',
    next: 'M16 6h2v12h-2zM6 18l8.5-6L6 6z',
    repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
    one: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z',
  };
  const CONTROLS = ['shuffle', 'previous', 'toggle', 'next', 'repeat'];
  let np = null;      // elementos da tela, quando aberta
  let npFocus = 2;    // índice em CONTROLS; -1 é a barra de progresso
  let npKey = 0;      // instante da última tecla
  let seeking = null; // posição pedida enquanto o player não a alcança

  const isVideo = (item) => /video/i.test((item && item.type) || '');
  const clock = (t) => {
    const n = Math.max(0, Math.floor(t));
    const h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(n % 60).padStart(2, '0');
  };

  function openNowPlaying() {
    const m = music();
    if (np || !m || !m.nowPlayingItem || isVideo(m.nowPlayingItem)) return false;
    const root = document.createElement('div');
    root.id = 'tv-np';
    root.innerHTML = '<canvas width="160" height="90"></canvas><div class="shade"></div><div class="left">' +
      '<div class="cover"></div><h1></h1><p class="by"></p><div class="bar"><i></i></div>' +
      '<div class="time"><span></span><span></span></div><div class="ctl">' +
      CONTROLS.map(() => '<b><svg viewBox="0 0 24 24"><path/></svg></b>').join('') +
      '</div></div><div class="lyrics"></div>';
    const q = (sel) => root.querySelector(sel);
    np = {
      root, box: q('.left'), cover: q('.cover'), title: q('h1'), by: q('.by'), canvas: q('canvas'),
      bar: q('.bar'), fill: q('.bar i'), times: root.querySelectorAll('.time span'),
      buttons: root.querySelectorAll('.ctl b'), lyrics: q('.lyrics'), song: null, lines: [], line: -2,
    };
    npFocus = 2;
    npKey = performance.now();
    seeking = null;
    document.body.appendChild(root);
    drawNowPlaying();
    np.clock = setInterval(syncLyrics, 200);
    return true;
  }

  function closeNowPlaying() {
    if (!np) return;
    clearInterval(np.clock);
    clearTimeout(np.timer);
    np.root.remove();
    np = null;
  }

  const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  function drawNowPlaying() {
    const m = music();
    const item = m && m.nowPlayingItem;
    if (!np) return;
    // Entre uma faixa e outra o player fica um instante sem item: espera em vez de fechar.
    if (!item) {
      np.empty = np.empty || performance.now();
      if (performance.now() - np.empty > 8000) closeNowPlaying();
      return;
    }
    np.empty = 0;
    if (isVideo(item)) { closeNowPlaying(); return; }
    const a = item.attributes || {};
    const key = item.id + '|' + (a.name || '');
    if (np.song !== key) {
      np.song = key;
      seeking = null;
      const art = a.artwork || {};
      const url = (art.url || '').replace('{w}', '800').replace('{h}', '800').replace('{f}', 'jpg').replace('{c}', 'bb');
      np.cover.style.backgroundImage = /^(https|blob):/.test(url) ? 'url("' + encodeURI(decodeURI(url)) + '")' : 'none';
      paintBackground(url, art.bgColor);
      set(np.title, a.name || '');
      set(np.by, [a.artistName, a.albumName].filter(Boolean).join(' — '));
      loadLyrics(m, item, key);
    }
    const duration = Number.isFinite(m.currentPlaybackDuration) ? m.currentPlaybackDuration : 0;
    let position = m.currentPlaybackTime || 0;
    if (seeking && (Math.abs(seeking.to - position) < 2 || performance.now() - seeking.at > 4000)) seeking = null;
    if (seeking) position = seeking.to;
    // Rádio ao vivo não tem duração: esconde a barra.
    np.bar.style.visibility = np.times[0].parentElement.style.visibility = duration ? '' : 'hidden';
    if (!duration && npFocus === -1) npFocus = 2;
    np.fill.style.transform = 'scaleX(' + (duration ? Math.min(1, position / duration) : 0) + ')';
    set(np.times[0], clock(position));
    set(np.times[1], '-' + clock(duration - position));

    const icons = {
      shuffle: ICONS.shuffle, previous: ICONS.previous, toggle: m.isPlaying ? ICONS.pause : ICONS.play,
      next: ICONS.next, repeat: m.repeatMode === 1 ? ICONS.one : ICONS.repeat,
    };
    CONTROLS.forEach((name, i) => {
      const b = np.buttons[i];
      const path = b.querySelector('path');
      if (path.getAttribute('d') !== icons[name]) path.setAttribute('d', icons[name]);
      b.toggleAttribute('data-off', (name === 'shuffle' && !m.shuffleMode) || (name === 'repeat' && !m.repeatMode));
      b.toggleAttribute('data-active', (name === 'shuffle' && !!m.shuffleMode) || (name === 'repeat' && !!m.repeatMode));
      b.toggleAttribute('data-on', npFocus === i);
    });
    np.bar.toggleAttribute('data-on', npFocus === -1);

    // Descanso: some com os controles e desloca de leve o conteúdo, para não marcar a tela.
    const idle = m.isPlaying && performance.now() - npKey > 12000;
    np.root.toggleAttribute('data-idle', idle);
    const step = Math.floor(Date.now() / 60000) % 4;
    np.box.style.transform = idle ? 'translate(' + [0, 10, 10, 0][step] + 'px,' + [0, 0, 8, 8][step] + 'px)' : '';
  }

  // Desfoque feito uma única vez, em miniatura; ampliar depois não custa nada à TV.
  function paintBackground(url, color) {
    const canvas = np.canvas, g = canvas.getContext('2d'), song = np.song;
    np.root.style.backgroundColor = /^[0-9a-f]{6}$/i.test(color || '') ? '#' + color : '#3a3a3e';
    g.clearRect(0, 0, 160, 90);
    if (!/^https:/.test(url)) return;
    const img = new Image();
    img.onload = () => {
      if (!np || np.song !== song) return;
      g.filter = 'blur(14px) saturate(1.3)';
      g.drawImage(img, -30, -65, 220, 220);
      g.filter = 'none';
    };
    img.src = url.replace(/\/\d+x\d+/, '/100x100');
  }

  const seconds = (v) => (v ? v.replace('s', '').split(':').reduce((t, x) => t * 60 + parseFloat(x), 0) : NaN);

  function catalogId(item) {
    const pp = (item.attributes && item.attributes.playParams) || {};
    return [pp.catalogId, pp.id, item.id].find((x) => /^\d+$/.test(x || ''));
  }

  // Letra da própria Apple, pela sessão do usuário. A capa só vai para o centro quando se sabe
  // que não há letra; até lá fica onde está, para não ir e voltar a cada troca de música.
  async function loadLyrics(m, item, song) {
    np.lines = [];
    np.line = -2;
    np.lyrics.textContent = '';
    np.lyrics.style.transform = '';
    np.lyrics.removeAttribute('data-plain');
    const id = catalogId(item);
    let doc = null;
    // Uma falha pode ser só da rede: tenta de novo antes de concluir que não há letra.
    for (let i = 0; id && !doc && i < 2; i++) {
      if (i) await new Promise((done) => setTimeout(done, 1500));
      if (!np || np.song !== song) return;
      try {
        const res = await m.api.music('/v1/catalog/' + m.storefrontId + '/songs/' + id + '/lyrics');
        doc = new DOMParser().parseFromString(res.data.data[0].attributes.ttml, 'text/xml');
      } catch (_) { /* sem letra ou sem rede */ }
    }
    if (!np || np.song !== song) return;
    const lines = !doc ? [] : [...doc.getElementsByTagName('p')]
      .map((p) => ({ begin: seconds(p.getAttribute('begin')), end: seconds(p.getAttribute('end')), text: p.textContent.trim() }))
      .filter((l) => l.text);
    np.root.toggleAttribute('data-nolyrics', !lines.length);
    if (!lines.length) return;
    for (const l of lines) {
      l.el = document.createElement('div');
      l.el.textContent = l.text;
      np.lyrics.appendChild(l.el);
    }
    const writers = [...doc.getElementsByTagName('songwriter')].map((w) => w.textContent.trim()).filter(Boolean);
    if (writers.length) {
      const credit = document.createElement('div');
      credit.className = 'credit';
      credit.textContent = 'Composição: ' + writers.join(', ');
      np.lyrics.appendChild(credit);
    }
    np.synced = lines.every((l) => Number.isFinite(l.begin));
    np.lyrics.toggleAttribute('data-plain', !np.synced);
    np.lines = lines;
    syncLyrics();
  }

  // O player informa segundos inteiros; entre um e outro, conta pelo relógio.
  let tick = { t: -1, at: 0 };
  function precise(m) {
    const t = m.currentPlaybackTime || 0;
    if (t !== tick.t) tick = { t, at: performance.now() };
    return t + (m.isPlaying ? Math.min(1, (performance.now() - tick.at) / 1000) : 0);
  }

  function syncLyrics() {
    const m = music();
    if (!np || !m || !np.lines.length) return;
    const now = seeking ? seeking.to : precise(m);
    const middle = innerHeight * 0.4;
    if (!np.synced) {
      const spare = Math.max(0, np.lyrics.offsetHeight - innerHeight * 0.75);
      const y = Math.round(innerHeight * 0.12 - spare * Math.min(1, now / (m.currentPlaybackDuration || 1)));
      np.lyrics.style.transform = 'translateY(' + y + 'px)';
      return;
    }
    let line = -1;
    while (line + 1 < np.lines.length && np.lines[line + 1].begin <= now + 0.15) line++;
    if (line === np.line) return;
    if (np.lines[np.line]) np.lines[np.line].el.removeAttribute('data-on');
    np.line = line;
    const target = np.lines[Math.max(0, line)].el;
    if (line >= 0) target.setAttribute('data-on', '');
    np.lyrics.style.transform = 'translateY(' + Math.round(middle - target.offsetTop) + 'px)';
  }

  function moveNowPlaying(dir) {
    const m = music();
    npKey = performance.now();
    if (dir === 'up' && Number.isFinite(m.currentPlaybackDuration) && m.currentPlaybackDuration) npFocus = -1;
    else if (dir === 'down') { if (npFocus === -1) npFocus = 2; }
    else if (npFocus === -1) {
      const end = Math.max(0, m.currentPlaybackDuration - 1);
      const from = seeking ? seeking.to : m.currentPlaybackTime;
      const to = Math.min(end, Math.max(0, from + (dir === 'right' ? 10 : -10)));
      seeking = { to, at: npKey };
      clearTimeout(np.timer);
      // Junta toques seguidos em um único salto.
      np.timer = setTimeout(() => { if (seeking) media('seek', seeking.to); }, 350);
    } else if (dir === 'left') npFocus = Math.max(0, npFocus - 1);
    else if (dir === 'right') npFocus = Math.min(CONTROLS.length - 1, npFocus + 1);
    drawNowPlaying();
    return 'playing';
  }

  function selectNowPlaying() {
    const m = music();
    npKey = performance.now();
    const name = npFocus === -1 ? 'toggle' : CONTROLS[npFocus];
    if (name === 'shuffle') m.shuffleMode = m.shuffleMode ? 0 : 1;
    else if (name === 'repeat') m.repeatMode = { 0: 2, 2: 1, 1: 0 }[m.repeatMode] || 0;
    else media(name);
    for (const t of [0, 250, 900]) setTimeout(drawNowPlaying, t);
  }

  function state() {
    addStyle();
    forceDark();
    const m = music();
    const login = [...document.querySelectorAll(LOGIN)].some((f) => {
      const r = f.getBoundingClientRect();
      return visible(f) && r.width > 200 && r.height > 200;
    });
    if (login) closeNowPlaying();
    drawNowPlaying();
    if (!login && !np && !current() && document.querySelector('main')) focusDefault();
    const a = (m && m.nowPlayingItem && m.nowPlayingItem.attributes) || {};
    const art = a.artwork && a.artwork.url;
    return {
      login,
      playing: !!(m && m.isPlaying),
      title: a.name || '', artist: a.artistName || '', album: a.albumName || '',
      art: art ? art.replace('{w}', '512').replace('{h}', '512').replace('{f}', 'jpg').replace('{c}', 'bb') : '',
      position: (m && m.currentPlaybackTime) || 0,
      duration: (m && Number.isFinite(m.currentPlaybackDuration) && m.currentPlaybackDuration) || 0,
    };
  }

  window.__tv = { move, select, options, back, media, state, shortcut };
  addStyle();
})();
