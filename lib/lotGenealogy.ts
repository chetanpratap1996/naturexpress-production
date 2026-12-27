// lib/lotGenealogy.ts — N-Tier Split/Merge Lot Genealogy DAG & Anti-Double-Counting Engine

export type LotStage =
  | 'farm_harvest'
  | 'curing_parchment'
  | 'hulled_green'
  | 'blended_export_lot'
  | 'container_shipment';

export interface LotNode {
  id: string;
  lotCode: string;
  stage: LotStage;
  farmerId?: string | null;
  plotVerified?: boolean;
  totalOutputKg: number;
  harvestSeason?: string;
  facilityName?: string;
}

export interface LotEdge {
  parentLotId: string;
  childLotId: string;
  inputRawKg: number;
  outputConvertedKg: number;
  conversionFactor: number; // e.g., 0.20 cherry->green, 0.80 parchment->green, 1.00 blend
}

export interface LotAncestryReport {
  targetLotId: string;
  originatingPlots: Array<{
    lotId: string;
    farmerId: string | null;
    plotVerified: boolean;
    effectiveSharePct: number;
    contributedKg: number;
  }>;
  contaminatedAncestors: string[];
  allAncestorsVerified: boolean;
  massBalanceValid: boolean;
  massBalanceIssues: string[];
}

/**
 * Trace backward through the Split/Merge DAG to compute exact farm-level provenance
 * and detect any unverified/deforestation-risk ancestor mixed into an export container.
 */
export function traceLotAncestry(
  nodes: LotNode[],
  edges: LotEdge[],
  targetLotId: string
): LotAncestryReport {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const incomingMap = new Map<string, LotEdge[]>();
  const outgoingMap = new Map<string, LotEdge[]>();

  for (const e of edges) {
    if (!incomingMap.has(e.childLotId)) incomingMap.set(e.childLotId, []);
    incomingMap.get(e.childLotId)!.push(e);

    if (!outgoingMap.has(e.parentLotId)) outgoingMap.set(e.parentLotId, []);
    outgoingMap.get(e.parentLotId)!.push(e);
  }

  // 1. Validate no parent lot is over-allocated across child lots (anti-double-counting)
  const massBalanceIssues: string[] = [];
  for (const node of nodes) {
    const outEdges = outgoingMap.get(node.id) ?? [];
    const totalAllocatedRaw = outEdges.reduce((s, e) => s + e.inputRawKg, 0);
    if (totalAllocatedRaw > node.totalOutputKg) {
      massBalanceIssues.push(
        `Lot ${node.lotCode} over-allocated: ${totalAllocatedRaw.toFixed(1)} kg allocated vs ${node.totalOutputKg.toFixed(1)} kg available.`
      );
    }
    for (const e of outEdges) {
      const expectedMaxOut = e.inputRawKg * Math.min(1, Math.max(0.05, e.conversionFactor));
      if (e.outputConvertedKg > expectedMaxOut) {
        massBalanceIssues.push(
          `Transformation ${node.lotCode} -> ${e.childLotId} exceeds physical yield factor (${e.outputConvertedKg} kg > ${expectedMaxOut.toFixed(1)} kg max).`
        );
      }
    }
  }

  // 2. Backward BFS from targetLotId accumulating provenance weights
  const targetNode = nodeMap.get(targetLotId);
  const targetKg = targetNode?.totalOutputKg || 1;
  const plotTotals = new Map<string, { farmerId: string | null; plotVerified: boolean; kg: number }>();
  const contaminatedAncestors: string[] = [];

  const queue: Array<{ lotId: string; weightKg: number; visited: Set<string> }> = [
    { lotId: targetLotId, weightKg: targetKg, visited: new Set([targetLotId]) },
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const node = nodeMap.get(current.lotId);
    const parents = incomingMap.get(current.lotId) ?? [];

    if (parents.length === 0) {
      // Leaf / Farm origin node — fail closed unless explicitly verified === true
      const verified = node?.plotVerified === true;
      if (!verified && node) {
        contaminatedAncestors.push(node.lotCode);
      }
      const prev = plotTotals.get(current.lotId);
      plotTotals.set(current.lotId, {
        farmerId: node?.farmerId ?? null,
        plotVerified: verified,
        kg: (prev?.kg ?? 0) + current.weightKg,
      });
      continue;
    }

    const totalChildInput = parents.reduce((s, e) => s + e.outputConvertedKg, 0) || 1;
    for (const edge of parents) {
      if (current.visited.has(edge.parentLotId)) continue; // guard against cycles
      const share = edge.outputConvertedKg / totalChildInput;
      const nextVisited = new Set(current.visited);
      nextVisited.add(edge.parentLotId);
      queue.push({
        lotId: edge.parentLotId,
        weightKg: current.weightKg * share,
        visited: nextVisited,
      });
    }
  }

  const totalOriginKg = Array.from(plotTotals.values()).reduce((s, p) => s + p.kg, 0) || 1;
  const originatingPlots = Array.from(plotTotals.entries()).map(([lotId, info]) => ({
    lotId,
    farmerId: info.farmerId,
    plotVerified: info.plotVerified,
    effectiveSharePct: Math.round((info.kg / totalOriginKg) * 10000) / 100,
    contributedKg: Math.round(info.kg * 100) / 100,
  }));

  return {
    targetLotId,
    originatingPlots,
    contaminatedAncestors: Array.from(new Set(contaminatedAncestors)),
    allAncestorsVerified: contaminatedAncestors.length === 0,
    massBalanceValid: massBalanceIssues.length === 0,
    massBalanceIssues,
  };
}
