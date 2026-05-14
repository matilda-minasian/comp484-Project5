//extra req: confetti library for celebration effects
const confettiScript = document.createElement("script");
confettiScript.src = "https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js";
document.head.appendChild(confettiScript);


//locations with bounds for correct answers
const LOCATIONS = [
    {
        name: "Donald Bianchi Planetarium",
        bounds: {
            north: 34.23913,
            south: 34.23899,
            east:  -118.52838,
            west:  -118.52855,
        }
    },
    {
        name: "University Library",
        bounds: {
            north: 34.24040,
            south: 34.23964,
            east:  -118.52864,
            west:  -118.53003,
        }
    },
    {
        name: "Bayramian Hall",
        bounds: {
            north: 34.24069,
            south: 34.23993,
            east:  -118.53015,
            west:  -118.53145,
        }
    },
    {
        name: "Jacaranda Hall",
        bounds: {
            north: 34.24206,
            south: 34.24104,
            east:  -118.52784,
            west:  -118.52946,
        }
    },
    {
        name: "Sierra Hall",
        bounds: {
            north: 34.23845,
            south: 34.23812,
            east:  -118.53005,
            west:  -118.53137,
        }
    }
];

function launchConfetti() {
    confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#CC0000", "#F2A900", "#FFFFFF"]
    });
}

// initalize game state variables
let map;
let infoWindow;
let currentLocationIndex = 0;
let score = 0;
let gameActive = false;
let allRectangles = [];

// Initialize the map
function initMap() {
    const campusCenter = { lat: 34.23932216741272, lng: -118.52934766266128 };

    map = new google.maps.Map(document.getElementById("map"), {
        center: campusCenter,
        zoom: 17,
        mapTypeId: google.maps.MapTypeId.ROADMAP,

        disableDoubleClickZoom: true,
        draggable: false,
        scrollwheel: false,
        gestureHandling: "none",

        zoomControl: false,
        mapTypeControl: false,
        scaleControl: false,
        streetViewControl: false,
        rotateControl: false,
        fullscreenControl: false,
        keyboardShortcuts: false,

        styles: [
        {
            featureType: "all",
            elementType: "labels",
            stylers: [{ visibility: "off" }]
        },
    ]
    });

    infoWindow = new google.maps.InfoWindow();

    startGame();
}

// Start the game
function startGame() {
    currentLocationIndex = 0;
    score = 0;
    gameActive = true;

    allRectangles.forEach(rect => rect.setMap(null));
    allRectangles = [];
    infoWindow.close();

    document.getElementById("score-list").innerHTML = "";
    document.getElementById("final-screen").style.display = "none";
    document.getElementById("score-history").style.display = "block";
    document.getElementById("question-container").style.display = "block";
    document.getElementById("score-value").textContent = 0;

    map.addListener("dblclick", onMapDoubleClick);

    askCurrentQuestion();
}

// Update the question display for the current location
function askCurrentQuestion() {
    const loc = LOCATIONS[currentLocationIndex];

    document.getElementById("question-name").textContent  = loc.name;
    document.getElementById("question-value").textContent = `${currentLocationIndex + 1} / ${LOCATIONS.length}`;

    const questionContainer = document.getElementById("question-container");
    questionContainer.classList.remove("flash-correct", "flash-incorrect");
}

// Handle map double-clicks to check answers and update game state
function onMapDoubleClick(event) {
    if (!gameActive) return;

    const clickLat = event.latLng.lat();
    const clickLng = event.latLng.lng();
    const loc = LOCATIONS[currentLocationIndex];
    const isCorrect = insideBounds(clickLat, clickLng, loc.bounds);

    if (isCorrect) {
        score++;
        launchConfetti();
    }

    const questionContainer = document.getElementById("question-container");
    questionContainer.classList.add(isCorrect ? "flash-correct" : "flash-incorrect");

    drawAnswerRect(loc.bounds, isCorrect);

    addScoreHistory(loc.name, isCorrect);

    currentLocationIndex++;
    document.getElementById("score-value").textContent = score;

    if (currentLocationIndex < LOCATIONS.length) {
        setTimeout(askCurrentQuestion, 750);
    } else {
        setTimeout(endGame, 750);
    }
}


function insideBounds(lat, lng, bounds) {
    if(lat <= bounds.north && lat >= bounds.south &&
           lng <= bounds.east  && lng >= bounds.west)
    {
        return true;
} 
}


// Draw a rectangle on the map to indicate correct/incorrect answer and show feedback
function drawAnswerRect(bounds, isCorrect) {
    const fillColor   = isCorrect ? "green"    : "red";
    const strokeColor = isCorrect ? "darkgreen" : "darkred";

    const rect = new google.maps.Rectangle({
        bounds: bounds,
        strokeColor: strokeColor,
        strokeOpacity: 1.0,
        strokeWeight: 3,
        fillColor: fillColor,
        fillOpacity: 0.4,
        map: map
    });

    allRectangles.push(rect);

    const centerLat = (bounds.north + bounds.south) / 2;
    const centerLng = (bounds.east  + bounds.west)  / 2;

    infoWindow.setContent(
        `<div style="
        font-family: Arial, sans-serif;
        font-size: 16px;
        font-weight: bold;
        color: ${isCorrect ? '#4caf50' : '#e74c3c'};
        padding: 8px 14px">

        ${isCorrect ? "Correct, you got it!" : "Incorrect, try the next one!"}

        </div>`
    );

    infoWindow.setPosition({ lat: centerLat, lng: centerLng });
    infoWindow.open(map);

    setTimeout(() => infoWindow.close(), 1400);
}

//add an entry to the score history sidebar with the location name and whether the answer was correct or not
function addScoreHistory(locationName, isCorrect) {
    const historyList = document.getElementById("score-list");

    const entry = document.createElement("div");
    entry.className = "score-entry";

    const locLine = document.createElement("div");
    locLine.className = "score-location";
    locLine.textContent = `${currentLocationIndex + 1}. ${locationName}`;

    const resultLine = document.createElement("div");
    resultLine.className = `score-result ${isCorrect ? "correct" : "incorrect"}`;
    resultLine.textContent = isCorrect ? "Correct" : "Incorrect";

    entry.appendChild(locLine);
    entry.appendChild(resultLine);
    historyList.appendChild(entry);

    const wrap = document.getElementById("score-history");
    setTimeout(() => wrap.scrollTop = wrap.scrollHeight, 50);
}

// End the game, show final score, and clean up event listeners and map state
function endGame() {
    gameActive = false;

    google.maps.event.clearListeners(map, "dblclick");

    const wrong = LOCATIONS.length - score;

    document.getElementById("question-container").style.display = "none";
    document.getElementById("score-history").style.display = "none";

    document.getElementById("final-big").textContent = `${score} / ${LOCATIONS.length}`;

    document.getElementById("final-detail").textContent = `${score} correct, ${wrong} incorrect`;

    document.getElementById("final-screen").style.display = "flex";
}
