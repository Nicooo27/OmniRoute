import test from "node:test";
import assert from "node:assert/strict";

const {
  extractComboTestStreamResult,
  extractComboTestStreamText,
  extractComboTestResponseText,
} = await import("../../src/lib/combos/testHealth.ts");

// ── SSE: reasoning_content seguido de content → solo content ──────────────

test("extractComboTestStreamResult: reasoning_content then content → only content", () => {
  const streamBody = `data: {"choices":[{"delta":{"reasoning_content":"The user is asking a simple math question"}}]}\n\ndata: {"choices":[{"delta":{"content":"2"}}]}\n\ndata: [DONE]\n\n`;
  const result = extractComboTestStreamResult(streamBody);
  assert.equal(result.text, "2");
});

// ── SSE: varios fragmentos delta.content se concatenan ────────────────────

test("extractComboTestStreamResult: multiple delta.content chunks concatenate", () => {
  const streamBody = `data: {"choices":[{"delta":{"content":"Hel"}}]}\n\ndata: {"choices":[{"delta":{"content":"lo"}}]}\n\ndata: {"choices":[{"delta":{"content":"!"}}]}\n\ndata: [DONE]\n\n`;
  const result = extractComboTestStreamResult(streamBody);
  assert.equal(result.text, "Hello!");
});

// ── SSE: solo razonamiento → respuesta vacía ──────────────────────────────

test("extractComboTestStreamResult: reasoning_only → empty text", () => {
  const streamBody = `data: {"choices":[{"delta":{"reasoning_content":"thinking about the answer"}}]}\n\ndata: [DONE]\n\n`;
  const result = extractComboTestStreamResult(streamBody);
  assert.equal(result.text, "");
});

// ── JSON normal: message.content funciona ─────────────────────────────────

test("extractComboTestResponseText: JSON with message.content → content", () => {
  const body = {
    choices: [
      {
        message: {
          role: "assistant",
          content: "2",
        },
        finish_reason: "stop",
      },
    ],
  };
  const text = extractComboTestResponseText(body);
  assert.equal(text, "2");
});

// ── SSE: no se duplica contenido ──────────────────────────────────────────

test("extractComboTestStreamResult: no duplicate content across chunks", () => {
  const streamBody = `data: {"choices":[{"delta":{"content":"2"}}]}\n\ndata: [DONE]\n\n`;
  const result = extractComboTestStreamResult(streamBody);
  assert.equal(result.text, "2");
});

// ── JSON con content y reasoning_content → solo content (content gana) ───

test("extractComboTestResponseText: JSON with both content and reasoning_content → content wins", () => {
  const body = {
    choices: [
      {
        message: {
          role: "assistant",
          content: "2",
          reasoning_content: "The user is asking a math question",
        },
        finish_reason: "stop",
      },
    ],
  };
  const text = extractComboTestResponseText(body);
  assert.equal(text, "2");
});

// ── SSE: contenido vacío del delta → no se añade texto ────────────────────

test("extractComboTestStreamResult: empty content delta → no text added", () => {
  const streamBody = `data: {"choices":[{"delta":{"content":""}}]}\n\ndata: [DONE]\n\n`;
  const result = extractComboTestStreamResult(streamBody);
  assert.equal(result.text, "");
});

// ── SSE: razonamiento y content en el mismo delta → solo content ─────────

test("extractComboTestStreamResult: same delta with both reasoning_content and content → only content", () => {
  const streamBody = `data: {"choices":[{"delta":{"reasoning_content":"thinking","content":"2"}}]}\n\ndata: [DONE]\n\n`;
  const result = extractComboTestStreamResult(streamBody);
  assert.equal(result.text, "2");
});
