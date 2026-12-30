/**
 * lib/legalityQuestionnaire.ts
 * EUDR Article 2(40) Producer Legality Self-Assessment Questionnaire + FLEGT check.
 * Covers all 8 statutory legality domains under Regulation (EU) 2023/1115.
 */

export type LegalityAnswer = 'yes' | 'no' | 'pending';

export interface LegalityQuestion {
  id:
    | 'land_use_rights'
    | 'environmental_protection'
    | 'forest_rules'
    | 'third_party_fpic'
    | 'labour_rights'
    | 'human_rights'
    | 'tax_anti_corruption'
    | 'trade_customs';
  articleRef: string;
  label: string;
  prompt: string;
  required: boolean;
}

export const EUDR_LEGALITY_QUESTIONS: LegalityQuestion[] = [
  {
    id: 'land_use_rights',
    articleRef: 'Art. 2(40)(a)',
    label: 'Land-Use & Tenure Rights',
    prompt: 'Valid land ownership, RTC/Pahani, 7/12 extract, lease deed, or customary tenure proof is on file.',
    required: true,
  },
  {
    id: 'environmental_protection',
    articleRef: 'Art. 2(40)(b)',
    label: 'Environmental Protection',
    prompt: 'Plot complies with applicable national/state environmental protection laws and buffer rules.',
    required: true,
  },
  {
    id: 'forest_rules',
    articleRef: 'Art. 2(40)(c)',
    label: 'Forest-Related Rules',
    prompt: 'No illegal clearing or unauthorized felling under forest management/biodiversity statutes.',
    required: true,
  },
  {
    id: 'third_party_fpic',
    articleRef: 'Art. 2(40)(d)',
    label: 'Third-Party & Indigenous Rights (FPIC)',
    prompt: 'Respects applicable local community / indigenous land-tenure and free, prior & informed consent rules.',
    required: true,
  },
  {
    id: 'labour_rights',
    articleRef: 'Art. 2(40)(e)',
    label: 'Labour Rights',
    prompt: 'Farm follows local wage, safety, and no-forced/child-labour laws.',
    required: true,
  },
  {
    id: 'human_rights',
    articleRef: 'Art. 2(40)(f)',
    label: 'Human Rights',
    prompt: 'Operations respect internationally recognized human rights protected under national law.',
    required: true,
  },
  {
    id: 'tax_anti_corruption',
    articleRef: 'Art. 2(40)(g)',
    label: 'Tax, Anti-Corruption & Commercial Law',
    prompt: 'Transactions comply with applicable tax, anti-corruption, and commercial documentation rules.',
    required: true,
  },
  {
    id: 'trade_customs',
    articleRef: 'Art. 2(40)(h)',
    label: 'Trade & Customs Regulations',
    prompt: 'Goods comply with applicable export permits, phytosanitary, and customs declarations.',
    required: true,
  },
];

export type LegalityResponses = Partial<Record<LegalityQuestion['id'], LegalityAnswer>>;

export interface LegalityEvaluation {
  scorePct: number;
  answeredCount: number;
  totalCount: number;
  status: 'complete_low_risk' | 'flagged_gap' | 'incomplete';
  flegtCovered: boolean;
  failedDomains: string[];
  summary: string;
}

export function evaluateLegalityQuestionnaire(
  responses: LegalityResponses,
  options?: { isTimberOrWood?: boolean; flegtLicenseNumber?: string | null }
): LegalityEvaluation {
  const flegtClean = String(options?.flegtLicenseNumber || '').trim();
  const flegtCovered = Boolean(options?.isTimberOrWood && flegtClean.length >= 4);

  const totalCount = EUDR_LEGALITY_QUESTIONS.length;
  let yesCount = 0;
  let answeredCount = 0;
  const failedDomains: string[] = [];

  for (const q of EUDR_LEGALITY_QUESTIONS) {
    const ans = responses[q.id];
    if (ans === 'yes' || ans === 'no' || ans === 'pending') {
      answeredCount++;
    }
    if (ans === 'yes') {
      yesCount++;
    } else if (ans === 'no') {
      failedDomains.push(q.label);
    }
  }

  const scorePct = Math.round((yesCount / totalCount) * 100);

  if (failedDomains.length > 0) {
    return {
      scorePct,
      answeredCount,
      totalCount,
      status: 'flagged_gap',
      flegtCovered,
      failedDomains,
      summary: `Legality gap flagged in: ${failedDomains.join(', ')}. Resolve before DDS filing.`,
    };
  }

  if (flegtCovered) {
    return {
      scorePct: Math.max(scorePct, 100),
      answeredCount,
      totalCount,
      status: 'complete_low_risk',
      flegtCovered: true,
      failedDomains: [],
      summary: `FLEGT license (${flegtClean}) recorded — satisfies Art. 10(3) timber legality verification.`,
    };
  }

  if (yesCount === totalCount) {
    return {
      scorePct: 100,
      answeredCount,
      totalCount,
      status: 'complete_low_risk',
      flegtCovered: false,
      failedDomains: [],
      summary: 'All 8 EUDR Article 2(40) legality domains confirmed.',
    };
  }

  return {
    scorePct,
    answeredCount,
    totalCount,
    status: 'incomplete',
    flegtCovered: false,
    failedDomains: [],
    summary: `${yesCount}/${totalCount} legality checks confirmed — complete remaining items for audit readiness.`,
  };
}
