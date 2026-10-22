/* ================= COURSE CAUSAL DIAGRAMS =================
   node: [id, label, type(env|soc|eco|neu), x, y]   (x,y = centre)
   edge: [from, to, sign(+1|-1), opts?]  opts: {bend, via:[[x,y]...]}
*/
const DIAGRAMS = [
{ id:'heat', title:'Heatwaves (Session 1)', w:1000, h:610, nw:170, nh:48,
  intro:'Session 1\'s non-exhaustive diagram links the causes of heatwaves (greenhouse gases, global warming) to their environmental, social and economic consequences, and shows how several consequences come back to the cause.',
  takeaway:'One phenomenon, three pillars, all connected. Feedback loops can amplify the problem (R) or dampen it (B), and a way of adapting (air conditioning) can make the problem worse: an unintended consequence.',
  nodes:[
    ['ghg','GHG concentration in the atmosphere','env',430,40],
    ['temp','Global average temperature','env',430,120],
    ['heat','Heatwave frequency and severity','env',430,200],
    ['soil','Level of soil drying','env',255,290],
    ['veg','Vegetation stress','env',150,380],
    ['fire','Forest fires','env',360,380],
    ['abs','CO₂ absorption','env',150,480],
    ['emis','CO₂ emissions','env',360,480],
    ['indoor','Indoor temperatures','soc',620,290],
    ['ac','Air-conditioning use','soc',620,380],
    ['elec','Electricity consumption','eco',620,480],
    ['price','Electricity price','eco',620,570],
    ['health','Health problems','soc',880,290],
    ['epov','Energy poverty rate','soc',880,380],
    ['mon','Monetary poverty rate','soc',880,480]],
  edges:[
    ['ghg','temp',1],['temp','heat',1],['heat','soil',1],['heat','indoor',1],
    ['soil','veg',1],['soil','fire',1],['veg','abs',-1],['fire','emis',1],
    ['abs','ghg',-1,{via:[[40,480],[40,58]],labAt:[250,46]}],
    ['emis','ghg',1,{via:[[360,545],[20,545],[20,28]],labAt:[130,16]}],
    ['indoor','ac',1,{bend:28}],['ac','indoor',-1,{bend:28}],
    ['ac','elec',1],['ac','emis',1],['elec','emis',1],
    ['elec','price',1,{bend:24}],['price','elec',-1,{bend:24}],
    ['price','epov',1,{path:[[709,566],[791,394]],labAt:[738,452]}],
    ['indoor','health',1],['indoor','epov',1],['mon','epov',1]],
  notes:{
    'ghg>temp':'Greenhouse gases trap heat in the atmosphere (the greenhouse effect): more GHG, warmer planet.',
    'temp>heat':'A warmer climate makes heatwaves more frequent and more severe.',
    'heat>soil':'Heat and evaporation dry out the soil.',
    'heat>indoor':'During a heatwave, buildings heat up: indoor temperatures rise.',
    'soil>veg':'Drier soil leaves less water for plants: vegetation is stressed.',
    'soil>fire':'Dry soil and dry vegetation burn more easily: more forest fires.',
    'veg>abs':'Stressed plants close their stomata (the tiny pores in their leaves) and absorb less CO₂. Opposite directions, so "−".',
    'fire>emis':'Burning forests release the carbon stored in the wood as CO₂.',
    'abs>ghg':'CO₂ absorbed by plants is taken out of the air: the more is absorbed, the lower the GHG concentration ("−").',
    'emis>ghg':'Emitted CO₂ adds to the stock of greenhouse gases in the atmosphere.',
    'indoor>ac':'The hotter it is inside, the more people switch on air conditioning.',
    'ac>indoor':'The desired effect: air conditioning cools the room, so indoor temperatures fall ("−").',
    'ac>elec':'Air conditioners run on electricity.',
    'ac>emis':'Air conditioning adds emissions directly, on top of the path through electricity: this is where the unintended consequence starts.',
    'elec>emis':'Where electricity comes from fossil fuels, using more of it emits more CO₂ (French electricity is comparatively low-carbon; in many countries it is not).',
    'elec>price':'Higher demand for electricity pushes its price up.',
    'price>elec':'A higher price discourages consumption: people use less electricity ("−").',
    'price>epov':'Higher energy bills push more low-income households into energy poverty.',
    'indoor>health':'Heat at home causes heatstroke, dehydration and poor sleep, and worsens existing illnesses.',
    'indoor>epov':'Households that cannot afford to cool their homes suffer from the heat: hotter homes mean more energy poverty.',
    'mon>epov':'Poorer households spend a bigger share of their income on energy: more monetary poverty, more energy poverty.'
  },
  loopOrder:['abs|ghg|heat|soil|temp|veg','emis|fire|ghg|heat|soil|temp','ac|emis|ghg|heat|indoor|temp','ac|elec|emis|ghg|heat|indoor|temp','ac|indoor','elec|price'],
  loopPos:{'abs|ghg|heat|soil|temp|veg':[205,175],'emis|fire|ghg|heat|soil|temp':[255,430],'ac|emis|ghg|heat|indoor|temp':[478,318],'ac|elec|emis|ghg|heat|indoor|temp':[470,378],'ac|indoor':[620,335],'elec|price':[620,525]},
  loopNotes:{
    'ac|indoor':'The desired effect of air conditioning. Hotter rooms → more air conditioning → cooler rooms. One "−" sign, so the loop dampens the rise in indoor temperature.',
    'elec|price':'More electricity used → higher price → people use less. One "−" sign: consumption is held back (slide 26).',
    'abs|ghg|heat|soil|temp|veg':'Warming dries soils and stresses vegetation, which then absorbs less CO₂, so more CO₂ stays in the air and warming continues. Two "−" signs (an even number) → reinforcing. Slide 26 sums it up as temperature ⇄ soil drying.',
    'emis|fire|ghg|heat|soil|temp':'Warming → drier soils → more forest fires → more CO₂ → more warming. Only "+" signs → reinforcing.',
    'ac|emis|ghg|heat|indoor|temp':'The UNINTENDED CONSEQUENCE: heat → more air conditioning → more CO₂ → more warming → even more heat. Only "+" signs → reinforcing.',
    'ac|elec|emis|ghg|heat|indoor|temp':'The same unintended consequence through electricity: air conditioning → electricity consumption → CO₂ emissions → warming.'
  },
  tour:[
    { t:'The starting point', n:['ghg','temp','heat'], x:'More greenhouse gases warm the planet, and a warmer planet has more frequent and more severe heatwaves. Everything else in the diagram follows from this chain.' },
    { t:'Environmental consequences', n:['heat','soil','veg','fire','abs','emis'], x:'Heatwaves dry the soil. Dry soil stresses vegetation, which then absorbs less CO₂, and it fuels forest fires, which release CO₂.' },
    { t:'Warming feeds itself (R1, R2)', n:['ghg','temp','heat','soil','veg','fire','abs','emis'], x:'Both paths lead back to more GHG in the atmosphere: warming causes changes that cause more warming. These are reinforcing (positive) loops: they amplify the initial change.' },
    { t:'Adapting: air conditioning (B1, B2)', n:['heat','indoor','ac','elec','price'], x:'Heatwaves raise indoor temperatures, so people use more air conditioning. Its desired effect is a balancing loop (B1): it cools the room. More electricity use also raises the price, which limits consumption (B2).' },
    { t:'The unintended consequence (R3, R4)', n:['ghg','temp','heat','indoor','ac','elec','emis'], e:['ghg>temp','temp>heat','heat>indoor','indoor>ac','ac>emis','ac>elec','elec>emis','emis>ghg'], x:'Air conditioning emits CO₂, directly and through electricity production. That CO₂ feeds global warming and more heatwaves: the way people adapt to the problem makes it worse. This is an unintended consequence (effet pervers).' },
    { t:'Social consequences', n:['indoor','health','epov','price','mon'], e:['indoor>health','indoor>epov','price>epov','mon>epov'], x:'Hotter homes cause health problems and energy poverty. Higher electricity prices and monetary poverty push energy poverty up too: heatwaves hit low-income households hardest.' }
  ]},
{ id:'grades', title:'Grades & motivation (Session 1)', w:780, h:380, nw:170, nh:48,
  intro:'The course\'s teaching example: what drives a student\'s grades, and how grades act back on motivation through parents\' reactions.',
  takeaway:'A loop with an odd number of "−" signs is balancing: it pulls the variable back towards where it was.',
  nodes:[
    ['mot','Motivation','neu',250,52],['rep','Parental reprimands','neu',560,52],
    ['att','Attention level in class','neu',150,190],['study','Study intensity','neu',150,290],
    ['mast','Mastery of course content','neu',400,240],['exam','Exam difficulty','neu',400,330],
    ['grade','Grades achieved','neu',650,240]],
  edges:[
    ['mot','att',1,{via:[[40,44],[40,190]],labAt:[52,205]}],['mot','study',1,{via:[[24,60],[24,290]],labAt:[52,305]}],
    ['att','mast',1],['study','mast',1],['mast','grade',1],['exam','grade',-1],
    ['grade','rep',-1,{via:[[760,240],[760,52]]}],['rep','mot',1]],
  notes:{
    'mot>att':'A motivated student pays more attention in class.',
    'mot>study':'A motivated student studies more.',
    'att>mast':'All else being equal, the more attentive a student is in class, the better they master the content.',
    'study>mast':'More study → better mastery of the course content.',
    'mast>grade':'Better mastery → higher grades.',
    'exam>grade':'The harder the exam, the lower the grades (all else being equal): opposite directions, so "−".',
    'grade>rep':'Higher grades → fewer parental reprimands; lower grades → more reprimands ("−").',
    'rep>mot':'In this example, reprimands push the student to work harder: more reprimands → more motivation.'
  },
  loopOrder:['att|grade|mast|mot|rep','grade|mast|mot|rep|study'],
  loopPos:{'att|grade|mast|mot|rep':[400,135],'grade|mast|mot|rep|study':[150,240]},
  loopNotes:{
    'att|grade|mast|mot|rep':'If grades fall, parents reprimand more, motivation rises, the student pays more attention, masters the content better, and grades go back up. One "−" (grades → reprimands) → balancing.',
    'grade|mast|mot|rep|study':'The same correction through study intensity: lower grades → more reprimands → more motivation → more study → better grades. One "−" → balancing.'
  },
  tour:[
    { t:'A simple chain', n:['att','mast','grade'], x:'The more attentive a student is, the better they master the content and the higher their grades. Read every arrow "all else being equal".' },
    { t:'More causes', n:['att','study','exam','mast','grade'], e:['att>mast','study>mast','mast>grade','exam>grade'], x:'Study intensity also improves mastery, while a harder exam lowers grades: a "−" link, the two variables move in opposite directions.' },
    { t:'The way back', n:['grade','rep','mot','att','study'], e:['grade>rep','rep>mot','mot>att','mot>study'], x:'Grades act on their own causes: low grades bring parental reprimands, which raise motivation, so the student pays more attention and studies more.' },
    { t:'Two balancing loops (B1, B2)', n:['mot','att','study','mast','grade','rep'], x:'Each loop contains one "−" (grades → reprimands), an odd number, so both are balancing: when grades fall, the system reacts to push them back up.' }
  ]},
{ id:'timber', title:'Timber & MSY (Session 2)', w:820, h:300, nw:160, nh:52,
  intro:'Von Carlowitz\'s observations in 18th-century Saxony, turned into a causal chain (there is no loop): what happens when a forest is overexploited.',
  takeaway:'Two "−" links in a row give a "+" overall: harvesting more (beyond the MSY) ends up raising the timber price. These links only hold beyond the forest\'s maximum sustainable yield.',
  nodes:[
    ['harv','Quantity of timber harvested','eco',95,150],['avail','Timber available for harvesting','env',300,150],
    ['tprice','Timber price','eco',505,150],['profit','Profitability of the forestry industry','eco',710,70],
    ['needs','Population\'s ability to meet essential needs','soc',710,230]],
  edges:[['harv','avail',-1],['avail','tprice',-1],['tprice','profit',-1],['tprice','needs',-1]],
  notes:{
    'harv>avail':'Beyond the forest\'s MSY, cutting more than grows back leaves less timber available ("−").',
    'avail>tprice':'Scarcer timber → higher price ("−": opposite directions).',
    'tprice>profit':'Timber is a cost for the industry that depends on it (in Saxony, the silver mines needed huge amounts of wood): a higher price cuts profitability. The course signs this link "−".',
    'tprice>needs':'Wood was an essential good (heating, cooking, building): a higher price makes it harder for people to meet their essential needs.'
  },
  loopOrder:[], loopPos:{}, loopNotes:{},
  tour:[
    { t:'Overharvesting', n:['harv','avail'], x:'After the Thirty Years\' War, logging in Saxony grew to supply the silver mines. Beyond the forest\'s maximum sustainable yield (MSY), harvesting more leaves less timber available.' },
    { t:'Scarcity raises the price', n:['avail','tprice'], x:'Less timber available → a higher timber price. By the early 18th century, Saxony faced a timber shortage.' },
    { t:'A twofold problem', n:['tprice','profit','needs'], x:'The higher price hurt the industry that needed wood and the population, for whom wood was essential. Von Carlowitz\'s answer (1713): keep logging below a threshold, "sustainable yield", the origin of the idea of sustainability.' }
  ]},
{ id:'pop', title:'Population (Meadows, Session 2)', w:780, h:300, nw:150, nh:48,
  intro:'From the Meadows report (MIT, 1972): the population variable depends on two feedback loops, births (reinforcing) and deaths (balancing).',
  takeaway:'A variable\'s path depends on which loop is stronger: (+) ≫ (−) growth, (+) ≈ (−) stability, (−) ≫ (+) decline.',
  nodes:[
    ['births','Births per year','neu',130,120],['popu','Population','neu',390,120],['deaths','Deaths per year','neu',650,120],
    ['fert','Average fertility','neu',130,245],['mort','Average mortality','neu',650,245]],
  edges:[['births','popu',1,{bend:40}],['popu','births',1,{bend:40}],['popu','deaths',1,{bend:40}],['deaths','popu',-1,{bend:40}],
    ['fert','births',1],['mort','deaths',1]],
  notes:{
    'births>popu':'Every birth adds a person: more births per year → a larger population.',
    'popu>births':'More people → more parents → more births per year.',
    'popu>deaths':'More people → more deaths per year (at a given mortality).',
    'deaths>popu':'Every death removes a person: more deaths per year → a smaller population ("−").',
    'fert>births':'Higher average fertility (children per woman) → more births per year.',
    'mort>deaths':'Higher average mortality → more deaths per year.'
  },
  loopOrder:['births|popu','deaths|popu'],
  loopPos:{'births|popu':[260,120],'deaths|popu':[520,120]},
  loopNotes:{
    'births|popu':'More people → more births → even more people. Only "+" signs → reinforcing: on its own, it makes the population grow faster and faster.',
    'deaths|popu':'More people → more deaths → fewer people. One "−" sign → balancing: it holds the population back.'
  },
  tour:[
    { t:'The births loop (R1)', n:['popu','births','fert'], x:'More people → more births → more people: a reinforcing loop. Average fertility sets how strong it is.' },
    { t:'The deaths loop (B1)', n:['popu','deaths','mort'], x:'More people → more deaths → fewer people: a balancing loop. Average mortality sets how strong it is.' },
    { t:'Which loop wins?', n:['births','popu','deaths','fert','mort'], x:'If (+) ≫ (−), the population grows; if (+) ≈ (−), it is stable; if (−) ≫ (+), it declines. Meadows parameterised the diagram (form, strength and delay of each link) to simulate the future, and recommended stabilising the population by equalising births and deaths.' }
  ]},
{ id:'cocoa', title:'Chocolate & warming (Session 4)', w:820, h:340, nw:160, nh:56,
  intro:'Session 4, exercise 1 (possible answer): how global warming affects the cocoa and chocolate industry, from producers to consumers.',
  takeaway:'Climate change is an economic risk for a whole value chain. Lindt & Sprüngli\'s responses (2025): cut its carbon footprint, hedge against cocoa price spikes, develop agroforestry, innovate in its products.',
  nodes:[
    ['gtemp','Global average temperature','env',100,60],['ext','Frequency & intensity of extreme weather events','env',300,60],
    ['dis','Spread of viral diseases and fungi','env',500,60],['cprod','Cocoa production','eco',700,60],
    ['age','Age of cocoa trees','env',500,175],['cprice','Cocoa price','eco',700,285],
    ['chprice','Chocolate price','eco',500,285],['cons','Chocolate consumption','soc',300,285],
    ['summer','Average summer temperature in chocolate-consuming countries','env',100,285]],
  edges:[['gtemp','ext',1],['ext','dis',1],['dis','cprod',-1],['age','cprod',-1],['cprod','cprice',-1],
    ['cprice','chprice',1],['chprice','cons',-1],['gtemp','summer',1],['summer','cons',-1]],
  notes:{
    'gtemp>ext':'A warmer climate brings more frequent and more intense extreme weather: torrential rains and droughts.',
    'ext>dis':'Heavy rains and humidity help viral diseases and fungi spread on cocoa trees.',
    'dis>cprod':'Diseased trees produce fewer cocoa beans ("−").',
    'age>cprod':'Older cocoa trees are less productive ("−").',
    'cprod>cprice':'Less cocoa on the market (about 60% comes from Côte d\'Ivoire and Ghana) → a higher cocoa price ("−").',
    'cprice>chprice':'Cocoa is chocolate\'s main raw material: makers pass the higher cost on to the price.',
    'chprice>cons':'More expensive chocolate → people buy less ("−").',
    'gtemp>summer':'Global warming also raises summer temperatures in the countries that eat chocolate.',
    'summer>cons':'People eat less chocolate when it is very hot ("−").'
  },
  loopOrder:[], loopPos:{}, loopNotes:{},
  tour:[
    { t:'Climate hits production', n:['gtemp','ext','dis','cprod'], x:'Warming → more extreme weather (torrential rains, droughts) → more viral diseases and fungi → less cocoa produced.' },
    { t:'Ageing plantations', n:['age','cprod'], x:'Old cocoa trees also produce less: a cause unrelated to the climate that adds to the problem.' },
    { t:'Prices pass through', n:['cprod','cprice','chprice','cons'], x:'Less cocoa → a higher cocoa price → a higher chocolate price → lower chocolate consumption.' },
    { t:'A second climate path', n:['gtemp','summer','cons'], x:'Warming also raises summer temperatures where chocolate is eaten, and people eat less chocolate in hot weather.' }
  ]}
];

/* starter for the builder */
const BUILDER_SEED = {
  nodes:[['n1','Global average temperature','env',150,70],['n2','Indoor temperatures','soc',430,70],['n3','Air-conditioning use','soc',430,230],['n4','CO₂ emissions','env',150,230]],
  edges:[['n1','n2',1],['n2','n3',1,{bend:26}],['n3','n2',-1,{bend:26}],['n3','n4',1],['n4','n1',1]]
};

/* extra variable names for generated exercises */
const VAR_POOL = ['Car traffic','Air pollution','Respiratory illness','Healthcare spending','Fuel price','Public transport use',
 'Fish stock','Fishing effort','Fishing fleet profits','Tourist numbers','Hotel prices','Local housing prices','Deforestation',
 'Rainfall','Crop yields','Food prices','Household savings','Consumer spending','Company revenues','Hiring','Unemployment',
 'Renewable energy investment','Cost of solar panels','Solar installations','Insulation of buildings','Heating demand',
 'Urban greening','Urban heat island effect','Water scarcity','Irrigation','Groundwater level','Plastic waste','Recycling rate',
 'Biodiversity','Pollination','Insurance premiums','Wildfire risk','Income inequality','Social trust','Carbon tax','Fossil fuel use'];
