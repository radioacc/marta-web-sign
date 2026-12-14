import { getTrainNumber } from '../../src/trainFilters.js';

const normalizeFieldName = (field) => field.toUpperCase().replace(/[^A-Z0-9]/g, '');

const getFieldValue = (record, ...fields) => {
    if (!record || typeof record !== 'object') return undefined;
    const fieldNames = new Set(fields.map(normalizeFieldName));

    return Object.entries(record).find(([key, value]) => (
        fieldNames.has(normalizeFieldName(key)) &&
        value != null &&
        String(value).trim() !== ''
    ))?.[1];
};

const errorResponse = (code, error, status = 502) => new Response(JSON.stringify({
    code,
    error
}), {
    status,
    headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store"
    }
});

export async function onRequest(context) {
    const { request, env } = context;
    const { searchParams } = new URL(request.url);
    const station = searchParams.get('station') || 'MIDTOWN';
    const apiKey = env.MARTA_API_KEY;

    if (!apiKey) return errorResponse('MARTA_API_KEY_MISSING', 'MARTA API key is not configured.', 500);

    // 1. Setup Cloudflare's Native Edge Cache
    const cacheUrl = new URL(request.url);
    const cacheKey = new Request(cacheUrl.toString(), request);
    const cache = caches.default;
    
    // 2. Check if we already have fresh data saved from the last 15 seconds
    let response = await cache.match(cacheKey);
    if (response) {
        return response; // RETURN INSTANTLY!
    }

    const url = new URL('https://developerservices.itsmarta.com:18096/itsmarta/railrealtimearrivals/developerservices/traindata');
    url.searchParams.set('apiKey', apiKey);

    let failureCode = 'UPSTREAM_CONNECTION_FAILED';
    let failureMessage = 'Could not connect to MARTA arrivals service.';
    try {
        // 3. If no cache, suffer the wait and fetch from MARTA
        const martaResp = await fetch(url);
        if (!martaResp.ok) {
            failureCode = 'UPSTREAM_HTTP_ERROR';
            failureMessage = `MARTA arrivals service returned HTTP ${martaResp.status}.`;
            throw new Error(failureMessage);
        }

        failureCode = 'UPSTREAM_INVALID_JSON';
        failureMessage = 'MARTA arrivals service returned invalid JSON.';
        const data = await martaResp.json();
        failureCode = 'UPSTREAM_INVALID_FORMAT';
        failureMessage = 'MARTA arrivals service returned an unrecognized response.';
        const feedTrains = Array.isArray(data)
            ? data
            : getFieldValue(data, 'Trains');
        const trains = Array.isArray(feedTrains)
            ? feedTrains
            : getFieldValue(data, 'Station', 'StationName')
                ? [data]
                : null;

        if (!trains) throw new Error('MARTA API returned an unexpected arrivals format');

        failureCode = 'ARRIVALS_PROCESSING_FAILED';
        failureMessage = 'Could not process MARTA arrivals.';
        const target = station.toUpperCase().replace(/\s+STATION$/, '').trim();
        const results = [];

        const cleanDest = (text) => {
            if (!text) return "";
            let d = String(text).toUpperCase().replace(" STATION", "");
            const prefixes = ["RED NORTHBOUND TO ", "RED SOUTHBOUND TO ", "GOLD NORTHBOUND TO ", "GOLD SOUTHBOUND TO ", "BLUE EASTBOUND TO ", "BLUE WESTBOUND TO ", "GREEN EASTBOUND TO ", "GREEN WESTBOUND TO "];
            prefixes.forEach(p => d = d.replace(p, ""));
            return d.toLowerCase().split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
        };

        trains.forEach(t => {
            if (!t) return;
            const stationValue = getFieldValue(t, 'Station', 'StationName');
            const tStation = String(stationValue || '').toUpperCase().replace(/\s+STATION$/, '').trim();
            if (tStation.includes(target)) {
                results.push({
                    station: tStation,
                    destination: cleanDest(getFieldValue(t, 'Destination')),
                    line: getFieldValue(t, 'Line'),
                    direction: getFieldValue(t, 'Direction'),
                    train_id: getTrainNumber(t),
                    waiting_time: getFieldValue(t, 'WaitingTime'),
                    waiting_seconds: getFieldValue(t, 'WaitingSeconds') || "9999",
                    status: 'Realtime'
                });
            }
        });

        results.sort((a, b) => (
            (Number.parseInt(a.waiting_seconds, 10) || 0) -
            (Number.parseInt(b.waiting_seconds, 10) || 0)
        ));

        // 4. Create the response and tell Cloudflare to cache it for 15 seconds
        response = new Response(JSON.stringify(results), {
            headers: { 
                "Content-Type": "application/json",
                "Cache-Control": "s-maxage=15" // Magic line that saves it on Cloudflare's servers
            }
        });

        // 5. Store it in the cache in the background
        context.waitUntil(cache.put(cacheKey, response.clone()));
        
        return response;

    } catch (error) {
        console.error('MARTA arrivals request failed', { code: failureCode, error });
        return errorResponse(failureCode, failureMessage);
    }
}