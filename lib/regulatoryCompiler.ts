// lib/regulatoryCompiler.ts — "One Truth, Any Regulation" Multi-Framework Compiler

export type CompilerTarget = 'eudr_dds' | 'eu_dpp_jsonld' | 'cbam_scope3_carbon' | 'csddd_human_rights';

export interface SupplyChainTruthInput {
  referenceNumber: string;
  tracesReferenceNumber?: string | null;
  exporterName: string;
  exporterCountry: string;
  exporterEori?: string | null;
  buyerName: string;
  buyerCountry: string;
  productType: string;
  hsCode: string;
  netMassKg: number;
  auditSealHash?: string | null;
  farmers: Array<{
    farmer_name?: string | null;
    village?: string | null;
    district?: string | null;
    state?: string | null;
    land_area_hectares?: number | null;
    satellite_status?: string | null;
    ndvi_current?: number | null;
    survey_number?: string | null;
  }>;
}

/**
 * Compile verified supply-chain truth into EU Digital Product Passport (JSON-LD),
 * Scope 3 / CBAM Land-Use Carbon Ledger, or CSDDD Provenance Trail.
 */
export function compileRegulationPayload(target: CompilerTarget, input: SupplyChainTruthInput) {
  const totalAreaHa = input.farmers.reduce((s, f) => s + Number(f.land_area_hectares || 0), 0);
  const allDeforestationFree =
    input.farmers.length > 0 && input.farmers.every((f) => f.satellite_status === 'compliant');

  if (target === 'eu_dpp_jsonld') {
    return {
      '@context': ['https://schema.org', 'https://w3id.org/dpp/v1'],
      '@type': 'DigitalProductPassport',
      passportId: input.referenceNumber,
      tracesReference: input.tracesReferenceNumber ?? null,
      product: {
        name: input.productType,
        hsCode: input.hsCode,
        netWeightKg: input.netMassKg,
      },
      origin: {
        country: input.exporterCountry,
        operator: input.exporterName,
        eori: input.exporterEori ?? null,
        plotCount: input.farmers.length,
        totalHectares: Math.round(totalAreaHa * 100) / 100,
      },
      sustainabilityClaims: {
        eudrDeforestationFree: allDeforestationFree,
        cutoffDate: '2020-12-31',
        verificationMethod: 'Copernicus Sentinel-2 L2A + Sentinel-1 SAR',
      },
      cryptographicSeal: {
        algorithm: 'SHA-256',
        digest: input.auditSealHash ?? null,
        retentionYears: 5,
      },
    };
  }

  if (target === 'cbam_scope3_carbon') {
    // Estimate agroforestry biomass & zero land-use-change emissions (tCO2e)
    const lucEmissionsTco2e = allDeforestationFree ? 0 : Math.round(totalAreaHa * 185 * 100) / 100;
    const avgNdvi =
      input.farmers.reduce((s, f) => s + Number(f.ndvi_current ?? 0.55), 0) /
      Math.max(1, input.farmers.length);
    const annualSequestrationTco2e = Math.round(totalAreaHa * (avgNdvi * 6.5) * 100) / 100;
    const intensityPerKg =
      input.netMassKg > 0 ? Math.round((lucEmissionsTco2e / input.netMassKg) * 10000) / 10000 : 0;

    return {
      standard: 'GHG Protocol Land Sector & Removals / EU CBAM Reference',
      shipmentRef: input.referenceNumber,
      hsCode: input.hsCode,
      netMassKg: input.netMassKg,
      landUseChangeEmissionsTco2e: lucEmissionsTco2e,
      estimatedShadeCanopySequestrationTco2eYr: annualSequestrationTco2e,
      lucEmissionIntensityTco2ePerKg: intensityPerKg,
      verifiedZeroDeforestation: allDeforestationFree,
    };
  }

  if (target === 'csddd_human_rights') {
    const landTenureVerifiedCount = input.farmers.filter((f) => Boolean(f.survey_number)).length;
    return {
      standard: 'EU CSDDD (Directive 2024/1760) Upstream Provenance',
      shipmentRef: input.referenceNumber,
      tier1Operator: input.exporterName,
      downstreamBuyer: `${input.buyerName} (${input.buyerCountry})`,
      smallholderCount: input.farmers.length,
      landTenureDocumentedCount: landTenureVerifiedCount,
      landTenureCoveragePct:
        input.farmers.length > 0
          ? Math.round((landTenureVerifiedCount / input.farmers.length) * 100)
          : 0,
      deforestationRiskMitigated: allDeforestationFree,
      auditHash: input.auditSealHash ?? null,
    };
  }

  return {
    standard: 'Regulation (EU) 2023/1115 (EUDR)',
    referenceNumber: input.referenceNumber,
    tracesReferenceNumber: input.tracesReferenceNumber ?? null,
    deforestationFree: allDeforestationFree,
    plotCount: input.farmers.length,
  };
}
