import { describe, it, expect } from 'vitest';
import { getShipmentNextAction, getShipmentMilestones } from '../lib/shipmentActions';

describe('getShipmentNextAction', () => {
  it('returns missing_farms when farmer_count is 0', () => {
    const action = getShipmentNextAction({ id: 's1', farmer_count: 0, status: 'draft' });
    expect(action.state).toBe('missing_farms');
    expect(action.href).toBe('/shipments/import?shipment=s1');
    expect(action.tone).toBe('warning');
  });

  it('blocks filing when deforestation risk exists even if compliance_score is 100', () => {
    const action = getShipmentNextAction({
      id: 's2',
      farmer_count: 5,
      compliance_score: 100,
      deforestation_risk_count: 1,
      status: 'completed',
    });
    expect(action.state).toBe('deforestation_risk');
    expect(action.milestoneStatus).toBe('blocked');
    expect(action.tone).toBe('danger');
  });

  it('flags missing geolocation before satellite screening', () => {
    const action = getShipmentNextAction({
      id: 's3',
      farmer_count: 4,
      missing_geolocation_count: 2,
      satellite_pending_count: 2,
    });
    expect(action.state).toBe('missing_geolocation');
    expect(action.label).toBe('Fix Geolocation');
  });

  it('returns satellite_failed before satellite_pending', () => {
    const action = getShipmentNextAction({
      id: 's4',
      farmer_count: 3,
      satellite_failed_count: 1,
      satellite_pending_count: 2,
    });
    expect(action.state).toBe('satellite_failed');
  });

  it('does not equate score < 100 with ready_for_dds', () => {
    const action = getShipmentNextAction({
      id: 's5',
      farmer_count: 1,
      compliance_score: 80,
      status: 'draft',
    });
    expect(action.state).toBe('evidence_incomplete');
    expect(action.reason).toContain('80%');
  });

  it('distinguishes DDS draft vs submitted vs valid reference', () => {
    const draft = getShipmentNextAction({
      id: 's6',
      farmer_count: 2,
      compliance_score: 100,
      dds_status: 'draft',
    });
    expect(draft.state).toBe('dds_draft');
    expect(draft.label).toBe('Continue DDS');

    const submitted = getShipmentNextAction({
      id: 's7',
      farmer_count: 2,
      compliance_score: 100,
      dds_status: 'Pending',
    });
    expect(submitted.state).toBe('dds_submitted');
    expect(submitted.label).toBe('Track DDS');

    const withRef = getShipmentNextAction({
      id: 's8',
      farmer_count: 2,
      compliance_score: 100,
      dds_reference_number: '26DE1234567890',
    });
    expect(withRef.state).toBe('dds_reference_available');
    expect(withRef.tone).toBe('success');
  });

  it('returns ready_for_dds when plots are verified and no DDS exists yet', () => {
    const action = getShipmentNextAction({
      id: 's9',
      farmer_count: 3,
      compliance_score: 100,
      status: 'draft',
    });
    expect(action.state).toBe('ready_for_dds');
    expect(action.label).toBe('Prepare DDS');
    expect(action.href).toBe('/dds/new?shipment_id=s9');
  });
});

describe('getShipmentMilestones', () => {
  it('marks downstream steps blocked when deforestation risk is detected', () => {
    const ms = getShipmentMilestones({
      id: 'm1',
      farmer_count: 4,
      deforestation_risk_count: 1,
    });
    expect(ms.find((m) => m.key === 'satellite')?.status).toBe('blocked');
    expect(ms.find((m) => m.key === 'evidence')?.status).toBe('blocked');
    expect(ms.find((m) => m.key === 'dds')?.status).toBe('blocked');
  });

  it('marks DDS completed only when a reference number is present', () => {
    const withoutRef = getShipmentMilestones({
      id: 'm2',
      farmer_count: 4,
      compliance_score: 100,
      dds_status: 'submitted',
    });
    expect(withoutRef.find((m) => m.key === 'dds')?.status).toBe('in_progress');
    expect(withoutRef.find((m) => m.key === 'handover')?.status).toBe('in_progress');

    const withRef = getShipmentMilestones({
      id: 'm3',
      farmer_count: 4,
      compliance_score: 100,
      dds_reference_number: 'REF-001',
    });
    expect(withRef.find((m) => m.key === 'dds')?.status).toBe('completed');
    expect(withRef.find((m) => m.key === 'handover')?.status).toBe('completed');
  });
});
