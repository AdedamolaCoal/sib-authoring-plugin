/*
 * Question Parser for SIB Authoring Format
 * Parses text-based question format into structured data
 */

export interface QuestionMetadata {
  title?: string;
  score?: number;
  difficultyLevel?: number;
  tags?: string[];
  penalty?: number;
  words?: number;
}

export interface QuestionOption {
  label: string;
  text: string;
}

export interface ParsedQuestion {
  type: string;
  metadata: QuestionMetadata;
  question: string;
  options?: QuestionOption[];
  answers?: string[];
  topic?: string;
  words?: number;
}

export interface ParsedPassage {
  topic?: string;
  title?: string;
  passageText: string;
  questions: ParsedQuestion[];
}

/**
 * Parses a single question from text
 */
export function parseQuestion(text: string): ParsedQuestion | null {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) return null;

  const question: ParsedQuestion = {
    type: "",
    metadata: {},
    question: "",
    options: [],
    answers: [],
  };

  let currentSection = "";
  let questionStartIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Parse TYPE
    if (line.startsWith("TYPE[")) {
      question.type = extractBracketValue(line, "TYPE");
      continue;
    }

    // Parse optional metadata
    if (line.startsWith("TITLE[")) {
      question.metadata.title = extractBracketValue(line, "TITLE");
      continue;
    }
    if (line.startsWith("SCORE[")) {
      question.metadata.score = parseInt(extractBracketValue(line, "SCORE")) || 1;
      continue;
    }
    if (line.startsWith("DL[")) {
      question.metadata.difficultyLevel = parseInt(extractBracketValue(line, "DL")) || 0;
      continue;
    }
    if (line.startsWith("TAGS[")) {
      const tagsStr = extractBracketValue(line, "TAGS");
      question.metadata.tags = tagsStr.split(",").map((t) => t.trim());
      continue;
    }
    if (line.startsWith("PENALTY[")) {
      question.metadata.penalty = parseInt(extractBracketValue(line, "PENALTY")) || 0;
      continue;
    }
    if (line.startsWith("WORDS[")) {
      question.metadata.words = parseInt(extractBracketValue(line, "WORDS")) || 0;
      question.words = question.metadata.words;
      continue;
    }

    // Parse TOPIC
    if (line.startsWith("TOPIC[")) {
      question.topic = extractBracketValue(line, "TOPIC");
      continue;
    }

    // Parse ANSWERS
    if (line.startsWith("ANSWERS[")) {
      const answersStr = extractBracketValue(line, "ANSWERS");
      // Handle different answer formats
      if (answersStr.includes("->")) {
        // Ordering format: D->A->B->C
        question.answers = answersStr.split("->").map((a) => a.trim());
      } else if (answersStr.includes(",")) {
        // Multiple answers: A,D
        question.answers = answersStr.split(",").map((a) => a.trim());
      } else {
        // Single answer or pipe-separated (for SHT): 4|4.0|4.00
        question.answers = answersStr.split("|").map((a) => a.trim());
      }
      continue;
    }

    // Parse question text (starts with Q.)
    if (line.startsWith("Q.")) {
      questionStartIndex = i;
      question.question = line.substring(2).trim();
      continue;
    }

    // Parse options (A., B., C., D., etc.)
    if (/^[A-Z]\.\s/.test(line)) {
      const optionLabel = line.substring(0, 1);
      const optionText = line.substring(2).trim();

      if (!question.options) {
        question.options = [];
      }
      question.options.push({ label: optionLabel, text: optionText });
      continue;
    }

    // Continue question text if we're in the question section
    if (
      questionStartIndex >= 0 &&
      !line.startsWith("TYPE[") &&
      !line.startsWith("TOPIC[") &&
      !line.startsWith("ANSWERS[")
    ) {
      // Check if this is part of the question (not an option)
      if (!/^[A-Z]\.\s/.test(line)) {
        question.question += "\n" + line;
      }
    }
  }

  // For CLOZE_TEXT and CLOZE_DROP, parse the question differently
  if (question.type === "CLOZE_TEXT" || question.type === "CLOZE_DROP") {
    // The question text contains {{ }} placeholders
    // This is already captured in question.question
  }

  // For MCH (Match), parse pairs
  if (question.type === "MCH") {
    // Options are already parsed as A. Short -> Tall format
  }

  return question.type ? question : null;
}

/**
 * Parses a passage with multiple questions
 */
export function parsePassage(text: string): ParsedPassage | null {
  const lines = text.split("\n");

  if (!text.includes("START[PASSAGE]")) return null;

  const passage: ParsedPassage = {
    passageText: "",
    questions: [],
  };

  let inPassage = false;
  let currentQuestionText = "";
  let passageStartIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line.startsWith("START[PASSAGE]")) {
      inPassage = true;
      continue;
    }

    if (line.startsWith("END[PASSAGE]")) {
      // Parse last question if any
      if (currentQuestionText.trim()) {
        const question = parseQuestion(currentQuestionText);
        if (question) {
          passage.questions.push(question);
        }
      }
      break;
    }

    if (!inPassage) continue;

    // Parse passage metadata
    if (line.startsWith("TOPIC[")) {
      passage.topic = extractBracketValue(line, "TOPIC");
      continue;
    }
    if (line.startsWith("TITLE[")) {
      passage.title = extractBracketValue(line, "TITLE");
      continue;
    }
    if (line.startsWith("PT.")) {
      passage.passageText = line.substring(3).trim();
      continue;
    }

    // Check if this is a new question (starts with TYPE)
    if (line.startsWith("TYPE[")) {
      // Save previous question if exists
      if (currentQuestionText.trim()) {
        const question = parseQuestion(currentQuestionText);
        if (question) {
          passage.questions.push(question);
        }
      }
      // Start new question
      currentQuestionText = line + "\n";
      continue;
    }

    // Continue building current question
    if (currentQuestionText) {
      currentQuestionText += line + "\n";
    } else if (line.startsWith("PT.")) {
      // Continue passage text
      passage.passageText += "\n" + line.substring(3).trim();
    }
  }

  return passage.questions.length > 0 || passage.passageText ? passage : null;
}

/**
 * Parses multiple questions from text (separated by TYPE[])
 */
export function parseMultipleQuestions(text: string): ParsedQuestion[] {
  const questions: ParsedQuestion[] = [];

  // Split by TYPE[ markers
  const questionBlocks = text.split(/(?=TYPE\[)/);

  for (const block of questionBlocks) {
    if (block.trim()) {
      const question = parseQuestion(block);
      if (question) {
        questions.push(question);
      }
    }
  }

  return questions;
}

/**
 * Validates a parsed question
 */
export function validateQuestion(question: ParsedQuestion): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!question.type) {
    errors.push("Question type is required");
  }

  if (!question.question || question.question.trim().length === 0) {
    errors.push("Question text is required");
  }

  // Validate based on question type
  switch (question.type) {
    case "MCQ":
    case "MRQ":
    case "TOF":
    case "YON":
    case "ORD":
    case "MCH":
      if (!question.options || question.options.length < 2) {
        errors.push(`${question.type} requires at least 2 options`);
      }
      if (!question.answers || question.answers.length === 0) {
        errors.push(`${question.type} requires at least one answer`);
      }
      break;

    case "SHT":
    case "SHT_NUMERIC":
      if (!question.answers || question.answers.length === 0) {
        errors.push(`${question.type} requires at least one answer`);
      }
      break;

    case "ESS_RICH_TEXT":
    case "ESS_PLAIN_TEXT":
      if (question.metadata.words && question.metadata.words <= 0) {
        errors.push("Word count must be greater than 0");
      }
      break;

    case "CLOZE_TEXT":
    case "CLOZE_DROP":
      if (!question.question.includes("{{")) {
        errors.push(`${question.type} requires {{ }} placeholders in question text`);
      }
      break;
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Helper function to extract value from bracket notation
 */
function extractBracketValue(text: string, prefix: string): string {
  const regex = new RegExp(`${prefix}\\[([^\\]]+)\\]`);
  const match = text.match(regex);
  return match ? match[1].trim() : "";
}

/**
 * Converts parsed question back to text format
 */
export function questionToText(question: ParsedQuestion): string {
  let text = "";

  // Type
  text += `TYPE[${question.type}]\n`;

  // Optional metadata
  if (question.metadata.title) {
    text += `TITLE[${question.metadata.title}]\n`;
  }
  if (question.metadata.score !== undefined && question.metadata.score !== 1) {
    text += `SCORE[${question.metadata.score}]\n`;
  }
  if (question.metadata.difficultyLevel !== undefined && question.metadata.difficultyLevel !== 0) {
    text += `DL[${question.metadata.difficultyLevel}]\n`;
  }
  if (question.metadata.tags && question.metadata.tags.length > 0) {
    text += `TAGS[${question.metadata.tags.join(",")}]\n`;
  }
  if (question.metadata.penalty !== undefined && question.metadata.penalty !== 0) {
    text += `PENALTY[${question.metadata.penalty}]\n`;
  }
  if (question.metadata.words) {
    text += `WORDS[${question.metadata.words}]\n`;
  }

  // Question
  text += `Q. ${question.question}\n\n`;

  // Options
  if (question.options && question.options.length > 0) {
    question.options.forEach((opt) => {
      text += `${opt.label}. ${opt.text}\n`;
    });
  }

  // Topic
  if (question.topic) {
    text += `TOPIC[${question.topic}]\n`;
  }

  // Answers
  if (question.answers && question.answers.length > 0) {
    if (question.type === "ORD") {
      text += `ANSWERS[${question.answers.join("->")}]\n`;
    } else if (question.type === "SHT" || question.type === "SHT_NUMERIC") {
      text += `ANSWERS[${question.answers.join("|")}]\n`;
    } else {
      text += `ANSWERS[${question.answers.join(",")}]\n`;
    }
  }

  return text;
}
