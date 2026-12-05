const Clock = document.getElementById("clock");
const LockClock = document.getElementById("lockClock");
const DateLabel = document.getElementById("date");

const LockScreen = document.getElementById("lockScreen");
const HomeScreen = document.getElementById("homeScreen");
const AppScreen = document.getElementById("appScreen");

const UnlockButton = document.getElementById("unlockButton");
const HomeButton = document.getElementById("homeButton");
const BackButton = document.getElementById("backButton");

const AppTitle = document.getElementById("appTitle");
const AppSubtitle = document.getElementById("appSubtitle");
const AppContent = document.getElementById("appContent");

let CurrentScreen = "lock";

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

function ShowScreen(Screen) {
  LockScreen.classList.add("hidden");
  HomeScreen.classList.add("hidden");
  AppScreen.classList.add("hidden");

  if (Screen === "lock") {
    LockScreen.classList.remove("hidden");
  }

  if (Screen === "home") {
    HomeScreen.classList.remove("hidden");
  }

  if (Screen === "app") {
    AppScreen.classList.remove("hidden");
  }

  CurrentScreen = Screen;
}

function UnlockPhone() {
  ShowScreen("home");
}

function OpenApp(AppName) {
  ShowScreen("app");

  if (AppName === "settings") {
    AppTitle.textContent = "Settings";
    AppSubtitle.textContent = "Make StatusOS yours";

    AppContent.innerHTML = `
            <div class="settings-section">
                <h3>Connectivity</h3>

                <div class="settings-row">
                    <span class="settings-label">Wi-Fi</span>
                    <button class="toggle active"></button>
                </div>

                <div class="settings-row">
                    <span class="settings-label">Bluetooth</span>
                    <button class="toggle"></button>
                </div>
            </div>

            <div class="settings-section">
                <h3>Appearance</h3>

                <div class="settings-row">
                    <div>
                        <div class="settings-label">Dark mode</div>
                        <div class="settings-description">
                            A comfortable dark interface
                        </div>
                    </div>

                    <button class="toggle active"></button>
                </div>
            </div>

            <div class="settings-section">
                <h3>Device</h3>

                <div class="settings-row">
                    <span class="settings-label">Device name</span>
                    <span>StatusPhone</span>
                </div>

                <div class="settings-row">
                    <span class="settings-label">Version</span>
                    <span>0.2</span>
                </div>
            </div>
        `;

    AppContent.querySelectorAll(".toggle").forEach((Toggle) => {
      Toggle.addEventListener("click", () => {
        Toggle.classList.toggle("active");
      });
    });
  }

  if (AppName === "about") {
    AppTitle.textContent = "About";
    AppSubtitle.textContent = "Your device";

    AppContent.innerHTML = `
            <div class="about-card">
                <div class="about-logo">S</div>

                <h2>StatusOS</h2>

                <p>
                    A clean, independent operating system
                    concept designed from the ground up.
                </p>

                <p>
                    Version 0.2<br>
                    StatusPhone Digital Prototype
                </p>
            </div>
        `;
  }
}

function ReturnHome() {
  ShowScreen("home");
}

UnlockButton.addEventListener("click", UnlockPhone);
HomeButton.addEventListener("click", ReturnHome);
BackButton.addEventListener("click", ReturnHome);

document.querySelectorAll("[data-app]").forEach((AppButton) => {
  AppButton.addEventListener("click", () => {
    OpenApp(AppButton.dataset.app);
  });
});

UpdateClock();

setInterval(UpdateClock, 1000);
