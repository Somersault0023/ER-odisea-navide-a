const gameScreen = document.querySelector("#game-screen");
const coverPanel = document.querySelector("#cover-panel");
const startButton = document.querySelector("#start-button");
const chapterDisplay = document.querySelector("#chapter-display");
const adventure = document.querySelector("#adventure");
const errorPanel = document.querySelector("#load-error");
const actLabel = document.querySelector("#act-label");
const sceneIndex = document.querySelector("#scene-index");
const title = document.querySelector("#node-title");
const storyCopy = document.querySelector("#story-copy");
const choiceList = document.querySelector("#choice-list");
const keyboardHint = document.querySelector("#keyboard-hint");
const sceneImage = document.querySelector("#scene-image");
const backButton = document.querySelector("#back-button");
const restartButton = document.querySelector("#restart-button");
const fullscreenButton = document.querySelector("#fullscreen-button");
const musicButton = document.querySelector("#music-button");
const backgroundMusic = document.querySelector("#background-music");
backgroundMusic.volume = 0.25;

sceneImage.onerror = () => {
  sceneImage.onerror = null;
  sceneImage.src = "assets/scenes/slide-01.svg";
};

let story;
let currentNodeId;
let sceneImageRequest = 0;
const history = [];

function updateMusicButton(isPlaying) {
  const label = isPlaying ? "Pausar música de fondo" : "Activar música de fondo";
  musicButton.setAttribute("aria-label", label);
  musicButton.setAttribute("aria-pressed", String(isPlaying));
  musicButton.title = label;
  musicButton.classList.toggle("is-active", isPlaying);
}

function startBackgroundMusic() {
  backgroundMusic.play().catch((error) => {
    if (error.name !== "NotAllowedError") {
      musicButton.title = "No se pudo reproducir la música de fondo.";
    }
  });
}

function validateStory(data) {
  const expectedIds = Array.from({ length: 46 }, (_, index) =>
    String(index + 1).padStart(2, "0")
  );
  if (!data || !data.nodes || Object.keys(data.nodes).length !== 46) {
    throw new Error("La historia debe contener exactamente los 46 nodos del guion.");
  }
  if (expectedIds.some((nodeId) => !data.nodes[nodeId])) {
    throw new Error("Falta uno o más nodos numerados del 01 al 46.");
  }
  if (!data.nodes[data.start]) {
    throw new Error(`No existe el nodo inicial "${data.start}".`);
  }

  for (const [nodeId, node] of Object.entries(data.nodes)) {
    const destinations = [
      ...(node.choices || []).map((choice) => choice.next),
      ...(node.next ? [node.next] : [])
    ];
    for (const destination of destinations) {
      if (!data.nodes[destination] && !data.endings[destination]) {
        throw new Error(`El nodo ${nodeId} apunta a un destino inexistente: ${destination}.`);
      }
    }
  }
  return data;
}

function addParagraphs(container, paragraphs) {
  container.replaceChildren();
  for (const paragraph of paragraphs || []) {
    const element = document.createElement("p");
    element.textContent = paragraph;
    container.append(element);
  }
}

function animateScene() {
  gameScreen.classList.remove("is-changing");
  void gameScreen.offsetWidth;
  gameScreen.classList.add("is-changing");
}

function setScene(background, titleText, slideId) {
  sceneImage.alt = `Fondo de escena: ${titleText}`;
  const requestId = ++sceneImageRequest;

  if (!slideId) {
    sceneImage.onload = null;
    sceneImage.onerror = null;
    sceneImage.src = background;
    return;
  }

  sceneImage.onload = () => {
    if (requestId === sceneImageRequest) {
      sceneImage.onload = null;
      sceneImage.onerror = null;
    }
  };
  sceneImage.onerror = () => {
    if (requestId !== sceneImageRequest) return;
    sceneImage.onload = null;
    sceneImage.onerror = null;
    sceneImage.src = background;
  };
  sceneImage.src = `assets/img/Slide_${slideId}.png`;
}

function createChoice(choice, index) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "choice-button";
  button.setAttribute("aria-label", `${index + 1}. ${choice.label}`);

  const key = document.createElement("span");
  key.className = "choice-key";
  key.setAttribute("aria-hidden", "true");
  key.textContent = String(index + 1);

  const label = document.createElement("span");
  label.className = "choice-label";
  label.textContent = choice.label;

  const arrow = document.createElement("span");
  arrow.className = "choice-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";

  button.append(key, label, arrow);
  button.addEventListener("click", () => navigate(choice.next));
  return button;
}

function createContinueButton(next) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "choice-button";
  button.setAttribute("aria-label", "1. Continuar");

  const key = document.createElement("span");
  key.className = "choice-key";
  key.setAttribute("aria-hidden", "true");
  key.textContent = "1";

  const label = document.createElement("span");
  label.className = "choice-label";
  label.textContent = "Continuar";

  const arrow = document.createElement("span");
  arrow.className = "choice-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";

  button.append(key, label, arrow);
  button.addEventListener("click", () => navigate(next));
  return button;
}

function updateChoices(node, terminal) {
  choiceList.replaceChildren();
  const choices = node.choices || [];
  choices.forEach((choice, index) => {
    choiceList.append(createChoice(choice, index));
  });

  if (node.next) {
    choiceList.append(createContinueButton(node.next));
  }

  if (terminal) {
    const arrivalMark = document.createElement("p");
    arrivalMark.className = "ending-mark";
    arrivalMark.textContent = "JUAN HA LLEGADO A PALABRAS EN VUELO";
    choiceList.append(arrivalMark);
  }

  keyboardHint.hidden = terminal;
  choiceList.dataset.count = String(Math.max(choices.length, node.next ? 1 : 0));
}

function updateControls() {
  backButton.disabled = history.length === 0;
  adventure.setAttribute("aria-busy", "false");
  errorPanel.hidden = true;
  adventure.hidden = false;
  animateScene();
}

function renderNode(nodeId) {
  const node = story.nodes[nodeId];
  if (!node) {
    showError(new Error(`No se puede mostrar el nodo ${nodeId}.`));
    return;
  }

  currentNodeId = nodeId;
  actLabel.textContent = node.act.replace(/^Acto \w+\.\s*/i, "");
  sceneIndex.textContent = `ESCENA ${nodeId} / 46`;
  title.textContent = node.title;
  addParagraphs(storyCopy, node.text);
  setScene(node.background, node.title, nodeId);
  updateChoices(node, Boolean(node.terminal));
  updateControls();
}

function renderEnding(endingId) {
  const ending = story.endings[endingId];
  if (!ending) {
    showError(new Error(`No se ha encontrado el desenlace ${endingId}.`));
    return;
  }

  actLabel.textContent = "FINAL DE LA AVENTURA";
  sceneIndex.textContent = ending.title.toUpperCase();
  title.textContent = ending.title;
  addParagraphs(storyCopy, ending.text);
  const slideId = Number(endingId.slice(-2)) + 46;
  setScene(ending.background, ending.title, slideId);
  updateChoices({}, true);
  updateControls();
}

function navigate(destination) {
  history.push(currentNodeId);
  if (story.endings[destination]) {
    renderEnding(destination);
    return;
  }
  renderNode(destination);
}

function goBack() {
  const previousNodeId = history.pop();
  if (previousNodeId) renderNode(previousNodeId);
}

function restart() {
  window.location.reload();
}

function startAdventure() {
  coverPanel.hidden = true;
  restartButton.hidden = false;
  chapterDisplay.hidden = false;
  startBackgroundMusic();
  renderNode(story.start);
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(showError);
  } else {
    document.exitFullscreen().catch(showError);
  }
}

function toggleMusic() {
  if (backgroundMusic.paused) { startBackgroundMusic(); }
  else { backgroundMusic.pause(); }
}

function showError(error) {
  coverPanel.hidden = true;
  adventure.hidden = true;
  errorPanel.hidden = false;
  errorPanel.textContent = `No se ha podido cargar la aventura. ${error.message}`;
}

startButton.addEventListener("click", startAdventure);
backButton.addEventListener("click", goBack);
restartButton.addEventListener("click", restart);
fullscreenButton.addEventListener("click", toggleFullscreen);
musicButton.addEventListener("click", toggleMusic);
backgroundMusic.addEventListener("play", () => updateMusicButton(true));
backgroundMusic.addEventListener("pause", () => updateMusicButton(false));
backgroundMusic.addEventListener("error", () => {
  musicButton.disabled = true;
  musicButton.querySelector(".button-label").textContent = "Audio no disponible";
  musicButton.setAttribute("aria-label", "La música de fondo no está disponible");
});

document.addEventListener("click", (event) => {
  if (event.target !== musicButton && !musicButton.contains(event.target) && backgroundMusic.paused) {
    startBackgroundMusic();
  }
});

document.addEventListener("fullscreenchange", () => {
  fullscreenButton.classList.toggle("is-active", Boolean(document.fullscreenElement));
});
document.addEventListener("load", toggleMusic);

document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (!coverPanel.hidden) return;
  if (backgroundMusic.paused) startBackgroundMusic();

  if (event.key === "Escape" || event.key === "ArrowLeft") {
    if (history.length) {
      event.preventDefault();
      goBack();
    }
    return;
  }

  if (event.key.toLowerCase() === "r") {
    restart();
    return;
  }
  if (event.key.toLowerCase() === "f") {
    toggleFullscreen();
    return;
  }

  const choiceIndex = Number(event.key) - 1;
  const choice = choiceList.querySelectorAll(".choice-button")[choiceIndex];
  if (choice) choice.click();
});

try {
  story = validateStory(window.ADVENTURE_STORY);
}
catch (error) { showError(error); }
