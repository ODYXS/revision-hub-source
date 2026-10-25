/* ================= Word: the emulated window =================
   EMU.mount(host, start, { mode, onZone }) draws a Word window on a document (WDM), laid out as Word's: the title bar with
   the Quick Access Toolbar and Search, the tabs, the ribbon (Fluent icons from w0_icons.js, large and small buttons, split
   buttons, galleries, dialog launchers), File's backstage, the ruler, the page with its header and footer, the status bar
   with the views and the zoom slider, a right-click menu, and the Font, Paragraph and Zoom dialogs. The page is editable:
   every key goes through the model (typing, Enter, Backspace, pasting), so the checks read exactly what the student did.
   In "zone" mode the first command clicked is the answer and nothing changes. Labels follow the site's language (French
   Word: Accueil, G for bold, Titre 1). A command the exercise does not do says so and changes nothing. */
const EMU = (() => {
  const T = {
    en: { title: 'Document1 - Word', file: 'File', home: 'Home', insert: 'Insert', draw: 'Draw', design: 'Design', layout: 'Layout', references: 'References', mailings: 'Mailings', review: 'Review', view: 'View', help: 'Help', tdesign: 'Table Design', tlayout: 'Layout',
      autosave: 'AutoSave', off: 'Off', searchPh: 'Search', comments: 'Comments', editing: 'Editing', editMode: 'Editing', reviewMode: 'Reviewing', viewMode: 'Viewing', minimize: 'Minimize', maximize: 'Maximize', closeWin: 'Close',
      gFile: 'File', gClip: 'Clipboard', gFont: 'Font', gPara: 'Paragraph', gStyles: 'Styles', gEdit: 'Editing', gVoice: 'Voice', gEditor: 'Editor', gPages: 'Pages', gTables: 'Tables', gIllu: 'Illustrations', gMedia: 'Media', gLinks: 'Links', gComments: 'Comments', gHF: 'Header & Footer', gText: 'Text', gSymbols: 'Symbols',
      gDrawTools: 'Drawing Tools', gConvert: 'Convert', gReplay: 'Replay', gFormat: 'Document Formatting', gBg: 'Page Background', gSetup: 'Page Setup', gParaL: 'Paragraph', gArrange: 'Arrange', gToc: 'Table of Contents', gNotes: 'Footnotes', gResearch: 'Research', gCite: 'Citations & Bibliography', gCaptions: 'Captions', gIndex: 'Index',
      gCreate: 'Create', gMerge: 'Start Mail Merge', gFields: 'Write & Insert Fields', gPreview: 'Preview Results', gFinish: 'Finish', gProof: 'Proofing', gSpeech: 'Speech', gAccess: 'Accessibility', gLang: 'Language', gTrack: 'Tracking', gChanges: 'Changes', gCompare: 'Compare', gProtect: 'Protect',
      gViews: 'Views', gImmersive: 'Immersive', gMove: 'Page Movement', gShow: 'Show', gZoom: 'Zoom', gWin: 'Window', gMacros: 'Macros', gHelp: 'Help',
      gTOptions: 'Table Style Options', gTStyles: 'Table Styles', gBorders: 'Borders', gTable: 'Table', gDraw: 'Draw', gRows: 'Rows & Columns', gMergeT: 'Merge', gCellSize: 'Cell Size', gAlign: 'Alignment', gData: 'Data',
      paste: 'Paste', pasteOpts: 'Paste Options', keep: 'Keep Source Formatting', pmerge: 'Merge Formatting', textOnly: 'Keep Text Only', cut: 'Cut', copy: 'Copy', painter: 'Format Painter', clipDlg: 'Clipboard',
      font: 'Font', size: 'Font Size', grow: 'Increase Font Size', shrink: 'Decrease Font Size', bold: 'B', italic: 'I', underline: 'U', strike: 'ab', boldT: 'Bold (Ctrl+B)', italicT: 'Italic (Ctrl+I)', underlineT: 'Underline (Ctrl+U)', strikeT: 'Strikethrough',
      sub: 'Subscript', sup: 'Superscript', effects: 'Text Effects and Typography', hl: 'Text Highlight Color', fontColor: 'Font Color', clearFmt: 'Clear All Formatting', changeCase: 'Change Case', sentence: 'Sentence case.', upper: 'UPPERCASE', lower: 'lowercase', capital: 'Capitalize Each Word', toggle: 'tOGGLE cASE', fontDlg: 'Font…',
      bullets: 'Bullets', bulletLib: 'Bullet Library', bNone: 'None', bDisc: '●  Disc', bCircle: '○  Circle', bSquare: '■  Square', numbering: 'Numbering', numberLib: 'Numbering Library', nNone: 'None', n123: '1.  2.  3.', nABC: 'A.  B.  C.', nabc: 'a)  b)  c)',
      multilevel: 'Multilevel List', outdent: 'Decrease Indent', indent: 'Increase Indent', sort: 'Sort', marks: 'Show/Hide ¶', alignLeft: 'Align Left (Ctrl+L)', center: 'Center (Ctrl+E)', alignRight: 'Align Right (Ctrl+R)', justify: 'Justify (Ctrl+J)', spacing: 'Line and Paragraph Spacing', shading: 'Shading', bordersP: 'Borders', paraDlg: 'Paragraph…',
      Normal: 'Normal', NoSpacing: 'No Spacing', 'Heading 1': 'Heading 1', 'Heading 2': 'Heading 2', 'Heading 3': 'Heading 3', Title: 'Title', Subtitle: 'Subtitle', Quote: 'Quote', stylesDlg: 'Styles', moreStyles: 'More', up: 'Row up', down: 'Row down',
      find: 'Find', replace: 'Replace', select: 'Select', dictate: 'Dictate', editor: 'Editor',
      cover: 'Cover Page', blank: 'Blank Page', pageBreak: 'Page Break', table: 'Table', pictures: 'Pictures', shapes: 'Shapes', rect: 'Rectangle', oval: 'Oval', arrow: 'Arrow', icons: 'Icons', models3d: '3D Models', smartart: 'SmartArt', chart: 'Chart', screenshot: 'Screenshot', onlineVideo: 'Online Videos',
      link: 'Link', bookmark: 'Bookmark', crossRef: 'Cross-reference', comment: 'Comment', header: 'Header', footer: 'Footer', pageNum: 'Page Number', top: 'Top of Page', bottom: 'Bottom of Page', textBox: 'Text Box', quickParts: 'Quick Parts', wordArt: 'WordArt', dropCap: 'Drop Cap', signature: 'Signature Line', dateTime: 'Date & Time', object: 'Object', equation: 'Equation', symbol: 'Symbol',
      drawSelect: 'Select', pen: 'Pen', highlighter: 'Highlighter', eraser: 'Eraser', inkShape: 'Ink to Shape', replay: 'Ink Replay',
      themes: 'Themes', colors: 'Colors', fonts: 'Fonts', paraSpacing: 'Paragraph Spacing', effectsD: 'Effects', setDefault: 'Set as Default', watermark: 'Watermark', pageColor: 'Page Color', pageBorders: 'Page Borders',
      margins: 'Margins', normalM: 'Normal', narrow: 'Narrow', moderate: 'Moderate', wide: 'Wide', orientation: 'Orientation', portrait: 'Portrait', landscape: 'Landscape', paper: 'Size', A4: 'A4', Letter: 'Letter', A5: 'A5', setupDlg: 'Page Setup',
      columns: 'Columns', one: 'One', two: 'Two', three: 'Three', breaks: 'Breaks', brPage: 'Page', brColumn: 'Column', brNext: 'Next Page (section)', lineNumbers: 'Line Numbers', hyphenation: 'Hyphenation',
      gIndent: 'Indent', gSpacing: 'Spacing', indentL: 'Left:', indentR: 'Right:', spBefore: 'Before:', spAfter: 'After:',
      position: 'Position', wrapText: 'Wrap Text', inline: 'In Line with Text', square: 'Square', tight: 'Tight', behind: 'Behind Text', front: 'In Front of Text', forward: 'Bring Forward', backward: 'Send Backward', selPane: 'Selection Pane', align: 'Align', group: 'Group', rotate: 'Rotate',
      toc: 'Table of Contents', tocAuto1: 'Automatic Table 1', tocAuto2: 'Automatic Table 2', addText: 'Add Text', updateToc: 'Update Table', footnote: 'Insert Footnote', endnote: 'Insert Endnote', nextNote: 'Next Footnote', showNotes: 'Show Notes', notesDlg: 'Footnote and Endnote', researcher: 'Researcher',
      citation: 'Insert Citation', manageSources: 'Manage Sources', bibliography: 'Bibliography', caption: 'Insert Caption', figures: 'Insert Table of Figures', updateFig: 'Update Table', markEntry: 'Mark Entry', insertIndex: 'Insert Index', updateIndex: 'Update Index',
      envelopes: 'Envelopes', labels: 'Labels', startMerge: 'Start Mail Merge', recipients: 'Select Recipients', editList: 'Edit Recipient List', highlightFields: 'Highlight Merge Fields', addressBlock: 'Address Block', greeting: 'Greeting Line', mergeField: 'Insert Merge Field', rules: 'Rules', matchFields: 'Match Fields', updateLabels: 'Update Labels',
      preview: 'Preview Results', findRecipient: 'Find Recipient', checkErrors: 'Check for Errors', finishMerge: 'Finish & Merge',
      spelling: 'Spelling & Grammar', thesaurus: 'Thesaurus', wordCount: 'Word Count', readAloud: 'Read Aloud', checkAccess: 'Check Accessibility', translate: 'Translate', language: 'Language',
      newComment: 'New Comment', deleteComment: 'Delete', prevComment: 'Previous', nextComment: 'Next', showComments: 'Show Comments', track: 'Track Changes', showMarkup: 'Show Markup', reviewPane: 'Reviewing Pane', trackDlg: 'Tracking Options',
      accept: 'Accept', aNext: 'Accept and Move to Next', acceptThis: 'Accept This Change', acceptAll: 'Accept All Changes', acceptStop: 'Accept All Changes and Stop Tracking', reject: 'Reject', rNext: 'Reject and Move to Next', rejectThis: 'Reject Change', rejectAll: 'Reject All Changes', prevChange: 'Previous', nextChange: 'Next',
      compare: 'Compare', blockAuthors: 'Block Authors', restrict: 'Restrict Editing',
      readMode: 'Read Mode', printLayout: 'Print Layout', webLayout: 'Web Layout', outline: 'Outline', draft: 'Draft', focus: 'Focus', immersive: 'Immersive Reader', vertical: 'Vertical', sideToSide: 'Side to Side',
      ruler: 'Ruler', gridlines: 'Gridlines', navPane: 'Navigation Pane', zoom: 'Zoom', zoom100: '100%', onePage: 'One Page', multiPages: 'Multiple Pages', pageWidth: 'Page Width',
      newWindow: 'New Window', arrangeAll: 'Arrange All', split: 'Split', sideBySide: 'View Side by Side', syncScroll: 'Synchronous Scrolling', resetPos: 'Reset Window Position', switchWindows: 'Switch Windows', macros: 'Macros',
      helpBtn: 'Help', support: 'Contact Support', feedback: 'Feedback', training: 'Show Training',
      headerRow: 'Header Row', totalRow: 'Total Row', bandedRows: 'Banded Rows', firstCol: 'First Column', lastCol: 'Last Column', bandedCols: 'Banded Columns', tableStyles: 'More table styles', plain: 'Plain Table 1', grid4: 'Grid Table 4', list3: 'List Table 3', tShading: 'Shading',
      borderStyles: 'Border Styles', lineWeight: '½ pt', penColor: 'Pen Color', borders: 'Borders', allB: 'All Borders', outsideB: 'Outside Borders', insideB: 'Inside Borders', noB: 'No Border', borderPainter: 'Border Painter', bordersDlg: 'Borders and Shading',
      selectT: 'Select', viewGrid: 'View Gridlines', properties: 'Properties', drawTable: 'Draw Table', eraserT: 'Eraser', deleteT: 'Delete', delCells: 'Delete Cells…', delCols: 'Delete Columns', delRows: 'Delete Rows', delTable: 'Delete Table',
      rowAbove: 'Insert Above', rowBelow: 'Insert Below', colLeft: 'Insert Left', colRight: 'Insert Right', rowsDlg: 'Insert Cells', merge: 'Merge Cells', splitCells: 'Split Cells', splitTable: 'Split Table',
      autofit: 'AutoFit', fitContents: 'AutoFit Contents', fitWindow: 'AutoFit Window', fixed: 'Fixed Column Width', height: 'Height:', width: 'Width:', distRows: 'Distribute Rows', distCols: 'Distribute Columns', cellDlg: 'Table Properties',
      aTL: 'Align Top Left', aTC: 'Align Top Center', aTR: 'Align Top Right', aML: 'Align Center Left', aMC: 'Align Center', aMR: 'Align Center Right', aBL: 'Align Bottom Left', aBC: 'Align Bottom Center', aBR: 'Align Bottom Right',
      textDir: 'Text Direction', cellMargins: 'Cell Margins', sortT: 'Sort', repeatHeader: 'Repeat Header Rows', convertText: 'Convert to Text', formula: 'Formula',
      back: 'Back', bsHome: 'Home', bsNew: 'New', bsOpen: 'Open', info: 'Info', save: 'Save', saveAs: 'Save As', print: 'Print', share: 'Share', export: 'Export', bsClose: 'Close', bsAccount: 'Account', options: 'Options',
      protect: 'Protect Document', protectD: 'Control what types of changes people can make to this document.', inspect: 'Check for Issues', inspectD: 'Before publishing this file, be aware that it contains document properties and the author\'s name.', history: 'Version History', historyD: 'View and restore previous versions.',
      blankDoc: 'Blank document', recent: 'Recent', noRecent: 'No recent documents yet.', thisPC: 'This PC', browse: 'Browse', printGo: 'Print', copies: 'Copies:', printer: 'Printer', pdf: 'Create PDF/XPS Document', pdfD: 'Preserves layout, formatting, fonts and images.', shareD: 'Share with people', accountD: 'Product Information', optionsD: 'Word Options', saved: 'Saved', noPrinter: 'No printer in this exercise.',
      words: 'words', page: 'Page {p} of {n}', langName: 'English (United States)', predictions: 'Text Predictions: On', accessOk: 'Accessibility: Good to go', zoomOut: 'Zoom Out', zoomIn: 'Zoom In', zoomLevel: 'Zoom level',
      searchSel: 'Search', synonyms: 'Synonyms', ctxTranslate: 'Translate', ctxLink: 'Link', ctxComment: 'New Comment',
      fontL: 'Font:', styleL: 'Font style:', sizeL: 'Size:', colorL: 'Font color:', underlineL: 'Underline style:', uNone: '(none)', uSingle: 'Single', effectsL: 'Effects', strikeL: 'Strikethrough', capsL: 'All caps', previewL: 'Preview',
      regular: 'Regular', italicS: 'Italic', boldS: 'Bold', boldItalic: 'Bold Italic', alignL: 'Alignment:', leftA: 'Left', centered: 'Centered', rightA: 'Right', justified: 'Justified', indentLeft: 'Left indent (cm):', lineSp: 'Line spacing:', sp1: 'Single', sp115: '1.15', sp15: '1.5 lines', sp2: 'Double', sp3: 'Multiple 3', zoomTo: 'Zoom to', percent: 'Percent:',
      yellow: 'Yellow', green: 'Bright Green', turquoise: 'Turquoise', pink: 'Pink', noColor: 'No Color', red: 'Red', blue: 'Blue', orange: 'Orange', auto: 'Automatic', fcGreen: 'Green',
      ok: 'OK', cancel: 'Cancel', close: 'Close', findWhat: 'Find what:', replaceWith: 'Replace with:', matchCase: 'Match case', replaceAll: 'Replace All', done: 'All done. We made {n} replacements.', notFound: 'We did not find it.',
      headerText: 'Header text:', footerText: 'Footer text:', noteText: 'Footnote text:', na: 'Not available in this exercise', contents: 'Contents', breakLabel: 'Page Break', pages: 'Pages', characters: 'Characters (with spaces)', paragraphs: 'Paragraphs', insertTable: 'Insert Table', sample: 'Picture', ctrlV: 'Use Ctrl+V to paste.' },
    fr: { title: 'Document1 - Word', file: 'Fichier', home: 'Accueil', insert: 'Insertion', draw: 'Dessin', design: 'Conception', layout: 'Mise en page', references: 'Références', mailings: 'Publipostage', review: 'Révision', view: 'Affichage', help: 'Aide', tdesign: 'Création de tableau', tlayout: 'Disposition',
      autosave: 'Enregistrement automatique', off: 'Désactivé', searchPh: 'Rechercher', comments: 'Commentaires', editing: 'Modification', editMode: 'Modification', reviewMode: 'Révision', viewMode: 'Affichage', minimize: 'Réduire', maximize: 'Agrandir', closeWin: 'Fermer',
      gFile: 'Fichier', gClip: 'Presse-papiers', gFont: 'Police', gPara: 'Paragraphe', gStyles: 'Styles', gEdit: 'Édition', gVoice: 'Voix', gEditor: 'Éditeur', gPages: 'Pages', gTables: 'Tableaux', gIllu: 'Illustrations', gMedia: 'Multimédia', gLinks: 'Liens', gComments: 'Commentaires', gHF: 'En-tête et pied de page', gText: 'Texte', gSymbols: 'Symboles',
      gDrawTools: 'Outils de dessin', gConvert: 'Convertir', gReplay: 'Relecture', gFormat: 'Mise en forme du document', gBg: 'Arrière-plan de page', gSetup: 'Mise en page', gParaL: 'Paragraphe', gArrange: 'Organiser', gToc: 'Table des matières', gNotes: 'Notes de bas de page', gResearch: 'Recherche', gCite: 'Citations et bibliographie', gCaptions: 'Légendes', gIndex: 'Index',
      gCreate: 'Créer', gMerge: 'Démarrer la fusion et le publipostage', gFields: 'Champs d\'écriture et d\'insertion', gPreview: 'Aperçu des résultats', gFinish: 'Terminer', gProof: 'Vérification', gSpeech: 'Voix', gAccess: 'Accessibilité', gLang: 'Langue', gTrack: 'Suivi', gChanges: 'Modifications', gCompare: 'Comparer', gProtect: 'Protéger',
      gViews: 'Affichages', gImmersive: 'Immersif', gMove: 'Mouvement de page', gShow: 'Afficher', gZoom: 'Zoom', gWin: 'Fenêtre', gMacros: 'Macros', gHelp: 'Aide',
      gTOptions: 'Options de style de tableau', gTStyles: 'Styles de tableau', gBorders: 'Bordures', gTable: 'Tableau', gDraw: 'Traçage', gRows: 'Lignes et colonnes', gMergeT: 'Fusionner', gCellSize: 'Taille de la cellule', gAlign: 'Alignement', gData: 'Données',
      paste: 'Coller', pasteOpts: 'Options de collage', keep: 'Conserver la mise en forme source', pmerge: 'Fusionner la mise en forme', textOnly: 'Conserver uniquement le texte', cut: 'Couper', copy: 'Copier', painter: 'Reproduire la mise en forme', clipDlg: 'Presse-papiers',
      font: 'Police', size: 'Taille de police', grow: 'Augmenter la taille de police', shrink: 'Réduire la taille de police', bold: 'G', italic: 'I', underline: 'S', strike: 'abc', boldT: 'Gras (Ctrl+G)', italicT: 'Italique (Ctrl+I)', underlineT: 'Souligné (Ctrl+U)', strikeT: 'Barré',
      sub: 'Indice', sup: 'Exposant', effects: 'Effets de texte et typographie', hl: 'Couleur de surbrillance du texte', fontColor: 'Couleur de police', clearFmt: 'Effacer toute la mise en forme', changeCase: 'Modifier la casse', sentence: 'Majuscule en début de phrase.', upper: 'MAJUSCULES', lower: 'minuscules', capital: '1re Lettre Des Mots En Majuscule', toggle: 'iNVERSER lA cASSE', fontDlg: 'Police…',
      bullets: 'Puces', bulletLib: 'Bibliothèque de puces', bNone: 'Aucune', bDisc: '●  Disque', bCircle: '○  Cercle', bSquare: '■  Carré', numbering: 'Numérotation', numberLib: 'Bibliothèque de numérotation', nNone: 'Aucune', n123: '1.  2.  3.', nABC: 'A.  B.  C.', nabc: 'a)  b)  c)',
      multilevel: 'Liste à plusieurs niveaux', outdent: 'Diminuer le retrait', indent: 'Augmenter le retrait', sort: 'Trier', marks: 'Afficher tout (¶)', alignLeft: 'Aligner à gauche (Ctrl+L)', center: 'Centrer (Ctrl+E)', alignRight: 'Aligner à droite (Ctrl+R)', justify: 'Justifier (Ctrl+J)', spacing: 'Interligne et espacement de paragraphe', shading: 'Trame de fond', bordersP: 'Bordures', paraDlg: 'Paragraphe…',
      Normal: 'Normal', NoSpacing: 'Sans interligne', 'Heading 1': 'Titre 1', 'Heading 2': 'Titre 2', 'Heading 3': 'Titre 3', Title: 'Titre', Subtitle: 'Sous-titre', Quote: 'Citation', stylesDlg: 'Styles', moreStyles: 'Autres', up: 'Ligne précédente', down: 'Ligne suivante',
      find: 'Rechercher', replace: 'Remplacer', select: 'Sélectionner', dictate: 'Dicter', editor: 'Éditeur',
      cover: 'Page de garde', blank: 'Page vierge', pageBreak: 'Saut de page', table: 'Tableau', pictures: 'Images', shapes: 'Formes', rect: 'Rectangle', oval: 'Ellipse', arrow: 'Flèche', icons: 'Icônes', models3d: 'Modèles 3D', smartart: 'SmartArt', chart: 'Graphique', screenshot: 'Capture', onlineVideo: 'Vidéos en ligne',
      link: 'Lien', bookmark: 'Signet', crossRef: 'Renvoi', comment: 'Commentaire', header: 'En-tête', footer: 'Pied de page', pageNum: 'Numéro de page', top: 'Haut de page', bottom: 'Bas de page', textBox: 'Zone de texte', quickParts: 'QuickPart', wordArt: 'WordArt', dropCap: 'Lettrine', signature: 'Ligne de signature', dateTime: 'Date et heure', object: 'Objet', equation: 'Équation', symbol: 'Symbole',
      drawSelect: 'Sélectionner', pen: 'Stylet', highlighter: 'Surligneur', eraser: 'Gomme', inkShape: 'Dessin en forme', replay: 'Relecture de l\'écriture manuscrite',
      themes: 'Thèmes', colors: 'Couleurs', fonts: 'Polices', paraSpacing: 'Espacement entre paragraphes', effectsD: 'Effets', setDefault: 'Définir par défaut', watermark: 'Filigrane', pageColor: 'Couleur de page', pageBorders: 'Bordures de page',
      margins: 'Marges', normalM: 'Normales', narrow: 'Étroites', moderate: 'Modérées', wide: 'Larges', orientation: 'Orientation', portrait: 'Portrait', landscape: 'Paysage', paper: 'Taille', A4: 'A4', Letter: 'Lettre US', A5: 'A5', setupDlg: 'Mise en page',
      columns: 'Colonnes', one: 'Une', two: 'Deux', three: 'Trois', breaks: 'Sauts de page', brPage: 'Page', brColumn: 'Colonne', brNext: 'Page suivante (section)', lineNumbers: 'Numéros de ligne', hyphenation: 'Coupure de mots',
      gIndent: 'Retrait', gSpacing: 'Espacement', indentL: 'Gauche :', indentR: 'Droite :', spBefore: 'Avant :', spAfter: 'Après :',
      position: 'Position', wrapText: 'Habillage du texte', inline: 'Aligné sur le texte', square: 'Carré', tight: 'Rapproché', behind: 'Derrière le texte', front: 'Devant le texte', forward: 'Avancer', backward: 'Reculer', selPane: 'Volet Sélection', align: 'Aligner', group: 'Grouper', rotate: 'Faire pivoter',
      toc: 'Table des matières', tocAuto1: 'Table automatique 1', tocAuto2: 'Table automatique 2', addText: 'Ajouter le texte', updateToc: 'Mettre à jour la table', footnote: 'Insérer une note de bas de page', endnote: 'Insérer une note de fin', nextNote: 'Note de bas de page suivante', showNotes: 'Afficher les notes', notesDlg: 'Note de bas de page et de fin', researcher: 'Rechercheur',
      citation: 'Insérer une citation', manageSources: 'Gérer les sources', bibliography: 'Bibliographie', caption: 'Insérer une légende', figures: 'Insérer une table des illustrations', updateFig: 'Mettre à jour la table', markEntry: 'Entrée', insertIndex: 'Insérer l\'index', updateIndex: 'Mettre à jour l\'index',
      envelopes: 'Enveloppes', labels: 'Étiquettes', startMerge: 'Démarrer la fusion et le publipostage', recipients: 'Sélection des destinataires', editList: 'Modifier la liste de destinataires', highlightFields: 'Champs de fusion en surbrillance', addressBlock: 'Bloc d\'adresse', greeting: 'Formule d\'appel', mergeField: 'Insérer un champ de fusion', rules: 'Règles', matchFields: 'Faire correspondre les champs', updateLabels: 'Mettre à jour les étiquettes',
      preview: 'Aperçu des résultats', findRecipient: 'Rechercher un destinataire', checkErrors: 'Vérification des erreurs', finishMerge: 'Terminer et fusionner',
      spelling: 'Grammaire et orthographe', thesaurus: 'Dictionnaire des synonymes', wordCount: 'Statistiques', readAloud: 'Lecture à voix haute', checkAccess: 'Vérifier l\'accessibilité', translate: 'Traduire', language: 'Langue',
      newComment: 'Nouveau commentaire', deleteComment: 'Supprimer', prevComment: 'Précédent', nextComment: 'Suivant', showComments: 'Afficher les commentaires', track: 'Suivi des modifications', showMarkup: 'Afficher les marques', reviewPane: 'Volet Vérifications', trackDlg: 'Options de suivi',
      accept: 'Accepter', aNext: 'Accepter et passer à la suivante', acceptThis: 'Accepter cette modification', acceptAll: 'Accepter toutes les modifications', acceptStop: 'Accepter toutes les modifications et arrêter le suivi', reject: 'Refuser', rNext: 'Refuser et passer à la suivante', rejectThis: 'Refuser la modification', rejectAll: 'Refuser toutes les modifications', prevChange: 'Précédente', nextChange: 'Suivante',
      compare: 'Comparer', blockAuthors: 'Bloquer les auteurs', restrict: 'Restreindre la modification',
      readMode: 'Mode Lecture', printLayout: 'Page', webLayout: 'Web', outline: 'Plan', draft: 'Brouillon', focus: 'Focus', immersive: 'Lecteur immersif', vertical: 'Vertical', sideToSide: 'Côte à côte',
      ruler: 'Règle', gridlines: 'Quadrillage', navPane: 'Volet de navigation', zoom: 'Zoom', zoom100: '100 %', onePage: 'Une page', multiPages: 'Plusieurs pages', pageWidth: 'Largeur de la page',
      newWindow: 'Nouvelle fenêtre', arrangeAll: 'Réorganiser tout', split: 'Fractionner', sideBySide: 'Côte à côte', syncScroll: 'Défilement synchrone', resetPos: 'Rétablir la position de la fenêtre', switchWindows: 'Changement de fenêtre', macros: 'Macros',
      helpBtn: 'Aide', support: 'Contacter le support', feedback: 'Commentaires', training: 'Afficher la formation',
      headerRow: 'Ligne d\'en-tête', totalRow: 'Ligne Total', bandedRows: 'Lignes à bandes', firstCol: 'Première colonne', lastCol: 'Dernière colonne', bandedCols: 'Colonnes à bandes', tableStyles: 'Autres styles de tableau', plain: 'Tableau normal 1', grid4: 'Tableau Grille 4', list3: 'Tableau Liste 3', tShading: 'Trame de fond',
      borderStyles: 'Styles de bordures', lineWeight: '½ pt', penColor: 'Couleur du stylet', borders: 'Bordures', allB: 'Toutes les bordures', outsideB: 'Bordures extérieures', insideB: 'Bordures intérieures', noB: 'Aucune bordure', borderPainter: 'Reproduire la bordure', bordersDlg: 'Bordure et trame',
      selectT: 'Sélectionner', viewGrid: 'Afficher le quadrillage', properties: 'Propriétés', drawTable: 'Dessiner un tableau', eraserT: 'Gomme', deleteT: 'Supprimer', delCells: 'Supprimer les cellules…', delCols: 'Supprimer les colonnes', delRows: 'Supprimer les lignes', delTable: 'Supprimer le tableau',
      rowAbove: 'Insérer au-dessus', rowBelow: 'Insérer en dessous', colLeft: 'Insérer à gauche', colRight: 'Insérer à droite', rowsDlg: 'Insérer des cellules', merge: 'Fusionner les cellules', splitCells: 'Fractionner les cellules', splitTable: 'Fractionner le tableau',
      autofit: 'Ajustement automatique', fitContents: 'Ajuster au contenu', fitWindow: 'Ajuster à la fenêtre', fixed: 'Largeur de colonne fixe', height: 'Hauteur :', width: 'Largeur :', distRows: 'Distribuer les lignes', distCols: 'Distribuer les colonnes', cellDlg: 'Propriétés du tableau',
      aTL: 'Aligné en haut à gauche', aTC: 'Aligné en haut au centre', aTR: 'Aligné en haut à droite', aML: 'Aligné au centre à gauche', aMC: 'Centré', aMR: 'Aligné au centre à droite', aBL: 'Aligné en bas à gauche', aBC: 'Aligné en bas au centre', aBR: 'Aligné en bas à droite',
      textDir: 'Orientation du texte', cellMargins: 'Marges de la cellule', sortT: 'Trier', repeatHeader: 'Répéter les lignes d\'en-tête', convertText: 'Convertir en texte', formula: 'Formule',
      back: 'Retour', bsHome: 'Accueil', bsNew: 'Nouveau', bsOpen: 'Ouvrir', info: 'Informations', save: 'Enregistrer', saveAs: 'Enregistrer sous', print: 'Imprimer', share: 'Partager', export: 'Exporter', bsClose: 'Fermer', bsAccount: 'Compte', options: 'Options',
      protect: 'Protéger le document', protectD: 'Contrôlez les types de modifications que les autres utilisateurs peuvent apporter à ce document.', inspect: 'Vérifier la présence de problèmes', inspectD: 'Avant de publier ce fichier, sachez qu\'il contient des propriétés du document et le nom de l\'auteur.', history: 'Historique des versions', historyD: 'Afficher et restaurer les versions précédentes.',
      blankDoc: 'Document vierge', recent: 'Récent', noRecent: 'Aucun document récent pour l\'instant.', thisPC: 'Ce PC', browse: 'Parcourir', printGo: 'Imprimer', copies: 'Copies :', printer: 'Imprimante', pdf: 'Créer un document PDF/XPS', pdfD: 'Conserve la mise en page, la mise en forme, les polices et les images.', shareD: 'Partager avec d\'autres personnes', accountD: 'Informations sur le produit', optionsD: 'Options Word', saved: 'Enregistré', noPrinter: 'Pas d\'imprimante dans cet exercice.',
      words: 'mots', page: 'Page {p} sur {n}', langName: 'Français (France)', predictions: 'Prédictions de texte : activé', accessOk: 'Accessibilité : vous pouvez continuer', zoomOut: 'Zoom arrière', zoomIn: 'Zoom avant', zoomLevel: 'Niveau de zoom',
      searchSel: 'Rechercher', synonyms: 'Synonymes', ctxTranslate: 'Traduire', ctxLink: 'Lien', ctxComment: 'Nouveau commentaire',
      fontL: 'Police :', styleL: 'Style :', sizeL: 'Taille :', colorL: 'Couleur de police :', underlineL: 'Soulignement :', uNone: '(aucun)', uSingle: 'Simple', effectsL: 'Attributs', strikeL: 'Barré', capsL: 'Majuscules', previewL: 'Aperçu',
      regular: 'Normal', italicS: 'Italique', boldS: 'Gras', boldItalic: 'Gras Italique', alignL: 'Alignement :', leftA: 'Gauche', centered: 'Centré', rightA: 'Droite', justified: 'Justifié', indentLeft: 'Retrait gauche (cm) :', lineSp: 'Interligne :', sp1: 'Simple', sp115: '1,15', sp15: '1,5 ligne', sp2: 'Double', sp3: 'Multiple 3', zoomTo: 'Zoom', percent: 'Pourcentage :',
      yellow: 'Jaune', green: 'Vert vif', turquoise: 'Turquoise', pink: 'Rose', noColor: 'Aucune couleur', red: 'Rouge', blue: 'Bleu', orange: 'Orange', auto: 'Automatique', fcGreen: 'Vert',
      ok: 'OK', cancel: 'Annuler', close: 'Fermer', findWhat: 'Rechercher :', replaceWith: 'Remplacer par :', matchCase: 'Respecter la casse', replaceAll: 'Remplacer tout', done: 'Terminé. Nous avons effectué {n} remplacements.', notFound: 'Élément introuvable.',
      headerText: 'Texte de l\'en-tête :', footerText: 'Texte du pied de page :', noteText: 'Texte de la note :', na: 'Indisponible dans cet exercice', contents: 'Table des matières', breakLabel: 'Saut de page', pages: 'Pages', characters: 'Caractères (espaces compris)', paragraphs: 'Paragraphes', insertTable: 'Insérer un tableau', sample: 'Image', ctrlV: 'Utilise Ctrl+V pour coller.' },
  };
  const COLORS = { red: '#c00000', blue: '#1f4e9c', green: '#2e7d32', orange: '#e36c09' };
  const HL = { yellow: '#ffff00', green: '#00ff00', turquoise: '#00ffff', pink: '#ff66ff' };
  const STYLE_IDS = ['Normal', 'NoSpacing', 'Heading 1', 'Heading 2', 'Heading 3', 'Title', 'Subtitle', 'Quote'];
  const ICON_OF = { updateFig: 'updateToc', matchFields: 'rules', updateLabels: 'updateIndex', syncScroll: 'vertical', resetPos: 'arrangeAll', helpBtn: 'help', showMarkup: 'preview', pdf: 'export', thisPC: 'object', browse: 'open', blankDoc: 'new', lineWeight: 'borderStyles', bulletLib: 'bullets', numberLib: 'numbering', pasteOpts: 'paste', fontDlg: 'launcher', paraDlg: 'launcher' };

  /* ---------- the ribbon, tab by tab, as Word lays it out ----------
     A group is [label, launcher command or null, ...columns]. A column is big() (a large button), stack() (up to three small
     buttons, one under the other) or rows() (Word's rows of small icon buttons, as in Font and Paragraph), or a gallery.
     An item is it(id, menu, options): a menu makes it a drop-down; main makes it a split button (the main part runs main,
     the arrow opens the menu); k: 'icon' shows the icon alone, 'glyph' the letter (B, I, U), 'font' / 'size' a box,
     'check' a check box, 'spin' a number box. */
  const it = (id, menu, o) => Object.assign({ id, menu }, o);
  const big = (id, menu, o) => Object.assign({ c: 'big', id, menu }, o);
  const stack = (...items) => ({ c: 'stack', items });
  const rows = (...r) => ({ c: 'rows', rows: r });
  const ico = (id, menu, o) => it(id, menu, Object.assign({ k: 'icon' }, o));
  const RIBBON = {
    home: [
      ['gClip', 'clipDlg', big('pasteOpts', ['keep', 'pmerge', 'textOnly'], { main: 'paste', label: 'paste' }), stack(ico('cut'), ico('copy'), ico('painter'))],
      ['gFont', 'fontDlg', rows(
        [it('font', null, { k: 'font' }), it('size', null, { k: 'size' }), ico('grow'), ico('shrink'), '|', ico('changeCase', ['sentence', 'lower', 'upper', 'capital', 'toggle']), ico('clearFmt')],
        [it('bold', null, { k: 'glyph' }), it('italic', null, { k: 'glyph' }), it('underline', null, { k: 'glyph' }), it('strike', null, { k: 'glyph' }), ico('sub'), ico('sup'), '|', ico('effects'), ico('hl', ['yellow', 'green', 'turquoise', 'pink', 'noColor'], { main: 'hl:yellow', bar: '#ffff00' }), ico('fontColor', ['auto', 'red', 'blue', 'green', 'orange'], { main: 'fontColor:red', bar: '#c00000' })])],
      ['gPara', 'paraDlg', rows(
        [ico('bulletLib', ['bNone', 'bDisc', 'bCircle', 'bSquare'], { main: 'bullets' }), ico('numberLib', ['nNone', 'n123', 'nABC', 'nabc'], { main: 'numbering' }), ico('multilevel'), '|', ico('outdent'), ico('indent'), '|', ico('sort'), '|', ico('marks')],
        [ico('alignLeft'), ico('center'), ico('alignRight'), ico('justify'), '|', ico('spacing', ['1.0', '1.15', '1.5', '2.0', '3.0']), '|', ico('shading'), ico('bordersP')])],
      ['gStyles', 'stylesDlg', { c: 'styles' }],
      ['gEdit', null, stack(it('find'), it('replace'), it('select'))],
      ['gVoice', null, big('dictate')]],
    insert: [
      ['gPages', null, stack(it('cover'), it('blank'), it('pageBreak'))],
      ['gTables', null, big('table', null, { k: 'grid' })],
      ['gIllu', null, big('pictures'), stack(it('shapes', ['rect', 'oval', 'arrow']), it('icons'), it('models3d')), stack(it('smartart'), it('chart'), it('screenshot'))],
      ['gMedia', null, big('onlineVideo')],
      ['gLinks', null, stack(it('link'), it('bookmark'), it('crossRef'))],
      ['gComments', null, big('comment')],
      ['gHF', null, stack(it('header'), it('footer'), it('pageNum', ['top', 'bottom']))],
      ['gText', null, big('textBox'), stack(ico('quickParts'), ico('wordArt'), ico('dropCap')), stack(ico('signature'), ico('dateTime'), ico('object'))],
      ['gSymbols', null, stack(it('equation'), it('symbol'))]],
    draw: [
      ['gDrawTools', null, big('drawSelect'), big('pen'), big('highlighter'), big('eraser')],
      ['gConvert', null, big('inkShape')],
      ['gReplay', null, big('replay')]],
    design: [
      ['gFormat', null, big('themes'), stack(it('colors'), it('fonts'), it('paraSpacing')), stack(it('effectsD'), it('setDefault'))],
      ['gBg', null, big('watermark'), big('pageColor'), big('pageBorders')]],
    layout: [
      ['gSetup', 'setupDlg', big('margins', ['normalM', 'narrow', 'moderate', 'wide']), big('orientation', ['portrait', 'landscape']), big('paper', ['A4', 'Letter', 'A5']), big('columns', ['one', 'two', 'three']),
        stack(it('breaks', ['brPage', 'brColumn', 'brNext']), it('lineNumbers'), it('hyphenation'))],
      ['gParaL', 'paraDlg', { c: 'spins', head: ['gIndent', 'gSpacing'], items: [['indentL', 'indentR'], ['spBefore', 'spAfter']] }],
      ['gArrange', null, big('position'), big('wrapText', ['inline', 'square', 'tight', 'behind', 'front']), stack(it('forward'), it('backward'), it('selPane')), stack(it('align'), it('group'), it('rotate'))]],
    references: [
      ['gToc', null, big('toc', ['tocAuto1', 'tocAuto2']), stack(it('addText'), it('updateToc'))],
      ['gNotes', 'notesDlg', big('footnote'), stack(it('endnote'), it('nextNote'), it('showNotes'))],
      ['gResearch', null, big('researcher')],
      ['gCite', null, big('citation'), stack(it('manageSources'), it('bibliography'))],
      ['gCaptions', null, big('caption'), stack(it('figures'), it('updateFig'), it('crossRef'))],
      ['gIndex', null, big('markEntry'), stack(it('insertIndex'), it('updateIndex'))]],
    mailings: [
      ['gCreate', null, big('envelopes'), big('labels')],
      ['gMerge', null, big('startMerge'), big('recipients'), big('editList')],
      ['gFields', null, big('highlightFields'), big('addressBlock'), big('greeting'), big('mergeField'), stack(it('rules'), it('matchFields'), it('updateLabels'))],
      ['gPreview', null, big('preview'), stack(it('findRecipient'), it('checkErrors'))],
      ['gFinish', null, big('finishMerge')]],
    review: [
      ['gProof', null, big('spelling'), stack(it('thesaurus'), it('wordCount'))],
      ['gSpeech', null, big('readAloud')],
      ['gAccess', null, big('checkAccess')],
      ['gLang', null, stack(it('translate'), it('language'))],
      ['gComments', null, big('newComment'), stack(it('deleteComment'), it('prevComment'), it('nextComment')), big('showComments')],
      ['gTrack', 'trackDlg', big('track'), stack(it('showMarkup'), it('reviewPane'))],
      ['gChanges', null, big('accept', ['aNext', 'acceptThis', 'acceptAll', 'acceptStop'], { main: 'accept:aNext' }), big('reject', ['rNext', 'rejectThis', 'rejectAll'], { main: 'reject:rNext' }), stack(it('prevChange'), it('nextChange'))],
      ['gCompare', null, big('compare')],
      ['gProtect', null, big('blockAuthors'), big('restrict')]],
    view: [
      ['gViews', null, big('readMode'), big('printLayout'), big('webLayout'), stack(it('outline'), it('draft'))],
      ['gImmersive', null, big('focus'), big('immersive')],
      ['gMove', null, big('vertical'), big('sideToSide')],
      ['gShow', null, stack(it('ruler', null, { k: 'check' }), it('gridlines', null, { k: 'check' }), it('navPane', null, { k: 'check' }))],
      ['gZoom', null, big('zoom'), big('zoom100'), stack(it('onePage'), it('multiPages'), it('pageWidth'))],
      ['gWin', null, stack(it('newWindow'), it('arrangeAll'), it('split')), stack(it('sideBySide'), it('syncScroll'), it('resetPos')), big('switchWindows')],
      ['gMacros', null, big('macros')]],
    help: [['gHelp', null, big('helpBtn'), big('support'), big('feedback'), big('training')]],
    tdesign: [
      ['gTOptions', null, stack(it('headerRow', null, { k: 'check', on: true }), it('totalRow', null, { k: 'check' }), it('bandedRows', null, { k: 'check', on: true })),
        stack(it('firstCol', null, { k: 'check', on: true }), it('lastCol', null, { k: 'check' }), it('bandedCols', null, { k: 'check' }))],
      ['gTStyles', null, { c: 'tstyles' }, big('tShading')],
      ['gBorders', 'bordersDlg', stack(it('borderStyles'), it('lineWeight'), it('penColor')), big('borders', ['allB', 'outsideB', 'insideB', 'noB']), big('borderPainter')]],
    tlayout: [
      ['gTable', null, stack(it('selectT'), it('viewGrid'), it('properties'))],
      ['gDraw', null, big('drawTable'), big('eraserT')],
      ['gRows', 'rowsDlg', big('deleteT', ['delCells', 'delCols', 'delRows', 'delTable']), big('rowAbove'), stack(it('rowBelow'), it('colLeft'), it('colRight'))],
      ['gMergeT', null, stack(it('merge'), it('splitCells'), it('splitTable'))],
      ['gCellSize', 'cellDlg', big('autofit', ['fitContents', 'fitWindow', 'fixed']), stack(it('distRows'), it('distCols'))],
      ['gAlign', null, { c: 'grid9' }, big('textDir'), big('cellMargins')],
      ['gData', null, big('sortT'), stack(it('repeatHeader'), it('convertText'), it('formula'))]],
  };
  const TABS = ['file', 'home', 'insert', 'draw', 'design', 'layout', 'references', 'mailings', 'review', 'view', 'help'];
  const BACKSTAGE = ['bsHome', 'bsNew', 'bsOpen', '-', 'info', 'save', 'saveAs', 'print', 'share', 'export', 'bsClose', '-', 'bsAccount', 'options'];
  const ALIGN9 = ['aTL', 'aTC', 'aTR', 'aML', 'aMC', 'aMR', 'aBL', 'aBC', 'aBR'];
  const CONTEXT = ['cut', 'copy', 'pasteOpts', '-', 'fontDlg', 'paraDlg', '-', 'searchSel', 'synonyms', 'ctxTranslate', '-', 'ctxLink', 'ctxComment'];
  // every command a "find the command" question can name: buttons and menu items, never a bare drop-down
  const COMMANDS = new Set();
  const addItem = i => {
    if (i === '|') return;
    if (i.k === 'grid') { COMMANDS.add('table'); return; }
    if (i.main) COMMANDS.add(i.main);
    if (i.menu) i.menu.forEach(m => COMMANDS.add(i.id + ':' + m)); else if (!i.main) COMMANDS.add(i.id);
  };
  for (const t of Object.keys(RIBBON)) for (const [, launch, ...cols] of RIBBON[t]) {
    if (launch) COMMANDS.add(launch);
    for (const c of cols) {
      if (c.c === 'big') addItem(c); else if (c.c === 'stack') c.items.forEach(addItem); else if (c.c === 'rows') c.rows.flat().forEach(addItem);
      else if (c.c === 'styles') STYLE_IDS.forEach(s => COMMANDS.add('style:' + s));
      else if (c.c === 'tstyles') ['plain', 'grid4', 'list3'].forEach(s => COMMANDS.add('tableStyles:' + s));
      else if (c.c === 'spins') c.items.flat().forEach(s => COMMANDS.add(s));
      else if (c.c === 'grid9') ALIGN9.forEach(s => COMMANDS.add(s));
    }
  }
  BACKSTAGE.concat(CONTEXT, ['save', 'undo', 'redo', 'comments', 'share', 'readMode', 'printLayout', 'webLayout', 'focus', 'zoomOut', 'zoomIn']).forEach(c => c !== '-' && c !== 'pasteOpts' && COMMANDS.add(c));

  const el = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    if (props) for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
    return e;
  };
  // an icon from w0_icons.js (Fluent), at 16 px, or 32 px for a large button
  const icon = (id, large) => {
    const p = typeof WICON !== 'undefined' && (WICON[ICON_OF[id] || id] || WICON[id]); if (!p) return null;
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 20 20'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'wd-i' + (large ? ' lg' : '')); s.innerHTML = p;
    return s;
  };
  const PIC = '<svg viewBox="0 0 160 100" aria-hidden="true"><rect width="160" height="100" fill="#cfe3f5"/><circle cx="122" cy="26" r="12" fill="#f5c542"/><path d="M0 100 L52 44 L84 76 L108 56 L160 100 Z" fill="#5b8c5a"/><path d="M0 100 L40 70 L70 100 Z" fill="#3f6e3e"/></svg>';
  const SHAPES = { rect: '<rect x="6" y="10" width="108" height="60" rx="2"/>', oval: '<ellipse cx="60" cy="40" rx="54" ry="32"/>', arrow: '<path d="M6 30h70V12l38 28-38 28V50H6z"/>' };
  const SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72];

  function mount(host, start, opts = {}) {
    const lang = document.documentElement.lang === 'fr' ? 'fr' : 'en', L = k => T[lang][k] ?? T.en[k] ?? k;
    const zone = opts.mode === 'zone';
    let d = WDM.doc(start), tab = 'home', last = { a: { p: 0, o: 0 }, b: { p: 0, o: 0 } }, menu = null, picked = null, ruler = true, nav = false, toastT = 0, styleRow = 0, backPane = null;
    const undo = [], redo = [];
    const snap = () => { undo.push(JSON.stringify(d)); if (undo.length > 80) undo.shift(); redo.length = 0; };
    const run = (name, ...args) => { snap(); const r = WDM.op(d, name, ...args); draw(); return r; };
    const keep = e => e.preventDefault();

    const root = el('div', { class: 'wd' + (zone ? ' zone' : ''), 'data-noi18n': '', lang, role: 'application', 'aria-label': 'Word' });
    const titleBar = el('div', { class: 'wd-title' }), tabsBar = el('div', { class: 'wd-tabs', role: 'tablist' }), ribbon = el('div', { class: 'wd-ribbon' });
    const canvas = el('div', { class: 'wd-canvas' }), status = el('div', { class: 'wd-status' }), back = el('div', { class: 'wd-back', hidden: true });
    const pop = el('div', { class: 'wd-pop', hidden: true }), toast = el('div', { class: 'wd-toast', role: 'status' });
    root.append(titleBar, tabsBar, ribbon, canvas, status, back, pop, toast);
    host.append(root);
    const say = m => { toast.textContent = m; toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 1800); };

    /* ---------- the title bar: Quick Access Toolbar, the name, Search, the window buttons ---------- */
    const qat = id => el('button', { type: 'button', class: 'wd-cmd wd-qat', 'data-cmd': id, title: L(id), 'aria-label': L(id), onmousedown: keep, onclick: () => cmd(id) }, icon(id));
    const search = el('input', { class: 'wd-search', type: 'search', placeholder: L('searchPh'), 'aria-label': L('searchPh'), readonly: zone ? true : null,
      onkeydown: e => { if (e.key !== 'Enter' || !search.value) return; e.preventDefault(); const hit = WDM.find(d, search.value); if (hit) setSel(hit); else say(L('notFound')); } });
    titleBar.append(
      el('span', { class: 'wd-mark', 'aria-hidden': 'true' }),
      el('button', { type: 'button', class: 'wd-cmd wd-auto', 'data-cmd': 'autosave', onmousedown: keep, onclick: () => cmd('autosave') }, L('autosave'), el('span', { class: 'wd-switch', 'aria-hidden': 'true' }), el('span', { class: 'wd-auto-s' }, L('off'))),
      qat('save'), qat('undo'), qat('redo'),
      el('span', { class: 'wd-name' }, L('title')),
      el('label', { class: 'wd-searchbox' }, icon('search'), search),
      el('span', { class: 'wd-winbtns', 'aria-hidden': 'true' }, icon('minimize'), icon('maximize'), icon('closeWin')));

    /* ---------- the tabs ---------- */
    const tabs = () => TABS.concat(d.blocks.some(b => b.k === 'table') ? ['tdesign', 'tlayout'] : []);
    function drawTabs() {
      tabsBar.replaceChildren(...tabs().map(t => el('button', { type: 'button', role: 'tab', class: 'wd-tab' + (t === 'file' ? ' file' : '') + (t === 'tdesign' || t === 'tlayout' ? ' ctx' : ''), 'aria-selected': String(t === tab && !(t === 'file')), 'data-tab': t,
        onmousedown: keep, onclick: () => { closePop(); if (t === 'file') { openBack('info'); return; } closeBack(); tab = t; drawTabs(); drawRibbon(); } }, L(t))),
        el('span', { class: 'wd-tabs-r' },
          el('button', { type: 'button', class: 'wd-cmd wd-pill', 'data-cmd': 'comments', onmousedown: keep, onclick: () => cmd('comments'), title: L('comments') }, icon('comments'), el('span', { class: 'wd-pl' }, L('comments'))),
          el('button', { type: 'button', class: 'wd-cmd wd-pill menu', 'data-cmd': 'editing', onmousedown: keep, title: L('editing'), onclick: e => openMenu(e.currentTarget, 'editing', ['editMode', 'reviewMode', 'viewMode']) }, icon('editing'), el('span', { class: 'wd-pl' }, L('editing'))),
          el('button', { type: 'button', class: 'wd-cmd wd-pill wd-share', 'data-cmd': 'share', onmousedown: keep, onclick: () => cmd('share') }, icon('share'), L('share'))));
    }

    /* ---------- the ribbon ---------- */
    function drawRibbon() {
      if (!tabs().includes(tab)) tab = 'home';
      ribbon.replaceChildren(...RIBBON[tab].map(([g, launch, ...cols]) => el('div', { class: 'wd-group', 'data-g': g },
        el('div', { class: 'wd-gbody' }, cols.map(column)),
        el('div', { class: 'wd-glabel' }, el('span', null, L(g)), launch ? el('button', { type: 'button', class: 'wd-cmd wd-launch', 'data-cmd': launch, title: L(launch), 'aria-label': L(launch), onmousedown: keep, onclick: () => cmd(launch) }, icon('launcher')) : null))));
      // as in Word, a tab too wide for the window shrinks its groups from the right: their small buttons keep the icon and
      // drop the label (the name shows on hover), just until the tab fits
      const groups = [...ribbon.children];
      for (let k = groups.length - 1; k >= 0 && ribbon.scrollWidth > ribbon.clientWidth; k--) groups[k].classList.add('compact');
    }
    const cur = () => { const p = d.blocks[last.a.p]; return p && p.k === 'p' ? WDM.propsAt(p, Math.min(last.a.o + 1, WDM.text(p).length)) : {}; };
    const curPara = () => d.blocks[last.a.p] && d.blocks[last.a.p].k === 'p' ? d.blocks[last.a.p] : {};
    function isOn(id) {
      const f = cur(), pp = curPara();
      return (id === 'bold' && f.b) || (id === 'italic' && f.i) || (id === 'underline' && f.u) || (id === 'strike' && f.s) || (id === 'alignLeft' && !pp.align) || (id === 'center' && pp.align === 'center') || (id === 'alignRight' && pp.align === 'right') || (id === 'justify' && pp.align === 'justify')
        || (id === 'bullets' && pp.list === 'bullet') || (id === 'numbering' && pp.list === 'number') || (id === 'marks' && d.marks) || (id === 'track' && d.track) || (id === 'readMode' && d.view === 'read') || (id === 'printLayout' && d.view === 'print') || (id === 'webLayout' && d.view === 'web');
    }
    const PRESSABLE = ['bold', 'italic', 'underline', 'strike', 'alignLeft', 'center', 'alignRight', 'justify', 'bullets', 'numbering', 'marks', 'track', 'readMode', 'printLayout', 'webLayout'];
    function column(c) {
      if (c.c === 'big') return button(c, 'big');
      if (c.c === 'stack') return el('div', { class: 'wd-stack' }, c.items.map(i => item(i)));
      if (c.c === 'rows') return el('div', { class: 'wd-rows' }, c.rows.map(r => el('div', { class: 'wd-line' }, r.map(i => i === '|' ? el('span', { class: 'wd-sep' }) : item(i)))));
      if (c.c === 'styles') return gallery();
      if (c.c === 'tstyles') return el('div', { class: 'wd-tgal' }, ['plain', 'grid4', 'list3'].map(s => el('button', { type: 'button', class: 'wd-tstyle t-' + s, 'data-cmd': 'tableStyles:' + s, title: L(s), 'aria-label': L(s), onmousedown: keep, onclick: () => cmd('tableStyles:' + s) },
          el('i'), el('i'), el('i'), el('i'), el('i'), el('i'), el('i'), el('i'), el('i'))),
        el('button', { type: 'button', class: 'wd-cmd menu wd-more', 'data-cmd': 'tableStyles', title: L('tableStyles'), 'aria-label': L('tableStyles'), onmousedown: keep, onclick: e => openMenu(e.currentTarget, 'tableStyles', ['plain', 'grid4', 'list3']) }));
      if (c.c === 'spins') return el('div', { class: 'wd-spins' }, c.items.map((col, k) => el('div', { class: 'wd-spincol' }, el('div', { class: 'wd-spinhead' }, L(c.head[k])), col.map(id => spin(id)))));
      if (c.c === 'grid9') return el('div', { class: 'wd-grid9' }, ALIGN9.map(id => button(it(id), 'icon')));
      return null;
    }
    function item(i) {
      if (i.k === 'font') return el('select', { class: 'wd-sel', 'aria-label': L('font'), title: L('font'), 'data-cmd': 'font', onchange: e => cmd('font:' + e.target.value) }, ['Aptos', 'Calibri', 'Arial', 'Times New Roman', 'Georgia'].map(n => el('option', { value: n, selected: (cur().font || 'Aptos') === n }, n)));
      if (i.k === 'size') return el('select', { class: 'wd-sel small', 'aria-label': L('size'), title: L('size'), 'data-cmd': 'size', onchange: e => cmd('size:' + e.target.value) }, SIZES.map(n => el('option', { value: n, selected: (cur().size || 11) === n }, n)));
      if (i.k === 'check') { const on = i.id === 'ruler' ? ruler : i.id === 'navPane' ? nav : !!i.on; return el('label', { class: 'wd-check', 'data-cmd': i.id, onmousedown: keep }, el('input', { type: 'checkbox', checked: on, onchange: () => { cmd(i.id); if (!zone && i.id !== 'ruler' && i.id !== 'navPane') drawRibbon(); } }), L(i.id)); }
      return button(i, i.k === 'icon' ? 'icon' : i.k === 'glyph' ? 'glyph' : 'small');
    }
    function spin(id) {
      const val = id === 'indentL' ? (curPara().indent || 0) * 1.27 : id === 'spAfter' ? 8 : 0, unit = /^indent/.test(id) ? ' cm' : ' pt';
      return el('label', { class: 'wd-spin', 'data-cmd': id }, el('span', null, L(id)),
        el('input', { type: 'number', class: 'wd-num', min: 0, step: /^indent/.test(id) ? 1.27 : 6, value: String(Math.round(val * 100) / 100), 'aria-label': L(id) + unit, readonly: zone ? true : null,
          onfocus: () => zone && cmd(id), onchange: e => cmd(id + ':' + e.target.value) }), el('span', { class: 'wd-unit' }, unit.trim()));
    }
    // a button: large (icon above, label under), small (icon and label), icon alone, or a letter; a menu adds the arrow,
    // a split button keeps its main part apart from the arrow that opens the menu
    function button(i, size) {
      const tip = i.k === 'glyph' ? L(i.id + 'T') : L(i.label || i.id), main = i.main || (i.menu ? null : i.id);
      const face = (withLabel = true) => [
        i.k === 'glyph' ? el('b', { class: 'wd-glyph ' + i.id }, L(i.id)) : icon(i.icon || (i.main && !i.menu ? i.main : i.id), size === 'big'),
        i.bar ? el('i', { class: 'wd-bar', style: `background:${i.bar}` }) : null,
        withLabel && (size === 'big' || size === 'small') ? el('span', { class: 'wd-lbl' }, L(i.label || i.id)) : null];
      const cls = 'wd-cmd ' + size + (isOn(main) ? ' on' : '');
      const pressed = PRESSABLE.includes(main) ? String(!!isOn(main)) : null;
      if (i.k === 'grid') return el('button', { type: 'button', class: cls + ' menu', 'data-cmd': 'table', title: tip, onmousedown: keep, onclick: e => tableMenu(e.currentTarget) }, face(), el('span', { class: 'wd-chev' }));
      if (i.menu && i.main) return el('span', { class: 'wd-split ' + size },
        el('button', { type: 'button', class: cls, 'data-cmd': i.main, title: tip, 'aria-label': tip, 'aria-pressed': pressed, onmousedown: keep, onclick: () => cmd(i.main) }, face(size !== 'big')),
        el('button', { type: 'button', class: 'wd-cmd menu arrow ' + size, 'data-cmd': i.id, title: L(i.id), 'aria-label': L(i.id), onmousedown: keep, onclick: e => openMenu(e.currentTarget, i.id, i.menu) }, size === 'big' ? el('span', { class: 'wd-lbl' }, L(i.label || i.id)) : null, el('span', { class: 'wd-chev' })));
      if (i.menu) return el('button', { type: 'button', class: cls + ' menu', 'data-cmd': i.id, title: tip, 'aria-label': size === 'icon' ? tip : null, onmousedown: keep, onclick: e => openMenu(e.currentTarget, i.id, i.menu) }, face(), el('span', { class: 'wd-chev' }));
      return el('button', { type: 'button', class: cls, 'data-cmd': i.id, title: tip, 'aria-label': size === 'icon' ? tip : null, 'aria-pressed': pressed, onmousedown: keep, onclick: () => cmd(i.id) }, face());
    }
    // the Styles gallery: a row of previews, the arrows move it one row, More opens the whole list
    function gallery() {
      const pp = curPara(), perRow = 3, rowsN = Math.ceil(STYLE_IDS.length / perRow);
      const tiles = STYLE_IDS.map(s => el('button', { type: 'button', class: 'wd-style s-' + s.replace(/\s/g, '') + (pp.style === s ? ' on' : ''), 'data-cmd': 'style:' + s, title: L(s), onmousedown: keep, onclick: () => cmd('style:' + s) },
        el('span', { class: 'wd-sprev' }, s === 'Title' ? 'AaB' : /^Heading/.test(s) ? 'AaBbC' : 'AaBbCcDc'), el('span', { class: 'wd-sname' }, L(s))));
      const strip = el('div', { class: 'wd-gstrip', style: `--row:${styleRow}` }, tiles);
      const nav = (dir, id) => el('button', { type: 'button', class: 'wd-gnav', title: L(id), 'aria-label': L(id), disabled: dir < 0 ? styleRow === 0 : styleRow >= rowsN - 1, onmousedown: keep, onclick: () => { styleRow = Math.max(0, Math.min(rowsN - 1, styleRow + dir)); drawRibbon(); } }, icon(dir < 0 ? 'chevUp' : 'chevDown'));
      return el('div', { class: 'wd-gallery' }, el('div', { class: 'wd-gwin' }, strip), el('div', { class: 'wd-gnavs' }, nav(-1, 'up'), nav(1, 'down'),
        el('button', { type: 'button', class: 'wd-gnav more', title: L('moreStyles'), 'aria-label': L('moreStyles'), onmousedown: keep, onclick: e => openMenu(e.currentTarget, 'style', STYLE_IDS) }, icon('chevDown'))));
    }
    function openMenu(anchor, id, items) {
      if (menu === id) { closePop(); return; }
      menu = id; pop.hidden = false; pop.className = 'wd-pop menu';
      pop.replaceChildren(...items.map(k => k === '-' ? el('hr') : el('button', { type: 'button', class: 'wd-mi', 'data-cmd': id + ':' + k, onmousedown: keep, onclick: () => { closePop(); cmd(id + ':' + k); } },
        id === 'hl' || id === 'fontColor' ? el('span', { class: 'wd-sw', style: `background:${id === 'hl' ? (HL[k] || 'transparent') : (COLORS[k] || 'currentColor')}` }) : null,
        id === 'spacing' ? (lang === 'fr' ? k.replace('.', ',') : k) : L(id === 'fontColor' && k === 'green' ? 'fcGreen' : k))));
      place(anchor);
    }
    function tableMenu(anchor) {   // the grid picker: hover a size, click it
      if (zone) { cmd('table'); return; }
      menu = 'table'; pop.hidden = false; pop.className = 'wd-pop menu';
      const label = el('div', { class: 'wd-tlabel' }, L('insertTable')), grid = el('div', { class: 'wd-tgrid' });
      for (let r = 1; r <= 6; r++) for (let c = 1; c <= 8; c++) grid.append(el('button', { type: 'button', class: 'wd-tcell', 'data-rc': r + 'x' + c, 'aria-label': `${c} × ${r}`, onmousedown: keep,
        onmouseenter: () => { label.textContent = `${L('table')} ${c} × ${r}`; grid.querySelectorAll('.wd-tcell').forEach(b => { const [rr, cc] = b.dataset.rc.split('x').map(Number); b.classList.toggle('on', rr <= r && cc <= c); }); },
        onclick: () => { closePop(); cmd(`tableSize:${r}x${c}`); } }));
      pop.replaceChildren(label, grid); place(anchor);
    }
    function place(anchor, x, y) {
      const r = root.getBoundingClientRect(); pop.style.transform = '';
      if (anchor) { const a = anchor.getBoundingClientRect(); x = a.left - r.left; y = a.bottom - r.top + 4; } else { x -= r.left; y -= r.top; }
      pop.style.left = Math.max(4, Math.min(x, r.width - pop.offsetWidth - 4)) + 'px'; pop.style.top = Math.max(4, Math.min(y, r.height - pop.offsetHeight - 4)) + 'px';
    }
    const closePop = () => { menu = null; pop.hidden = true; pop.className = 'wd-pop'; pop.replaceChildren(); };

    /* ---------- File: the backstage view ---------- */
    function openBack(pane) { closePop(); backPane = pane; back.hidden = false; drawBack(); }
    function closeBack() { if (back.hidden) return; back.hidden = true; backPane = null; back.replaceChildren(); }
    function drawBack() {
      const navEl = el('nav', { class: 'wd-bsnav' },
        el('button', { type: 'button', class: 'wd-bsi wd-bsback', title: L('back'), 'aria-label': L('back'), onmousedown: keep, onclick: closeBack }, icon('back')),
        BACKSTAGE.map(id => id === '-' ? el('hr') : el('button', { type: 'button', class: 'wd-cmd wd-bsi' + (backPane === id ? ' on' : ''), 'data-cmd': id, onmousedown: keep, onclick: () => cmd(id) },
          icon({ bsHome: 'home', bsNew: 'new', bsOpen: 'open', bsClose: 'close', bsAccount: 'account' }[id] || id), L(id))));
      const tile = (id, desc) => el('button', { type: 'button', class: 'wd-cmd wd-bstile', 'data-cmd': id, onmousedown: keep, onclick: () => cmd(id) }, icon(id, true), el('span', null, el('b', null, L(id)), desc ? el('small', null, L(desc)) : null));
      const pane = backPane === 'print' ? [el('div', { class: 'wd-bsprint' }, el('div', null, el('button', { type: 'button', class: 'wd-cmd wd-bsbig', 'data-cmd': 'printGo', onmousedown: keep, onclick: () => cmd('printGo') }, icon('print', true), L('printGo')),
            el('label', { class: 'wd-row' }, L('copies'), el('input', { class: 'wd-in', type: 'number', min: 1, value: 1, style: 'width:64px' })), el('div', { class: 'wd-bshint' }, L('printer'))),
          el('div', { class: 'wd-bsprev' }, d.blocks.filter(b => b.k === 'p').slice(0, 14).map(b => el('div', { class: 'st-' + b.style.replace(/\s/g, '') }, WDM.text(b) || ' '))))]
        : backPane === 'export' ? [tile('pdf', 'pdfD')]
        : backPane === 'save' || backPane === 'saveAs' ? [tile('thisPC'), tile('browse')]
        : backPane === 'bsNew' || backPane === 'bsHome' ? [tile('blankDoc'), el('h3', null, L('recent')), el('p', { class: 'wd-bshint' }, L('noRecent'))]
        : backPane === 'bsOpen' ? [el('h3', null, L('recent')), el('p', { class: 'wd-bshint' }, L('noRecent'))]
        : backPane === 'share' ? [tile('share', 'shareD')]
        : backPane === 'bsAccount' ? [el('p', { class: 'wd-bshint' }, L('accountD'))]
        : backPane === 'options' ? [el('p', { class: 'wd-bshint' }, L('optionsD'))]
        : [el('div', { class: 'wd-bsdoc' }, 'Document1'), tile('protect', 'protectD'), tile('inspect', 'inspectD'), tile('history', 'historyD')];
      back.replaceChildren(navEl, el('section', { class: 'wd-bspane' }, el('h2', null, L(backPane === 'bsHome' ? 'bsHome' : backPane)), pane));
    }

    /* ---------- commands ---------- */
    const BACK_PANES = ['bsHome', 'bsNew', 'bsOpen', 'info', 'save', 'saveAs', 'print', 'share', 'export', 'bsAccount', 'options'];
    function cmd(id) {
      if (zone) { flash(id); if (BACK_PANES.includes(id)) { backPane = id; drawBack(); } opts.onZone && opts.onZone(id); return; }
      const [base, arg] = id.split(/:(.*)/s); const rg = range();
      if (BACK_PANES.includes(base) && !back.hidden) { backPane = base; drawBack(); if (base === 'save') say(L('saved')); return; }
      switch (base) {
        case 'bold': return run('toggle', rg, 'b'); case 'italic': return run('toggle', rg, 'i'); case 'underline': return run('toggle', rg, 'u'); case 'strike': return run('toggle', rg, 's');
        case 'font': return run('fmt', rg, { font: arg === 'Aptos' ? null : arg });
        case 'size': return run('fmt', rg, { size: +arg === 11 ? null : +arg });
        case 'grow': case 'shrink': { const s = cur().size || 11, k = SIZES.indexOf(s), n = base === 'grow' ? SIZES[Math.min(SIZES.length - 1, (k < 0 ? 3 : k) + 1)] : SIZES[Math.max(0, (k < 0 ? 3 : k) - 1)]; return run('fmt', rg, { size: n === 11 ? null : n }); }
        case 'hl': return run('fmt', rg, { hl: arg === 'noColor' ? null : HL[arg] });
        case 'fontColor': return run('fmt', rg, { color: arg === 'auto' ? null : COLORS[arg] });
        case 'clearFmt': return run('clearFmt', rg);
        case 'changeCase': return ['upper', 'lower', 'capital'].includes(arg) ? run('caseTo', rg, arg) : say(L('na'));
        case 'bullets': return run('list', rg, 'bullet'); case 'numbering': return run('list', rg, 'number');
        case 'bulletLib': return run('para', rg, { list: arg === 'bNone' ? null : 'bullet' });
        case 'numberLib': return run('para', rg, { list: arg === 'nNone' ? null : 'number' });
        case 'indent': return run('indent', rg, 1); case 'outdent': return run('indent', rg, -1);
        case 'indentL': return arg != null ? run('para', rg, { indent: Math.max(0, Math.min(6, Math.round(+arg / 1.27))) }) : null;
        case 'alignLeft': return run('para', rg, { align: null }); case 'center': return run('para', rg, { align: 'center' }); case 'alignRight': return run('para', rg, { align: 'right' }); case 'justify': return run('para', rg, { align: 'justify' });
        case 'spacing': return run('para', rg, { spacing: +arg === 1.15 ? null : +arg });
        case 'style': return run('style', rg, arg);
        case 'marks': return run('marks', !d.marks);
        case 'replace': return replaceDialog(); case 'find': return findDialog();
        case 'fontDlg': return fontDialog(rg); case 'paraDlg': return paraDialog(rg);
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
        case 'zoom': return arg != null ? run('zoom', Math.max(10, Math.min(500, Math.round(+arg)))) : zoomDialog();
        case 'zoom100': return run('zoom', 100); case 'onePage': return run('zoom', 75); case 'pageWidth': return run('zoom', 125);
        case 'zoomOut': return run('zoom', Math.max(10, d.zoom - 10)); case 'zoomIn': return run('zoom', Math.min(500, d.zoom + 10));
        case 'ruler': ruler = !ruler; return draw(); case 'navPane': nav = !nav; return draw();
        case 'wordCount': return countDialog();
        case 'undo': return doUndo(); case 'redo': return doRedo();
        case 'cut': case 'copy': return document.execCommand(base);
        case 'paste': case 'pasteOpts': return say(L('ctrlV'));
        case 'save': return say(L('saved'));
        case 'printGo': return say(L('noPrinter'));
        case 'bsClose': return closeBack();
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
      const first = pop.querySelector('input, select'); if (first) { first.focus(); if (first.select) first.select(); }
      pop.onkeydown = e => { if (e.key === 'Enter' && e.target.nodeName !== 'SELECT') { e.preventDefault(); okB.click(); } if (e.key === 'Escape') closePop(); };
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
    const sel = (label, value, options) => el('label', null, L(label), el('select', { class: 'wd-in', 'aria-label': L(label) }, options.map(([v, t]) => el('option', { value: v, selected: v === value }, t))));
    function fontDialog(rg) {   // Font (Ctrl+D): font, style, size, colour, underline, strikethrough, all caps, with a preview
      const f = cur(), style = f.b && f.i ? 'bi' : f.b ? 'b' : f.i ? 'i' : 'r';
      const fFont = sel('fontL', f.font || 'Aptos', ['Aptos', 'Calibri', 'Arial', 'Times New Roman', 'Georgia'].map(n => [n, n])), fStyle = sel('styleL', style, [['r', L('regular')], ['i', L('italicS')], ['b', L('boldS')], ['bi', L('boldItalic')]]);
      const fSize = sel('sizeL', String(f.size || 11), SIZES.map(n => [String(n), String(n)])), fColor = sel('colorL', Object.keys(COLORS).find(k => COLORS[k] === f.color) || 'auto', ['auto', 'red', 'blue', 'green', 'orange'].map(k => [k, L(k)]));
      const fUnder = sel('underlineL', f.u ? 'single' : 'none', [['none', L('uNone')], ['single', L('uSingle')]]);
      const strike = el('input', { type: 'checkbox', checked: !!f.s }), caps = el('input', { type: 'checkbox', checked: !!f.caps });
      const prev = el('div', { class: 'wd-fprev' }, 'AaBbYyZz');
      const v = x => x.querySelector('select').value;
      const show = () => { const s = v(fStyle); Object.assign(prev.style, { fontFamily: `'${v(fFont)}',sans-serif`, fontWeight: s.includes('b') ? '700' : '400', fontStyle: s.includes('i') ? 'italic' : 'normal', textDecoration: [v(fUnder) === 'single' && 'underline', strike.checked && 'line-through'].filter(Boolean).join(' ') || 'none', color: COLORS[v(fColor)] || '', textTransform: caps.checked ? 'uppercase' : 'none', fontSize: Math.min(28, +v(fSize) + 4) + 'px' }); };
      const body = el('div', { class: 'wd-dlg-c wd-grid2', oninput: show, onchange: show }, fFont, fStyle, fSize, fColor, fUnder,
        el('fieldset', null, el('legend', null, L('effectsL')), el('label', { class: 'wd-row' }, strike, L('strikeL')), el('label', { class: 'wd-row' }, caps, L('capsL'))),
        el('div', { class: 'wd-span2' }, el('div', { class: 'wd-dlg-s' }, L('previewL')), prev));
      dlg(L('font'), body, () => { const s = v(fStyle), size = +v(fSize);
        run('fmt', rg, { font: v(fFont) === 'Aptos' ? null : v(fFont), size: size === 11 ? null : size, color: COLORS[v(fColor)] || null, b: s.includes('b') || null, i: s.includes('i') || null, u: v(fUnder) === 'single' || null, s: strike.checked || null, caps: caps.checked || null }); });
      show();
    }
    function paraDialog(rg) {   // Paragraph: alignment, left indent, line spacing
      const pp = curPara();
      const fAlign = sel('alignL', pp.align || 'left', [['left', L('leftA')], ['center', L('centered')], ['right', L('rightA')], ['justify', L('justified')]]);
      const fIndent = el('label', null, L('indentLeft'), el('input', { class: 'wd-in', type: 'number', min: 0, max: 7.62, step: 1.27, value: String(Math.round((pp.indent || 0) * 127) / 100) }));
      const fSp = sel('lineSp', String(pp.spacing || 1.15), [['1', L('sp1')], ['1.15', L('sp115')], ['1.5', L('sp15')], ['2', L('sp2')], ['3', L('sp3')]]);
      dlg(L('gPara'), el('div', { class: 'wd-dlg-c' }, fAlign, fIndent, fSp), () => { const a = fAlign.querySelector('select').value, sp = +fSp.querySelector('select').value;
        run('para', rg, { align: a === 'left' ? null : a, indent: Math.max(0, Math.min(6, Math.round(+fIndent.querySelector('input').value / 1.27))), spacing: sp === 1.15 ? null : sp }); });
    }
    function zoomDialog() {
      const opts2 = [200, 150, 125, 100, 75, 50], pct = el('input', { class: 'wd-in', type: 'number', min: 10, max: 500, value: d.zoom });
      dlg(L('zoom'), el('div', { class: 'wd-dlg-c' }, el('div', { class: 'wd-dlg-s' }, L('zoomTo')),
        el('div', { class: 'wd-radios' }, opts2.map(z => el('label', { class: 'wd-row' }, el('input', { type: 'radio', name: 'wdz', value: z, checked: d.zoom === z, onchange: () => { pct.value = z; } }), z + ' %'))),
        el('label', { class: 'wd-row' }, L('percent'), pct)), () => { cmd('zoom:' + pct.value); });
    }

    /* ---------- the page ---------- */
    const body = el('div', { class: 'wd-body', contenteditable: zone ? 'false' : 'true', spellcheck: 'false', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Document' });
    const pageEl = el('div', { class: 'wd-page' }), headEl = el('div', { class: 'wd-hf head' }), footEl = el('div', { class: 'wd-hf foot' }), notesEl = el('div', { class: 'wd-notes' });
    pageEl.append(headEl, body, notesEl, footEl);
    const rulerEl = el('div', { class: 'wd-ruler', 'aria-hidden': 'true' }, Array.from({ length: 19 }, (_, k) => el('span', { style: `--n:${k + 1}` }, k + 1)));
    const navEl = el('div', { class: 'wd-nav' }); canvas.append(navEl, el('div', { class: 'wd-sheet' }, rulerEl, pageEl));
    const pagesOf = () => 1 + d.blocks.filter(b => b.k === 'break').length;
    function drawPage() {
      const pg = d.page;
      pageEl.className = `wd-page ${pg.orient} m-${pg.margins} sz-${pg.size} v-${d.view}` + (d.marks ? ' marks' : '');
      rulerEl.className = `wd-ruler ${pg.orient} m-${pg.margins} v-${d.view}`;
      pageEl.style.setProperty('--cols', pg.cols);
      root.style.setProperty('--wz', d.zoom / 100);
      headEl.textContent = d.header + (d.pageNum === 'top' ? (d.header ? '   ' : '') + '1' : '');
      footEl.textContent = d.footer + (d.pageNum === 'bottom' ? (d.footer ? '   ' : '') + '1' : '');
      headEl.classList.toggle('empty', !headEl.textContent); footEl.classList.toggle('empty', !footEl.textContent);
      notesEl.replaceChildren(...d.notes.map((n, i) => el('div', null, el('sup', null, i + 1), ' ', n.t)));
      body.replaceChildren(...d.blocks.map((b, i) => block(b, i)));
      body.style.columnCount = pg.cols > 1 ? pg.cols : '';
      rulerEl.hidden = !ruler;
      navEl.hidden = !nav; navEl.replaceChildren(...d.blocks.filter(b => b.k === 'p' && /^Heading/.test(b.style)).map(b => el('div', { class: 'wd-navi ' + b.style.replace(' ', '') }, WDM.text(b))));
    }
    function block(b, i) {
      if (b.k === 'p') {
        const p = el('p', { 'data-b': i, class: ['st-' + b.style.replace(/\s/g, ''), b.align ? 'al-' + b.align : '', b.list ? 'li-' + b.list : '', b.indent ? 'in-' + b.indent : ''].filter(Boolean).join(' '), style: b.spacing ? `--sp:${b.spacing}` : null });
        if (b.list === 'number') p.dataset.n = numberOf(i);
        let o = 0;
        for (const r of b.runs) {
          const st = []; if (r.color) st.push(`color:${r.color}`); if (r.hl) st.push(`background:${r.hl}`); if (r.size) st.push(`font-size:${r.size / 11}em`); if (r.font) st.push(`font-family:'${r.font}',serif`);
          p.append(el('span', { 'data-o': o, class: [r.b && 'b', r.i && 'i', r.u && 'u', r.s && 's', r.caps && 'caps'].filter(Boolean).join(' ') || null, style: st.join(';') || null }, r.t)); o += r.t.length;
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
      const map = { b: 'bold', g: 'bold', i: 'italic', u: 'underline', e: 'center', l: 'alignLeft', r: 'alignRight', j: 'justify', d: 'fontDlg' };
      if (k === 'enter') { e.preventDefault(); return cmd('pageBreak'); }
      if (k === 'z') { e.preventDefault(); return doUndo(); } if (k === 'y') { e.preventDefault(); return doRedo(); }
      if (map[k] && !e.shiftKey && !e.altKey) { e.preventDefault(); return cmd(map[k]); }
    });
    body.addEventListener('copy', e => { const s = getSelection(); e.clipboardData.setData('text/plain', s.toString()); e.preventDefault(); });
    body.addEventListener('cut', e => { const s = getSelection(); e.clipboardData.setData('text/plain', s.toString()); e.preventDefault(); const rg = range(); snap(); const at = WDM.op(d, 'remove', rg); draw(); setSel({ a: at, b: at }); });
    body.addEventListener('mousedown', e => { if (picked != null && !e.target.closest('.wd-obj')) { picked = null; drawPage(); } });   // a click in the text unselects the picture
    // the right-click menu, as in Word: cut, copy, paste, Font…, Paragraph…, and more
    body.addEventListener('contextmenu', e => {
      if (e.target.closest('td')) return;
      e.preventDefault(); range(); menu = 'ctx'; pop.hidden = false; pop.className = 'wd-pop menu ctx';
      pop.replaceChildren(...CONTEXT.map(id => id === '-' ? el('hr') : el('button', { type: 'button', class: 'wd-mi', 'data-cmd': id, onmousedown: keep, onclick: () => { closePop(); cmd(id); } },
        icon({ pasteOpts: 'paste', searchSel: 'search', synonyms: 'thesaurus', ctxTranslate: 'translate', ctxLink: 'link', ctxComment: 'newComment', fontDlg: 'wordArt', paraDlg: 'marks' }[id] || id), L(id === 'pasteOpts' ? 'pasteOpts' : id))));
      place(null, e.clientX, e.clientY);
    });
    function doUndo() { const u = undo.pop(); if (!u) return; redo.push(JSON.stringify(d)); d = JSON.parse(u); draw(); }
    function doRedo() { const r = redo.pop(); if (!r) return; undo.push(JSON.stringify(d)); d = JSON.parse(r); draw(); }

    /* ---------- the status bar: page and words, language, accessibility; the views and the zoom slider ---------- */
    // the slider is Word's: 10 % at the left, 100 % in the middle, 500 % at the right
    const toSlider = z => z <= 100 ? (z - 10) / 90 * 50 : 50 + (z - 100) / 400 * 50, fromSlider = v => Math.round(v <= 50 ? 10 + v / 50 * 90 : 100 + (v - 50) / 50 * 400);
    function drawStatus() {
      const sb = (id, label) => el('button', { type: 'button', class: 'wd-cmd wd-sb' + (isOn(id) ? ' on' : ''), 'data-cmd': id, title: L(id), 'aria-label': L(id), onmousedown: keep, onclick: () => cmd(id) }, icon(id), label ? el('span', null, L(label)) : null);
      const slider = el('input', { type: 'range', class: 'wd-zslider', min: 0, max: 100, step: 1, value: toSlider(d.zoom), 'aria-label': L('zoomLevel'), disabled: zone ? true : null, onchange: e => cmd('zoom:' + fromSlider(+e.target.value)) });
      status.replaceChildren(
        el('span', null, L('page').replace('{p}', '1').replace('{n}', pagesOf())), el('span', null, `${WDM.words(d)} ${L('words')}`),
        el('span', { class: 'wd-sbx' }, icon('proof')), el('span', { class: 'wd-sbx' }, L('langName')), el('span', { class: 'wd-sbx wd-sbm' }, L('predictions')), el('span', { class: 'wd-sbx' }, icon('access'), L('accessOk')),
        el('span', { class: 'wd-sbr' }, sb('focus', 'focus'), sb('readMode'), sb('printLayout'), sb('webLayout'), sb('zoomOut'), slider, sb('zoomIn'), el('button', { type: 'button', class: 'wd-cmd wd-sb z', 'data-cmd': 'zoom', onmousedown: keep, onclick: () => cmd('zoom') }, d.zoom + ' %')));
    }
    function draw() { drawTabs(); drawRibbon(); drawPage(); drawStatus(); if (!back.hidden) drawBack(); }
    root.addEventListener('mousedown', e => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('.wd-cmd.menu')) closePop(); });
    root.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!pop.hidden) closePop(); else if (!back.hidden) closeBack(); });
    document.addEventListener('keydown', escOut); function escOut(e) { if (e.key === 'Escape' && menu && !root.contains(document.activeElement)) closePop(); }
    draw();
    if (start.select) { const f = WDM.find(d, start.select); if (f) requestAnimationFrame(() => setSel(f)); }
    return {
      model: () => d, root,
      reset() { d = WDM.doc(start); undo.length = 0; redo.length = 0; picked = null; last = { a: { p: 0, o: 0 }, b: { p: 0, o: 0 } }; closePop(); closeBack(); draw(); },
      commit() {}, select: setSel,
      destroy() { document.removeEventListener('selectionchange', onSel); document.removeEventListener('keydown', escOut); root.remove(); },
    };
  }
  function label(id) {
    const lang = document.documentElement.lang === 'fr' ? 'fr' : 'en', L = k => T[lang][k] ?? T.en[k] ?? k;
    const [a, b] = String(id).split(/:(.*)/s);
    const name = x => (['bold', 'italic', 'underline', 'strike'].includes(x) ? L(x + 'T') : L(x)).replace(/ \(Ctrl\+.\)$/, '');
    if (a === 'fontColor' && b === 'green') return name(a) + ' › ' + L('fcGreen');
    if (a === 'style') return L('gStyles') + ' › ' + L(b);
    if (a === 'tableSize') return L('table') + ' › ' + b.replace('x', ' × ');
    return b ? name(a) + ' › ' + (a === 'spacing' && lang === 'fr' ? b.replace('.', ',') : name(b)) : name(a);
  }
  return { mount, check: WDM.check, label, name: 'Word', COMMANDS };
})();
