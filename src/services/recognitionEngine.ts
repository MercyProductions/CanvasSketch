import type { PngAnalysis, RecognitionGuess, RecognitionResult, SourceImage } from "../types/canvas";
import { drawingLibrary } from "./drawingLibrary";

function clampConfidence(value: number) {
  return Math.max(0.18, Math.min(0.92, value));
}

function guessFromTraits(analysis: PngAnalysis): RecognitionGuess[] {
  const aspect = analysis.width / Math.max(1, analysis.height);
  const edgeDensity = analysis.edgePixels / Math.max(1, analysis.drawablePixels);
  const transparent = analysis.transparentRatio;
  const compact = analysis.drawableRatio > 0.18 && analysis.drawableRatio < 0.62;
  const squareish = aspect > 0.78 && aspect < 1.28;
  const boundsAspect = analysis.bounds ? analysis.bounds.width / Math.max(1, analysis.bounds.height) : aspect;

  const guesses: RecognitionGuess[] = [];

  if (squareish && analysis.drawableRatio < 0.18 && edgeDensity > 0.22) {
    guesses.push({ label: "Symbol or Icon", confidence: clampConfidence(0.5 + edgeDensity * 0.5) });
  }

  if (transparent > 0.35 && squareish && edgeDensity > 0.16) {
    guesses.push({ label: "Cartoon Icon", confidence: clampConfidence(0.58 + transparent * 0.22) });
  }

  if (squareish && edgeDensity > 0.2 && compact) {
    guesses.push({ label: "Face or Character", confidence: clampConfidence(0.5 + edgeDensity * 0.7) });
  }

  if (aspect > 1.28 && edgeDensity < 0.2) {
    guesses.push({ label: "Wide Object", confidence: clampConfidence(0.45 + (aspect - 1) * 0.12) });
  }

  if ((aspect < 0.72 || boundsAspect < 0.72) && analysis.drawableRatio < 0.46) {
    guesses.push({ label: "Tall Object", confidence: clampConfidence(0.48 + (1 - aspect) * 0.16) });
  }

  if (boundsAspect > 1.65 && edgeDensity > 0.12) {
    guesses.push({ label: "Vehicle or Animal", confidence: clampConfidence(0.46 + (boundsAspect - 1) * 0.1) });
  }

  if (transparent > 0.55 && analysis.drawableRatio < 0.32) {
    guesses.push({ label: "Sticker / Transparent PNG", confidence: clampConfidence(0.52 + transparent * 0.25) });
  }

  if (edgeDensity > 0.32) {
    guesses.push({ label: "Line Art", confidence: clampConfidence(0.44 + edgeDensity * 0.8) });
  }

  if (!guesses.length) {
    guesses.push({ label: "General Image", confidence: 0.42 });
  }

  return guesses.sort((a, b) => b.confidence - a.confidence);
}

function titleCaseToken(token: string) {
  return token.charAt(0).toUpperCase() + token.slice(1);
}

function normalizeTextHint(text: string) {
  let decoded = text;
  try {
    const url = new URL(text);
    decoded = `${url.hostname} ${url.pathname} ${url.searchParams.toString()}`;
  } catch {
    decoded = text;
  }

  return decoded
    .replace(/https?:\/\//gi, " ")
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[^a-z0-9]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function guessFromText(text: string, confidence: number): RecognitionGuess[] {
  const cleanName = normalizeTextHint(text);

  if (!cleanName || cleanName === "remote image") {
    return [];
  }

  const vocabulary: Array<[string, string]> = [
    ...drawingLibrary.map((item) => [item.key, item.label] as [string, string]),
    ["smile", "Smiley Face"],
    ["smiley", "Smiley Face"],
    ["happy", "Smiley Face"],
    ["logo", "Logo"],
    ["bird", "Bird"],
    ["dragon", "Dragon"],
    ["skull", "Skull"],
    ["robot", "Robot"],
    ["apple", "Apple"],
    ["banana", "Banana"],
    ["cartoon", "Cartoon Character"],
    ["person", "Person"],
    ["human", "Person"],
    ["eye", "Eye"],
    ["hand", "Hand"],
    ["shoe", "Shoe"],
    ["pizza", "Pizza"],
    ["ball", "Ball"],
    ["book", "Book"],
    ["phone", "Phone"]
  ];

  const tokens = cleanName.split(" ");
  const directMatch = vocabulary.find(([word]) => tokens.includes(word) || cleanName.includes(word.replace(/\s+/g, " ")));
  if (directMatch) {
    return [{ label: directMatch[1], confidence }];
  }

  const readable = cleanName
    .split(" ")
    .filter((token) => token.length > 1 && !/^\d+$/.test(token))
    .slice(0, 3)
    .map(titleCaseToken)
    .join(" ");

  return readable ? [{ label: readable, confidence: Math.max(0.42, confidence - 0.12) }] : [];
}

function guessFromFileName(source: SourceImage): RecognitionGuess[] {
  const hints = [
    { text: source.metadata?.prompt || "", confidence: 0.84 },
    { text: source.metadata?.altText || "", confidence: 0.78 },
    { text: source.metadata?.title || "", confidence: 0.72 },
    { text: source.name, confidence: 0.68 },
    { text: source.metadata?.sourceUrl || "", confidence: 0.58 }
  ];

  const seen = new Set<string>();
  const guesses: RecognitionGuess[] = [];

  for (const hint of hints) {
    for (const guess of guessFromText(hint.text, hint.confidence)) {
      if (seen.has(guess.label)) {
        continue;
      }

      seen.add(guess.label);
      guesses.push(guess);
    }
  }

  return guesses;
}

export function recognizeImage(analysis: PngAnalysis, source: SourceImage): RecognitionResult {
  const guesses = [...guessFromFileName(source), ...guessFromTraits(analysis)].sort((a, b) => b.confidence - a.confidence);
  const traits: string[] = [];

  if (source.metadata?.prompt) {
    traits.push("prompt hint");
  }

  if (source.metadata?.altText) {
    traits.push("alt text hint");
  }

  if (source.name && source.name !== "Remote image") {
    traits.push("filename hint");
  }

  if (source.mimeType) {
    traits.push(source.mimeType.replace("image/", "").toUpperCase());
  }

  if (analysis.hasAlpha) {
    traits.push("PNG alpha");
  }

  if (analysis.transparentRatio > 0.35) {
    traits.push("transparent background");
  }

  if (analysis.edgePixels / Math.max(1, analysis.drawablePixels) > 0.24) {
    traits.push("edge-heavy");
  }

  if (analysis.drawableRatio < 0.2) {
    traits.push("sparse drawable area");
  }

  if (!traits.length) {
    traits.push("solid image");
  }

  return {
    primary: guesses[0],
    alternatives: guesses.slice(1, 4),
    traits
  };
}
