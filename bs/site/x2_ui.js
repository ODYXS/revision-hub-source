/* ================= Excel: the emulated window =================
   EMU.mount(host, start, { mode, onZone }) draws an Excel window on a workbook (XLM): the ribbon, the name box and the
   formula bar, the grid with its selection and fill handle, the sheet tabs, menus and small dialogs. In "task" mode the
   commands change the workbook; in "zone" mode the first command clicked is the answer and nothing changes. Labels follow
   the site's language (French Excel: Accueil, SOMME, G for bold). Microsoft's icons are not used: words and simple marks. */
const EMU = (() => {
  const T = {
    en: { title: 'Book1 - Excel', file: 'File', home: 'Home', insert: 'Insert', layout: 'Page Layout', formulas: 'Formulas', data: 'Data', review: 'Review', view: 'View',
      gClip: 'Clipboard', gFont: 'Font', gAlign: 'Alignment', gNum: 'Number', gStyles: 'Styles', gCells: 'Cells', gEdit: 'Editing', gTables: 'Tables', gCharts: 'Charts', gIllu: 'Illustrations',
      gLib: 'Function Library', gNames: 'Defined Names', gAudit: 'Formula Auditing', gSort: 'Sort & Filter', gTools: 'Data Tools', gForecast: 'Forecast', gViews: 'Workbook Views', gShow: 'Show', gZoom: 'Zoom', gWin: 'Window',
      gSetup: 'Page Setup', gFile: 'File', gSpark: 'Sparklines', gProof: 'Proofing', gComments: 'Comments', gProtect: 'Protect',
      paste: 'Paste', cut: 'Cut', copy: 'Copy', painter: 'Format Painter', bold: 'B', italic: 'I', underline: 'U', boldT: 'Bold', italicT: 'Italic', underlineT: 'Underline',
      fontColor: 'Font Color', fill: 'Fill Color', borders: 'Borders', size: 'Font Size', alignLeft: 'Align Left', center: 'Center', alignRight: 'Align Right', wrap: 'Wrap Text', merge: 'Merge & Center',
      nf: 'Number Format', General: 'General', Number: 'Number', Currency: 'Currency', Percentage: 'Percentage', Date: 'Short Date', Text: 'Text', pct: '%', pctT: 'Percent Style', comma: 'Comma Style', decInc: 'Increase Decimal', decDec: 'Decrease Decimal',
      cf: 'Conditional Formatting', asTable: 'Format as Table', cellStyles: 'Cell Styles', insertRow: 'Insert Sheet Rows', deleteRow: 'Delete Sheet Rows', insertCol: 'Insert Sheet Columns', deleteCol: 'Delete Sheet Columns', autofit: 'AutoFit Column Width',
      autosum: 'AutoSum', sortFilter: 'Sort & Filter', sortAZ: 'Sort A to Z', sortZA: 'Sort Z to A', customSort: 'Custom Sort…', filter: 'Filter', removeDup: 'Remove Duplicates', validation: 'Data Validation', textCols: 'Text to Columns', whatIf: 'What-If Analysis', goalSeek: 'Goal Seek…', scenario: 'Scenario Manager…', clear: 'Clear', find: 'Find & Select',
      pivot: 'PivotTable', table: 'Table', colChart: 'Column', barChart: 'Bar', lineChart: 'Line', pieChart: 'Pie', pictures: 'Pictures', shapes: 'Shapes', sparkline: 'Sparklines',
      insertFn: 'Insert Function', recent: 'Recently Used', logical: 'Logical', textFn: 'Text', dateFn: 'Date & Time', lookup: 'Lookup & Reference', math: 'Math & Trig', financial: 'Financial', stat: 'More Functions', nameMgr: 'Name Manager', showFormulas: 'Show Formulas', traceP: 'Trace Precedents',
      freeze: 'Freeze Panes', freezeHere: 'Freeze Panes', freezeTop: 'Freeze Top Row', freezeFirst: 'Freeze First Column', unfreeze: 'Unfreeze Panes', gridlines: 'Gridlines', zoom: 'Zoom', normal: 'Normal', pageBreak: 'Page Break Preview', pageView: 'Page Layout', newWindow: 'New Window',
      margins: 'Margins', orientation: 'Orientation', portrait: 'Portrait', landscape: 'Landscape', paper: 'Size', printArea: 'Print Area', setPrintArea: 'Set Print Area', printTitles: 'Print Titles',
      spelling: 'Spelling', comment: 'New Comment', protect: 'Protect Sheet', protectWb: 'Protect Workbook',
      save: 'Save', saveAs: 'Save As', print: 'Print', export: 'Export', share: 'Share', options: 'Options', info: 'Info', newBook: 'New', open: 'Open', close: 'Close',
      gt: 'Greater Than…', lt: 'Less Than…', between: 'Between…', eq: 'Equal To…', textHas: 'Text that Contains…', dup: 'Duplicate Values…', top: 'Top 10 Items…', bars: 'Data Bars', clearRules: 'Clear Rules',
      good: 'Good', bad: 'Bad', neutral: 'Neutral', titleSt: 'Title', heading1: 'Heading 1', total: 'Total', none: 'No Fill', auto: 'Automatic',
      red: 'Red', blue: 'Blue', green: 'Green', yellow: 'Yellow', orange: 'Orange', black: 'Black', allBorders: 'All Borders', noBorder: 'No Border', outside: 'Outside Borders',
      ok: 'OK', cancel: 'Cancel', format: 'Format cells that are GREATER THAN:', formatLt: 'Format cells that are LESS THAN:', formatEq: 'Format cells that are EQUAL TO:', formatBetween: 'Format cells that are BETWEEN:', and: 'and', formatText: 'Format cells that contain the text:', formatTop: 'Format cells that rank in the TOP:',
      with: 'with', lightRed: 'Light Red Fill with Dark Red Text', yellowFill: 'Yellow Fill with Dark Yellow Text', greenFill: 'Green Fill with Dark Green Text',
      sortBy: 'Sort by', order: 'Order', asc: 'Smallest to Largest / A to Z', desc: 'Largest to Smallest / Z to A', headers: 'My data has headers', where: 'Where is the data for your table?', tableHeaders: 'My table has headers',
      selectAll: '(Select All)', na: 'Not available in this exercise', fnSearch: 'Search for a function:', sheet: 'Sheet', ready: 'Ready', sum: 'Sum', average: 'Average', countL: 'Count' },
    fr: { title: 'Classeur1 - Excel', file: 'Fichier', home: 'Accueil', insert: 'Insertion', layout: 'Mise en page', formulas: 'Formules', data: 'Données', review: 'Révision', view: 'Affichage',
      gClip: 'Presse-papiers', gFont: 'Police', gAlign: 'Alignement', gNum: 'Nombre', gStyles: 'Styles', gCells: 'Cellules', gEdit: 'Édition', gTables: 'Tableaux', gCharts: 'Graphiques', gIllu: 'Illustrations',
      gLib: 'Bibliothèque de fonctions', gNames: 'Noms définis', gAudit: 'Vérification des formules', gSort: 'Trier et filtrer', gTools: 'Outils de données', gForecast: 'Prévision', gViews: 'Modes d\'affichage', gShow: 'Afficher', gZoom: 'Zoom', gWin: 'Fenêtre',
      gSetup: 'Mise en page', gFile: 'Fichier', gSpark: 'Graphiques sparkline', gProof: 'Vérification', gComments: 'Commentaires', gProtect: 'Protéger',
      paste: 'Coller', cut: 'Couper', copy: 'Copier', painter: 'Reproduire la mise en forme', bold: 'G', italic: 'I', underline: 'S', boldT: 'Gras', italicT: 'Italique', underlineT: 'Souligné',
      fontColor: 'Couleur de police', fill: 'Couleur de remplissage', borders: 'Bordures', size: 'Taille de police', alignLeft: 'Aligner à gauche', center: 'Centrer', alignRight: 'Aligner à droite', wrap: 'Renvoyer à la ligne automatiquement', merge: 'Fusionner et centrer',
      nf: 'Format de nombre', General: 'Standard', Number: 'Nombre', Currency: 'Monétaire', Percentage: 'Pourcentage', Date: 'Date courte', Text: 'Texte', pct: '%', pctT: 'Style de pourcentage', comma: 'Séparateur de milliers', decInc: 'Ajouter une décimale', decDec: 'Réduire les décimales',
      cf: 'Mise en forme conditionnelle', asTable: 'Mettre sous forme de tableau', cellStyles: 'Styles de cellules', insertRow: 'Insérer des lignes dans la feuille', deleteRow: 'Supprimer des lignes dans la feuille', insertCol: 'Insérer des colonnes dans la feuille', deleteCol: 'Supprimer des colonnes dans la feuille', autofit: 'Ajuster la largeur de colonne',
      autosum: 'Somme automatique', sortFilter: 'Trier et filtrer', sortAZ: 'Trier de A à Z', sortZA: 'Trier de Z à A', customSort: 'Tri personnalisé…', filter: 'Filtrer', removeDup: 'Supprimer les doublons', validation: 'Validation des données', textCols: 'Convertir', whatIf: 'Analyse de scénarios', goalSeek: 'Valeur cible…', scenario: 'Gestionnaire de scénarios…', clear: 'Effacer', find: 'Rechercher et sélectionner',
      pivot: 'Tableau croisé dynamique', table: 'Tableau', colChart: 'Histogramme', barChart: 'Barres', lineChart: 'Courbes', pieChart: 'Secteurs', pictures: 'Images', shapes: 'Formes', sparkline: 'Graphiques sparkline',
      insertFn: 'Insérer une fonction', recent: 'Récemment utilisées', logical: 'Logique', textFn: 'Texte', dateFn: 'Date et heure', lookup: 'Recherche et référence', math: 'Maths et trigonométrie', financial: 'Financier', stat: 'Plus de fonctions', nameMgr: 'Gestionnaire de noms', showFormulas: 'Afficher les formules', traceP: 'Repérer les antécédents',
      freeze: 'Figer les volets', freezeHere: 'Figer les volets', freezeTop: 'Figer la ligne supérieure', freezeFirst: 'Figer la première colonne', unfreeze: 'Libérer les volets', gridlines: 'Quadrillage', zoom: 'Zoom', normal: 'Normal', pageBreak: 'Aperçu des sauts de page', pageView: 'Mise en page', newWindow: 'Nouvelle fenêtre',
      margins: 'Marges', orientation: 'Orientation', portrait: 'Portrait', landscape: 'Paysage', paper: 'Taille', printArea: 'Zone d\'impression', setPrintArea: 'Définir', printTitles: 'Imprimer les titres',
      spelling: 'Orthographe', comment: 'Nouveau commentaire', protect: 'Protéger la feuille', protectWb: 'Protéger le classeur',
      save: 'Enregistrer', saveAs: 'Enregistrer sous', print: 'Imprimer', export: 'Exporter', share: 'Partager', options: 'Options', info: 'Informations', newBook: 'Nouveau', open: 'Ouvrir', close: 'Fermer',
      gt: 'Supérieur à…', lt: 'Inférieur à…', between: 'Entre…', eq: 'Égal à…', textHas: 'Texte qui contient…', dup: 'Valeurs en double…', top: '10 valeurs les plus élevées…', bars: 'Barres de données', clearRules: 'Effacer les règles',
      good: 'Satisfaisant', bad: 'Insatisfaisant', neutral: 'Neutre', titleSt: 'Titre', heading1: 'Titre 1', total: 'Total', none: 'Aucun remplissage', auto: 'Automatique',
      red: 'Rouge', blue: 'Bleu', green: 'Vert', yellow: 'Jaune', orange: 'Orange', black: 'Noir', allBorders: 'Toutes les bordures', noBorder: 'Aucune bordure', outside: 'Bordures extérieures',
      ok: 'OK', cancel: 'Annuler', format: 'Appliquer une mise en forme aux cellules qui sont SUPÉRIEURES À :', formatLt: 'Appliquer une mise en forme aux cellules qui sont INFÉRIEURES À :', formatEq: 'Appliquer une mise en forme aux cellules qui sont ÉGALES À :', formatBetween: 'Appliquer une mise en forme aux cellules qui sont COMPRISES ENTRE :', and: 'et', formatText: 'Appliquer une mise en forme aux cellules contenant le texte :', formatTop: 'Appliquer une mise en forme aux cellules classées parmi les PREMIÈRES :',
      with: 'avec', lightRed: 'Remplissage rouge clair avec texte rouge foncé', yellowFill: 'Remplissage jaune avec texte jaune foncé', greenFill: 'Remplissage vert avec texte vert foncé',
      sortBy: 'Trier par', order: 'Ordre', asc: 'Du plus petit au plus grand / De A à Z', desc: 'Du plus grand au plus petit / De Z à A', headers: 'Mes données ont des en-têtes', where: 'Où se trouvent les données de votre tableau ?', tableHeaders: 'Mon tableau comporte des en-têtes',
      selectAll: '(Sélectionner tout)', na: 'Indisponible dans cet exercice', fnSearch: 'Rechercher une fonction :', sheet: 'Feuil', ready: 'Prêt', sum: 'Somme', average: 'Moyenne', countL: 'Nb' },
  };
  const COLORS = { red: '#c00000', blue: '#1f4e9c', green: '#2e7d32', orange: '#e36c09', black: '#000000' };
  const FILLS = { yellow: '#ffff00', green: '#c6efce', blue: '#ddebf7', orange: '#fce4d6' };
  const STYLES = { good: ['#c6efce', '#006100'], bad: ['#ffc7ce', '#9c0006'], neutral: ['#ffeb9c', '#9c5700'], titleSt: [null, '#1f3864', 1.5], heading1: [null, '#1f3864', 1.15], total: [null, null] };
  const CF_STYLE = { red: ['#ffc7ce', '#9c0006'], yellow: ['#ffeb9c', '#9c5700'], green: ['#c6efce', '#006100'] };
  const FN_GROUPS = { recent: ['SUM', 'AVERAGE', 'IF', 'COUNT', 'MAX', 'MIN', 'VLOOKUP'], math: ['SUM', 'SUMIF', 'SUMIFS', 'SUMPRODUCT', 'ROUND', 'INT', 'ABS'], logical: ['IF', 'AND', 'OR', 'NOT', 'IFERROR'],
    textFn: ['CONCAT', 'LEFT', 'RIGHT', 'MID', 'LEN', 'UPPER', 'LOWER'], dateFn: ['TODAY', 'DATE', 'YEAR', 'MONTH', 'DAY'], lookup: ['VLOOKUP', 'HLOOKUP', 'INDEX', 'MATCH'], financial: ['PMT'],
    stat: ['AVERAGE', 'AVERAGEIF', 'COUNT', 'COUNTA', 'COUNTIF', 'COUNTIFS', 'MAX', 'MIN'] };
  // every command, by ribbon tab and group: [id, kind] where kind is 'btn', 'big' (large button) or a menu of ids
  const RIBBON = {
    file: [['gFile', [['save'], ['saveAs'], ['print'], ['export'], ['share'], ['options']]]],
    home: [['gClip', [['paste', 'big'], ['cut'], ['copy'], ['painter']]],
      ['gFont', [['size', 'size'], ['bold', 'b'], ['italic', 'b'], ['underline', 'b'], ['borders', ['allBorders', 'outside', 'noBorder']], ['fill', ['yellow', 'green', 'blue', 'orange', 'none'], 'fill'], ['fontColor', ['red', 'blue', 'green', 'orange', 'black', 'auto'], 'color']]],
      ['gAlign', [['alignLeft'], ['center'], ['alignRight'], ['wrap'], ['merge']]],
      ['gNum', [['nf', 'nf'], ['pct', 'b'], ['comma'], ['decInc'], ['decDec']]],
      ['gStyles', [['cf', ['gt', 'lt', 'between', 'eq', 'textHas', 'dup', 'top', 'bars', 'clearRules']], ['asTable'], ['cellStyles', ['good', 'bad', 'neutral', 'titleSt', 'heading1', 'total']]]],
      ['gCells', [['insertRow'], ['deleteRow'], ['insertCol'], ['deleteCol'], ['autofit']]],
      ['gEdit', [['autosum', 'big'], ['sortFilter', ['sortAZ', 'sortZA', 'customSort', 'filter']], ['clear'], ['find']]]],
    insert: [['gTables', [['pivot', 'big'], ['table', 'big']]], ['gIllu', [['pictures'], ['shapes']]], ['gCharts', [['colChart', 'big'], ['barChart'], ['lineChart'], ['pieChart']]], ['gSpark', [['sparkline']]]],
    layout: [['gSetup', [['margins'], ['orientation', ['portrait', 'landscape']], ['paper'], ['printArea', ['setPrintArea']], ['printTitles']]]],
    formulas: [['gLib', [['insertFn', 'big'], ['autosum'], ['recent', 'fns'], ['financial', 'fns'], ['logical', 'fns'], ['textFn', 'fns'], ['dateFn', 'fns'], ['lookup', 'fns'], ['math', 'fns'], ['stat', 'fns']]], ['gNames', [['nameMgr']]], ['gAudit', [['traceP'], ['showFormulas']]]],
    data: [['gSort', [['sortAZ'], ['sortZA'], ['customSort', 'big'], ['filter', 'big']]], ['gTools', [['textCols'], ['removeDup'], ['validation']]], ['gForecast', [['whatIf', ['goalSeek', 'scenario']]]]],
    review: [['gProof', [['spelling']]], ['gComments', [['comment']]], ['gProtect', [['protect'], ['protectWb']]]],
    view: [['gViews', [['normal'], ['pageBreak'], ['pageView']]], ['gShow', [['gridlines', 'check']]], ['gZoom', [['zoom', 'zoom']]], ['gWin', [['newWindow'], ['freeze', ['freezeHere', 'freezeTop', 'freezeFirst', 'unfreeze']]]]],
  };
  const TABS = ['file', 'home', 'insert', 'layout', 'formulas', 'data', 'review', 'view'];
  // the commands a click can give as an answer: a button, or an item of a menu (opening a menu is not an answer)
  const COMMANDS = new Set(); for (const t of TABS) for (const [, items] of RIBBON[t]) for (const [id, kind] of items) { if (Array.isArray(kind)) kind.forEach(k => COMMANDS.add(id + ':' + k)); else if (kind === 'fns') FN_GROUPS[id].forEach(n => COMMANDS.add('fn:' + n)); else COMMANDS.add(id); }
  ['General', 'Number', 'Currency', 'Percentage', 'Date', 'Text'].forEach(n => COMMANDS.add('nf:' + n));

  const el = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    if (props) for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
    return e;
  };

  function mount(host, start, opts = {}) {
    const lang = document.documentElement.lang === 'fr' ? 'fr' : 'en', L = k => T[lang][k] ?? T.en[k] ?? k;
    const zone = opts.mode === 'zone';
    let wb = XLM.book(start), tab = 'home', sel = { a: { r: 0, c: 0 }, b: { r: 0, c: 0 } }, edit = null, showF = false, menu = null, dialog = null, clip = null, toastT = 0, dragging = null;
    if (start.select) { const g = XLM.parseRange(start.select); sel = { a: { r: g.r1, c: g.c1 }, b: { r: g.r2, c: g.c2 } }; }
    const undo = [];
    const sh = () => XLM.cur(wb);
    const snap = () => undo.push(JSON.stringify({ sheets: wb.sheets, active: wb.active }, (k, v) => k === 't' ? undefined : v));
    const run = (name, ...args) => { snap(); if (undo.length > 60) undo.shift(); XLM.op(wb, name, ...args); draw(); };
    const G = () => ({ r1: Math.min(sel.a.r, sel.b.r), c1: Math.min(sel.a.c, sel.b.c), r2: Math.max(sel.a.r, sel.b.r), c2: Math.max(sel.a.c, sel.b.c) });
    const selName = () => XLM.rangeName(G());
    const act = () => XLM.refName(sel.a.r, sel.a.c);
    const filled = (r, c) => { const x = sh().cells[XLM.refName(r, c)]; return !!x && (x.f != null || x.v !== ''); };
    function region() {   // the block of filled cells around the active cell (what Sort, Filter, Table and charts take)
      const g = G(); if (g.r1 !== g.r2 || g.c1 !== g.c2) return g;
      let r1 = sel.a.r, r2 = sel.a.r, c1 = sel.a.c, c2 = sel.a.c, grow = true;
      while (grow) { grow = false;
        if (r1 > 0) for (let c = c1; c <= c2; c++) if (filled(r1 - 1, c)) { r1--; grow = true; break; }
        if (r2 < sh().rows - 1) for (let c = c1; c <= c2; c++) if (filled(r2 + 1, c)) { r2++; grow = true; break; }
        if (c1 > 0) for (let r = r1; r <= r2; r++) if (filled(r, c1 - 1)) { c1--; grow = true; break; }
        if (c2 < sh().cols - 1) for (let r = r1; r <= r2; r++) if (filled(r, c2 + 1)) { c2++; grow = true; break; } }
      return { r1, c1, r2, c2 };
    }
    const hasHeader = g => { for (let c = g.c1; c <= g.c2; c++) { const top = XLM.value(wb, XLM.refName(g.r1, c)), below = XLM.value(wb, XLM.refName(g.r1 + 1, c)); if (typeof top === 'string' && top && typeof below === 'number') return true; } return g.r2 > g.r1 && [...Array(g.c2 - g.c1 + 1)].every((_, k) => typeof XLM.value(wb, XLM.refName(g.r1, g.c1 + k)) === 'string'); };

    /* ---------- the window ---------- */
    const root = el('div', { class: 'xl' + (zone ? ' zone' : ''), 'data-noi18n': '', lang, role: 'application', 'aria-label': 'Excel' });
    const tabsBar = el('div', { class: 'xl-tabs', role: 'tablist' }), ribbon = el('div', { class: 'xl-ribbon' });
    const nameBox = el('input', { class: 'xl-name', 'aria-label': 'Name Box', spellcheck: 'false' });
    const fbar = el('input', { class: 'xl-fx', 'aria-label': 'Formula Bar', spellcheck: 'false', autocomplete: 'off' });
    const gridWrap = el('div', { class: 'xl-gridwrap', tabindex: '0', 'aria-label': 'Sheet' });
    const sheetsBar = el('div', { class: 'xl-sheets' }), status = el('div', { class: 'xl-status' });
    const pop = el('div', { class: 'xl-pop', hidden: true }), toast = el('div', { class: 'xl-toast', role: 'status' });
    root.append(el('div', { class: 'xl-title' }, el('span', { class: 'xl-mark', 'aria-hidden': 'true' }), L('title')), tabsBar, ribbon,
      el('div', { class: 'xl-fbar' }, nameBox, el('span', { class: 'xl-fxl', 'aria-hidden': 'true' }, 'fx'), fbar), gridWrap, sheetsBar, status, pop, toast);
    host.append(root);
    const say = m => { toast.textContent = m; toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 1600); };

    /* ---------- the ribbon ---------- */
    function drawTabs() {
      tabsBar.replaceChildren(...TABS.map(t => el('button', { type: 'button', role: 'tab', class: 'xl-tab' + (t === 'file' ? ' file' : ''), 'aria-selected': String(t === tab), 'data-tab': t,
        onclick: () => { tab = t; closePop(); drawTabs(); drawRibbon(); } }, L(t))));
    }
    function drawRibbon() {
      ribbon.replaceChildren(...RIBBON[tab].map(([g, items]) => el('div', { class: 'xl-group' },
        el('div', { class: 'xl-gitems' }, items.map(([id, kind, extra]) => control(id, kind, extra))), el('div', { class: 'xl-glabel' }, L(g)))));
    }
    function control(id, kind) {
      const f = sh().fmt[act()] || {};
      if (kind === 'nf') { const s = el('select', { class: 'xl-sel', 'aria-label': L('nf'), 'data-cmd': 'nf', onchange: e => cmd('nf:' + e.target.value) }, ['General', 'Number', 'Currency', 'Percentage', 'Date', 'Text'].map(n => el('option', { value: n, selected: (f.nf || 'General') === n }, L(n)))); return s; }
      if (kind === 'size') return el('select', { class: 'xl-sel small', 'aria-label': L('size'), 'data-cmd': 'size', onchange: e => cmd('size:' + e.target.value) }, [9, 10, 11, 12, 14, 16, 18, 20].map(n => el('option', { value: n, selected: (f.size || 11) === n }, n)));
      if (kind === 'zoom') return el('select', { class: 'xl-sel small', 'aria-label': L('zoom'), 'data-cmd': 'zoom', onchange: e => cmd('zoom:' + e.target.value) }, [75, 100, 125, 150].map(n => el('option', { value: n, selected: (sh().zoom || 100) === n }, n + ' %')));
      if (kind === 'check') return el('label', { class: 'xl-check', 'data-cmd': id }, el('input', { type: 'checkbox', checked: sh().grid !== false, onchange: () => cmd(id) }), L(id));
      const on = (id === 'bold' && f.b) || (id === 'italic' && f.i) || (id === 'underline' && f.u) || (id === 'wrap' && f.wrap) || (id === 'alignLeft' && f.align === 'left') || (id === 'center' && f.align === 'center') || (id === 'alignRight' && f.align === 'right') || (id === 'showFormulas' && showF) || (id === 'filter' && !!sh().filter);
      const label = kind === 'b' ? el('b', { class: 'xl-glyph ' + id }, L(id)) : L(id);
      const b = el('button', { type: 'button', class: 'xl-cmd' + (kind === 'big' ? ' big' : '') + (on ? ' on' : '') + (Array.isArray(kind) || kind === 'fns' ? ' menu' : ''), 'data-cmd': id,
        title: kind === 'b' ? L(id + 'T') : null, 'aria-pressed': kind === 'b' || ['wrap', 'alignLeft', 'center', 'alignRight', 'showFormulas', 'filter'].includes(id) ? String(!!on) : null,
        onclick: e => Array.isArray(kind) || kind === 'fns' ? openMenu(e.currentTarget, id, kind === 'fns' ? FN_GROUPS[id].map(n => 'fn:' + n) : kind) : cmd(id) }, label);
      if (id === 'fill' || id === 'fontColor') b.style.setProperty('--sw', (id === 'fill' ? f.fill : f.color) || 'transparent');
      return b;
    }
    function openMenu(anchor, id, items) {
      if (menu === id) { closePop(); return; }
      menu = id; pop.hidden = false; pop.className = 'xl-pop menu';
      pop.replaceChildren(...items.map(k => el('button', { type: 'button', class: 'xl-mi', 'data-cmd': id + ':' + k, onclick: () => { closePop(); cmd(k.startsWith('fn:') ? k : id + ':' + k); } },
        k.startsWith('fn:') ? XLM.local(k.slice(3), lang) : L(k))));
      place(anchor);
    }
    function place(anchor) { const a = anchor.getBoundingClientRect(), r = root.getBoundingClientRect(); pop.style.transform = ''; pop.style.left = Math.max(4, Math.min(a.left - r.left, r.width - 250)) + 'px'; pop.style.top = (a.bottom - r.top + 4) + 'px'; }
    const closePop = () => { menu = null; dialog = null; pop.hidden = true; pop.replaceChildren(); };

    /* ---------- commands ---------- */
    function cmd(id) {
      if (zone) { flash(id); opts.onZone && opts.onZone(id); return; }
      if (edit != null && !id.startsWith('fn:') && id !== 'insertFn') commit();
      const [base, arg] = id.split(':'); const g = selName(), f = sh().fmt[act()] || {};
      const toggle = p => run('fmt', g, { [p]: !f[p] });
      switch (base) {
        case 'bold': return toggle('b'); case 'italic': return toggle('i'); case 'underline': return toggle('u'); case 'wrap': return toggle('wrap');
        case 'alignLeft': return run('fmt', g, { align: f.align === 'left' ? null : 'left' }); case 'center': return run('fmt', g, { align: f.align === 'center' ? null : 'center' }); case 'alignRight': return run('fmt', g, { align: f.align === 'right' ? null : 'right' });
        case 'merge': return XLM.rangeName(G()).includes(':') ? (sh().merges.includes(g) ? run('unmerge', g) : run('merge', g)) : null;
        case 'size': return run('fmt', g, { size: +arg });
        case 'fill': return run('fmt', g, { fill: arg === 'none' ? null : FILLS[arg] });
        case 'fontColor': return run('fmt', g, { color: arg === 'auto' ? null : COLORS[arg] });
        case 'borders': return run('fmt', g, { border: arg === 'noBorder' ? null : arg === 'outside' ? 'outside' : 'all' });
        case 'nf': return run('fmt', g, { nf: arg === 'General' ? null : arg, dec: null });
        case 'pct': return run('fmt', g, { nf: 'Percentage', dec: 0 });
        case 'comma': return run('fmt', g, { nf: 'Number', dec: 2 });
        case 'decInc': return run('dec', g, 1); case 'decDec': return run('dec', g, -1);
        case 'cellStyles': return run('fmt', g, { style: arg });
        case 'insertRow': return run('insertRow', sel.a.r); case 'deleteRow': return run('deleteRow', sel.a.r);
        case 'insertCol': return run('insertCol', sel.a.c); case 'deleteCol': return run('deleteCol', sel.a.c);
        case 'autofit': { const g2 = G(); for (let c = g2.c1; c <= g2.c2; c++) { let w = 64; for (let r = 0; r < sh().rows; r++) w = Math.max(w, 8 * String(XLM.display(wb, XLM.refName(r, c), lang)).length + 16); run('width', XLM.colName(c), Math.min(w, 320)); } return; }
        case 'autosum': return autosum();
        case 'sortAZ': case 'sortZA': { const r = region(); return run('sort', XLM.rangeName(r), sel.a.c, base === 'sortAZ' ? 'asc' : 'desc', hasHeader(r)); }
        case 'sortFilter': return arg && cmd(arg);
        case 'customSort': return sortDialog();
        case 'filter': { const r = region(); return run('filter', XLM.rangeName(r)); }
        case 'removeDup': return run('dedupe', XLM.rangeName(region()));
        case 'table': case 'asTable': return tableDialog();
        case 'colChart': case 'barChart': case 'lineChart': case 'pieChart': return run('chart', base.replace('Chart', ''), XLM.rangeName(region()));
        case 'freeze': return arg === 'freezeTop' ? run('freeze', 1, 0) : arg === 'freezeFirst' ? run('freeze', 0, 1) : arg === 'unfreeze' ? run('freeze', 0, 0) : run('freeze', sel.a.r, sel.a.c);
        case 'gridlines': return run('grid', !(sh().grid !== false));
        case 'zoom': return run('zoom', +arg);
        case 'orientation': return run('orient', arg);
        case 'printArea': return run('printArea', g);
        case 'showFormulas': showF = !showF; return draw();
        case 'cf': return arg === 'bars' ? run('cf', g, { kind: 'bars' }) : arg === 'clearRules' ? (snap(), sh().cf = sh().cf.filter(x => x.range !== g), draw()) : cfDialog(arg);
        case 'copy': case 'cut': clip = { range: g, cut: base === 'cut' }; return draw();
        case 'paste': if (clip) { run('paste', clip.range, act(), clip.cut); if (clip.cut) clip = null; } return;
        case 'insertFn': return fnDialog();
        case 'fn': return startEdit((edit && edit.length > 1 ? edit : '=') + XLM.local(arg, lang) + '(', true);
        default: say(L('na'));
      }
    }
    function flash(id) { const b = root.querySelector(`[data-cmd="${CSS.escape(id.split(':')[0])}"]`); if (b) { b.classList.remove('picked'); void b.offsetWidth; b.classList.add('picked'); } }
    function autosum() {   // =SUM( the numbers above, or on the left ) in the active cell, being edited
      const r = sel.a.r, c = sel.a.c, num = (rr, cc) => typeof XLM.value(wb, XLM.refName(rr, cc)) === 'number';
      let r1 = r; while (r1 > 0 && num(r1 - 1, c)) r1--;
      let rng = r1 < r ? XLM.refName(r1, c) + ':' + XLM.refName(r - 1, c) : null;
      if (!rng) { let c1 = c; while (c1 > 0 && num(r, c1 - 1)) c1--; if (c1 < c) rng = XLM.refName(r, c1) + ':' + XLM.refName(r, c - 1); }
      startEdit('=' + XLM.local('SUM', lang) + '(' + (rng || '') + ')', true);
    }

    /* ---------- small dialogs ---------- */
    function dlg(title, body, onOk) {
      dialog = true; menu = null; pop.hidden = false; pop.className = 'xl-pop dlg';
      const okB = el('button', { type: 'button', class: 'xl-btn main', onclick: () => { if (onOk() !== false) closePop(); } }, L('ok'));
      pop.replaceChildren(el('div', { class: 'xl-dlg-t' }, title), body, el('div', { class: 'xl-dlg-b' }, okB, el('button', { type: 'button', class: 'xl-btn', onclick: closePop }, L('cancel'))));
      pop.style.left = '50%'; pop.style.top = '96px'; pop.style.transform = 'translateX(-50%)';
      const first = pop.querySelector('input,select'); if (first) first.focus();
      pop.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); okB.click(); } if (e.key === 'Escape') closePop(); };
    }
    function cfDialog(kind) {
      const g = selName(); const v1 = el('input', { class: 'xl-in', 'aria-label': 'value' }), v2 = el('input', { class: 'xl-in', 'aria-label': 'value 2' });
      const st = el('select', { class: 'xl-sel', 'aria-label': L('with') }, ['red', 'yellow', 'green'].map(k => el('option', { value: k }, L({ red: 'lightRed', yellow: 'yellowFill', green: 'greenFill' }[k]))));
      const label = { gt: 'format', lt: 'formatLt', eq: 'formatEq', between: 'formatBetween', textHas: 'formatText', top: 'formatTop' }[kind];
      if (kind === 'dup') return run('cf', g, { kind: 'dup', style: 'red' });
      if (kind === 'top') v1.value = '10';
      dlg(L(kind).replace('…', ''), el('div', { class: 'xl-dlg-c' }, el('label', null, L(label)), el('div', { class: 'xl-row' }, v1, kind === 'between' ? [L('and'), v2] : null), el('div', { class: 'xl-row' }, L('with'), st)), () => {
        const num = s => { const n = Number(String(s).replace(',', '.')); return isNaN(n) ? s : n; };
        if (v1.value === '') return false;
        run('cf', g, { kind: kind === 'textHas' ? 'text' : kind, v: num(v1.value), v2: kind === 'between' ? num(v2.value) : undefined, style: st.value });
      });
    }
    function sortDialog() {
      const r = region(), head = hasHeader(r);
      const by = el('select', { class: 'xl-sel', 'aria-label': L('sortBy') }, [...Array(r.c2 - r.c1 + 1)].map((_, k) => { const c = r.c1 + k; return el('option', { value: c, selected: c === sel.a.c }, head ? String(XLM.display(wb, XLM.refName(r.r1, c), lang)) : (lang === 'fr' ? 'Colonne ' : 'Column ') + XLM.colName(c)); }));
      const ord = el('select', { class: 'xl-sel', 'aria-label': L('order') }, el('option', { value: 'asc' }, L('asc')), el('option', { value: 'desc' }, L('desc')));
      const hd = el('input', { type: 'checkbox', checked: head });
      dlg(L('customSort').replace('…', ''), el('div', { class: 'xl-dlg-c' }, el('label', { class: 'xl-row' }, hd, L('headers')), el('div', { class: 'xl-row' }, L('sortBy'), by), el('div', { class: 'xl-row' }, L('order'), ord)),
        () => run('sort', XLM.rangeName(r), +by.value, ord.value, hd.checked));
    }
    function tableDialog() {
      const r = region(); const inp = el('input', { class: 'xl-in wide', value: '=' + XLM.rangeName(r).replace(/([A-Z]+)(\d+)/g, '$$$1$$$2'), 'aria-label': L('where') }); const hd = el('input', { type: 'checkbox', checked: hasHeader(r) });
      dlg(L('table'), el('div', { class: 'xl-dlg-c' }, el('label', null, L('where')), inp, el('label', { class: 'xl-row' }, hd, L('tableHeaders'))), () => { const g = XLM.parseRange(inp.value.replace(/[=$]/g, '')); if (!g) return false; run('table', XLM.rangeName(g)); });
    }
    function fnDialog() {
      const list = el('div', { class: 'xl-fnlist' }), q = el('input', { class: 'xl-in wide', 'aria-label': L('fnSearch') });
      const names = [...new Set(Object.values(FN_GROUPS).flat())].sort();
      const fill = () => list.replaceChildren(...names.filter(n => XLM.local(n, lang).includes(q.value.toUpperCase().trim())).map(n => el('button', { type: 'button', class: 'xl-mi', onclick: () => { closePop(); cmd('fn:' + n); } }, XLM.local(n, lang))));
      q.oninput = fill; fill();
      dlg(L('insertFn'), el('div', { class: 'xl-dlg-c' }, el('label', null, L('fnSearch')), q, list), () => { const b = list.querySelector('button'); if (b) b.click(); return false; });
    }
    function filterMenu(c, anchor) {
      const f = sh().filter, g = XLM.parseRange(f.range); const vals = [...new Set([...Array(g.r2 - g.r1)].map((_, k) => String(XLM.value(wb, XLM.refName(g.r1 + 1 + k, c)))))].sort();
      const now = f.show[c]; const boxes = vals.map(v => el('label', { class: 'xl-row' }, el('input', { type: 'checkbox', value: v, checked: !now || now.includes(v) }), v === '' ? lang === 'fr' ? '(Vides)' : '(Blanks)' : v));
      const all = el('input', { type: 'checkbox', checked: !now, onchange: e => boxes.forEach(b => b.firstChild.checked = e.target.checked) });
      dlg(XLM.display(wb, XLM.refName(g.r1, c), lang), el('div', { class: 'xl-dlg-c list' }, el('label', { class: 'xl-row' }, all, L('selectAll')), boxes), () => {
        const keep = boxes.filter(b => b.firstChild.checked).map(b => b.firstChild.value); run('filterSet', c, keep.length === vals.length ? null : keep);
      });
      if (anchor) place(anchor);
    }

    /* ---------- editing a cell ---------- */
    let editor = null;
    function startEdit(text, keepText) {
      closePop(); edit = text; drawGrid(); fbar.value = edit;
      editor = gridWrap.querySelector('.xl-editor'); if (editor) { editor.value = edit; editor.focus(); editor.setSelectionRange(edit.length, edit.length); }
    }
    function commit(move) {
      if (edit == null) return; const v = edit; edit = null; snap(); XLM.op(wb, 'set', act(), v, lang);
      if (move) { sel.a.r = Math.max(0, Math.min(sh().rows - 1, sel.a.r + move[0])); sel.a.c = Math.max(0, Math.min(sh().cols - 1, sel.a.c + move[1])); sel.b = { ...sel.a }; }
      draw(); gridWrap.focus({ preventScroll: true });
    }
    const cancel = () => { edit = null; draw(); gridWrap.focus({ preventScroll: true }); };
    const pointing = () => edit != null && edit[0] === '=' && /[=(,;+\-*/^&<>:]$/.test(edit);   // a click now adds a reference
    function cycleRef(input) {   // F4: A1 → $A$1 → A$1 → $A1 → A1, on the reference at the caret
      const s = input.value, p = input.selectionStart; const re = /\$?[A-Z]{1,3}\$?\d+/gi; let m;
      while ((m = re.exec(s))) if (p >= m.index && p <= m.index + m[0].length) {
        const t = m[0], col = t.replace(/[$\d]/g, ''), row = t.replace(/[^\d]/g, ''), ac = t[0] === '$', ar = /\$\d/.test(t);
        const nx = !ac && !ar ? `$${col}$${row}` : ac && ar ? `${col}$${row}` : !ac && ar ? `$${col}${row}` : `${col}${row}`;
        input.value = s.slice(0, m.index) + nx + s.slice(m.index + t.length); input.setSelectionRange(m.index + nx.length, m.index + nx.length); return input.value;
      }
      return s;
    }

    /* ---------- the grid ---------- */
    const W = c => sh().widths[XLM.colName(c)] || 72, RH = 24, HW = 40;
    function cfHit(rule, v, ref) {
      if (rule.kind === 'bars') return null;
      if (rule.kind === 'dup') { const g = XLM.parseRange(rule.range); let n = 0; XLM.eachCell(g, (r, c, rf) => { if (String(XLM.value(wb, rf)) === String(v) && v !== '') n++; }); return n > 1; }
      if (rule.kind === 'text') return String(v).toLowerCase().includes(String(rule.v).toLowerCase());
      if (rule.kind === 'top') { const g = XLM.parseRange(rule.range); const all = []; XLM.eachCell(g, (r, c, rf) => { const x = XLM.value(wb, rf); if (typeof x === 'number') all.push(x); }); all.sort((a, b) => b - a); return typeof v === 'number' && v >= (all[Math.min(all.length, +rule.v || 10) - 1] ?? Infinity); }
      if (typeof v !== 'number') return false;
      return rule.kind === 'gt' ? v > rule.v : rule.kind === 'lt' ? v < rule.v : rule.kind === 'eq' ? v === rule.v : rule.kind === 'between' ? v >= Math.min(rule.v, rule.v2) && v <= Math.max(rule.v, rule.v2) : false;
    }
    function drawGrid() {
      const s = sh(), g = G(), fz = s.freeze || { r: 0, c: 0 }, hidden = new Set(s.hidden), covered = new Map(), tables = s.tables.map(t => XLM.parseRange(t.range));
      for (const m of s.merges) { const q = XLM.parseRange(m); XLM.eachCell(q, (r, c) => { covered.set(r + ',' + c, r === q.r1 && c === q.c1 ? q : 'x'); }); }
      const filt = s.filter && XLM.parseRange(s.filter.range);
      const left = c => HW + [...Array(c)].reduce((a, _, k) => a + W(k), 0);
      const t = el('table', { class: 'xl-grid' + (s.grid === false ? ' nogrid' : ''), style: `--z:${(s.zoom || 100) / 100}` });
      const cg = el('colgroup', null, el('col', { style: `width:${HW}px` }), [...Array(s.cols)].map((_, c) => el('col', { style: `width:${W(c)}px` })));
      const head = el('tr', null, el('th', { class: 'xl-corner', onclick: () => { sel = { a: { r: 0, c: 0 }, b: { r: s.rows - 1, c: s.cols - 1 } }; draw(); } }),
        [...Array(s.cols)].map((_, c) => el('th', { class: 'xl-ch' + (c >= g.c1 && c <= g.c2 ? ' hl' : '') + (c < fz.c ? ' fz' : ''), 'data-c': c, style: c < fz.c ? `left:${left(c)}px` : null }, XLM.colName(c))));
      const body = [];
      for (let r = 0; r < s.rows; r++) {
        if (hidden.has(r)) continue;
        const tr = el('tr', { class: r < fz.r ? 'fzr' : null, style: r < fz.r ? `--top:${RH * (r + 1)}px` : null }, el('th', { class: 'xl-rh' + (r >= g.r1 && r <= g.r2 ? ' hl' : '') + (filt && r > filt.r1 && r <= filt.r2 && s.hidden.length ? ' filtered' : ''), 'data-r': r }, r + 1));
        for (let c = 0; c < s.cols; c++) {
          const cv = covered.get(r + ',' + c); if (cv === 'x') continue;
          const ref = XLM.refName(r, c), f = s.fmt[ref] || {}, v = XLM.value(wb, ref);
          let text = showF && s.cells[ref] && s.cells[ref].f != null ? XLM.formulaText(wb, ref, lang) : XLM.display(wb, ref, lang);
          if (edit != null && r === sel.a.r && c === sel.a.c) text = '';
          const cls = ['xl-c']; const st = [];
          if (typeof v === 'number' && !showF) cls.push('num'); if (XLM.isErr(v)) cls.push('err');
          if (f.b) cls.push('b'); if (f.i) cls.push('i'); if (f.u) cls.push('u'); if (f.wrap) cls.push('wrap'); if (f.align) cls.push('al-' + f.align);
          if (f.border) cls.push('bd-' + f.border);
          const sty = f.style && STYLES[f.style]; if (sty) { if (sty[0]) st.push(`background:${sty[0]}`); if (sty[1]) st.push(`color:${sty[1]}`); if (sty[2]) st.push(`font-size:${sty[2]}em`); if (f.style === 'total') cls.push('total'); if (f.style === 'titleSt' || f.style === 'heading1') cls.push('b'); }
          if (f.fill) st.push(`background:${f.fill}`); if (f.color) st.push(`color:${f.color}`); if (f.size && f.size !== 11) st.push(`font-size:${f.size / 11}em`);
          const ti = tables.findIndex(q => r >= q.r1 && r <= q.r2 && c >= q.c1 && c <= q.c2); if (ti >= 0) { const q = tables[ti]; cls.push(r === q.r1 ? 'tb-h' : (r - q.r1) % 2 ? 'tb-a' : 'tb-b'); }
          for (const rule of s.cf) { const q = XLM.parseRange(rule.range); if (r < q.r1 || r > q.r2 || c < q.c1 || c > q.c2) continue;
            if (rule.kind === 'bars' && typeof v === 'number') { let mx = 0; XLM.eachCell(q, (rr, cc, rf) => { const x = XLM.value(wb, rf); if (typeof x === 'number') mx = Math.max(mx, x); }); st.push(`background-image:linear-gradient(90deg,#9cc3e6 ${Math.round(100 * Math.max(0, v) / (mx || 1))}%,transparent 0)`); }
            else if (cfHit(rule, v, ref)) { const [bg, fg] = CF_STYLE[rule.style] || CF_STYLE.red; st.push(`background:${bg}`, `color:${fg}`); } }
          if (c < fz.c) { cls.push('fzc'); st.push(`left:${left(c)}px`); }
          const inSel = r >= g.r1 && r <= g.r2 && c >= g.c1 && c <= g.c2; if (inSel && (g.r1 !== g.r2 || g.c1 !== g.c2)) cls.push('in');
          if (r === sel.a.r && c === sel.a.c) cls.push('act');
          const td = el('td', { class: cls.join(' '), 'data-r': r, 'data-c': c, style: st.join(';') || null, colspan: cv ? cv.c2 - cv.c1 + 1 : null, rowspan: cv ? cv.r2 - cv.r1 + 1 : null }, el('span', { class: 'xl-v' }, text));
          if (filt && r === filt.r1 && c >= filt.c1 && c <= filt.c2) td.append(el('button', { type: 'button', class: 'xl-fbtn' + (s.filter.show[c] ? ' on' : ''), 'aria-label': 'Filter ' + XLM.colName(c), onclick: e => { e.stopPropagation(); if (zone) return cmd('filterArrow'); filterMenu(c, e.currentTarget); } }, '▾'));
          tr.append(td);
        }
        body.push(tr);
      }
      t.append(cg, el('thead', null, head), el('tbody', null, body));
      const layer = el('div', { class: 'xl-layer' });
      gridWrap.replaceChildren(t, layer);   // in the page first: the frames below are measured on it
      // selection frame and fill handle
      const box = cellBox(g); if (box) layer.append(el('div', { class: 'xl-selbox' + (clip && clip.range === selName() ? ' clip' : ''), style: `left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px` }), el('div', { class: 'xl-handle', style: `left:${box.x + box.w - 4}px;top:${box.y + box.h - 4}px`, 'aria-hidden': 'true' }));
      if (edit != null) { const ab = cellBox({ r1: sel.a.r, c1: sel.a.c, r2: sel.a.r, c2: sel.a.c }); if (ab) { const inp = el('input', { class: 'xl-editor', spellcheck: 'false', autocomplete: 'off', style: `left:${ab.x}px;top:${ab.y}px;min-width:${ab.w}px;height:${ab.h}px` }); inp.value = edit; layer.append(inp); bindEditor(inp); } }
      s.charts.forEach((ch, i) => layer.append(chartSvg(ch, i)));
      if (edit != null) { editor = gridWrap.querySelector('.xl-editor'); }
    }
    function cellBox(g) {
      const a = gridWrap.querySelector(`td[data-r="${g.r1}"][data-c="${g.c1}"]`), b = gridWrap.querySelector(`td[data-r="${g.r2}"][data-c="${g.c2}"]`) || a;
      const t = gridWrap.querySelector('.xl-grid'); if (!a || !t) return null;
      return { x: a.offsetLeft, y: a.offsetTop, w: b.offsetLeft + b.offsetWidth - a.offsetLeft, h: b.offsetTop + b.offsetHeight - a.offsetTop };
    }
    function chartSvg(ch, i) {
      const g = XLM.parseRange(ch.range), lab = [], series = []; const head = typeof XLM.value(wb, XLM.refName(g.r1 + 1, g.c1)) === 'string' || g.c2 > g.c1;
      for (let r = g.r1 + 1; r <= g.r2; r++) lab.push(String(XLM.display(wb, XLM.refName(r, g.c1), lang)));
      for (let c = g.c1 + (head ? 1 : 0); c <= g.c2; c++) { const vals = []; for (let r = g.r1 + 1; r <= g.r2; r++) { const v = XLM.value(wb, XLM.refName(r, c)); vals.push(typeof v === 'number' ? v : 0); } series.push({ name: String(XLM.display(wb, XLM.refName(g.r1, c), lang)), vals }); }
      const W2 = 300, H2 = 190, P = 26, max = Math.max(1, ...series.flatMap(s => s.vals)), cols = ['#4472c4', '#ed7d31', '#a5a5a5', '#ffc000', '#5b9bd5', '#70ad47'];
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', `0 0 ${W2} ${H2}`); svg.setAttribute('class', 'xl-chart'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', ch.type + ' chart');
      const add = (tag, a) => { const e = document.createElementNS(svg.namespaceURI, tag); for (const k in a) e.setAttribute(k, a[k]); svg.append(e); return e; };
      add('rect', { x: 0, y: 0, width: W2, height: H2, fill: '#fff', stroke: '#c8c8c8' });
      const n = lab.length || 1;
      if (ch.type === 'pie') { const s0 = series[0] || { vals: [] }, tot = s0.vals.reduce((a, b) => a + b, 0) || 1; let a0 = -Math.PI / 2;
        s0.vals.forEach((v, k) => { const a1 = a0 + 2 * Math.PI * v / tot, cx = 95, cy = 98, R = 70, big = a1 - a0 > Math.PI ? 1 : 0; add('path', { d: `M${cx},${cy} L${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} A${R},${R} 0 ${big} 1 ${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)} Z`, fill: cols[k % 6] }); a0 = a1;
          add('rect', { x: 190, y: 40 + k * 16, width: 9, height: 9, fill: cols[k % 6] }).nextSibling; const t = add('text', { x: 204, y: 48 + k * 16, 'font-size': 9, fill: '#333' }); t.textContent = lab[k]; }); }
      else if (ch.type === 'line') series.forEach((s, j) => add('polyline', { points: s.vals.map((v, k) => `${P + (W2 - 2 * P) * (k + .5) / n},${H2 - P - (H2 - 2 * P) * v / max}`).join(' '), fill: 'none', stroke: cols[j % 6], 'stroke-width': 2 }));
      else { const horiz = ch.type === 'bar', m = series.length || 1; series.forEach((s, j) => s.vals.forEach((v, k) => { const span = (horiz ? H2 : W2) - 2 * P, slot = span / n, bw = slot * .7 / m, pos = P + slot * k + slot * .15 + bw * j, len = ((horiz ? W2 : H2) - 2 * P) * v / max;
          add('rect', horiz ? { x: P, y: pos, width: len, height: bw, fill: cols[j % 6] } : { x: pos, y: H2 - P - len, width: bw, height: len, fill: cols[j % 6] }); })); }
      if (ch.type !== 'pie') { add('line', { x1: P, y1: H2 - P, x2: W2 - P, y2: H2 - P, stroke: '#999' }); lab.forEach((l, k) => { if (ch.type === 'bar') return; const t = add('text', { x: P + (W2 - 2 * P) * (k + .5) / n, y: H2 - 10, 'font-size': 8, 'text-anchor': 'middle', fill: '#555' }); t.textContent = l.slice(0, 8); }); }
      const wrap = el('div', { class: 'xl-chartbox', style: `left:${HW + [...Array(Math.min(sh().cols, g.c2 + 2))].reduce((a, _, k) => a + W(k), 0)}px;top:${RH * (g.r1 + 1) + i * 24}px` }); wrap.append(svg); return wrap;
    }
    function bindEditor(inp) {
      inp.addEventListener('input', () => { edit = inp.value; fbar.value = edit; });
      inp.addEventListener('keydown', editKeys);
      inp.addEventListener('pointerdown', e => e.stopPropagation());
    }
    function editKeys(e) {
      const inp = e.currentTarget;
      if (e.key === 'Enter') { e.preventDefault(); edit = inp.value; commit([e.shiftKey ? -1 : 1, 0]); }
      else if (e.key === 'Tab') { e.preventDefault(); edit = inp.value; commit([0, e.shiftKey ? -1 : 1]); }
      else if (e.key === 'Escape') { e.preventDefault(); cancel(); }
      else if (e.key === 'F4') { e.preventDefault(); edit = cycleRef(inp); (inp === fbar ? editor : fbar) && ((inp === fbar ? editor : fbar).value = edit); }
    }

    /* ---------- pointer and keyboard on the grid ---------- */
    const cellAt = (x, y) => { const td = document.elementFromPoint(x, y); const c = td && td.closest && td.closest('td[data-r],th[data-c],th[data-r]'); return c && root.contains(c) ? c : null; };
    gridWrap.addEventListener('pointerdown', e => {
      if (e.target.closest('.xl-fbtn,.xl-editor,.xl-chartbox')) return;
      const handle = e.target.closest('.xl-handle');
      if (handle && !zone) { e.preventDefault(); dragging = { fill: true, g: G(), to: null }; gridWrap.setPointerCapture(e.pointerId); return; }
      const td = e.target.closest('td[data-r],th[data-c],th[data-r]'); if (!td) return;
      const r = td.dataset.r != null ? +td.dataset.r : null, c = td.dataset.c != null ? +td.dataset.c : null;
      if (pointing() && r != null && c != null) { e.preventDefault(); const ref = XLM.refName(r, c); dragging = { ref: true, start: { r, c }, base: edit }; edit += ref; syncEdit(); gridWrap.setPointerCapture(e.pointerId); return; }
      if (edit != null) commit();
      const again = r === sel.a.r && c === sel.a.c && sel.a.r === sel.b.r && sel.a.c === sel.b.c;
      if (r == null) sel = { a: { r: 0, c }, b: { r: sh().rows - 1, c } };
      else if (c == null) sel = { a: { r, c: 0 }, b: { r, c: sh().cols - 1 } };
      else if (e.shiftKey) sel.b = { r, c };
      else { sel = { a: { r, c }, b: { r, c } }; if (again && e.pointerType === 'touch') { startEdit(XLM.formulaText(wb, act(), lang)); return; } }
      dragging = { sel: true }; gridWrap.setPointerCapture(e.pointerId); closePop(); draw(); gridWrap.focus({ preventScroll: true });
    });
    gridWrap.addEventListener('pointermove', e => {
      if (!dragging) return; const td = cellAt(e.clientX, e.clientY); if (!td || td.dataset.r == null || td.dataset.c == null) return;
      const r = +td.dataset.r, c = +td.dataset.c;
      if (dragging.sel) { if (sel.b.r !== r || sel.b.c !== c) { sel.b = { r, c }; draw(); } }
      else if (dragging.ref) { const a = dragging.start; edit = dragging.base + (a.r === r && a.c === c ? XLM.refName(r, c) : XLM.rangeName({ r1: Math.min(a.r, r), c1: Math.min(a.c, c), r2: Math.max(a.r, r), c2: Math.max(a.c, c) })); syncEdit(); }
      else if (dragging.fill) { const g = dragging.g; const down = r - g.r2, right = c - g.c2; const to = Math.abs(down) >= Math.abs(right) ? { r1: g.r1, c1: g.c1, r2: Math.max(g.r2, r), c2: g.c2 } : { r1: g.r1, c1: g.c1, r2: g.r2, c2: Math.max(g.c2, c) }; dragging.to = to;
        const b = cellBox(to), fb = gridWrap.querySelector('.xl-fillbox') || gridWrap.querySelector('.xl-layer').appendChild(el('div', { class: 'xl-fillbox' })); if (b) Object.assign(fb.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' }); }
    });
    gridWrap.addEventListener('pointerup', () => {
      const d = dragging; dragging = null; if (!d) return;
      if (d.fill && d.to && (d.to.r2 !== d.g.r2 || d.to.c2 !== d.g.c2)) { run('fill', XLM.rangeName(d.g), XLM.rangeName(d.to)); sel = { a: { r: d.to.r1, c: d.to.c1 }, b: { r: d.to.r2, c: d.to.c2 } }; draw(); }
      else if (d.fill) draw();
      if (d.ref && editor) editor.focus();
    });
    gridWrap.addEventListener('dblclick', e => { const td = e.target.closest('td[data-r]'); if (!td || zone) return; startEdit(XLM.formulaText(wb, act(), lang)); });
    const syncEdit = () => { fbar.value = edit; if (editor) { editor.value = edit; } };
    gridWrap.addEventListener('keydown', e => {
      if (e.target !== gridWrap) return;
      const k = e.key, mod = e.ctrlKey || e.metaKey;
      const move = (dr, dc) => { e.preventDefault(); const p = e.shiftKey ? sel.b : sel.a; const n = { r: Math.max(0, Math.min(sh().rows - 1, p.r + dr)), c: Math.max(0, Math.min(sh().cols - 1, p.c + dc)) }; if (e.shiftKey) sel.b = n; else sel = { a: n, b: { ...n } }; draw(); };
      if (k === 'ArrowDown') return move(1, 0); if (k === 'ArrowUp') return move(-1, 0); if (k === 'ArrowLeft') return move(0, -1); if (k === 'ArrowRight') return move(0, 1);
      if (k === 'Enter') return move(e.shiftKey ? -1 : 1, 0); if (k === 'Tab') return move(0, e.shiftKey ? -1 : 1);
      if (zone && !['Shift', 'Control', 'Meta'].includes(k)) { return; }
      if (mod && /^[bBgG]$/.test(k)) { e.preventDefault(); return cmd('bold'); } if (mod && /^[iI]$/.test(k)) { e.preventDefault(); return cmd('italic'); } if (mod && /^[uUsS]$/.test(k)) { e.preventDefault(); return cmd('underline'); }
      if (mod && /^[cC]$/.test(k)) { e.preventDefault(); return cmd('copy'); } if (mod && /^[xX]$/.test(k)) { e.preventDefault(); return cmd('cut'); } if (mod && /^[vV]$/.test(k)) { e.preventDefault(); return cmd('paste'); }
      if (mod && /^[zZ]$/.test(k)) { e.preventDefault(); return doUndo(); }
      if (mod && /^[dD]$/.test(k)) { e.preventDefault(); const g = G(); if (g.r2 > g.r1) run('fill', XLM.refName(g.r1, g.c1) + ':' + XLM.refName(g.r1, g.c2), XLM.rangeName(g)); return; }
      if (mod && /^[aA]$/.test(k)) { e.preventDefault(); const r = region(); sel = { a: { r: r.r1, c: r.c1 }, b: { r: r.r2, c: r.c2 } }; return draw(); }
      if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); return run('clear', selName()); }
      if (k === 'F2') { e.preventDefault(); return startEdit(XLM.formulaText(wb, act(), lang)); }
      if (k === 'Escape') { if (clip) { clip = null; draw(); } return; }
      if (k.length === 1 && !mod && !e.altKey) { e.preventDefault(); startEdit(k); }
    });
    function doUndo() { const u = undo.pop(); if (!u) return; const o = JSON.parse(u); wb.sheets = o.sheets; wb.active = o.active; wb._c.clear(); draw(); }

    /* ---------- name box and formula bar ---------- */
    nameBox.addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); const g = XLM.parseRange(nameBox.value.trim()); if (g) { sel = { a: { r: g.r1, c: g.c1 }, b: { r: g.r2, c: g.c2 } }; draw(); gridWrap.focus({ preventScroll: true }); } });
    fbar.addEventListener('focus', () => { if (zone) { fbar.blur(); return; } if (edit == null) { edit = XLM.formulaText(wb, act(), lang); drawGrid(); fbar.value = edit; } });
    fbar.addEventListener('input', () => { edit = fbar.value; if (editor) editor.value = edit; });
    fbar.addEventListener('keydown', editKeys);

    /* ---------- sheet tabs ---------- */
    const shown = name => lang === 'fr' ? name.replace(/^Sheet(\d+)$/, 'Feuil$1') : name;   // French Excel names its sheets Feuil1, Feuil2…
    function drawSheets() {
      sheetsBar.replaceChildren(...wb.sheets.map((s, i) => el('button', { type: 'button', class: 'xl-stab' + (i === wb.active ? ' on' : ''), 'data-sheet': i,
        onclick: () => { if (zone) return; if (edit != null) commit(); wb.active = i; sel = { a: { r: 0, c: 0 }, b: { r: 0, c: 0 } }; draw(); },
        ondblclick: e => { if (zone) return cmd('renameSheet'); const inp = el('input', { class: 'xl-in', value: s.name, 'aria-label': 'Sheet name' }); e.currentTarget.replaceChildren(inp); inp.focus(); inp.select();
          const done = ok => { if (ok && inp.value.trim()) run('rename', i, inp.value.trim()); else draw(); }; inp.onkeydown = ev => { if (ev.key === 'Enter') done(true); if (ev.key === 'Escape') done(false); }; inp.onblur = () => done(true); } }, shown(s.name))),
        el('button', { type: 'button', class: 'xl-stab add', 'aria-label': 'New sheet', 'data-cmd': 'newSheet', onclick: () => zone ? cmd('newSheet') : run('addSheet', L('sheet') + (wb.sheets.length + 1)) }, '+'));
    }
    function drawStatus() {
      const g = G(); const nums = []; XLM.eachCell(g, (r, c, ref) => { const v = XLM.value(wb, ref); if (typeof v === 'number') nums.push(v); });
      const fmt = v => String(+v.toFixed(4)).replace('.', lang === 'fr' ? ',' : '.');
      status.replaceChildren(...[el('span', null, L('ready')), nums.length > 1 ? el('span', null, `${L('average')} : ${fmt(nums.reduce((a, b) => a + b, 0) / nums.length)}   ${L('countL')} : ${nums.length}   ${L('sum')} : ${fmt(nums.reduce((a, b) => a + b, 0))}`.replace(/ :/g, lang === 'fr' ? ' :' : ':')) : null].filter(Boolean));
    }
    function draw() { drawRibbon(); drawGrid(); drawSheets(); drawStatus(); nameBox.value = edit != null ? act() : selName().split(':')[0] === selName() ? act() : selName(); if (edit == null) fbar.value = XLM.formulaText(wb, act(), lang); }
    root.addEventListener('pointerdown', e => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('.xl-cmd.menu')) closePop(); });
    drawTabs(); draw();
    return {
      model: () => wb, root,
      reset() { wb = XLM.book(start); undo.length = 0; edit = null; clip = null; showF = false; sel = { a: { r: 0, c: 0 }, b: { r: 0, c: 0 } }; if (start.select) { const g = XLM.parseRange(start.select); sel = { a: { r: g.r1, c: g.c1 }, b: { r: g.r2, c: g.c2 } }; } closePop(); draw(); },
      commit: () => { if (edit != null) commit(); },
      destroy() { root.remove(); },
    };
  }
  // a command's name as the student saw it ("Freeze Panes › Freeze Top Row"), for the corrections
  function label(id) {
    const lang = document.documentElement.lang === 'fr' ? 'fr' : 'en', L = k => T[lang][k] ?? T.en[k] ?? k;
    const extra = { filterArrow: lang === 'fr' ? 'Flèche de filtre' : 'Filter arrow', renameSheet: lang === 'fr' ? 'Double-clic sur l\'onglet de la feuille' : 'Double-click the sheet tab', newSheet: lang === 'fr' ? 'Nouvelle feuille (+)' : 'New sheet (+)' };
    if (extra[id]) return extra[id];
    const [a, b] = String(id).split(':');
    const name = x => ['bold', 'italic', 'underline'].includes(x) ? L(x + 'T') : x === 'pct' ? L('pctT') : L(x);
    return b ? name(a) + ' › ' + (a === 'fn' ? XLM.local(b, lang) : name(b)) : name(a);
  }
  return { mount, check: XLM.check, label, name: 'Excel', COMMANDS };
})();
