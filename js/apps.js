import {
  AppScreen,
  AppTitle,
  AppContent,
  StatusOSVersion,
  SetCurrentApp,
  SetDialNumber,
  DialNumber,
  ShowScreen,
  StopCamera,
  SetCameraStream,
} from "./state.js";

import { RenderSettings } from "./settings.js";

export function OpenApp(AppName) {
  StopCamera();
  SetCurrentApp(AppName);
  ShowScreen(AppScreen);
  AppContent.innerHTML = "";

  if (AppName === "settings") {
    AppTitle.textContent = "Settings";
    RenderSettings();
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
    SetDialNumber("");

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
        SetDialNumber(DialNumber + Button.dataset.number);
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
          const Stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });

          SetCameraStream(Stream);

          const Video = document.createElement("video");
          Video.autoplay = true;
          Video.playsInline = true;
          Video.srcObject = Stream;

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
