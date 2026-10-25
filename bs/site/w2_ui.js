/* ================= Word: the emulated window =================
   EMU.mount(host, start, { mode, onZone }) draws a Word window on a document (WDM): the ribbon, the page with its header
   and footer, the status bar, menus and small dialogs. The page is editable: every key goes through the model (typing,
   Enter, Backspace, pasting), so the checks read exactly what the student did. In "zone" mode the first command clicked is
   the answer and nothing changes. Labels follow the site's language (French Word: Accueil, G for bold, Titre 1). */
const EMU = (() => {
  const T = {
    en: { title: 'Document1 - Word', file: 'File', home: 'Home', insert: 'Insert', design: 'Design', layout: 'Layout', references: 'References', mailings: 'Mailings', review: 'Review', view: 'View', tdesign: 'Table Design', tlayout: 'Table Layout',
      gFile: 'File', gClip: 'Clipboard', gFont: 'Font', gPara: 'Paragraph', gStyles: 'Styles', gEdit: 'Editing', gPages: 'Pages', gTables: 'Tables', gIllu: 'Illustrations', gLinks: 'Links', gComments: 'Comments', gHF: 'Header & Footer', gText: 'Text', gSymbols: 'Symbols',
      gFormat: 'Document Formatting', gBg: 'Page Background', gSetup: 'Page Setup', gArrange: 'Arrange', gToc: 'Table of Contents', gNotes: 'Footnotes', gCite: 'Citations & Bibliography', gCaptions: 'Captions', gIndex: 'Index',
      gCreate: 'Create', gMerge: 'Start Mail Merge', gFields: 'Write & Insert Fields', gFinish: 'Finish', gProof: 'Proofing', gLang: 'Language', gTrack: 'Tracking', gChanges: 'Changes', gProtect: 'Protect', gViews: 'Views', gShow: 'Show', gZoom: 'Zoom', gWin: 'Window', gMacros: 'Macros',
      gTStyles: 'Table Styles', gRows: 'Rows & Columns',
      paste: 'Paste', cut: 'Cut', copy: 'Copy', painter: 'Format Painter', font: 'Font', size: 'Font Size', bold: 'B', italic: 'I', underline: 'U', strike: 'ab', boldT: 'Bold', italicT: 'Italic', underlineT: 'Underline', strikeT: 'Strikethrough',
      sub: 'Subscript', sup: 'Superscript', effects: 'Text Effects', hl: 'Text Highlight Color', fontColor: 'Font Color', clearFmt: 'Clear All Formatting', changeCase: 'Change Case', upper: 'UPPERCASE', lower: 'lowercase', capital: 'Capitalize Each Word',
      bullets: 'Bullets', numbering: 'Numbering', multilevel: 'Multilevel List', outdent: 'Decrease Indent', indent: 'Increase Indent', sort: 'Sort', marks: 'Show/Hide ¶', alignLeft: 'Align Left', center: 'Center', alignRight: 'Align Right', justify: 'Justify', spacing: 'Line and Paragraph Spacing', shading: 'Shading', bordersP: 'Borders',
      Normal: 'Normal', NoSpacing: 'No Spacing', 'Heading 1': 'Heading 1', 'Heading 2': 'Heading 2', 'Heading 3': 'Heading 3', Title: 'Title', Subtitle: 'Subtitle', Quote: 'Quote',
      find: 'Find', replace: 'Replace', select: 'Select',
      cover: 'Cover Page', blank: 'Blank Page', pageBreak: 'Page Break', table: 'Table', pictures: 'Pictures', shapes: 'Shapes', rect: 'Rectangle', oval: 'Oval', arrow: 'Arrow', icons: 'Icons', smartart: 'SmartArt', chart: 'Chart', screenshot: 'Screenshot',
      link: 'Link', bookmark: 'Bookmark', crossRef: 'Cross-reference', comment: 'Comment', header: 'Header', footer: 'Footer', pageNum: 'Page Number', top: 'Top of Page', bottom: 'Bottom of Page', textBox: 'Text Box', wordArt: 'WordArt', dropCap: 'Drop Cap', equation: 'Equation', symbol: 'Symbol',
      themes: 'Themes', colors: 'Colors', fonts: 'Fonts', watermark: 'Watermark', pageColor: 'Page Color', pageBorders: 'Page Borders',
      margins: 'Margins', normalM: 'Normal', narrow: 'Narrow', moderate: 'Moderate', wide: 'Wide', orientation: 'Orientation', portrait: 'Portrait', landscape: 'Landscape', paper: 'Size', A4: 'A4', Letter: 'Letter', A5: 'A5',
      columns: 'Columns', one: 'One', two: 'Two', three: 'Three', breaks: 'Breaks', brPage: 'Page', brColumn: 'Column', brNext: 'Next Page (section)', lineNumbers: 'Line Numbers', hyphenation: 'Hyphenation', position: 'Position', wrapText: 'Wrap Text',
      inline: 'In Line with Text', square: 'Square', tight: 'Tight', behind: 'Behind Text', front: 'In Front of Text', align: 'Align', group: 'Group', rotate: 'Rotate',
      toc: 'Table of Contents', tocAuto1: 'Automatic Table 1', tocAuto2: 'Automatic Table 2', updateToc: 'Update Table', footnote: 'Insert Footnote', endnote: 'Insert Endnote', citation: 'Insert Citation', bibliography: 'Bibliography', manageSources: 'Manage Sources', caption: 'Insert Caption', figures: 'Insert Table of Figures', markEntry: 'Mark Entry', insertIndex: 'Insert Index',
      envelopes: 'Envelopes', labels: 'Labels', startMerge: 'Start Mail Merge', recipients: 'Select Recipients', editList: 'Edit Recipient List', mergeField: 'Insert Merge Field', preview: 'Preview Results', finishMerge: 'Finish & Merge',
      spelling: 'Spelling & Grammar', thesaurus: 'Thesaurus', wordCount: 'Word Count', translate: 'Translate', language: 'Language', newComment: 'New Comment', track: 'Track Changes', accept: 'Accept', acceptAll: 'Accept All Changes', reject: 'Reject', compare: 'Compare', restrict: 'Restrict Editing',
      readMode: 'Read Mode', printLayout: 'Print Layout', webLayout: 'Web Layout', ruler: 'Ruler', gridlines: 'Gridlines', navPane: 'Navigation Pane', zoom: 'Zoom', newWindow: 'New Window', sideBySide: 'View Side by Side', split: 'Split', macros: 'Macros',
      save: 'Save', saveAs: 'Save As', print: 'Print', export: 'Export', share: 'Share', info: 'Info', options: 'Options',
      tableStyles: 'Table Styles', plain: 'Plain Table 1', grid4: 'Grid Table 4', list3: 'List Table 3', rowBelow: 'Insert Below', colRight: 'Insert Right',
      yellow: 'Yellow', green: 'Bright Green', turquoise: 'Turquoise', pink: 'Pink', noColor: 'No Color', red: 'Red', blue: 'Blue', orange: 'Orange', auto: 'Automatic',
      ok: 'OK', cancel: 'Cancel', close: 'Close', findWhat: 'Find what:', replaceWith: 'Replace with:', matchCase: 'Match case', replaceAll: 'Replace All', done: 'All done. We made {n} replacements.', notFound: 'We did not find it.',
      headerText: 'Header text:', footerText: 'Footer text:', noteText: 'Footnote text:', words: 'words', page: 'Page {p} of {n}', na: 'Not available in this exercise', contents: 'Contents', breakLabel: 'Page Break', pages: 'Pages', characters: 'Characters (with spaces)', paragraphs: 'Paragraphs', insertTable: 'Insert Table', sample: 'Picture' },
    fr: { title: 'Document1 - Word', file: 'Fichier', home: 'Accueil', insert: 'Insertion', design: 'Conception', layout: 'Mise en page', references: 'Références', mailings: 'Publipostage', review: 'Révision', view: 'Affichage', tdesign: 'Création de tableau', tlayout: 'Disposition',
      gFile: 'Fichier', gClip: 'Presse-papiers', gFont: 'Police', gPara: 'Paragraphe', gStyles: 'Styles', gEdit: 'Édition', gPages: 'Pages', gTables: 'Tableaux', gIllu: 'Illustrations', gLinks: 'Liens', gComments: 'Commentaires', gHF: 'En-tête et pied de page', gText: 'Texte', gSymbols: 'Symboles',
      gFormat: 'Mise en forme du document', gBg: 'Arrière-plan de page', gSetup: 'Mise en page', gArrange: 'Organiser', gToc: 'Table des matières', gNotes: 'Notes de bas de page', gCite: 'Citations et bibliographie', gCaptions: 'Légendes', gIndex: 'Index',
      gCreate: 'Créer', gMerge: 'Démarrer la fusion et le publipostage', gFields: 'Champs d\'écriture et d\'insertion', gFinish: 'Terminer', gProof: 'Vérification', gLang: 'Langue', gTrack: 'Suivi', gChanges: 'Modifications', gProtect: 'Protéger', gViews: 'Affichages', gShow: 'Afficher', gZoom: 'Zoom', gWin: 'Fenêtre', gMacros: 'Macros',
      gTStyles: 'Styles de tableau', gRows: 'Lignes et colonnes',
      paste: 'Coller', cut: 'Couper', copy: 'Copier', painter: 'Reproduire la mise en forme', font: 'Police', size: 'Taille de police', bold: 'G', italic: 'I', underline: 'S', strike: 'abc', boldT: 'Gras', italicT: 'Italique', underlineT: 'Souligné', strikeT: 'Barré',
      sub: 'Indice', sup: 'Exposant', effects: 'Effets de texte', hl: 'Couleur de surbrillance du texte', fontColor: 'Couleur de police', clearFmt: 'Effacer toute la mise en forme', changeCase: 'Modifier la casse', upper: 'MAJUSCULES', lower: 'minuscules', capital: '1re Lettre Des Mots En Majuscule',
      bullets: 'Puces', numbering: 'Numérotation', multilevel: 'Liste à plusieurs niveaux', outdent: 'Diminuer le retrait', indent: 'Augmenter le retrait', sort: 'Trier', marks: 'Afficher tout (¶)', alignLeft: 'Aligner à gauche', center: 'Centrer', alignRight: 'Aligner à droite', justify: 'Justifier', spacing: 'Interligne et espacement de paragraphe', shading: 'Trame de fond', bordersP: 'Bordures',
      Normal: 'Normal', NoSpacing: 'Sans interligne', 'Heading 1': 'Titre 1', 'Heading 2': 'Titre 2', 'Heading 3': 'Titre 3', Title: 'Titre', Subtitle: 'Sous-titre', Quote: 'Citation',
      find: 'Rechercher', replace: 'Remplacer', select: 'Sélectionner',
      cover: 'Page de garde', blank: 'Page vierge', pageBreak: 'Saut de page', table: 'Tableau', pictures: 'Images', shapes: 'Formes', rect: 'Rectangle', oval: 'Ellipse', arrow: 'Flèche', icons: 'Icônes', smartart: 'SmartArt', chart: 'Graphique', screenshot: 'Capture',
      link: 'Lien', bookmark: 'Signet', crossRef: 'Renvoi', comment: 'Commentaire', header: 'En-tête', footer: 'Pied de page', pageNum: 'Numéro de page', top: 'Haut de page', bottom: 'Bas de page', textBox: 'Zone de texte', wordArt: 'WordArt', dropCap: 'Lettrine', equation: 'Équation', symbol: 'Symbole',
      themes: 'Thèmes', colors: 'Couleurs', fonts: 'Polices', watermark: 'Filigrane', pageColor: 'Couleur de page', pageBorders: 'Bordures de page',
      margins: 'Marges', normalM: 'Normales', narrow: 'Étroites', moderate: 'Modérées', wide: 'Larges', orientation: 'Orientation', portrait: 'Portrait', landscape: 'Paysage', paper: 'Taille', A4: 'A4', Letter: 'Lettre US', A5: 'A5',
      columns: 'Colonnes', one: 'Une', two: 'Deux', three: 'Trois', breaks: 'Sauts de page', brPage: 'Page', brColumn: 'Colonne', brNext: 'Page suivante (section)', lineNumbers: 'Numéros de ligne', hyphenation: 'Coupure de mots', position: 'Position', wrapText: 'Habillage du texte',
      inline: 'Aligné sur le texte', square: 'Carré', tight: 'Rapproché', behind: 'Derrière le texte', front: 'Devant le texte', align: 'Aligner', group: 'Grouper', rotate: 'Faire pivoter',
      toc: 'Table des matières', tocAuto1: 'Table automatique 1', tocAuto2: 'Table automatique 2', updateToc: 'Mettre à jour la table', footnote: 'Insérer une note de bas de page', endnote: 'Insérer une note de fin', citation: 'Insérer une citation', bibliography: 'Bibliographie', manageSources: 'Gérer les sources', caption: 'Insérer une légende', figures: 'Insérer une table des illustrations', markEntry: 'Entrée', insertIndex: 'Insérer l\'index',
      envelopes: 'Enveloppes', labels: 'Étiquettes', startMerge: 'Démarrer la fusion et le publipostage', recipients: 'Sélection des destinataires', editList: 'Modifier la liste de destinataires', mergeField: 'Insérer un champ de fusion', preview: 'Aperçu des résultats', finishMerge: 'Terminer et fusionner',
      spelling: 'Grammaire et orthographe', thesaurus: 'Dictionnaire des synonymes', wordCount: 'Statistiques', translate: 'Traduire', language: 'Langue', newComment: 'Nouveau commentaire', track: 'Suivi des modifications', accept: 'Accepter', acceptAll: 'Accepter toutes les modifications', reject: 'Refuser', compare: 'Comparer', restrict: 'Restreindre la modification',
      readMode: 'Mode Lecture', printLayout: 'Page', webLayout: 'Web', ruler: 'Règle', gridlines: 'Quadrillage', navPane: 'Volet de navigation', zoom: 'Zoom', newWindow: 'Nouvelle fenêtre', sideBySide: 'Côte à côte', split: 'Fractionner', macros: 'Macros',
      save: 'Enregistrer', saveAs: 'Enregistrer sous', print: 'Imprimer', export: 'Exporter', share: 'Partager', info: 'Informations', options: 'Options',
      tableStyles: 'Styles de tableau', plain: 'Tableau normal 1', grid4: 'Tableau Grille 4', list3: 'Tableau Liste 3', rowBelow: 'Insérer en dessous', colRight: 'Insérer à droite',
      yellow: 'Jaune', green: 'Vert vif', turquoise: 'Turquoise', pink: 'Rose', noColor: 'Aucune couleur', red: 'Rouge', blue: 'Bleu', orange: 'Orange', auto: 'Automatique',
      ok: 'OK', cancel: 'Annuler', close: 'Fermer', findWhat: 'Rechercher :', replaceWith: 'Remplacer par :', matchCase: 'Respecter la casse', replaceAll: 'Remplacer tout', done: 'Terminé. Nous avons effectué {n} remplacements.', notFound: 'Élément introuvable.',
      headerText: 'Texte de l\'en-tête :', footerText: 'Texte du pied de page :', noteText: 'Texte de la note :', words: 'mots', page: 'Page {p} sur {n}', na: 'Indisponible dans cet exercice', contents: 'Table des matières', breakLabel: 'Saut de page', pages: 'Pages', characters: 'Caractères (espaces compris)', paragraphs: 'Paragraphes', insertTable: 'Insérer un tableau', sample: 'Image' },
  };
  const COLORS = { red: '#c00000', blue: '#1f4e9c', green: '#2e7d32', orange: '#e36c09' };
  const HL = { yellow: '#ffff00', green: '#00ff00', turquoise: '#00ffff', pink: '#ff66ff' };
  const STYLE_IDS = ['Normal', 'NoSpacing', 'Heading 1', 'Heading 2', 'Heading 3', 'Title', 'Subtitle', 'Quote'];
  const RIBBON = {
    file: [['gFile', [['info'], ['save'], ['saveAs'], ['print'], ['share'], ['export'], ['options']]]],
    home: [['gClip', [['paste', 'big'], ['cut'], ['copy'], ['painter']]],
      ['gFont', [['font', 'font'], ['size', 'size'], ['bold', 'b'], ['italic', 'b'], ['underline', 'b'], ['strike', 'b'], ['sub'], ['sup'], ['effects'], ['hl', ['yellow', 'green', 'turquoise', 'pink', 'noColor']], ['fontColor', ['red', 'blue', 'green', 'orange', 'auto']], ['clearFmt'], ['changeCase', ['upper', 'lower', 'capital']]]],
      ['gPara', [['bullets'], ['numbering'], ['multilevel'], ['outdent'], ['indent'], ['sort'], ['marks'], ['alignLeft'], ['center'], ['alignRight'], ['justify'], ['spacing', ['1.0', '1.15', '1.5', '2.0', '3.0']], ['shading'], ['bordersP']]],
      ['gStyles', [['styles', 'styles']]],
      ['gEdit', [['find'], ['replace'], ['select']]]],
    insert: [['gPages', [['cover'], ['blank'], ['pageBreak']]], ['gTables', [['table', 'grid']]], ['gIllu', [['pictures'], ['shapes', ['rect', 'oval', 'arrow']], ['icons'], ['smartart'], ['chart'], ['screenshot']]],
      ['gLinks', [['link'], ['bookmark'], ['crossRef']]], ['gComments', [['comment']]], ['gHF', [['header'], ['footer'], ['pageNum', ['top', 'bottom']]]], ['gText', [['textBox'], ['wordArt'], ['dropCap']]], ['gSymbols', [['equation'], ['symbol']]]],
    design: [['gFormat', [['themes'], ['colors'], ['fonts']]], ['gBg', [['watermark'], ['pageColor'], ['pageBorders']]]],
    layout: [['gSetup', [['margins', ['normalM', 'narrow', 'moderate', 'wide']], ['orientation', ['portrait', 'landscape']], ['paper', ['A4', 'Letter', 'A5']], ['columns', ['one', 'two', 'three']], ['breaks', ['brPage', 'brColumn', 'brNext']], ['lineNumbers'], ['hyphenation']]],
      ['gArrange', [['position'], ['wrapText', ['inline', 'square', 'tight', 'behind', 'front']], ['align'], ['group'], ['rotate']]]],
    references: [['gToc', [['toc', ['tocAuto1', 'tocAuto2']], ['updateToc']]], ['gNotes', [['footnote'], ['endnote']]], ['gCite', [['citation'], ['manageSources'], ['bibliography']]], ['gCaptions', [['caption'], ['figures'], ['crossRef']]], ['gIndex', [['markEntry'], ['insertIndex']]]],
    mailings: [['gCreate', [['envelopes'], ['labels']]], ['gMerge', [['startMerge'], ['recipients'], ['editList']]], ['gFields', [['mergeField']]], ['gFinish', [['preview'], ['finishMerge']]]],
    review: [['gProof', [['spelling'], ['thesaurus'], ['wordCount']]], ['gLang', [['translate'], ['language']]], ['gComments', [['newComment']]], ['gTrack', [['track', 'big']]], ['gChanges', [['accept', ['acceptAll']], ['reject']]], ['gProtect', [['restrict']]]],
    view: [['gViews', [['readMode'], ['printLayout'], ['webLayout']]], ['gShow', [['ruler', 'check'], ['gridlines', 'check'], ['navPane', 'check']]], ['gZoom', [['zoom', 'zoom']]], ['gWin', [['newWindow'], ['sideBySide'], ['split']]], ['gMacros', [['macros']]]],
    tdesign: [['gTStyles', [['tableStyles', ['plain', 'grid4', 'list3']]]]],
    tlayout: [['gRows', [['rowBelow'], ['colRight']]]],
  };
  const TABS = ['file', 'home', 'insert', 'design', 'layout', 'references', 'mailings', 'review', 'view'];
  const COMMANDS = new Set();
  for (const t of Object.keys(RIBBON)) for (const [, items] of RIBBON[t]) for (const [id, kind] of items) {
    if (Array.isArray(kind)) kind.forEach(k => COMMANDS.add(id + ':' + k)); else if (kind === 'styles') STYLE_IDS.forEach(s => COMMANDS.add('style:' + s)); else if (kind !== 'grid') COMMANDS.add(id); }
  COMMANDS.add('table'); ['font', 'size', 'zoom'].forEach(k => COMMANDS.add(k));

  const el = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    if (props) for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
    return e;
  };
  const PIC = '<svg viewBox="0 0 160 100" aria-hidden="true"><rect width="160" height="100" fill="#cfe3f5"/><circle cx="122" cy="26" r="12" fill="#f5c542"/><path d="M0 100 L52 44 L84 76 L108 56 L160 100 Z" fill="#5b8c5a"/><path d="M0 100 L40 70 L70 100 Z" fill="#3f6e3e"/></svg>';
  const SHAPES = { rect: '<rect x="6" y="10" width="108" height="60" rx="2"/>', oval: '<ellipse cx="60" cy="40" rx="54" ry="32"/>', arrow: '<path d="M6 30h70V12l38 28-38 28V50H6z"/>' };

  function mount(host, start, opts = {}) {
    const lang = document.documentElement.lang === 'fr' ? 'fr' : 'en', L = k => T[lang][k] ?? T.en[k] ?? k;
    const zone = opts.mode === 'zone';
    let d = WDM.doc(start), tab = 'home', last = { a: { p: 0, o: 0 }, b: { p: 0, o: 0 } }, menu = null, picked = null, ruler = true, nav = false, toastT = 0;
    const undo = [], redo = [];
    const snap = () => { undo.push(JSON.stringify(d)); if (undo.length > 80) undo.shift(); redo.length = 0; };
    const run = (name, ...args) => { snap(); const r = WDM.op(d, name, ...args); draw(); return r; };

    const root = el('div', { class: 'wd' + (zone ? ' zone' : ''), 'data-noi18n': '', lang, role: 'application', 'aria-label': 'Word' });
    const tabsBar = el('div', { class: 'wd-tabs', role: 'tablist' }), ribbon = el('div', { class: 'wd-ribbon' });
    const canvas = el('div', { class: 'wd-canvas' }), status = el('div', { class: 'wd-status' });
    const pop = el('div', { class: 'wd-pop', hidden: true }), toast = el('div', { class: 'wd-toast', role: 'status' });
    root.append(el('div', { class: 'wd-title' }, el('span', { class: 'wd-mark', 'aria-hidden': 'true' }), L('title')), tabsBar, ribbon, canvas, status, pop, toast);
    host.append(root);
    const say = m => { toast.textContent = m; toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 1800); };

    /* ---------- the ribbon ---------- */
    const tabs = () => TABS.concat(d.blocks.some(b => b.k === 'table') ? ['tdesign', 'tlayout'] : []);
    function drawTabs() {
      tabsBar.replaceChildren(...tabs().map(t => el('button', { type: 'button', role: 'tab', class: 'wd-tab' + (t === 'file' ? ' file' : '') + (t === 'tdesign' || t === 'tlayout' ? ' ctx' : ''), 'aria-selected': String(t === tab), 'data-tab': t,
        onmousedown: e => e.preventDefault(), onclick: () => { tab = t; closePop(); drawTabs(); drawRibbon(); } }, L(t))));
    }
    function drawRibbon() {
      if (!tabs().includes(tab)) tab = 'home';
      ribbon.replaceChildren(...RIBBON[tab].map(([g, items]) => el('div', { class: 'wd-group' + (g === 'gStyles' ? ' styles' : '') },
        el('div', { class: 'wd-gitems' }, cells(items)), el('div', { class: 'wd-glabel' }, L(g)))));
    }
    function cells(items) {   // B, I, U and ab share one row, as in Word
      const out = [];
      for (const [id, kind] of items) {
        if (kind !== 'b') { out.push(control(id, kind)); continue; }
        if (!out.length || !out[out.length - 1].classList.contains('wd-row')) out.push(el('div', { class: 'wd-row' }));
        out[out.length - 1].append(control(id, kind));
      }
      return out;
    }
    const cur = () => { const p = d.blocks[last.a.p]; return p && p.k === 'p' ? WDM.propsAt(p, Math.min(last.a.o + 1, WDM.text(p).length)) : {}; };
    const curPara = () => d.blocks[last.a.p] && d.blocks[last.a.p].k === 'p' ? d.blocks[last.a.p] : {};
    function control(id, kind) {
      const f = cur(), pp = curPara(), keep = e => e.preventDefault();
      if (kind === 'font') return el('select', { class: 'wd-sel', 'aria-label': L('font'), 'data-cmd': 'font', onchange: e => cmd('font:' + e.target.value) }, ['Aptos', 'Calibri', 'Arial', 'Times New Roman', 'Georgia'].map(n => el('option', { value: n, selected: (f.font || 'Aptos') === n }, n)));
      if (kind === 'size') return el('select', { class: 'wd-sel small', 'aria-label': L('size'), 'data-cmd': 'size', onchange: e => cmd('size:' + e.target.value) }, [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36].map(n => el('option', { value: n, selected: (f.size || 11) === n }, n)));
      if (kind === 'zoom') return el('select', { class: 'wd-sel small', 'aria-label': L('zoom'), 'data-cmd': 'zoom', onchange: e => cmd('zoom:' + e.target.value) }, [75, 100, 125, 150].map(n => el('option', { value: n, selected: d.zoom === n }, n + ' %')));
      if (kind === 'check') { const on = id === 'ruler' ? ruler : id === 'navPane' ? nav : false; return el('label', { class: 'wd-check', 'data-cmd': id, onmousedown: keep }, el('input', { type: 'checkbox', checked: on, onchange: () => cmd(id) }), L(id)); }
      if (kind === 'styles') return el('div', { class: 'wd-gallery' }, STYLE_IDS.map(s => el('button', { type: 'button', class: 'wd-style s-' + s.replace(/\s/g, '') + (pp.style === s ? ' on' : ''), 'data-cmd': 'style:' + s, onmousedown: keep, onclick: () => cmd('style:' + s) }, L(s))));
      if (kind === 'grid') return el('button', { type: 'button', class: 'wd-cmd big menu', 'data-cmd': 'table', onmousedown: keep, onclick: e => tableMenu(e.currentTarget) }, L('table'));
      const on = (id === 'bold' && f.b) || (id === 'italic' && f.i) || (id === 'underline' && f.u) || (id === 'strike' && f.s) || (id === 'alignLeft' && pp.align === 'left') || (id === 'center' && pp.align === 'center') || (id === 'alignRight' && pp.align === 'right') || (id === 'justify' && pp.align === 'justify')
        || (id === 'bullets' && pp.list === 'bullet') || (id === 'numbering' && pp.list === 'number') || (id === 'marks' && d.marks) || (id === 'track' && d.track) || (id === 'readMode' && d.view === 'read') || (id === 'printLayout' && d.view === 'print') || (id === 'webLayout' && d.view === 'web');
      const label = kind === 'b' ? el('b', { class: 'wd-glyph ' + id }, L(id)) : L(id);
      return el('button', { type: 'button', class: 'wd-cmd' + (kind === 'big' ? ' big' : '') + (on ? ' on' : '') + (Array.isArray(kind) ? ' menu' : ''), 'data-cmd': id, title: kind === 'b' ? L(id + 'T') : null,
        'aria-pressed': kind === 'b' || ['alignLeft', 'center', 'alignRight', 'justify', 'bullets', 'numbering', 'marks', 'track'].includes(id) ? String(!!on) : null,
        onmousedown: keep, onclick: e => Array.isArray(kind) ? openMenu(e.currentTarget, id, kind) : cmd(id) }, label);
    }
    function openMenu(anchor, id, items) {
      if (menu === id) { closePop(); return; }
      menu = id; pop.hidden = false; pop.className = 'wd-pop menu';
      pop.replaceChildren(...items.map(k => el('button', { type: 'button', class: 'wd-mi', 'data-cmd': id + ':' + k, onmousedown: e => e.preventDefault(), onclick: () => { closePop(); cmd(id + ':' + k); } }, id === 'spacing' ? (lang === 'fr' ? k.replace('.', ',') : k) : L(k))));
      place(anchor);
    }
    function tableMenu(anchor) {   // the grid picker: hover a size, click it
      if (zone) { cmd('table'); return; }
      menu = 'table'; pop.hidden = false; pop.className = 'wd-pop menu';
      const label = el('div', { class: 'wd-tlabel' }, L('insertTable')), grid = el('div', { class: 'wd-tgrid' });
      for (let r = 1; r <= 6; r++) for (let c = 1; c <= 8; c++) grid.append(el('button', { type: 'button', class: 'wd-tcell', 'data-rc': r + 'x' + c, 'aria-label': `${c} × ${r}`, onmousedown: e => e.preventDefault(),
        onmouseenter: () => { label.textContent = `${L('table')} ${c} × ${r}`; grid.querySelectorAll('.wd-tcell').forEach(b => { const [rr, cc] = b.dataset.rc.split('x').map(Number); b.classList.toggle('on', rr <= r && cc <= c); }); },
        onclick: () => { closePop(); cmd(`tableSize:${r}x${c}`); } }));
      pop.replaceChildren(label, grid); place(anchor);
    }
    function place(anchor) { const a = anchor.getBoundingClientRect(), r = root.getBoundingClientRect(); pop.style.transform = ''; pop.style.left = Math.max(4, Math.min(a.left - r.left, r.width - 250)) + 'px'; pop.style.top = (a.bottom - r.top + 4) + 'px'; }
    const closePop = () => { menu = null; pop.hidden = true; pop.replaceChildren(); };

    /* ---------- commands ---------- */
    function cmd(id) {
      if (zone) { flash(id); opts.onZone && opts.onZone(id); return; }
      const [base, arg] = id.split(/:(.*)/s); const rg = range();
      switch (base) {
        case 'bold': return run('toggle', rg, 'b'); case 'italic': return run('toggle', rg, 'i'); case 'underline': return run('toggle', rg, 'u'); case 'strike': return run('toggle', rg, 's');
        case 'font': return run('fmt', rg, { font: arg === 'Aptos' ? null : arg });
        case 'size': return run('fmt', rg, { size: +arg === 11 ? null : +arg });
        case 'hl': return run('fmt', rg, { hl: arg === 'noColor' ? null : HL[arg] });
        case 'fontColor': return run('fmt', rg, { color: arg === 'auto' ? null : COLORS[arg] });
        case 'clearFmt': return run('clearFmt', rg);
        case 'changeCase': return run('caseTo', rg, arg === 'upper' ? 'upper' : arg === 'lower' ? 'lower' : 'capital');
        case 'bullets': return run('list', rg, 'bullet'); case 'numbering': return run('list', rg, 'number');
        case 'indent': return run('indent', rg, 1); case 'outdent': return run('indent', rg, -1);
        case 'alignLeft': return run('para', rg, { align: null }); case 'center': return run('para', rg, { align: 'center' }); case 'alignRight': return run('para', rg, { align: 'right' }); case 'justify': return run('para', rg, { align: 'justify' });
        case 'spacing': return run('para', rg, { spacing: +arg === 1.15 ? null : +arg });
        case 'style': return run('style', rg, arg);
        case 'marks': return run('marks', !d.marks);
        case 'replace': return replaceDialog(); case 'find': return findDialog();
        case 'pageBreak': case 'breaks': if (base === 'pageBreak' || arg === 'brPage') { const [a] = WDM.order(rg.a, rg.b); const q = run('pageBreak', a); setSel({ a: q, b: q }); return; } return say(L('na'));
        case 'tableSize': { const [r, c] = arg.split('x').map(Number); const [a] = WDM.order(rg.a, rg.b); run('table', a, r, c); return; }
        case 'tableStyles': return run('tableStyle', 0, { plain: 'Plain Table 1', grid4: 'Grid Table 4', list3: 'List Table 3' }[arg]);
        case 'rowBelow': return run('addRow', 0); case 'colRight': return run('addCol', 0);
        case 'pictures': { const [a] = WDM.order(rg.a, rg.b); return run('picture', a); }
        case 'shapes': { const [a] = WDM.order(rg.a, rg.b); return run('shape', a, arg); }
        case 'wrapText': { if (picked == null) return say(L('na')); return run('wrap', picked, arg); }
        case 'header': case 'footer': return hfDialog(base);
        case 'pageNum': return run('pageNum', arg);
        case 'margins': return run('page', { margins: arg === 'normalM' ? 'normal' : arg });
        case 'orientation': return run('page', { orient: arg });
        case 'paper': return run('page', { size: arg });
        case 'columns': return run('page', { cols: { one: 1, two: 2, three: 3 }[arg] });
        case 'toc': { const [a] = WDM.order(rg.a, rg.b); return run('toc', a); }
        case 'footnote': return noteDialog(rg);
        case 'track': return run('track', !d.track);
        case 'readMode': return run('view', 'read'); case 'printLayout': return run('view', 'print'); case 'webLayout': return run('view', 'web');
        case 'zoom': return run('zoom', +arg);
        case 'ruler': ruler = !ruler; return draw(); case 'navPane': nav = !nav; return draw();
        case 'wordCount': return countDialog();
        case 'cut': case 'copy': return document.execCommand(base);
        case 'paste': return say(lang === 'fr' ? 'Utilise Ctrl+V pour coller.' : 'Use Ctrl+V to paste.');
        default: say(L('na'));
      }
    }
    function flash(id) { const b = root.querySelector(`[data-cmd="${CSS.escape(id)}"]`) || root.querySelector(`[data-cmd="${CSS.escape(id.split(':')[0])}"]`); if (b) { b.classList.remove('picked'); void b.offsetWidth; b.classList.add('picked'); } }

    /* ---------- dialogs ---------- */
    function dlg(title, body, onOk, okLabel) {
      menu = null; pop.hidden = false; pop.className = 'wd-pop dlg';
      const okB = el('button', { type: 'button', class: 'wd-btn main', onclick: () => { if (onOk() !== false) closePop(); } }, okLabel || L('ok'));
      pop.replaceChildren(el('div', { class: 'wd-dlg-t' }, title), body, el('div', { class: 'wd-dlg-b' }, okB, el('button', { type: 'button', class: 'wd-btn', onclick: closePop }, L(onOk ? 'cancel' : 'close'))));
      pop.style.left = '50%'; pop.style.top = '110px'; pop.style.transform = 'translateX(-50%)';
      const first = pop.querySelector('input'); if (first) { first.focus(); first.select(); }
      pop.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); okB.click(); } if (e.key === 'Escape') closePop(); };
    }
    function replaceDialog() {
      const f = el('input', { class: 'wd-in', 'aria-label': L('findWhat') }), r = el('input', { class: 'wd-in', 'aria-label': L('replaceWith') }), mc = el('input', { type: 'checkbox' });
      dlg(L('replace'), el('div', { class: 'wd-dlg-c' }, el('label', null, L('findWhat'), f), el('label', null, L('replaceWith'), r), el('label', { class: 'wd-row' }, mc, L('matchCase'))),
        () => { if (!f.value) return false; snap(); const n = WDM.op(d, 'replaceAll', f.value, r.value, mc.checked); draw(); say(n ? L('done').replace('{n}', n) : L('notFound')); }, L('replaceAll'));
    }
    function findDialog() {
      const f = el('input', { class: 'wd-in', 'aria-label': L('findWhat') });
      dlg(L('find'), el('div', { class: 'wd-dlg-c' }, el('label', null, L('findWhat'), f)), () => { const hit = WDM.find(d, f.value); if (!hit) { say(L('notFound')); return false; } setSel(hit); });
    }
    function hfDialog(which) {
      const i = el('input', { class: 'wd-in', value: d[which], 'aria-label': L(which + 'Text') });
      dlg(L(which), el('div', { class: 'wd-dlg-c' }, el('label', null, L(which + 'Text'), i)), () => { run(which, i.value); });
    }
    function noteDialog(rg) {
      const i = el('input', { class: 'wd-in', 'aria-label': L('noteText') }); const [a] = WDM.order(rg.a, rg.b);
      dlg(L('footnote'), el('div', { class: 'wd-dlg-c' }, el('label', null, L('noteText'), i)), () => { run('footnote', a, i.value); });
    }
    function countDialog() {
      const t = WDM.allText(d); const row = (k, v) => el('div', { class: 'wd-row between' }, el('span', null, L(k)), el('b', null, String(v)));
      dlg(L('wordCount'), el('div', { class: 'wd-dlg-c' }, row('pages', pagesOf()), row('words', WDM.words(d)), row('characters', t.replace(/\n/g, '').length), row('paragraphs', d.blocks.filter(b => b.k === 'p' && WDM.text(b)).length)), null);
    }

    /* ---------- the page ---------- */
    const body = el('div', { class: 'wd-body', contenteditable: zone ? 'false' : 'true', spellcheck: 'false', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Document' });
    const pageEl = el('div', { class: 'wd-page' }), headEl = el('div', { class: 'wd-hf head' }), footEl = el('div', { class: 'wd-hf foot' }), notesEl = el('div', { class: 'wd-notes' });
    pageEl.append(headEl, body, notesEl, footEl);
    const navEl = el('div', { class: 'wd-nav' }); canvas.append(navEl, el('div', { class: 'wd-ruler' }), pageEl);
    const pagesOf = () => 1 + d.blocks.filter(b => b.k === 'break').length;
    function drawPage() {
      const pg = d.page;
      pageEl.className = `wd-page ${pg.orient} m-${pg.margins} sz-${pg.size} v-${d.view}` + (d.marks ? ' marks' : '');
      pageEl.style.setProperty('--cols', pg.cols);
      root.style.setProperty('--wz', d.zoom / 100);
      headEl.textContent = d.header + (d.pageNum === 'top' ? (d.header ? '   ' : '') + '1' : '');
      footEl.textContent = d.footer + (d.pageNum === 'bottom' ? (d.footer ? '   ' : '') + '1' : '');
      headEl.classList.toggle('empty', !headEl.textContent); footEl.classList.toggle('empty', !footEl.textContent);
      notesEl.replaceChildren(...d.notes.map((n, i) => el('div', null, el('sup', null, i + 1), ' ', n.t)));
      body.replaceChildren(...d.blocks.map((b, i) => block(b, i)));
      body.style.columnCount = pg.cols > 1 ? pg.cols : '';
      canvas.querySelector('.wd-ruler').hidden = !ruler;
      navEl.hidden = !nav; navEl.replaceChildren(...d.blocks.filter(b => b.k === 'p' && /^Heading/.test(b.style)).map(b => el('div', { class: 'wd-navi ' + b.style.replace(' ', '') }, WDM.text(b))));
    }
    function block(b, i) {
      if (b.k === 'p') {
        const p = el('p', { 'data-b': i, class: ['st-' + b.style.replace(/\s/g, ''), b.align ? 'al-' + b.align : '', b.list ? 'li-' + b.list : '', b.indent ? 'in-' + b.indent : ''].filter(Boolean).join(' '), style: b.spacing ? `--sp:${b.spacing}` : null });
        if (b.list === 'number') p.dataset.n = numberOf(i);
        let o = 0;
        for (const r of b.runs) {
          const st = []; if (r.color) st.push(`color:${r.color}`); if (r.hl) st.push(`background:${r.hl}`); if (r.size) st.push(`font-size:${r.size / 11}em`); if (r.font) st.push(`font-family:'${r.font}',serif`);
          p.append(el('span', { 'data-o': o, class: [r.b && 'b', r.i && 'i', r.u && 'u', r.s && 's'].filter(Boolean).join(' ') || null, style: st.join(';') || null }, r.t)); o += r.t.length;
        }
        if (!b.runs.length || !WDM.text(b)) p.append(el('br'));
        return p;
      }
      if (b.k === 'table') {
        const t = el('table', { class: 'wd-table' + (b.style ? ' ts-' + b.style.replace(/\s/g, '') : '') }, el('tbody', null, b.cells.map((row, r) => el('tr', null, row.map((v, c) => {
          const td = el('td', { contenteditable: zone ? 'false' : 'true', 'data-rc': r + ',' + c }, v);
          td.addEventListener('input', () => { d.blocks[i].cells[r][c] = td.textContent; drawStatus(); });
          td.addEventListener('focus', () => { snap(); });
          return td; })))));
        return el('div', { class: 'wd-obj', contenteditable: 'false', 'data-b': i }, t);
      }
      if (b.k === 'pic' || b.k === 'shape') {
        const w = el('div', { class: 'wd-obj ' + (b.k === 'pic' ? 'pic' : 'shape') + ' wrap-' + (b.wrap || 'inline') + (picked === i ? ' picked' : ''), contenteditable: 'false', 'data-b': i, tabindex: '0', 'aria-label': b.k === 'pic' ? L('sample') : L(b.shape) });
        w.innerHTML = b.k === 'pic' ? PIC : `<svg viewBox="0 0 120 80" aria-hidden="true">${SHAPES[b.shape] || SHAPES.rect}</svg>`;
        w.addEventListener('mousedown', e => { e.preventDefault(); picked = i; drawPage(); });
        return w;
      }
      if (b.k === 'break') return el('div', { class: 'wd-break', contenteditable: 'false', 'data-b': i }, el('span', null, L('breakLabel')));
      if (b.k === 'toc') return el('div', { class: 'wd-toc', contenteditable: 'false', 'data-b': i }, el('div', { class: 'wd-toc-t' }, L('contents')),
        d.blocks.filter(x => x.k === 'p' && /^Heading [123]$/.test(x.style)).map(x => el('div', { class: 'wd-toc-i ' + x.style.replace(' ', '') }, el('span', null, WDM.text(x)), el('span', null, '1'))));
      return el('div');
    }
    function numberOf(i) { let n = 0; for (let k = i; k >= 0; k--) { const b = d.blocks[k]; if (b.k === 'p' && b.list === 'number') n++; else break; } return n; }

    /* ---------- selection: the page's DOM to model positions, and back ---------- */
    function posOf(node, off) {
      let n = node.nodeType === 3 ? node.parentNode : node;
      const blk = n.closest && n.closest('[data-b]'); if (!blk || !body.contains(blk)) return null;
      const p = +blk.dataset.b, b = d.blocks[p]; if (!b || b.k !== 'p') return { p, o: 0 };
      if (node.nodeType === 3) { const sp = node.parentNode.closest('[data-o]'); return { p, o: (sp ? +sp.dataset.o : 0) + off }; }
      if (node === blk) { const kids = [...blk.childNodes]; let o = 0; for (let k = 0; k < off && k < kids.length; k++) o += kids[k].nodeName === 'BR' ? 0 : kids[k].textContent.length; return { p, o }; }
      const sp = node.closest('[data-o]'); return { p, o: sp ? +sp.dataset.o + (off ? sp.textContent.length : 0) : 0 };
    }
    function domOf(pos) {
      const blk = body.querySelector(`[data-b="${pos.p}"]`); if (!blk) return null;
      if (blk.nodeName !== 'P') return { node: blk.parentNode, off: [...blk.parentNode.childNodes].indexOf(blk) };
      const spans = [...blk.querySelectorAll('[data-o]')];
      for (const s of spans) { const o = +s.dataset.o, t = s.firstChild; if (t && pos.o >= o && pos.o <= o + t.length) return { node: t, off: pos.o - o }; }
      return { node: blk, off: 0 };
    }
    function range() {
      const s = getSelection();
      if (s.rangeCount && body.contains(s.anchorNode) && body.contains(s.focusNode)) { const a = posOf(s.anchorNode, s.anchorOffset), b = posOf(s.focusNode, s.focusOffset); if (a && b) last = { a, b }; }
      return { a: { ...last.a }, b: { ...last.b } };
    }
    function setSel(rg) {
      last = rg; const a = domOf(rg.a), b = domOf(rg.b); if (!a || !b) return;
      body.focus({ preventScroll: true }); const s = getSelection(); s.removeAllRanges(); const r = document.createRange(); r.setStart(a.node, a.off); s.addRange(r); try { s.extend(b.node, b.off); } catch (e) {}
    }
    const onSel = () => { const s = getSelection(); if (s.rangeCount && body.contains(s.anchorNode) && !(s.anchorNode.parentNode && s.anchorNode.parentNode.closest && s.anchorNode.parentNode.closest('td'))) { range(); drawRibbonSoon(); drawStatus(); } };
    document.addEventListener('selectionchange', onSel);
    let rbT = 0; const drawRibbonSoon = () => { clearTimeout(rbT); rbT = setTimeout(drawRibbon, 60); };

    /* ---------- typing goes through the model ---------- */
    body.addEventListener('beforeinput', e => {
      if (zone) { e.preventDefault(); return; }
      if (e.target.closest && e.target.closest('td')) return;   // a table cell edits itself (its input event updates the model)
      const t = e.inputType; if (t === 'insertCompositionText') return;   // phone keyboards: synced on compositionend
      e.preventDefault();
      const rg = range(), [a, b] = WDM.order(rg.a, rg.b), collapsed = a.p === b.p && a.o === b.o;
      const put = s => { snap(); let at = collapsed ? a : WDM.op(d, 'remove', rg); at = WDM.op(d, 'insert', at, s); draw(); setSel({ a: at, b: at }); };
      if (t === 'insertText' || t === 'insertReplacementText') return put(e.data != null ? e.data : (e.dataTransfer && e.dataTransfer.getData('text/plain')) || '');
      if (t === 'insertFromPaste' || t === 'insertFromDrop') return put(((e.dataTransfer && e.dataTransfer.getData('text/plain')) || '').replace(/\r/g, ''));
      if (t === 'insertParagraph' || t === 'insertLineBreak') { snap(); const at = collapsed ? a : WDM.op(d, 'remove', rg); const q = WDM.op(d, 'split', at); draw(); setSel({ a: q, b: q }); return; }
      if (t.startsWith('delete')) {
        snap(); let to;
        if (!collapsed) to = WDM.op(d, 'remove', rg);
        else if (/Backward/.test(t)) {
          if (a.o > 0) { const from = /Word/.test(t) ? WDM.wordAt(d, { p: a.p, o: a.o - 1 }).a : { p: a.p, o: a.o - 1 }; to = WDM.op(d, 'remove', { a: from, b: a }); }
          else if (a.p > 0) { const prev = d.blocks[a.p - 1]; if (prev.k === 'p') to = WDM.op(d, 'remove', { a: { p: a.p - 1, o: WDM.text(prev).length }, b: a }); else { d.blocks.splice(a.p - 1, 1); to = { p: a.p - 1, o: 0 }; } }
          else to = a;
        } else {
          const len = WDM.text(d.blocks[a.p]).length;
          if (a.o < len) to = WDM.op(d, 'remove', { a, b: { p: a.p, o: /Word/.test(t) ? WDM.wordAt(d, a).b.o || a.o + 1 : a.o + 1 } });
          else if (a.p < d.blocks.length - 1) { const nx = d.blocks[a.p + 1]; if (nx.k === 'p') to = WDM.op(d, 'remove', { a, b: { p: a.p + 1, o: 0 } }); else { d.blocks.splice(a.p + 1, 1); to = a; } }
          else to = a;
        }
        draw(); setSel({ a: to, b: to }); return;
      }
      if (t === 'historyUndo') return doUndo(); if (t === 'historyRedo') return doRedo();
      if (t === 'formatBold') return cmd('bold'); if (t === 'formatItalic') return cmd('italic'); if (t === 'formatUnderline') return cmd('underline');
    });
    body.addEventListener('compositionend', e => {   // a phone keyboard wrote into the page: take the paragraph's new text, keep its formatting
      if (e.target.closest && e.target.closest('td')) return;
      const s = getSelection(); const blk = s.anchorNode && (s.anchorNode.nodeType === 3 ? s.anchorNode.parentNode : s.anchorNode).closest('[data-b]'); if (!blk) return;
      const i = +blk.dataset.b, b = d.blocks[i]; if (!b || b.k !== 'p') return;
      const now = blk.textContent, was = WDM.text(b); let x = 0; while (x < now.length && x < was.length && now[x] === was[x]) x++;
      let y = 0; while (y < now.length - x && y < was.length - x && now[now.length - 1 - y] === was[was.length - 1 - y]) y++;
      snap(); WDM.op(d, 'remove', { a: { p: i, o: x }, b: { p: i, o: was.length - y } }); const at = WDM.op(d, 'insert', { p: i, o: x }, now.slice(x, now.length - y)); draw(); setSel({ a: at, b: at });
    });
    body.addEventListener('keydown', e => {
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const map = { b: 'bold', g: 'bold', i: 'italic', u: 'underline', e: 'center', l: 'alignLeft', r: 'alignRight', j: 'justify' };
      if (k === 'enter') { e.preventDefault(); return cmd('pageBreak'); }
      if (k === 'z') { e.preventDefault(); return doUndo(); } if (k === 'y') { e.preventDefault(); return doRedo(); }
      if (map[k] && !e.shiftKey && !e.altKey) { e.preventDefault(); return cmd(map[k]); }
    });
    body.addEventListener('copy', e => { const s = getSelection(); e.clipboardData.setData('text/plain', s.toString()); e.preventDefault(); });
    body.addEventListener('cut', e => { const s = getSelection(); e.clipboardData.setData('text/plain', s.toString()); e.preventDefault(); const rg = range(); snap(); const at = WDM.op(d, 'remove', rg); draw(); setSel({ a: at, b: at }); });
    body.addEventListener('mousedown', e => { if (picked != null && !e.target.closest('.wd-obj')) { picked = null; drawPage(); } });   // a click in the text unselects the picture
    function doUndo() { const u = undo.pop(); if (!u) return; redo.push(JSON.stringify(d)); d = JSON.parse(u); draw(); }
    function doRedo() { const r = redo.pop(); if (!r) return; undo.push(JSON.stringify(d)); d = JSON.parse(r); draw(); }

    function drawStatus() {
      const pages = pagesOf();
      status.replaceChildren(el('span', null, L('page').replace('{p}', '1').replace('{n}', pages)), el('span', null, `${WDM.words(d)} ${L('words')}`), el('span', { class: 'z' }, d.zoom + ' %'));
    }
    function draw() { drawTabs(); drawRibbon(); drawPage(); drawStatus(); }
    root.addEventListener('mousedown', e => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('.wd-cmd.menu')) closePop(); });
    draw();
    if (start.select) { const f = WDM.find(d, start.select); if (f) requestAnimationFrame(() => setSel(f)); }
    return {
      model: () => d, root,
      reset() { d = WDM.doc(start); undo.length = 0; redo.length = 0; picked = null; last = { a: { p: 0, o: 0 }, b: { p: 0, o: 0 } }; closePop(); draw(); },
      commit() {}, select: setSel,
      destroy() { document.removeEventListener('selectionchange', onSel); root.remove(); },
    };
  }
  function label(id) {
    const lang = document.documentElement.lang === 'fr' ? 'fr' : 'en', L = k => T[lang][k] ?? T.en[k] ?? k;
    const [a, b] = String(id).split(/:(.*)/s);
    const name = x => ['bold', 'italic', 'underline', 'strike'].includes(x) ? L(x + 'T') : L(x);
    if (a === 'style') return L('gStyles') + ' › ' + L(b);
    if (a === 'tableSize') return L('table') + ' › ' + b.replace('x', ' × ');
    return b ? name(a) + ' › ' + (a === 'spacing' && lang === 'fr' ? b.replace('.', ',') : name(b)) : name(a);
  }
  return { mount, check: WDM.check, label, name: 'Word', COMMANDS };
})();
