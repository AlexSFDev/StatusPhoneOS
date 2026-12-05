import {
  LockScreen,
  HomeScreen,
  QuickSettings,
  PhoneScreen,
  CurrentApp,
  SetCurrentApp,
  ShowScreen,
  StopCamera,
  SetTouchStart,
  TouchStartY,
  TouchStartX,
} from "./state.js";

export function OpenQuickSettings() {
  QuickSettings.classList.add("open");
}

export function CloseQuickSettings() {
  QuickSettings.classList.remove("open");
}

export function UnlockPhone() {
  LockScreen.classList.add("unlocking");

  setTimeout(() => {
    LockScreen.classList.remove("unlocking");
    ShowScreen(HomeScreen);
  }, 250);
}

export function GoBack() {
  StopCamera();
  ShowScreen(HomeScreen);
  SetCurrentApp(null);
}

export function GoHome() {
  CloseQuickSettings();

  if (!LockScreen.classList.contains("hidden")) {
    return;
  }

  StopCamera();
  ShowScreen(HomeScreen);
  SetCurrentApp(null);
}

export function HandleTouchStart(Event) {
  SetTouchStart(Event.touches[0].clientY, Event.touches[0].clientX);
}

export function HandleTouchEnd(Event) {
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
}

export function SetBrightness(Value) {
  PhoneScreen.style.filter = `brightness(${Value}%)`;
}
