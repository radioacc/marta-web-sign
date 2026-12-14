import assert from 'node:assert/strict';
import test from 'node:test';
import {
    CAR_MODELS,
    filterTrains,
    getCarModel,
    getTrainNumber,
    getWaitingTimeDisplay
} from './trainFilters.js';

test('maps train number ranges and the CQ312 gap to their car models', () => {
    assert.deepEqual(CAR_MODELS.map(model => model.name), ['CQ310', 'CQ311', 'CQ312', 'CQ400']);
    assert.equal(getCarModel('101'), 'CQ310');
    assert.equal(getCarModel('200'), 'CQ310');
    assert.equal(getCarModel('201'), 'CQ311');
    assert.equal(getCarModel('320'), 'CQ311');
    assert.equal(getCarModel('601'), 'CQ312');
    assert.equal(getCarModel('664'), 'CQ312');
    assert.equal(getCarModel('665'), null);
    assert.equal(getCarModel('666'), null);
    assert.equal(getCarModel('667'), 'CQ312');
    assert.equal(getCarModel('702'), 'CQ312');
    assert.equal(getCarModel('1004'), 'CQ400');
    assert.equal(getCarModel('1999'), 'CQ400');
    assert.equal(getCarModel('100'), null);
    assert.equal(getCarModel('321'), null);
    assert.equal(getCarModel('600'), null);
    assert.equal(getCarModel('703'), null);
    assert.equal(getCarModel('unknown'), null);
});

test('reads the train number from common MARTA API field names', () => {
    assert.equal(getTrainNumber({ TRAIN_NUMBER: 201 }), 201);
    assert.equal(getTrainNumber({ TrainNo: '664' }), '664');
    assert.equal(getTrainNumber({ train_id: 1004 }), 1004);
    assert.equal(getTrainNumber({ TRAIN_ID: '', EVENT_NO: 101 }), 101);
    assert.equal(getCarModel({ car_number: '601' }), 'CQ312');
    assert.equal(getTrainNumber({}), '');
});

test('formats missing waiting times without crashing train-list rendering', () => {
    assert.deepEqual(getWaitingTimeDisplay(undefined), { mainTime: '—', subLabel: '' });
    assert.deepEqual(getWaitingTimeDisplay('Arriving'), { mainTime: 'ARR', subLabel: '' });
    assert.deepEqual(getWaitingTimeDisplay('Boarding'), { mainTime: 'BRD', subLabel: '' });
    assert.deepEqual(getWaitingTimeDisplay('4 min'), { mainTime: '4', subLabel: 'MIN' });
});

test('includes all trains when both filter groups are set to All', () => {
    const trains = [{ destination: 'Airport', train_id: '101' }, { destination: 'Midtown', train_id: '1004' }];
    assert.deepEqual(filterTrains(trains), trains);
});

test('combines multiple destination and model selections', () => {
    const trains = [
        { destination: 'Airport', train_id: '101' },
        { destination: 'Airport', train_id: '201' },
        { destination: 'Midtown', train_id: '1004' },
        { destination: 'Midtown', train_id: 'unknown' }
    ];

    assert.deepEqual(
        filterTrains(trains, ['Airport', 'Midtown'], ['CQ310', 'CQ400']),
        [trains[0], trains[2]]
    );
});
