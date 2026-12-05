const Clock = document.getElementById("clock");
const LockClock = document.getElementById("lockClock");
const DateLabel = document.getElementById("date");

const LockScreen = document.getElementById("lockScreen");
const HomeScreen = document.getElementById("homeScreen");

const UnlockButton = document.getElementById("unlockButton");
const HomeButton = document.getElementById("homeButton");

function UpdateClock() {
  const Now = new Date();

  const Time = Now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const DateText = Now.toLocaleDateString([], {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  Clock.textContent = Time;
  LockClock.textContent = Time;
  DateLabel.textContent = DateText;
}

function UnlockPhone() {
  LockScreen.classList.add("hidden");
  HomeScreen.classList.remove("hidden");
}

function LockPhone() {
  HomeScreen.classList.add("hidden");
  LockScreen.classList.remove("hidden");
}

UnlockButton.addEventListener("click", UnlockPhone);
HomeButton.addEventListener("click", LockPhone);

UpdateClock();

setInterval(UpdateClock, 1000);
