import assert from 'node:assert/strict';
import test from 'node:test';
import { getTrainNumber } from '../../src/trainFilters.js';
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
    const response = await setupRequest(t, async (url) => {
        assert.equal(
            url.toString(),
            'https://developerservices.itsmarta.com/mcsmrail/itsmarta/railrealtimearrivals/developerservices/traindata?apiKey=test-key'
        );
        return new globalThis.Response(JSON.stringify({
            Trains: [{
                STATION: 'DORAVILLE STATION',
                DESTINATION: 'GOLD NORTHBOUND TO AIRPORT',
                LINE: 'GOLD',
                DIRECTION: 'N',
                TRAIN_ID: 304,
                WAITING_TIME: '4 min',
                WAITING_SECONDS: '240'
            }]
        }));
    });
    const [train] = await response.json();

    assert.equal(response.status, 200);
    assert.equal(train.station, 'DORAVILLE');
    assert.equal(train.destination, 'Airport');
    assert.equal(train.train_id, 304);
    assert.equal(getTrainNumber(train), 304);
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

test('arrival API parses MARTA XML records with namespaced fields', async (t) => {
    const response = await setupRequest(t, async () => new globalThis.Response(`
        <tns1:CXAPISchemaElementArray>
          <tns13:CXAPISchemaElement>
            <tns13:DESTINATION>Airport &amp; Downtown</tns13:DESTINATION>
            <tns13:DIRECTION>S</tns13:DIRECTION>
            <tns13:LINE>RED</tns13:LINE>
            <tns13:STATION>DORAVILLE STATION</tns13:STATION>
            <tns13:TRAIN_ID>404</tns13:TRAIN_ID>
            <tns13:WAITING_SECONDS>12</tns13:WAITING_SECONDS>
            <tns13:WAITING_TIME>Arriving</tns13:WAITING_TIME>
          </tns13:CXAPISchemaElement>
        </tns1:CXAPISchemaElementArray>
    `, { headers: { 'Content-Type': 'application/xml' } }));
    const [train] = await response.json();

    assert.equal(response.status, 200);
    assert.equal(train.station, 'DORAVILLE');
    assert.equal(train.destination, 'Airport & Downtown');
    assert.equal(train.train_id, '404');
    assert.equal(train.waiting_time, 'Arriving');
});

test('arrival API returns an error response instead of reporting upstream failures as no trains', async (t) => {
    const response = await setupRequest(t, async () => new globalThis.Response('upstream unavailable', {
        status: 503
    }));

    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), {
        code: 'UPSTREAM_HTTP_ERROR',
        error: 'MARTA arrivals service returned HTTP 503.'
    });
});

test('arrival API identifies upstream connection errors', async (t) => {
    const disconnected = await setupRequest(t, async () => {
        throw new TypeError('fetch failed');
    });
    assert.equal(disconnected.status, 502);
    assert.deepEqual(await disconnected.json(), {
        code: 'UPSTREAM_CONNECTION_FAILED',
        error: 'Could not connect to MARTA arrivals service.'
    });
});

test('arrival API identifies an invalid upstream response', async (t) => {
    const invalidJson = await setupRequest(t, async () => new globalThis.Response('not json'));
    assert.equal(invalidJson.status, 502);
    assert.deepEqual(await invalidJson.json(), {
        code: 'UPSTREAM_INVALID_RESPONSE',
        error: 'MARTA arrivals service returned an invalid response.'
    });
});

test('arrival API identifies unrecognized feed formats', async (t) => {
    const invalidFormat = await setupRequest(t, async () => new globalThis.Response(JSON.stringify({
        unexpected: []
    })));
    assert.equal(invalidFormat.status, 502);
    assert.deepEqual(await invalidFormat.json(), {
        code: 'UPSTREAM_INVALID_FORMAT',
        error: 'MARTA arrivals service returned an unrecognized response.'
    });
});
