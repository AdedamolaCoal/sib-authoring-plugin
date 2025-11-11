/*
 * Question Templates for SIB Authoring Format
 * Provides templates for all question types
 */

export const questionTemplates = {
  MCQ: `TYPE[MCQ]
TITLE[] // Optional
SCORE[1] // Optional, default is 1
DL[1] // Optional, default is 0
TAGS[] // Optional, comma-separated
PENALTY[0] // Optional

Q. Your question text here
   You can add multiple lines for the question.

A. Option A
B. Option B
C. Option C
D. Option D

TOPIC[101:201] // Optional
ANSWERS[A]`,

  MRQ: `TYPE[MRQ]
TITLE[] // Optional
SCORE[1] // Optional
DL[1] // Optional
TAGS[] // Optional

Q. Your question text here
   Multiple choice with multiple correct answers.

A. Option A
B. Option B
C. Option C
D. Option D

TOPIC[101:201] // Optional
ANSWERS[A,D] // Multiple answers separated by comma`,

  TOF: `TYPE[TOF]
TITLE[] // Optional
SCORE[1] // Optional
DL[1] // Optional

Q. Your true or false question here

A. TRUE
B. FALSE

TOPIC[101:201] // Optional
ANSWERS[A]`,

  YON: `TYPE[YON]
TITLE[] // Optional
SCORE[1] // Optional
DL[1] // Optional

Q. Your yes or no question here

A. YES
B. NO

TOPIC[101:201] // Optional
ANSWERS[A]`,

  ESS_RICH_TEXT: `TYPE[ESS_RICH_TEXT]
TITLE[] // Optional
SCORE[1] // Optional
DL[1] // Optional
WORDS[500] // Optional, word limit

Q. Write an essay about yourself in not more than 500 words

TOPIC[101:201] // Optional`,

  ESS_PLAIN_TEXT: `TYPE[ESS_PLAIN_TEXT]
TITLE[] // Optional
SCORE[1] // Optional
DL[1] // Optional
WORDS[500] // Optional, word limit

Q. Write an essay about yourself in not more than 500 words

TOPIC[101:201] // Optional`,

  SHT_NUMERIC: `TYPE[SHT_NUMERIC]
TITLE[] // Optional
SCORE[1] // Optional
DL[1] // Optional

Q. The sum of 2 and 2 is

TOPIC[101:201] // Optional
ANSWERS[4|4.0|4.00] // Multiple acceptable answers separated by |`,

  SHT: `TYPE[SHT]
TITLE[] // Optional
SCORE[1] // Optional
DL[1] // Optional

Q. The capital of Nigeria is

TOPIC[101:201] // Optional
ANSWERS[Abuja|ABUJA|abuja] // Multiple acceptable answers separated by |`,

  ORD: `TYPE[ORD]
TITLE[] // Optional
SCORE[1] // Optional
DL[1] // Optional

Q. Arrange the following in the right order

A. First item
B. Second item
C. Third item
D. Fourth item

TOPIC[101:201] // Optional
ANSWERS[D->A->B->C] // Correct order separated by ->`,

  MCH: `TYPE[MCH]
TITLE[] // Optional
SCORE[1] // Optional
DL[1] // Optional

Q. Match the words and their opposites as pairs

A. Short -> Tall
B. Old -> Young
C. Black -> White
D. Manual -> Automatic

TOPIC[101:201] // Optional`,

  CLOZE_TEXT: `TYPE[CLOZE_TEXT]
TITLE[] // Optional
SCORE[1] // Optional
DL[1] // Optional

Q. Fill in the blanks
The {{boy | man}} is the tallest in the village of the {{dwarfs | short people}}

TOPIC[101:201] // Optional`,

  CLOZE_DROP: `TYPE[CLOZE_DROP]
TITLE[] // Optional
SCORE[1] // Optional
DL[1] // Optional

Q. Select the correct blank
The {{A. boy, B. man}} is the tallest in the village of the {{A. dwarfs, B. short people}}

TOPIC[101:201] // Optional
ANSWERS[B,A]`,

  PASSAGE: `START[PASSAGE]
TOPIC[201] // Optional
TITLE[] // Optional

PT. Your passage text here
    This is the passage that will be used for the questions below.
    You can write multiple paragraphs.

TYPE[MCQ]
Q. Question related to the passage
   You can reference the passage in your question.

A. Option A
B. Option B
C. Option C
D. Option D

TOPIC[101:201] // Optional
ANSWERS[A]

TYPE[MRQ]
Q. Another question about the passage

A. Option A
B. Option B
C. Option C
D. Option D

TOPIC[101:201] // Optional
ANSWERS[A,D]

END[PASSAGE]`,
};

export const questionTypeLabels: Record<string, string> = {
  MCQ: "Multiple Choice (Single Response)",
  MRQ: "Multiple Response",
  TOF: "True or False",
  YON: "Yes or No",
  ESS_RICH_TEXT: "Essay (Rich Text)",
  ESS_PLAIN_TEXT: "Essay (Plain Text)",
  SHT_NUMERIC: "Short Answer (Numeric)",
  SHT: "Short Answer",
  ORD: "Ordering",
  MCH: "Matching",
  CLOZE_TEXT: "Cloze Text (Fill in the blanks)",
  CLOZE_DROP: "Cloze Dropdown",
  PASSAGE: "Passage with Questions",
};

export function getTemplate(type: string): string {
  return questionTemplates[type as keyof typeof questionTemplates] || "";
}

export function getAllQuestionTypes(): string[] {
  return Object.keys(questionTemplates);
}
