import assert from 'node:assert/strict';
import test from 'node:test';
import { getCarModel } from '../../src/trainFilters.js';
import { onRequest } from './arrivals.js';

test('arrival API preserves alternate upstream train-number fields for model matching', async (t) => {
    const originalFetch = globalThis.fetch;
    const originalCaches = globalThis.caches;

    t.after(() => {
        globalThis.fetch = originalFetch;
        globalThis.caches = originalCaches;
    });

    globalThis.caches = {
        default: {
            match: async () => null,
            put: async () => {}
        }
    };
    globalThis.fetch = async () => new globalThis.Response(JSON.stringify({
        Trains: [{
            STATION: 'DORAVILLE',
            DESTINATION: 'GOLD NORTHBOUND TO AIRPORT',
            LINE: 'GOLD',
            DIRECTION: 'N',
            TrainNumber: 101,
            WAITING_TIME: '4 min',
            WAITING_SECONDS: '240'
        }]
    }));

    const response = await onRequest({
        request: new globalThis.Request('https://marta.local/api/arrivals?station=DORAVILLE'),
        env: { MARTA_API_KEY: 'test-key' },
        waitUntil: promise => promise
    });
    const [train] = await response.json();

    assert.equal(train.train_id, 101);
    assert.equal(getCarModel(train), 'CQ310');
});
