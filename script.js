// Find every screen and every navigation button once, when the page loads.
const screens = document.querySelectorAll(".screen");
const navButtons = document.querySelectorAll("nav button");

// Show the screen with this id and hide the others.
function showScreen(screenId) {
  screens.forEach((screen) => {
    // toggle(name, condition) adds the class if the condition is true
    // and removes it if the condition is false.
    screen.classList.toggle("hidden", screen.id !== screenId);
  });

  // Mark the matching button, for the CSS and for screen readers.
  navButtons.forEach((button) => {
    if (button.dataset.screen === screenId) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });
}

// When a button is clicked, show the screen named in its data-screen attribute.
navButtons.forEach((button) => {
  button.addEventListener("click", () => {
    showScreen(button.dataset.screen);
  });
});

// Start on the home screen.
showScreen("home");

// ----- Step 2: photo upload -----

const photoInput = document.querySelector("#photo-input");
const photoMessage = document.querySelector("#photo-message");
const photo = document.querySelector("#photo");

// "change" fires when the user picks a file.
photoInput.addEventListener("change", () => {
  // files is a list, even though we only allow one file.
  const file = photoInput.files[0];

  // If the user cancelled, there is no file, so stop here.
  if (!file) {
    return;
  }

  photo.classList.add("hidden");
  photoMessage.textContent = "Loading your photo...";

  // A new photo needs new spots (see step 3 below).
  spots = [];
  drawSpots();
  spotControls.classList.add("hidden");

  // Reading a file takes time. We say what to do when it finishes,
  // and then we start it.
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    // result is the whole picture written as one long piece of text.
    photo.src = reader.result;
  });
  reader.addEventListener("error", () => {
    photoMessage.textContent = "That file couldn't be read. Please try again.";
  });
  reader.readAsDataURL(file);
});

// The <img> fires "load" if it can show the picture...
photo.addEventListener("load", () => {
  photo.classList.remove("hidden");
  photoMessage.textContent = "";
  spotControls.classList.remove("hidden");
});

// ...and "error" if it can't, for example if the file isn't really a picture.
photo.addEventListener("error", () => {
  photoMessage.textContent = "That file can't be shown. Try a JPG or PNG photo.";
});

// ----- Step 3: tap to place spots -----

const MAX_SPOTS = 5;

const pins = document.querySelector("#pins");
const spotControls = document.querySelector("#spot-controls");
const spotMessage = document.querySelector("#spot-message");
const undoButton = document.querySelector("#undo-spot");

// Our list of spots. Each one is an object. x: 25, y: 60 means
// 25% across the photo and 60% down it. The rest is filled in by the user (step 4).
let spots = [];

// Make the page match the spots array.
function drawSpots() {
  // Remove the old pins, then make a new pin for every spot.
  pins.innerHTML = "";

  spots.forEach((spot, index) => {
    const pin = document.createElement("span");
    pin.className = "pin";
    pin.textContent = index + 1; // Arrays count from 0, but people count from 1.
    pin.style.left = spot.x + "%";
    pin.style.top = spot.y + "%";
    pins.append(pin);
  });

  if (spots.length < MAX_SPOTS) {
    spotMessage.textContent = `Tap the photo to place a spot. ${spots.length} of ${MAX_SPOTS} placed.`;
  } else {
    spotMessage.textContent = `All ${MAX_SPOTS} spots are placed!`;
  }

  undoButton.disabled = spots.length === 0;
  drawWordForms();
}

photo.addEventListener("click", (event) => {
  if (spots.length >= MAX_SPOTS) {
    return;
  }

  // offsetX and offsetY are the tap's distance in pixels from the photo's
  // top-left corner. Dividing by the photo's size turns them into percentages.
  spots.push({
    x: (event.offsetX / photo.clientWidth) * 100,
    y: (event.offsetY / photo.clientHeight) * 100,
    place: "",
    term: "",
    meaning: "",
    templateIndex: 0, // Which sentence template this spot uses (step 5).
    blanks: ["", ""],
  });
  drawSpots();
});

undoButton.addEventListener("click", () => {
  spots.pop(); // Remove the last spot from the array.
  drawSpots();
});

// ----- Step 4: a term, meaning and place for each spot -----

const wordForms = document.querySelector("#word-forms");
const wordMessage = document.querySelector("#word-message");

// Make one group of boxes for every spot, with its sentence underneath.
function drawWordForms() {
  wordForms.innerHTML = "";

  spots.forEach((spot, index) => {
    // A <fieldset> groups related boxes, and its <legend> is the group's title.
    const group = document.createElement("fieldset");
    const title = document.createElement("legend");
    title.textContent = `Spot ${index + 1}`;

    const sentence = document.createElement("p");
    sentence.className = "sentence";

    // Every box in this group calls this when its text changes.
    function update() {
      sentence.textContent = makeSentence(spot);
      updateWordMessage();
    }

    group.append(
      title,
      createTextBox(spot, "place", "What is at this spot? (for example, lamp)", update),
      createTextBox(spot, "term", "Word to learn", update),
      createTextBox(spot, "meaning", "What it means", update),
      createTemplatePicker(spot, update),
      sentence
    );
    wordForms.append(group);
    update();
  });

  updateWordMessage();
}

// Make one labelled text box that fills in data[key]. That can be a property of
// an object (spot["term"]) or an item in an array (spot.blanks[0]).
// onChange is a function to run after the data changes.
function createTextBox(data, key, labelText, onChange) {
  const label = document.createElement("label");
  label.textContent = labelText;

  const input = document.createElement("input");
  input.type = "text";
  input.autocomplete = "off";
  // Start with whatever text is already saved.
  input.value = data[key];

  // "input" fires on every change to the text. We only update the data here.
  // Redrawing would replace this box while the user is typing in it.
  input.addEventListener("input", () => {
    data[key] = input.value;
    onChange();
  });

  // Putting the box inside its label connects the two.
  label.append(input);
  return label;
}

// A spot is complete when every box has text. trim() removes spaces
// from the ends, so a box with only spaces counts as empty.
function isComplete(spot) {
  // ...spot.blanks puts each blank into this new array as its own item.
  const texts = [spot.place, spot.term, spot.meaning, ...spot.blanks];
  return texts.every((text) => text.trim() !== "");
}

function updateWordMessage() {
  // filter makes a new array with only the spots that pass the test.
  const completeCount = spots.filter(isComplete).length;
  wordMessage.textContent = `${completeCount} of ${MAX_SPOTS} words filled in.`;
}

// ----- Step 5: silly sentences -----

// Each template has a name for the menu, a hint for each of its two blanks,
// and a function that writes the sentence.
// Spots remember their template by its position, so add new ones at the end.
const templates = [
  {
    name: "Someone is shouting",
    hints: ["Who or what? (for example, a giant duck)", "Doing what? (for example, juggling soup)"],
    write: (place, term, meaning, blank1, blank2) =>
      `By the ${place}, ${blank1} is ${blank2} and shouting "${term} means ${meaning}!"`,
  },
  {
    name: "It transforms",
    hints: ["Into what? (for example, a hairy pizza)", "What did it do? (for example, started singing)"],
    write: (place, term, meaning, blank1, blank2) =>
      `The ${place} turned into ${blank1} and ${blank2} until I yelled "${term} means ${meaning}!"`,
  },
  {
    name: "A strange shop",
    hints: ["Who or what? (for example, a tiny king)", "Selling what? (for example, used socks)"],
    write: (place, term, meaning, blank1, blank2) =>
      `Next to the ${place}, ${blank1} is selling ${blank2} under a sign that says "${term} means ${meaning}!"`,
  },
  {
    name: "Action!",
    hints: ["Who or what? (for example, a purple octopus)", "Does what? (for example, skips merrily)"],
    write: (place, term, meaning, blank1, blank2) =>
      `Next to the ${place}, ${blank1} ${blank2} under a sign that says "${term} means ${meaning}!"`,
  },
];

// Turn one spot's data into its finished sentence.
function makeSentence(spot) {
  // Empty text counts as false, so || uses the line instead.
  const textOrLine = (text) => text.trim() || "_____";

  return templates[spot.templateIndex].write(
    textOrLine(spot.place),
    textOrLine(spot.term),
    textOrLine(spot.meaning),
    textOrLine(spot.blanks[0]),
    textOrLine(spot.blanks[1])
  );
}

// Make the template menu and the two blanks below it.
function createTemplatePicker(spot, onChange) {
  const label = document.createElement("label");
  label.textContent = "Sentence style";

  const menu = document.createElement("select");
  templates.forEach((template, index) => {
    // new Option(text, value) makes an <option> for the menu.
    menu.append(new Option(template.name, index));
  });
  menu.value = spot.templateIndex;
  label.append(menu);

  const blankBoxes = document.createElement("div");

  // Each template has its own hints, so redraw the blanks when it changes.
  function drawBlanks() {
    blankBoxes.innerHTML = "";
    templates[spot.templateIndex].hints.forEach((hint, index) => {
      blankBoxes.append(createTextBox(spot.blanks, index, hint, onChange));
    });
  }

  menu.addEventListener("change", () => {
    spot.templateIndex = Number(menu.value); // Menu values are always text.
    drawBlanks();
    onChange();
  });

  drawBlanks();

  const picker = document.createElement("div");
  picker.append(label, blankBoxes);
  return picker;
}

// Draw everything once when the page loads.
drawSpots();
