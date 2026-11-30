const DISPLAY_TIME_ZONE = "Asia/Bangkok";

const dateFormatter = new Intl.DateTimeFormat("en-US-u-ca-gregory", {
    timeZone: DISPLAY_TIME_ZONE,
    year: "numeric",
    month: "short",
    day: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-US-u-ca-gregory", {
    timeZone: DISPLAY_TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
});

const dateTimeInputFormatter = new Intl.DateTimeFormat("en-US-u-ca-gregory", {
    timeZone: DISPLAY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});

const timeFormatter = new Intl.DateTimeFormat("en-US-u-ca-gregory", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
});

type DateInput = Date | string;

function toDate(value: DateInput): Date {
    return value instanceof Date ? value : new Date(value);
}

function getPart(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
    const part = parts.find((candidate) => candidate.type === type);
    if (!part) throw new Error(`Missing ${type} date-time part`);
    return part.value;
}

export function formatDateForDisplay(value: DateInput): string {
    return dateFormatter.format(toDate(value));
}

export function formatDateTimeForDisplay(value: DateInput): string {
    return dateTimeFormatter.format(toDate(value));
}

export function getDateTimeInputParts(value: DateInput): { date: string; time: string } {
    const parts = dateTimeInputFormatter.formatToParts(toDate(value));
    const date = `${getPart(parts, "year")}-${getPart(parts, "month")}-${getPart(parts, "day")}`;
    const time = `${getPart(parts, "hour")}:${getPart(parts, "minute")}`;

    return { date, time };
}

export function combineDateTimeInTimeZone(date: string, time: string): Date {
    const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
    if (!dateMatch || !timeMatch) throw new RangeError("Invalid date or time");

    const [, year, month, day] = dateMatch;
    const [, hour, minute] = timeMatch;
    const targetTimestamp = Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
    const targetDateTime = new Date(targetTimestamp);
    if (targetDateTime.toISOString().slice(0, 16) !== `${date}T${time}`) {
        throw new RangeError("Invalid date or time");
    }

    let timestamp = targetTimestamp;
    for (let attempt = 0; attempt < 3; attempt += 1) {
        const parts = getDateTimeInputParts(new Date(timestamp));
        if (parts.date === date && parts.time === time) return new Date(timestamp);

        const actualTimestamp = Date.parse(`${parts.date}T${parts.time}:00.000Z`);
        timestamp += targetTimestamp - actualTimestamp;
    }

    const result = new Date(timestamp);
    const resultParts = getDateTimeInputParts(result);
    if (resultParts.date !== date || resultParts.time !== time) {
        throw new RangeError(`Unable to resolve ${date} ${time} in ${DISPLAY_TIME_ZONE}`);
    }

    return result;
}

export function formatTimeForDisplay(value: string): string {
    const timeMatch = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
    if (!timeMatch) throw new RangeError("Invalid time");

    const [, hour, minute] = timeMatch;
    return timeFormatter.format(new Date(Date.UTC(2000, 0, 1, Number(hour), Number(minute))));
}

export function getDateInputValue(value: DateInput): string {
    return getDateTimeInputParts(value).date;
}
