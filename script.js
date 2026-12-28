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

  window.scrollTo(0, 0); // Start each screen at the top.
}

// Show a screen and move the keyboard focus to its heading. We need this when
// the button that was pressed disappears, or keyboard users would lose their place.
function goToScreen(screenId) {
  showScreen(screenId);
  document.querySelector(`#${screenId} h2`).focus();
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

// The current photo written as text, or "" if there isn't one.
let photoData = "";

// "change" fires when the user picks a file.
photoInput.addEventListener("change", () => {
  // files is a list, even though we only allow one file.
  const file = photoInput.files[0];

  // If the user cancelled, there is no file, so stop here.
  if (!file) {
    return;
  }

  photo.classList.add("hidden");
  photoData = "";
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
    // Load it into an image that isn't on the page, so we can shrink it (step 6).
    const original = new Image();
    original.addEventListener("load", () => {
      photoData = shrinkPhoto(original);
      photo.src = photoData;
    });
    // This runs if the file isn't really a picture.
    original.addEventListener("error", () => {
      photoMessage.textContent = "That file can't be shown. Try a JPG or PNG photo.";
    });
    original.src = reader.result;
  });
  reader.addEventListener("error", () => {
    photoMessage.textContent = "That file couldn't be read. Please try again.";
  });
  reader.readAsDataURL(file);
});

// The <img> on the page fires "load" when its picture is ready to show.
photo.addEventListener("load", () => {
  photo.classList.remove("hidden");
  photoMessage.textContent = "";
  spotControls.classList.remove("hidden");
});

// ----- Step 3: tap to place spots -----

const MAX_SPOTS = 20;
const SUGGESTED_SPOTS = 5; // A good number for a first palace.

const pins = document.querySelector("#pins");
const spotControls = document.querySelector("#spot-controls");
const spotMessage = document.querySelector("#spot-message");
const undoButton = document.querySelector("#undo-spot");

// Our list of spots. Each one is an object. x: 25, y: 60 means
// 25% across the photo and 60% down it. The rest is filled in by the user (step 4).
let spots = [];

// Make a pin with this text on it, placed where the spot is.
function createPin(spot, text) {
  const pin = document.createElement("span");
  pin.className = "pin";
  pin.textContent = text;
  pin.style.left = spot.x + "%";
  pin.style.top = spot.y + "%";
  return pin;
}

// Make the page match the spots array.
function drawSpots() {
  // Remove the old pins, then make a new pin for every spot.
  pins.innerHTML = "";

  spots.forEach((spot, index) => {
    pins.append(createPin(spot, index + 1)); // Arrays count from 0, but people count from 1.
  });

  if (spots.length === 0) {
    spotMessage.textContent = `Tap the photo to place your first spot. ${SUGGESTED_SPOTS} is a good number to start with, and you can add up to ${MAX_SPOTS}.`;
  } else if (spots.length < MAX_SPOTS) {
    spotMessage.textContent = `Spots placed: ${spots.length}. Tap the photo to add more, up to ${MAX_SPOTS}.`;
  } else {
    spotMessage.textContent = `All ${MAX_SPOTS} spots are placed!`;
  }

  undoButton.disabled = spots.length === 0;
  drawWordForms();
}

// Add an empty spot. x and y are percentages.
function addSpot(x, y) {
  if (spots.length >= MAX_SPOTS) {
    return;
  }

  spots.push({
    x: x,
    y: y,
    place: "",
    term: "",
    meaning: "",
    templateIndex: 0, // Which sentence template this spot uses (step 5).
    blanks: ["", ""],
  });
  drawSpots();
}

photo.addEventListener("click", (event) => {
  // offsetX and offsetY are the tap's distance in pixels from the photo's
  // top-left corner. Dividing by the photo's size turns them into percentages.
  addSpot((event.offsetX / photo.clientWidth) * 100, (event.offsetY / photo.clientHeight) * 100);
});

undoButton.addEventListener("click", () => {
  spots.pop(); // Remove the last spot from the array.
  drawSpots();
  if (spots.length === 0) {
    photo.focus(); // The Undo button is now turned off, so it can't keep the focus.
  }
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
    const sentence = document.createElement("p");
    sentence.className = "sentence";

    // Every box in this group calls this when its text changes.
    function update() {
      sentence.textContent = makeSentence(spot);

      // Turn the group green and add a tick when every box is filled in.
      const complete = isComplete(spot);
      group.classList.toggle("complete", complete);
      title.textContent = complete ? `Spot ${index + 1} ✓` : `Spot ${index + 1}`;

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
  wordMessage.textContent = `${completeCount} of ${spots.length} words filled in.`;

  // Something has changed, so an old "Saved" message is no longer true.
  saveMessage.textContent = "";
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
      `The ${place} explodes, and ${blank1} ${blank2} out of the smoke singing "${term} means ${meaning}!"`,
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

// ----- Step 6: save and reopen palaces -----

const MAX_PHOTO_SIZE = 1200; // The longest side of a saved photo, in pixels.
const STORAGE_KEY = "memoryPalaces"; // The label our data is stored under.

const newButton = document.querySelector("#new-palace");
const noPalaces = document.querySelector("#no-palaces");
const palaceList = document.querySelector("#palace-list");
const nameInput = document.querySelector("#palace-name");
const saveButton = document.querySelector("#save-palace");
const saveMessage = document.querySelector("#save-message");

// The id of the palace on the Build screen, or null if it was never saved.
let currentId = null;

// Draw the photo onto a smaller canvas and return that as text.
// Browser storage is small, and phone photos are far too big for it.
function shrinkPhoto(image) {
  const longestSide = Math.max(image.naturalWidth, image.naturalHeight);
  // Math.min stops small photos from being made bigger.
  const scale = Math.min(1, MAX_PHOTO_SIZE / longestSide);

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);

  const pen = canvas.getContext("2d");
  // JPEGs can't be see-through, so put white behind the picture.
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(image, 0, 0, canvas.width, canvas.height);

  return canvas.toDataURL("image/jpeg", 0.8); // 0.8 is the picture quality.
}

// localStorage only holds text. JSON.parse turns that text back into an array.
// If nothing is stored yet we get null, so || gives us an empty array instead.
function getPalaces() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
}

// JSON.stringify turns the array into text.
function storePalaces(palaces) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(palaces));
}

function savePalace() {
  const palace = {
    // Date.now() is the time in milliseconds, which works as a simple unique id.
    id: currentId === null ? Date.now() : currentId,
    name: nameInput.value.trim() || "Untitled palace",
    photo: photoData,
    spots: spots,
  };

  // Replace the old version if there is one. Otherwise add it to the end.
  const palaces = getPalaces();
  const index = palaces.findIndex((item) => item.id === palace.id);
  if (index === -1) {
    palaces.push(palace);
  } else {
    palace.lastScore = palaces[index].lastScore; // Keep the quiz score (step 8).
    palaces[index] = palace;
  }

  // Storing fails with an error if the browser has run out of room.
  try {
    storePalaces(palaces);
  } catch (error) {
    saveMessage.textContent = "This couldn't be saved. Storage may be full, so try deleting an old palace.";
    return;
  }

  currentId = palace.id;
  nameInput.value = palace.name;
  savedCopy = copyBuildScreen();
  drawPalaceList();
  saveMessage.textContent = `Saved "${palace.name}".`;
}

// Everything on the Build screen as one piece of text. Comparing it with
// savedCopy tells us whether anything has changed since the last save.
function copyBuildScreen() {
  return JSON.stringify([nameInput.value, photoData, spots]);
}

let savedCopy = copyBuildScreen();

// Ask before throwing away unsaved work. Returns true if it's okay to continue.
function okToLeave() {
  return copyBuildScreen() === savedCopy || confirm("You have unsaved changes. Leave without saving them?");
}

// Put a palace on the Build screen. A new palace is just an empty one.
function fillBuildScreen(palace) {
  currentId = palace.id;
  nameInput.value = palace.name;
  photoData = palace.photo;
  spots = palace.spots;

  photoInput.value = "";
  photoMessage.textContent = "";
  photo.classList.add("hidden");
  spotControls.classList.add("hidden");
  if (photoData !== "") {
    photo.src = photoData; // The photo's "load" event then shows everything.
  }

  drawSpots();
  savedCopy = copyBuildScreen();
}

function clearBuildScreen() {
  fillBuildScreen({ id: null, name: "", photo: "", spots: [] });
}

function deletePalace(palace) {
  if (!confirm(`Delete "${palace.name}"? This can't be undone.`)) {
    return;
  }

  // Keep every palace except this one.
  storePalaces(getPalaces().filter((item) => item.id !== palace.id));
  if (palace.id === currentId) {
    clearBuildScreen();
  }
  drawPalaceList();
  newButton.focus(); // The Delete button is gone, so move the focus somewhere useful.
}

function createButton(text, palace, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  // Screen readers will say which palace the button is for.
  button.setAttribute("aria-label", `${text} ${palace.name}`);
  button.addEventListener("click", onClick);
  return button;
}

// Make the Home screen match what is stored.
function drawPalaceList() {
  const palaces = getPalaces();
  palaceList.innerHTML = "";
  noPalaces.classList.toggle("hidden", palaces.length > 0);
  firstTips.classList.toggle("hidden", palaces.length > 0); // Beginner tips (step 10).

  palaces.forEach((palace) => {
    const text = document.createElement("span");
    const completeCount = palace.spots.filter(isComplete).length;
    text.textContent = `${palace.name} (${completeCount} of ${palace.spots.length} words)`;

    const quizButton = createButton("Quiz", palace, () => startQuiz(palace));
    quizButton.disabled = completeCount === 0; // There's nothing to ask about yet.

    const openButton = createButton("Open", palace, () => {
      if (okToLeave()) {
        // Read it from storage again, in case it was saved since this list was drawn.
        fillBuildScreen(getPalaces().find((item) => item.id === palace.id));
        goToScreen("build");
      }
    });
    const deleteButton = createButton("Delete", palace, () => deletePalace(palace));

    const item = document.createElement("li");
    item.append(text, quizButton, openButton, deleteButton);
    palaceList.append(item);
  });

  // The Quiz screen lists the same palaces, so keep it up to date too.
  drawQuizList();
}

saveButton.addEventListener("click", savePalace);
nameInput.addEventListener("input", updateWordMessage);
newButton.addEventListener("click", () => {
  if (okToLeave()) {
    clearBuildScreen();
    goToScreen("build");
  }
});

// ----- Step 7: quiz on the empty photo -----

const quizMessage = document.querySelector("#quiz-message");
const quizPhoto = document.querySelector("#quiz-photo");
const quizPins = document.querySelector("#quiz-pins");
const answerForm = document.querySelector("#answer-form");
const answerInput = document.querySelector("#answer");
const checkButton = document.querySelector("#check-answer");
const feedback = document.querySelector("#feedback");
const reveal = document.querySelector("#reveal");
const quizSentence = document.querySelector("#quiz-sentence");
const nextButton = document.querySelector("#next-question");

// These variables are all the quiz has to remember.
let quizPalace = null; // The palace being quizzed.
let questions = []; // The spots to ask about, in a random order.
let questionIndex = 0; // Which one we are on, counting from 0.
let missed = []; // The spots answered wrong in this round.
let isRetry = false; // True when only asking the missed words again.

// Return a new array with the same items in a random order.
function shuffle(items) {
  const shuffled = [...items]; // Copy it, so the original keeps its order.

  // Go from the last item to the second, swapping each one with a random
  // item at or before its own position.
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Quiz every finished word in a palace.
function startQuiz(palace) {
  quizPalace = palace;
  quizPhoto.src = palace.photo;
  isRetry = false;
  showScreen("quiz");
  startRound(palace.spots.filter(isComplete));
}

// Ask about these spots. A full quiz and a retry both use this.
function startRound(spotsToAsk) {
  questions = shuffle(spotsToAsk);
  questionIndex = 0;
  missed = [];
  showQuizPart("quiz-area");
  showQuestion();
}

function showQuestion() {
  quizMessage.textContent = `Question ${questionIndex + 1} of ${questions.length}`;

  // Only the spot we are asking about gets a pin.
  const pin = createPin(questions[questionIndex], "?");
  pin.classList.add("lit");
  quizPins.innerHTML = "";
  quizPins.append(pin);

  // Clear away the last answer.
  answerInput.value = "";
  answerInput.disabled = false;
  checkButton.disabled = false;
  feedback.textContent = "";
  reveal.classList.add("hidden");

  // On a touch screen, focusing the box would open the keyboard over the photo.
  // "pointer: fine" means the person has a mouse or trackpad.
  if (window.matchMedia("(pointer: fine)").matches) {
    answerInput.focus();
  }
}

// Ignore capital letters and extra spaces. / +/g finds every run of spaces.
function tidy(text) {
  return text.trim().toLowerCase().replace(/ +/g, " ");
}

// A form's "submit" event covers both clicking Check and pressing Enter.
answerForm.addEventListener("submit", (event) => {
  // Browsers normally reload the page when a form is submitted. Stop that.
  event.preventDefault();

  const answer = tidy(answerInput.value);
  if (answer === "") {
    feedback.textContent = "Type a guess first, even if you're not sure.";
    return;
  }

  const spot = questions[questionIndex];
  if (answer === tidy(spot.term)) {
    feedback.textContent = "GOOOOOD JOB!!";
  } else {
    feedback.textContent = `NOOOO. The word was "${spot.term.trim()}".`;
    missed.push(spot);
  }

  // Lock the answer, then show the sentence and the Next button.
  answerInput.disabled = true;
  checkButton.disabled = true;
  quizSentence.textContent = makeSentence(spot);
  const isLast = questionIndex === questions.length - 1;
  nextButton.textContent = isLast ? "Finish" : "Next";
  reveal.classList.remove("hidden");
  nextButton.focus(); // So pressing Enter again moves on.
});

nextButton.addEventListener("click", () => {
  questionIndex++;
  if (questionIndex < questions.length) {
    showQuestion();
  } else {
    finishRound();
  }
});

// ----- Step 8: scores and retrying missed words -----

const quizParts = document.querySelectorAll(".quiz-part");
const pickerMessage = document.querySelector("#quiz-picker-message");
const quizList = document.querySelector("#quiz-list");
const stopButton = document.querySelector("#stop-quiz");
const scoreMessage = document.querySelector("#score-message");
const missedArea = document.querySelector("#missed-area");
const missedList = document.querySelector("#missed-list");
const retryButton = document.querySelector("#retry-missed");
const againButton = document.querySelector("#quiz-again");
const backButton = document.querySelector("#back-to-picker");

// Show one part of the Quiz screen. This is the same trick as showScreen.
function showQuizPart(partId) {
  quizParts.forEach((part) => {
    part.classList.toggle("hidden", part.id !== partId);
  });
}

// Give a palace a number that decides its place in the list. Lowest goes first.
function practiceOrder(palace) {
  if (!palace.spots.some(isComplete)) {
    return 2; // It can't be quizzed yet, so it goes at the bottom.
  }
  if (!palace.lastScore) {
    return -1; // Never tried, so it goes at the top.
  }
  return palace.lastScore.right / palace.lastScore.total; // From 0 to 1.
}

// List every saved palace with its last score, the ones to practice most first.
function drawQuizList() {
  const palaces = getPalaces();
  // sort compares two palaces at a time. A negative answer puts a before b.
  palaces.sort((a, b) => practiceOrder(a) - practiceOrder(b));

  quizList.innerHTML = "";
  pickerMessage.textContent =
    palaces.length > 0 ? "Choose a palace to practice." : "Build and save a palace first, then come back to quiz yourself.";

  palaces.forEach((palace) => {
    const canQuiz = palace.spots.some(isComplete); // Is at least one word finished?

    let scoreText = "not tried yet";
    if (palace.lastScore) {
      scoreText = `last score: ${palace.lastScore.right} of ${palace.lastScore.total}`;
    } else if (!canQuiz) {
      scoreText = "no finished words yet";
    }

    const text = document.createElement("span");
    text.textContent = `${palace.name} (${scoreText})`;

    const quizButton = createButton("Quiz", palace, () => startQuiz(palace));
    quizButton.disabled = !canQuiz;

    const item = document.createElement("li");
    item.classList.toggle("perfect", practiceOrder(palace) === 1); // 1 means 100%.
    item.append(text, quizButton);
    quizList.append(item);
  });
}

function finishRound() {
  const total = questions.length;
  const right = total - missed.length;
  scoreMessage.textContent = `You got ${right} of ${total} right.`;

  // A retry only covers some of the words, so it doesn't change the saved score.
  if (!isRetry) {
    saveScore(right, total);
  }

  // Show the sentence for every missed word, to help it stick.
  missedList.innerHTML = "";
  missed.forEach((spot) => {
    const sentence = document.createElement("p");
    sentence.className = "sentence";
    sentence.textContent = makeSentence(spot);
    missedList.append(sentence);
  });
  missedArea.classList.toggle("hidden", missed.length === 0);

  showQuizPart("quiz-results");
  scoreMessage.focus();
}

// Store the score inside the saved palace.
function saveScore(right, total) {
  const palaces = getPalaces();
  const palace = palaces.find((item) => item.id === quizPalace.id);

  // The palace may have been deleted during the quiz.
  if (!palace) {
    return;
  }

  palace.lastScore = { right: right, total: total };
  try {
    storePalaces(palaces);
  } catch (error) {
    scoreMessage.textContent += " Your score couldn't be saved because storage is full.";
  }
  drawPalaceList();
}

retryButton.addEventListener("click", () => {
  isRetry = true;
  startRound(missed);
});
againButton.addEventListener("click", () => startQuiz(quizPalace));
// Go back to the list of palaces.
function showPicker() {
  showQuizPart("quiz-picker");
  goToScreen("quiz");
}
backButton.addEventListener("click", showPicker);
stopButton.addEventListener("click", showPicker);

// ----- Step 10: help for beginners -----
// The guide itself is in index.html, because it never changes.

const firstTips = document.querySelector("#first-tips");
const helpButton = document.querySelector("#open-help");

helpButton.addEventListener("click", () => goToScreen("help"));

// ----- Step 11: place spots with the keyboard -----

const cursor = document.querySelector("#cursor");

// Where the ring is, as percentages. It starts in the middle.
let cursorX = 50;
let cursorY = 50;

function drawCursor() {
  cursor.style.left = cursorX + "%";
  cursor.style.top = cursorY + "%";
}

// "keydown" only reaches the photo while the photo has the keyboard focus.
photo.addEventListener("keydown", (event) => {
  const step = event.shiftKey ? 1 : 5;

  if (event.key === "ArrowLeft") {
    cursorX -= step;
  } else if (event.key === "ArrowRight") {
    cursorX += step;
  } else if (event.key === "ArrowUp") {
    cursorY -= step;
  } else if (event.key === "ArrowDown") {
    cursorY += step;
  } else if (event.key === "Enter" || event.key === " ") {
    // Don't put two spots in exactly the same place.
    const taken = spots.some((spot) => spot.x === cursorX && spot.y === cursorY);
    if (!taken) {
      addSpot(cursorX, cursorY);
    }
  } else {
    return; // Leave every other key alone, so Tab still works.
  }

  event.preventDefault(); // Stop the arrow keys and space bar from scrolling the page.

  // Keep the ring on the photo, between 0% and 100%.
  cursorX = Math.min(100, Math.max(0, cursorX));
  cursorY = Math.min(100, Math.max(0, cursorY));
  drawCursor();
});

drawCursor();

// Draw everything once when the page loads.
drawSpots();
drawPalaceList();
