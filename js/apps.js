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
  SetSetting,
  SettingsState,
} from "./state.js";

import { RenderSettings } from "./settings.js";

const StorageKey = "statusos-app-data";
let WifiEvents = null;
let BluetoothEvents = null;

function LoadData() {
  try {
    return JSON.parse(localStorage.getItem(StorageKey)) || {};
  } catch {
    return {};
  }
}

function SaveData(Data) {
  localStorage.setItem(StorageKey, JSON.stringify(Data));
}

function EscapeHTML(Value) {
  return String(Value).replace(
    /[&<>"']/g,
    (Character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[Character],
  );
}

function ClearRearCamera() {
  document.body.classList.remove("camera-module-active");

  document.querySelectorAll(".camera-optic video").forEach((Video) => {
    Video.srcObject = null;
    Video.remove();
  });
}

function AttachRearCamera(Stream) {
  ClearRearCamera();

  document.body.classList.add("camera-module-active");

  document.querySelectorAll(".camera-optic").forEach((Optic) => {
    const Video = document.createElement("video");

    Video.className = "camera-module-feed";
    Video.autoplay = true;
    Video.muted = true;
    Video.playsInline = true;
    Video.srcObject = Stream;

    Optic.appendChild(Video);
  });
}

function RenderCalculator() {
  AppContent.innerHTML = `
    <section class="calculator-app">
      <div class="calculator-display">
        <div class="calculator-expression" id="calculatorExpression"></div>
        <input id="calculatorResult" value="0" readonly aria-label="Calculator result">
      </div>

      <div class="calculator-keypad">
        ${[
          "AC",
          "⌫",
          "%",
          "÷",
          "7",
          "8",
          "9",
          "×",
          "4",
          "5",
          "6",
          "−",
          "1",
          "2",
          "3",
          "+",
          "±",
          "0",
          ".",
          "=",
        ]
          .map(
            (Key) =>
              `<button type="button" data-calculator-key="${Key}">${Key}</button>`,
          )
          .join("")}
      </div>
    </section>
  `;

  let Expression = "";

  const Result = document.getElementById("calculatorResult");
  const ExpressionDisplay = document.getElementById("calculatorExpression");

  function Update() {
    ExpressionDisplay.textContent = Expression;
    Result.value = Expression || "0";
  }

  function Calculate(Input) {
    const Tokens = Input.match(/(?:\d+\.?\d*|\.\d+)|[()+\-*/%]/g);

    if (!Tokens || Tokens.join("") !== Input.replace(/\s/g, "")) {
      throw new Error("Invalid expression");
    }

    let Position = 0;

    function ParsePrimary() {
      const Token = Tokens[Position++];

      if (Token === "(") {
        const Value = ParseAddSub();

        if (Tokens[Position++] !== ")") {
          throw new Error("Missing closing bracket");
        }

        return Value;
      }

      if (Token === "+" || Token === "-") {
        const Value = ParsePrimary();
        return Token === "-" ? -Value : Value;
      }

      const NumberValue = Number(Token);

      if (!Number.isFinite(NumberValue)) {
        throw new Error("Invalid number");
      }

      return NumberValue;
    }

    function ParseMultiply() {
      let Value = ParsePrimary();

      while (["*", "/", "%"].includes(Tokens[Position])) {
        const Operator = Tokens[Position++];
        const Right = ParsePrimary();

        if (Operator === "*") Value *= Right;
        if (Operator === "/") Value /= Right;
        if (Operator === "%") Value %= Right;
      }

      return Value;
    }

    function ParseAddSub() {
      let Value = ParseMultiply();

      while (["+", "-"].includes(Tokens[Position])) {
        const Operator = Tokens[Position++];
        const Right = ParseMultiply();

        Value = Operator === "+" ? Value + Right : Value - Right;
      }

      return Value;
    }

    const Value = ParseAddSub();

    if (Position !== Tokens.length || !Number.isFinite(Value)) {
      throw new Error("Invalid calculation");
    }

    return Number(Value.toPrecision(12)).toString();
  }

  AppContent.querySelectorAll("[data-calculator-key]").forEach((Button) => {
    Button.addEventListener("click", () => {
      const Key = Button.dataset.calculatorKey;

      if (Key === "AC") {
        Expression = "";
        Update();
        return;
      }

      if (Key === "⌫") {
        Expression = Expression.slice(0, -1);
        Update();
        return;
      }

      if (Key === "±") {
        if (Expression.startsWith("-")) {
          Expression = Expression.slice(1);
        } else if (Expression) {
          Expression = `-(${Expression})`;
        }

        Update();
        return;
      }

      if (Key === "=") {
        try {
          Expression = Calculate(Expression);
          Result.value = Expression;
          ExpressionDisplay.textContent = "";
        } catch {
          Result.value = "Error";
        }

        return;
      }

      const Symbols = { "÷": "/", "×": "*", "−": "-", "%": "%" };
      Expression += Symbols[Key] || Key;
      Update();
    });
  });
}

function RenderCalendar() {
  const Data = LoadData();
  Data.calendar ||= {};

  let Current = new Date();

  AppContent.innerHTML = `
    <section class="calendar-app">
      <div class="calendar-navigation">
        <button id="calendarPrevious" aria-label="Previous month">‹</button>
        <h3 id="calendarMonth"></h3>
        <button id="calendarNext" aria-label="Next month">›</button>
      </div>

      <div class="calendar-weekdays">
        ${["S", "M", "T", "W", "T", "F", "S"].map((Day) => `<span>${Day}</span>`).join("")}
      </div>

      <div class="calendar-days" id="calendarDays"></div>

      <div class="calendar-event-section">
        <h3 id="calendarSelectedDate"></h3>
        <input id="calendarEventInput" maxlength="100" placeholder="Add an event">
        <button id="calendarAddEvent">Add event</button>
        <div id="calendarEventList"></div>
      </div>
    </section>
  `;

  let SelectedDate = Current.toISOString().slice(0, 10);

  function RenderMonth() {
    const Year = Current.getFullYear();
    const Month = Current.getMonth();

    document.getElementById("calendarMonth").textContent =
      Current.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      });

    const FirstDay = new Date(Year, Month, 1).getDay();
    const DaysInMonth = new Date(Year, Month + 1, 0).getDate();
    const Today = new Date().toISOString().slice(0, 10);

    const Days = document.getElementById("calendarDays");
    Days.innerHTML = "";

    for (let I = 0; I < FirstDay; I++) {
      Days.appendChild(document.createElement("span"));
    }

    for (let Day = 1; Day <= DaysInMonth; Day++) {
      const DateKey = `${Year}-${String(Month + 1).padStart(2, "0")}-${String(Day).padStart(2, "0")}`;
      const Button = document.createElement("button");

      Button.textContent = Day;
      Button.className = "calendar-day";

      if (DateKey === Today) Button.classList.add("today");
      if (DateKey === SelectedDate) Button.classList.add("selected");
      if (Data.calendar[DateKey]?.length) Button.classList.add("has-event");

      Button.addEventListener("click", () => {
        SelectedDate = DateKey;
        RenderMonth();
        RenderEvents();
      });

      Days.appendChild(Button);
    }

    RenderEvents();
  }

  function RenderEvents() {
    document.getElementById("calendarSelectedDate").textContent = new Date(
      `${SelectedDate}T12:00:00`,
    ).toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });

    const List = document.getElementById("calendarEventList");
    List.innerHTML = "";

    (Data.calendar[SelectedDate] || []).forEach((Event, Index) => {
      const Row = document.createElement("div");
      Row.className = "calendar-event";
      Row.innerHTML = `
        <span>${EscapeHTML(Event)}</span>
        <button data-event-index="${Index}" aria-label="Delete event">×</button>
      `;

      Row.querySelector("button").addEventListener("click", () => {
        Data.calendar[SelectedDate].splice(Index, 1);
        SaveData(Data);
        RenderMonth();
      });

      List.appendChild(Row);
    });
  }

  document.getElementById("calendarPrevious").addEventListener("click", () => {
    Current = new Date(Current.getFullYear(), Current.getMonth() - 1, 1);
    RenderMonth();
  });

  document.getElementById("calendarNext").addEventListener("click", () => {
    Current = new Date(Current.getFullYear(), Current.getMonth() + 1, 1);
    RenderMonth();
  });

  document.getElementById("calendarAddEvent").addEventListener("click", () => {
    const Input = document.getElementById("calendarEventInput");
    const Value = Input.value.trim();

    if (!Value) return;

    Data.calendar[SelectedDate] ||= [];
    Data.calendar[SelectedDate].push(Value);

    SaveData(Data);
    Input.value = "";
    RenderMonth();
  });

  RenderMonth();
}

function RenderNotes() {
  const Data = LoadData();
  Data.notes ||= [];

  AppContent.innerHTML = `
    <section class="notes-app">
      <button class="notes-new" id="notesNew">＋ New note</button>
      <div class="notes-list" id="notesList"></div>
      <div class="notes-editor" id="notesEditor">
        <input id="notesTitle" maxlength="100" placeholder="Note title">
        <textarea id="notesBody" placeholder="Start writing..."></textarea>
        <button id="notesDelete">Delete note</button>
      </div>
    </section>
  `;

  let ActiveNote = null;

  const List = document.getElementById("notesList");
  const Editor = document.getElementById("notesEditor");
  const Title = document.getElementById("notesTitle");
  const Body = document.getElementById("notesBody");

  function SaveActive() {
    if (!ActiveNote) return;

    ActiveNote.title = Title.value;
    ActiveNote.body = Body.value;
    ActiveNote.updated = Date.now();

    SaveData(Data);
    RenderList();
  }

  function OpenNote(Note) {
    ActiveNote = Note;
    Title.value = Note.title;
    Body.value = Note.body;
    Editor.classList.add("active");
  }

  function RenderList() {
    List.innerHTML = "";

    Data.notes.forEach((Note) => {
      const Button = document.createElement("button");
      Button.className = "notes-item";
      Button.innerHTML = `
        <strong>${EscapeHTML(Note.title || "Untitled")}</strong>
        <span>${EscapeHTML(Note.body.slice(0, 70) || "Empty note")}</span>
      `;

      Button.addEventListener("click", () => OpenNote(Note));
      List.appendChild(Button);
    });
  }

  document.getElementById("notesNew").addEventListener("click", () => {
    const Note = {
      id: crypto.randomUUID(),
      title: "",
      body: "",
      updated: Date.now(),
    };

    Data.notes.unshift(Note);
    SaveData(Data);
    RenderList();
    OpenNote(Note);
    Title.focus();
  });

  Title.addEventListener("input", SaveActive);
  Body.addEventListener("input", SaveActive);

  document.getElementById("notesDelete").addEventListener("click", () => {
    if (!ActiveNote) return;

    Data.notes = Data.notes.filter((Note) => Note.id !== ActiveNote.id);
    ActiveNote = null;
    Editor.classList.remove("active");
    SaveData(Data);
    RenderList();
  });

  RenderList();
}

function RenderMusic() {
  AppContent.innerHTML = `
    <section class="music-app">
      <div class="music-artwork">♫</div>
      <h3 id="musicTitle">No track selected</h3>
      <p id="musicStatus">Choose an audio file from your device</p>

      <input type="file" id="musicFile" accept="audio/*">
      <audio id="musicAudio"></audio>

      <div class="music-controls">
        <button id="musicPlay">Play</button>
        <button id="musicPause">Pause</button>
      </div>

      <input type="range" id="musicProgress" min="0" max="100" value="0">
    </section>
  `;

  const Audio = document.getElementById("musicAudio");
  const FileInput = document.getElementById("musicFile");
  const Title = document.getElementById("musicTitle");
  const Status = document.getElementById("musicStatus");
  const Progress = document.getElementById("musicProgress");

  let AudioURL = null;

  FileInput.addEventListener("change", () => {
    const File = FileInput.files[0];

    if (!File) return;

    if (AudioURL) URL.revokeObjectURL(AudioURL);

    AudioURL = URL.createObjectURL(File);
    Audio.src = AudioURL;
    Title.textContent = File.name;
    Status.textContent = "Ready to play";
  });

  document.getElementById("musicPlay").addEventListener("click", async () => {
    if (!Audio.src) {
      Status.textContent = "Choose a track first";
      return;
    }

    try {
      await Audio.play();
      Status.textContent = "Playing";
    } catch {
      Status.textContent = "Playback could not start";
    }
  });

  document.getElementById("musicPause").addEventListener("click", () => {
    Audio.pause();
    Status.textContent = "Paused";
  });

  Audio.addEventListener("timeupdate", () => {
    if (Audio.duration) {
      Progress.value = (Audio.currentTime / Audio.duration) * 100;
    }
  });

  Progress.addEventListener("input", () => {
    if (Audio.duration) {
      Audio.currentTime = (Progress.value / 100) * Audio.duration;
    }
  });
}

function RenderGallery() {
  AppContent.innerHTML = `
    <section class="gallery-app">
      <label class="gallery-import">
        Add photos
        <input type="file" id="galleryFiles" accept="image/*" multiple>
      </label>
      <div class="gallery-grid" id="galleryGrid"></div>
    </section>
  `;

  const Input = document.getElementById("galleryFiles");
  const Grid = document.getElementById("galleryGrid");
  const ObjectURLs = [];

  Input.addEventListener("change", () => {
    Array.from(Input.files).forEach((File) => {
      if (!File.type.startsWith("image/")) return;

      const URLValue = URL.createObjectURL(File);
      ObjectURLs.push(URLValue);

      const Image = document.createElement("img");
      Image.src = URLValue;
      Image.alt = File.name;
      Image.title = File.name;

      Grid.appendChild(Image);
    });
  });

  AppContent.addEventListener(
    "DOMNodeRemoved",
    () => {
      ObjectURLs.forEach((URLValue) => URL.revokeObjectURL(URLValue));
    },
    { once: true },
  );
}

function RenderFiles() {
  AppContent.innerHTML = `
    <section class="files-app">
      <label class="files-import">
        Browse files
        <input type="file" id="filesInput" multiple>
      </label>
      <div class="files-list" id="filesList">
        <p>Select files to view them here.</p>
      </div>
    </section>
  `;

  document.getElementById("filesInput").addEventListener("change", (Event) => {
    const List = document.getElementById("filesList");
    List.innerHTML = "";

    Array.from(Event.target.files).forEach((File) => {
      const Row = document.createElement("div");
      Row.className = "files-item";

      const Size =
        File.size < 1024 * 1024
          ? `${(File.size / 1024).toFixed(1)} KB`
          : `${(File.size / (1024 * 1024)).toFixed(1)} MB`;

      Row.innerHTML = `
        <span class="files-file-icon">▤</span>
        <span class="files-file-info">
          <strong>${EscapeHTML(File.name)}</strong>
          <small>${EscapeHTML(Size)}</small>
        </span>
      `;

      List.appendChild(Row);
    });
  });
}

function RenderWiFi() {
  AppContent.innerHTML = `
    <section class="connectivity-app">
      <div class="connectivity-hero">
        <div class="connectivity-icon">
          <svg viewBox="0 0 24 24" aria-label="Wi-Fi">
            <path d="M2.5 8.8a15 15 0 0 1 19 0" />
            <path d="M5.5 12a10 10 0 0 1 13 0" />
            <path d="M8.8 15.3a5 5 0 0 1 6.4 0" />
            <circle cx="12" cy="19" r="1" />
          </svg>
        </div>
        <div class="connectivity-hero-info">
          <h3>Wi-Fi</h3>
          <p id="wifiStatus">Checking connection...</p>
        </div>
        <button
          class="connectivity-switch"
          id="wifiSwitch"
          role="switch"
          aria-label="Wi-Fi"
          aria-checked="false"
          disabled
        ></button>
      </div>

      <section class="connectivity-section">
        <div class="connectivity-section-header">
          <h3>Network status</h3>
          <span id="wifiConnectionType">Checking</span>
        </div>

        <div class="connectivity-network" id="wifiConnectionCard">
          <div class="connectivity-item-icon">
            <svg viewBox="0 0 24 24">
              <path d="M2.5 8.8a15 15 0 0 1 19 0" />
              <path d="M5.5 12a10 10 0 0 1 13 0" />
              <path d="M8.8 15.3a5 5 0 0 1 6.4 0" />
              <circle cx="12" cy="19" r="1" />
            </svg>
          </div>
          <div class="connectivity-item-info">
            <strong id="wifiConnectionName">Checking connection</strong>
            <small id="wifiConnectionDetails">Reading browser network status</small>
          </div>
          <div class="connectivity-item-status" id="wifiConnectionIndicator">
            <div class="connectivity-signal">
              <span></span><span></span><span></span><span></span>
            </div>
          </div>
        </div>
      </section>

      <section class="connectivity-section">
        <div class="connectivity-section-header">
          <h3>Browser network information</h3>
        </div>

        <div class="connectivity-network">
          <div class="connectivity-item-icon">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
            </svg>
          </div>
          <div class="connectivity-item-info">
            <strong>Internet status</strong>
            <small id="wifiInternetDetails">Checking...</small>
          </div>
        </div>

        <div class="connectivity-network">
          <div class="connectivity-item-icon">
            <svg viewBox="0 0 24 24">
              <path d="M4 19V5M8 19V9M12 19V3M16 19v-7M20 19v-4" />
            </svg>
          </div>
          <div class="connectivity-item-info">
            <strong>Connection type</strong>
            <small id="wifiTypeDetails">Not available</small>
          </div>
        </div>
      </section>

      <div class="connectivity-footer">
        StatusOS can detect whether this browser is online. Browsers do not
        expose nearby Wi-Fi names, passwords, or system Wi-Fi controls.
        Native Windows integration is required for those features.
      </div>
    </section>
  `;

  const Status = document.getElementById("wifiStatus");
  const ConnectionType = document.getElementById("wifiConnectionType");
  const ConnectionCard = document.getElementById("wifiConnectionCard");
  const ConnectionName = document.getElementById("wifiConnectionName");
  const ConnectionDetails = document.getElementById("wifiConnectionDetails");
  const ConnectionIndicator = document.getElementById(
    "wifiConnectionIndicator",
  );
  const InternetDetails = document.getElementById("wifiInternetDetails");
  const TypeDetails = document.getElementById("wifiTypeDetails");

  if (WifiEvents) {
    WifiEvents.abort();
  }

  WifiEvents = new AbortController();

  function UpdateNetworkStatus() {
    const Online = navigator.onLine;
    const Connection =
      navigator.connection ||
      navigator.mozConnection ||
      navigator.webkitConnection;

    Status.textContent = Online
      ? "Browser reports an online connection"
      : "No connection detected";

    ConnectionType.textContent = Online ? "Online" : "Offline";

    ConnectionCard.classList.toggle("connected", Online);

    ConnectionName.textContent = Online
      ? "Network connection available"
      : "Device appears offline";

    ConnectionDetails.textContent = Online
      ? "The browser can access a network"
      : "Check your device's Wi-Fi or network settings";

    ConnectionIndicator.classList.toggle("online", Online);

    InternetDetails.textContent = Online
      ? "The browser reports that it is online"
      : "The browser reports that it is offline";

    TypeDetails.textContent = Connection
      ? [
          Connection.type,
          Connection.effectiveType,
          Connection.downlink ? `${Connection.downlink} Mbps` : null,
        ]
          .filter(Boolean)
          .join(" · ") || "Connection details unavailable"
      : "Detailed connection information is not supported by this browser";
  }

  window.addEventListener("online", UpdateNetworkStatus, {
    signal: WifiEvents.signal,
  });

  window.addEventListener("offline", UpdateNetworkStatus, {
    signal: WifiEvents.signal,
  });

  const Connection =
    navigator.connection ||
    navigator.mozConnection ||
    navigator.webkitConnection;

  Connection?.addEventListener("change", UpdateNetworkStatus, {
    signal: WifiEvents.signal,
  });

  UpdateNetworkStatus();
}

function RenderBluetooth() {
  AppContent.innerHTML = `
    <section class="connectivity-app">
      <div class="connectivity-hero">
        <div class="connectivity-icon bluetooth-connect-icon">
          <svg viewBox="0 0 24 24" aria-label="Bluetooth">
            <path d="m7 7 10 10-5 4V3l5 4L7 17" />
          </svg>
        </div>
        <div class="connectivity-hero-info">
          <h3>Bluetooth</h3>
          <p id="bluetoothStatus">Checking Bluetooth support...</p>
        </div>
        <button
          class="connectivity-switch"
          id="bluetoothSwitch"
          role="switch"
          aria-label="Bluetooth"
          aria-checked="false"
        ></button>
      </div>

      <section class="connectivity-section">
        <div class="connectivity-section-header">
          <h3>Bluetooth devices</h3>
          <span id="bluetoothDeviceCount">0 connected</span>
        </div>

        <button class="connectivity-action primary" id="bluetoothAddDevice">
          Connect device
        </button>

        <div id="bluetoothDeviceList"></div>
      </section>

      <div class="connectivity-footer" id="bluetoothInfo">
        Connect to compatible Bluetooth Low Energy devices using your
        browser's Bluetooth permission system.
      </div>
    </section>
  `;

  const Switch = document.getElementById("bluetoothSwitch");
  const Status = document.getElementById("bluetoothStatus");
  const List = document.getElementById("bluetoothDeviceList");
  const Count = document.getElementById("bluetoothDeviceCount");
  const AddButton = document.getElementById("bluetoothAddDevice");
  const Info = document.getElementById("bluetoothInfo");

  if (BluetoothEvents) {
    BluetoothEvents.abort();
  }

  BluetoothEvents = new AbortController();

  const Devices = new Map();
  const DeviceListeners = new Set();

  function UpdateSwitch() {
    const Enabled = SettingsState.bluetooth;

    Switch.classList.toggle("active", Enabled);
    Switch.setAttribute("aria-checked", String(Enabled));

    List.style.opacity = Enabled ? "1" : "0.45";
    List.style.pointerEvents = Enabled ? "auto" : "none";

    AddButton.disabled = !Enabled || !navigator.bluetooth;

    if (!Enabled) {
      Status.textContent = "Bluetooth is disabled in StatusOS";
    } else if (!navigator.bluetooth) {
      Status.textContent = "Web Bluetooth is unavailable";
    } else {
      Status.textContent = "Bluetooth is enabled";
    }
  }

  function GetDeviceStatus(Device) {
    return Device.gatt?.connected ? "Connected" : "Paired in browser";
  }

  function RenderDevices() {
    const DeviceArray = Array.from(Devices.values());
    const ConnectedCount = DeviceArray.filter(
      (Device) => Device.gatt?.connected,
    ).length;

    Count.textContent = `${ConnectedCount} connected`;

    if (!DeviceArray.length) {
      List.innerHTML = `
        <div class="connectivity-empty">
          No browser-authorized Bluetooth devices yet.
          Select Connect device to choose a compatible device.
        </div>
      `;
      return;
    }

    List.innerHTML = DeviceArray.map((Device) => {
      const Connected = Boolean(Device.gatt?.connected);

      return `
        <div class="connectivity-device-row">
          <div class="connectivity-item-icon">
            <svg viewBox="0 0 24 24">
              <path d="m7 7 10 10-5 4V3l5 4L7 17" />
            </svg>
          </div>
          <div class="connectivity-item-info">
            <strong>${EscapeHTML(Device.name || "Bluetooth device")}</strong>
            <small>${Connected ? "Connected through GATT" : "Browser-authorized device"}</small>
          </div>
          <button
            class="connectivity-action ${Connected ? "primary" : ""}"
            data-bluetooth-device="${EscapeHTML(Device.id)}"
          >
            ${Connected ? "Disconnect" : "Connect"}
          </button>
        </div>
      `;
    }).join("");

    List.querySelectorAll("[data-bluetooth-device]").forEach((Button) => {
      Button.addEventListener("click", async () => {
        const Device = Devices.get(Button.dataset.bluetoothDevice);

        if (!Device || !SettingsState.bluetooth) return;

        Button.disabled = true;

        try {
          if (Device.gatt?.connected) {
            Device.gatt.disconnect();
            Status.textContent = `Disconnected from ${Device.name || "device"}`;
          } else {
            if (!Device.gatt) {
              Status.textContent =
                "This device does not expose a Web Bluetooth GATT connection.";
              return;
            }

            await Device.gatt.connect();

            Status.textContent = `Connected to ${Device.name || "device"}`;
          }
        } catch (Error) {
          Status.textContent =
            Error.name === "NotFoundError"
              ? "Bluetooth device was not found"
              : Error.name === "NotSupportedError"
                ? "This device is not supported by Web Bluetooth"
                : "Bluetooth connection failed";
        } finally {
          RenderDevices();
        }
      });
    });
  }

  function AddDevice(Device) {
    if (!Device || Devices.has(Device.id)) return;

    Devices.set(Device.id, Device);

    if (!DeviceListeners.has(Device.id)) {
      Device.addEventListener("gattserverdisconnected", RenderDevices, {
        signal: BluetoothEvents.signal,
      });

      DeviceListeners.add(Device.id);
    }
  }

  async function LoadAuthorizedDevices() {
    if (!navigator.bluetooth?.getDevices) {
      Info.textContent =
        "This browser does not support loading previously authorized Bluetooth devices. Use Connect device to choose one.";
      return;
    }

    try {
      const AuthorizedDevices = await navigator.bluetooth.getDevices();

      AuthorizedDevices.forEach(AddDevice);
      RenderDevices();
    } catch {
      Info.textContent =
        "Previously authorized devices could not be loaded. You can still use Connect device.";
    }
  }

  AddButton.addEventListener("click", async () => {
    if (!SettingsState.bluetooth || !navigator.bluetooth) return;

    try {
      Status.textContent = "Choose a Bluetooth device...";

      const Device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ["battery_service", "device_information"],
      });

      AddDevice(Device);
      RenderDevices();

      Status.textContent = `Added ${Device.name || "Bluetooth device"}`;

      if (Device.gatt) {
        try {
          await Device.gatt.connect();
          Status.textContent = `Connected to ${Device.name || "device"}`;
        } catch {
          Status.textContent =
            "Device was selected, but its GATT connection could not be established.";
        }
      } else {
        Status.textContent =
          "Device was selected. This device does not expose a Web Bluetooth GATT connection.";
      }

      RenderDevices();
    } catch (Error) {
      Status.textContent =
        Error.name === "NotFoundError"
          ? "No device selected"
          : Error.name === "SecurityError"
            ? "Bluetooth requires HTTPS or localhost"
            : "Bluetooth device request failed";
    }
  });

  Switch.addEventListener("click", () => {
    const Enabled = !SettingsState.bluetooth;

    SetSetting("bluetooth", Enabled);

    if (!Enabled) {
      Devices.forEach((Device) => {
        if (Device.gatt?.connected) {
          Device.gatt.disconnect();
        }
      });
    }

    UpdateSwitch();
    RenderDevices();
  });

  if (!navigator.bluetooth) {
    AddButton.disabled = true;
    Info.textContent =
      "Web Bluetooth is not available here. Use a supported Chromium browser over HTTPS or localhost.";
  } else {
    LoadAuthorizedDevices();
  }

  UpdateSwitch();
  RenderDevices();
}

export function OpenApp(AppName) {
  StopCamera();
  ClearRearCamera();

  SetCurrentApp(AppName);
  ShowScreen(AppScreen);
  AppContent.innerHTML = "";

  const AppNames = {
    settings: "Settings",
    about: "About",
    phone: "Phone",
    camera: "Camera",
    calculator: "Calculator",
    calendar: "Calendar",
    notes: "Notes",
    music: "Music",
    gallery: "Gallery",
    files: "Files",
    wifi: "Wi-Fi",
    bluetooth: "Bluetooth",
  };

  AppTitle.textContent = AppNames[AppName] || "App";

  if (AppName === "settings") {
    RenderSettings();
  }

  if (AppName === "about") {
    AppContent.innerHTML = `
      <div class="about-card">
        <h3>StatusOS</h3>
        <p>Version ${EscapeHTML(StatusOSVersion)}</p>
        <p>A personal operating system project.</p>
        <p>Built from the ground up.</p>
        <p>Lock Screen & Personalisation Update</p>
      </div>
    `;
  }

  if (AppName === "phone") {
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
    AppContent.innerHTML = `
      <section class="camera-app">
        <div class="camera-preview" id="cameraPreview">Camera preview</div>
        <button class="prototype-button" id="startCamera">Start camera</button>
        <button class="prototype-button" id="stopCamera">Stop camera</button>
        <p id="cameraStatus">Camera access requires your permission.</p>
      </section>
    `;

    document
      .getElementById("startCamera")
      .addEventListener("click", async () => {
        const CameraStatus = document.getElementById("cameraStatus");

        if (!navigator.mediaDevices?.getUserMedia) {
          CameraStatus.textContent =
            "Camera access requires HTTPS or localhost.";
          return;
        }

        try {
          const Stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" } },
            audio: false,
          });

          SetCameraStream(Stream);

          const Video = document.createElement("video");
          Video.autoplay = true;
          Video.playsInline = true;
          Video.muted = true;
          Video.srcObject = Stream;

          const Preview = document.getElementById("cameraPreview");
          Preview.innerHTML = "";
          Preview.appendChild(Video);

          AttachRearCamera(Stream);
          CameraStatus.textContent = "Camera is active.";
        } catch {
          CameraStatus.textContent = "Permission denied or camera unavailable.";
        }
      });

    document.getElementById("stopCamera").addEventListener("click", () => {
      StopCamera();
      ClearRearCamera();

      document.getElementById("cameraPreview").textContent = "Camera preview";
      document.getElementById("cameraStatus").textContent = "Camera stopped.";
    });
  }

  if (AppName === "calculator") RenderCalculator();
  if (AppName === "calendar") RenderCalendar();
  if (AppName === "notes") RenderNotes();
  if (AppName === "music") RenderMusic();
  if (AppName === "gallery") RenderGallery();
  if (AppName === "files") RenderFiles();
  if (AppName === "wifi") RenderWiFi();
  if (AppName === "bluetooth") RenderBluetooth();
}
