const LockScreen = document.getElementById("lockScreen");
const HomeScreen = document.getElementById("homeScreen");
const AppScreen = document.getElementById("appScreen");
const AppTitle = document.getElementById("appTitle");
const AppContent = document.getElementById("appContent");
const QuickSettings = document.getElementById("quickSettings");
const PhoneScreen = document.getElementById("phoneScreen");

let CurrentApp = null;

async function LoadVersion() {
  try {
    const Response = await fetch("./version.txt", {
      cache: "no-store",
    });

    if (!Response.ok) {
      throw new Error("Could not load version.txt");
    }

    const Version = (await Response.text()).trim();

    if (!Version) {
      throw new Error("Version file is empty");
    }

    StatusOSVersion = Version;

    document.querySelectorAll("[data-version]").forEach((Element) => {
      Element.textContent = StatusOSVersion;
    });

    document.title = `StatusOS v${StatusOSVersion}`;

    if (CurrentApp) {
      OpenApp(CurrentApp);
    }
  } catch (Error) {
    document.querySelectorAll("[data-version]").forEach((Element) => {
      Element.textContent = StatusOSVersion;
    });

    document.title = `StatusOS v${StatusOSVersion}`;
  }
}

function UpdateClock() {
  const Now = new Date();
  const Time = Now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const DateText = Now.toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  document.getElementById("clock").textContent = Time;
  document.getElementById("lockClock").textContent = Time;
  document.getElementById("lockDate").textContent = DateText;
}

function ShowScreen(Screen) {
  LockScreen.classList.add("hidden");
  HomeScreen.classList.add("hidden");
  AppScreen.classList.add("hidden");

  Screen.classList.remove("hidden");
}

function OpenApp(AppName) {
  CurrentApp = AppName;
  ShowScreen(AppScreen);

  if (AppName === "settings") {
    AppTitle.textContent = "Settings";
    AppContent.innerHTML = `
      <div class="settings-section">
        <h3>Connectivity</h3>
        <div class="settings-row">
          <div>
            <div class="settings-label">Wi-Fi</div>
            <div class="settings-description">Wireless connection</div>
          </div>
          <button class="toggle active" data-setting="wifi"></button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-label">Bluetooth</div>
            <div class="settings-description">Connect nearby devices</div>
          </div>
          <button class="toggle active" data-setting="bluetooth"></button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-label">Airplane Mode</div>
            <div class="settings-description">Disable wireless features</div>
          </div>
          <button class="toggle" data-setting="airplane"></button>
        </div>
      </div>
      <div class="settings-section">
        <h3>System</h3>
        <div class="settings-row">
          <div>
            <div class="settings-label">StatusOS Version</div>
            <div class="settings-description">${StatusOSVersion}</div>
          </div>
        </div>
      </div>
    `;

    AppContent.querySelectorAll("[data-setting]").forEach((Button) => {
      Button.addEventListener("click", () => {
        Button.classList.toggle("active");
      });
    });
  }

  if (AppName === "about") {
    AppTitle.textContent = "About";
    AppContent.innerHTML = `
      <div class="about-card">
        <h3>StatusOS</h3>
        <p>Version ${StatusOSVersion}</p>
        <p>A personal operating system project.</p>
        <p>Built from the ground up.</p>
      </div>
    `;
  }
}

function OpenQuickSettings() {
  QuickSettings.classList.add("open");
}

function CloseQuickSettings() {
  QuickSettings.classList.remove("open");
}

document.getElementById("unlockButton").addEventListener("click", () => {
  ShowScreen(HomeScreen);
});

document.querySelectorAll("[data-app]").forEach((Button) => {
  Button.addEventListener("click", () => {
    OpenApp(Button.dataset.app);
  });
});

document.getElementById("backButton").addEventListener("click", () => {
  ShowScreen(HomeScreen);
  CurrentApp = null;
});

document.getElementById("homeButton").addEventListener("click", () => {
  CloseQuickSettings();

  if (!LockScreen.classList.contains("hidden")) {
    return;
  }

  ShowScreen(HomeScreen);
  CurrentApp = null;
});

document
  .getElementById("statusBar")
  .addEventListener("click", OpenQuickSettings);

document
  .getElementById("closeQuickSettings")
  .addEventListener("click", CloseQuickSettings);

document.getElementById("quickSettingsButton").addEventListener("click", () => {
  CloseQuickSettings();
  OpenApp("settings");
});

document.querySelectorAll("[data-toggle]").forEach((Button) => {
  Button.addEventListener("click", () => {
    Button.classList.toggle("active");

    const Setting = Button.dataset.toggle;
    const SettingsToggle = document.querySelector(
      `[data-setting="${Setting}"]`,
    );

    if (SettingsToggle) {
      SettingsToggle.classList.toggle(
        "active",
        Button.classList.contains("active"),
      );
    }

    if (Setting === "airplane" && Button.classList.contains("active")) {
      document.querySelector('[data-toggle="wifi"]').classList.remove("active");
      document
        .querySelector('[data-toggle="bluetooth"]')
        .classList.remove("active");
    }
  });
});

document
  .getElementById("brightnessSlider")
  .addEventListener("input", (Event) => {
    PhoneScreen.style.filter = `brightness(${Event.target.value}%)`;
  });

let TouchStartY = 0;

PhoneScreen.addEventListener("touchstart", (Event) => {
  TouchStartY = Event.touches[0].clientY;
});

PhoneScreen.addEventListener("touchend", (Event) => {
  const TouchEndY = Event.changedTouches[0].clientY;
  const Difference = TouchEndY - TouchStartY;

  if (TouchStartY < 55 && Difference > 70) {
    OpenQuickSettings();
  }

  if (Difference < -70) {
    CloseQuickSettings();
  }
});

LoadVersion();
UpdateClock();
setInterval(UpdateClock, 1000);
