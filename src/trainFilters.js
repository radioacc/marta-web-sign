export const CAR_MODELS = [
    { name: "CQ310", trainNumberRanges: [[101, 200]] },
    { name: "CQ311", trainNumberRanges: [[201, 320]] },
    { name: "CQ312", trainNumberRanges: [[601, 664], [667, 702]] },
    { name: "CQ400", trainNumberRanges: [[1000, 1999]] }
];

export const getCarModel = (trainId) => {
    const trainNumber = Number.parseInt(String(trainId || "").match(/\d+/)?.[0], 10);
    if (Number.isNaN(trainNumber)) return null;
    return CAR_MODELS.find(model => model.trainNumberRanges.some(([min, max]) => (
        trainNumber >= min && trainNumber <= max
    )))?.name || null;
};

export const filterTrains = (trains, destinations = [], carModels = []) => trains.filter(train => (
    (destinations.length === 0 || destinations.includes(train.destination)) &&
    (carModels.length === 0 || carModels.includes(getCarModel(train.train_id)))
));
