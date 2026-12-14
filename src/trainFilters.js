export const CAR_MODELS = [
    { name: "CQ310", minTrainNumber: 1000, maxTrainNumber: 1999 },
    { name: "CQ311", minTrainNumber: 2000, maxTrainNumber: 2999 },
    { name: "CQ312", minTrainNumber: 3000, maxTrainNumber: 3999 },
    { name: "CQ400", minTrainNumber: 4000, maxTrainNumber: 4999 }
];

export const getCarModel = (trainId) => {
    const trainNumber = Number.parseInt(String(trainId || "").match(/\d+/)?.[0], 10);
    if (Number.isNaN(trainNumber)) return null;
    return CAR_MODELS.find(model => (
        trainNumber >= model.minTrainNumber && trainNumber <= model.maxTrainNumber
    ))?.name || null;
};

export const filterTrains = (trains, destinations = [], carModels = []) => trains.filter(train => (
    (destinations.length === 0 || destinations.includes(train.destination)) &&
    (carModels.length === 0 || carModels.includes(getCarModel(train.train_id)))
));
