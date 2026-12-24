/** The year a New Year promotion celebrates: next year from November on, otherwise this year. */
export function celebratedYear(now = new Date()): number {
  return now.getMonth() >= 10 ? now.getFullYear() + 1 : now.getFullYear()
}
