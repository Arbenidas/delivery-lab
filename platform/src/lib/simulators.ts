export type GitNode = { id: string; parent?: string; branch: string };
export function appendCommit(nodes: GitNode[], branch: string): GitNode[] {
  const parent = [...nodes].reverse().find((node) => node.branch === branch) ?? nodes.at(-1);
  return [
    ...nodes,
    { id: `c${nodes.length + 1}`, ...(parent ? { parent: parent.id } : {}), branch },
  ];
}
export function topologicalJobs(jobs: Record<string, string[]>): string[] {
  const result: string[] = [];
  const pending = new Set(Object.keys(jobs));
  while (pending.size) {
    const next = [...pending].find((job) =>
      (jobs[job] ?? []).every((dependency) => result.includes(dependency)),
    );
    if (!next) throw new Error('El DAG contiene un ciclo.');
    result.push(next);
    pending.delete(next);
  }
  return result;
}
export function dockerCache(instructionChanged: number, layerCount: number) {
  return Array.from({ length: layerCount }, (_, index) =>
    index < instructionChanged ? 'cached' : 'rebuilt',
  );
}
export function revisionName(service: string, sequence: number) {
  return `${service}-${String(sequence).padStart(5, '0')}`;
}
export function releaseIdentity(sha: string, digest: string, revision: string, tag?: string) {
  return { sha, digest, revision, ...(tag ? { tag } : {}) };
}
