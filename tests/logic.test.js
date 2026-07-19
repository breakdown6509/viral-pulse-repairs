import { describe, it, expect, beforeEach } from 'vitest';
import VPRLogic from '../js/logic.js';

describe('generateTicketId', () => {
  it('formats the id as VP-XXXX', () => {
    expect(VPRLogic.generateTicketId(() => 0)).toBe('VP-1000');
  });

  it('uses the injected rng for the numeric portion', () => {
    expect(VPRLogic.generateTicketId(() => 0.5)).toBe('VP-' + Math.floor(1000 + 0.5 * 9000));
  });

  it('stays within the 1000-9999 range across the rng domain', () => {
    const values = [0, 0.25, 0.5, 0.75, 0.999999];
    for (const v of values) {
      const num = Number(VPRLogic.generateTicketId(() => v).slice(3));
      expect(num).toBeGreaterThanOrEqual(1000);
      expect(num).toBeLessThanOrEqual(9999);
    }
  });

  it('falls back to Math.random when no rng is provided', () => {
    expect(VPRLogic.generateTicketId()).toMatch(/^VP-\d{4}$/);
  });
});

describe('createTicket', () => {
  it('maps form fields onto a ticket with status Received', () => {
    const ticket = VPRLogic.createTicket(
      { name: 'Alex Carter', make: 'Dell', model: 'XPS 15', service: 'Battery Replacement' },
      () => 0
    );
    expect(ticket).toEqual({
      id: 'VP-1000',
      customer: 'Alex Carter',
      device: 'Dell XPS 15',
      issue: 'Battery Replacement',
      status: 'Received'
    });
  });

  it('handles missing make/model without producing "undefined"', () => {
    const ticket = VPRLogic.createTicket({ name: 'Sam' }, () => 0);
    expect(ticket.device).toBe(' ');
    expect(ticket.customer).toBe('Sam');
  });

  it('tolerates an entirely empty payload', () => {
    const ticket = VPRLogic.createTicket(undefined, () => 0);
    expect(ticket.device).toBe(' ');
    expect(ticket.status).toBe('Received');
  });
});

describe('addPricingTier', () => {
  let pricing;
  beforeEach(() => {
    pricing = [];
  });

  it('adds a tier when both name and price are provided', () => {
    expect(VPRLogic.addPricingTier(pricing, 'Pulse Pro', '$299')).toBe(true);
    expect(pricing).toHaveLength(1);
    expect(pricing[0]).toEqual({
      name: 'Pulse Pro',
      price: '$299',
      desc: 'Custom tier',
      features: ['Custom features'],
      featured: false
    });
  });

  it('does nothing when the name is missing', () => {
    expect(VPRLogic.addPricingTier(pricing, '', '$299')).toBe(false);
    expect(pricing).toHaveLength(0);
  });

  it('does nothing when the price is missing', () => {
    expect(VPRLogic.addPricingTier(pricing, 'Pulse Pro', '')).toBe(false);
    expect(pricing).toHaveLength(0);
  });
});

describe('deletePricingTier', () => {
  it('removes the tier at the given index', () => {
    const pricing = [{ name: 'A' }, { name: 'B' }, { name: 'C' }];
    VPRLogic.deletePricingTier(pricing, 1);
    expect(pricing.map((p) => p.name)).toEqual(['A', 'C']);
  });
});

describe('addDropdownItem', () => {
  let appData;
  beforeEach(() => {
    appData = { devices: [], makes: [], services: [] };
  });

  it('appends to the correct array for each type', () => {
    expect(VPRLogic.addDropdownItem(appData, 'device', 'Phone')).toBe(true);
    expect(VPRLogic.addDropdownItem(appData, 'make', 'Acer')).toBe(true);
    expect(VPRLogic.addDropdownItem(appData, 'service', 'Cleaning')).toBe(true);
    expect(appData.devices).toEqual(['Phone']);
    expect(appData.makes).toEqual(['Acer']);
    expect(appData.services).toEqual(['Cleaning']);
  });

  it('ignores empty values', () => {
    expect(VPRLogic.addDropdownItem(appData, 'device', '')).toBe(false);
    expect(appData.devices).toHaveLength(0);
  });

  it('ignores unknown types', () => {
    expect(VPRLogic.addDropdownItem(appData, 'color', 'Red')).toBe(false);
    expect(appData.devices).toHaveLength(0);
  });
});

describe('deleteDropdownItem', () => {
  let appData;
  beforeEach(() => {
    appData = { devices: ['Laptop', 'Desktop'], makes: ['Dell'], services: ['OS Install'] };
  });

  it('removes the item at the given index for a type', () => {
    expect(VPRLogic.deleteDropdownItem(appData, 'device', 0)).toBe(true);
    expect(appData.devices).toEqual(['Desktop']);
  });

  it('returns false for an unknown type and leaves data untouched', () => {
    expect(VPRLogic.deleteDropdownItem(appData, 'color', 0)).toBe(false);
    expect(appData.devices).toEqual(['Laptop', 'Desktop']);
  });
});

describe('deleteTicket', () => {
  const tickets = [{ id: 'VP-1' }, { id: 'VP-2' }, { id: 'VP-3' }];

  it('returns a new array without the matching ticket', () => {
    const result = VPRLogic.deleteTicket(tickets, 'VP-2');
    expect(result.map((t) => t.id)).toEqual(['VP-1', 'VP-3']);
  });

  it('does not mutate the original array', () => {
    VPRLogic.deleteTicket(tickets, 'VP-2');
    expect(tickets).toHaveLength(3);
  });

  it('returns an equivalent list when the id is not found', () => {
    expect(VPRLogic.deleteTicket(tickets, 'VP-999').map((t) => t.id)).toEqual([
      'VP-1',
      'VP-2',
      'VP-3'
    ]);
  });
});

describe('searchParts', () => {
  it('returns an empty array for a blank query', () => {
    expect(VPRLogic.searchParts('')).toEqual([]);
    expect(VPRLogic.searchParts(undefined)).toEqual([]);
  });

  it('returns three results embedding the query text', () => {
    const results = VPRLogic.searchParts('Dell XPS');
    expect(results).toHaveLength(3);
    expect(results.map((r) => r.name)).toEqual([
      'Dell XPS - OEM Battery',
      'Dell XPS - Replacement Screen',
      'Dell XPS - SSD Upgrade Kit'
    ]);
    expect(results.every((r) => r.link === '#')).toBe(true);
  });
});

describe('nextSlideIndex', () => {
  it('advances forward', () => {
    expect(VPRLogic.nextSlideIndex(0, 1, 4)).toBe(1);
  });

  it('wraps from the last slide back to the first', () => {
    expect(VPRLogic.nextSlideIndex(3, 1, 4)).toBe(0);
  });

  it('wraps from the first slide to the last when moving backward', () => {
    expect(VPRLogic.nextSlideIndex(0, -1, 4)).toBe(3);
  });

  it('returns 0 for an empty slide set', () => {
    expect(VPRLogic.nextSlideIndex(0, 1, 0)).toBe(0);
  });
});
