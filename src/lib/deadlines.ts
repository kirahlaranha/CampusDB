const formatter = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Kolkata",
});

export function istDate(date = new Date()) {
  return formatter.format(date);
}

export function activeDeadlines() {
  return `deadline.is.null,deadline.gte.${istDate()}T00:00:00+05:30`;
}

export function isExpired(deadline: string | null) {
  return !!deadline && istDate(new Date(deadline)) < istDate();
}
