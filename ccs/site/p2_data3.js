
/* ---------- DRILLS: items = [text, answer, explanation, ownOptions?]; answer = option text ---------- */
const DRILLS = [
{id:'claim',t:'s3',title:'Topic, statement or claim?',desc:'Check it → statement. Defend it → claim.',opts:['Topic','Statement','Claim'],items:[
['Remote work and productivity','Topic','A phrase that names a subject and takes no position.'],
['Many companies introduced remote work during the COVID-19 pandemic.','Statement','You could look it up: no position to defend.'],
['Remote work makes it harder for junior employees to learn from experienced colleagues.','Claim','Arguable: reasonable people could disagree, so it needs support.'],
['Fast food and public health','Topic','A phrase, not a sentence.'],
['Paris is the capital of France.','Statement','A checkable fact.'],
['Cities should ban cars from their historic centres.','Claim','"Should" signals a position you must defend.'],
['The four-day work week','Topic','Names the subject only.'],
['Iceland ran large trials of a shorter working week between 2015 and 2019.','Statement','A fact you can verify.'],
['A four-day work week would improve employees\' mental health more than a pay rise.','Claim','A comparison someone could reasonably dispute.'],
['Most university students own a smartphone.','Statement','Information that can be checked.'],
['Universities should ban smartphones during class.','Claim','A recommendation that needs reasons.'],
['Smartphones in the classroom','Topic','A phrase naming the subject.'],
['Free public transport would reduce traffic congestion in large cities.','Claim','A cause-and-effect position that must be supported.'],
['The Eiffel Tower was completed in 1889.','Statement','A checkable date.'],
['Social media does more harm than good to teenagers\' self-image.','Claim','An evaluation people disagree about.'],
['Cashless payments','Topic','No sentence, no position.']]},

{id:'sent',t:'sent',title:'Fragment, run-on or comma splice?',desc:'Spot the sentence problem before you fix it.',opts:['Correct sentence','Fragment','Run-on','Comma splice'],items:[
['Because the library closes at 8 p.m.','Fragment','Because… what happens? The thought is unfinished.'],
['The library closes at 8 p.m. students must leave early.','Run-on','Two complete sentences with no punctuation between them.'],
['The library closes at 8 p.m., so students must leave early.','Correct sentence','Comma + coordinating connector joins two clauses.'],
['The library closes at 8 p.m., students must leave early.','Comma splice','Two independent clauses joined only by a comma.'],
['Although many students work part-time.','Fragment','A subordinate clause on its own.'],
['Many students work part-time; they need the money.','Correct sentence','A semicolon joins two closely related complete sentences.'],
['Many students work part-time they need the money.','Run-on','Needs a period, a semicolon or ", so".'],
['Prices rose sharply, however, sales increased.','Comma splice','"However" is not a conjunction: use "; however,".'],
['Prices rose sharply; however, sales increased.','Correct sentence','Semicolon before, comma after the conjunctive adverb.'],
['Which was the main reason for the delay.','Fragment','A relative clause cannot stand alone.'],
['When the meeting ended, everyone went for coffee.','Correct sentence','Time clause first, followed by a comma.'],
['The meeting ended everyone went for coffee.','Run-on','Two sentences fused together.'],
['Walking to campus every morning in the rain.','Fragment','No subject and no finite verb.'],
['It was late, we left early.','Comma splice','Fix: "It was late, so we left early." or "It was late; we left early."']]},

{id:'threeps',t:'s5',title:'Which P is the objection?',desc:'People · Practicality · Principles — "Yes, BUT what about…?"',opts:['People','Practicality','Principles'],items:[
['Claim: Shops in France should be allowed to open on Sundays.\nObjection: Employees with children may lose their only shared day with their family.','People','A group affected differently.'],
['Claim: Shops in France should be allowed to open on Sundays.\nObjection: Public transport runs a reduced service on Sundays, so staff may struggle to get to work.','Practicality','Something that could go wrong in real life.'],
['Claim: Shops in France should be allowed to open on Sundays.\nObjection: A shared day of rest protects social and family life, which matters as much as consumer choice.','Principles','Another value the claim overlooks.'],
['Claim: Companies should make all job applications anonymous.\nObjection: Recruiters may still guess identity from schools, clubs or addresses on the CV.','Practicality','The measure may not work in practice.'],
['Claim: Companies should make all job applications anonymous.\nObjection: Candidates with unusual career paths may be harder to understand without personal context.','People','A group affected differently.'],
['Claim: Companies should make all job applications anonymous.\nObjection: Employers\' freedom to choose who joins their team is also an important value.','Principles','A competing value (freedom).'],
['Claim: Companies should ban business travel whenever a meeting can be held online.\nObjection: Sales staff whose clients expect face-to-face meetings could lose deals.','People','Who is affected differently.'],
['Claim: Companies should ban business travel whenever a meeting can be held online.\nObjection: Time-zone differences and poor connections can make online meetings fail.','Practicality','Real-life difficulty.'],
['Claim: Companies should ban business travel whenever a meeting can be held online.\nObjection: Trust and human connection matter as much as cost and emissions.','Principles','A value the claim overlooks.'],
['Claim: All products should be sold without plastic packaging.\nObjection: Patients depend on sterile, sealed medical products.','People','From the Session 5 example.'],
['Claim: All products should be sold without plastic packaging.\nObjection: Liquids, powders and perishable food are hard to package safely in other materials.','Practicality','From the Session 5 example.'],
['Claim: All products should be sold without plastic packaging.\nObjection: "All" puts the environment above safety, health, affordability and freedom of choice.','Principles','From the Session 5 example.']]},

{id:'expand',t:'s2',title:'Which expansion question?',desc:'Perspectives, hidden systems or consequences — which one produced the idea?',opts:['Different perspectives','Hidden systems','Consequences'],items:[
['Cashless society → elderly people who are not comfortable with banking apps','Different perspectives','Who experiences this differently.'],
['Cashless society → mobile networks and payment terminals','Hidden systems','What makes it possible.'],
['Cashless society → cash disappears → people without bank accounts are excluded → they depend on others for basic purchases','Consequences','A chain of "then what happens?"'],
['Disposable cups → café owners, baristas and taxpayers','Different perspectives','Stakeholders.'],
['Disposable cups → paper mills, transportation and waste collection','Hidden systems','Systems behind the cup.'],
['Bicycle lanes → fewer car lanes → more drivers take the bus → buses become crowded','Consequences','Each consequence causes the next.'],
['Fast-food tax → delivery drivers and restaurant employees','Different perspectives','People with a stake.'],
['Cashless society → cybersecurity, data centres and the electricity grid','Hidden systems','Infrastructure that makes it possible.'],
['Cup ban → paper cup sales decline → packaging companies lose revenue → factories reduce production','Consequences','From the Session 2 chain.'],
['Cashless society → fraud-detection systems and anti-money-laundering laws','Hidden systems','Financial and regulatory systems.']]},

{id:'route',t:'s3',title:'Which route to a claim?',desc:'Cause/effect · judgment · problem · recommendation.',opts:['Cause / effect','Judgment / evaluation','Problem identification','Recommendation'],items:[
['Constant notifications reduce students\' ability to concentrate during independent study.','Cause / effect','X leads to Y.'],
['Universities should offer workshops on managing screen time.','Recommendation','"Should" + an action.'],
['Social media makes it difficult for students to separate study time from leisure time.','Problem identification','Names a difficulty ("makes it difficult to…").'],
['Online friendships are less valuable than face-to-face friendships.','Judgment / evaluation','Judges the worth of something.'],
['Low airline fares encourage people to travel more often.','Cause / effect','X encourages Y.'],
['Governments should tax aviation fuel.','Recommendation','Proposes an action.'],
['Cheap flights are an unfair deal for future generations.','Judgment / evaluation','An evaluation (unfair).'],
['Short-haul flights make it hard for countries to meet their climate targets.','Problem identification','Identifies a problem.'],
['Paying students to attend lectures would be a waste of public money.','Judgment / evaluation','Evaluates the policy.'],
['Companies should publish the salary range in every job advert.','Recommendation','Proposes an action.']]},

{id:'thesisq',t:'thesis',title:'Diagnose the thesis',desc:'Harvard Writing Center criteria: arguable, right scope, type of claim.',opts:['Descriptive (not arguable)','Too broad','Strong analytical claim','Strong normative claim'],items:[
['While Sandel argues that pursuing perfection through genetic engineering would decrease our sense of humility, he claims that the sense of solidarity we would lose is also important.','Descriptive (not arguable)','Only summarizes Sandel\'s points.'],
['Michael Sandel\'s arguments about genetic engineering do not take into consideration all the relevant issues.','Too broad','Which issues? Hard to support with evidence.'],
['While Sandel argues persuasively that our instinct to "remake" ourselves is a problem, his belief that we can always draw a line between what is medically necessary and what makes us "better than well" is less convincing.','Strong analytical claim','Interprets the text; supportable with evidence from it.'],
['Given Sandel\'s argument against genetic enhancement, we should not allow parents to decide on using Human Growth Hormone for their children.','Strong normative claim','Says what we should do.'],
['This essay will discuss the advantages and disadvantages of remote work.','Descriptive (not arguable)','Announces a topic; takes no position.'],
['Technology has changed everything about modern life.','Too broad','Impossible to support in a short essay.'],
['Governments should make public transport free for students under 26.','Strong normative claim','A specific "should" claim.'],
['Although the author presents remote work as liberating, her own interview data suggest that it mainly benefits senior employees.','Strong analytical claim','An arguable interpretation of the source\'s evidence.'],
['In the article, the author explains three reasons why cities are banning cars and describes residents\' reactions.','Descriptive (not arguable)','Summary of the article.'],
['Globalization is bad.','Too broad','Vague and unsupportable as stated.']]},

{id:'revise',t:'s5',title:'Limit, redirect or reverse?',desc:'How does the revised claim respond to the objection? (Limit = narrower scope · Redirect = different action · Reverse = opposite conclusion)',opts:['Limit','Redirect','Reverse'],items:[
['Original: All university lectures should be optional.\nRevised: While attendance is necessary in classes based on participation or practice, universities should give students flexibility in lecture-based courses.','Limit','Same idea, narrower scope ("lecture-based courses").'],
['Original: All university lectures should be optional.\nRevised: Universities should record every lecture so that students who must miss class can catch up.','Redirect','Same goal (flexibility), different action.'],
['Original: All university lectures should be optional.\nRevised: Lectures should remain compulsory because regular attendance keeps first-year students on track.','Reverse','The opposite conclusion.'],
['Original: Companies should ban business travel whenever a meeting can be held online.\nRevised: Companies should ban short-haul business flights when a train journey under four hours is available.','Limit','Narrower scope.'],
['Original: Companies should ban business travel whenever a meeting can be held online.\nRevised: Instead of banning business travel, companies should give each team a yearly carbon budget.','Redirect','A different measure for the same goal.'],
['Original: Companies should ban business travel whenever a meeting can be held online.\nRevised: Although online meetings save money, companies should not ban business travel, because face-to-face contact builds trust.','Reverse','Opposite position.'],
['Original: Shops in France should be allowed to open on Sundays.\nRevised: Shops in tourist areas should be allowed to open on Sundays.','Limit','Restricted to tourist areas.'],
['Original: Shops in France should be allowed to open on Sundays.\nRevised: Rather than opening on Sundays, shops should be allowed to stay open until 10 p.m. on weekdays.','Redirect','Different action for the same need (more shopping time).'],
['Original: Shops in France should be allowed to open on Sundays.\nRevised: Although Sunday trading would boost sales, shops in France should stay closed on Sundays to protect a shared day of rest.','Reverse','Concedes, then argues the opposite.']]},

{id:'conn',t:'conn',title:'Connectors & punctuation',desc:'Pick the option that is grammatically and punctuationally correct.',opts:null,items:[
['It was late ___ we left early.','; therefore,','Conjunctive adverb: semicolon before, comma after.',['; therefore,',', therefore',' therefore']],
['___ the rain, the match continued.','Despite','despite + noun.',['Despite','Although','Because']],
['___ it was raining, the match continued.','Although','although + clause.',['Although','Despite','In spite of']],
['The flight was cancelled ___ the storm.','because of','because of + noun phrase.',['because of','because','although']],
['She studied hard ___ she passed the exam.',', so','Comma before a coordinating connector joining two clauses.',[', so','; so,',' so,']],
['You can have tea ___ coffee.',' or','No comma when the connector links single words.',[' or',', or','; or']],
['I took notes ___ I could revise later.','so that','so that + full clause.',['so that','in order to','despite']],
['I took notes ___ revise later.','in order to','in order to + infinitive.',['in order to','so that','because of']],
['Online learning is flexible. ___, it can reduce interaction.','On the other hand','A true alternative perspective.',['On the other hand','In addition','For example']],
['The company increased its prices. ___, it reduced its staff.','In addition','Adds information; no contrast.',['In addition','However','Despite']],
['Which is correct (final position)?','The results were unclear, however.','Final position: comma before the connector.',['The results were unclear, however.','The results were unclear however.','The results were unclear; however.']],
['Which is correct (mid position)?','The results, however, were unclear.','Mid position: commas on both sides.',['The results, however, were unclear.','The results however, were unclear.','The results, however were unclear.']],
['He continued working ___ he was tired.','although','No comma when the subordinate clause comes second.',['although','despite','because of']],
['She is ___ intelligent but also hardworking.','not only','not only … but also, with parallel adjectives.',['not only','both','either']],
['He ___ studies economics and works part-time.','both','both … and + parallel verbs.',['both','not only','neither']],
['Which is correct?','I stayed home because it was raining.','No comma when the "because" clause comes second.',['I stayed home because it was raining.','I stayed home, because it was raining.','Because it was raining I stayed home.']]]},

{id:'rel',t:'rel',title:'Relative pronouns',desc:'who · whom · whose · which · that · where · when · why',opts:null,items:[
['My professor, ___ teaches marketing, worked in Japan.','who','Person, subject, non-restrictive (no "that" after a comma).',['who','that','which','whom']],
['The report, ___ was published yesterday, is very detailed.','which','Thing, non-restrictive → which.',['which','that','who','where']],
['The applicant ___ we interviewed was hired. (formal)','whom','Object of "interviewed" → whom.',['whom','whose','which','where']],
['The company ___ products are sold worldwide is expanding.','whose','Possession.',['whose','which','who\'s','that']],
['This is the office ___ I work.','where','Place.',['where','which','when','whose']],
['I remember the day ___ we graduated.','when','Time.',['when','where','which','who']],
['I understand the reason ___ she left.','why','Reason, after "reason".',['why','which','where','whose']],
['Germany, ___ has Europe\'s largest economy, exports many manufactured goods.','which','A fact about the country itself; countries are things.',['which','who','that','whose']],
['The product ___ sells best is currently unavailable.','that','Restrictive clause about a thing.',['that','who','whose','where']],
['The company for ___ she works is expanding.','which','"That" cannot follow a preposition.',['which','that','who','whose']],
['Brazil is a country ___ football is extremely popular.','where','Something that happens there.',['where','which','who','whose']],
['Canada is a country ___ economy depends heavily on trade.','whose','The country possesses the economy.',['whose','which','where','who\'s']],
['Students ___ study regularly usually perform better.','who','People, subject, restrictive.',['who','which','whose','whom']],
['France, ___ have lost the final, will not be world champions. (British sports style)','who','Country = team → who + plural verb.',['who','which','whose','where']]]},

{id:'caps',t:'caps',title:'Capitalization',desc:'Pick the correctly capitalized sentence.',opts:null,items:[
['Choose the correct version.','I start my internship in the spring, on a Monday in March.','Seasons lowercase; days and months capitalized.',['I start my internship in the spring, on a Monday in March.','I start my internship in the Spring, on a Monday in March.','I start my internship in the spring, on a monday in march.']],
['Choose the correct version.','She speaks Arabic and studies sociology.','Languages capitalized; academic fields lowercase.',['She speaks Arabic and studies sociology.','She speaks arabic and studies Sociology.','She speaks Arabic and studies Sociology.']],
['Choose the correct version.','Drive north until you reach the North of Italy.','General direction lowercase; specific region capitalized.',['Drive north until you reach the North of Italy.','Drive North until you reach the north of Italy.','Drive north until you reach the north of italy.']],
['Choose the correct title.','The Lord of the Rings: The Return of the King','Short prepositions and articles lowercase inside titles.',['The Lord of the Rings: The Return of the King','The Lord Of The Rings: The Return Of The King','The lord of the rings: the return of the king']],
['Choose the correct title.','What I Talk About When I Talk About Running','Subordinating conjunctions (When) and pronouns are capitalized.',['What I Talk About When I Talk About Running','What I Talk About when I Talk About Running','What i talk about when i talk about running']],
['Choose the correct version.','She bought three things: pens, paper, notebooks.','Not a full sentence after the colon → lowercase.',['She bought three things: pens, paper, notebooks.','She bought three things: Pens, paper, notebooks.','She bought three things: Pens, Paper, Notebooks.']],
['Choose the correct version.','We celebrate New Year\'s Day with British friends.','Holidays and nationalities capitalized.',['We celebrate New Year\'s Day with British friends.','We celebrate new year\'s day with British friends.','We celebrate New Year\'s Day with british friends.']],
['Choose the correct version.','She said, "We will leave now."','Full sentence inside quotes → capital.',['She said, "We will leave now."','She said, "we will leave now."','she said, "We will leave now."']],
['Choose the correct version.','He studies history at the University of Lille.','Field lowercase; institution name capitalized.',['He studies history at the University of Lille.','He studies History at the university of Lille.','He studies history at the university of lille.']],
['Choose the correct version.','My friend and I visited the Eiffel Tower in winter.','"I" always capitalized; proper noun capitalized; season lowercase.',['My friend and I visited the Eiffel Tower in winter.','My friend and i visited the Eiffel Tower in winter.','My friend and I visited the eiffel tower in Winter.']]]},

{id:'dates',t:'dates',title:'Dates: US vs UK',desc:'US = month first + comma · UK = day first, no comma.',opts:null,items:[
['Write 6 July 2026 in US style.','July 6, 2026','Month Day, Year with a comma.',['July 6, 2026','July 6 2026','6 July, 2026']],
['Write March 4, 2026 in UK style.','4 March 2026','Day Month Year, no comma.',['4 March 2026','4 March, 2026','March 4 2026']],
['In a UK document, 03/04/2026 means…','3 April 2026','UK = day first.',['3 April 2026','March 4, 2026','4 March 2026']],
['In a US document, 03/04/2026 means…','March 4, 2026','US = month first.',['March 4, 2026','3 April 2026','4 March 2026']],
['Which is best in formal US business writing?','January 12, 2026','Formal writing prefers no ordinal.',['January 12, 2026','January 12th, 2026','the twelfth of January 2026']],
['Which one mixes the two systems incorrectly?','12 January, 2026','UK order with a US comma.',['12 January, 2026','12 January 2026','January 12, 2026']],
['How is 6 July 2026 usually spoken in UK English?','"the sixth of July, twenty twenty-six"','Spoken English uses "the … of …".',['"the sixth of July, twenty twenty-six"','"July six, twenty twenty-six"','"six July twenty twenty-six"']],
['In US style, 07/06/2026 means…','July 6, 2026','Month first.',['July 6, 2026','7 June 2026','June 7, 2026']],
['Which is an acceptable informal UK date?','6th July 2026','Ordinal optional, UK order, no comma.',['6th July 2026','July 6th, 2026','6th of July, 2026']]]},

{id:'punct',t:'punct',title:'Which punctuation mark?',desc:'From the Thesaurus.com list of 26 marks.',opts:null,items:[
['pages 20 ___ 27','En dash (–)','Ranges.',['En dash (–)','Hyphen (-)','Em dash (—)']],
['father ___ in ___ law','Hyphen (-)','Compound words.',['Hyphen (-)','En dash (–)','Slash (/)']],
['"I was going to tell you ___ but then she walked in."','Em dash (—)','Interrupted speech.',['Em dash (—)','En dash (–)','Hyphen (-)']],
['To add a clarifying word inside a quotation, use…','Square brackets [ ]','Brackets = additions inside quotes.',['Square brackets [ ]','Parentheses ( )','Curly brackets { }']],
['To show that words were removed from a quotation, use…','Ellipsis (…)','Formal use of the ellipsis.',['Ellipsis (…)','Em dash (—)','Asterisk (*)']],
['To join two closely related complete sentences without a connector, use…','Semicolon (;)','A comma alone would be a comma splice.',['Semicolon (;)','Comma (,)','Colon (:)']],
['To introduce a list after a complete sentence, use…','Colon (:)','The colon introduces lists.',['Colon (:)','Semicolon (;)','Hyphen (-)']],
['To form a possessive (my cousin ___ s car), use…','Apostrophe (\')','Possessives and contractions.',['Apostrophe (\')','Comma (,)','Hyphen (-)']],
['To show alternatives such as and ___ or, use…','Slash (/)','Alternatives, relationships, fractions.',['Slash (/)','Backslash (\\)','Pipe (|)']],
['To mark a footnote in academic writing, use…','Asterisk (*)','Asterisk = footnote.',['Asterisk (*)','Caret (^)','Pound sign (#)']],
['Proofreaders use this mark to show where to insert text.','Caret (^)','Also used for exponents (3^4).',['Caret (^)','Tilde (~)','Pipe (|)']],
['Which symbol is fine in an official name but avoided in other formal writing?','Ampersand (&)','e.g. Rock & Roll Hall of Fame.',['Ampersand (&)','Period (.)','Question mark (?)']]]},

{id:'think',t:'think',title:'Divergent or convergent?',desc:'Expand ("Why not?") or narrow ("Why?")',opts:['Divergent','Convergent'],items:[
['Freewriting for five minutes on "Public transport should be free"','Divergent','Generates ideas without judging them.'],
['Choosing the most promising of your four claims as your overall claim','Convergent','Narrows to one option.'],
['Listing as many stakeholders as possible for a fast-food tax','Divergent','Quantity and variety.'],
['Picking the strongest of three objections','Convergent','Evaluates and selects.'],
['Building consequence chains from economic, social and environmental angles','Divergent','Expands outward.'],
['Reordering sentences so the Point comes first','Convergent','Organizes toward one structure.'],
['Mind mapping ideas around "cashless society"','Divergent','Web-like connections.'],
['Combining an overall claim and two supporting claims into one thesis','Convergent','Narrows to one statement.'],
['Asking "Why not?" and treating an obstacle as a design opportunity','Divergent','The "hacker" mindset.'],
['Evaluating ideas step by step to find the best option','Convergent','Analytical and targeted.']]},

{id:'para',t:'read',title:'Paraphrase the question',desc:'Same meaning, your own words and structure (engVid lesson).',opts:null,items:[
['Best paraphrase of: "Modern technology makes life more convenient."','It is true that current technological advancements have improved the level of convenience in modern life.','New words and structure, same meaning.',['It is true that current technological advancements have improved the level of convenience in modern life.','Modern technology makes life more convenient.','Technology makes life harder.']],
['Best paraphrase of: "Are our zoos cruel to wild animals? Discuss."','It is an inhumane practice to keep undomesticated animals in zoos.','Synonyms (cruel → inhumane, wild → undomesticated).',['It is an inhumane practice to keep undomesticated animals in zoos.','Our zoos are cruel to wild animals.','Zoos are places with animals.']],
['Best paraphrase of: "Education is the single most important factor in the development of a country."','Schooling plays a more crucial role than anything else in a nation\'s progress.','Synonyms + new structure; meaning kept.',['Schooling plays a more crucial role than anything else in a nation\'s progress.','Education is the most important factor in developing a country.','A country develops over time.']],
['Best opening for: "Children should never be educated at home by their parents."','Although many people are opposed to homeschooling, I believe that children can greatly benefit from being taught by their parents.','Paraphrase + concession + position.',['Although many people are opposed to homeschooling, I believe that children can greatly benefit from being taught by their parents.','I agree that children should never be educated at home by their parents.','Homeschooling is a word that many people use.']],
['Which word is NOT a synonym of "important"?','trivial','essential, significant and vital all mean important.',['trivial','essential','significant','vital']]]}
];

/* ---------- PARAGRAPH LAB ---------- */
const PIE_PARAS = [
{title:'Regular study sessions',note:'One Point, one Illustration, two Explanation sentences.',s:[
['Regular study sessions are more effective than trying to learn everything immediately before an examination.','P'],
['For example, a student might review one section of a course each evening for a week instead of studying the entire course the night before the test.','I'],
['This schedule gives the student repeated opportunities to recall the material and identify ideas that remain unclear.','E'],
['It also leaves time to ask questions and revisit difficult concepts before the examination.','E']]},
{title:'The cheapest printer',note:'Two Illustration sentences (a contrasting example); contrast and cause connectors in the Explanation.',s:[
['Choosing the cheapest product does not always save money.','P'],
['A consumer might buy an inexpensive printer that breaks down after only a year.','I'],
['A more expensive model, by contrast, might operate reliably for several years.','I'],
['Although the second printer costs more initially, it may cost the consumer less over time because it does not need to be repaired or replaced as often.','E']]},
{title:'Flexible working',note:'Two Point sentences: a function can need more than one sentence.',s:[
['Flexible working arrangements can give companies access to a wider range of potential employees.','P'],
['They may be particularly valuable when a company needs specialized skills that are difficult to find locally.','P'],
['For example, a firm based in Paris could employ a qualified software developer who lives in Lyon.','I'],
['By looking beyond its immediate geographical area, the company increases its chances of finding someone whose skills closely match the position.','E']]},
{title:'Customer reviews',note:'Illustration and Explanation alternate: PIE is not a rigid sequence.',s:[
['Customer reviews can help a business identify different ways to improve customers\' experience with its products.','P'],
['For example, some customers might report that the instructions supplied with a product are difficult to understand.','I'],
['Their feedback alerts the company to a problem that may not have been noticed before.','E'],
['Other customers might complain that the product\'s packaging is difficult to open.','I'],
['This feedback could encourage the company to redesign the packaging so that customers can open it more easily.','E']]},
{title:'University clubs',note:'The final sentence draws the broader lesson: a Conclusion.',s:[
['Joining a university club can help new students develop a sense of belonging.','P'],
['For example, a student who joins the debate club meets people with a shared interest and works with them regularly.','I'],
['These repeated interactions make it easier to form relationships than occasional conversations before or after class.','E'],
['By participating in club activities and contributing to university life, the student may also begin to feel part of something larger.','E'],
['University clubs can therefore help turn an unfamiliar institution into a genuine community.','C']]},
{title:'Part-time jobs (revised version)',note:'Point → example → explanation → consequences → general lesson.',s:[
['Part-time employment can interfere with university students\' academic work when it leaves them too little time to study and rest.','P'],
['For example, a student who works in a restaurant until late at night may have to finish an assignment after returning home.','I'],
['Having less time available can make it difficult to complete the assignment carefully.','E'],
['The student may then rush the work, sleep fewer hours, and lose concentration during class the next day.','E'],
['Students must therefore find a balance between earning money and allowing enough time for their studies.','C']]}
];
const ORDER_PARAS = [
{title:'Part-time jobs',note:'Session 4: the first version had the main point buried in the middle.',s:PIE_PARAS[5].s.map(x=>x[0])},
{title:'Regular study sessions',note:'Point first, then example, then why it works.',s:PIE_PARAS[0].s.map(x=>x[0])},
{title:'University clubs',note:'End with the broader lesson.',s:PIE_PARAS[4].s.map(x=>x[0])},
{title:'Customer reviews',note:'Each explanation must follow its own example.',s:PIE_PARAS[3].s.map(x=>x[0])}
];

/* ---------- ESSAY PROMPTS (all from the course) ---------- */
const PROMPTS = [
'Public transport should be free. To what extent do you agree or disagree?',
'Disposable coffee cups should be banned. To what extent do you agree or disagree?',
'Fast food should be taxed more heavily. To what extent do you agree or disagree?',
'Many countries are moving toward a cashless society. To what extent do you agree or disagree with this trend?',
'Cities should create more bicycle lanes. To what extent do you agree or disagree?',
'Driverless cars should become common. To what extent do you agree or disagree?',
'Universities should ban smartphones during class. To what extent do you agree or disagree?',
'The four-day work week should become standard. To what extent do you agree or disagree?',
'Do people learn more from success or from failure?',
'Shops in France should be allowed to open on Sundays. To what extent do you agree or disagree?',
'Companies should make all job applications anonymous. To what extent do you agree or disagree?',
'Companies should ban business travel whenever a meeting can be held online. To what extent do you agree or disagree?',
'All university lectures should be optional. To what extent do you agree or disagree?',
'All products should be sold without plastic packaging. To what extent do you agree or disagree?',
'Practical work experience is a valuable part of university education. To what extent do you agree or disagree?',
'Using social media can benefit small businesses. To what extent do you agree or disagree?'
];
