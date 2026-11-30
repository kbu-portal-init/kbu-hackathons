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

type DateInput = Date | string;

function toDate(value: DateInput): Date {
    return value instanceof Date ? value : new Date(value);
}

export function formatDateForDisplay(value: DateInput): string {
    return dateFormatter.format(toDate(value));
}

export function formatDateTimeForDisplay(value: DateInput): string {
    return dateTimeFormatter.format(toDate(value));
}
