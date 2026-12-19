// All data here is made up for the demo.
window.SEED = {
  brand: 'Saffron House',
  modules: [
    { id: 'open',  name: 'Opening',  icon: '☀', tint: '#E39B2D' },
    { id: 'serve', name: 'Service',  icon: '◐', tint: '#1E4D3A' },
    { id: 'clean', name: 'Hygiene',  icon: '✦', tint: '#3E7C8C' },
    { id: 'bill',  name: 'Billing',  icon: '₹', tint: '#8A5A3B' },
    { id: 'close', name: 'Closing',  icon: '☾', tint: '#4B3F72' }
  ],
  lessons: [
    { id: 'l1', mod: 'open', title: 'Safety walk before switching on', mins: 4,
      steps: ['Smell for gas before touching any switch', 'Open windows and switch on the exhaust', 'Check the fire extinguisher needle is in the green', 'Switch on mains, then fridges, then lights'],
      quiz: { q: 'You smell gas when you open the door. What first?', a: ['Light the stove to check', 'Switch nothing on, open windows, call the manager', 'Switch on the exhaust fan'], c: 1 } },
    { id: 'l2', mod: 'open', title: 'Setting the dining room', mins: 5,
      steps: ['Wipe every table and chair with sanitiser', 'Set cutlery, napkins and a clean menu', 'Fill water jugs and glasses tray', 'Lights and music on 15 minutes before opening'],
      quiz: { q: 'When do lights and music go on?', a: ['When the first guest walks in', '15 minutes before opening', 'After lunch rush'], c: 1 } },
    { id: 'l3', mod: 'serve', title: 'Greeting and seating', mins: 3,
      steps: ['Greet every guest within 30 seconds', 'Ask how many, walk them to the table', 'Offer water and hand the menu', 'Say today\'s special, come back in 3 minutes'],
      quiz: { q: 'How soon should a new guest be greeted?', a: ['Within 30 seconds', 'Within 5 minutes', 'Once they sit down'], c: 0 } },
    { id: 'l4', mod: 'serve', title: 'Taking an order right', mins: 4,
      steps: ['Ask about allergies and spice level', 'Write the table number on the KOT', 'Read the order back to the guest', 'Send the KOT to the kitchen at once and tell the wait time'],
      quiz: { q: 'A guest says "no peanuts". What do you do?', a: ['Remember it', 'Write ALLERGY on the KOT and tell the chef', 'Suggest a different dish'], c: 1 } },
    { id: 'l5', mod: 'serve', title: 'When a guest complains', mins: 3,
      steps: ['Listen to the end, do not argue', 'Say sorry and offer to fix or replace', 'Tell the manager straight away', 'Write it in the complaint book'],
      quiz: { q: 'A guest says the dal is cold. First reply?', a: ['"It was hot when it left"', '"Sorry, I\'ll bring a fresh hot one now"', '"Please ask the manager"'], c: 1 } },
    { id: 'l6', mod: 'clean', title: 'Handwashing, every time', mins: 2,
      steps: ['Soap for 20 seconds, between fingers too', 'After the toilet, raw meat, cash or the phone', 'Dry with a paper towel, not the apron'],
      quiz: { q: 'How long should you scrub with soap?', a: ['5 seconds', '20 seconds', 'Until the water is warm'], c: 1 } },
    { id: 'l7', mod: 'clean', title: 'Fridge and storage', mins: 4,
      steps: ['Raw food on the bottom shelf, cooked on top', 'Label every box with the date', 'Oldest stock used first (FIFO)', 'Fridge 0 to 5 °C, freezer −18 °C'],
      quiz: { q: 'Where does raw chicken go in the fridge?', a: ['Top shelf', 'Bottom shelf', 'Next to the curd'], c: 1 } },
    { id: 'l8', mod: 'bill', title: 'Making the bill', mins: 3,
      steps: ['Match the bill with the KOT', 'Ask for the guest\'s mobile for coins', 'Enter the bill number in the Counter screen', 'Give the printed bill and thank them by name'],
      quiz: { q: 'Before printing, the bill must match…', a: ['The menu card', 'The KOT', 'Yesterday\'s bill'], c: 1 } },
    { id: 'l9', mod: 'bill', title: 'Coins at the counter', mins: 3,
      steps: ['One bill number earns coins once', 'One offer per bill, never two', 'Coins are never given as cash', 'Tag and review coins only after you see it on the guest\'s phone'],
      quiz: { q: 'A guest asks for ₹100 cash for their coins.', a: ['Give it from the drawer', 'Politely say coins are for offers only', 'Give half'], c: 1 } },
    { id: 'l10', mod: 'close', title: 'Closing the kitchen', mins: 5,
      steps: ['Cool, cover and label leftovers', 'Close gas at the main valve', 'Scrub burners and the tandoor area', 'Empty and wash all bins'],
      quiz: { q: 'Last thing for gas at night?', a: ['Turn knobs off only', 'Close the main valve', 'Leave the pilot on'], c: 1 } },
    { id: 'l11', mod: 'close', title: 'Cash and lock-up', mins: 4,
      steps: ['Count cash and match it with the system', 'Write any difference in the cash book', 'Switch off lights, keep the night light on', 'Lock both doors and send the manager a photo'],
      quiz: { q: 'Cash is ₹200 short. What now?', a: ['Ignore it', 'Write it in the cash book and tell the manager', 'Add your own money'], c: 1 } }
  ],
  staff: [
    { id: 's1', name: 'Ravi', role: 'Captain' },
    { id: 's2', name: 'Pooja', role: 'Server' },
    { id: 's3', name: 'Imran', role: 'Cook' },
    { id: 's4', name: 'Sunita', role: 'Cashier' },
    { id: 's5', name: 'Arjun', role: 'New joiner' }
  ],
  // lessons each staff member has already finished (fake)
  done: { s1: ['l1','l2','l3','l4','l5','l6','l7','l8','l9','l10'], s2: ['l1','l2','l3','l4','l6'], s3: ['l1','l6','l7','l10'], s4: ['l1','l2','l6','l8','l9','l11'], s5: [] },
  customers: [
    { id: 'c1', name: 'Priya Mehta', mobile: '90000 11001', coins: 340, life: 940 },
    { id: 'c2', name: 'Rahul Shah', mobile: '90000 11002', coins: 120, life: 380 },
    { id: 'c3', name: 'Ananya Rao', mobile: '90000 11003', coins: 610, life: 2240 },
    { id: 'c4', name: 'Kabir Singh', mobile: '90000 11004', coins: 45, life: 45 },
    { id: 'c5', name: 'Meera Iyer', mobile: '90000 11005', coins: 210, life: 610 }
  ],
  // coins: 5 per ₹100 of the bill
  earnRate: 5,
  effort: [
    { id: 'story',  name: 'Story tag',       desc: 'Tagged us in an Instagram story',            coins: 15, effort: 1 },
    { id: 'greview', name: 'Quick review',    desc: 'Google review: stars and one line',          coins: 25, effort: 2 },
    { id: 'post',   name: 'Post or reel',    desc: 'A post or reel with us tagged',              coins: 40, effort: 3 },
    { id: 'long',   name: 'Detailed review', desc: 'Review with a photo and 40+ words',          coins: 60, effort: 4 }
  ],
  levels: [
    { name: 'Guest',  at: 0,    perk: 'Coins on every bill' },
    { name: 'Silver', at: 300,  perk: 'Welcome drink on every visit' },
    { name: 'Gold',   at: 800,  perk: 'Priority table on weekends' },
    { name: 'Family', at: 2000, perk: 'Name on the Family wall + chef\'s table invite' }
  ],
  offers: [
    { id: 'o1', name: 'Free masala chaas', coins: 60,  kind: 'item' },
    { id: 'o2', name: 'Free dessert',      coins: 120, kind: 'item' },
    { id: 'o3', name: '₹150 off the bill', coins: 180, kind: 'off', rs: 150, min: 800 },
    { id: 'o4', name: 'Free starter',      coins: 250, kind: 'item' },
    { id: 'o5', name: '15% off the bill',  coins: 400, kind: 'pct', pct: 15 }
  ],
  capPct: 20
};
