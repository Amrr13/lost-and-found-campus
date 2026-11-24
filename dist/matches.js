const examples = [
  { found: 'wallet', lost: 'lost-wallet', score: 94, lostTitle: 'Lost Black Wallet', foundTitle: 'Found Leather Wallet', summary: 'Similar black leather and stitching. The wallet was found near the Main Cafeteria.' },
  { found: 'airpods', lost: 'lost-airpods', score: 87, lostTitle: 'White AirPods Case', foundTitle: 'Found AirPods Pro', summary: 'The case shape matches your photo and the finder reported it near CS Lab 02.' },
];
const common = new Set(['lost', 'found', 'missing', 'item', 'black', 'white', 'blue', 'gray', 'grey', 'green', 'red', 'small', 'large', 'campus', 'case', 'near', 'with']);
const words = (title) => new Set(title.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)?.filter(word => !common.has(word)) || []);

export function smartMatches(state) {
  const user = state.user?.email?.toLowerCase();
  const mine = (item) => item.authorEmail?.toLowerCase() === user && Boolean(user) || item.own && state.user?.id === '223101258';
  const open = state.items.filter(item => !state.completed[item.id]);
  const lost = open.filter(item => item.status === 'lost' && mine(item));
  const found = open.filter(item => item.status === 'found' && !mine(item) && !state.dismissed.includes(item.id));
  const suggestions = [];
  for (const candidate of found) {
    let best = examples.find(example => example.found === candidate.id && lost.some(item => item.id === example.lost));
    const candidateWords = words(candidate.title);
    for (const report of lost) {
      if (best?.lost === report.id) continue;
      const matches = [...words(report.title)].filter(word => candidateWords.has(word));
      const linked = candidate.matchItemId === report.id;
      if (!linked && (!matches.length || candidate.category !== report.category)) continue;
      const sameBuilding = candidate.building === report.building;
      const score = linked ? 97 : Math.min(96, 69 + matches.length * 8 + (sameBuilding ? 9 : 0));
      if (!best || score > best.score) best = {
        found: candidate.id, lost: report.id, lostTitle: report.title, foundTitle: candidate.title, score,
        summary: linked ? `A finder linked their report to your lost post at ${candidate.building}.` : `The item names and categories are similar${sameBuilding ? ', and both reports are from ' : '. The found item was reported at '}${candidate.building}.`,
      };
    }
    if (best) suggestions.push(best);
  }
  return suggestions.sort((first, second) => second.score - first.score);
}
