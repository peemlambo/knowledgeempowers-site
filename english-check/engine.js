/* KnowledgeEmpowers · free English check (Grades 4 to 10)
   12 tap-answer questions for the learner's grade group: reading (5), language (4) and writing (3).
   Every wrong option names one difficulty, so the report shows the parent exactly what to work on.
   No AI, nothing typed is marked, nothing is sent away while the child works. */
(function () {
  var WA = '27615818059';
  var BOOK = 'https://calendar.google.com/calendar/appointments/schedules/AcZssZ3YCo4xJK479yPtkyK_BtLDKMecV4cOfd_gk-DPgYD-8Uv1btmAdCrs-5E2KpJEd0wrQs0_j1pI';
  var LIVE = /knowledgeempowers\.online$/.test(location.hostname);
  var app = document.getElementById('app');
  var dev = '';   // a random id for this device, so one device cannot save hundreds of results
  try { dev = localStorage.getItem('ke-device-id') || ''; if (!dev) { var a = new Uint8Array(12); crypto.getRandomValues(a); dev = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); localStorage.setItem('ke-device-id', dev); } } catch (e) { dev = 'x'; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function plain(s) { return String(s).replace(/<[^>]+>/g, ''); }
  function ev(name, p) { if (LIVE) try { gtag('event', name, p); } catch (e) {} }

  /* ---------- the parts of the check, in order ---------- */
  var AREAS = [
    { id: 'read', name: 'Reading', parts: ['find', 'infer', 'vocab', 'main', 'purpose'] },
    { id: 'lang', name: 'Language', parts: ['gram', 'punct', 'pos', 'spell'] },
    { id: 'write', name: 'Writing', parts: ['clear', 'order', 'link'] }];
  var PART = {
    find: 'Finding facts in a text', infer: 'Reading between the lines', vocab: 'Word meanings', main: 'The main idea', purpose: 'Why the writer wrote it',
    gram: 'Tenses and agreement', punct: 'Punctuation', pos: 'Parts of speech', spell: 'Spelling',
    clear: 'Clear sentences', order: 'Putting ideas in order', link: 'Linking words' };

  /* ---------- difficulties: what goes wrong, and what to practise at home ---------- */
  var MIS = {
    WORDMATCH: ['Picks an answer because it uses words from the text, not because it answers the question', 'Find the sentence that answers the question, then check the answer means the same thing.'],
    NOTINTEXT: ['Chooses an answer that sounds right but that the text doesn’t say', 'After each answer, ask: “Where does it say that?” and point to the line.'],
    LITERAL: ['Reads only the exact words and misses what the text suggests', 'Ask “How do you know?” and look for clues in what people do and say.'],
    OVERREACH: ['Guesses further than the clues in the text allow', 'A good guess is backed by a clue in the text. Ask: “Which words make you think that?”'],
    REPORTED: ['Mixes up the writer’s own view with views the writer describes', 'Look for words like “however” and “a better approach”: they show what the writer thinks.'],
    CONTEXT: ['Picks a word meaning that doesn’t fit the sentence', 'Read the whole sentence, then try each meaning in place of the word. Which one makes sense?'],
    OPPOSITE: ['Picks the opposite meaning of the word', 'Read the sentence again and look for clues around the word.'],
    LOOKALIKE: ['Confuses the word with a word that looks similar', 'Look at the whole word, not only its first letters, and check the meaning in the sentence.'],
    DETAIL: ['Picks one detail instead of the main idea', 'Ask: “What is the whole text mostly about?” A detail is only one part.'],
    TOOBROAD: ['Picks an idea that is bigger than what the text covers', 'The main idea must fit the whole text, but no more than the text.'],
    PURPOSE: ['Mixes up why texts are written: to tell a story, to inform, to persuade or to instruct', 'Ask: “What does the writer want me to know, feel or do?”'],
    TENSE: ['Mixes up past and present tense', 'Clue words like “yesterday” and “last week” need the past tense.'],
    IRREG: ['Adds -ed to verbs that change in the past tense', 'Learn the irregular past forms: feed → fed, go → went, buy → bought.'],
    AGREE: ['Doesn’t match the verb to the subject', 'Find who or what the sentence is about. One thing: it stores; more than one: they store.'],
    CAPS: ['Leaves out capital letters for names and days', 'Capital letters start a sentence and the names of people, places, days and months.'],
    ENDMARK: ['Uses the wrong mark at the end of a sentence', 'A question ends with ?, a statement ends with a full stop.'],
    APOS: ['Uses an apostrophe to show more than one', 'An apostrophe shows that something belongs (the plant’s leaves), not that there is more than one (plants).'],
    SPEECH: ['Puts speech marks and commas in the wrong places', 'Speech marks go around the exact words spoken, with a comma before “said”.'],
    POS_NV: ['Mixes up nouns and verbs', 'A noun names a person, place or thing; a verb is an action or a state.'],
    POS_AA: ['Mixes up adjectives and adverbs', 'An adjective describes a noun (a slow car); an adverb describes a verb (it moved slowly).'],
    POS_JOIN: ['Mixes up conjunctions with other kinds of words', 'A conjunction joins ideas: and, but, because, although, so.'],
    SOUND: ['Spells words the way they sound', 'Practise tricky words with look, say, cover, write, check.'],
    DOUBLE: ['Leaves out or adds double letters', 'Learn the tricky part of the word: neCeSSary has one c and double s.'],
    HOMO: ['Mixes up words that sound the same', 'it’s = it is. its = belongs to it. Say “it is” in the sentence to check.'],
    RUNON: ['Joins two sentences with only a comma, or with nothing', 'Two complete ideas need a full stop, or a linking word such as “so” or “but”.'],
    FRAGMENT: ['Writes half a sentence, with no main idea', 'A sentence needs someone or something, and what they do. “Because …” alone is not a sentence.'],
    REPEAT: ['Chooses wordy sentences that repeat themselves', 'Say it once, in plain words.'],
    ORDER: ['Doesn’t use time clues to put events in order', 'Ask what had to happen first. Look for clues like first, then, after that, finally.'],
    EXAMPLE: ['Puts an example before the point it supports', 'A good paragraph: the point first, then an example, then what it shows.'],
    LINK: ['Uses a linking word that means the wrong thing', 'because = a reason, so = a result, but and however = a contrast.']
  };

  /* ---------- the passages ---------- */
  var P45 = '<h3>The quiet shed</h3>' +
    '<p>Every morning before school, Thandi fed the hens in her gran’s yard. One Monday she counted only five hens instead of six. Speckles, the smallest one, was missing.</p>' +
    '<p>Thandi looked behind the water tank and under the old wheelbarrow, but there was no sign of her. “She will come back when she is hungry,” said Gran. Thandi was not so sure.</p>' +
    '<p>That afternoon she heard a soft clucking from the garden shed. She pushed the door open slowly. There, on a pile of empty sacks, sat Speckles. Under her were four small brown eggs.</p>' +
    '<p>Thandi smiled and closed the door gently. “Let’s leave her in peace,” she whispered to Gran.</p>';
  var P67 = '<h3>Spekboom: a small plant with a big job</h3>' +
    '<p>Spekboom is a hardy plant that grows wild in the dry Eastern Cape. Its round, fleshy leaves store water, so it can survive long periods without rain. For this reason, many gardeners plant it in water-wise gardens.</p>' +
    '<p>Some people claim that spekboom cleans the air better than a whole forest. Scientists say this claim goes too far, but the plant is still useful. It grows quickly, it needs very little care, and elephants, tortoises and goats enjoy eating its leaves.</p>' +
    '<p>Spekboom is also easy to grow from a cutting. Cut a piece from a healthy plant, push it into the soil, and water it lightly every few days. It usually grows roots within a few weeks.</p>';
  var P810 = '<h3>Phones at school: ban them or teach better habits?</h3>' +
    '<p>Many schools are debating whether learners should be allowed to bring cellphones to class. Those who want a ban argue that phones are a constant distraction: a single notification can break a learner’s concentration for several minutes. They also point out that cyberbullying often happens during school hours.</p>' +
    '<p>However, a complete ban may not be the answer. For many families, a phone is the only way to arrange transport home safely. Teachers can also use phones as learning tools, from a quick quiz to looking up a word.</p>' +
    '<p>A better approach is clear rules: phones stay in bags during lessons unless the teacher asks for them, and they are switched off during tests. Rules like these keep the benefits while limiting the harm. The goal is not to fight technology, but to teach learners to use it wisely.</p>';

  /* ---------- the questions: [text, difficulty or null for right]; sol = [rule, steps] ---------- */
  var SETS = {
    g45: { label: 'Grades 4 and 5', passage: P45, qs: [
      { p: 'find', q: 'How many hens did Thandi count on Monday?', o: [['Five', null], ['Six', 'WORDMATCH'], ['Four', 'WORDMATCH']],
        sol: ['Find the sentence that answers the question.', ['“One Monday she counted only five hens instead of six.”', 'Six is how many there should be. Four is the number of eggs.', 'Thandi counted five hens.']] },
      { p: 'infer', q: 'Why was Speckles in the shed?', o: [['She wanted a safe, quiet place to sit on her eggs.', null], ['She was hungry.', 'WORDMATCH'], ['She was scared of Thandi.', 'OVERREACH'], ['It was raining outside.', 'NOTINTEXT']],
        sol: ['Use the clues the text gives.', ['Speckles was hiding on a pile of sacks.', 'Under her were four eggs.', 'She was in the shed to sit on her eggs where it was safe and quiet.']] },
      { p: 'vocab', q: '“Thandi smiled and closed the door <b>gently</b>.” What does <b>gently</b> mean here?', o: [['Softly and carefully', null], ['With a loud bang', 'OPPOSITE'], ['Very quickly', 'CONTEXT']],
        sol: ['Try each meaning in the sentence.', ['Thandi wanted to leave Speckles in peace.', 'So she would close the door without a noise.', '“Gently” means softly and carefully.']] },
      { p: 'main', q: 'What is this story mostly about?', o: [['Thandi finds out why a hen went missing.', null], ['Thandi feeds the hens before school.', 'DETAIL'], ['Hens lay brown eggs.', 'DETAIL'], ['How to look after farm animals.', 'TOOBROAD']],
        sol: ['Ask what the whole story is about.', ['The story starts with a missing hen.', 'Thandi searches and finds her sitting on eggs.', 'It is mostly about finding out why the hen went missing.']] },
      { p: 'purpose', q: 'Why did the writer write this text?', o: [['To tell a story', null], ['To teach you how to keep hens', 'PURPOSE'], ['To make you buy eggs', 'PURPOSE']],
        sol: ['Look at what the text does.', ['It has a character, a problem and an ending.', 'That is a story.', 'The writer wrote it to tell a story.']] },
      { p: 'gram', q: 'Choose the right word: Yesterday Thandi ___ the hens.', o: [['fed', null], ['feeds', 'TENSE'], ['feeded', 'IRREG']],
        sol: ['“Yesterday” needs the past tense.', ['feed is an irregular verb: we don’t add -ed.', 'feed → fed', 'Yesterday Thandi fed the hens.']] },
      { p: 'punct', q: 'Which sentence is written correctly?', o: [['On Monday, Thandi visited Gran in Soweto.', null], ['On monday, Thandi visited Gran in Soweto.', 'CAPS'], ['On Monday, Thandi visited Gran in Soweto?', 'ENDMARK']],
        sol: ['Check the capital letters and the end mark.', ['Days and places start with a capital letter: Monday, Soweto.', 'It is a statement, not a question, so it ends with a full stop.', 'On Monday, Thandi visited Gran in Soweto.']] },
      { p: 'pos', q: 'In “The small hen sat quietly”, which word is a verb?', o: [['sat', null], ['hen', 'POS_NV'], ['quietly', 'POS_AA']],
        sol: ['A verb is an action.', ['What did the hen do? It sat.', 'hen is a noun; small and quietly describe.', 'The verb is “sat”.']] },
      { p: 'spell', q: 'Which word is spelt correctly?', o: [['because', null], ['becoz', 'SOUND'], ['becuz', 'SOUND']],
        sol: ['Learn the tricky part of the word.', ['be + cause', 'b-e-c-a-u-s-e', 'because']] },
      { p: 'clear', q: 'Which one is a complete sentence?', o: [['Speckles sat on her eggs in the shed.', null], ['Sitting on her eggs in the shed.', 'FRAGMENT'], ['Speckles sat on her eggs, Thandi closed the door.', 'RUNON']],
        sol: ['A sentence needs who, and what they do.', ['Who? Speckles. What did she do? She sat on her eggs.', 'One complete idea, ending with a full stop.', 'Speckles sat on her eggs in the shed.']] },
      { p: 'order', q: 'Which order tells the story correctly?<ol type="A" class="ord"><li>Thandi heard soft clucking.</li><li>Thandi found Speckles on her eggs.</li><li>One hen was missing.</li></ol>', o: [['C, A, B', null], ['A, B, C', 'ORDER'], ['B, C, A', 'ORDER']],
        sol: ['Ask what had to happen first.', ['First, a hen was missing (C).', 'Then Thandi heard clucking (A).', 'Finally she found Speckles (B): C, A, B.']] },
      { p: 'link', q: 'Choose the best word: Thandi looked everywhere, ___ she could not find Speckles.', o: [['but', null], ['because', 'LINK'], ['so', 'LINK']],
        sol: ['Which word shows a contrast?', ['She looked everywhere. She could not find her.', 'The second part is the opposite of what we expect.', '“but” shows a contrast.']] }
    ] },
    g67: { label: 'Grades 6 and 7', passage: P67, qs: [
      { p: 'find', q: 'Where does spekboom grow wild?', o: [['In the dry Eastern Cape', null], ['In water-wise gardens', 'WORDMATCH'], ['In forests', 'WORDMATCH'], ['Near the sea', 'NOTINTEXT']],
        sol: ['Find the sentence that answers the question.', ['“Spekboom is a hardy plant that grows wild in the dry Eastern Cape.”', 'Gardens are where people plant it, not where it grows wild.', 'It grows wild in the dry Eastern Cape.']] },
      { p: 'infer', q: 'What does the writer suggest about the claim that spekboom cleans the air better than a forest?', o: [['It makes the plant sound better than it is.', null], ['It was made by scientists.', 'WORDMATCH'], ['Forests are bad for the air.', 'OVERREACH']],
        sol: ['Read the clue words around the claim.', ['“Scientists say this claim goes too far.”', '“Goes too far” means it is bigger than the truth.', 'The claim makes the plant sound better than it is.']] },
      { p: 'vocab', q: '“Spekboom is a <b>hardy</b> plant.” What does <b>hardy</b> mean here?', o: [['Strong and able to survive hard conditions', null], ['Difficult to understand', 'LOOKALIKE'], ['Very tall', 'CONTEXT']],
        sol: ['Use the clues in the sentences around it.', ['It grows wild where it is dry.', 'It can survive long periods without rain.', '“Hardy” means strong and able to survive hard conditions.']] },
      { p: 'main', q: 'Which sentence sums up the whole text best?', o: [['Spekboom is a tough, useful plant that is easy to grow.', null], ['Elephants enjoy eating spekboom.', 'DETAIL'], ['Spekboom cleans the air better than forests.', 'NOTINTEXT'], ['All plants need water to grow.', 'TOOBROAD']],
        sol: ['The main idea fits every paragraph.', ['Paragraph 1: it survives dry weather.', 'Paragraph 2: it is useful. Paragraph 3: it is easy to grow.', 'A tough, useful plant that is easy to grow.']] },
      { p: 'purpose', q: 'The writer mainly wrote this text to…', o: [['inform readers about spekboom.', null], ['tell a story about a gardener.', 'PURPOSE'], ['persuade readers to stop planting trees.', 'PURPOSE']],
        sol: ['Look at what the text does.', ['It gives facts about where the plant grows and how to grow it.', 'There are no characters and no argument.', 'It was written to inform.']] },
      { p: 'gram', q: 'Choose the right word: The leaves of the spekboom ___ water.', o: [['store', null], ['stores', 'AGREE'], ['storing', 'FRAGMENT']],
        sol: ['Find what the sentence is about.', ['What stores water? The leaves.', 'Leaves is more than one, so: they store.', 'The leaves of the spekboom store water.']] },
      { p: 'punct', q: 'Which sentence uses the apostrophe correctly?', o: [['The plant’s leaves are round and fleshy.', null], ['The plant’s grow quickly in dry gardens.', 'APOS'], ['The plants leaves’ are round and fleshy.', 'APOS']],
        sol: ['An apostrophe shows that something belongs.', ['Whose leaves? The plant’s leaves.', 'More than one plant is “plants”, with no apostrophe.', 'The plant’s leaves are round and fleshy.']] },
      { p: 'pos', q: 'In “The plant grows quickly in hot weather”, which word is an adverb?', o: [['quickly', null], ['hot', 'POS_AA'], ['grows', 'POS_NV']],
        sol: ['An adverb tells us how something is done.', ['How does the plant grow? Quickly.', '“hot” describes the weather, so it is an adjective.', 'The adverb is “quickly”.']] },
      { p: 'spell', q: 'Choose the right word: Gardeners like spekboom because ___ easy to grow.', o: [['it’s', null], ['its', 'HOMO'], ['it’is', 'HOMO']],
        sol: ['Say “it is” in the sentence.', ['“because it is easy to grow” makes sense.', 'it is → it’s', 'Gardeners like spekboom because it’s easy to grow.']] },
      { p: 'clear', q: 'Which sentence is the clearest and correct?', o: [['Spekboom needs little water, so it suits dry gardens.', null], ['Spekboom needs little water it suits dry gardens.', 'RUNON'], ['Because spekboom needs little water.', 'FRAGMENT'], ['Spekboom needs little water, and little water is what spekboom needs, so it suits dry gardens.', 'REPEAT']],
        sol: ['Two ideas need a linking word.', ['Idea 1: spekboom needs little water. Idea 2: it suits dry gardens.', 'Join them with “so”, because the second is a result of the first.', 'Spekboom needs little water, so it suits dry gardens.']] },
      { p: 'order', q: 'Which order gives the right steps for growing spekboom?<ol type="A" class="ord"><li>Push the cutting into the soil.</li><li>Cut a piece from a healthy plant.</li><li>Water it lightly every few days.</li></ol>', o: [['B, A, C', null], ['A, B, C', 'ORDER'], ['C, B, A', 'ORDER']],
        sol: ['Ask what has to happen first.', ['You need a cutting before you can plant it (B).', 'Then plant it (A), then water it (C).', 'B, A, C']] },
      { p: 'link', q: 'Choose the best word: Spekboom survives dry weather ___ it stores water in its leaves.', o: [['because', null], ['although', 'LINK'], ['so', 'LINK']],
        sol: ['Which word gives a reason?', ['Why does it survive dry weather? It stores water.', 'A reason needs “because”.', 'Spekboom survives dry weather because it stores water in its leaves.']] }
    ] },
    g810: { label: 'Grades 8 to 10', passage: P810, qs: [
      { p: 'find', q: 'According to the text, why do some families need learners to have phones?', o: [['To arrange transport home safely', null], ['To do quick quizzes in class', 'WORDMATCH'], ['To report cyberbullying', 'NOTINTEXT']],
        sol: ['Find the sentence that answers the question.', ['“For many families, a phone is the only way to arrange transport home safely.”', 'Quizzes are how teachers use phones, not why families need them.', 'To arrange transport home safely.']] },
      { p: 'infer', q: 'What is the writer’s own view?', o: [['Phones should be allowed, with clear rules.', null], ['Phones should be banned completely.', 'REPORTED'], ['Phones cause no problems at school.', 'OVERREACH']],
        sol: ['Look for the writer’s own words of judgement.', ['“A complete ban may not be the answer.”', '“A better approach is clear rules.”', 'The writer thinks phones should be allowed, with clear rules.']] },
      { p: 'vocab', q: '“Phones are a <b>constant</b> distraction.” What does <b>constant</b> mean here?', o: [['Happening all the time', null], ['Happening very rarely', 'OPPOSITE'], ['Very loud', 'CONTEXT']],
        sol: ['Use the clue after the word.', ['A single notification can break concentration.', 'Notifications keep coming, all through the day.', '“Constant” means happening all the time.']] },
      { p: 'main', q: 'Which statement best gives the main idea?', o: [['Clear rules work better than a complete phone ban.', null], ['Cyberbullying happens during school hours.', 'DETAIL'], ['Phones help families arrange transport.', 'DETAIL'], ['Technology is changing the world.', 'TOOBROAD']],
        sol: ['The main idea is the point the whole text builds to.', ['Paragraph 1: the case for a ban. Paragraph 2: the case against.', 'Paragraph 3: clear rules are the better approach.', 'Clear rules work better than a complete ban.']] },
      { p: 'purpose', q: 'The writer mainly wants to…', o: [['persuade readers to support clear phone rules.', null], ['tell a story about one learner.', 'PURPOSE'], ['explain how cellphones work.', 'PURPOSE']],
        sol: ['Ask what the writer wants the reader to think or do.', ['The text weighs two sides and then chooses one.', '“A better approach is …” tries to convince the reader.', 'It is written to persuade.']] },
      { p: 'gram', q: 'Choose the right word: Each of the learners ___ a phone in their bag.', o: [['has', null], ['have', 'AGREE'], ['having', 'FRAGMENT']],
        sol: ['Find the real subject of the sentence.', ['The subject is “each” (each one), not “learners”.', 'Each one has.', 'Each of the learners has a phone in their bag.']] },
      { p: 'punct', q: 'Which sentence is punctuated correctly?', o: [['“Put your phones away,” said the teacher.', null], ['“Put your phones away said the teacher.”', 'SPEECH'], ['Put your phones away, “said the teacher.”', 'SPEECH']],
        sol: ['Speech marks go around the exact words spoken.', ['The words spoken: Put your phones away', 'A comma ends the spoken words, inside the speech marks.', '“Put your phones away,” said the teacher.']] },
      { p: 'pos', q: 'In “Phones are useful, but they can distract learners”, which word is a conjunction?', o: [['but', null], ['useful', 'POS_JOIN'], ['they', 'POS_JOIN'], ['distract', 'POS_JOIN']],
        sol: ['A conjunction joins two ideas.', ['Idea 1: phones are useful. Idea 2: they can distract learners.', 'The word that joins them is “but”.', 'The conjunction is “but”.']] },
      { p: 'spell', q: 'Which word is spelt correctly?', o: [['necessary', null], ['neccessary', 'DOUBLE'], ['necesary', 'DOUBLE'], ['nesessary', 'SOUND']],
        sol: ['Learn the tricky part of the word.', ['One c, double s: ne-c-e-ss-ary', 'A memory trick: one Collar, two Sleeves.', 'necessary']] },
      { p: 'clear', q: 'Which sentence is clear and correct?', o: [['Although phones can distract learners, they can also be useful tools.', null], ['Although phones can distract learners.', 'FRAGMENT'], ['Phones can distract learners, they can be useful tools.', 'RUNON'], ['Phones, which can distract learners who get distracted by phones, can be useful.', 'REPEAT']],
        sol: ['“Although …” needs a second part.', ['Part 1: Although phones can distract learners,', 'Part 2: they can also be useful tools.', 'Although phones can distract learners, they can also be useful tools.']] },
      { p: 'order', q: 'Which order makes the best paragraph?<ol type="A" class="ord"><li>For example, a teacher can run a quick quiz on phones.</li><li>Phones can be useful in class.</li><li>This shows that phones are not only a distraction.</li></ol>', o: [['B, A, C', null], ['A, B, C', 'EXAMPLE'], ['C, A, B', 'EXAMPLE']],
        sol: ['The point first, then the example, then what it shows.', ['Point: phones can be useful in class (B).', 'Example: a quick quiz (A). What it shows (C).', 'B, A, C']] },
      { p: 'link', q: 'Choose the best word: Phones can help learners. ___, they can also distract them.', o: [['However', null], ['Therefore', 'LINK'], ['For example', 'LINK']],
        sol: ['Which word shows a contrast?', ['Phones help. Phones distract.', 'The second idea goes against the first.', '“However” shows a contrast.']] }
    ] }
  };
  function setFor(g) { return g <= 5 ? SETS.g45 : g <= 7 ? SETS.g67 : SETS.g810; }

  /* ---------- state and screens ---------- */
  var S = { name: '', grade: 0, i: 0, ans: [], startedAt: 0 };
  var qp = {}; try { var u = new URLSearchParams(location.search); qp.grade = +u.get('grade') || 0; } catch (e) {}
  if (qp.grade >= 4 && qp.grade <= 10) S.grade = qp.grade;

  function start() {
    document.body.classList.remove('rep');
    app.innerHTML =
      '<div class="kick">Free English check</div>' +
      '<h1>Find the exact skill to work on in English</h1>' +
      '<p class="sub">Reading, language and writing, in about 10 minutes. You get a clear report for parents straight away.</p>' +
      '<ul class="facts"><li>Free report to your WhatsApp</li><li>12 short questions</li><li>Grades 4 to 10</li></ul>' +
      '<div class="card"><label class="l" for="nm" style="margin-top:0">Learner’s first name</label><input class="inp" id="nm" autocomplete="given-name" maxlength="40" value="' + esc(S.name) + '">' +
      '<label class="l">Grade</label><div class="grades">' + [4, 5, 6, 7, 8, 9, 10].map(function (g) { return '<button class="choice' + (g === S.grade ? ' sel' : '') + '" data-g="' + g + '">Grade ' + g + '</button>'; }).join('') + '</div>' +
      '<div class="row"><button class="btn" id="go">Start the check</button></div></div>' +
      '<p class="small" style="margin-top:1.4rem"><a href="/baseline-assessment/">Free maths checks</a> · <a href="/tutoring/english-hl-or-fal-tutoring-grades-4-10/">English lessons</a></p>' +
      '<p class="brand">Works for Home Language and First Additional Language learners.</p>';
    var nm = document.getElementById('nm'), go = document.getElementById('go');
    function ready() { go.disabled = !(nm.value.trim() && S.grade); }
    nm.oninput = ready; ready();
    Array.prototype.forEach.call(app.querySelectorAll('[data-g]'), function (b) {
      b.onclick = function () { S.grade = +b.getAttribute('data-g'); Array.prototype.forEach.call(app.querySelectorAll('[data-g]'), function (x) { x.classList.toggle('sel', x === b); }); ready(); };
    });
    nm.onkeydown = function (e) { if (e.key === 'Enter' && !go.disabled) go.onclick(); };
    go.onclick = function () { S.name = nm.value.trim(); S.gated = false; S.endedAt = 0; hello(); };
    window.scrollTo(0, 0);
  }

  function hello() {
    var set = setFor(S.grade);
    app.innerHTML =
      '<div class="kick">English · ' + set.label + ' · 12 short questions</div>' +
      '<h1>Hi ' + esc(S.name) + '</h1>' +
      '<p class="sub">Read carefully, then tap the best answer.</p>' +
      '<ul class="rules"><li><span class="k">1</span><span>The first questions are about a short text. You can read it again at any time.</span></li>' +
      '<li><span class="k">2</span><span>Take your time. No marks are shown while you work.</span></li>' +
      '<li><span class="k">3</span><span>Not sure? Choose the answer you think is best.</span></li></ul>' +
      '<div class="row"><button class="btn" id="ok">I’m ready</button><button class="btn ghost" id="back">Back</button></div>';
    document.getElementById('ok').onclick = function () {
      S.i = 0; S.ans = []; S.startedAt = Date.now();
      ev('english_check_start', { grade: String(S.grade) });
      ask();
    };
    document.getElementById('back').onclick = start;
    window.scrollTo(0, 0);
  }

  function ask() {
    var set = setFor(S.grade), q = set.qs[S.i], n = set.qs.length, reading = AREAS[0].parts.indexOf(q.p) >= 0;
    var area = AREAS.filter(function (a) { return a.parts.indexOf(q.p) >= 0; })[0];
    app.innerHTML =
      '<div class="qhead"><span>' + area.name + '</span><span class="nw">' + (S.i + 1) + ' of ' + n + '</span></div>' +
      '<div class="prog"><i style="width:' + Math.round(100 * S.i / n) + '%"></i></div>' +
      (reading ? '<details class="passage"' + (S.i === 0 ? ' open' : '') + '><summary>' + (S.i === 0 ? 'Read the text' : 'Read the text again') + '</summary><div class="ptext">' + set.passage + '</div></details>' : '') +
      '<div class="eq-q"><div class="qt">' + q.q + '</div>' +
      '<div class="opts">' + q.o.map(function (o, k) { return '<button class="opt" data-o="' + k + '"><span class="let">' + 'ABCD'.charAt(k) + '</span><span>' + o[0] + '</span></button>'; }).join('') + '</div>' +
      '<div class="acts"><button class="btn" id="nx" disabled>' + (S.i === n - 1 ? 'See the report' : 'Next') + '</button>' +
      (S.i > 0 ? '<button class="btn ghost" id="pv">Back</button>' : '') + '</div></div>';
    var pick = -1;
    Array.prototype.forEach.call(app.querySelectorAll('[data-o]'), function (b) {
      b.onclick = function () { pick = +b.getAttribute('data-o'); Array.prototype.forEach.call(app.querySelectorAll('[data-o]'), function (x) { x.classList.toggle('sel', x === b); }); document.getElementById('nx').disabled = false; };
    });
    if (S.ans[S.i] != null) { var b0 = app.querySelector('[data-o="' + S.ans[S.i] + '"]'); if (b0) b0.onclick(); }
    document.getElementById('nx').onclick = function () { S.ans[S.i] = pick; S.i++; if (S.i >= n) report(); else ask(); };
    var pv = document.getElementById('pv'); if (pv) pv.onclick = function () { S.i--; ask(); };
    window.scrollTo(0, 0);
  }

  function report() {
    document.body.classList.add('rep');
    if (window.KEGate && !S.gated) {   // the teaser, then the parent's name and WhatsApp number, then the report
      S.gated = true; S.endedAt = Date.now();
      var s0 = setFor(S.grade), miss = s0.qs.filter(function (q, k) { var o = q.o[S.ans[k]]; return o && o[1]; }).length;
      return KEGate(app, { name: S.name, topic: 'english', title: 'English', unit: 'skill', need: miss, total: s0.qs.length }, report);
    }
    var set = setFor(S.grade), nm = esc(S.name), mins = Math.max(1, Math.round(((S.endedAt || Date.now()) - S.startedAt) / 60000));
    var date = new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
    var res = {}, issues = [];
    set.qs.forEach(function (q, k) {
      var o = q.o[S.ans[k]], code = o && o[1];
      res[q.p] = code ? 'g' : 's';
      if (code) issues.push({ q: q, chose: o[0], code: code, right: q.o.filter(function (x) { return !x[1]; })[0][0] });
    });
    var score = set.qs.length - issues.length, strong = issues.length <= 1;
    var areaRes = AREAS.map(function (a) { var bad = a.parts.filter(function (p) { return res[p] === 'g'; }).length; return { a: a, bad: bad, ok: a.parts.length - bad }; });
    var first = issues[0];
    var lc = function (v) { return v.charAt(0).toLowerCase() + v.slice(1); };
    var lead = !issues.length ? nm + ' did very well in every part of this check.'
      : strong ? nm + ' is strong in English for Grade ' + S.grade + '.'
      : 'Start with <em>' + lc(PART[first.q.p]) + '</em>.';
    var why = !issues.length ? 'All 12 questions were right.' : strong ? 'Only one question went wrong: ' + lc(PART[first.q.p]) + '.' : nm + ' ' + lc(MIS[first.code][0]) + '.';

    var h = '<header class="rtop"><div class="kick">Free English check · Grade ' + S.grade + '</div><h1>' + nm + '’s English check</h1>' +
      '<div class="small">' + date + ' · ' + mins + ' min · ' + score + ' of ' + set.qs.length + ' right</div></header>';
    h += '<section class="rsum"><p class="lead">' + lead + '</p><p class="why">' + why + '</p>' +
      areaRes.map(function (x) {
        return '<p class="arealab">' + x.a.name + ' · ' + x.ok + ' of ' + x.a.parts.length + '</p><ol class="map" aria-label="' + x.a.name + '">' + x.a.parts.map(function (p) {
          var r = res[p]; return '<li class="m-' + r + (first && p === first.q.p && !strong ? ' first' : '') + '"><i aria-hidden="true">' + (r === 's' ? '✓' : '✗') + '</i>' + PART[p] + '<span class="vh">: ' + (r === 's' ? 'can do' : 'needs work') + '</span></li>'; }).join('') + '</ol>';
      }).join('') + '</section>%%PLAN%%';

    h += '<div class="rmain"><div class="rl">';
    if (issues.length) {
      h += '<h2>What to work on</h2>';
      issues.forEach(function (x) {
        h += '<article class="iss"><p class="nm">' + MIS[x.code][0] + '</p><p class="q">' + PART[x.q.p] + ' · ' + x.q.q.replace(/<ol[\s\S]*<\/ol>/, '') + '</p>' +
          '<div class="lines"><div class="wl bad chose"><span>Chose</span><span>' + x.chose + '</span></div><div class="wl"><span>Right</span><span>' + x.right + '</span></div></div>' +
          '<div class="rw"><p class="rwt">The right way</p><div class="ex-rule"><span class="ex-tag">How to think</span>' + x.q.sol[0] + '</div>' +
          '<ol class="ex-steps">' + x.q.sol[1].map(function (l, k) { return '<li class="ex-row' + (k === x.q.sol[1].length - 1 ? ' ex-ans' : '') + '"><span class="ex-n">' + (k + 1) + '</span><span class="ex-t">' + l + '</span></li>'; }).join('') + '</ol></div>' +
          '<p class="fix"><span>At home</span>' + MIS[x.code][1] + '</p></article>';
      });
    }
    if (strong) {
      h += '<div class="cert" id="cert"><div class="t">Certificate</div><div class="small" style="margin-top:.8rem">This certifies that</div><div class="who">' + nm + '</div>' +
        '<div>is strong in English for Grade ' + S.grade + '</div><ul>' + areaRes.map(function (x) { return '<li>' + x.a.name + '</li>'; }).join('') + '</ul>' +
        '<div class="small" style="margin-top:1.2rem">KnowledgeEmpowers · ' + date + '</div></div>';
    }
    h += '</div>';

    var txt = 'Hi KnowledgeEmpowers. ' + S.name + ' (Grade ' + S.grade + ') did the free English check: ' + score + ' of 12.' +
      areaRes.map(function (x) { return '\n' + x.a.name + ': ' + x.ok + ' of ' + x.a.parts.length; }).join('') +
      (issues.length ? '\nTo work on: ' + issues.map(function (x) { return PART[x.q.p].toLowerCase(); }).join(', ') + '.' : '') +
      (strong ? '\nWhat should we do next?' : '\nPlease help with a plan.');
    h += '<aside class="next"><h2>Next steps</h2>' +
      '<div class="help noprint"><p>' + (strong ? 'Want to know what comes next?' : 'Want a plan for this?') + ' Send this result and we’ll reply on WhatsApp.</p>' +
      '<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(txt) + '">Send on WhatsApp</a></div>' +
      '<div class="help tutor noprint"><p>Want a tutor to teach it? Live one-to-one English lessons online: 4 for R900, or R250 for one.</p>' +
      '<a class="btn" style="margin-bottom:.5rem" target="_blank" rel="noopener" href="' + BOOK + '">Pick a lesson time</a>' +
      '<a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/' + WA + '?text=' + encodeURIComponent('Hi KnowledgeEmpowers, I’d like to book an English lesson for ' + S.name + ' (Grade ' + S.grade + '). The free English check shows ' + (strong ? 'they are ready to go further.' : 'we should work on ' + PART[first.q.p].toLowerCase() + '.')) + '">Book on WhatsApp</a>' +
      '<a class="more" href="/tutoring/english-hl-or-fal-tutoring-grades-4-10/">About English lessons</a></div>' +
      '</aside></div>';
    h += '<p class="note">This check finds the skill to work on. A tutor or teacher does the teaching.</p>' +
      '<div class="links noprint"><a href="#" id="print">Print this report</a><a href="#" id="again">Check another learner</a><a href="/baseline-assessment/">Free maths checks</a></div>' +
      '<p class="brand">Works for Home Language and First Additional Language learners.</p>';
    var workOn = [], seenP = {};
    issues.forEach(function (x) { if (!seenP[x.q.p] && workOn.length < 3) { seenP[x.q.p] = 1; workOn.push(PART[x.q.p]); } });
    var step1 = first ? plain(MIS[first.code][1]) : '';
    var callTxt = 'Hi KnowledgeEmpowers, I’d like a free 5 to 10 minute feedback call about ' + S.name + '’s English check (Grade ' + S.grade + ').' +
      (workOn.length ? ' It shows ' + workOn.join(', ').toLowerCase() + ' need work.' : ' It went well.');
    h = h.replace('%%PLAN%%', '<section class="act noprint"><h2>' + (workOn.length ? 'Work on ' + (workOn.length > 1 ? 'these' : 'this') + ' first' : 'What comes next') + '</h2>' +
      (workOn.length ? '<ol class="wo">' + workOn.map(function (w) { return '<li>' + w + '</li>'; }).join('') + '</ol>' : '<p class="why">' + nm + ' is ready to go further in English.</p>') +
      (step1 ? '<p class="ns"><b>Next step:</b> ' + esc(step1) + '</p>' : '') +
      '<div class="ab"><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(callTxt) + '">Free 5 to 10 minute call</a>' +
      '<a class="btn ghost" target="_blank" rel="noopener" href="' + BOOK + '">Book an English lesson</a></div></section><div id="ke-lead"></div>');
    app.innerHTML = h;
    document.getElementById('print').onclick = function (e) { e.preventDefault(); window.print(); };
    document.getElementById('again').onclick = function (e) { e.preventDefault(); S.name = ''; S.grade = 0; start(); };
    window.scrollTo(0, 0);
    S.id = ''; S.saving = LIVE;
    if (window.KELead) KELead(document.getElementById('ke-lead'), { top: true, live: LIVE, dev: dev, topic: 'english',
      id: function () { return S.id; }, busy: function () { return S.saving; },
      info: { name: S.name, grade: S.grade, recommended: [], check: 'English', work: workOn.map(plain), next: step1,
        secure: score + ' of ' + set.qs.length, gaps: workOn.map(plain).join(', ') } });
    ev('english_check_complete', { grade: String(S.grade), minutes: mins, score: score });
    if (!LIVE) return;   // test copies: nothing saved
    try {   // saved in the same Assessments tab as the maths check, marked English
      if (window.google && google.script && google.script.run) google.script.run.withSuccessHandler(function (r) { S.saving = false; if (r && r.id) S.id = r.id; }).withFailureHandler(function () { S.saving = false; }).saveEnglishCheck({
        name: S.name, grade: S.grade, minutes: mins, secure: score + ' of ' + set.qs.length, gaps: workOn.map(plain).join(', ')
      }, dev);
      else S.saving = false;
    } catch (e) { S.saving = false; }
  }
  window.__ec = { SETS: SETS, MIS: MIS, S: function () { return S; } };
  start();
})();
