import {
  AppContent,
  StatusOSVersion,
  SettingsState,
  ApplyWallpaper,
  SyncToggles,
  SetSetting,
} from "./state.js";

export function RenderSettings() {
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

  const SavedWallpaper = localStorage.getItem("StatusOSWallpaper") || "default";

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
