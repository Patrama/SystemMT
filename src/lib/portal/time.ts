/** Client clock sent with attendance. The sheet stores GMT+7 itself and ignores these. */
export function clientStamp(now = new Date()): { date: string; time: string } {
  const day = String(now.getDate()).padStart(2, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return {
    date: `${day} / ${month}`,
    time: now.toLocaleTimeString("en-GB"),
  };
}
