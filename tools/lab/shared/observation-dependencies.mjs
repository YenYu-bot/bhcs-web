// Each prerequisite must be a distinct, reachable target of the same task.
// Invalid authoring must stop the activity rather than silently waive evidence.
export function validateObservationDependencies(step, targets, observation) {
  const ids = new Set(targets), visiting = new Set(), visited = new Set();
  if (ids.size !== targets.length) throw new Error('Duplicate evidence target: ' + step);
  function visit(id) {
    if (visiting.has(id)) throw new Error('Cyclic evidence prerequisites: ' + step + ':' + id);
    if (visited.has(id)) return;
    visiting.add(id);
    const q = observation(step, id);
    for (const dep of q?.requires || []) {
      if (!ids.has(dep) || dep === id) throw new Error('Invalid evidence prerequisite: ' + step + ':' + id + ' → ' + dep);
      visit(dep);
    }
    visiting.delete(id); visited.add(id);
  }
  for (const id of ids) visit(id);
}
