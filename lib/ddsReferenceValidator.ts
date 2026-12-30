/**
 * lib/ddsReferenceValidator.ts
 * Zero-cost inbound EU TRACES NT DDS Reference & Verification Number checker.
 * Helps EU importers and downstream operators screen upstream supplier DDS references
 * BEFORE accepting a shipment or referencing them in a downstream DDS.
 */

export interface InboundDdsValidationResult {
  validFormat: boolean;
  referenceNumber: string;
  verificationNumber: string;
  inferredYear: number | null;
  inferredCountry: string | null;
  issues: string[];
  notes: string[];
}

// Official TRACES NT DDS reference pattern: e.g. 26DE0001234567, 25NL9988776655
const TRACES_REF_PATTERN = /^(\d{2})([A-Z]{2}|XI)[A-Z0-9]{6,18}$/;
// Verification numbers are alphanumeric codes typically 6–16 chars
const VERIFICATION_PATTERN = /^[A-Z0-9-]{6,20}$/;

export function validateInboundDdsReference(input: {
  referenceNumber: string | null | undefined;
  verificationNumber?: string | null | undefined;
}): InboundDdsValidationResult {
  const referenceNumber = String(input.referenceNumber || '').trim().toUpperCase().replace(/\s+/g, '');
  const verificationNumber = String(input.verificationNumber || '').trim().toUpperCase().replace(/\s+/g, '');
  const issues: string[] = [];
  const notes: string[] = [];

  if (!referenceNumber) {
    issues.push('TRACES NT DDS Reference Number is required (e.g. 26DE1234567890).');
  }

  let inferredYear: number | null = null;
  let inferredCountry: string | null = null;

  if (referenceNumber) {
    const match = referenceNumber.match(TRACES_REF_PATTERN);
    if (!match) {
      issues.push(
        `Reference "${referenceNumber}" does not match expected EU TRACES NT format (2-digit year + 2-letter EU country code + 6–18 alphanumeric characters, e.g. 26DE0001234567).`
      );
    } else {
      inferredYear = 2000 + Number(match[1]);
      inferredCountry = match[2];
      notes.push(`Detected filing year ${inferredYear} and submitting Member State code ${inferredCountry}.`);
      const currentYear = new Date().getUTCFullYear();
      if (inferredYear < 2024 || inferredYear > currentYear + 1) {
        issues.push(`Filing year ${inferredYear} looks unusual — double-check reference number.`);
      }
    }
  }

  if (!verificationNumber) {
    notes.push('No Verification Number provided — downstream operators need it to validate status inside EU TRACES NT.');
  } else if (!VERIFICATION_PATTERN.test(verificationNumber)) {
    issues.push(`Verification number "${verificationNumber}" should be 6–20 alphanumeric characters.`);
  } else {
    notes.push('Verification number format looks valid for TRACES NT downstream reference chaining.');
  }

  return {
    validFormat: issues.length === 0,
    referenceNumber,
    verificationNumber,
    inferredYear,
    inferredCountry,
    issues,
    notes,
  };
}
