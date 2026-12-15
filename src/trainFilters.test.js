import assert from 'node:assert/strict';
import test from 'node:test';
import {
    filterTrains,
    getTrainNumber,
    getWaitingTimeDisplay
} from './trainFilters.js';

test('reads the operational train ID from common MARTA field names', () => {
    assert.equal(getTrainNumber({ TRAIN_ID: 404 }), 404);
    assert.equal(getTrainNumber({ TrainNo: '664' }), '664');
    assert.equal(getTrainNumber({ TRAIN_ID: '', EVENT_NO: 101 }), 101);
    assert.equal(getTrainNumber({ CAR_NUMBER: '601' }), '');
    assert.equal(getTrainNumber({}), '');
});

test('formats missing waiting times without crashing train-list rendering', () => {
    assert.deepEqual(getWaitingTimeDisplay(undefined), { mainTime: '—', subLabel: '' });
    assert.deepEqual(getWaitingTimeDisplay('Arriving'), { mainTime: 'ARR', subLabel: '' });
    assert.deepEqual(getWaitingTimeDisplay('Boarding'), { mainTime: 'BRD', subLabel: '' });
    assert.deepEqual(getWaitingTimeDisplay('4 min'), { mainTime: '4', subLabel: 'MIN' });
});

test('includes all trains when destinations are set to All', () => {
    const trains = [{ destination: 'Airport', train_id: '101' }, { destination: 'Midtown', train_id: '1004' }];
    assert.deepEqual(filterTrains(trains), trains);
});

test('filters by multiple selected destinations only', () => {
    const trains = [
        { destination: 'Airport', train_id: '101' },
        { destination: 'Airport', train_id: '201' },
        { destination: 'Midtown', train_id: '1004' },
        { destination: 'Midtown', train_id: 'unknown' }
    ];

    assert.deepEqual(
        filterTrains(trains, ['Airport']),
        [trains[0], trains[1]]
    );
});
