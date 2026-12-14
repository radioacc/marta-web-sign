import assert from 'node:assert/strict';
import test from 'node:test';
import { CAR_MODELS, filterTrains, getCarModel } from './trainFilters.js';

test('maps each four-digit train number series to its car model', () => {
    assert.deepEqual(
        CAR_MODELS.map(model => getCarModel(String(model.minTrainNumber))),
        ['CQ310', 'CQ311', 'CQ312', 'CQ400']
    );
    assert.equal(getCarModel('unknown'), null);
});

test('includes all trains when both filter groups are set to All', () => {
    const trains = [{ destination: 'Airport', train_id: '1001' }, { destination: 'Midtown', train_id: '4001' }];
    assert.deepEqual(filterTrains(trains), trains);
});

test('combines multiple destination and model selections', () => {
    const trains = [
        { destination: 'Airport', train_id: '1001' },
        { destination: 'Airport', train_id: '2001' },
        { destination: 'Midtown', train_id: '4001' },
        { destination: 'Midtown', train_id: 'unknown' }
    ];

    assert.deepEqual(
        filterTrains(trains, ['Airport', 'Midtown'], ['CQ310', 'CQ400']),
        [trains[0], trains[2]]
    );
});
