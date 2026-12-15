/* Writing Lab · Hadash Academy (private, teacher panel)
   Two tracks, like US schools:
   - Little Writers: Kindergarten and Grade 1 (learning to read and write from zero)
   - Teen Writers: Grade 7 (1° de secundaria) → Grade 12 (graduation), following the US Common Core writing standards (W.6–8.1 argument, .2 informative, .3 narrative)
   Lesson types: letters, sounds, build, sight, write (AI feedback). */
window.WL = {
little: [
 { level: 'Kindergarten', note: 'Letters, sounds and first words — the way American kindergarten teachers start.', lessons: [
  { id: 'k1', type: 'letters', title: 'Letters A to Z', goal: 'Know every letter, its name and its sound.',
    teach: ['Every letter has a NAME and a SOUND.', 'Tap a letter. Listen to its name, its sound and a word that starts with it.', 'Say it with me! Then trace it with your finger or the mouse.'] },
  { id: 'k2', type: 'sounds', title: 'First sounds', goal: 'Hear the first sound of a word and find its letter.',
    teach: ['Listen to the word. What sound do you hear FIRST?', 'Sun… /s/… sun starts with S!', 'Tap the letter that makes the first sound.'] },
  { id: 'k3', type: 'build', title: 'Build words: cat, sun, big', goal: 'Blend sounds to write short words (CVC words).',
    teach: ['Short words have 3 sounds: c – a – t.', 'Say each sound slowly, like a snake: cccc – aaaa – tttt.', 'Tap the letters in order to build the word.'],
    words: [['cat', '🐱'], ['dog', '🐶'], ['sun', '☀️'], ['hat', '🎩'], ['pig', '🐷'], ['bed', '🛏️'], ['bus', '🚌'], ['fox', '🦊'], ['cup', '🥤'], ['map', '🗺️'], ['hen', '🐔'], ['box', '📦'], ['bat', '🦇'], ['fan', '🪭'], ['jam', '🍓'], ['net', '🥅'], ['bug', '🐞'], ['mop', '🧹']] },
  { id: 'k4', type: 'sight', title: 'Sight words', goal: 'Read the little words we use all the time.',
    teach: ['Some words we read by sight, without sounding them out.', 'Listen to the word and tap it.', 'These words are everywhere in books!'],
    words: ['I', 'a', 'the', 'see', 'my', 'like', 'is', 'can', 'go', 'we', 'to', 'and', 'you', 'it', 'in', 'look', 'me', 'up', 'here', 'play'] },
  { id: 'k5', type: 'write', title: 'My first sentence', goal: 'Write a sentence: capital letter, finger spaces and a period.',
    teach: ['A sentence starts with a CAPITAL letter.', 'Leave a finger space between words.', 'A sentence ends with a period ( . ).', 'Example: I see a cat.'],
    frames: ['I see a ___.', 'I like my ___.', 'I can ___.'], model: 'I see a big dog. I like my dog.', minWords: 3, kid: true },
  { id: 'k6', type: 'write', title: 'All about me', goal: 'Write 2–3 sentences about yourself.',
    teach: ['Tell the reader about YOU!', 'Use the sentence starters: I am… / I like… / I can…', 'Check: capital letter, spaces, period.'],
    frames: ['I am ___.', 'I like ___.', 'I can ___.'], model: 'I am Lia. I am 6. I like cats. I can run fast.', minWords: 6, kid: true }
 ]},
 { level: 'Grade 1', note: 'Complete sentences, joining ideas, and short texts with a beginning, middle and end.', lessons: [
  { id: 'g1', type: 'write', title: 'Complete sentences', goal: 'A sentence tells WHO and WHAT they do.',
    teach: ['A complete sentence has a WHO (the subject) and a WHAT (the action).', 'The dog (who) runs in the park (what).', 'Questions end with a question mark ( ? ).'],
    frames: ['The ___ is ___.', 'My friend ___.', 'Can you ___?'], model: 'The cat sleeps on my bed. My friend plays soccer. Can you jump?', minWords: 10, kid: true },
  { id: 'g2', type: 'write', title: 'Join ideas: and, because', goal: 'Use "and" to add and "because" to give a reason.',
    teach: ['"and" joins two ideas: I like apples AND bananas.', '"because" tells WHY: I am happy BECAUSE it is my birthday.'],
    frames: ['I like ___ and ___.', 'I am happy because ___.'], model: 'I like pizza and juice. I am happy because my grandma is here.', minWords: 12, kid: true },
  { id: 'g3', type: 'write', title: 'How to… (first, next, then, last)', goal: 'Tell the steps in order.',
    teach: ['Order words help the reader: First, Next, Then, Last.', 'Topic: How to make a sandwich, How to brush your teeth, How to plant a seed.'],
    frames: ['First, ___.', 'Next, ___.', 'Then, ___.', 'Last, ___.'], model: 'First, I get two slices of bread. Next, I put cheese on one slice. Then, I put the other slice on top. Last, I eat my sandwich!', minWords: 20, kid: true },
  { id: 'g4', type: 'write', title: 'My opinion', goal: 'Say what you like and why.',
    teach: ['An opinion is what YOU think.', 'Say your opinion, give a reason with "because", and end with a closing sentence.'],
    frames: ['My favorite ___ is ___.', 'I like it because ___.', 'That is why ___.'], model: 'My favorite animal is the dolphin. I like it because it is smart and it can swim fast. That is why dolphins are the best!', minWords: 20, kid: true },
  { id: 'g5', type: 'write', title: 'My little story', goal: 'Write a story with a beginning, a middle and an end.',
    teach: ['Beginning: who is in the story and where.', 'Middle: what happens (the problem).', 'End: how it ends.'],
    frames: ['One day, ___.', 'Then, ___.', 'In the end, ___.'], model: 'One day, Max went to the park with his dad. Then, his ball fell in the lake. In the end, a kind man helped them get it back.', minWords: 25, kid: true }
 ]}
],
teen: [
 { level: 'Start here · Placement + Grades 1–6 in brief', note: 'A quick catch-up of what American students learn about writing from Grade 1 to Grade 6, and a placement test to know where to start.', lessons: [
  { id: 'p0', type: 'write', placement: true, std: 'Placement', title: 'Placement test: my writing today', goal: 'Show how you write now, so the tutor can tell you where to start.',
    teach: ['Write about the topic for about 20 minutes. Do your best, without help.', 'Try to write 3 paragraphs: introduction, body and conclusion.', 'The tutor will tell you your writing level (US grade) and what to practice first.'],
    prompt: 'Describe a person you admire and explain why. Give examples.', model: '', minWords: 150, timer: 20 },
  { id: 'c1', type: 'write', std: 'Grades 1–2', title: 'Review 1: sentences that work', goal: 'Capital letters, end marks, complete sentences, and/but/because/so.',
    teach: ['Grades 1–2 teach: every sentence has a subject and a verb, starts with a capital letter and ends with . ? or !', 'Proper nouns always have capitals: Santo Domingo, Monday, Joseph.', 'Join ideas with and, but, because, so.', 'Commas in lists and dates: apples, mangoes and bananas · December 15, 2026.'],
    prompt: 'Write 6 sentences about your favorite place in the Dominican Republic. Use and, but, because and so at least once each.', model: 'My favorite place is Jarabacoa because the mountains are green and cool. We go there in December, and we ride bikes by the river. It is far from Santo Domingo, but the trip is worth it.', minWords: 50 },
  { id: 'c2', type: 'write', std: 'Grades 3–4', title: 'Review 2: paragraphs and linking words', goal: 'Topic sentence, details, closing sentence and linking words.',
    teach: ['Grades 3–4 teach the PARAGRAPH: one main idea, supported by details.', 'Linking words: also, another, for example, because, therefore, since.', 'Opinion pieces: opinion → reasons → conclusion. Informative: topic → facts → conclusion. Narrative: characters → events in order → ending.'],
    plan: ['Topic sentence', 'Detail 1 (for example…)', 'Detail 2 (also…)', 'Closing sentence'],
    prompt: 'Write a paragraph: "The best animal to have as a pet". Give your opinion and two reasons with examples.', model: 'In my opinion, dogs are the best pets for a family. First, they are loyal friends who are always happy to see you…', minWords: 80 },
  { id: 'c3', type: 'write', std: 'Grades 5–6', title: 'Review 3: multi-paragraph writing', goal: 'Introduction, body paragraphs and conclusion, with transitions and formal style.',
    teach: ['Grades 5–6 move from one paragraph to SEVERAL: introduction, body paragraphs, conclusion.', 'Each body paragraph has its own topic sentence.', 'Transitions between paragraphs: In addition, On the other hand, Consequently, In conclusion.', 'Formal style for school: no slang, no texting words.'],
    plan: ['Introduction (main idea)', 'Body 1', 'Body 2', 'Conclusion'],
    prompt: 'Explain the advantages and disadvantages of online classes.', model: 'Online classes became very common in the last few years. They have important advantages, but they also have some disadvantages…', minWords: 160 }
 ]},
 { level: 'Grade 7 · 1° de secundaria', note: 'US Common Core Grade 7 (= 1° de secundaria in DR): sentence variety, the paragraph, and the three types of school writing: narrative, informative and argument.', lessons: [
  { id: 't1', type: 'write', std: 'L.7.1–7.3', title: 'Sentence power', goal: 'Avoid fragments and run-ons. Combine ideas with variety.',
    teach: ['A FRAGMENT is an incomplete idea: "Because it was raining." → add a main clause.', 'A RUN-ON joins two sentences without punctuation: "I was tired I went to bed." → "I was tired, so I went to bed."', 'Use FANBOYS (for, and, nor, but, or, yet, so) with a comma to join two sentences.', 'Start some sentences with: When…, Although…, After…, Because… (complex sentences).'],
    prompt: 'Write 6 different sentences about your weekend: 2 simple, 2 compound (with FANBOYS) and 2 complex (starting with When/Although/Because/After).', model: 'I went to the beach on Saturday. My cousins came too, and we built a huge sandcastle. Although the water was cold, we swam for an hour. When the sun went down, we ate fried fish with my grandparents.', minWords: 60 },
  { id: 't2', type: 'write', std: 'W.7.2', title: 'The perfect paragraph', goal: 'Topic sentence, supporting details and a concluding sentence.',
    teach: ['TOPIC SENTENCE: the main idea of the paragraph.', 'SUPPORTING DETAILS: 3 sentences with facts, examples or explanations.', 'TRANSITIONS: First, In addition, For example, Finally.', 'CONCLUDING SENTENCE: repeats the main idea with new words.'],
    plan: ['Topic sentence', 'Detail 1', 'Detail 2', 'Detail 3', 'Concluding sentence'],
    prompt: 'Write one paragraph: "Why is exercise important for teenagers?"', model: 'Exercise is one of the best habits a teenager can have. First, it keeps the heart and muscles strong. In addition, it helps us sleep better and feel less stressed after a long school day. For example, a short bike ride can improve your mood in minutes. Clearly, moving our bodies every day helps us feel healthy and happy.', minWords: 80 },
  { id: 't3', type: 'write', std: 'W.7.3', title: 'Narrative: a true story', goal: 'Tell a personal story with a hook, a clear sequence, dialogue and a reflection.',
    teach: ['HOOK: start with action, a question or a sound ("Splash!").', 'SEQUENCE: beginning – problem – climax – ending. Use time words: At first, Suddenly, Later, Finally.', 'DIALOGUE: use quotation marks: "Watch out!" my sister shouted.', 'SENSORY DETAILS: what you saw, heard, smelled, felt.', 'REFLECTION: what you learned.'],
    plan: ['Hook', 'Beginning (who, where, when)', 'Problem', 'Most exciting moment', 'Ending + what I learned'],
    prompt: 'Write a true story about a time you learned something new (a sport, an instrument, a skill).', model: '"You can do it!" my dad shouted from the shore. I was standing on a surfboard for the first time, and my legs were shaking like jelly…', minWords: 180 },
  { id: 't4', type: 'write', std: 'W.7.2', title: 'Informative writing', goal: 'Explain a topic with facts, definitions and examples in a formal style.',
    teach: ['INTRODUCTION: present the topic and why it matters.', 'BODY: each paragraph explains one part, with facts, definitions and examples.', 'Use precise vocabulary and a formal style (no "gonna", no "stuff").', 'CONCLUSION: sum up the most important information.'],
    plan: ['Introduction', 'Body 1 (fact/definition)', 'Body 2 (example)', 'Conclusion'],
    prompt: 'Explain how hurricanes form and how families can prepare for them.', model: 'Hurricanes are powerful storms that form over warm ocean water. In the Caribbean, hurricane season lasts from June to November…', minWords: 200 },
  { id: 't5', type: 'write', std: 'W.7.1', title: 'Argument: claim and reasons', goal: 'State a claim and support it with clear reasons and evidence.',
    teach: ['CLAIM: your position ("Schools should start later.").', 'REASONS: why you think so (2–3).', 'EVIDENCE: facts, examples, numbers, expert opinions.', 'COUNTERCLAIM: "Some people say… However…" (new in Grade 7).', 'CONCLUSION: restate your claim and a final thought.'],
    plan: ['Claim', 'Reason 1 + evidence', 'Reason 2 + evidence', 'Counterclaim + response', 'Conclusion'],
    prompt: 'Should students be allowed to use phones at school? Write your argument.', model: 'Phones should be allowed at school, but only for learning. First, they give students quick access to dictionaries and research tools…', minWords: 220 },
  { id: 't6', type: 'write', std: 'W.7.1–7.2', title: 'The five-paragraph essay', goal: 'Introduction with a thesis, three body paragraphs and a conclusion.',
    teach: ['INTRODUCTION: hook + background + THESIS (your main idea + 3 points).', 'BODY 1, 2, 3: one point each, with a topic sentence and evidence.', 'CONCLUSION: restate the thesis in new words and end with a strong final thought.', 'Transitions between paragraphs: To begin with, Another reason, Most importantly, In conclusion.'],
    plan: ['Hook + thesis', 'Body 1', 'Body 2', 'Body 3', 'Conclusion'],
    prompt: 'What makes a good friend? Write a five-paragraph essay.', model: 'Everyone needs someone to laugh with, to trust and to count on. A good friend is loyal, honest and supportive…', minWords: 300 }
 ]},
 { level: 'Grade 7 · Revise and write on time', note: 'Grade 7 closes with revision and timed writing. Next: Grade 8 (2° de secundaria) up to Grade 12 (graduation).', lessons: [
  { id: 't7', type: 'write', std: 'W.7.5 · L.7.3', title: 'Revise like a writer', goal: 'Make your writing clearer and stronger: precise words, varied sentences, no repetition.',
    teach: ['Replace weak words: good → excellent, helpful, delicious; said → explained, whispered, shouted.', 'Vary sentence beginnings and lengths.', 'Cut repetition and unnecessary words.', 'Read it aloud: if you stumble, revise.'],
    prompt: 'Rewrite and improve this paragraph: "The trip was good. We went to the beach. The beach was nice. The water was nice. We ate food. The food was good. It was a good day."', model: 'Our family trip to Bayahíbe was unforgettable. The crystal-clear water sparkled under the morning sun, and we spent hours snorkeling among bright blue fish…', minWords: 80 },
  { id: 't8', type: 'write', std: 'W.7.10 · timed', title: 'Timed opinion essay (40 minutes)', goal: 'Plan quickly, write a clear essay and check it in 40 minutes.',
    teach: ['5 minutes: plan (thesis + 2–3 main ideas).', '30 minutes: write introduction, 2 body paragraphs, conclusion.', '5 minutes: check grammar, spelling and connectors.', 'Aim for at least 250 words.'],
    prompt: 'Some people think children should learn a second language at primary school; others think it is better to start in secondary school. Discuss both views and give your opinion.', model: 'Learning a foreign language has become essential in today’s connected world. While some argue that…', minWords: 250, timer: 40 }
 ]}
],
adult: [
 { level: 'IELTS Writing · preparation', note: 'Task 1 (Academic report or General Training letter, 150+ words, 20 min) and Task 2 (essay, 250+ words, 40 min). Scored with the official criteria, band 0–9.', lessons: [
  { id: 'i0', type: 'write', ielts: 2, std: 'IELTS overview', title: 'How IELTS Writing works', goal: 'Understand the two tasks and the four marking criteria.',
    teach: ['Task 1 (20 minutes, 150+ words): Academic = describe a graph, table, map or process. General Training = write a letter.', 'Task 2 (40 minutes, 250+ words): an essay giving your opinion or discussing an issue. It counts double.', 'Four criteria, 25% each: Task Response/Achievement, Coherence & Cohesion, Lexical Resource (vocabulary), Grammatical Range & Accuracy.', 'Band 7 needs: a clear position, logical paragraphs, a range of vocabulary and complex sentences with few errors.'],
    prompt: 'Warm-up: In about 150 words, explain why you want to take IELTS and what band you need.', minWords: 120 },
  { id: 'i1', type: 'write', ielts: 1, std: 'Task 1 · Academic', title: 'Task 1: describe a chart', goal: 'Overview + key features + comparisons, without opinions.',
    teach: ['Paragraph 1: paraphrase the question (what the chart shows).', 'Paragraph 2: OVERVIEW — the 2 most important trends (no numbers needed).', 'Paragraphs 3–4: details with numbers and comparisons: rose sharply, fell slightly, remained stable, peaked at, twice as many as.', 'Never give your opinion in Task 1.'],
    prompt: 'The table shows the percentage of households with internet access in three countries: Dominican Republic 2010: 12%, 2015: 32%, 2020: 62%; Mexico 2010: 22%, 2015: 39%, 2020: 60%; Spain 2010: 59%, 2015: 79%, 2020: 95%. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.', minWords: 150, timer: 20 },
  { id: 'i2', type: 'write', ielts: 1, std: 'Task 1 · General Training', title: 'Task 1: write a letter', goal: 'Cover the 3 bullet points with the right tone (formal, semi-formal or informal).',
    teach: ['Read who you write to: a manager or company = formal (Dear Sir or Madam / Yours faithfully). Someone you know = informal (Dear Ana / Best wishes).', 'One paragraph for each bullet point.', 'Open with the purpose: I am writing to…', 'Close politely: I look forward to hearing from you.'],
    prompt: 'You recently bought a laptop online, but it arrived damaged. Write a letter to the company. In your letter: describe what you bought, explain the problem, and say what you want the company to do.', minWords: 150, timer: 20 },
  { id: 'i3', type: 'write', ielts: 2, std: 'Task 2 · Opinion', title: 'Task 2: opinion essay', goal: 'A clear position from the introduction to the conclusion.',
    teach: ['Introduction: paraphrase the question + your clear opinion (thesis).', 'Body 1 and Body 2: one main reason each, explained and with an example.', 'Conclusion: restate your opinion in new words.', 'Useful language: I strongly believe that… · This is mainly because… · For instance… · Therefore…'],
    prompt: 'Some people believe that technology has made our lives more complicated. To what extent do you agree or disagree?', minWords: 250, timer: 40 },
  { id: 'i4', type: 'write', ielts: 2, std: 'Task 2 · Discussion', title: 'Task 2: discuss both views', goal: 'Present both sides fairly and give your own opinion.',
    teach: ['Introduction: paraphrase + "This essay will discuss both views before giving my opinion."', 'Body 1: view A with reasons. Body 2: view B with reasons (usually your side).', 'Conclusion: summary + your opinion.', 'Useful language: On the one hand… · On the other hand… · Supporters of this view argue that…'],
    prompt: 'Some people think that university education should be free for everyone. Others believe students should pay for their studies. Discuss both views and give your own opinion.', minWords: 250, timer: 40 },
  { id: 'i5', type: 'write', ielts: 2, std: 'Task 2 · Problem–solution', title: 'Task 2: problems and solutions', goal: 'Explain causes or problems and propose realistic solutions.',
    teach: ['Body 1: two main problems/causes, explained.', 'Body 2: one solution for each problem, with an example of how it works.', 'Useful language: One major cause is… · This leads to… · An effective solution would be… · Governments should…'],
    prompt: 'In many cities, traffic congestion is becoming a serious problem. What are the causes, and what solutions can you suggest?', minWords: 250, timer: 40 }
 ]},
 { level: 'Professional Writing · emails at work', note: 'Clear, polite emails and messages for your boss, clients and colleagues: tone, structure and grammar.', lessons: [
  { id: 'w1', type: 'write', pro: true, std: 'Email basics', title: 'The perfect work email', goal: 'Subject line, greeting, purpose first, clear request, polite closing.',
    teach: ['SUBJECT: short and specific — "Request: day off on Friday, May 9".', 'GREETING: Dear Mr. Pérez, (formal) · Hi Ana, (friendly).', 'FIRST LINE = PURPOSE: I am writing to ask… / I would like to let you know…', 'One idea per short paragraph. End with the action you need and a deadline.', 'CLOSING: Best regards, / Kind regards, + your name.'],
    prompt: 'Write an email to your manager asking for a day off next Friday for a family appointment. Offer to finish your pending work before.', minWords: 80 },
  { id: 'w2', type: 'write', pro: true, std: 'Tone', title: 'Polite and professional tone', goal: 'Turn direct or emotional messages into polite, professional ones.',
    teach: ['Soften requests: "Send me the report" → "Could you please send me the report by Thursday?"', 'Avoid blame: "You made a mistake" → "It seems there was an error in…"', 'Use "would", "could", "I would appreciate it if…"', 'Stay positive and solution-focused.'],
    prompt: 'Rewrite this message in a professional tone: "You never answer my emails. I need the invoices NOW or I can’t close the month."', minWords: 60 },
  { id: 'w3', type: 'write', pro: true, std: 'Updates & follow-ups', title: 'Updates and follow-ups', goal: 'Report progress and follow up without sounding pushy.',
    teach: ['Update: what is done, what is pending, next steps, any risk.', 'Use bullet points for several items.', 'Follow-up: "I just wanted to follow up on…" / "Could you let me know when…?"'],
    prompt: 'Write a weekly update email to your boss about the monthly closing: what you finished, what is pending, and one problem you need help with.', minWords: 120 },
  { id: 'w4', type: 'write', pro: true, std: 'Difficult emails', title: 'Apologies and complaints', goal: 'Apologize or complain clearly, calmly and with a solution.',
    teach: ['Apology: acknowledge → explain briefly → solution → prevention. "I apologize for the delay in…"', 'Complaint: facts → impact → what you want → deadline. Calm and specific.', 'Never write when angry: wait, then edit.'],
    prompt: 'You sent a client the wrong invoice. Write an apology email with the correct information and a solution.', minWords: 100 },
  { id: 'w5', type: 'write', pro: true, std: 'Career', title: 'Cover letter', goal: 'Present yourself for a job in a clear, confident and professional way.',
    teach: ['Paragraph 1: the job you are applying for and a strong opening line.', 'Paragraph 2: 2–3 achievements with results (numbers if possible).', 'Paragraph 3: why this company + your interest.', 'Closing: availability for an interview and thanks.'],
    prompt: 'Write a cover letter for a position as an accounting assistant at an international company.', minWords: 200 }
 ]}
]};
