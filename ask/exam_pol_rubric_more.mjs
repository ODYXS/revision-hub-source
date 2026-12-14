// The key ideas of the Political Science exam subjects 2 to 4 (pol/site/p2b_exam_more.js), kept on the server like the mock exam's
// (ask/exam_pol_rubric.mjs): the request never supplies them. Same shape: a question and its key ideas, each marked 1, 0.5 or 0.
// Written from sessions 1 to 4 of the course (course-material/polsci/); the countries, people and figures of the case studies are made up.
export const POL_RUBRIC_MORE = {
  // ---------- subject 2: power, authority and legitimacy ----------
  s2q1: {
    q: `Define "power", "authority" and "legitimacy" and explain how they relate to one another. Present Weber's three kinds of authority, with one example of each.`,
    ideas: [
      `Power: the ability to exert force on someone or something; as "power-over" (Dahl, Weber) the ability to get others to do what they would not otherwise do, or to carry out one's will despite resistance. (Power-with and power-to are other meanings; accept a mention.)`,
      `Authority: a form of power-over that those subject to it regard as legitimate, with a minimum of voluntary compliance (Weber); for Arendt it is distinct from coercion by force and from persuasion by argument. Legitimacy: the rightfulness, actual or perceived, of a power, a rule or a government; so authority is legitimate power, and legitimacy is what turns power into authority.`,
      `Weber's three kinds of authority with an example of each: traditional (customs and traditions, e.g. village elders), charismatic (the personality of an individual, e.g. a religious prophet or a fascist leader), rational-legal (the formal powers the law gives to offices, e.g. a state minister).`,
    ],
  },
  s2q2: {
    q: `What is the difference between political commentary and political science? Present the two main subdisciplines of political science and the two main approaches of empirical political science.`,
    ideas: [
      `Political commentary interprets political events, often to inform or persuade, by journalists, editorial writers, columnists or influencers, with evidence and arguments of varying rigour; political science is the scientific study of politics, by academics, polling organisations or think tanks, drawing on clearly defined concepts and rigorously established empirical facts (plausibility, logic, empirical validity).`,
      `Two subdisciplines: political philosophy (political theory), a conceptual approach that develops concepts and theories and can be normative (what should be) or descriptive (what is); and empirical political science, which focuses on data and factual evidence (comparative politics, policy studies, political psychology, political sociology).`,
      `Two approaches of empirical political science: hypothetico-deductive reasoning (formulate hypotheses from fundamental assumptions about human behaviour, then collect data to test them) and inductive reasoning (start from empirical observation to reach explanatory generalisations).`,
    ],
  },
  s2essay: {
    q: `Discuss the following statement: "All politics is about power."`,
    ideas: [
      `Defines power with care: power-over (influencing or controlling others, an asymmetrical relationship; Dahl, Lukes, Weber), power-with (acting together) and power-to (achieving outcomes), and says which meaning is used; may add authority as legitimate power.`,
      `Supports the statement: power or authority is one of the five common characteristics of politics (binding decisions involve the exercise of power or authority); Heywood's "all politics is about power"; Lukes's three dimensions (decision-making, agenda-setting, ideological power) show power at work even where no open conflict is visible; the course's criterion for what is political is whether power or authority is used to reach binding decisions.`,
      `Qualifies the statement: politics also arises from disagreement and is a way to conciliate differing interests and reach collective decisions (Crick, Sleat), not only a struggle for power; other relations are not about power (love, respect, shared beliefs: Dahl); nothing is exhaustively political (Hay); legitimacy and consent matter alongside power.`,
      `Considers how to read "about power": power as the means, the stake or the object of study; politics as the activity by which power is acquired, exercised and maintained (the Dicophilo definition) versus a broader view of politics that includes collective problem solving and governance.`,
      `Supports the discussion with concrete evidence or examples, such as a company's management and its employees, the state's monopoly of legitimate force, or the three kinds of authority.`,
      `Reaches a reasoned, qualified conclusion that states the strengths and limits of the statement.`,
    ],
  },
  s2c1: {
    q: `A - Power. Q.1. Lukes distinguishes three dimensions of power. Identify one example of each dimension in the case (decision-making power, agenda-setting power, ideological power) and explain your choices.`,
    ideas: [
      `Decision-making power: the ability to impact a decision that binds others, for example the Flexible Working Hours Act passed by parliament, which lets employers change working hours at short notice.`,
      `Agenda-setting power (non-decision-making): the ability to control the terms of a discussion and exclude options that would serve others, for example the Employers' Federation leaving minimum notice periods and the right to refuse changes off the negotiation's agenda.`,
      `Ideological power: the ability to shape others' perceptions and desires so that they want things contrary to their interests, for example Orbitex's discourse linking availability with commitment, which leads employees to see stable hours as a lack of ambition.`,
    ],
  },
  s2c2: {
    q: `Q.2. Which meaning of power (power-over, power-with or power-to) best describes (a) the Employers' Federation in the negotiation and (b) the students and teachers occupying the schools together? Justify briefly.`,
    ideas: [
      `(a) Power-over: the Federation influences or controls others' behaviour in an asymmetrical relationship, getting the unions to accept an agenda they would not otherwise accept (Dahl's definition).`,
      `(b) Power-with: a group's ability to act together to reach collective outcomes (Follett, close to Arendt's concerted power), as the students and teachers do when they occupy the schools together.`,
      `Recognises that "power" has several meanings and that scholars disagree on which is essential; power-to is the ability to achieve outcomes or produce desired effects (Pitkin), which applies to both actors in a different sense.`,
    ],
  },
  s2c3: {
    q: `Q.3. Apply Weber's three kinds of authority to the case: which kind does each of the following rely on: the Prime Minister, the council of village elders, Aurelio Brand?`,
    ideas: [
      `The Prime Minister relies on rational-legal authority: the formal powers that the law and the constitution grant to the office.`,
      `The council of village elders relies on traditional authority: fixed, unquestioned customs ("this is how things have always been done").`,
      `Aurelio Brand relies on charismatic authority: his personality and his supposedly innate gift for speeches, not a programme, an office or a tradition.`,
    ],
  },
  s2c4: {
    q: `Q.4. Explain the teachers' union leader's statement with Arendt's distinction between authority, coercion and persuasion. Does the poll in the case prove that authority is disappearing in Tavria?`,
    ideas: [
      `Arendt: authority demands obedience but excludes external means of coercion, so where force is used (the police sent to clear a school), authority has failed; the statement says exactly this.`,
      `Authority is also incompatible with persuasion, which presupposes equality and works through argument: authority is hierarchical and rests on neither force nor argument. (Accept a mention of Arendt's "crisis of authority", linked to the decline of religion and tradition.)`,
      `The poll shows that fewer young people say it came naturally to their father to exercise authority, but such findings (trust or perceived ability to exercise power declining) do not conclusively establish a general decline of authority as a form of power-over distinct from coercion and persuasion.`,
    ],
  },
  s2c5: {
    q: `B - Legitimacy. Q.5. Is the Flexible Working Hours Act legitimate? Distinguish legitimacy from legality and discuss the arguments of the Prime Minister and of the opposition with Beetham's three conditions.`,
    ideas: [
      `Legitimacy is the rightfulness, actual or perceived, of a power or a rule; it is not the same as legality (conformity to the law). Beetham's three conditions for legitimate power: (a) it follows the established rules, (b) these rules rest on beliefs shared by rulers and ruled, (c) there is evidence of the consent of the ruled (such as a voting majority in a democracy).`,
      `The Prime Minister's argument fits conditions (a) and (c): the Act followed the constitution and was voted by a majority of members of parliament, which shows a form of consent.`,
      `The opposition's argument concerns conditions (b) and (c): the Act clashes with the shared belief that workers must be protected, and the 41% turnout weakens the evidence of consent; so a legal act can still have contested legitimacy (a process of delegitimation, as in Habermas's legitimation crises), and the answer reaches a reasoned conclusion.`,
    ],
  },
  // ---------- subject 3: state, government and nation ----------
  s3q1: {
    q: `Young people abstain more from voting than the average voter. Present the three main "effects" that may explain this, and illustrate each one briefly.`,
    ideas: [
      `Age effect: whatever their generation, young people abstain more as they go through a maturation into political adulthood (what Muxel calls a "civic moratorium"), which coincides with finishing studies, finding work, settling down and possibly starting a family.`,
      `Generation (cohort) effect: the latest generation behaves differently, with a different approach to voting (for example 46% of people under 35 see voting as a right rather than a duty, against 23% of people over 65) and a growing political disaffiliation, a lack of identification with ideologies and parties.`,
      `Period effect: contextual factors affecting all age groups at a given time, for example the general anti-establishment sentiment of the late 2010s and early 2020s, called dégagisme.`,
    ],
  },
  s3q2: {
    q: `What is "gobbledygook" (langue de bois)? Give two reasons, other than bad intentions, why politicians often remain vague, and one risk of clarity and one risk of ambiguity in their communication.`,
    ideas: [
      `Gobbledygook (langue de bois) is vague, evasive, wordy and hard to understand language that sounds important and official; Lutz sees it as a form of political doublespeak that endangers citizens' ability to make informed decisions.`,
      `Two reasons other than bad intentions, among: politicians are pressured to give opinions on topics outside their expertise (Frankfurt); they are used to the discursive conventions of professional politics (Fairclough); they use strategic ambiguity to appeal to different groups of voters, keep room for manoeuvre and avoid later accusations of inconsistency (Eisenberg, Sleat).`,
      `A risk of clarity (alienating part of the electorate or political partners, closing off future options, or accusations of inconsistency or broken promises) and a risk of ambiguity (confusing voters or partners, accusations of gobbledygook, or suspicion of hidden intentions).`,
    ],
  },
  s3essay: {
    q: `Discuss the following statement: "Politics is everywhere, so everything is political."`,
    ideas: [
      `Defines politics with the course's five common characteristics (human, social activities arising from divergent opinions, values or interests, aimed at binding decisions, involving power or authority), and says that politics exists only where the social order is seen as contingent and interests or goals conflict.`,
      `Presents the narrow and broad conceptions: the institutional scope (state or government only, as Wilson says, versus state institutions and civil society, as Hay and Leftwich say) and the intentions (activities aiming at the common good, as Crick says, versus any attempt to impose one's will, even by violence, as in Clausewitz).`,
      `Supports the first half of the statement: a broad conception captures activities outside the state (governance, business or consumer activism, office politics, rules in a flat share or a family) and matches how political science uses the term today.`,
      `Qualifies it: the risk that "politics" becomes all-encompassing and loses its meaning; politics can arise anywhere but not everything is political (Hay: nothing is exhaustively political; Dahl: love, respect and shared beliefs are other relations); the course's criterion is whether power or authority is used to reach binding decisions; narrow conceptions have the advantage of clear boundaries.`,
      `Supports the discussion with concrete evidence or examples, such as distributing leaflets in a local campaign, asking for flexible hours at work, sharing household duties, challenging a family rule, or Gauchet's view of causes that ignore the whole of society.`,
      `Reaches a reasoned, qualified conclusion that states the strengths and limits of the statement.`,
    ],
  },
  s3c1: {
    q: `A - State, government and nation. Q.1. Define a state, a government and a nation, and identify in the case one example of each.`,
    ideas: [
      `State: a set of institutions with specialised personnel that manage public affairs for a territory and its population, hold sovereignty (the highest authority, a monopoly on making and enforcing the law, Weber's monopoly of legitimate force) and are recognised in international law; in the case, Ardenia as a state, which persists when governments change.`,
      `Government: the state institutions that organise and regulate collective action by making, implementing and interpreting laws (legislative, executive and judicial functions); the people in office change; in the case, the Prime Minister and her cabinet, replaced after the election while the state remains.`,
      `Nation: a group of people who feel united by shared characteristics with which they identify (ancestry, history, culture, religion, language) and who wish to live together, a sense of belonging rather than institutions; in the case, the Valtorrans, with their language, traditions and history.`,
    ],
  },
  s3c2: {
    q: `Q.2. Is Ardenia a nation-state? Explain, with the case, why states and nations do not always correspond.`,
    ideas: [
      `A nation-state is a state whose population mostly shares the same nationality; Ardenia is not a (complete) nation-state because its territory includes the Valtorran national community, with its own language and customs, alongside the Ardenian nation.`,
      `States and nations do not always correspond: a state may contain several national communities (Ardenia), and a nation may lack a state of its own or be spread across several states (the Valtorrans have no state, and Brelan claims a related people).`,
      `The existence of a nation is subjective, based on national consciousness, and can be contested from within and from outside (the Ardenian government says its nation is one and indivisible; the Valtorran party and Brelan make other claims).`,
    ],
  },
  s3c3: {
    q: `Q.3. Identify the legislative, the executive and the judicial functions of government in the events of the third paragraph, and say what "Government" (with a capital G) is often used to mean.`,
    ideas: [
      `Legislative function (drafting and passing laws): the parliament passing the law on Valtorra's autonomy.`,
      `Executive function (implementing laws, initiating laws, ensuring security, directing state affairs): the Prime Minister and the cabinet, whose ministries apply the Court's decision; judicial function (interpreting and applying laws to settle disputes): the Constitutional Court cancelling two articles.`,
      `"Government" with a capital G is often used even more narrowly to mean the executive branch (the Prime Minister and the ministers), whereas "government" in the politics sense covers the three functions; in the broadest sense to govern is to rule or control others.`,
    ],
  },
  s3c4: {
    q: `Q.4. In the southern districts, is Ardenia a "failed state"? Use the notions of monopoly of the legitimate use of physical force, essential state functions, and de jure versus de facto sovereignty.`,
    ideas: [
      `A failed state is recognised as sovereign but has been unable to maintain its sovereignty in practice, that is to claim successfully the monopoly of the legitimate use of physical force within its borders (Weber); here an armed group, the Mountain Brigade, holds force in the south.`,
      `Failed states cannot perform essential state functions: controlling their territory and borders, collecting taxes, enforcing the law, ensuring security and public order, maintaining infrastructure; in the south the state cannot control the roads and borders, collect taxes or run courts.`,
      `De jure sovereignty (legal recognition by the UN and other states) is intact while de facto sovereignty (real control) is missing in these districts; a precise answer notes that this fits the failed-state idea for these districts, not necessarily for the whole country.`,
    ],
  },
  s3c5: {
    q: `B - Nationalism and national consciousness. Q.5. Using the surveys in the case, explain how national consciousness can emerge over time. How would nationalism support the demand of the Union for the Valtorran Homeland? What can the characteristics associated with a nationality depend on?`,
    ideas: [
      `National consciousness can emerge and change over time: the share of Valtorrans who say they are a nation rises from 40% in 1960 to 82% in 2020 while those who deny it fall (as with the Austrians after 1945); a nation is not given once and for all.`,
      `Nationalism is the doctrine that each nation is entitled to self-determination, so that the boundaries of the nation and of the state should as far as possible coincide; the nation is a non-arbitrary basis for the state's boundaries and the nation-state is the highest form of political organisation, which supports the demand for a Valtorran state.`,
      `The characteristics associated with a nationality vary across countries, between groups (for example by political position), over time, and with context such as the share of migrants (birthplace matters less where migrants are a larger share of the population); language and traditions are often central, birthplace and religion more divisive.`,
    ],
  },
  // ---------- subject 4: young people and politics ----------
  s4q1: {
    q: `What is the "substitution thesis" about young people's political participation? Present two arguments from empirical research that contradict it.`,
    ideas: [
      `The substitution thesis (Tiberj): young people care about social and environmental issues but are disappointed with how representative democracy works, so they replace conventional participation such as voting with unconventional, protest-based participation and demands for more direct democracy.`,
      `Argument 1: young people do not see conventional and unconventional participation as mutually exclusive: for example 67% of young people who are absolutely ready to protest also think voting is useful, so those willing to protest do not turn away from voting.`,
      `Argument 2: attachment to representative democracy increases with the propensity to protest, so protest does not seem to result from a rejection of democracy; young people appear divided into two groups, one active in all forms of participation and one distant from all of them (Lazar and Galland).`,
    ],
  },
  s4q2: {
    q: `According to the course, which five characteristics do most definitions of "politics" share, and under what conditions can politics exist?`,
    ideas: [
      `Characteristics 1 to 3: politics is a set of human activities; these activities are social, involving interactions between individuals, generally within or between communities; they arise from divergent opinions, values, wishes, beliefs or interests.`,
      `Characteristics 4 and 5: their aim is to reach binding decisions for the community or communities concerned that resolve, however provisionally and imperfectly, these differences (rules of conduct, distribution of goods); these activities and the implementation of the decisions involve the exercise of power or authority.`,
      `Conditions for politics to exist: the social order is seen as contingent (not given or natural), and there are conflicting goals or interests, because of divergent values or the scarcity of valued goods; where spontaneous agreement or natural harmony occurs, politics cannot be found (Heywood).`,
    ],
  },
  s4essay: {
    q: `Discuss the following statement: "Disappointment with politics is inevitable."`,
    ideas: [
      `Clarifies the terms: politics as the activity that reconciles differing interests and reaches binding decisions in conditions of disagreement (pluralism), and the disappointment and negative image of politics today; says what "inevitable" would mean (always, or only in some circumstances).`,
      `Considers the contingent, avoidable reasons for disappointment: disappointment with the results of political action and with political practices (corruption, being out of touch, inconsistency, gobbledygook), media and populist amplification, the influence of liberal ideology with its distrust of power, and a limited understanding of how institutions work and of the constraints politicians face.`,
      `Presents the arguments that disappointment is inevitable: the perpetual conflict of politics means that no value or ideal is shared by all and every decision displeases those who disagree (Sleat); democracies make endless promises of freedom and equality that can never be fully realised (Schnapper, Tavoillot); Tocqueville's insatiable desire for equality.`,
      `Discusses the limits: the degree of disappointment can vary, reforms of practice and communication, or better understanding of institutions, could reduce it; politics also needs partial disclosure and strategic ambiguity, which breeds suspicion; disappointment is not the same as disengagement (young people turn to other forms of participation); accepting that one will never have things all one's own way is part of a realistic and mature attitude (Sleat).`,
      `Supports the discussion with concrete evidence or examples, such as the 2012 promise to reverse the unemployment trend, Trump's bluntness against gobbledygook, survey data on distrust of leaders or on how few young people think the political system works well.`,
      `Reaches a reasoned, qualified conclusion that states the strengths and limits of the statement.`,
    ],
  },
  s4c1: {
    q: `A - Young people and politics. Q.1. The Minister says that "young people are indifferent to politics". Using the data of the case and what you know from the course, nuance this claim with at least two arguments.`,
    ideas: [
      `Young people are not a homogeneous group: abstention and political disaffiliation vary strongly with the level of education, social background and cultural capital (books at home) and gender, as the survey in the case shows; a general statement about "young people" overgeneralises.`,
      `Not voting or being disaffiliated from parties is not the same as political disengagement or apathy: young people take part in unconventional ways (petitions, protests, sharing hashtags, school occupations) and consider social issues such as inequalities and ecology very important.`,
      `The abstention and the lack of positioning have other explanations than indifference: lack of knowledge of politics, distrust of leaders and institutions, lower faith in representative democracy, or age, generation and period effects (a maturation into political adulthood).`,
    ],
  },
  s4c2: {
    q: `Q.2. Classify the forms of participation of the case (voting, signing a petition, protesting, sharing a hashtag, occupying schools) as conventional or unconventional. What do the data suggest about the relationship between the two?`,
    ideas: [
      `Voting is a conventional form of participation; signing a petition, protesting, sharing political information or a hashtag on social media and taking part in a movement such as a school occupation are unconventional forms.`,
      `Political participation is any activity that shapes, affects or involves the political sphere, so both kinds count as participation (conventional forms also include joining a party or standing in elections).`,
      `The data show that those most willing to protest also say voting is useful (63% in the case), so the two are not mutually exclusive and the substitution thesis is not supported.`,
    ],
  },
  s4c3: {
    q: `Q.3. Mila's reaction and the sociologist's comment illustrate "political socialization". Define it and identify two of its agents or settings in the case, including what the survey suggests about the family.`,
    ideas: [
      `Political socialization is the process by which people acquire political values, beliefs and attitudes.`,
      `The family is a major agent: the survey links disaffiliation to parents' cultural capital (fewer books at home, more disaffiliation), consistent with the course's finding that high cultural capital makes protest more likely through intergenerational discussion; the sociologist also notes that young people talk politics with their families.`,
      `A second agent or setting: the high-school movement as a stage of politicisation, where young people meet elected representatives and trade unionists, see the media cover issues that affect them and talk politics with their peers, which changed Mila's mind about voting; the media can be named as another agent.`,
    ],
  },
  s4c4: {
    q: `Q.4. Is the Minister's remark political commentary or political science? Justify, then formulate one hypothesis about young people's abstention and say what data a political scientist could collect to test it.`,
    ideas: [
      `The Minister's remark is political commentary: an immediate, intuitive interpretation meant to inform or persuade, with evidence of uncertain rigour (made on a talk show, contradicted by data); political science studies politics with clearly defined concepts and rigorously established empirical facts.`,
      `A testable hypothesis in the hypothetico-deductive approach, formulated from a fundamental assumption about human behaviour, for example that, all else being equal, young people with fewer years of education abstain more, or that those who know less about politics abstain more.`,
      `The data to collect to test it: survey data or turnout records by age, education or knowledge of politics (for example the share of voters in each group in a given election), compared across groups; the answer shows how the data would confirm or contradict the hypothesis.`,
    ],
  },
  s4c5: {
    q: `B - What counts as "politics"? Q.5. Is the occupation of the schools "political"? Discuss with the narrow and broad conceptions of politics (institutional scope and intentions), as illustrated by the Minister, the columnist and the union head, and say which conception the course adopts.`,
    ideas: [
      `Institutional scope: the Minister holds a narrow conception (politics is the activity of the state and the government, as in Wilson), while the union head holds a broad one (politics takes place in civil society and at the heart of all collective activity, as in Hay and Leftwich), under which the occupation is political.`,
      `Intentions: the columnist's view is narrow (only activities that consider society as a whole count as political, so engagement for particular causes is not, as Gauchet argues), whereas a broad conception also covers activism for specific demands; each conception has advantages and risks (clear boundaries versus overlooking activities that challenge the rules).`,
      `The course adopts a broad conception, with the criterion that power or authority is used to reach binding decisions and the caution that not everything is political; on this view the occupation is political because it aims at binding decisions (a climate plan, housing) and involves power, although it may not be only political.`,
    ],
  },
};
