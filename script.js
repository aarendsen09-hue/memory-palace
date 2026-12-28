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

// Make one group of text boxes for every spot.
function drawWordForms() {
  wordForms.innerHTML = "";

  spots.forEach((spot, index) => {
    // A <fieldset> groups related boxes, and its <legend> is the group's title.
    const group = document.createElement("fieldset");
    const title = document.createElement("legend");
    title.textContent = `Spot ${index + 1}`;

    group.append(
      title,
      createTextBox(spot, "place", "What is at this spot? (for example, lamp)"),
      createTextBox(spot, "term", "Word to learn"),
      createTextBox(spot, "meaning", "What it means")
    );
    wordForms.append(group);
  });

  updateWordMessage();
}

// Make one labelled text box. key is the property it fills in: "place",
// "term" or "meaning".
function createTextBox(spot, key, labelText) {
  const label = document.createElement("label");
  label.textContent = labelText;

  const input = document.createElement("input");
  input.type = "text";
  input.autocomplete = "off";
  // Start with whatever is already saved in the spot.
  // spot[key] means spot.term when key is "term".
  input.value = spot[key];

  // "input" fires on every change to the text. We only update the data here.
  // Redrawing would replace this box while the user is typing in it.
  input.addEventListener("input", () => {
    spot[key] = input.value;
    updateWordMessage();
  });

  // Putting the box inside its label connects the two.
  label.append(input);
  return label;
}

// A spot is complete when all three boxes have text. trim() removes spaces
// from the ends, so a box with only spaces counts as empty.
function isComplete(spot) {
  return spot.place.trim() !== "" && spot.term.trim() !== "" && spot.meaning.trim() !== "";
}

function updateWordMessage() {
  // filter makes a new array with only the spots that pass the test.
  const completeCount = spots.filter(isComplete).length;
  wordMessage.textContent = `${completeCount} of ${MAX_SPOTS} words filled in.`;
}

// Draw everything once when the page loads.
drawSpots();
