/* 100 questions: question|right answer|wrong|wrong|wrong (answers are shuffled on screen).
   The first lines of each level are the client's own 10 questions. Order matters: a player goes through them 5 at a time. */
const QUIZ_LEVELS = [
['Level 1 – Easy', `
What makes gelato different from regular ice cream?|It is churned with less air|It contains no milk|It is always made with fruit|It contains no sugar
Which of these is a traditional Italian gelato flavour?|Stracciatella|Red Velvet|Blue Bubblegum|Cotton Candy
What is Stracciatella gelato?|Vanilla gelato with chocolate flakes|Chocolate gelato with caramel|Coffee gelato with nuts|Milk gelato with strawberries
Which country is gelato most famously from?|Italy|France|Spain|Greece
What does the Italian word "gelato" mean?|Frozen|Sweet|Creamy|Cold milk
Which flavour is made from cacao?|Chocolate|Vanilla|Mango|Pistachio
Which nut goes into hazelnut gelato?|Hazelnut|Cashew|Walnut|Peanut
What colour is mulberry gelato usually?|Deep purple|Bright green|Yellow|White
Vanilla comes from the pods of which plant?|An orchid|A rose|A cactus|A palm
Which of these is a sorbet?|Orange sorbet|Tiramisu|Stracciatella|Cookies and cream
What is the crunchy holder for a scoop?|A cone|A straw|A fork|A saucer
Which flavour is usually green?|Pistachio|Strawberry|Chocolate|Caramel
What stops gelato from melting?|Keeping it cold|Leaving it in the sun|Warming it|Wrapping it in a towel
Which of these is a dairy ingredient?|Milk|Cocoa|Sugar|Lemon
What do we call one round serving of gelato?|A scoop|A slice|A loaf|A sheet
Which fruit flavours a "limone" sorbet?|Lemon|Melon|Kiwi|Banana
"Fragola" on an Italian menu means which flavour?|Strawberry|Chocolate|Coffee|Coconut
"Cioccolato" means which flavour?|Chocolate|Cherry|Cinnamon|Coconut
What is an Italian gelato shop called?|Gelateria|Pizzeria|Trattoria|Osteria
Which tool makes a neat round serving?|A scoop|A ladle|A whisk|Chopsticks
Which is a classic gelato topping?|Chocolate chips|Ketchup|Pickles|Mustard
In which weather does gelato melt fastest?|Hot and sunny|Cold and snowy|Foggy|Freezing and windy
"Caffè" gelato tastes of what?|Coffee|Caramel|Cardamom|Carrot
"Vaniglia" is Italian for which flavour?|Vanilla|Violet|Vinegar|Walnut
Which of these is sweet and salty together?|Dark chocolate with sea salt|Plain lemon|Plain milk|Plain strawberry
`],
['Level 2 – Intermediate', `
What is Fior di Latte?|Milk-based gelato with a clean, creamy flavour|Flower-flavoured gelato|Vanilla gelato with chocolate|A type of fruit sorbet
Why is gelato generally served slightly warmer than conventional ice cream?|To make its texture softer and flavours more pronounced|To make it melt faster|To reduce its sweetness|To increase its shelf life
What is the main difference between gelato and sorbet?|Sorbet traditionally contains no dairy|Sorbet is always sweeter|Gelato is always chocolate-based|Gelato contains no fruit
Compared with ice cream, gelato usually has…|Less butterfat|More butterfat|No sugar|No milk
What is "overrun" in frozen desserts?|The air whipped in during churning|Extra sauce on top|Gelato spilt from a cone|Ice on the lid
What keeps the air in gelato low?|Churning slowly|Churning very fast|Adding baking soda|Shaking it in a bottle
Sorbet is mainly made of…|Fruit, water and sugar|Cream and eggs|Butter and flour|Milk and rice
What is "Nocciola" gelato?|Hazelnut|Coconut|Almond|Walnut
"Gianduja" is a blend of chocolate and…|Hazelnut|Mint|Orange|Coffee
"Bacio" gelato is usually flavoured with…|Chocolate and hazelnut|Lemon and basil|Mango and chilli|Rose and honey
"Amarena" gelato features which fruit?|Sour cherry|Apricot|Fig|Plum
"Cocco" is which flavour?|Coconut|Cocoa|Coffee|Cookie
"Menta" means…|Mint|Melon|Mango|Mocha
How are the chocolate shards in stracciatella made?|Melted chocolate is drizzled into the churning base|Biscuits are crushed on top|Cocoa powder is sprinkled|Syrup is poured in the cone
Besides sweetness, what does sugar do in gelato?|Keeps it soft enough to scoop|Adds air|Makes it salty|Stops it being cold
What do tiny ice crystals do for gelato?|Make it smooth|Make it gritty|Make it sour|Make it fizzy
Why is many a gelato base heated before churning?|To pasteurise it|To burn off the sugar|To add colour|To remove the milk
A classic "crema" gelato base includes…|Egg yolks|Yeast|Soy sauce|Rice flour
Most fruit sorbets have which kind of base?|Water-based|Cream-based|Butter-based|Egg-based
"Zabaione" uses egg yolk, sugar and…|A sweet wine such as Marsala|Soy milk|Green tea|Vinegar
Which Italian dessert is also a popular gelato flavour?|Tiramisu|Baklava|Churros|Mochi
"Torrone" flavour comes from which sweet?|Nougat|Marshmallow|Liquorice|Toffee apple
Why are gelato tubs often kept covered?|To stop ice crystals and odours|To add air|To make it sweeter|To warm it
Yoghurt gelato tastes mainly…|Tangy|Bitter|Spicy|Smoky
Which of these usually has no milk at all?|Lemon sorbet|Fior di latte|Panna gelato|Crema gelato
`],
['Level 3 – Gelato Enthusiast', `
What is an Affogato?|Gelato served with hot espresso|Gelato served with cold milk|Gelato topped with chocolate sauce|Gelato mixed with fruit puree
Which ingredient gives pistachio gelato its characteristic flavour?|Pistachio paste|Almond extract|Hazelnut paste|Vanilla essence
"Affogato" in Italian literally means…|Drowned|Frozen|Layered|Burnt
Which city is often called a cradle of modern gelato?|Florence|Oslo|Madrid|Vienna
Procopio Cutò helped make gelato famous in the cafés of which city?|Paris|London|Berlin|Moscow
The name "stracciatella" comes from a word meaning…|Torn into shreds|Star-shaped|Stirred warm|Snow white
Stracciatella gelato was created in which Italian city?|Bergamo|Naples|Palermo|Turin
Gianduja is associated with which city?|Turin|Venice|Bari|Genoa
Which Sicilian town is famous for pistachios?|Bronte|Amalfi|Parma|Siena
In Sicily, gelato is loved inside which bread?|Brioche|Ciabatta|Focaccia|Rye loaf
Granita is most associated with which region?|Sicily|Lombardy|Tuscany|Veneto
Granita's texture is closest to…|Grainy shaved ice|Thick custard|Sponge cake|Jelly
"Semifreddo" means…|Half cold|Very sweet|Double frozen|No milk
What mainly gives semifreddo its light texture?|Whipped cream or meringue|Yeast|Baking powder|Soda water
Which gelato stabiliser is made from carob seeds?|Locust bean gum|Baking soda|Citric acid|Cornflour syrup
Guar gum in gelato works as a…|Stabiliser|Colour|Flavour|Preservative spice
Which sugar is often used to make gelato softer?|Dextrose|Demerara crystals|Icing on top|Jaggery lumps
Why does a pinch of salt suit dark chocolate?|It softens bitterness and lifts flavour|It adds air|It adds colour|It removes sugar
"Fondente" on a chocolate flavour means…|Dark chocolate|White chocolate|Milk chocolate|No chocolate
"Liquirizia" is which flavour?|Liquorice|Lime|Lychee|Lavender
"Frutti di bosco" means…|Forest berries|Tropical fruit|Citrus fruit|Dried fruit
"Panna" gelato tastes mainly of…|Cream|Bread|Coffee|Honey
"Malaga" gelato traditionally contains…|Raisins soaked in sweet wine|Olives|Green chilli|Popcorn
Cassata is a sweet tradition from…|Sicily|Milan|Trieste|Bologna
How do you taste the most flavour?|Let it melt slowly on your tongue|Swallow it quickly|Eat it rock hard|Drink hot water first
`],
['Level 4 – Gelato Genius', `
Why does gelato generally feel denser than regular ice cream?|It contains less incorporated air|It contains more air|It contains more water|It is always frozen for longer
Which Italian frozen dessert is made with more air and often set frozen in a pan?|Semifreddo|Granita|Tiramisu|Panna Cotta
Gelato's overrun is typically about…|20–35%|90–120%|0%|200%
Gelato is usually served at about…|-12 °C|-30 °C|+5 °C|+1 °C
Hard ice cream is usually stored at around…|-18 °C|-2 °C|+4 °C|-60 °C
In the US, "ice cream" must have at least how much milkfat?|10%|1%|30%|50%
Italian gelato's milkfat is typically about…|4–9%|20–30%|0%|40–50%
What lowers the freezing point of a gelato mix?|Dissolved sugars|Air bubbles|Cocoa fibre|The steel tub
With too little sugar, a gelato mix will…|Freeze too hard|Never freeze|Turn to foam|Turn warm
What is the "ageing" step in gelato making?|Resting the chilled base so it hydrates|Storing gelato for years|Leaving it in the sun|Turning milk into cheese
The machine that churns and freezes gelato is a…|Batch freezer|Centrifuge|Proofer|Convection oven
"Mantecazione" means…|Churning while freezing|Packing cones|Washing the machine|Roasting nuts
Why can less air make flavour stronger?|Each spoonful holds more real ingredients|Air adds bitterness|Air removes sugar|Air cools the tongue less
A "sandy" feel in milk gelato can come from…|Lactose crystals|Too much vanilla|Cocoa butter|Egg whites
"Heat shock" in frozen desserts means…|Melting and refreezing that makes ice coarse|Serving on a hot plate|Adding chilli|Boiling the fruit
Gram for gram, which lowers the freezing point most?|Dextrose|Table sugar|Milk protein|Cocoa fibre
In gelato recipes, "PAC" refers to…|Anti-freezing power|Packaging cost|Protein and calcium|Pasteurising time
In gelato recipes, "POD" refers to…|Sweetening power|Powdered dairy|Portions per day|Point of defrost
Which natural emulsifier is found in egg yolk?|Lecithin|Pectin|Gluten|Keratin
Pectin, used in some sorbets, comes mainly from…|Fruit|Fish|Wheat|Seaweed
Inulin, sometimes added for body, is a…|Plant fibre|Animal fat|Metal salt|Vitamin
Who patented a hand-cranked ice cream freezer in 1843?|Nancy Johnson|Marie Curie|Ada Lovelace|Julia Child
What does a Brix reading tell a gelato maker?|Sugar concentration|Air temperature|Cone size|Fat colour
Neon-bright green pistachio gelato usually suggests…|Added colouring|Extra fresh nuts|More milk|Higher quality
What helps keep a fruit sorbet from turning icy?|The right amount of sugar|Extra water|Hot oil|Less fruit and more ice
`],
];
const QUIZ = QUIZ_LEVELS.flatMap(([level, block]) => block.trim().split('\n').map(line => { const [q, ...a] = line.split('|'); return { q, a, c: 0, level }; }));
