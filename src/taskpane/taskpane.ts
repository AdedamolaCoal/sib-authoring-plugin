/*
 * Copyright (c) Microsoft Corporation. All rights reserved. Licensed under the MIT license.
 * See LICENSE in the project root for license information.
 */

/* global document, Office, Word */

import {
  parseQuestion,
  parseMultipleQuestions,
  parsePassage,
  validateQuestion,
  ParsedQuestion,
  ParsedPassage,
} from "../utils/questionParser";
import {
  questionTemplates,
  questionTypeLabels,
  getAllQuestionTypes,
  getTemplate,
} from "../utils/questionTemplates";

Office.onReady((info) => {
  if (info.host === Office.HostType.Word) {
    document.getElementById("sideload-msg")!.style.display = "none";
    document.getElementById("app-body")!.style.display = "flex";
    initializeApp();
  }
});

function initializeApp() {
  // Populate question type dropdown
  const questionTypeSelect = document.getElementById("question-type-select") as HTMLSelectElement;
  const questionTypes = getAllQuestionTypes();

  questionTypes.forEach((type) => {
    const option = document.createElement("option");
    option.value = type;
    option.textContent = questionTypeLabels[type] || type;
    questionTypeSelect.appendChild(option);
  });

  // Update template preview when question type changes
  questionTypeSelect.addEventListener("change", () => {
    updateTemplatePreview();
  });

  // Insert template button
  document.getElementById("insert-template-btn")!.addEventListener("click", () => {
    insertTemplate();
  });

  // Insert selected template button
  document.getElementById("insert-selected-template-btn")!.addEventListener("click", () => {
    insertSelectedTemplate();
  });

  // Parse questions button
  document.getElementById("parse-questions-btn")!.addEventListener("click", () => {
    parseQuestionsFromDocument();
  });

  // Validate questions button
  document.getElementById("validate-questions-btn")!.addEventListener("click", () => {
    validateQuestionsInDocument();
  });

  // Initialize template preview
  updateTemplatePreview();
}

function updateTemplatePreview() {
  const questionTypeSelect = document.getElementById("question-type-select") as HTMLSelectElement;
  const templatePreview = document.getElementById("template-preview-content") as HTMLPreElement;

  const selectedType = questionTypeSelect.value;
  if (selectedType) {
    const template = getTemplate(selectedType);
    templatePreview.textContent = template;
  } else {
    templatePreview.textContent = "Select a question type to see the template...";
  }
}

async function insertTemplate() {
  const questionTypeSelect = document.getElementById("question-type-select") as HTMLSelectElement;
  const selectedType = questionTypeSelect.value;

  if (!selectedType) {
    showStatus("Please select a question type first.", "warning");
    return;
  }

  const template = getTemplate(selectedType);
  await insertTextIntoWord(template);
  showStatus(`Template for ${questionTypeLabels[selectedType]} inserted successfully.`, "success");
}

async function insertSelectedTemplate() {
  const questionTypeSelect = document.getElementById("question-type-select") as HTMLSelectElement;
  const selectedType = questionTypeSelect.value;

  if (!selectedType) {
    showStatus("Please select a question type first.", "warning");
    return;
  }

  const template = getTemplate(selectedType);
  await insertTextIntoWord(template);
  showStatus(`Template for ${questionTypeLabels[selectedType]} inserted successfully.`, "success");
}

async function insertTextIntoWord(text: string) {
  return Word.run(async (context) => {
    // Insert text at the current cursor position
    const selection = context.document.getSelection();
    selection.insertText(text, Word.InsertLocation.replace);

    // Format as plain text with monospace font
    selection.font.name = "Consolas";
    selection.font.size = 10;

    await context.sync();
  });
}

async function parseQuestionsFromDocument() {
  try {
    const documentText = await getDocumentText();

    if (!documentText || documentText.trim().length === 0) {
      showStatus("Document is empty. Please add some question content.", "warning");
      return;
    }

    // Try to parse as passage first
    const passage = parsePassage(documentText);
    if (passage) {
      showParseResults(passage, null);
      return;
    }

    // Parse as multiple questions
    const questions = parseMultipleQuestions(documentText);

    if (questions.length === 0) {
      showStatus("No valid questions found in the document. Please check the format.", "error");
      return;
    }

    showParseResults(null, questions);
  } catch (error) {
    showStatus(`Error parsing questions: ${error}`, "error");
  }
}

async function validateQuestionsInDocument() {
  try {
    const documentText = await getDocumentText();

    if (!documentText || documentText.trim().length === 0) {
      showStatus("Document is empty. Please add some question content.", "warning");
      return;
    }

    // Try to parse as passage first
    const passage = parsePassage(documentText);
    if (passage) {
      validatePassage(passage);
      return;
    }

    // Parse as multiple questions
    const questions = parseMultipleQuestions(documentText);

    if (questions.length === 0) {
      showStatus("No valid questions found in the document. Please check the format.", "error");
      return;
    }

    validateQuestions(questions);
  } catch (error) {
    showStatus(`Error validating questions: ${error}`, "error");
  }
}

function validatePassage(passage: ParsedPassage) {
  const allErrors: string[] = [];
  const allWarnings: string[] = [];

  passage.questions.forEach((question, index) => {
    const validation = validateQuestion(question);
    if (!validation.valid) {
      allErrors.push(`Question ${index + 1} (${question.type}): ${validation.errors.join(", ")}`);
    }
  });

  if (allErrors.length === 0 && allWarnings.length === 0) {
    showStatus(`✓ All ${passage.questions.length} questions in the passage are valid!`, "success");
  } else {
    let message = `Found ${allErrors.length} error(s) in the passage:\n`;
    message += allErrors.join("\n");
    if (allWarnings.length > 0) {
      message += `\n\nWarnings:\n${allWarnings.join("\n")}`;
    }
    showStatus(message, "error");
  }
}

function validateQuestions(questions: ParsedQuestion[]) {
  const allErrors: string[] = [];
  const allWarnings: string[] = [];

  questions.forEach((question, index) => {
    const validation = validateQuestion(question);
    if (!validation.valid) {
      allErrors.push(`Question ${index + 1} (${question.type}): ${validation.errors.join(", ")}`);
    }
  });

  if (allErrors.length === 0 && allWarnings.length === 0) {
    showStatus(`✓ All ${questions.length} question(s) are valid!`, "success");
  } else {
    let message = `Found ${allErrors.length} error(s):\n`;
    message += allErrors.join("\n");
    if (allWarnings.length > 0) {
      message += `\n\nWarnings:\n${allWarnings.join("\n")}`;
    }
    showStatus(message, "error");
  }
}

function showParseResults(passage: ParsedPassage | null, questions: ParsedQuestion[] | null) {
  let message = "";

  if (passage) {
    message = `✓ Parsed passage successfully!\n\n`;
    message += `Passage Topic: ${passage.topic || "Not specified"}\n`;
    message += `Passage Title: ${passage.title || "Not specified"}\n`;
    message += `Number of questions: ${passage.questions.length}\n\n`;
    message += `Questions:\n`;
    passage.questions.forEach((q, i) => {
      message += `${i + 1}. ${q.type} - ${q.question.substring(0, 50)}...\n`;
    });
  } else if (questions) {
    message = `✓ Parsed ${questions.length} question(s) successfully!\n\n`;
    questions.forEach((q, i) => {
      message += `${i + 1}. ${q.type} - ${q.question.substring(0, 50)}...\n`;
    });
  }

  showStatus(message, "success");
}

async function getDocumentText(): Promise<string> {
  return new Promise((resolve, reject) => {
    Word.run(async (context) => {
      try {
        const body = context.document.body;
        body.load("text");
        await context.sync();
        resolve(body.text);
      } catch (error) {
        reject(error);
      }
    });
  });
}

function showStatus(message: string, type: "success" | "error" | "warning" | "info" = "info") {
  const statusSection = document.getElementById("status-section")!;
  const statusContent = document.getElementById("status-content")!;

  statusSection.style.display = "block";
  statusContent.className = `status-content ${type}`;

  // Format message with line breaks
  const formattedMessage = message
    .split("\n")
    .map((line) => {
      if (line.trim().startsWith("✓")) {
        return `<strong>${line}</strong>`;
      }
      return line;
    })
    .join("<br>");

  statusContent.innerHTML = formattedMessage;

  // Scroll to status section
  statusSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
