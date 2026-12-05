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

const StorageKey = "statusos-app-data";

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
}
