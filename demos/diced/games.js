/* Diced game list. Edit this file only: add, remove or reword games here.
   video: put a YouTube video ID (the part after v=) to play it inside the page.
          Leave "" and the page shows a "Watch how-to on YouTube" button instead.
   ig:    optional Instagram reel link, shown as a button.
   NOTE: these are sample games and sample rules. Replace with the games Diced really has. */
window.DICED = {
  cafe: { name: "Diced", tagline: "Learn any game in 60 seconds" },
  tags: ["Party", "Strategy", "Cards", "Quick", "Team"],
  games: [
    {
      id: "uno", name: "Uno", emoji: "🃏", color: "#D8372A",
      tags: ["Cards", "Party", "Quick"], players: [2, 10], mins: 20, level: 1,
      pitch: "Match the colour or number. First to empty their hand wins.",
      video: "rC-DYC3ZELM", ig: "https://www.instagram.com/explore/search/keyword/?q=how%20to%20play%20uno",
      steps: [
        { scene: "deal", title: "Deal 7 cards each", text: "Everyone gets 7 cards. Flip one card from the pile to start." },
        { scene: "move", title: "Match it", text: "On your turn, play a card with the same colour or the same number. No match? Draw one." },
        { scene: "draw", e: "⛔", title: "Action cards", text: "Skip, Reverse and Draw 2 change the game. Wild cards let you pick the colour." },
        { scene: "shout", say: "UNO!", title: "Say UNO", text: "When you have one card left, shout UNO. Forget and get caught, you draw 2." },
        { scene: "win", title: "Empty your hand", text: "First player with no cards wins the round." }
      ],
      quiz: { q: "You are down to one card. What do you do?", options: ["Say UNO", "Draw 2 cards", "Skip your turn"], answer: 0 }
    },
    {
      id: "jenga", name: "Jenga", emoji: "🧱", color: "#E0A526",
      tags: ["Quick", "Party"], players: [1, 8], mins: 15, level: 1,
      pitch: "Pull a block, place it on top, do not let the tower fall.",
      video: "u74iWNcNksc", ig: "https://www.instagram.com/explore/search/keyword/?q=how%20to%20play%20jenga",
      steps: [
        { scene: "stack", title: "Build the tower", text: "Stack 18 layers, 3 blocks each, turning every layer sideways." },
        { scene: "move", title: "One hand only", text: "Take a block from any layer below the top finished layer. Use one hand." },
        { scene: "stack", title: "Place on top", text: "Put the block on top, in the same direction as the top layer." },
        { scene: "win", title: "Do not drop it", text: "Whoever makes the tower fall loses. The rest of the table wins." }
      ],
      quiz: { q: "Where does the block you pulled go?", options: ["On top of the tower", "Back in the box", "In your pocket"], answer: 0 }
    },
    {
      id: "exploding-kittens", name: "Exploding Kittens", emoji: "💣", color: "#F26A2E",
      tags: ["Cards", "Party"], players: [2, 5], mins: 15, level: 1,
      pitch: "Do not draw the exploding kitten. Last player alive wins.",
      video: "6porWnn8JCU", ig: "https://www.instagram.com/explore/search/keyword/?q=how%20to%20play%20exploding%20kittens",
      steps: [
        { scene: "deal", title: "Set up", text: "Everyone gets 1 Defuse card and 7 other cards. Shuffle the kittens into the pile." },
        { scene: "draw", e: "🐱", title: "Play, then draw", text: "On your turn play any cards you like (or none), then draw one card to end your turn." },
        { scene: "draw", e: "💥", title: "Exploding kitten!", text: "Draw a kitten and you are out, unless you play a Defuse card." },
        { scene: "shout", say: "Defuse!", title: "Defuse it", text: "Put the kitten back into the pile secretly, anywhere you like." },
        { scene: "win", title: "Last one standing", text: "When only one player is left, that player wins." }
      ],
      quiz: { q: "You draw an exploding kitten and hold a Defuse. What now?", options: ["Play Defuse and hide the kitten in the pile", "You are out", "Pass it to a friend"], answer: 0 }
    },
    {
      id: "codenames", name: "Codenames", emoji: "🕵️", color: "#2D6A8F",
      tags: ["Team", "Party", "Strategy"], players: [4, 8], mins: 25, level: 2,
      pitch: "Give one-word clues so your team finds its secret words.",
      video: "9BSi6Gi3Bzo", ig: "https://www.instagram.com/explore/search/keyword/?q=how%20to%20play%20codenames",
      steps: [
        { scene: "team", title: "Two teams", text: "Split into red and blue. Each team picks one spymaster." },
        { scene: "guess", words: ["TAJ", "BANK", "ROCKET", "KING", "ICE", "SPY", "CHAI", "MOON", "BAT"], title: "25 words on the table", text: "Only the spymasters see which words belong to which team." },
        { scene: "shout", say: "Ocean, 2", title: "Give a clue", text: "Spymaster says ONE word and ONE number. The number is how many words connect to it." },
        { scene: "guess", words: ["WAVE", "SHIP", "SALT", "KING", "ICE", "SPY", "CHAI", "MOON", "BAT"], title: "Team guesses", text: "Touch a word. Right colour: keep guessing. Wrong colour: turn ends." },
        { scene: "win", title: "Avoid the assassin", text: "Find all your words first to win. Touch the black assassin word and your team loses at once." }
      ],
      quiz: { q: "What does a clue look like?", options: ["One word and one number", "A full sentence", "Acting it out"], answer: 0 }
    },
    {
      id: "catan", name: "Catan", emoji: "🏝️", color: "#3F7D4E",
      tags: ["Strategy"], players: [3, 4], mins: 75, level: 3,
      pitch: "Collect resources, trade, build. First to 10 points wins.",
      video: "wO3NUG-_3M0", ig: "https://www.instagram.com/explore/search/keyword/?q=how%20to%20play%20catan",
      steps: [
        { scene: "move", title: "Place 2 settlements", text: "Each player puts two settlements and two roads on the board to start." },
        { scene: "roll", title: "Roll the dice", text: "Every turn starts with a roll. Hexes with that number give resources to touching settlements." },
        { scene: "team", title: "Trade", text: "Swap resource cards with other players, or trade 4 of one kind to the bank for any 1." },
        { scene: "stack", title: "Build", text: "Spend resources on roads, settlements, cities and development cards." },
        { scene: "shout", say: "7!", title: "Rolled a 7", text: "The robber moves, blocks a hex and steals a card. Players with more than 7 cards discard half." },
        { scene: "win", title: "Reach 10 points", text: "Settlements, cities and bonuses add up. First to 10 wins on their own turn." }
      ],
      quiz: { q: "How many points do you need to win?", options: ["10", "5", "25"], answer: 0 }
    },
    {
      id: "connect-4", name: "Connect 4", emoji: "🔴", color: "#C4302B",
      tags: ["Quick", "Strategy"], players: [2, 2], mins: 10, level: 1,
      pitch: "Drop discs. Get four in a row before your friend does.",
      video: "ylZBRUJi3UQ", ig: "https://www.instagram.com/explore/search/keyword/?q=how%20to%20play%20connect%204",
      steps: [
        { scene: "drop", title: "Pick a colour", text: "One player is red, the other is yellow. Take turns." },
        { scene: "drop", title: "Drop a disc", text: "Slide a disc in any column. It falls to the lowest empty spot." },
        { scene: "win", title: "Four in a row", text: "Line up 4 of your colour: across, up and down, or diagonal. You win." }
      ],
      quiz: { q: "How many in a row wins?", options: ["4", "3", "7"], answer: 0 }
    },
    {
      id: "ludo", name: "Ludo", emoji: "🎯", color: "#7A4FB5",
      tags: ["Party", "Quick"], players: [2, 4], mins: 30, level: 1,
      pitch: "Roll, race your four tokens round the board and get them home.",
      video: "BztfwSBh9gM", ig: "https://www.instagram.com/explore/search/keyword/?q=how%20to%20play%20ludo",
      steps: [
        { scene: "roll", title: "Roll a 6 to start", text: "All four of your tokens begin in your yard. A 6 lets one token out." },
        { scene: "move", title: "Race around", text: "Move your token the number rolled, clockwise round the board." },
        { scene: "shout", say: "Cut!", title: "Capture", text: "Land on an opponent's token (not on a safe star) and it goes back to the yard." },
        { scene: "win", title: "All four home", text: "First player to bring all four tokens home wins. House rules vary: ask staff." }
      ],
      quiz: { q: "What do you need to move a token out of the yard?", options: ["Roll a 6", "Roll a 1", "Any roll"], answer: 0 }
    },
    {
      id: "taboo", name: "Taboo", emoji: "🤐", color: "#D94F8C",
      tags: ["Team", "Party"], players: [4, 10], mins: 30, level: 1,
      pitch: "Make your team say the word without using the forbidden words.",
      video: "4QeA4nrcQV0", ig: "https://www.instagram.com/explore/search/keyword/?q=how%20to%20play%20taboo",
      steps: [
        { scene: "team", title: "Two teams", text: "Teams take turns. One player is the clue-giver each round." },
        { scene: "draw", e: "🚫", title: "Draw a card", text: "The card shows a word to get across, and forbidden words you must not say." },
        { scene: "shout", say: "Starts with C, hot drink...", title: "Describe it", text: "Talk, hint, describe. No forbidden words, no gestures, no rhyming." },
        { scene: "win", title: "Score in the time", text: "Your team guesses before the timer ends: a point. A buzz from the other team: you lose a point." }
      ],
      quiz: { q: "What can the clue-giver NOT do?", options: ["Say the forbidden words", "Describe the word", "Give hints"], answer: 0 }
    }
  ]
};
