import type { AssessmentQuestion } from '@/types/formation';

export interface ParsedAssessmentInternal {
  questions: AssessmentQuestion[];
  explanations: Record<string, string>;
}

export function parseAssessmentMarkdown(markdown: string): ParsedAssessmentInternal {
  const blocks = markdown.split(/\*\*Pregunta\s+(\d+)\*\*/g);
  const questions: AssessmentQuestion[] = [];
  const explanations: Record<string, string> = {};

  for (let i = 1; i < blocks.length; i += 2) {
    const number = blocks[i];
    const body = blocks[i + 1] || '';
    const id = `q${number}`;
    const publicPart = body.split(/\*\*Respuesta correcta:\*\*/)[0];
    const optionMatches = [...publicPart.matchAll(/^([a-d])\)\s+(.+?)(?=\s{2}$|$)/gm)];
    if (!optionMatches.length) continue;

    const firstOptionIndex = publicPart.indexOf(optionMatches[0][0]);
    const prompt = publicPart.slice(0, firstOptionIndex).trim();
    const options = optionMatches.map((match) => ({ key: match[1], text: match[2].trim() }));

    const explanationMatch = body.match(/\*\*Explicación:\*\*\s*([\s\S]*?)(?=\n\n\*\*Pregunta|\n\n>\s*\*\*Condición|$)/);
    if (explanationMatch) explanations[id] = explanationMatch[1].trim();

    questions.push({ id, prompt, options });
  }

  return { questions, explanations };
}
