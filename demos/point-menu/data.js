// The menu. Change this file and the whole demo changes. The restaurant, the prices and the counts are made up.
window.MENU = {
  shop: { en: "Half Plate", hi: "हाफ़ प्लेट" },
  // seen: fingers that rested on the line in a sample week. kept: how often it was ordered that week.
  dishes: [
    { id: "dahi-kebab", en: ["Dahi", "Kebab"], hi: ["दही", "कबाब"], price: 240, veg: 1, size: .98, what: ["Soft yoghurt patties, crisp outside", "बाहर से करारे, अंदर से नरम"], seen: 41, kept: 19 },
    { id: "palak-chaat", en: ["Palak", "Chaat"], hi: ["पालक", "चाट"], price: 180, veg: 1, size: .98, what: ["Crisp spinach, yoghurt, tamarind", "करारी पालक, दही, इमली"], seen: 86, kept: 9 },
    { id: "paneer-tikka", en: ["Paneer", "Tikka"], hi: ["पनीर", "टिक्का"], price: 290, veg: 1, size: 1.1, what: ["Charred paneer, onion and pepper", "भुना पनीर, प्याज़ और शिमला मिर्च"], seen: 52, kept: 31 },
    { id: "tandoori-prawns", en: ["Tandoori", "Prawns"], hi: ["तंदूरी", "झींगा"], price: 460, veg: 0, size: 1.12, what: ["Six prawns from the clay oven", "तंदूर से छह झींगे"], seen: 37, kept: 8 },
    { id: "butter-chicken", en: ["Butter", "Chicken"], hi: ["बटर", "चिकन"], price: 380, veg: 0, size: 1.12, line: 1, what: ["Smooth tomato gravy, mild", "टमाटर की मखमली ग्रेवी, कम तीखी"], seen: 64, kept: 47 },
    { id: "dal-makhani", en: ["Dal", "Makhani"], hi: ["दाल", "मखनी"], price: 260, veg: 1, size: .92, what: ["Black lentils, cooked slowly in butter", "धीमी आँच पर पकी काली दाल"], seen: 45, kept: 33 },
    { id: "masala-dosa", en: ["Masala", "Dosa"], hi: ["मसाला", "डोसा"], price: 160, veg: 1, size: 1.04, what: ["Crisp rice crepe, potato inside", "करारा डोसा, अंदर आलू"], seen: 39, kept: 24 },
    { id: "chicken-biryani", en: ["Chicken", "Biryani"], hi: ["चिकन", "बिरयानी"], price: 340, veg: 0, size: 1.14, what: ["Layered rice, chicken, fried onion", "परतों में चावल, चिकन, भुना प्याज़"], seen: 71, kept: 52 },
    { id: "garlic-naan", en: ["Garlic", "Naan"], hi: ["लहसुन", "नान"], price: 70, veg: 1, size: .98, what: ["Two, hot from the oven", "दो, तंदूर से गरम"], seen: 28, kept: 44 },
    { id: "gulab-jamun", en: ["Gulab", "Jamun"], hi: ["गुलाब", "जामुन"], price: 120, veg: 1, size: .86, line: 1, what: ["Warm milk dumplings in syrup", "चाशनी में गरम जामुन"], seen: 47, kept: 26 },
    { id: "mango-kulfi", en: ["Mango", "Kulfi"], hi: ["मैंगो", "कुल्फ़ी"], price: 130, veg: 1, size: 1.02, what: ["Frozen milk and mango, on a stick", "जमा हुआ दूध और आम"], seen: 33, kept: 12 },
    { id: "kulhad-chai", en: ["Kulhad", "Chai"], hi: ["कुल्हड़", "चाय"], price: 40, veg: 1, size: .8, what: ["Ginger tea in a clay cup", "मिट्टी के कप में अदरक वाली चाय"], seen: 22, kept: 38 }
  ],
  say: {
    en: { hint: "Slide your finger down the menu", keep: "Put it on my table", again: "One more", pick: "Pick for me", veg: "Veg only", mine: "Your table", show: "Show this to your waiter", back: "Back to the menu", empty: "Nothing on your table yet.", owner: "For the owner", guest: "Guest side", total: "Total", sample: "Sample menu, made-up prices", sound: "Plate sounds", less: "One less", more: "One more", looked: "looked", ordered: "ordered", week: "Sample week, plus your finger", menu: "Menu", isveg: "vegetarian", nonveg: "not vegetarian", other: "हिंदी",
      tips: { name: "Many look, few order. Try a clearer name or a lower price.", known: "Ordered without looking. People already know it.", star: "Looks good and sells. Leave it where it is.", quiet: "Few fingers stop here. Move it up the card.", fine: "About half who look, order." } },
    hi: { hint: "मेन्यू पर उँगली फिराइए", keep: "मेरी मेज़ पर रखिए", again: "एक और", pick: "आप चुन दीजिए", veg: "सिर्फ़ शाकाहारी", mine: "आपकी मेज़", show: "यह वेटर को दिखाइए", back: "मेन्यू पर वापस", empty: "मेज़ अभी ख़ाली है।", owner: "मालिक के लिए", guest: "मेहमान की तरफ़", total: "कुल", sample: "नमूना मेन्यू, दाम असली नहीं", sound: "प्लेट की आवाज़", less: "एक कम", more: "एक और", looked: "ने देखा", ordered: "ने मँगाया", week: "नमूना हफ़्ता, और आपकी उँगली", menu: "मेन्यू", isveg: "शाकाहारी", nonveg: "मांसाहारी", other: "English",
      tips: { name: "देखते बहुत हैं, मँगाते कम। नाम साफ़ लिखिए या दाम घटाइए।", known: "बिना देखे मँगाते हैं। लोग इसे पहले से जानते हैं।", star: "अच्छा दिखता है और बिकता है। इसे यहीं रहने दीजिए।", quiet: "यहाँ कम उँगलियाँ रुकती हैं। इसे ऊपर लाइए।", fine: "देखने वालों में से लगभग आधे मँगाते हैं।" } }
  }
};
