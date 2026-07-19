/*
 * Viral Pulse Repairs — business logic.
 *
 * These functions contain the DOM-independent logic used by index.html.
 * They are written in a UMD style so they can run in the browser (attached to
 * `window.VPRLogic`) and be imported in a Node/Vitest environment for unit
 * testing.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.VPRLogic = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Maps a dropdown "type" to the corresponding array key on appData.
    var DROPDOWN_KEYS = {
        device: 'devices',
        make: 'makes',
        service: 'services'
    };

    /**
     * Generate a repair-ticket id of the form "VP-XXXX" (1000-9999).
     * `rng` is injectable so the output can be made deterministic in tests.
     */
    function generateTicketId(rng) {
        var random = typeof rng === 'function' ? rng : Math.random;
        return 'VP-' + Math.floor(1000 + random() * 9000);
    }

    /**
     * Build a ticket object from submitted form fields.
     * `fields` is a plain object: { name, make, model, service }.
     */
    function createTicket(fields, rng) {
        var f = fields || {};
        return {
            id: generateTicketId(rng),
            customer: f.name,
            device: (f.make || '') + ' ' + (f.model || ''),
            issue: f.service,
            status: 'Received'
        };
    }

    /**
     * Add a pricing tier to `pricing` when both name and price are provided.
     * Mutates `pricing`. Returns true when a tier was added.
     */
    function addPricingTier(pricing, name, price) {
        if (!name || !price) return false;
        pricing.push({
            name: name,
            price: price,
            desc: 'Custom tier',
            features: ['Custom features'],
            featured: false
        });
        return true;
    }

    /** Remove the pricing tier at `index`. Mutates `pricing`. */
    function deletePricingTier(pricing, index) {
        pricing.splice(index, 1);
        return pricing;
    }

    /**
     * Add a value to one of the dropdown arrays (devices/makes/services).
     * Mutates `appData`. Returns true when the value was added.
     */
    function addDropdownItem(appData, type, val) {
        var key = DROPDOWN_KEYS[type];
        if (!key || !val) return false;
        appData[key].push(val);
        return true;
    }

    /** Remove the dropdown item at `index` for the given type. Mutates `appData`. */
    function deleteDropdownItem(appData, type, index) {
        var key = DROPDOWN_KEYS[type];
        if (!key) return false;
        appData[key].splice(index, 1);
        return true;
    }

    /** Return a new tickets array with the ticket matching `id` removed. */
    function deleteTicket(tickets, id) {
        return tickets.filter(function (t) {
            return t.id !== id;
        });
    }

    /**
     * Produce parts-search results for a query string.
     * Returns an empty array for a blank query.
     */
    function searchParts(query) {
        if (!query) return [];
        return [
            { name: query + ' - OEM Battery', price: '$49.99', link: '#' },
            { name: query + ' - Replacement Screen', price: '$89.99', link: '#' },
            { name: query + ' - SSD Upgrade Kit', price: '$129.99', link: '#' }
        ];
    }

    /** Compute the next slide index, wrapping around in both directions. */
    function nextSlideIndex(current, dir, length) {
        if (!length) return 0;
        return (current + dir + length) % length;
    }

    return {
        DROPDOWN_KEYS: DROPDOWN_KEYS,
        generateTicketId: generateTicketId,
        createTicket: createTicket,
        addPricingTier: addPricingTier,
        deletePricingTier: deletePricingTier,
        addDropdownItem: addDropdownItem,
        deleteDropdownItem: deleteDropdownItem,
        deleteTicket: deleteTicket,
        searchParts: searchParts,
        nextSlideIndex: nextSlideIndex
    };
});
