// Fictional spending before the October 2026 demo. Each month has its own
// seed so the same transactions and IDs are reproduced on every device.
const occasions = {
  '2025-07': ['Beach weekend', 28400],
  '2025-10': ['Festival tickets', 23500],
  '2025-12': ['Holiday travel', 39500],
  '2026-03': ['Weekend getaway', 41200],
  '2026-05': ['Birthday gift', 6500],
  '2026-06': ['New headphones', 24900],
  '2026-08': ['Summer road trip', 52800],
};

export function sampleHistory() {
  const transactions = [];
  for (let offset = 0; offset < 15; offset++) {
    const lastDay = new Date(Date.UTC(2025, 7 + offset, 0));
    const month = lastDay.toISOString().slice(0, 7);
    const days = lastDay.getUTCDate();
    let seed = lastDay.getTime() / 86400000;
    function between(min, max) {
      seed = seed * 16807 % 2147483647;
      return min + Math.floor((max - min + 1) * seed / 2147483647);
    }
    let index = 0;
    function charge(day, categoryId, merchant, amountCents) {
      const date = `${month}-${String(day).padStart(2, '0')}`;
      transactions.push({id: `demo-${month}-${++index}`, merchant, categoryId, amountCents, date, note: ''});
    }

    charge(1, 'home', 'Rent', 165000);
    charge(12, 'home', 'Internet & utilities', between(9200, 14000));
    charge(6, 'subscriptions', 'Netflix', 1699);
    charge(8, 'subscriptions', 'iCloud & apps', 1200);
    charge(14, 'subscriptions', 'Adobe', 2499);
    charge(19, 'subscriptions', 'Fitness membership', 3303);
    charge(23, 'subscriptions', 'Spotify', 1299);

    for (let day = 1; day <= days; day++) {
      if (day % 5 === 2) {
        charge(day, 'groceries', day % 2 ? 'Trader Joe’s' : 'Whole Foods Market', between(6200, 12800));
      }
      if (day % 7 === 2) {
        charge(day, 'transport', day % 2 ? 'Shell' : 'Metro card', between(2700, 5400));
      }
      if (between(1, 5) === 1) charge(day, 'dining', 'Blue Bottle Coffee', between(450, 995));
      if (between(1, 4) === 1) {
        const dinner = between(0, 1);
        charge(day, 'dining', dinner ? 'Dinner with friends' : 'Sweetgreen', dinner ? between(3500, 9100) : between(1450, 2350));
      }
    }
    charge(between(4, 9), 'lifestyle', 'Everlane', between(7200, 18900));
    charge(between(10, 14), 'lifestyle', 'Bookshop', between(1600, 5600));
    charge(between(15, 20), 'lifestyle', 'Pottery workshop', between(4900, 8400));
    charge(between(21, days), 'lifestyle', 'Concert tickets', between(7300, 16500));
    charge(between(5, days), 'groceries', 'Farmers market', between(2550, 6650));
    charge(between(6, days), 'transport', 'Uber', between(1650, 4699));
    if (occasions[month]) charge(between(8, 26), 'lifestyle', ...occasions[month]);
  }
  return transactions.sort((a, b) => a.date.localeCompare(b.date));
}
