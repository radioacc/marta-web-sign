const TRAIN_NUMBER_FIELDS = new Set([
    "TRAIN_NUMBER", "TRAIN_NUM", "TRAIN_NO", "TRAIN_ID", "TRAINID", "TRAINNUM", "TRAINNO",
    "RUN", "TRAIN", "EVENT_NO", "EVENTNO"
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

export const getWaitingTimeDisplay = (waitingTime) => {
    const value = String(waitingTime ?? '').trim();
    if (value === 'Arriving') return { mainTime: 'ARR', subLabel: '' };
    if (value === 'Boarding') return { mainTime: 'BRD', subLabel: '' };
    if (!value) return { mainTime: '—', subLabel: '' };
    return { mainTime: value.replace(/\s+min$/i, ''), subLabel: 'MIN' };
};

export const filterTrains = (trains, destinations = []) => trains.filter(train => (
    destinations.length === 0 || destinations.includes(train.destination)
));
