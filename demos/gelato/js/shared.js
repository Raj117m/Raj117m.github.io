/* Used by both the shop app and the bill page. */
const SHOP_INFO = { name: 'Your Gelato Shop', phone: '+91 98000 00000' };
/* flavour codes used inside bill links: 1 = first name here, 2 = second ... never reorder, only add */
const FLAVOUR_CODES = ['Brown Vanilla', 'Dark Chocolate Sea Salt', 'Mulberry', 'Orange Sorbet'];
const QUOTES = [
  'Life is uncertain. Eat the second scoop first.', 'You cannot buy happiness, but you just bought gelato. Close enough.', 'Some people chase dreams. You chased dessert. Respect.',
  'Calories eaten with joy do not count. (We made that up.)', 'May your day be as smooth as our churn.', 'You looked at that menu like it was a love letter.',
  'Warning: you are now 40% more charming.', 'Somewhere a diet is crying. Let it.', 'Adulting is hard. Gelato is not.', 'You are the cherry on our day.',
  'Keep calm and lick before it drips.', 'Today you chose wisely. Tomorrow, choose a bigger cup.', 'Brain freeze is just happiness arriving too fast.',
  'A balanced diet is one scoop in each hand.', 'Your taste buds just sent us a thank-you card.', 'Stress cannot survive a mouthful of this.',
  'Legend says gelato lovers text back faster.', 'We churned it slowly. You finished it quickly. Perfect.', 'You + gelato: a love story with no plot holes.',
  'The sun is jealous of how cool you are right now.', 'Money well spent. Ask your spoon.', 'If found smiling for no reason, blame us.',
  'Sharing is caring. Not sharing is also fine.', 'Come back soon. Your scoop misses you already.',
];
const SIGNOFFS = ['Stay sweet 🍦', 'Scoop you later 👋', 'With extra love 💖', 'Melt responsibly 😄', 'See you at the counter 🍨', 'Yours, slowly churned 🤎', 'Sprinkles for you ✨'];
/* 24 quotes x 7 sign-offs: 168 invoices before a pair repeats */
const quoteFor = n => `"${QUOTES[(n - 1) % QUOTES.length]}"\n${SIGNOFFS[(n - 1) % SIGNOFFS.length]}`;
