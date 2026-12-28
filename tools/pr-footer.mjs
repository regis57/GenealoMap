// Removes from the description of a pull request the signature a tool may have pasted at its end.
//   node tools/pr-footer.mjs --pr 36 [--apply]
//   node tools/pr-footer.mjs --all   [--apply]
// Without --apply nothing is written: the script only lists what would change. It reads GITHUB_TOKEN and
// GITHUB_REPOSITORY (given by the workflow pr-description.yml) and changes one thing, the text of a pull request.
// That text is data: it is read line by line, never run, never handed to a shell.
import {pathToFileURL} from 'node:url';

const SIGNATURE = /^\s*[_*]?(?:🤖\s*)?Generated (?:by|with) \[[^\]]+\]\([^)\s]*\)[_*]?\s*$/iu;
const SESSION = /^\s*<?https?:\/\/\S+\/session_[\w-]+>?\s*$/iu;
const RULE = /^\s*-{3,}\s*$/u;

/** The text without its signature: only at the very end, with the line that set it apart. Any other text comes back as it was. */
export function withoutFooter(text) {
  if (typeof text !== 'string') return '';
  const lines = text.split('\n'), blank = () => { while (lines.length && !lines.at(-1).trim()) lines.pop(); };
  let found = false;
  blank();
  while (lines.length && (SIGNATURE.test(lines.at(-1)) || SESSION.test(lines.at(-1)))) { found = true; lines.pop(); blank(); }
  if (!found) return text;
  if (lines.length && RULE.test(lines.at(-1))) lines.pop();
  blank();
  return lines.join('\n').trimEnd();
}

async function main(args) {
  const apply = args.includes('--apply'), all = args.includes('--all'), at = args.indexOf('--pr'), number = at < 0 ? null : args[at + 1];
  const {GITHUB_TOKEN: token, GITHUB_REPOSITORY: repo} = process.env;
  if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo ?? '')) throw new Error('GITHUB_TOKEN and GITHUB_REPOSITORY are needed');
  if (all === (number !== null) || (number !== null && !/^[1-9]\d{0,8}$/.test(number ?? ''))) throw new Error('use --pr <number> or --all, then --apply to write');
  const ask = async (path, init = {}) => {
    const r = await fetch(`https://api.github.com/repos/${repo}/pulls${path}`, {...init, headers: {accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, 'x-github-api-version': '2022-11-28', 'user-agent': 'pr-description'}});
    if (!r.ok) throw new Error(`${init.method ?? 'GET'} pulls${path}: ${r.status}`);
    return r.json();
  };
  const list = [];
  if (!all) list.push(await ask('/' + number));
  else for (let page = 1; ; page++) { const some = await ask(`?state=all&per_page=100&page=${page}`); list.push(...some); if (some.length < 100) break; }
  let changed = 0;
  for (const pr of list) {
    const before = pr.body ?? '', after = withoutFooter(before);
    if (after === before) continue;
    changed++;
    if (apply) await ask('/' + pr.number, {method: 'PATCH', body: JSON.stringify({body: after})});
    console.log(`#${pr.number}: ${apply ? 'cleaned' : 'would be cleaned'}`);
  }
  console.log(`${list.length} read, ${changed} ${apply ? 'cleaned' : 'to clean (nothing written)'}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1; });
