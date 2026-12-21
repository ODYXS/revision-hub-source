/* Word and Excel: the cheat sheet (RH.learn.sheet; the PDFs of tools/sheets/make.py), a page for each exam domain. Condensed from b6_learn.js, nothing added:
   [English, French]. The table holds the domain's shortcuts, which come from b6_learn.js itself, unless rows gives another one (label, head and rows). */
const SHEET = {
  word: {
    env: { pts: [
      ['The File tab opens the Backstage view: open, save, print, share, export, options.', 'L\'onglet Fichier ouvre le mode Backstage : ouvrir, enregistrer, imprimer, partager, exporter, options.'],
      ['Print Layout is the normal view; Outline shows the headings as a structure, Read Mode hides the tools.', 'Le mode Page est l\'affichage normal ; le mode Plan montre les titres comme une structure, le mode Lecture masque les outils.'],
      ['The ¶ button shows spaces, tabs and paragraph marks.', 'Le bouton ¶ montre les espaces, les tabulations et les marques de paragraphe.'],
      ['.docx: a document. .dotx: a template. PDF: made with Export or Save As.', '.docx : un document. .dotx : un modèle. PDF : créé avec Exporter ou Enregistrer sous.'],
      ['A theme changes the colours, fonts and effects of the whole document at once.', 'Un thème change d\'un coup les couleurs, les polices et les effets de tout le document.'],
      ['The Accessibility Checker is in the Review tab.', 'Le vérificateur d\'accessibilité est dans l\'onglet Révision.']] },
    layout: { pts: [
      ['Page break: starts a new page. Section break: starts a part with its own margins, orientation, columns, headers and footers.', 'Saut de page : commence une nouvelle page. Saut de section : commence une partie avec ses propres marges, orientation, colonnes, en-têtes et pieds de page.'],
      ['Changing a style updates every paragraph that uses it.', 'Modifier un style met à jour tous les paragraphes qui l\'utilisent.'],
      ['Heading styles build the Navigation Pane and the table of contents.', 'Les styles de titre construisent le volet de navigation et la table des matières.'],
      ['First-line indent: only the first line moves in. Hanging indent: every line but the first moves in.', 'Retrait de première ligne : seule la première ligne rentre. Retrait suspendu : toutes les lignes sauf la première rentrent.'],
      ['Format Painter: one click for one use, a double click for several.', 'Reproduire la mise en forme : un clic pour une fois, un double clic pour plusieurs.'],
      ['To turn one page to landscape, put a section break before and after it.', 'Pour mettre une seule page en paysage, place un saut de section avant et après.']],
      look: [{ h: 'Do not mix up', split: [0, 3] }] },
    edit: { pts: [
      ['Footnote: at the bottom of the page. Endnote: at the end of the document.', 'Note de bas de page : en bas de la page. Note de fin : à la fin du document.'],
      ['Find and Replace can also search for a style, a font or a tab.', 'Rechercher et remplacer peut aussi chercher un style, une police ou une tabulation.'],
      ['Track Changes records each change with its author, to accept or reject.', 'Le suivi des modifications enregistre chaque changement avec son auteur, à accepter ou refuser.'],
      ['Compare and Combine merge two versions; Restrict Editing protects the document.', 'Comparer et Combiner fusionnent deux versions ; Restreindre la modification protège le document.'],
      ['In a list, Tab moves an item one level down, Shift + Tab one level up.', 'Dans une liste, Tab descend un élément d\'un niveau, Maj + Tab le remonte.'],
      ['Switch off Link to Previous for a section to have its own header.', 'Désactive Lier au précédent pour qu\'une section ait son propre en-tête.'],
      ['After changes, update the table of contents (F9).', 'Après des modifications, mets à jour la table des matières (F9).']],
      look: [{ h: 'Do not mix up', split: [0] }] },
    graphics: { pts: [
      ['In Line with Text, the default wrapping, treats a picture as a character.', 'Aligné sur le texte, l\'habillage par défaut, traite l\'image comme un caractère.'],
      ['Keep Lock Aspect Ratio on, or hold Shift, to avoid distortion.', 'Garde les proportions verrouillées, ou maintiens Maj, pour éviter la déformation.'],
      ['SmartArt turns a list into a diagram: process, cycle, hierarchy, pyramid…', 'SmartArt transforme une liste en schéma : processus, cycle, hiérarchie, pyramide…'],
      ['In a table, Tab in the last cell adds a row.', 'Dans un tableau, Tab dans la dernière cellule ajoute une ligne.'],
      ['Merge Cells joins cells, Split Cells divides them; AutoFit adjusts the widths.', 'Fusionner joint les cellules, Fractionner les divise ; Ajustement automatique règle les largeurs.'],
      ['Repeat Header Rows shows the header row again on each page.', 'Répéter les lignes d\'en-tête affiche de nouveau l\'en-tête sur chaque page.'],
      ['Alt Text describes a picture for screen readers.', 'Le texte de remplacement décrit une image pour les lecteurs d\'écran.']],
      label: ['Where to find it', 'Où le trouver'], head: [['Task', 'Tâche'], ['Tab', 'Onglet']], rows: [
        [['Crop, wrap text, remove the background', 'Rogner, habillage, supprimer l\'arrière-plan'], ['Picture Format', 'Format de l\'image']],
        [['Fill, outline and effects of a shape', 'Remplissage, contour et effets d\'une forme'], ['Shape Format', 'Format de la forme']],
        [['Table styles, borders and shading', 'Styles de tableau, bordures et trame'], ['Table Design', 'Création de tableau']],
        [['Insert, delete, merge, sort, formula', 'Insérer, supprimer, fusionner, trier, formule'], ['Layout (of the table)', 'Disposition (du tableau)']]] },
  },
  excel: {
    env: { pts: [
      ['A date is a number that Excel displays as a date.', 'Une date est un nombre qu\'Excel affiche comme une date.'],
      ['The fill handle copies a value or continues a series; Flash Fill (Ctrl + E) follows your example.', 'La poignée de recopie copie une valeur ou continue une série ; le remplissage instantané (Ctrl + E) suit ton exemple.'],
      ['Paste Special pastes only the values, the formats or the formulas, or transposes.', 'Le collage spécial ne colle que les valeurs, les formats ou les formules, ou transpose.'],
      ['Freeze Panes keeps rows or columns visible while scrolling.', 'Figer les volets garde des lignes ou des colonnes visibles pendant le défilement.'],
      ['Print Titles repeats rows or columns on every page; Print Area limits what prints.', 'Titres à imprimer répète des lignes ou des colonnes sur chaque page ; Zone d\'impression limite ce qui s\'imprime.'],
      ['.xlsx: a workbook. .xlsm: with macros. .csv: plain text with separators.', '.xlsx : un classeur. .xlsm : avec macros. .csv : du texte avec séparateurs.']] },
    functions: { pts: [
      ['Relative reference (A1): adapts when the formula is copied. Absolute reference ($A$1): stays fixed. Mixed reference ($A1, A$1): fixes the column or the row.', 'Référence relative (A1) : s\'adapte quand la formule est copiée. Référence absolue ($A$1) : reste fixe. Référence mixte ($A1, A$1) : fixe la colonne ou la ligne.'],
      ['A formula starts with =. F4 cycles through the forms of a reference.', 'Une formule commence par =. F4 fait défiler les formes d\'une référence.'],
      ['VLOOKUP needs FALSE for an exact match, and looks only to the right.', 'RECHERCHEV demande FAUX pour une correspondance exacte, et ne cherche que vers la droite.'],
      ['Text in a test goes between quotation marks.', 'Le texte dans un test se met entre guillemets.'],
      ['#DIV/0! division by zero, #NAME? unknown name, #REF! deleted reference, #VALUE! wrong type, #N/A not found, ##### column too narrow.', '#DIV/0! division par zéro, #NOM? nom inconnu, #REF! référence supprimée, #VALEUR! mauvais type, #N/A introuvable, ##### colonne trop étroite.']],
      look: [{ h: 'Do not mix up', tiles: 0 }],
      label: ['The functions', 'Les fonctions'], head: [['Function', 'Fonction'], ['What it does', 'Ce qu\'elle fait']], rows: [
        [['SUM, AVERAGE, MIN, MAX', 'SOMME, MOYENNE, MIN, MAX'], ['total, mean, smallest, largest', 'total, moyenne, plus petite, plus grande']],
        [['COUNT, COUNTA, COUNTBLANK', 'NB, NBVAL, NB.VIDE'], ['counts numbers, non-empty cells, empty cells', 'compte les nombres, les cellules non vides, les vides']],
        [['SUMIF(range; criterion; sum range)', 'SOMME.SI(plage; critère; plage_somme)'], ['total of the rows that meet a condition', 'total des lignes qui remplissent une condition']],
        [['COUNTIF(range; criterion)', 'NB.SI(plage; critère)'], ['number of cells that meet a condition', 'nombre de cellules qui remplissent une condition']],
        [['IF(test; if true; if false)', 'SI(test; si vrai; si faux)'], ['chooses between two results', 'choisit entre deux résultats']],
        [['AND, OR, NOT', 'ET, OU, NON'], ['all true, one true, the reverse', 'tous vrais, un seul vrai, l\'inverse']],
        [['IFERROR(formula; value)', 'SIERREUR(formule; valeur)'], ['a value of your choice instead of an error', 'une valeur de ton choix à la place d\'une erreur']],
        [['VLOOKUP(value; table; column; FALSE)', 'RECHERCHEV(valeur; table; colonne; FAUX)'], ['finds a value in the first column, returns another', 'cherche une valeur dans la première colonne, en renvoie une autre']],
        [['INDEX with MATCH', 'INDEX avec EQUIV'], ['a lookup that can also go to the left', 'une recherche qui peut aussi aller vers la gauche']],
        [['LEFT, RIGHT, MID, LEN, TRIM', 'GAUCHE, DROITE, STXT, NBCAR, SUPPRESPACE'], ['extract, length, extra spaces', 'extraire, longueur, espaces en trop']],
        [['TODAY(), NOW()', 'AUJOURDHUI(), MAINTENANT()'], ['update at each recalculation', 'se mettent à jour à chaque recalcul']]] },
    format: { pts: [
      ['A number format changes how a value is shown, not the value.', 'Un format de nombre change l\'affichage d\'une valeur, pas la valeur.'],
      ['0.25 in Percentage shows 25 %.', '0,25 en Pourcentage affiche 25 %.'],
      ['Wrap Text keeps long text in its cell; Merge & Center joins cells.', 'Renvoyer à la ligne automatiquement garde un texte long dans sa cellule ; Fusionner et centrer joint des cellules.'],
      ['Clear Formats removes the look and keeps the content.', 'Effacer les formats enlève la mise en forme et garde le contenu.'],
      ['A table (Ctrl + T) has filters and a style, and grows when data is added below.', 'Un tableau (Ctrl + T) a des filtres et un style, et s\'agrandit quand on ajoute des données en dessous.'],
      ['Conditional formatting follows the values: the colours change with the data.', 'La mise en forme conditionnelle suit les valeurs : les couleurs changent avec les données.'],
      ['To colour a whole row, use a formula such as =$B2>100.', 'Pour colorer toute une ligne, utilise une formule comme =$B2>100.']],
      label: ['Custom formats and shortcuts', 'Formats personnalisés et raccourcis'], head: [['Code or keys', 'Code ou touches'], ['Result', 'Résultat']], rows: [
        ['0.00', ['always two decimals', 'toujours deux décimales']], ['#,##0', ['a thousands separator', 'un séparateur de milliers']], ['0 "km"', ['a unit after the number', 'une unité après le nombre']],
        ['Ctrl + 1', ['Format Cells', 'Format de cellule']], [['Ctrl + Shift + %', 'Ctrl + Maj + %'], ['Percentage', 'Pourcentage']], ['Ctrl + T', ['Create a table', 'Créer un tableau']]] },
    data: { pts: [
      ['A filter hides rows without deleting them.', 'Un filtre masque des lignes sans les supprimer.'],
      ['Before sorting, select one cell or the whole table: a partial selection breaks the rows apart.', 'Avant de trier, sélectionne une cellule ou tout le tableau : une sélection partielle casse les lignes.'],
      ['Data Validation limits what can be typed: a list, a number, a date, a length.', 'La validation des données limite la saisie : une liste, un nombre, une date, une longueur.'],
      ['A PivotTable does not update by itself: use Refresh (Alt + F5).', 'Un tableau croisé dynamique ne se met pas à jour seul : utilise Actualiser (Alt + F5).'],
      ['Its source needs one header per column, no empty rows and no merged cells.', 'Sa source demande un en-tête par colonne, sans lignes vides ni cellules fusionnées.'],
      ['PivotTable areas: Filters, Columns, Rows, Values.', 'Zones du tableau croisé : Filtres, Colonnes, Lignes, Valeurs.']],
      label: ['Which tool?', 'Quel outil ?'], head: [['To', 'Pour'], ['Use', 'Utilise']], rows: [
        [['compare values', 'comparer des valeurs'], ['a column chart', 'un histogramme']], [['show a trend over time', 'montrer une évolution'], ['a line chart', 'une courbe']],
        [['show the parts of one whole', 'montrer les parts d\'un tout'], ['a pie chart', 'un graphique en secteurs']], [['show the link between two numbers', 'montrer le lien entre deux nombres'], ['a scatter chart', 'un nuage de points']],
        [['delete repeated rows', 'supprimer des lignes en double'], ['Remove Duplicates', 'Supprimer les doublons']], [['split a column', 'fractionner une colonne'], ['Text to Columns', 'Convertir']],
        [['add or remove the filters', 'ajouter ou enlever les filtres'], ['Ctrl + Shift + L', 'Ctrl + Maj + L']]] },
  },
};
