const LockScreen = document.getElementById("lockScreen");
const HomeScreen = document.getElementById("homeScreen");
const AppScreen = document.getElementById("appScreen");
const AppTitle = document.getElementById("appTitle");
const AppContent = document.getElementById("appContent");
const QuickSettings = document.getElementById("quickSettings");
const PhoneScreen = document.getElementById("phoneScreen");

let StatusOSVersion = "";
let CurrentApp = null;
let TouchStartY = 0;
let TouchStartX = 0;
let CameraStream = null;
let DialNumber = "";

const SettingsState = {
  wifi: true,
  bluetooth: true,
  airplane: false,
};

const Wallpapers = {
  default: "wallpaper-default",
  red: "wallpaper-red",
  blue: "wallpaper-blue",
  purple: "wallpaper-purple",
};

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
  } catch {
    StatusOSVersion = "Unavailable";
  }

  document.querySelectorAll("[data-version]").forEach((Element) => {
    Element.textContent = StatusOSVersion;
  });

  document.title = `StatusOS v${StatusOSVersion}`;

  if (CurrentApp) {
    OpenApp(CurrentApp);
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

function StopCamera() {
  if (CameraStream) {
    CameraStream.getTracks().forEach((Track) => Track.stop());
    CameraStream = null;
  }
}

function SyncToggles() {
  document.querySelectorAll("[data-toggle]").forEach((Button) => {
    Button.classList.toggle("active", SettingsState[Button.dataset.toggle]);
  });

  document.querySelectorAll("[data-setting]").forEach((Button) => {
    Button.classList.toggle("active", SettingsState[Button.dataset.setting]);
  });
}

function SetSetting(Setting, Enabled) {
  SettingsState[Setting] = Enabled;

  if (Setting === "airplane" && Enabled) {
    SettingsState.wifi = false;
    SettingsState.bluetooth = false;
  }

  if ((Setting === "wifi" || Setting === "bluetooth") && Enabled) {
    SettingsState.airplane = false;
  }

  SyncToggles();
}

function ApplyWallpaper(Wallpaper) {
  const WallpaperClass = Wallpapers[Wallpaper] || Wallpapers.default;

  LockScreen.classList.remove(...Object.values(Wallpapers));
  LockScreen.classList.add(WallpaperClass);

  localStorage.setItem("StatusOSWallpaper", Wallpaper);
}

function LoadWallpaper() {
  const SavedWallpaper = localStorage.getItem("StatusOSWallpaper") || "default";
  ApplyWallpaper(SavedWallpaper);
}

function OpenApp(AppName) {
  StopCamera();
  CurrentApp = AppName;
  ShowScreen(AppScreen);
  AppContent.innerHTML = "";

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
          <button class="toggle" data-setting="wifi" aria-label="Toggle Wi-Fi"></button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-label">Bluetooth</div>
            <div class="settings-description">Connect nearby devices</div>
          </div>
          <button class="toggle" data-setting="bluetooth" aria-label="Toggle Bluetooth"></button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-label">Airplane Mode</div>
            <div class="settings-description">Disable wireless features</div>
          </div>
          <button class="toggle" data-setting="airplane" aria-label="Toggle Airplane Mode"></button>
        </div>
      </div>

      <div class="settings-section">
        <h3>Personalisation</h3>
        <div class="settings-label">Lock Screen Wallpaper</div>
        <div class="settings-description">Choose your StatusOS background</div>
        <div class="wallpaper-grid">
          <button class="wallpaper-option wallpaper-default" data-wallpaper="default" aria-label="Default wallpaper"></button>
          <button class="wallpaper-option wallpaper-red" data-wallpaper="red" aria-label="Red wallpaper"></button>
          <button class="wallpaper-option wallpaper-blue" data-wallpaper="blue" aria-label="Blue wallpaper"></button>
          <button class="wallpaper-option wallpaper-purple" data-wallpaper="purple" aria-label="Purple wallpaper"></button>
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
        SetSetting(
          Button.dataset.setting,
          !SettingsState[Button.dataset.setting],
        );
      });
    });

    const SavedWallpaper =
      localStorage.getItem("StatusOSWallpaper") || "default";

    AppContent.querySelectorAll("[data-wallpaper]").forEach((Button) => {
      Button.classList.toggle(
        "selected",
        Button.dataset.wallpaper === SavedWallpaper,
      );

      Button.addEventListener("click", () => {
        ApplyWallpaper(Button.dataset.wallpaper);

        AppContent.querySelectorAll("[data-wallpaper]").forEach((Option) => {
          Option.classList.toggle("selected", Option === Button);
        });
      });
    });

    SyncToggles();
  }

  if (AppName === "about") {
    AppTitle.textContent = "About";

    AppContent.innerHTML = `
      <div class="about-card">
        <h3>StatusOS</h3>
        <p>Version ${StatusOSVersion}</p>
        <p>A personal operating system project.</p>
        <p>Built from the ground up.</p>
        <p>Lock Screen & Personalisation Update</p>
      </div>
    `;
  }

  if (AppName === "phone") {
    AppTitle.textContent = "Phone";

    AppContent.innerHTML = `
      <div class="prototype-card">
        <p>StatusOS Phone prototype</p>
        <div class="dial-display" id="dialDisplay">Enter number</div>
        <div class="dial-pad">
          ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"]
            .map(
              (Number) =>
                `<button class="dial-key" data-number="${Number}">${Number}</button>`,
            )
            .join("")}
        </div>
        <button class="prototype-button" id="callButton">Simulate call</button>
        <p id="callStatus">Calls are simulated in this browser prototype.</p>
      </div>
    `;

    AppContent.querySelectorAll("[data-number]").forEach((Button) => {
      Button.addEventListener("click", () => {
        DialNumber += Button.dataset.number;
        document.getElementById("dialDisplay").textContent = DialNumber;
      });
    });

    document.getElementById("callButton").addEventListener("click", () => {
      document.getElementById("callStatus").textContent = DialNumber
        ? `Simulating a call to ${DialNumber}…`
        : "Enter a number first.";
    });
  }

  if (AppName === "camera") {
    AppTitle.textContent = "Camera";

    AppContent.innerHTML = `
      <div class="prototype-card">
        <div class="camera-preview" id="cameraPreview">
          Camera preview
        </div>
        <button class="prototype-button" id="startCamera">Start camera</button>
        <button class="prototype-button" id="stopCamera">Stop camera</button>
        <p id="cameraStatus">Camera access requires your permission.</p>
      </div>
    `;

    document
      .getElementById("startCamera")
      .addEventListener("click", async () => {
        const CameraStatus = document.getElementById("cameraStatus");

        if (!navigator.mediaDevices?.getUserMedia) {
          CameraStatus.textContent =
            "Camera access is unavailable. Use HTTPS or localhost.";
          return;
        }

        try {
          CameraStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });

          const Video = document.createElement("video");
          Video.autoplay = true;
          Video.playsInline = true;
          Video.srcObject = CameraStream;

          const Preview = document.getElementById("cameraPreview");
          Preview.innerHTML = "";
          Preview.appendChild(Video);

          CameraStatus.textContent = "Camera is active.";
        } catch {
          CameraStatus.textContent =
            "Camera permission was denied or the camera is unavailable.";
        }
      });

    document.getElementById("stopCamera").addEventListener("click", () => {
      StopCamera();
      document.getElementById("cameraPreview").textContent = "Camera preview";
      document.getElementById("cameraStatus").textContent = "Camera stopped.";
    });
  }
}

function OpenQuickSettings() {
  QuickSettings.classList.add("open");
}

function CloseQuickSettings() {
  QuickSettings.classList.remove("open");
}

function UnlockPhone() {
  LockScreen.classList.add("unlocking");

  setTimeout(() => {
    LockScreen.classList.remove("unlocking");
    ShowScreen(HomeScreen);
  }, 250);
}

async function LoadWeather() {
  const WeatherText = document.getElementById("weatherText");
  const WeatherButton = document.getElementById("weatherButton");

  if (!navigator.geolocation) {
    WeatherText.textContent = "Location weather unavailable";
    return;
  }

  WeatherButton.textContent = "Getting weather…";
  WeatherButton.disabled = true;

  navigator.geolocation.getCurrentPosition(
    async (Position) => {
      try {
        const Latitude = Position.coords.latitude;
        const Longitude = Position.coords.longitude;

        const Url =
          `https://api.open-meteo.com/v1/forecast?latitude=${Latitude}` +
          `&longitude=${Longitude}&current=temperature_2m,weather_code` +
          `&temperature_unit=celsius`;

        const Response = await fetch(Url);

        if (!Response.ok) {
          throw new Error("Weather request failed");
        }

        const Data = await Response.json();
        const Temperature = Math.round(Data.current.temperature_2m);
        const WeatherCode = Data.current.weather_code;

        const WeatherDescriptions = {
          0: "Clear sky",
          1: "Mostly clear",
          2: "Partly cloudy",
          3: "Overcast",
          45: "Foggy",
          48: "Foggy",
          51: "Light drizzle",
          53: "Drizzle",
          55: "Heavy drizzle",
          61: "Light rain",
          63: "Rain",
          65: "Heavy rain",
          71: "Light snow",
          73: "Snow",
          75: "Heavy snow",
          80: "Rain showers",
          81: "Rain showers",
          82: "Heavy showers",
          95: "Thunderstorm",
          96: "Thunderstorm",
          99: "Thunderstorm",
        };

        WeatherText.textContent = `${Temperature}°C · ${WeatherDescriptions[WeatherCode] || "Current weather"}`;

        WeatherButton.textContent = "Refresh weather";
      } catch {
        WeatherText.textContent = "Couldn't load weather";
        WeatherButton.textContent = "Try again";
      }

      WeatherButton.disabled = false;
    },
    () => {
      WeatherText.textContent = "Location permission not granted";
      WeatherButton.textContent = "Try weather again";
      WeatherButton.disabled = false;
    },
    {
      enableHighAccuracy: false,
      timeout: 12000,
      maximumAge: 600000,
    },
  );
}

document.getElementById("unlockButton")?.addEventListener("click", UnlockPhone);

document
  .getElementById("fingerprintButton")
  .addEventListener("click", (Event) => {
    Event.currentTarget.classList.remove("unlocking");
    void Event.currentTarget.offsetWidth;
    Event.currentTarget.classList.add("unlocking");
    UnlockPhone();
  });

document.getElementById("phoneShortcut").addEventListener("click", () => {
  OpenApp("phone");
});

document.getElementById("cameraShortcut").addEventListener("click", () => {
  OpenApp("camera");
});

document.getElementById("weatherButton").addEventListener("click", LoadWeather);

document.querySelectorAll("[data-app]").forEach((Button) => {
  Button.addEventListener("click", () => {
    OpenApp(Button.dataset.app);
  });
});

document.getElementById("backButton").addEventListener("click", () => {
  StopCamera();
  ShowScreen(HomeScreen);
  CurrentApp = null;
});

document.getElementById("homeButton").addEventListener("click", () => {
  CloseQuickSettings();

  if (!LockScreen.classList.contains("hidden")) {
    return;
  }

  StopCamera();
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
    SetSetting(Button.dataset.toggle, !SettingsState[Button.dataset.toggle]);
  });
});

document
  .getElementById("brightnessSlider")
  .addEventListener("input", (Event) => {
    PhoneScreen.style.filter = `brightness(${Event.target.value}%)`;
  });

PhoneScreen.addEventListener("touchstart", (Event) => {
  TouchStartY = Event.touches[0].clientY;
  TouchStartX = Event.touches[0].clientX;
});

PhoneScreen.addEventListener("touchend", (Event) => {
  const TouchEndY = Event.changedTouches[0].clientY;
  const TouchEndX = Event.changedTouches[0].clientX;
  const DifferenceY = TouchEndY - TouchStartY;
  const DifferenceX = TouchEndX - TouchStartX;

  if (!LockScreen.classList.contains("hidden") && DifferenceY < -65) {
    UnlockPhone();
    return;
  }

  if (TouchStartY < 55 && DifferenceY > 70) {
    OpenQuickSettings();
  }

  if (DifferenceY < -70) {
    CloseQuickSettings();
  }

  if (Math.abs(DifferenceX) > 100 && QuickSettings.classList.contains("open")) {
    CloseQuickSettings();
  }
});

LoadVersion();
LoadWallpaper();
SyncToggles();
UpdateClock();
setInterval(UpdateClock, 1000);
