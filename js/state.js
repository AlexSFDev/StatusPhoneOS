export const LockScreen = document.getElementById("lockScreen");
export const HomeScreen = document.getElementById("homeScreen");
export const AppScreen = document.getElementById("appScreen");
export const AppTitle = document.getElementById("appTitle");
export const AppContent = document.getElementById("appContent");
export const QuickSettings = document.getElementById("quickSettings");
export const PhoneScreen = document.getElementById("phoneScreen");

export let StatusOSVersion = "";
export let CurrentApp = null;
export let CameraStream = null;
export let DialNumber = "";

export let TouchStartY = 0;
export let TouchStartX = 0;

export const SettingsState = {
  wifi: true,
  bluetooth: true,
  airplane: false,
};

export const Wallpapers = {
  default: "wallpaper-default",
  red: "wallpaper-red",
  blue: "wallpaper-blue",
  purple: "wallpaper-purple",
};

export function SetStatusOSVersion(Version) {
  StatusOSVersion = Version;
}

export function SetCurrentApp(AppName) {
  CurrentApp = AppName;
}

export function SetDialNumber(Number) {
  DialNumber = Number;
}

export function SetTouchStart(Y, X) {
  TouchStartY = Y;
  TouchStartX = X;
}

export function ShowScreen(Screen) {
  LockScreen.classList.add("hidden");
  HomeScreen.classList.add("hidden");
  AppScreen.classList.add("hidden");

  Screen.classList.remove("hidden");
}

export function StopCamera() {
  if (CameraStream) {
    CameraStream.getTracks().forEach((Track) => Track.stop());
    CameraStream = null;
  }
}

export function SetCameraStream(Stream) {
  CameraStream = Stream;
}

export function SyncToggles() {
  document.querySelectorAll("[data-toggle]").forEach((Button) => {
    Button.classList.toggle("active", SettingsState[Button.dataset.toggle]);
  });

  document.querySelectorAll("[data-setting]").forEach((Button) => {
    Button.classList.toggle("active", SettingsState[Button.dataset.setting]);
  });
}

export function SetSetting(Setting, Enabled) {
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

export function ApplyWallpaper(Wallpaper) {
  const WallpaperClass = Wallpapers[Wallpaper] || Wallpapers.default;

  LockScreen.classList.remove(...Object.values(Wallpapers));
  LockScreen.classList.add(WallpaperClass);

  localStorage.setItem("StatusOSWallpaper", Wallpaper);
}

export function LoadWallpaper() {
  const SavedWallpaper = localStorage.getItem("StatusOSWallpaper") || "default";

  ApplyWallpaper(SavedWallpaper);
}
