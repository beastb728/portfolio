// Snapshot of the GitHub account, written to public/github.json at build time.
// The page reads it for the programme guide, the commit ticker and the LeetCode count,
// then refreshes "pushed X ago" live from the API when it can.
// If GitHub can't be reached (rate limit, offline), the previous snapshot is kept.
//
// Set GITHUB_TOKEN to raise the rate limit. Run: node scripts/github.mjs

import { readFile, writeFile } from 'node:fs/promises';

const USER = 'beastb728';
const OUT = new URL('../public/github.json', import.meta.url);

// EDIT: which repos may appear on the site. Anything not listed here is never shown.
export const SHOWN = [
  'ripple',
  'FogLink',
  'EzPC',
  'chat-wrapped',
  'urban-heat-intelligence-platform',
  'freeze',
  'scroll-meter',
  'bittorrent-from-scratch',
  'medsync',
  'emergent-language',
  'AI-Hunger-Games',
  'CognitiveArena',
  'rag-debugger',
  'rag-memory',
  'cyros',
  'portfolio',
];

// Used when a repo has no description on GitHub (better: set one there, then delete it here)
const FALLBACK = {
  'emergent-language': 'Agents learn to talk: a DQN sender and receiver invent a two-symbol language',
  'AI-Hunger-Games': 'Multi-agent simulation where LLM contestants form alliances, betray each other and make stories',
  CognitiveArena: 'AGORA: four AI personalities debate a question, critique each other and synthesise one answer',
  'rag-memory': 'Local semantic search and chat over your own files, with Ollama and ChromaDB',
  'rag-debugger': 'Evaluation framework for RAG pipelines: retrieval quality, grounding and hallucination risk',
  portfolio: 'This site: a CRT work showcase with no framework',
};

const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-build' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function gh(path) {
  const r = await fetch(`https://api.github.com/${path}`, { headers, signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`${r.status} ${path}`);
  return r.json();
}

async function main() {
  const all = await gh(`users/${USER}/repos?per_page=100&sort=pushed`);
  const byName = new Map(all.map((r) => [r.name, r]));

  const repos = [];
  for (const name of SHOWN) {
    const r = byName.get(name);
    if (!r || r.private) continue;
    let lastCommit = null;
    try {
      const [c] = await gh(`repos/${USER}/${name}/commits?per_page=1`);
      if (c) lastCommit = { message: c.commit.message.split('\n')[0], date: c.commit.author.date };
    } catch {}
    repos.push({
      name: r.name,
      description: r.description || FALLBACK[name] || '',
      language: r.language || '',
      stars: r.stargazers_count,
      pushed_at: r.pushed_at,
      homepage: r.homepage || '',
      url: r.html_url,
      lastCommit,
    });
  }

  // LeetCode solutions are synced to a repo, one folder per problem
  let leetcodeSolved = null;
  try {
    const items = await gh(`repos/${USER}/leetcode/contents`);
    leetcodeSolved = items.filter((i) => i.type === 'dir' && /^\d{4}-/.test(i.name)).length;
  } catch {}

  const data = { user: USER, generated: new Date().toISOString(), leetcodeSolved, repos };
  await writeFile(OUT, JSON.stringify(data, null, 2) + '\n');
  console.log(`github.json: ${repos.length} repos, leetcode ${leetcodeSolved}`);
}

main().catch(async (e) => {
  let kept = false;
  try {
    await readFile(OUT);
    kept = true;
  } catch {}
  console.warn(`github.json not refreshed (${e.message}); ${kept ? 'keeping the previous snapshot' : 'no snapshot yet'}`);
});
