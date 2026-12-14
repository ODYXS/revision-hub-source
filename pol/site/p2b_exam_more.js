/* ================= Political Science: exam subjects 2 to 4 (p3_app.js draws them; p2_exam.js holds subject 1, the mock exam) =================
   Same format as the mock exam: Part 1 (8 points, two knowledge questions, 4 + 4) and Part 2 (12 points: an essay, or a fictional case
   study with five questions, 3 + 2 + 2 + 2 + 3). They are written from sessions 1 to 4 of the course (course-material/polsci/s1.txt to
   s4.txt): the course facts come from the slides, the countries, people and figures in the case studies are made up. The key ideas of
   every question are on the server (ask/exam_pol_rubric.mjs, same ids). Each paper is the same every time. */

// Subject 2: power, authority and legitimacy (session 4), politics (session 3), political science (session 3)
const POL_S2 = {
  id: 's2', short: { en: 'Power', fr: 'Pouvoir' },
  title: { en: 'Power, authority and legitimacy', fr: 'Pouvoir, autorité et légitimité' },
  part1: [
    { id: 's2q1', pts: 4, text: {
      en: `Q.1. Define "power", "authority" and "legitimacy" and explain how they relate to one another. Present Weber's three kinds of authority, with one example of each.`,
      fr: `Q.1. Définissez le « pouvoir », l'« autorité » et la « légitimité » et expliquez comment ils sont liés. Présentez les trois types d'autorité de Weber, avec un exemple de chacun.` } },
    { id: 's2q2', pts: 4, text: {
      en: `Q.2. What is the difference between political commentary and political science? Present the two main subdisciplines of political science and the two main approaches of empirical political science.`,
      fr: `Q.2. Quelle est la différence entre le commentaire politique et la science politique ? Présentez les deux grandes sous-disciplines de la science politique et les deux grandes démarches de la science politique empirique.` } },
  ],
  essay: { id: 's2essay', pts: 12, text: {
    en: `Topic 1 (essay): Discuss the following statement: "All politics is about power."`,
    fr: `Sujet 1 (dissertation) : Discutez l'affirmation suivante : « Toute la politique est affaire de pouvoir. »` } },
  caseIntro: { en: [
      `The Kingdom of Tavria is a parliamentary democracy of 8 million inhabitants. Over the past years, a growing number of Tavrians have the feeling that the traditional sources of order are weakening: surveys show falling trust in the family, the Church and the state, and a columnist of the national daily speaks of a "crisis of authority".`,
      `Against this background, the Tavrian parliament has passed the Flexible Working Hours Act, which allows employers to change an employee's working hours at short notice. The vote followed every procedure laid down in the constitution. The government presents the Act as the result of a negotiation between the Employers' Federation and the unions. In practice, the negotiation only dealt with how short-notice changes would be shared among employees: the unions' requests to discuss minimum notice periods and the employees' right to refuse such changes were left off the agenda by the Employers' Federation.`,
      `In Orbitex Group, the largest private company of the country, the chief executive sends this message to all staff: "At Orbitex, we empower our people, and empowerment does not stop at five o'clock. Those who grow with us are there when clients need them. Predictable hours are fine for those who are happy where they are." Many employees, including some who will lose out under the Act, repeat that asking for stable hours "shows a lack of ambition".`,
      `High-school and university students, joined by some teachers, occupy several schools to protest against the Act. The Minister of the Interior sends the police to clear one of them. A teachers' union leader declares: "When the state needs the police to be obeyed, its authority has already failed." Meanwhile, in the mountain villages of the north, people still follow the decisions of the council of village elders, simply because "this is how things have always been done". The opposition leader, Aurelio Brand, draws huge crowds, who follow him because of his personality and his gift for speeches, more than because of any programme.`,
      `The Prime Minister answers that the Act is legitimate: it was voted by a majority of members of parliament, it follows the constitution, and "the people elected us". The opposition replies that, although the Act is legal, it breaks the belief widely shared in Tavria that workers must be protected, and that turnout at the last election was only 41%. A poll published the same week shows that 49% of Tavrians aged 65 and over say it came very naturally to their father to exercise authority when they were children, against 18% of those aged 18 to 24.` ],
    fr: [
      `Le Royaume de Tavria est une démocratie parlementaire de 8 millions d'habitants. Depuis quelques années, de plus en plus de Tavriens ont le sentiment que les sources traditionnelles de l'ordre s'affaiblissent : les enquêtes montrent une confiance en baisse envers la famille, l'Église et l'État, et un chroniqueur du quotidien national parle d'une « crise de l'autorité ».`,
      `Dans ce contexte, le parlement tavrien a adopté la loi sur la flexibilité des horaires de travail, qui permet aux employeurs de modifier à court préavis les horaires d'un salarié. Le vote a respecté toutes les procédures prévues par la constitution. Le gouvernement présente la loi comme le fruit d'une négociation entre la Fédération des employeurs et les syndicats. En pratique, la négociation a seulement porté sur la façon de répartir entre les salariés les changements à court préavis : les demandes des syndicats de discuter des délais de préavis minimaux et du droit des salariés de refuser ces changements ont été écartées de l'ordre du jour par la Fédération des employeurs.`,
      `Chez Orbitex Group, la plus grande entreprise privée du pays, le directeur général envoie ce message à tout le personnel : « Chez Orbitex, nous donnons du pouvoir à nos collaborateurs, et cela ne s'arrête pas à cinq heures. Ceux qui grandissent avec nous sont là quand les clients ont besoin d'eux. Des horaires prévisibles, c'est très bien pour ceux qui sont heureux là où ils sont. » Beaucoup de salariés, y compris certains qui seront perdants avec la loi, répètent que demander des horaires stables « montre un manque d'ambition ».`,
      `Des lycéens et des étudiants, rejoints par quelques enseignants, occupent plusieurs établissements pour protester contre la loi. Le ministre de l'Intérieur envoie la police évacuer l'un d'eux. Un responsable d'un syndicat d'enseignants déclare : « Quand l'État a besoin de la police pour se faire obéir, son autorité a déjà échoué. » Pendant ce temps, dans les villages de montagne du nord, on suit toujours les décisions du conseil des anciens du village, simplement parce que « c'est ainsi que les choses se sont toujours faites ». Le chef de l'opposition, Aurelio Brand, attire des foules immenses, qui le suivent pour sa personnalité et son talent oratoire, plus que pour un programme.`,
      `Le Premier ministre répond que la loi est légitime : elle a été votée par une majorité de parlementaires, elle respecte la constitution, et « le peuple nous a élus ». L'opposition réplique que, même si la loi est légale, elle heurte la conviction largement partagée en Tavria que les travailleurs doivent être protégés, et que la participation à la dernière élection n'a été que de 41 %. Un sondage publié la même semaine montre que 49 % des Tavriens de 65 ans et plus disent qu'il était très naturel pour leur père d'exercer son autorité quand ils étaient enfants, contre 18 % des 18-24 ans.` ] },
  case: [
    { id: 's2c1', pts: 3, text: {
      en: `A - Power. Q.1. Lukes distinguishes three dimensions of power. Identify one example of each dimension in the case (decision-making power, agenda-setting power, ideological power) and explain your choices.`,
      fr: `A - Le pouvoir. Q.1. Lukes distingue trois dimensions du pouvoir. Identifiez dans le cas un exemple de chaque dimension (pouvoir de décision, pouvoir de mise à l'agenda, pouvoir idéologique) et expliquez vos choix.` } },
    { id: 's2c2', pts: 2, text: {
      en: `Q.2. Which meaning of power (power-over, power-with or power-to) best describes (a) the Employers' Federation in the negotiation and (b) the students and teachers occupying the schools together? Justify briefly.`,
      fr: `Q.2. Quel sens du pouvoir (pouvoir sur, pouvoir avec ou pouvoir de) décrit le mieux (a) la Fédération des employeurs dans la négociation et (b) les lycéens, étudiants et enseignants qui occupent ensemble les établissements ? Justifiez brièvement.` } },
    { id: 's2c3', pts: 2, text: {
      en: `Q.3. Apply Weber's three kinds of authority to the case: which kind does each of the following rely on: the Prime Minister, the council of village elders, Aurelio Brand?`,
      fr: `Q.3. Appliquez les trois types d'autorité de Weber au cas : sur quel type chacun des suivants s'appuie-t-il : le Premier ministre, le conseil des anciens du village, Aurelio Brand ?` } },
    { id: 's2c4', pts: 2, text: {
      en: `Q.4. Explain the teachers' union leader's statement with Arendt's distinction between authority, coercion and persuasion. Does the poll in the case prove that authority is disappearing in Tavria?`,
      fr: `Q.4. Expliquez la déclaration du responsable syndical à l'aide de la distinction d'Arendt entre autorité, coercition et persuasion. Le sondage du cas prouve-t-il que l'autorité disparaît en Tavria ?` } },
    { id: 's2c5', pts: 3, text: {
      en: `B - Legitimacy. Q.5. Is the Flexible Working Hours Act legitimate? Distinguish legitimacy from legality and discuss the arguments of the Prime Minister and of the opposition with Beetham's three conditions.`,
      fr: `B - La légitimité. Q.5. La loi sur la flexibilité des horaires de travail est-elle légitime ? Distinguez la légitimité de la légalité et discutez les arguments du Premier ministre et de l'opposition à l'aide des trois conditions de Beetham.` } },
  ],
};

// Subject 3: young voters (session 1), vague language (session 2), the scope of politics (session 3), state, government and nation (session 4)
const POL_S3 = {
  id: 's3', short: { en: 'State', fr: 'État' },
  title: { en: 'State, government and nation', fr: 'État, gouvernement et nation' },
  part1: [
    { id: 's3q1', pts: 4, text: {
      en: `Q.1. Young people abstain more from voting than the average voter. Present the three main "effects" that may explain this, and illustrate each one briefly.`,
      fr: `Q.1. Les jeunes s'abstiennent davantage que l'électeur moyen. Présentez les trois grands « effets » qui peuvent l'expliquer et illustrez brièvement chacun.` } },
    { id: 's3q2', pts: 4, text: {
      en: `Q.2. What is "gobbledygook" (langue de bois)? Give two reasons, other than bad intentions, why politicians often remain vague, and one risk of clarity and one risk of ambiguity in their communication.`,
      fr: `Q.2. Qu'est-ce que la « langue de bois » (gobbledygook) ? Donnez deux raisons, autres que de mauvaises intentions, pour lesquelles les responsables politiques restent souvent vagues, ainsi qu'un risque de la clarté et un risque de l'ambiguïté dans leur communication.` } },
  ],
  essay: { id: 's3essay', pts: 12, text: {
    en: `Topic 1 (essay): Discuss the following statement: "Politics is everywhere, so everything is political."`,
    fr: `Sujet 1 (dissertation) : Discutez l'affirmation suivante : « La politique est partout, donc tout est politique. »` } },
  caseIntro: { en: [
      `The Republic of Ardenia is a state of 14 million inhabitants. After the First World War, it took control of Valtorra, a mountain region of 400,000 people who speak their own language, different from Ardenia's main language, and have their own customs and history. Since then, successive Ardenian governments have tried to impose the national language in Valtorra's schools and administration.`,
      `Surveys have regularly asked Valtorrans which of three views they agree with most. In 1960, 40% answered "Valtorrans are a nation", 25% "Valtorrans are beginning to feel like a nation" and 35% "Valtorrans are not a nation". In 2020, the answers were 82%, 8% and 10%. In the 2020 survey, Valtorrans say that speaking the Valtorran language and sharing its traditions are the most important characteristics to be truly Valtorran, while being born in Valtorra matters less, especially in the capital, Bozera, where a third of the inhabitants are recent migrants.`,
      `Last month, the Ardenian parliament passed a law reforming Valtorra's regional autonomy. The Prime Minister, whose party then lost the general election two weeks later, signed it before leaving office. A few days after, the Constitutional Court cancelled two articles of the law as contrary to the constitution. The newly elected Prime Minister formed her cabinet and announced that her ministries would start applying the Court's decision.`,
      `In the southern districts of Valtorra, however, the Ardenian state has almost no presence: since the army withdrew, police stations have closed, tax offices have been burned, and the border crossings are controlled by an armed group, the Valtorran Mountain Brigade. It collects its own "customs duties" and "taxes" and runs its own courts and schools. Ardenia's government is still recognized as such by the United Nations and by other states, but it cannot control the roads, the borders or the collection of taxes in these districts.`,
      `A Valtorran party, the Union for the Valtorran Homeland, demands independence: "A nation has the right to its own state. The border of Valtorra must be the border of the Valtorran nation." The neighbouring state of Brelan, where a related language is spoken, claims that Valtorra "has always been Brelanese". The Ardenian government replies that Valtorra "is Ardenia, and the Ardenian nation is one and indivisible".` ],
    fr: [
      `La République d'Ardenia est un État de 14 millions d'habitants. Après la Première Guerre mondiale, elle a pris le contrôle de la Valtorra, une région de montagne de 400 000 habitants qui parlent leur propre langue, différente de la langue principale d'Ardenia, et ont leurs propres coutumes et leur propre histoire. Depuis, les gouvernements ardéniens successifs ont tenté d'imposer la langue nationale dans les écoles et l'administration de la Valtorra.`,
      `Des enquêtes ont régulièrement demandé aux Valtorrans avec laquelle de trois affirmations ils étaient le plus d'accord. En 1960, 40 % ont répondu « Les Valtorrans sont une nation », 25 % « Les Valtorrans commencent à se sentir comme une nation » et 35 % « Les Valtorrans ne sont pas une nation ». En 2020, les réponses étaient 82 %, 8 % et 10 %. Dans l'enquête de 2020, les Valtorrans disent que parler la langue valtorrane et partager ses traditions sont les caractéristiques les plus importantes pour être vraiment valtorran, alors qu'être né en Valtorra compte moins, surtout dans la capitale, Bozera, où un tiers des habitants sont des migrants récents.`,
      `Le mois dernier, le parlement ardénien a voté une loi réformant l'autonomie régionale de la Valtorra. Le Premier ministre, dont le parti a ensuite perdu les élections générales deux semaines plus tard, l'a signée avant de quitter ses fonctions. Quelques jours après, la Cour constitutionnelle a annulé deux articles de la loi comme contraires à la constitution. La nouvelle Première ministre, fraîchement élue, a formé son cabinet et annoncé que ses ministères commenceraient à appliquer la décision de la Cour.`,
      `Dans les districts du sud de la Valtorra, pourtant, l'État ardénien est presque absent : depuis le départ de l'armée, les commissariats ont fermé, les centres des impôts ont été incendiés et les points de passage de la frontière sont contrôlés par un groupe armé, la Brigade de la montagne valtorrane. Elle perçoit ses propres « droits de douane » et « impôts » et gère ses propres tribunaux et écoles. Le gouvernement d'Ardenia est toujours reconnu comme tel par les Nations unies et par les autres États, mais il ne contrôle ni les routes, ni les frontières, ni la collecte des impôts dans ces districts.`,
      `Un parti valtorran, l'Union pour la patrie valtorrane, réclame l'indépendance : « Une nation a le droit d'avoir son propre État. La frontière de la Valtorra doit être la frontière de la nation valtorrane. » L'État voisin de Brelan, où l'on parle une langue apparentée, affirme que la Valtorra « a toujours été brelanaise ». Le gouvernement ardénien répond que la Valtorra « est l'Ardenia, et que la nation ardénienne est une et indivisible ».` ] },
  case: [
    { id: 's3c1', pts: 3, text: {
      en: `A - State, government and nation. Q.1. Define a state, a government and a nation, and identify in the case one example of each.`,
      fr: `A - État, gouvernement et nation. Q.1. Définissez un État, un gouvernement et une nation, et identifiez dans le cas un exemple de chacun.` } },
    { id: 's3c2', pts: 2, text: {
      en: `Q.2. Is Ardenia a nation-state? Explain, with the case, why states and nations do not always correspond.`,
      fr: `Q.2. L'Ardenia est-elle un État-nation ? Expliquez, à l'aide du cas, pourquoi les États et les nations ne correspondent pas toujours.` } },
    { id: 's3c3', pts: 2, text: {
      en: `Q.3. Identify the legislative, the executive and the judicial functions of government in the events of the third paragraph, and say what "Government" (with a capital G) is often used to mean.`,
      fr: `Q.3. Identifiez les fonctions législative, exécutive et judiciaire du gouvernement dans les événements du troisième paragraphe, et dites ce que désigne souvent le mot « Gouvernement » (avec une majuscule).` } },
    { id: 's3c4', pts: 2, text: {
      en: `Q.4. In the southern districts, is Ardenia a "failed state"? Use the notions of monopoly of the legitimate use of physical force, essential state functions, and de jure versus de facto sovereignty.`,
      fr: `Q.4. Dans les districts du sud, l'Ardenia est-elle un « État failli » ? Utilisez les notions de monopole de l'usage légitime de la force physique, de fonctions essentielles de l'État, et de souveraineté de jure et de facto.` } },
    { id: 's3c5', pts: 3, text: {
      en: `B - Nationalism and national consciousness. Q.5. Using the surveys in the case, explain how national consciousness can emerge over time. How would nationalism support the demand of the Union for the Valtorran Homeland? What can the characteristics associated with a nationality depend on?`,
      fr: `B - Nationalisme et conscience nationale. Q.5. À l'aide des enquêtes du cas, expliquez comment une conscience nationale peut émerger avec le temps. Comment le nationalisme soutiendrait-il la revendication de l'Union pour la patrie valtorrane ? De quoi peuvent dépendre les caractéristiques associées à une nationalité ?` } },
  ],
};

// Subject 4: young people and politics (sessions 1 and 2), what politics is (sessions 2 and 3), political science (session 3)
const POL_S4 = {
  id: 's4', short: { en: 'Youth', fr: 'Jeunes' },
  title: { en: 'Young people and politics', fr: 'Les jeunes et la politique' },
  part1: [
    { id: 's4q1', pts: 4, text: {
      en: `Q.1. What is the "substitution thesis" about young people's political participation? Present two arguments from empirical research that contradict it.`,
      fr: `Q.1. Qu'est-ce que la « thèse de la substitution » à propos de la participation politique des jeunes ? Présentez deux arguments issus de la recherche empirique qui la contredisent.` } },
    { id: 's4q2', pts: 4, text: {
      en: `Q.2. According to the course, which five characteristics do most definitions of "politics" share, and under what conditions can politics exist?`,
      fr: `Q.2. Selon le cours, quelles cinq caractéristiques la plupart des définitions de la « politique » ont-elles en commun, et à quelles conditions la politique peut-elle exister ?` } },
  ],
  essay: { id: 's4essay', pts: 12, text: {
    en: `Topic 1 (essay): Discuss the following statement: "Disappointment with politics is inevitable."`,
    fr: `Sujet 1 (dissertation) : Discutez l'affirmation suivante : « La déception à l'égard de la politique est inévitable. »` } },
  caseIntro: { en: [
      `In Calderia, a prosperous European democracy, the presidential election will take place in six months. In the last municipal elections, 57% of the 18-to-24-year-olds did not vote, against 44% of all registered voters. The Minister of Education, Helena Roux, declares on a talk show: "Young people are indifferent to politics. They only care about themselves, and they cannot even tell you what the left and the right are."`,
      `A large survey of 18-to-24-year-olds, carried out by the Calderian think tank Institut Horizon, gives a more complex picture (all figures in this case are fictional). Overall, 44% of young people do not place themselves on the left-right scale and 56% do not feel close to any party. Among those with the lowest qualifications, the rates are 61% and 70%; among university graduates, 31% and 46%. They are also higher among young people whose parents have fewer than 30 books at home, and among young women (52% and 63%) than among young men (37% and 49%). In the same survey, 74% of young people would be willing to sign a petition, 55% to protest and 51% to share a hashtag; 63% of those who say they are "absolutely" willing to protest also say that voting is useful. Inequalities, ecology and violence against women rank at the top of the issues young people consider very important.`,
      `Two weeks ago, students occupied about thirty high schools to demand a national climate plan and more affordable housing for students. The movement has no leader and is not linked to any party. Mila, a 17-year-old high-school student who had not planned to vote, tells a journalist: "When I see what we can do together, I think one extra vote can make a difference." A sociologist explains that living through a high-school movement is a stage in politicisation: young people meet elected representatives and trade unionists, see the media cover issues that affect them, and have an opportunity to talk politics with each other and with their families.`,
      `Commenting on the occupations, a columnist writes that "the youth of today is lost in particular causes: everyone defends their own cause without any overall vision of society, and that has nothing to do with real politics". The head of the main student union replies: "Politics is what we do every time we try to change the rules that govern our life together, at school, at work or in the city." The Minister adds that "politics is the business of the government and the parliament, not of school playgrounds".` ],
    fr: [
      `En Calderia, une démocratie européenne prospère, l'élection présidentielle aura lieu dans six mois. Aux dernières élections municipales, 57 % des 18-24 ans n'ont pas voté, contre 44 % de l'ensemble des inscrits. La ministre de l'Éducation, Helena Roux, déclare sur un plateau télévisé : « Les jeunes sont indifférents à la politique. Ils ne pensent qu'à eux, et ils ne savent même pas vous dire ce que sont la gauche et la droite. »`,
      `Une grande enquête auprès des 18-24 ans, menée par le laboratoire d'idées calderien Institut Horizon, donne un tableau plus complexe (tous les chiffres de ce cas sont fictifs). Au total, 44 % des jeunes ne se placent pas sur l'échelle gauche-droite et 56 % ne se sentent proches d'aucun parti. Chez ceux qui ont les diplômes les plus bas, les taux sont de 61 % et 70 % ; chez les diplômés de l'université, de 31 % et 46 %. Ils sont aussi plus élevés chez les jeunes dont les parents ont moins de 30 livres à la maison, et chez les jeunes femmes (52 % et 63 %) que chez les jeunes hommes (37 % et 49 %). Dans la même enquête, 74 % des jeunes seraient prêts à signer une pétition, 55 % à manifester et 51 % à partager un hashtag ; 63 % de ceux qui se disent « absolument » prêts à manifester disent aussi que voter est utile. Les inégalités, l'écologie et les violences faites aux femmes sont en tête des sujets que les jeunes jugent très importants.`,
      `Il y a deux semaines, des lycéens ont occupé une trentaine de lycées pour réclamer un plan climat national et des logements étudiants plus abordables. Le mouvement n'a pas de leader et n'est lié à aucun parti. Mila, lycéenne de 17 ans qui ne comptait pas voter, dit à un journaliste : « Quand je vois ce qu'on peut faire ensemble, je pense qu'une voix de plus peut faire la différence. » Un sociologue explique que vivre un mouvement lycéen marque une étape de politisation : les jeunes rencontrent des élus et des syndicalistes, voient les médias traiter des sujets qui les concernent, et ont l'occasion de parler politique entre eux et avec leurs familles.`,
      `À propos des occupations, un éditorialiste écrit que « la jeunesse d'aujourd'hui se perd dans des causes particulières : chacun défend sa cause sans aucune vision d'ensemble de la société, et cela n'a rien à voir avec la vraie politique ». Le responsable du principal syndicat étudiant répond : « La politique, c'est ce que nous faisons chaque fois que nous essayons de changer les règles qui encadrent notre vie commune, à l'école, au travail ou dans la ville. » La ministre ajoute que « la politique est l'affaire du gouvernement et du parlement, pas des cours de récréation ».` ] },
  case: [
    { id: 's4c1', pts: 3, text: {
      en: `A - Young people and politics. Q.1. The Minister says that "young people are indifferent to politics". Using the data of the case and what you know from the course, nuance this claim with at least two arguments.`,
      fr: `A - Les jeunes et la politique. Q.1. La ministre dit que « les jeunes sont indifférents à la politique ». À l'aide des données du cas et de ce que vous savez du cours, nuancez cette affirmation avec au moins deux arguments.` } },
    { id: 's4c2', pts: 2, text: {
      en: `Q.2. Classify the forms of participation of the case (voting, signing a petition, protesting, sharing a hashtag, occupying schools) as conventional or unconventional. What do the data suggest about the relationship between the two?`,
      fr: `Q.2. Classez les formes de participation du cas (voter, signer une pétition, manifester, partager un hashtag, occuper des lycées) en conventionnelles ou non conventionnelles. Que suggèrent les données sur la relation entre les deux ?` } },
    { id: 's4c3', pts: 2, text: {
      en: `Q.3. Mila's reaction and the sociologist's comment illustrate "political socialization". Define it and identify two of its agents or settings in the case, including what the survey suggests about the family.`,
      fr: `Q.3. La réaction de Mila et le commentaire du sociologue illustrent la « socialisation politique ». Définissez-la et identifiez deux de ses agents ou cadres dans le cas, en précisant ce que l'enquête suggère sur la famille.` } },
    { id: 's4c4', pts: 2, text: {
      en: `Q.4. Is the Minister's remark political commentary or political science? Justify, then formulate one hypothesis about young people's abstention and say what data a political scientist could collect to test it.`,
      fr: `Q.4. La remarque de la ministre relève-t-elle du commentaire politique ou de la science politique ? Justifiez, puis formulez une hypothèse sur l'abstention des jeunes et dites quelles données un politiste pourrait recueillir pour la tester.` } },
    { id: 's4c5', pts: 3, text: {
      en: `B - What counts as "politics"? Q.5. Is the occupation of the schools "political"? Discuss with the narrow and broad conceptions of politics (institutional scope and intentions), as illustrated by the Minister, the columnist and the union head, and say which conception the course adopts.`,
      fr: `B - Qu'est-ce que la « politique » ? Q.5. L'occupation des lycées est-elle « politique » ? Discutez à l'aide des conceptions étroite et large de la politique (cadre institutionnel et intentions), telles qu'illustrées par la ministre, l'éditorialiste et le responsable syndical, et dites quelle conception le cours adopte.` } },
  ],
};

// the four papers; the Political Science exam page picks one (S.examSubject)
const POL_EXAM = { minutes: 120, subjects: [POL_S1, POL_S2, POL_S3, POL_S4] };
