// Everything you are likely to change lives here. The games are in games.json.
export const config = {
  // Lights on the top bar, a few snowflakes and the cat's Santa hat. Set to false after the holidays.
  christmas: true,
  discord: 'https://discord.gg/48gGrFK3YE',
  youtube: 'https://www.youtube.com/channel/UCzMISdSXFr2z4Z-Uvv5NnNQ',
  // Our SellAuth shop. `eur` is only what the site shows (the shop decides what is charged), so change it here as well when
  // you change a price there. `product` and `variant` are the ids from dash.sellauth.com/products.
  shop: 'https://courage-labs-llc.mysellauth.com',
  shopId: 278227,
  // true: the plan buttons open the SellAuth checkout. false: they open our Discord. Keep it false until the shop's two
  // products say what they really are (script access), not an e-book.
  checkout: true,
  plans: [
    {
      id: 'monthly', name: 'Monthly', eur: 10, period: 'per month', product: 973018, variant: 1928918, about: '30 days of access', popular: false,
      points: ['Every game script', 'All updates while your key is active', 'Discord support'],
    },
    {
      id: 'lifetime', name: 'Lifetime', eur: 18, period: 'one payment', product: 973029, variant: 1928939, about: 'No recurring payments', popular: true,
      points: ['Every game script', 'Every future game and update', 'Discord support', 'Never pay again'],
    },
  ],
  // [question, answer], on the home page and at /faq.
  faq: [
    ['What is Courage?', 'A script hub for Roblox. You run one script, it sees which game you are in and opens the menu for that game. The Games page shows every menu exactly as it looks in game.'],
    ['How do I get my key after paying?', 'It is on your order page, and a link to that page is sent to the email you typed at checkout. Then join our Discord and redeem the key with the bot there.'],
    ['What is the difference between the plans?', 'Only the time. Monthly works for 30 days from the day you buy it, Lifetime does not run out. Both open every supported game.'],
    ['Which executor do I need?', 'Any one that is marked as updated on our Executors page, which follows their status live. We use Potassium ourselves.'],
    ['Can I get banned?', 'Yes, that is possible. Scripts are against the rules of Roblox, and no script is undetectable forever. Use an account you can afford to lose.'],
    ['Can I get a refund?', 'No, all purchases are final. If something does not work, open a ticket in our Discord and we will help you.'],
  ],
  // Executors tagged 'We use this' on the executors page.
  recommended: ['Potassium'],
  // Shown on the pricing page once set. Leave empty to hide it.
  loadstring: '',
}
