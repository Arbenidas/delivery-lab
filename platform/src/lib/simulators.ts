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

export function httpCategory(
  status: number,
): 'info' | 'success' | 'redirect' | 'client_error' | 'server_error' {
  if (status >= 200 && status < 300) return 'success';
  if (status >= 300 && status < 400) return 'redirect';
  if (status >= 400 && status < 500) return 'client_error';
  if (status >= 500 && status < 600) return 'server_error';
  return 'info';
}

export function verifyJwtExpiry(exp: number, nowSeconds: number): boolean {
  return nowSeconds < exp;
}

export function architectureTradeoffs(
  style: 'modular-monolith' | 'microservices' | 'serverless',
  comm: 'in-memory' | 'sync-http' | 'async-events',
) {
  const isDistributedSyncAntipattern = style === 'microservices' && comm === 'sync-http';
  const isSimpleAndResilient = style === 'modular-monolith' && comm === 'in-memory';
  return {
    isDistributedSyncAntipattern,
    isSimpleAndResilient,
    recommended: isSimpleAndResilient || (style === 'microservices' && comm === 'async-events'),
  };
}

export type FlutterWidgetItem = {
  id: string;
  name: string;
  fixedWidth?: number;
  flex?: number;
};

export type FlutterFlexResult = {
  totalWidth: number;
  availableWidth: number;
  overflow: number;
  isOverflowing: boolean;
  computedWidths: Record<string, number>;
};

export function flutterFlexCalculation(
  items: FlutterWidgetItem[],
  containerWidth: number,
): FlutterFlexResult {
  let fixedSum = 0;
  let totalFlex = 0;

  for (const item of items) {
    if (item.flex && item.flex > 0) {
      totalFlex += item.flex;
    } else {
      fixedSum += item.fixedWidth ?? 80;
    }
  }

  const remainingSpace = Math.max(0, containerWidth - fixedSum);
  const computedWidths: Record<string, number> = {};
  let computedTotal = 0;

  for (const item of items) {
    if (item.flex && item.flex > 0) {
      const width = totalFlex > 0 ? Math.round((remainingSpace * item.flex) / totalFlex) : 0;
      computedWidths[item.id] = width;
      computedTotal += width;
    } else {
      const width = item.fixedWidth ?? 80;
      computedWidths[item.id] = width;
      computedTotal += width;
    }
  }

  const overflow = Math.max(0, computedTotal - containerWidth);
  return {
    totalWidth: computedTotal,
    availableWidth: containerWidth,
    overflow,
    isOverflowing: overflow > 0,
    computedWidths,
  };
}
