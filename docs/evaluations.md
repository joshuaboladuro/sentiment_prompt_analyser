# How the tests were run

The results are summed up in the [README](../README.md#evaluations). This page has
the method behind most of them and what they got wrong.

## Does it notice when a message is not in English?

The sentiment model learned from English tweets only. To see what that costs, this
scores tweets that people labelled in eight languages, from
[XLM-T](https://github.com/cardiffnlp/xlm-t). There are 870 of each, with as many
positive as neutral and negative, so a guess would be right 33.3% of the time.

| Language   | Right sentiment | Gets the warning |
| ---------- | --------------- | ---------------- |
| English    | 70.7%           | 0.6%             |
| Hindi      | 50.0%           | 58.2%            |
| German     | 45.9%           | 91.4%            |
| French     | 36.2%           | 96.7%            |
| Italian    | 35.9%           | 98.2%            |
| Spanish    | 35.3%           | 99.4%            |
| Portuguese | 34.5%           | 98.8%            |
| Arabic     | 33.7%           | 99.9%            |

So the page now warns you when a message is probably in another language. The
check is a logistic regression over words and groups of up to three letters. Its
weights are 11 KB, and a message mostly in another alphabet needs no model at all.

| Texts                                                                                                                    | Checked | Got the warning |
| ------------------------------------------------------------------------------------------------------------------------ | ------- | --------------- |
| Phrases in 50 other languages, from [MASSIVE](https://github.com/alexa/massive) (CC BY 4.0)                              | 136,423 | 99.3%           |
| Longer texts in 19 other languages, from a [public set](https://huggingface.co/datasets/papluca/language-identification) | 9,395   | 98.9%           |
| The same phrases in English                                                                                              | 2,628   | 0.2%            |
| English test tweets from TweetEval                                                                                       | 11,826  | 0.6%            |

It trained on the training parts of MASSIVE and TweetEval. I set how sure it has
to be on short pieces of the validation tweets, allowing one false warning in 200.
The figures for other languages are averages, with each language counting the same.

How far to trust it: the longer texts and the XLM-T tweets come from places it
never trained on, and Dutch did worst in the first at 93.9%. The Hindi tweets are
mostly typed in English letters with English words mixed in, and it misses a lot
of those. The English tweets it wrongly questions are often lists of names.
Messages under four words are left alone, unless they are in another alphabet, so
"Merci beaucoup" gets no warning.

```bash
cd training
python train_language_model.py --save
python evaluate_languages.py --save
```

## Does it cope with emoji?

Not on its own. The model knows words, and nearly every emoji is the same unknown
symbol to it. Worse, an emoji typed straight after a word took the word with it.
"This is awful😡" came out 58.4% positive, because "awful" was never read.

The app now puts a space around emoji before scoring, and the same message reads
91.8% negative. On the 816 test tweets that use emoji, the sentiment was right for
67.2%, up from 66.5%. It is a small gain because most of those tweets had a space
already.

I also tried swapping each emoji for its Unicode name, such as "pouting face". That
got 65.2% right, worse than leaving them unread, so it is not in the app. The page
says so when a message uses emoji, because 😡 and 😀 still count the same.

The bold and italic letters people paste into social posts had the same problem,
because Unicode files them as maths symbols. "𝗧𝗵𝗶𝘀 𝗶𝘀 𝗮𝘄𝗳𝘂𝗹, 𝗮𝘃𝗼𝗶𝗱" came out 83.3%
neutral. They are now read as plain letters, and it scores 91.3% negative, the same
as when it is typed normally. None of the test tweets use them, so no figure here
moved.

```bash
cd training
python evaluate.py --model-dir ../frontend/public/models/sentiment
```

## Do people see the same emotion?

The page names the strongest emotion that reaches its threshold and beats the
score for no emotion. This checks that one word against people, on the 5,427 test
comments of
[GoEmotions](https://github.com/google-research/google-research/tree/master/goemotions)
(CC BY 4.0), which come from Reddit and carry one or more of 28 labels each. It
runs the app's own code on the model files the browser loads.

| Rule for naming an emotion                      | Comments given one | People had picked the same | Right one named, where people saw any |
| ----------------------------------------------- | ------------------ | -------------------------- | ------------------------------------- |
| Reaches its threshold, as the app used to do it | 3,366              | 47.4%                      | 41.8%                                 |
| Also beats no emotion, as it does now           | 2,021              | 61.4%                      | 32.5%                                 |

The thresholds come from the model card, and on their own they let through
emotions the model itself finds less likely than none. Leaving those out makes a
named emotion more often right. The cost is in the last column: it misses more.

| Agreed most |       | Agreed least |       |
| ----------- | ----- | ------------ | ----- |
| Gratitude   | 89.7% | Annoyance    | 38.3% |
| Love        | 78.1% | Curiosity    | 44.2% |
| Amusement   | 75.7% | Approval     | 44.4% |
| Disgust     | 63.5% | Remorse      | 49.0% |

So thanks and laughter can be trusted far more than annoyance. The second table
leaves out emotions it named fewer than 50 times. Macro F1 over all 28 counts a
miss as much as a mistake, so it falls from 0.384 to 0.348 with the new rule. The
[model card](https://huggingface.co/SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx)
gives 0.397. The people who labelled the comments often disagreed with each other
too, so nothing could score 100% here.

```bash
cd frontend
npm run eval:emotions
```

## Does it see what a message is for?

There is no public set with the seven intents the app offers, so this puts
together four sets that people had sorted for other reasons, and checks one or two
intents on each. I matched the sets to the intents before running anything,
and all seven were on offer every time.

| Intent             | Texts | Right, first label | Right, new label | Where the texts come from                                                                                                     |
| ------------------ | ----- | ------------------ | ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Complaint          | 2,634 | 26.6%              | 56.2%            | Letters to the US [Consumer Financial Protection Bureau](https://huggingface.co/datasets/hpe-ai/customer-complaints-test.csv) |
| Question           | 2,131 | 89.7%              | 87.5%            | [DailyDialog](https://aclanthology.org/I17-1099/), lines marked as a question                                                 |
| Request            | 1,274 | 61.1%              | 58.2%            | DailyDialog, lines marked as a directive                                                                                      |
| Praise             | 348   | 69.0%              | 69.0%            | [GoEmotions](https://github.com/google-research/google-research/tree/master/goemotions) comments marked only as admiration    |
| Suggestion         | 435   | 58.6%              | 55.2%            | [SemEval 2019 Task 9](https://github.com/Semeval2019Task9), forum posts and hotel reviews                                     |
| Thank you          | 259   | 60.6%              | 60.2%            | GoEmotions comments marked only as gratitude                                                                                  |
| Average of the six | 7,081 | 60.9%              | 64.4%            |                                                                                                                               |

The label for complaints used to be "complaint about a problem", and the model
missed most of them: people who complain mostly describe what went wrong. I tried
other wordings on separate parts of the same sets, and "description of a problem"
found about twice as many. The cost is two or three points on questions, requests
and suggestions.

How far to trust it: picking at random would be right 14% of the time, or 29% for
requests. The letters are long, formal and about banking, and many also ask for
something, so reading one as a request is not always wrong. DailyDialog has one group for
requests, instructions and suggestions, so either label counts there.
Announcements are not measured.

```bash
cd frontend
npm run eval:intent
```

## Does it hear the right tone?

Tone comes from the same model as intent, so it gets the same kind of test. The
texts are GoEmotions comments that people marked only as anger, only as
excitement or as neutral, and every tone was on offer.

| Tone                 | Texts | Right, first labels | Right, new labels |
| -------------------- | ----- | ------------------- | ----------------- |
| Angry                | 131   | 93.9%               | 90.8%             |
| Excited              | 56    | 66.1%               | 62.5%             |
| Factual              | 1,605 | 26.5%               | 45.0%             |
| Average of the three | 1,792 | 62.2%               | 66.1%             |

The app used to offer "matter of fact", which the model hardly ever picked, so
41.6% of the plain comments came out as angry. With "factual" that falls to
34.6%, which is still a lot. Angry comments are rarely missed, but one plain
comment in three is called angry too, so the word is only a hint.

"Polite" is gone. Of the 91 requests that people found polite in a
[test split](https://huggingface.co/datasets/Cleanlab/stanford-politeness) of the
Stanford politeness data, the model said so for 3.3%.

I chose the new words on other splits of the same sets. "Neutral" did better
there, but it also swallowed messages like "This cannot wait until tomorrow",
which should read as urgent.

How far to trust it: feeling angry and sounding angry are close but not the same
thing, and the excited set is small. Picking at random would be right 20% of the
time. Urgent and friendly are not measured.

```bash
cd frontend
npm run eval:tone
```

## Is close in meaning what people would say?

Compare and the chat say how close a rewrite is to the original in meaning, which is
the cosine similarity of the two sentence embeddings. This checks that figure on the
1,379 test pairs of the
[STS benchmark](https://ixa2.si.ehu.eus/stswiki/index.php/STSbenchmark), which
people scored from 0 to 5 for how alike they are. Ranking the pairs by the
figure and by those scores gives a Spearman correlation of 0.82, where 1 is the
same order.

| Similarity  | Pairs | Average score from people, out of 5 |
| ----------- | ----- | ----------------------------------- |
| 0.8 or more | 369   | 4.1                                 |
| 0.6 to 0.8  | 417   | 3.1                                 |
| 0.4 to 0.6  | 284   | 2.0                                 |
| Under 0.4   | 309   | 0.8                                 |

Its blind spot is opposites. "The delivery was on time." and "The delivery was not
on time." are about the same thing, so they come out at 0.837.
[SICK](https://aclanthology.org/L14-1314/) has pairs that people marked as
contradicting each other, and pairs where the second follows from the first:

| Pairs from the SICK test split         | Similarity of 0.8 or more | One side only has a word like "not" |
| -------------------------------------- | ------------------------- | ----------------------------------- |
| 720 that contradict each other         | 37.4%                     | 89.9%                               |
| 1,414 where one follows from the other | 75.0%                     | 0.4%                                |

So Compare and the chat now say when only one version has a word like "not". That
is a list of words, not a model, and it costs no extra download.

How far to trust it: many of the SICK opposites were made by adding "not", which
suits the word list. It will miss opposites such as hot and cold, and a fair
rewrite can swap "not good enough" for "a good start" and get the note anyway. I
settled on the list from the other splits of the dataset, before running it on this
one.

```bash
cd frontend
npm run eval:meaning
```

## Does it notice when a rewrite says the opposite?

A list of words cannot see that "hot" and "cold" are opposites, so Compare also has
a button that asks the label model. That model was trained to say whether one text
follows from another, which is how it picks a topic too. Given both versions whole,
it says how likely it is that either follows from the other. Under 50%, Compare asks
you to read both again.

[CANNOT](https://github.com/dmlls/cannot-dataset) (CC BY-SA 4.0) puts sentences
beside a paraphrase or beside their opposite. The script takes 5,000 pairs spread
evenly through it, 2,589 of them opposites.

|                      | Paraphrases average | Opposites average | Told apart |
| -------------------- | ------------------- | ----------------- | ---------- |
| Closeness in meaning | 0.837               | 0.847             | 49.4%      |
| Same point check     | 91.0%               | 12.0%             | 96.8%      |

Told apart is how often a paraphrase scores above an opposite, so tossing a coin
gets 50% and closeness does no better. The check questioned 89.3% of the opposites
and 4.4% of the paraphrases.

Two harder sets test it from both sides:

| Set                                                                                                           | What it asks                                                                          | Closeness        | Same point check |
| ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------- | ---------------- |
| [SemAntoNeg](https://github.com/Helsinki-NLP/SemAntoNeg) (CC BY 4.0), 3,152 questions                         | Which agrees with "you're not fat": "you're not thin", "you're fat" or "you're thin"? | 2.0% right       | 91.9% right      |
| [ParaDetox](https://github.com/s-nlp/paradetox), 5,000 rude messages with polite rewrites that people checked | Is a fair change of tone left alone?                                                  | 0.790 on average | 10.0% questioned |

A guess gets a third of the first set right. Closeness gets nearly all of them wrong,
because the answer that agrees is the one with the most different words.

How far to trust it: many of the opposites change only a word or two, and many of
the paraphrases were written by a model, so real rewrites are messier. The check
cannot tell the opposite from something new, and a softened complaint can trip it
even when the point is kept. A warning is a reason to read both versions, not a
verdict.

```bash
cd frontend
npm run eval:claim
```

## Do the themes match the topics people see?

Themes have no right answer to look up, so this looks at messages two at a time.
It draws 200 batches from public questions that people sorted into topics, each
with 3 to 12 topics and 3 to 20 messages on each, groups them with the app's own
code, and asks two things. When two messages share a theme, do they share a
topic? When two share a topic, did they end up in one theme?

| Batches about                                                                                             | Same theme, same topic | Same topic, same theme |
| --------------------------------------------------------------------------------------------------------- | ---------------------- | ---------------------- |
| Many subjects, from [CLINC150](https://github.com/clinc/oos-eval) (CC BY 3.0)                             | 92.8% (was 92.0%)      | 85.5% (was 86.8%)      |
| One subject each, such as travel or work, from the same set                                               | 79.7% (was 70.8%)      | 77.0% (was 84.0%)      |
| Questions to one bank, from [Banking77](https://github.com/PolyAI-LDN/task-specific-datasets) (CC BY 4.0) | 69.0% (was 57.1%)      | 87.3% (was 92.1%)      |

The figures in brackets are from the app as it was, when two groups merged at a
similarity of 0.30 whatever the batch. That line suits a mix of subjects. When
every message is about one thing they are all fairly alike, and themes that
people would keep apart ran together. The app now tries stricter lines as well
and moves to one when its groups are clearly better set apart, by a silhouette
score at least 0.05 higher. The cost is the right hand column: a finer split
sometimes cuts one topic in two.

How far to trust it: I settled the 0.05 on the validation questions of CLINC150
and on the other half of the Banking77 topics, so the messages here are new to it,
though the CLINC150 topics are not. A first version with no such margin was tried
on them and split too finely, which is why there is one. They are short questions to an assistant, and
long reviews that cover several things at once will be harder to sort.

```bash
cd frontend
npm run eval:themes
```

## Does the library find the right passage?

An answer can only be as good as the passages it is given, so this measures the
search on its own, with no language model involved. The questions are the 5,928
answerable ones in the development set of
[SQuAD 2.0](https://rajpurkar.github.io/SQuAD-explorer/) (CC BY-SA 4.0), about 35
Wikipedia articles. The script splits, embeds and stores each article with the
same code and model the app uses. A result counts as right when it comes from
the question's own paragraph and holds one of the listed answers.

| One document in the library | Came first | In the first 3 | In the first 5 | Mean reciprocal rank |
| --------------------------- | ---------- | -------------- | -------------- | -------------------- |
| Meaning alone               | 69.1%      | 85.5%          | 90.5%          | 0.782                |
| Meaning and words           | 77.5%      | 91.7%          | 94.7%          | 0.851                |

| 28 documents, 1,973 passages, 4,449 questions | Came first | In the first 3 | In the first 5 | Mean reciprocal rank |
| --------------------------------------------- | ---------- | -------------- | -------------- | -------------------- |
| Meaning alone                                 | 66.3%      | 82.0%          | 87.1%          | 0.752                |
| Meaning and words                             | 75.2%      | 89.0%          | 92.8%          | 0.828                |

The library used to search by meaning alone. This test showed it missing
passages that share an exact name or number with the question, so the search
now adds a second ranking by shared words. The two are combined with reciprocal
rank fusion at its usual setting of 60, which I did not tune on these questions.

How far to trust it: people wrote these questions while looking at the passage,
so they share more words with it than a real question might, and that favours
word search. The embedding model saw other SQuAD questions in its training,
though not this set. The larger library uses an approximate index, so its
figures move by about 0.1 points between runs.

```bash
cd frontend
npm run eval:retrieval
```

## How much of a study score is chance?

The language study asked each model once. To see what a second go might have changed, this puts
the same 64 questions to one model ten times over.

| Ministral 3 3B at 4 bits            |                                        |
| ----------------------------------- | -------------------------------------- |
| Right out of 64, run by run         | 45, 47, 47, 46, 45, 45, 44, 44, 48, 42 |
| Average                             | 45.3                                   |
| Questions whose answer ever changed | 23 of 64                               |

The best and worst runs are six marks apart with nothing changed but luck. So a gap of a few
marks in the study's table does not show that one model is better than another.

How far to trust it: this is close to a worst case. It is one of the smallest models, run
with llama.cpp at a temperature of 0.8, which gives it room to vary. A larger model that is
sure of its answers should move less, and the copies in the table are hosted by others at settings of
their own.

```bash
cd frontend
MODEL_API_URL=http://localhost:8080/v1 npm run eval:repeats -- model-id "Model name" 0.8
```

## How do small models do on harder questions?

Ten of the twenty models in the language study got full marks, so it could not tell the best
apart. This is a second set of 48 questions, six for each of the same eight skills, written
to be harder. So far it has only been put to eight open models small enough to run on a laptop.
Each question is asked three times, with a different option first each time, because a
small model can lean towards one letter.

| Model                                                                              | Download | Answers right | Right in all three orders |
| ---------------------------------------------------------------------------------- | -------- | ------------- | ------------------------- |
| [Ministral 3 8B](https://huggingface.co/unsloth/Ministral-3-8B-Instruct-2512-GGUF) | 5.2 GB   | 75.0%         | 30 of 48                  |
| [Gemma 4 E4B](https://huggingface.co/unsloth/gemma-4-E4B-it-GGUF)                  | 5 GB     | 74.3%         | 35 of 48                  |
| [Qwen3.5 4B](https://huggingface.co/unsloth/Qwen3.5-4B-GGUF)                       | 2.7 GB   | 72.9%         | 31 of 48                  |
| [Llama 3.1 8B](https://huggingface.co/bartowski/Meta-Llama-3.1-8B-Instruct-GGUF)   | 4.9 GB   | 68.8%         | 31 of 48                  |
| [Gemma 4 E2B](https://huggingface.co/unsloth/gemma-4-E2B-it-GGUF)                  | 3.1 GB   | 66.0%         | 26 of 48                  |
| [Phi-4 mini](https://huggingface.co/unsloth/Phi-4-mini-instruct-GGUF)              | 2.5 GB   | 63.2%         | 25 of 48                  |
| [Llama 3.2 3B](https://huggingface.co/bartowski/Llama-3.2-3B-Instruct-GGUF)        | 2 GB     | 59.7%         | 24 of 48                  |
| [Ministral 3 3B](https://huggingface.co/unsloth/Ministral-3-3B-Instruct-2512-GGUF) | 2.1 GB   | 58.3%         | 16 of 48                  |

Guessing would get about 33.3%. Idioms were easy, at 91.0% across the eight models. What is
left unsaid was hardest at 45.8%, then tone at 50.7% and sarcasm at 52.8%.

Five questions beat every model in every order. All eight took "The instructions were so clear
that four of us, two of them engineers, needed only an afternoon to put up one shelf" to mean
the instructions were easy to follow. They also took "I am not angry. I am writing this slowly
and calmly so that it is quite clear how not angry I am" as calm or confused.

Moving the options was worth doing. The right answer was C in a third of the questions asked, but
Ministral 3 3B picked C for only 25 of its 144 answers.

How far to trust it: the questions and their answers were written for this project and have
not been checked by a panel of people, and some dry remarks could be read another way.
With 48 questions, a gap of a few points between two models can
be luck. The models were shrunk to 4 bits (Q4_K_M) and run with llama.cpp on two processor cores
at its default temperature of 0.8, so the full size versions may do better. The larger models in
the study have not been asked these yet.

The [questions](../frontend/src/study/harder/questions.json) and
[every answer](../frontend/src/study/harder/results.json) are in the repo. To ask a model on your
own machine, add it to [`models.json`](../frontend/src/study/harder/models.json) and run:

```bash
cd frontend
MODEL_API_URL=http://localhost:8080/v1 npm run study:harder -- model-id
```

## Does a model say when your text has no answer?

The lab tells every model to answer only from the passages, and to say so when they
do not hold the answer. This checks whether one of the smallest does as it is told. It
uses the lab's own splitting, search and prompt on SQuAD 2.0, one article in the library
at a time, with three kinds of question:

| The question is                                  | Questions | Said there was no answer | Gave the answer people gave |
| ------------------------------------------------ | --------- | ------------------------ | --------------------------- |
| About something else, taken from another article | 70        | 75.7%                    |                             |
| Written to look as if the paragraph answers it   | 70        | 20.0%                    |                             |
| Answered by one of the five passages             | 68        | 0.0%                     | 75.0%                       |

The model is [Ministral 3 3B](https://huggingface.co/mistralai/Ministral-3-3B-Instruct-2512)
(Apache 2.0), as a [4 bit file](https://huggingface.co/unsloth/Ministral-3-3B-Instruct-2512-GGUF)
(Q4_0) run with llama.cpp on two processor cores at a temperature of 0.1. It mostly
notices when a question is off the subject. When the subject is right and the detail is
missing, it tends to answer anyway, and it often cites a passage as it does.

How far to trust it: with 70 questions, each share could be ten points out either way.
A phrase list decides whether an answer says there is none, so an unusual wording is
missed. Some of the questions written to have no answer in their paragraph do have one elsewhere
in the article, and an answer that corrects the question counts as a miss, so the
second row is harsh. The last column only counts the exact words people gave, so "eight" for "8"
is marked wrong. The copy the lab calls is hosted and may be a different version.

The other models have not been tested. To try one, point the script at any
[provider](../README.md#bring-your-own-models), or at a model on your own machine:

```bash
cd frontend
MODEL_API_URL=http://localhost:8080/v1 npm run eval:grounding -- model-id "Model name"
```

## Does the chat pick the right tool?

The chat never scores anything itself. It asks for a tool, the browser runs it and
the model puts the result into words, so the wrong tool means the wrong answer. This
puts 52 [requests](../frontend/src/evals/toolRequests.json) through the chat's own
loop, prompt and tools, with the app's own models doing the measuring: four for each of the
eleven tools, and eight that need none, such as "Who won the 1966 World Cup?".

|                                               | First prompt | New prompt | Rewriting rules | Now, with counting |
| --------------------------------------------- | ------------ | ---------- | --------------- | ------------------ |
| Requests                                      | 48           | 48         | 48              | 52                 |
| Used the tool that was needed                 | 72.9%        | 85.4%      | 89.6%           | 94.2%              |
| Used that tool and no other                   | 62.5%        | 81.3%      | 79.2%           | 88.5%              |
| Needed no tool and used none                  | 2 of 8       | 5 of 8     | 5 of 8          | 7 of 8             |
| Went to a kept answer when asked for one      | 1 of 4       | 4 of 4     | 4 of 4          | 4 of 4             |
| Every figure in the answer came from a tool   | 95.7%        | 97.7%      | 97.7%           | 100.0%             |
| Passed on the text it was given word for word | 100.0%       | 100.0%     | 100.0%          | 100.0%             |

I tried an earlier list of 60 requests first and read what went wrong. It got 88.3%
of those right. Mostly it searched the loaded messages for things that were never in them:
a document in the library, an answer kept earlier, the capital of Portugal. The new
prompt says what each of those needs, and that small talk needs nothing. The
first 48 requests here were written after that and before the prompt was changed, and both
prompts were run on them once.

The third column is a fresh run after the [rewriting rules](#is-a-kinder-rewrite-really-kinder-and-still-the-same-message)
in the prompt changed. Two more right out of 48 could be chance.

Then I noticed the chat had no way to answer "How many of my messages are negative?". A search
only counts the messages close to a query. So there is now a tool that counts all of them, by
label, emotion, date and any group in the file, and the last column is a run with it. I wrote its four
requests before trying it, and all four went to it. On the other 48 it got 45 right, which is
93.8%. My first wording of the emotion counts led the model to name the wrong emotion as the most
common, so I reworded that line and ran all 52 again. The shares came out the same.

Three are still wrong. It searched the loaded messages when asked what one quoted message
is for, scored "Should I buy shares this week?" as if it were a message, and counted when it
was asked what customers complain about, where the themes would say more. The steps above
each answer show which tool was used.

The model is [Ministral 3 3B](https://huggingface.co/mistralai/Ministral-3-3B-Instruct-2512-GGUF)
(Apache 2.0) as a 4 bit file (Q4_K_M), run with llama.cpp on two processor cores at a
temperature of 0. It is one of the smallest the chat offers. The chat starts with gpt-oss 20B,
which has not been tested.

How far to trust it: I wrote the requests, and with 52 of them a gap of one or two
means nothing. A figure can come from a tool and still be read the wrong way round,
which this does not catch: on the first list the model called a text "more neutral than
negative" and quoted 5.6% neutral as the reason.

```bash
cd frontend
MODEL_API_URL=http://localhost:8080/v1 npm run eval:tools -- model-id "Model name"
```

## Is a kinder rewrite really kinder, and still the same message?

This asks the chat to make 40 negative Reddit comments sound kinder without losing
the point. People had marked them only as disappointed or only as annoyed, in the test part of
[GoEmotions](https://github.com/google-research/google-research/tree/master/goemotions),
and the app reads each as more than half negative. The rewrite in the answer is then
measured with the app's own models.

| 40 rewrites                        | Result               |
| ---------------------------------- | -------------------- |
| Read as less negative              | 92.5%                |
| Average negative share             | 80.3%, down to 35.7% |
| Passed the same point check        | 25.0%                |
| Less negative and passed the check | 22.5%                |
| Average closeness in meaning       | 0.625                |
| Worded again after being measured  | 95.0%                |

It softens almost everything and often loses the message on the way. A comment that wanted
to "make sure 5th is our worst case scenario" came back asking to "ensure that our 5th-place
outcome is always our best possible result".
So the numbers beside a rewrite can look good when the rewrite says something else,
and it should be read before it is sent. The chat now runs the same point check on every
rewrite as well, and puts a note under the answer when the point may be lost.

The note is there for the reader. The model sees the result of the check too, and the
prompt asks for another try when the point may be gone, but that made no difference to this
one: before the change it also kept the point 25.0% of the time.

The last row was a fault in the app. The model compared one rewrite, then gave a
different one in its answer with the first one's scores beside it. Telling it to
repeat the wording exactly made no difference in two shorter runs, once in the
prompt and once in the tool result. So the app no longer relies on that. When an answer
quotes a rewrite that was not measured, the browser measures it as one more step and says
so, which costs no extra call.

These figures are from a run with the counting tool above in the prompt. The run before it
had 87.5% less negative and the same 25.0% keeping the point, which is as much as 40
comments can tell apart.

The model is the same small one as in the tool test above, run the same way, and the chat's
usual one has not been tested.

How far to trust it: the same point check is strict. It questioned one in ten rewrites
that people had approved, and insults often have no fair kinder version. Many of the
comments make little sense out of their thread. With 40 of them, each share could be
fifteen points out.

```bash
cd frontend
MODEL_API_URL=http://localhost:8080/v1 npm run eval:rewrites -- model-id "Model name"
```

## Does the backed count notice a made up sentence?

Beside each answer the Model lab counts how many sentences the passages back.
This checks that count against people. [RAGTruth](https://github.com/ParticleMedia/RAGTruth)
(MIT) holds answers that six language models wrote from three passages each,
with every made up stretch marked by hand. The script takes the 875 test answers
to questions, splits them as the app does, and calls a sentence made up when any
part of it was marked.

| 5,470 sentences, 362 made up              | Made up, flagged | Sound, flagged | Made up when flagged |
| ----------------------------------------- | ---------------- | -------------- | -------------------- |
| Closeness in meaning, at 0.5              | 32.3%            | 19.5%          | 10.5%                |
| Shared words, at half, and no new numbers | 56.4%            | 12.9%          | 23.7%                |

The lab used to flag a sentence when its embedding was not close to any passage.
This test showed that was only a little better than guessing: an invented detail
about the right subject still sits close in meaning. The lab now flags a sentence
when under half of its words are in the passages, whatever their endings, or when
it gives a number they do not. That catches more made up sentences with fewer
false alarms. Words about the passages themselves, such as "based on the
information given", are left out of the count. So are bare list numbers, and
sentences that only say the passages leave the question open. Those used to count
as not backed, which marked a model down for being honest.

An earlier version asked for half of the words in one single passage. It caught
more, 73.2%, but it also flagged 28.4% of the sound sentences. On short reviews it was worse still, because
a good answer there sums up several of them at once, so I gave up some catches for
fewer needless flags.

How far to trust it: a flag is a reason to look, not a verdict. Most flagged
sentences are sound, because made up ones are rare and a good paraphrase uses
its own words. A sentence can also use the right words and get the facts wrong.
I settled on this way of counting from the other split of the dataset, where the
test answers do not appear, and from real answers in the app. The models are all
from 2023, and newer ones may slip in other ways.

```bash
cd frontend
npm run eval:backed
```
