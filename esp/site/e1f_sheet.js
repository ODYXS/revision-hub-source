/* Spanish: the cheat sheet, a page for each unit (RH.learn.sheet; the PDFs of tools/sheets/make.py). Condensed from Learn (e1c_units.js), nothing added:
   [English, French], or the course's own Spanish as it is. vocab: a list of e1b_vocab.js as the table; or rows (label, head, rows). */
const SHEET = {
  u1: { pts: [
    ['Empresa: a company, run in a formal and repeated way, with a volume of operations. Negocio: a business, any activity that makes money.', 'Empresa : une entreprise, menée de façon formelle et répétée, avec un volume d\'opérations. Negocio : une affaire, toute activité qui rapporte de l\'argent.'],
    'RAE: «unidad de organización dedicada a actividades industriales, mercantiles o de prestación de servicios con fines lucrativos».',
    ['A company is made of capital, trabajo and conocimiento.', 'Une entreprise est faite de capital, trabajo et conocimiento.'],
    'Ahorro = ingresos − gastos.',
    ['Beneficio: income is above expenses. Pérdida: expenses are above income.', 'Beneficio : les revenus dépassent les dépenses. Pérdida : les dépenses dépassent les revenus.']],
    look: [{ h: 'Do not mix up', split: [0, 4] }], vocab: 'eco' },
  u2: { pts: [
    ['A characteristic takes the present: Mercadona está presente en 46 provincias.', 'Une caractéristique se met au présent : Mercadona está presente en 46 provincias.'],
    ['A dated event takes the past: Mercadona nació en 1977. Tuenti fue creada en 2006.', 'Un événement daté se met au passé : Mercadona nació en 1977. Tuenti fue creada en 2006.'],
    ['A habit in the past: Los usuarios se conectaban unas dos o tres veces al día.', 'Une habitude passée : Los usuarios se conectaban unas dos o tres veces al día.'],
    ['A plan takes the future: Bigas Luna elegirá aquellos vídeos…', 'Un projet se met au futur : Bigas Luna elegirá aquellos vídeos…']],
    label: ['The three companies', 'Les trois entreprises'], head: [['Company', 'Entreprise'], ['Facts', 'Faits']], rows: [
      ['Mercadona', 'Valencia · supermercados · 1977 · 1.445 supermercados en 46 provincias · unas 70.000 personas'],
      ['Tous', 'Barcelona · joyería y complementos · 1920 · 45 países y casi 400 tiendas'],
      ['Tuenti', 'Madrid · red social · 2006 · 5,1 millones de usuarios a principios de 2009']] },
  u3: { pts: [
    ['Before: a celebrity in the ad (Shakira, 3.5 million euros). In 2012: consumers become participants (prosumers) and upload a video to YouTube.', 'Avant : une célébrité dans la pub (Shakira, 3,5 millions d\'euros). En 2012 : les consommateurs deviennent participants (prosumers) et publient une vidéo sur YouTube.'],
    ['The cause, for the author: the economic crisis and the cost of a celebrity.', 'La cause, selon l\'auteur : la crise économique et le coût d\'une célébrité.'],
    ['The agency is JWT Spain; the director Bigas Luna chooses the videos.', 'L\'agence est JWT Spain ; le réalisateur Bigas Luna choisit les vidéos.'],
    ['3,000 euros for each video chosen, a grant of 20,000 euros for the best one.', '3 000 euros par vidéo choisie, une bourse de 20 000 euros pour la meilleure.']], vocab: 'frei' },
  u4: { pts: [
    ['To present a job: En dependencia del Director General… · Se responsabiliza de… · Se encarga de… · Tiene a su cargo…', 'Pour présenter un poste : En dependencia del Director General… · Se responsabiliza de… · Se encarga de… · Tiene a su cargo…'],
    ['The empresario is the owner or manager of a company: inversor, emprendedor, director.', 'L\'empresario est le propriétaire ou le dirigeant d\'une entreprise : inversor, emprendedor, director.'],
    ['Six areas: administration and finance, RR.HH., projects, IT, production, sales and marketing.', 'Six domaines : administration et finance, RR.HH., projets, informatique, production, ventes et marketing.']], vocab: 'org' },
  u5: { pts: [
    'El sector terciario incluye servicios como la educación y la atención médica.',
    'Las PYMES son una fuente importante de empleo y promueven la diversificación en el mercado.',
    'La inversión en la sanidad es esencial para garantizar la calidad de vida de la población y el rendimiento laboral.'], vocab: 'fab' },
  u6: { pts: [
    ['By size: number of employees and yearly turnover (volumen de negocios).', 'Selon la taille : nombre de salariés et chiffre d\'affaires annuel (volumen de negocios).'],
    ['By capital: privada, pública, mixta. By purpose: con ánimo de lucro, sin ánimo de lucro.', 'Selon le capital : privada, pública, mixta. Selon la finalité : con ánimo de lucro, sin ánimo de lucro.'],
    ['By legal form: Sociedad Limitada (SL), Sociedad Anónima (SA), Cooperativa.', 'Selon la forme juridique : Sociedad Limitada (SL), Sociedad Anónima (SA), Cooperativa.'],
    ['A multinational needs more than exports: production and distribution in the other country.', 'Une multinationale ne se limite pas à exporter : il faut produire et distribuer dans l\'autre pays.']],
    label: ['Sizes, sectors and territory', 'Tailles, secteurs et territoire'], head: [['Type', 'Type'], ['What it is', 'Ce que c\'est']], rows: [
      ['Microempresa', 'menos de 10 empleados, hasta 2 millones €'], ['Pequeña empresa', 'menos de 50 empleados, hasta 10 millones €'], ['Mediana empresa', 'menos de 250 empleados, hasta 50 millones €'], ['Gran empresa', '250 empleados o más'],
      ['Sector primario', 'agricultura, ganadería, pesca, extracción de recursos naturales'], ['Sector secundario', 'industria, fabricación, construcción'], ['Sector terciario', 'comercio, transporte, turismo, banca, seguros'],
      ['Nacional', 'en distintos lugares de un mismo país'], ['Comunitaria', 'en varios países de la Unión Europea'], ['Multinacional', 'opera en países diferentes, con una base nacional'], ['Global', 'actúa en mercados interconectados a escala mundial']] },
  u7: { pts: [
    'Fortalecer la cultura organizacional.', 'Liderar la gestión del cambio.', 'Gestionar la escasez de talento.',
    ['Hybrid work and heavy workloads weaken commitment and the sense of belonging.', 'Le travail hybride et la charge de travail affaiblissent l\'engagement et le sentiment d\'appartenance.'],
    ['What attracts talent: the company\'s purpose, flexibility, professional development.', 'Ce qui attire les talents : la raison d\'être de l\'entreprise, la flexibilité, le développement professionnel.']], vocab: 'rrhh' },
  u8: { pts: [
    ['Before a noun, uno becomes un (masculine) or una (feminine): veintiún euros, veintiuna libras.', 'Devant un nom, uno devient un (masculin) ou una (féminin) : veintiún euros, veintiuna libras.'],
    ['The hundreds change with the noun: doscientos euros, doscientas libras. Ciento and cien do not.', 'Les centaines changent avec le nom : doscientos euros, doscientas libras. Ciento et cien ne changent pas.'],
    ['Three hundreds to watch: quinientos, setecientos, novecientos.', 'Trois centaines à surveiller : quinientos, setecientos, novecientos.'],
    ['1.000 is mil; 1.000.000 is un millón.', '1.000 se dit mil ; 1.000.000 se dit un millón.']],
    label: ['Numbers in words', 'Les nombres en lettres'], head: [['Number', 'Nombre'], ['In words', 'En lettres']], rows: [
      ['101', 'ciento uno'], ['201', 'doscientos uno / doscientas una'], ['1.001', 'mil uno'], ['1.100', 'mil cien'], ['2.000', 'dos mil'], ['1.000.100', 'un millón cien'], ['2.000.000', 'dos millones'],
      ['31 libras', 'treinta y una libras'], ['566 francos suizos', 'quinientos sesenta y seis francos suizos'], ['777 libras', 'setecientas setenta y siete libras'], ['%', 'por ciento'], [',', 'coma']] },
};
