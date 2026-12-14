import assert from 'node:assert/strict';
import test from 'node:test';
import { getCarModel } from '../../src/trainFilters.js';
import { onRequest } from './arrivals.js';

const setupRequest = (t, fetchResponse) => {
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
    globalThis.fetch = fetchResponse;

    return onRequest({
        request: new globalThis.Request('https://marta.local/api/arrivals?station=DORAVILLE'),
        env: { MARTA_API_KEY: 'test-key' },
        waitUntil: promise => promise
    });
};

test('arrival API normalizes train fields and matches station names case-insensitively', async (t) => {
    const response = await setupRequest(t, async () => new globalThis.Response(JSON.stringify({
        Trains: [{
            STATION: 'DORAVILLE STATION',
            DESTINATION: 'GOLD NORTHBOUND TO AIRPORT',
            LINE: 'GOLD',
            DIRECTION: 'N',
            TrainNumber: 101,
            WAITING_TIME: '4 min',
            WAITING_SECONDS: '240'
        }]
    })));
    const [train] = await response.json();

    assert.equal(response.status, 200);
    assert.equal(train.station, 'DORAVILLE');
    assert.equal(train.destination, 'Airport');
    assert.equal(train.train_id, 101);
    assert.equal(getCarModel(train), 'CQ310');
});

test('arrival API accepts lowercase feed wrapper and field names', async (t) => {
    const response = await setupRequest(t, async () => new globalThis.Response(JSON.stringify({
        trains: [{
            stationName: 'Doraville',
            destination: 'Airport',
            line: 'GOLD',
            direction: 'N',
            trainNo: '101',
            waitingTime: '4 min',
            waitingSeconds: '240'
        }]
    })));
    const [train] = await response.json();

    assert.equal(response.status, 200);
    assert.equal(train.train_id, '101');
    assert.equal(train.waiting_time, '4 min');
});

test('arrival API returns an error response instead of reporting upstream failures as no trains', async (t) => {
    const response = await setupRequest(t, async () => new globalThis.Response('upstream unavailable', {
        status: 503
    }));

    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), { error: 'Unable to retrieve train arrivals.' });
});
