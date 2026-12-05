const LockScreen = document.getElementById("lockScreen");
const HomeScreen = document.getElementById("homeScreen");
const AppScreen = document.getElementById("appScreen");
const AppTitle = document.getElementById("appTitle");
const AppContent = document.getElementById("appContent");

function UpdateClock() {
  const Now = new Date();

  const Time = Now.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const DateText = Now.toLocaleDateString("en-GB", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  document.getElementById("clock").textContent = Time;
  document.getElementById("lockClock").textContent = Time;
  document.getElementById("date").textContent = DateText;
}

function ShowScreen(Screen) {
  LockScreen.classList.add("hidden");
  HomeScreen.classList.add("hidden");
  AppScreen.classList.add("hidden");

  Screen.classList.remove("hidden");
}

function UnlockPhone() {
  ShowScreen(HomeScreen);
}

function LockPhone() {
  ShowScreen(LockScreen);
}

function OpenApp(AppName) {
  if (AppName === "settings") {
    AppTitle.textContent = "Settings";

    AppContent.innerHTML = `
            <section class="settings-section">
                <h3>General</h3>

                <div class="settings-row">
                    <div>
                        <div class="settings-label">Dark Mode</div>
                        <div class="settings-description">Use the dark appearance</div>
                    </div>
                    <button class="toggle active" aria-label="Dark Mode"></button>
                </div>

                <div class="settings-row">
                    <div>
                        <div class="settings-label">Notifications</div>
                        <div class="settings-description">Allow notifications</div>
                    </div>
                    <button class="toggle active" aria-label="Notifications"></button>
                </div>
            </section>

            <section class="settings-section">
                <h3>Device</h3>

                <div class="settings-row">
                    <div>
                        <div class="settings-label">Sound</div>
                        <div class="settings-description">System sounds</div>
                    </div>
                    <button class="toggle" aria-label="Sound"></button>
                </div>
            </section>
        `;

    AppContent.querySelectorAll(".toggle").forEach((Toggle) => {
      Toggle.addEventListener("click", () => {
        Toggle.classList.toggle("active");
      });
    });
  }

  if (AppName === "about") {
    AppTitle.textContent = "About";

    AppContent.innerHTML = `
            <div class="about-card">
                <div class="about-logo">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="12" cy="12" r="9"/>
                        <path d="M12 11v5"/>
                        <path d="M12 8h.01"/>
                    </svg>
                </div>

                <h3>StatusOS</h3>
                <p>Phone Interface</p>
                <p>Version 0.3</p>
            </div>
        `;
  }

  ShowScreen(AppScreen);
}

document.getElementById("unlockButton").addEventListener("click", UnlockPhone);

document.getElementById("backButton").addEventListener("click", () => {
  ShowScreen(HomeScreen);
});

document.getElementById("homeButton").addEventListener("click", () => {
  if (!LockScreen.classList.contains("hidden")) {
    UnlockPhone();
  } else {
    ShowScreen(HomeScreen);
  }
});

document.querySelectorAll(".app-button").forEach((Button) => {
  Button.addEventListener("click", () => {
    OpenApp(Button.dataset.app);
  });
});

UpdateClock();
setInterval(UpdateClock, 1000);
