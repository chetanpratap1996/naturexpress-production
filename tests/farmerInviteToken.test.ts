import { describe, it, expect } from 'vitest';
import { createFarmerInviteToken, verifyFarmerInviteToken } from '../lib/farmerInviteToken';

const TEST_SECRET = 'nx-test-farmer-invite-secret-key-2026';

describe('farmerInviteToken — HMAC-signed public Voice + GPS link security', () => {
  it('signs and verifies a valid shipment-scoped token', () => {
    const token = createFarmerInviteToken(
      {
        shipmentId: 'ship-123',
        userId: 'user-456',
        shipmentName: 'Coorg Arabica Lot #4',
        productType: 'Arabica Coffee',
        ttlSeconds: 3600,
      },
      TEST_SECRET
    );
    const verified = verifyFarmerInviteToken(token, TEST_SECRET);
    expect(verified.valid).toBe(true);
    if (verified.valid) {
      expect(verified.payload.shipmentId).toBe('ship-123');
      expect(verified.payload.userId).toBe('user-456');
      expect(verified.payload.shipmentName).toBe('Coorg Arabica Lot #4');
    }
  });

  it('rejects tampered payloads and wrong secrets', () => {
    const token = createFarmerInviteToken(
      { shipmentId: 'ship-123', userId: 'user-456' },
      TEST_SECRET
    );
    expect(verifyFarmerInviteToken(token, 'wrong-secret').valid).toBe(false);

    const [payloadB64, sig] = token.split('.');
    const forgedPayload = Buffer.from(
      JSON.stringify({ shipmentId: 'ship-999', userId: 'user-456', exp: 9999999999 })
    ).toString('base64url');
    expect(verifyFarmerInviteToken(`${forgedPayload}.${sig}`, TEST_SECRET).valid).toBe(false);
    expect(verifyFarmerInviteToken(`${payloadB64}.bad`, TEST_SECRET).valid).toBe(false);
  });

  it('rejects malformed or missing tokens cleanly', () => {
    expect(verifyFarmerInviteToken(null, TEST_SECRET).valid).toBe(false);
    expect(verifyFarmerInviteToken('', TEST_SECRET).valid).toBe(false);
    expect(verifyFarmerInviteToken('not-a-valid-token', TEST_SECRET).valid).toBe(false);
  });
});
