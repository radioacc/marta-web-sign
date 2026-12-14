export const CAR_MODELS = [
    { name: "CQ310", trainNumberRanges: [[101, 200]] },
    { name: "CQ311", trainNumberRanges: [[201, 320]] },
    { name: "CQ312", trainNumberRanges: [[601, 664], [667, 702]] },
    { name: "CQ400", trainNumberRanges: [[1000, 1999]] }
];

const TRAIN_NUMBER_FIELDS = new Set([
    "TRAIN_NUMBER", "TRAIN_NUM", "TRAIN_NO", "TRAIN_ID", "TRAINID", "TRAINNUM", "TRAINNO",
    "CAR_NUMBER", "CAR_NO", "CARNUMBER", "CARNO", "RUN", "TRAIN", "EVENT_NO", "EVENTNO"
].map(field => field.replace(/[^A-Z0-9]/g, "")));

export const getTrainNumber = (train) => {
    if (train == null) return "";
    if (typeof train !== "object") return train;

    const entries = Object.entries(train).map(([key, value]) => [
        key.toUpperCase().replace(/[^A-Z0-9]/g, ""),
        value
    ]);

    for (const field of TRAIN_NUMBER_FIELDS) {
        const entry = entries.find(([key, value]) => (
            key === field && value != null && String(value).trim() !== ""
        ));
        if (entry) return entry[1];
    }

    return "";
};

export const getCarModel = (train) => {
    const trainNumber = Number.parseInt(String(getTrainNumber(train)).match(/\d+/)?.[0], 10);
    if (Number.isNaN(trainNumber)) return null;
    return CAR_MODELS.find(model => model.trainNumberRanges.some(([min, max]) => (
        trainNumber >= min && trainNumber <= max
    )))?.name || null;
};

export const getWaitingTimeDisplay = (waitingTime) => {
    const value = String(waitingTime ?? '').trim();
    if (value === 'Arriving') return { mainTime: 'ARR', subLabel: '' };
    if (value === 'Boarding') return { mainTime: 'BRD', subLabel: '' };
    if (!value) return { mainTime: '—', subLabel: '' };
    return { mainTime: value.replace(/\s+min$/i, ''), subLabel: 'MIN' };
};

export const filterTrains = (trains, destinations = [], carModels = []) => trains.filter(train => (
    (destinations.length === 0 || destinations.includes(train.destination)) &&
    (carModels.length === 0 || carModels.includes(getCarModel(train)))
));
