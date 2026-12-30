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

  // 1. Validate mass balance, non-positive weights, over-allocation, and ghost tonnage
  const massBalanceIssues: string[] = [];
  for (const node of nodes) {
    if (!Number.isFinite(node.totalOutputKg) || node.totalOutputKg < 0) {
      massBalanceIssues.push(`Lot ${node.lotCode} has invalid negative/non-finite output weight (${node.totalOutputKg}).`);
    }
    const outEdges = outgoingMap.get(node.id) ?? [];
    const totalAllocatedRaw = outEdges.reduce((s, e) => s + (Number.isFinite(e.inputRawKg) ? e.inputRawKg : 0), 0);
    if (totalAllocatedRaw > node.totalOutputKg + 0.01) {
      massBalanceIssues.push(
        `Lot ${node.lotCode} over-allocated: ${totalAllocatedRaw.toFixed(1)} kg allocated vs ${node.totalOutputKg.toFixed(1)} kg available.`
      );
    }
    for (const e of outEdges) {
      if (!Number.isFinite(e.inputRawKg) || e.inputRawKg <= 0 || !Number.isFinite(e.outputConvertedKg) || e.outputConvertedKg <= 0) {
        massBalanceIssues.push(
          `Transformation ${node.lotCode} -> ${e.childLotId} has non-positive or invalid weight (in: ${e.inputRawKg}, out: ${e.outputConvertedKg}).`
        );
        continue;
      }
      const expectedMaxOut = e.inputRawKg * Math.min(1, Math.max(0.05, e.conversionFactor));
      if (e.outputConvertedKg > expectedMaxOut + 0.01) {
        massBalanceIssues.push(
          `Transformation ${node.lotCode} -> ${e.childLotId} exceeds physical yield factor (${e.outputConvertedKg} kg > ${expectedMaxOut.toFixed(1)} kg max).`
        );
      }
    }
    // Check child lot does not declare more output weight than sum of its incoming edges (anti-ghost-tonnage)
    const inEdges = incomingMap.get(node.id) ?? [];
    if (inEdges.length > 0) {
      const totalIncomingConverted = inEdges.reduce((s, e) => s + (Number.isFinite(e.outputConvertedKg) ? e.outputConvertedKg : 0), 0);
      if (node.totalOutputKg > totalIncomingConverted + 0.01) {
        massBalanceIssues.push(
          `Lot ${node.lotCode} claims ${node.totalOutputKg.toFixed(1)} kg output, exceeding incoming verified inputs (${totalIncomingConverted.toFixed(1)} kg).`
        );
      }
    }
  }

  // 2. Fail closed if targetLotId does not exist
  const targetNode = nodeMap.get(targetLotId);
  if (!targetNode) {
    massBalanceIssues.push(`Target lot "${targetLotId}" was not found in the lot genealogy graph.`);
    return {
      targetLotId,
      originatingPlots: [],
      contaminatedAncestors: [targetLotId],
      allAncestorsVerified: false,
      massBalanceValid: false,
      massBalanceIssues,
    };
  }

  // 3. Backward BFS from targetLotId accumulating provenance weights
  const targetKg = targetNode.totalOutputKg > 0 ? targetNode.totalOutputKg : 1;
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
      if (!verified) {
        contaminatedAncestors.push(node?.lotCode || current.lotId);
      }
      const prev = plotTotals.get(current.lotId);
      plotTotals.set(current.lotId, {
        farmerId: node?.farmerId ?? null,
        plotVerified: verified,
        kg: (prev?.kg ?? 0) + current.weightKg,
      });
      continue;
    }

    const totalChildInput = parents.reduce((s, e) => s + Math.max(0, e.outputConvertedKg), 0) || 1;
    for (const edge of parents) {
      if (current.visited.has(edge.parentLotId)) {
        massBalanceIssues.push(`Cycle detected in lot genealogy involving "${edge.parentLotId}" -> "${current.lotId}".`);
        continue;
      }
      const share = Math.max(0, edge.outputConvertedKg) / totalChildInput;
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
