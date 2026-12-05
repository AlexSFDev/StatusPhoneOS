import {
  CurrentApp,
  SetStatusOSVersion,
  LoadWallpaper,
  SyncToggles,
  SetSetting,
  SettingsState,
} from "./state.js";

import { UpdateClock } from "./clock.js";
import { LoadWeather, StartWeatherAutoRefresh } from "./weather.js";
import { OpenApp } from "./apps.js";
import { InitPhone3D } from "./phone3d.js";

import {
  OpenQuickSettings,
  CloseQuickSettings,
  UnlockPhone,
  GoBack,
  GoHome,
  HandleTouchStart,
  HandleTouchEnd,
  SetBrightness,
} from "./navigation.js";

async function LoadVersion() {
  let Version = "Unavailable";

  try {
    const Response = await fetch("./version.txt", {
      cache: "no-store",
    });

    if (!Response.ok) {
      throw new Error("Could not load version.txt");
    }

    Version = (await Response.text()).trim();

    if (!Version) {
      throw new Error("Version file is empty");
    }
  } catch {
    Version = "Unavailable";
  }

  SetStatusOSVersion(Version);

  document.querySelectorAll("[data-version]").forEach((Element) => {
    Element.textContent = Version;
  });

  document.title = `StatusOS v${Version}`;

  if (CurrentApp) {
    OpenApp(CurrentApp);
  }
}

document.getElementById("unlockButton")?.addEventListener("click", UnlockPhone);

document
  .getElementById("fingerprintButton")
  ?.addEventListener("click", (Event) => {
    Event.currentTarget.classList.remove("unlocking");
    void Event.currentTarget.offsetWidth;
    Event.currentTarget.classList.add("unlocking");

    UnlockPhone();
  });

document.getElementById("phoneShortcut")?.addEventListener("click", () => {
  OpenApp("phone");
});

document.getElementById("cameraShortcut")?.addEventListener("click", () => {
  OpenApp("camera");
});

document
  .getElementById("weatherButton")
  ?.addEventListener("click", LoadWeather);

document.querySelectorAll("[data-app]").forEach((Button) => {
  Button.addEventListener("click", () => {
    OpenApp(Button.dataset.app);
  });
});

document.getElementById("backButton")?.addEventListener("click", GoBack);
document.getElementById("homeButton")?.addEventListener("click", GoHome);

document
  .getElementById("statusBar")
  ?.addEventListener("click", OpenQuickSettings);

document
  .getElementById("closeQuickSettings")
  ?.addEventListener("click", CloseQuickSettings);

document
  .getElementById("quickSettingsButton")
  ?.addEventListener("click", () => {
    CloseQuickSettings();
    OpenApp("settings");
  });

document.querySelectorAll("[data-toggle]").forEach((Button) => {
  Button.addEventListener("click", () => {
    const Setting = Button.dataset.toggle;

    CloseQuickSettings();

    if (Setting === "wifi" || Setting === "bluetooth") {
      OpenApp(Setting);
      return;
    }

    SetSetting(Setting, !SettingsState[Setting]);
  });
});

document
  .getElementById("brightnessSlider")
  ?.addEventListener("input", (Event) => {
    SetBrightness(Event.target.value);
  });

const PhoneScreen = document.getElementById("phoneScreen");

PhoneScreen?.addEventListener("touchstart", HandleTouchStart);
PhoneScreen?.addEventListener("touchend", HandleTouchEnd);

LoadVersion();
LoadWallpaper();
SyncToggles();
UpdateClock();
InitPhone3D();

setInterval(UpdateClock, 1000);

StartWeatherAutoRefresh();
