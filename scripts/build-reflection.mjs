/**
 * build-reflection.mjs
 * What it does: puts the team's answers (docs/team-answers.md) into the Resources and AI
 * Reflection (docs/reflection-draft.md), and prints docs/reflection.pdf.
 * Why it exists: only the team can finish the reflection. While an answer is missing, the PDF says
 * draft, and this script says what to do.
 * Run it with: node scripts/build-reflection.mjs   (needs Chrome)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const PDF = 'docs/reflection.pdf';
const MOST_PAGES = 4; // the TSA limit
const FEWEST_WORDS = 12; // shorter than this is not an answer yet

const STYLE = `
  body { font: 9.5pt/1.38 'Segoe UI', Arial, sans-serif; color: #1c1f26; }
  h1 { font-size: 18pt; margin: 0 0 4pt; }
  h2 { font-size: 12.5pt; margin: 11pt 0 3pt; border-bottom: 1.5px solid #1c1f26; break-after: avoid; }
  p { margin: 4pt 0; }
  ul, ol { margin: 3pt 0; padding-left: 15pt; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #999; padding: 3pt 5pt; text-align: left; vertical-align: top; }
  tr, li { break-inside: avoid; }
  a { color: inherit; }
  .ask { background: #fff3d1; border: 1.5px solid #1c1f26; padding: 5pt 8pt; margin: 5pt 0; font-weight: 600; }
  .sources { font-size: 8pt; line-height: 1.3; }`;

const read = (path) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
const words = (text) => text.split(/\s+/).filter(Boolean).length;

/** Reads "## id", then "### question", then the answer. */
function readAnswers(text) {
  const parts = text.split(/^## /m).slice(1);
  return new Map(
    parts.map((part) => {
      const [id, ...rest] = part.trim().split('\n');
      const question = rest.find((line) => line.startsWith('### ')).slice(4);
      const answer = rest.filter((line) => !line.startsWith('### ')).join('\n');
      return [id.trim(), { question, answer: answer.trim() }];
    }),
  );
}

/** Bold, slanted, code and links. */
function inline(text) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])_(.+?)_(?=[\s.,()]|$)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
}

/** The few kinds of Markdown that our draft uses: titles, tables, lists and paragraphs. */
function toHtml(markdown) {
  return markdown
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block.trim().split('\n');
      const list = (mark) => lines.map((l) => `<li>${inline(l.replace(mark, ''))}</li>`).join('');
      if (block.startsWith('<')) return block;
      if (/^#+ /.test(block)) {
        const level = block.match(/^#+/)[0].length;
        return `<h${level}>${inline(block.replace(/^#+ /, ''))}</h${level}>`;
      }
      if (block.startsWith('|')) {
        const row = (line, tag) =>
          `<tr>${line
            .split('|')
            .slice(1, -1)
            .map((cell) => `<${tag}>${inline(cell.trim())}</${tag}>`)
            .join('')}</tr>`;
        const [head, , ...body] = lines;
        return `<table>${row(head, 'th')}${body.map((line) => row(line, 'td')).join('')}</table>`;
      }
      if (block.startsWith('- ')) return `<ul>${list(/^- /)}</ul>`;
      if (/^\d+\. /.test(block)) return `<ol>${list(/^\d+\. /)}</ol>`;
      return `<p>${inline(lines.join(' '))}</p>`;
    })
    .join('\n');
}

const answers = readAnswers(read('docs/team-answers.md'));
const teamId = answers.get('team id').answer;
const isMissing = ([id, a]) => (id === 'team id' ? !a.answer : words(a.answer) < FEWEST_WORDS);
const missing = [...answers].filter(isMissing).map(([, a]) => a.question);
const done = missing.length === 0;

/** The answers that belong in one place, or a box with the question where there is no answer. */
function place(ids) {
  return ids
    .split(' ')
    .map((id) => {
      const { question, answer } = answers.get(id);
      return isMissing([id, { answer }])
        ? `<div class="ask">Team: ${inline(question)}</div>`
        : answer;
    })
    .join('\n\n');
}

const text = read('docs/reflection-draft.md')
  .replace(/<!-- notes -->[\s\S]*?<!-- end of notes -->\n*/g, '')
  .replace('(draft)', done ? '' : '(draft)')
  .replace(/<!-- answers: ([a-z ]+) -->/g, (_, ids) => place(ids));
const [main, sources] = text.split('## Sources (APA 7)');
const meta = `<p>Hunch. Event: Software Development. Level: High School. Team ID ${inline(teamId || 'missing')}.</p>`;
const page = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Resources and AI Reflection</title>
<style>${STYLE}</style>${toHtml(main).replace('</h1>', `</h1>${meta}`)}
<h2>Sources (APA 7)</h2><div class="sources">${toHtml(sources)}</div></html>`;

const browser = await chromium.launch({ channel: 'chrome' });
const tab = await browser.newPage();
await tab.setContent(page);
const pdf = await tab.pdf({
  format: 'Letter',
  margin: { top: '0.6in', bottom: '0.6in', left: '0.7in', right: '0.7in' },
});
await browser.close();
writeFileSync(PDF, pdf);

const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g).length;
console.log(`${PDF}: ${pages} pages.`);
if (pages > MOST_PAGES) console.log(`Too long: TSA allows ${MOST_PAGES}. Shorten some answers.`);
if (done) console.log('Finished. Read it once more before you hand it in.');
else console.log(`Still a draft. Missing:\n- ${missing.join('\n- ')}`);
