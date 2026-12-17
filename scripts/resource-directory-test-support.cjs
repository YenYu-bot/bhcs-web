const assert = require('node:assert/strict');

// The headline spans all subjects; compare it with the category totals rather
// than pinning an unrelated resource count in each subject's integration test.
function assertResourceDirectoryTotal(resources) {
  const nav = resources.match(/<nav class="res-nav"[^>]*>([\s\S]*?)<\/nav>/);
  assert(nav, 'resource category navigation exists');
  const entries = [...nav[1].matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)];
  assert(entries.length > 0, 'resource category links exist');
  const total = entries.reduce((sum, [, entry]) => {
    const count = entry.match(/<span>(\d+)<\/span>/);
    assert(count, 'each resource category shows a count');
    return sum + Number(count[1]);
  }, 0);
  const headline = resources.match(/目前共 (\d+) 項/);
  assert(headline, 'resource headline shows a count');
  assert.equal(Number(headline[1]), total, 'resource headline agrees with all category counts');
}

module.exports = assertResourceDirectoryTotal;
