// The key ideas of the Political Science final exam (pol/site/p2_exam.js), kept on the server: the request never supplies them.
// Each question has its key ideas (the AI marks each one 1, 0.5 or 0; the page turns them into points). The student's
// answer is marked in the language it is written in. Q1 has two ideas, one per argument: a student who gives two solid
// arguments gets full marks.
export const POL_RUBRIC = {
  q1: {
    q: `Imagine you are in a discussion with someone who makes the sweeping claim that "Gen Z does not care about politics". What could two empirically substantiated arguments be to contradict, or at least nuance, this claim?`,
    ideas: [
      `Argument 1, life stage or generation rather than indifference: abstention is a life-cycle effect (the "civic moratorium" of studies, first job and settling down, as Muxel describes), or a generation effect (46% of people under 35 see voting as a right rather than a duty, against 23% of people over 65), so it does not show a lasting lack of interest in politics.`,
      `Argument 2, participation takes other forms: young people take part in unconventional ways (petitions, boycotts, demonstrations, online mobilisation), and conventional and unconventional participation are not exclusive (67% of young people who are ready to protest also say voting is useful); not identifying with a party is not the same as not caring about politics (political disaffiliation).`,
    ],
  },
  q2: {
    q: `What are the differences between a "state," a "government," and a "nation"? How would you define these terms in relation to one another?`,
    ideas: [
      `State: a set of institutions and specialised personnel that regulates a territory and its population, claims sovereignty and holds the monopoly of the legitimate use of physical force within that territory (Weber).`,
      `Government: the people and bodies who hold office and run the state at a given time; governments change while the state persists.`,
      `Nation: a group of people who feel united by shared characteristics (such as ancestry, history, culture, religion or language), identify with them and wish to live together; it rests on a sense of belonging, not on institutions.`,
      `The relation between them: a state need not be a nation, and a nation need not have its own state; one state can contain several nations, and a nation can exist without a state of its own.`,
    ],
  },
  essay: {
    q: `Discuss the following statement: "A central problem in our society is ideology."`,
    ideas: [
      `Defines ideology with care, for example as a neutral set of interpretations, visions and theories of change (social-scientific sense), or as a dominant, distorting set of ideas (Marx), and says which sense is used.`,
      `Applies the "glasses" idea: no one perceives reality directly, so the accusation of being ideological can be made by every actor, including the person who makes the claim.`,
      `Weighs the claim with arguments: how ideology can distort perception, polarise debate or serve a ruling class (Marx), or become dogmatic (Oakeshott), or on the other hand provide social cement and unavoidable frames (Heywood, Mannheim).`,
      `Considers rival problems that might be more central in society (for example economic inequality, institutions, social cohesion) and judges whether ideology is central or one factor among others.`,
      `Supports the discussion with concrete evidence or examples, such as the Meliora case, media framing, or essentially contested concepts such as justice or security.`,
      `Reaches a reasoned, qualified conclusion that states the strengths and limits of the statement.`,
    ],
  },
  c1: {
    q: `A - Understanding ideologies. Q.1. Explain how political ideas act as "glasses" that shape the way actors interpret the migrant housing crisis. Compare how the UWF and the MPP each "see" the same event differently.`,
    ideas: [
      `Explains that political ideas act as glasses: each actor interprets the same event through its own ideas, so there is no neutral reading.`,
      `The UWF sees exploitation by the ruling class and by owners who profit from housing workers; its Marxist lens reads the event as a sign of class domination.`,
      `The MPP sees social disorder and a threat to cultural cohesion caused by immigration; its conservative lens stresses order, authority, tradition and national identity.`,
    ],
  },
  c2: {
    q: `Q.2. Analyze the UWF's statement bearing in mind Marx's understanding of ideology. Which Marxist ideas does the statement reflect?`,
    ideas: [
      `Ideology as a dominant set of ideas that serves the ruling class and hides exploitation from the workers (Marx's view).`,
      `Class structure and exploitation: owners of the means of housing and production profit from workers' misery; class conflict underlies the event.`,
      `False consciousness: the dominant ideology keeps citizens, including underprivileged ones, from seeing their exploitation.`,
    ],
  },
  c3: {
    q: `Q.3. Similarly, which conservative ideas does the MPP's statement reflect?`,
    ideas: [
      `Social order and authority: order and duty are presented as the conditions of harmony, with authority reinforced.`,
      `Tradition and national identity: traditional values and national identity are the basis of social cohesion.`,
      `Caution about radical change and ideological activists: human beings need order, and radical movements misrepresent reality (conservative scepticism of abstract ideas).`,
    ],
  },
  c4: {
    q: `Q.4. Write a short statement on this topic that could come from a liberal party in the country of Meliora. The statement should be of similar length to those by the UWF and the MPP.`,
    ideas: [
      `Individual rights and equal dignity: the rights and dignity of the migrant workers count as those of every individual.`,
      `Rule of law and accountability: an inquiry into the allegedly diverted funds and enforcement of housing standards, with fair, lawful processes.`,
      `Rational, evidence-based debate and toleration: a response that weighs facts and rejects polarised, ideological accusations, while respecting differing views.`,
    ],
  },
  c5: {
    q: `B - The social-scientific understanding of ideology. Q.5. Identify one essentially contested concept that is present, either explicitly or implicitly, in the public debate on migration in Meliora. Explain why this concept is contested, and how different actors may "decontest" it differently.`,
    ideas: [
      `Names an essentially contested concept present in the debate on migration (for example justice, fairness, equality, freedom, security or cultural cohesion) and notes that it is valued positively.`,
      `Explains why it is contested: it can be described in different ways and its meaning evolves, so its proper use always involves dispute (Gallie).`,
      `Shows that actors decontest it differently: for example justice as equality of outcome for the UWF, and security or cohesion for the MPP, each presented as the only correct meaning (Freeden).`,
    ],
  },
};
