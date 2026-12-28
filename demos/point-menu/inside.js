document.querySelector("#list").innerHTML = FEATURES.map(([h, l]) => `<section><h2>${h}</h2><ul>${l.map(x => `<li>${x}</li>`).join("")}</ul></section>`).join("");
