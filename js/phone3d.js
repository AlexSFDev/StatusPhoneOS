export function InitPhone3D() {
  const Phone = document.querySelector(".phone");
  const Toggle = document.getElementById("phone3DToggle");

  if (!Phone || !Toggle) {
    return;
  }

  const Root = document.body;
  const Screen = Phone.querySelector(".screen");
  const BackPlate = Phone.querySelector(".phone-back");
  const ReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const Config = {
    DefaultX: 8,
    DefaultY: -18,
    Depth: 36,
    Layers: 36,
    MaxTilt: 85,
    DragThreshold: 6,
    Sensitivity: 0.5,
    Friction: 3.2,
    MinZoom: 0.5,
    MaxZoom: 1.8,
    Perspective: 1800,
    IdleDelay: 2200,
  };

  const ToRad = Math.PI / 180;
  const Clamp = (Value, Min, Max) => Math.min(Max, Math.max(Min, Value));

  function BuildGeometry() {
    Phone.querySelectorAll(".phone-side").forEach((Side) => Side.remove());

    const Body = document.createElement("div");
    Body.className = "phone-body";
    Body.setAttribute("aria-hidden", "true");

    const Span = Config.Depth - 1;

    for (let I = 0; I < Config.Layers; I++) {
      const T = I / (Config.Layers - 1);
      const Layer = document.createElement("span");

      Layer.className = "phone-layer";
      Layer.style.setProperty(
        "--shade",
        (0.55 * (1 - Math.sin(T * Math.PI) ** 0.6)).toFixed(3),
      );
      Layer.style.transform = `translateZ(${((T - 0.5) * Span).toFixed(2)}px)`;

      if (I === Config.Layers - 1) {
        Layer.classList.add("phone-layer-front");
      }

      Body.appendChild(Layer);
    }

    const Buttons = [
      ["right", "volume-up", 145, 39],
      ["right", "volume-down", 190, 39],
      ["right", "power", 245, 58],
    ];

    Buttons.forEach(([Side, Name, Top, Height]) => {
      const Button = document.createElement("span");

      Button.className = `phone-button phone-button-${Side} phone-button-${Name}`;
      Button.style.top = `${Top}px`;
      Button.style.height = `${Height}px`;

      const Cap = document.createElement("span");
      Cap.className = "phone-button-cap";

      Button.appendChild(Cap);
      Body.appendChild(Button);
    });

    Phone.prepend(Body);
  }

  function MakeOverlay(ClassName, Parent) {
    if (!Parent) {
      return null;
    }

    const Element = document.createElement("div");
    Element.className = ClassName;
    Element.setAttribute("aria-hidden", "true");
    Parent.appendChild(Element);
    return Element;
  }

  const ScreenGlare = MakeOverlay("screen-glare", Screen);
  const BackGlare = MakeOverlay("back-glare", BackPlate);

  const GroundShadow = document.createElement("div");
  GroundShadow.className = "phone-ground-shadow";
  GroundShadow.setAttribute("aria-hidden", "true");
  Root.prepend(GroundShadow);

  const Controls = document.createElement("div");
  Controls.className = "phone-3d-controls";
  Controls.innerHTML = `
    <button type="button" data-action="flip">Flip</button>
    <button type="button" data-action="reset">Reset view</button>
    <span>Drag to rotate · Scroll to zoom</span>
  `;
  Root.appendChild(Controls);

  BuildGeometry();

  let Active = false;

  let Rx = 0;
  let Ry = 0;
  let Scale = 1;
  let Roll = 0;

  let Tx = 0;
  let Ty = 0;
  let TScale = 1;

  let Vx = 0;
  let Vy = 0;

  let Presence = 0;
  let Idle = 0;
  let Zoom = 1;
  let Fit = 1;

  let Pending = false;
  let Dragging = false;
  let PointerId = null;
  let StartX = 0;
  let StartY = 0;
  let LastX = 0;
  let LastY = 0;
  let LastMoveTime = 0;
  let LastInteract = 0;
  let SuppressClick = false;

  let FrameId = 0;
  let LastFrame = 0;

  function Touch() {
    LastInteract = performance.now();
  }

  function ComputeFit() {
    const Width = Phone.offsetWidth || 340;
    const Height = Phone.offsetHeight || 690;
    const Next = Math.min(
      1,
      (window.innerWidth - 32) / Width,
      (window.innerHeight - 150) / Height,
    );
    Fit = Math.max(0.35, Next);
  }

  function WrapAngle(Degrees) {
    return ((((Degrees + 180) % 360) + 360) % 360) - 180;
  }

  function SetGlare(Element, Angle, XTilt, Opacity) {
    if (!Element) {
      return;
    }

    Element.style.setProperty("--glare-x", `${(55 - Angle * 0.9).toFixed(1)}%`);
    Element.style.setProperty("--glare-y", `${(30 - XTilt * 0.9).toFixed(1)}%`);
    Element.style.opacity = Opacity.toFixed(3);
  }

  function Render(Now, SwayX, SwayY, Bob) {
    const ViewX = Rx + SwayX;
    const ViewY = Ry + SwayY;

    Phone.style.transform =
      `perspective(${Config.Perspective}px) ` +
      `translate3d(0, ${Bob.toFixed(2)}px, 0) ` +
      `scale(${Scale.toFixed(4)}) ` +
      `rotateZ(${Roll.toFixed(2)}deg) ` +
      `rotateX(${ViewX.toFixed(3)}deg) ` +
      `rotateY(${ViewY.toFixed(3)}deg)`;

    const Facing = Math.cos(ViewX * ToRad) * Math.cos(ViewY * ToRad);
    const Wrapped = WrapAngle(ViewY);
    const BackAngle = Wrapped > 0 ? Wrapped - 180 : Wrapped + 180;

    SetGlare(ScreenGlare, Wrapped, ViewX, Clamp(Facing, 0, 1) * 0.95);
    SetGlare(BackGlare, BackAngle, ViewX, Clamp(-Facing, 0, 1) * 0.95);

    const WidthFactor =
      Math.abs(Math.cos(ViewY * ToRad)) +
      0.17 * Math.abs(Math.sin(ViewY * ToRad));
    const ShadowX = window.innerWidth / 2;
    const ShadowY = window.innerHeight / 2 + 345 * Scale + 30;
    const ShadowOpacity =
      Presence * 0.85 * (1 - Math.abs(Math.sin(ViewX * ToRad)) * 0.5);

    GroundShadow.style.transform =
      `translate3d(${ShadowX.toFixed(1)}px, ${ShadowY.toFixed(1)}px, 0) ` +
      `translate(-50%, -50%) scale(${(WidthFactor * Scale + 0.05).toFixed(3)}, ${Scale.toFixed(3)})`;
    GroundShadow.style.opacity = ShadowOpacity.toFixed(3);
  }

  function Frame(Now) {
    FrameId = 0;

    const Dt = Clamp((Now - LastFrame) / 1000, 0.001, 0.05);
    LastFrame = Now;

    const Reduced = ReducedMotion.matches;

    if (Active && !Dragging && !Reduced && (Vx !== 0 || Vy !== 0)) {
      Ty += Vy * Dt;
      Tx += Vx * Dt;

      if (Math.abs(Tx) > Config.MaxTilt) {
        Tx = Clamp(Tx, -Config.MaxTilt, Config.MaxTilt);
        Vx = 0;
      }

      const Decay = Math.exp(-Config.Friction * Dt);
      Vx *= Decay;
      Vy *= Decay;

      if (Math.abs(Vx) < 0.4) Vx = 0;
      if (Math.abs(Vy) < 0.4) Vy = 0;
    }

    if (Dragging && Now - LastMoveTime > 50) {
      const Decay = Math.exp(-Dt * 18);
      Vx *= Decay;
      Vy *= Decay;
    }

    const Follow = Reduced ? 1 : 1 - Math.exp(-Dt * (Dragging ? 30 : 10));
    Rx += (Tx - Rx) * Follow;
    Ry += (Ty - Ry) * Follow;
    Scale += (TScale - Scale) * (Reduced ? 1 : 1 - Math.exp(-Dt * 9));

    const RollTarget = Reduced ? 0 : Clamp(-Vy * 0.012, -5, 5);
    Roll += (RollTarget - Roll) * (Reduced ? 1 : 1 - Math.exp(-Dt * 8));

    Presence += ((Active ? 1 : 0) - Presence) * (1 - Math.exp(-Dt * 6));

    const CanIdle =
      Active &&
      !Dragging &&
      !Reduced &&
      Now - LastInteract > Config.IdleDelay &&
      Vx === 0 &&
      Vy === 0;

    Idle += ((CanIdle ? 1 : 0) - Idle) * (1 - Math.exp(-Dt * 1.4));

    const SwayX = Math.sin(Now / 2300 + 1) * 1.1 * Idle;
    const SwayY = Math.sin(Now / 1700) * 2 * Idle;
    const Bob = Math.sin(Now / 1300) * 4 * Idle;

    Render(Now, SwayX, SwayY, Bob);

    if (!Active) {
      const Settled =
        Math.abs(Tx - Rx) < 0.05 &&
        Math.abs(Ty - Ry) < 0.05 &&
        Math.abs(TScale - Scale) < 0.002 &&
        Math.abs(Roll) < 0.05 &&
        Presence < 0.01 &&
        Idle < 0.01;

      if (Settled) {
        Finalize();
        return;
      }
    }

    FrameId = requestAnimationFrame(Frame);
  }

  function StartLoop() {
    if (FrameId) {
      return;
    }

    LastFrame = performance.now();
    FrameId = requestAnimationFrame(Frame);
  }

  function Finalize() {
    Root.classList.remove("phone-3d-on");

    Phone.style.transform = "";
    Phone.classList.remove("is-dragging");

    GroundShadow.style.opacity = "0";
    [ScreenGlare, BackGlare].forEach((Glare) => {
      if (Glare) {
        Glare.style.opacity = "0";
      }
    });

    Rx = Ry = Tx = Ty = Roll = Idle = Presence = Vx = Vy = 0;
    Scale = TScale = 1;
  }

  function Enter() {
    if (Active) {
      return;
    }

    Active = true;
    Zoom = 1;
    ComputeFit();

    Root.classList.add("phone-3d-on", "phone-3d-mode");
    Toggle.classList.add("active");
    Toggle.setAttribute("aria-pressed", "true");

    Tx = Config.DefaultX;
    Ty = Config.DefaultY;
    TScale = Fit;
    Vx = 0;
    Vy = 0;

    Touch();
    StartLoop();
  }

  function Exit() {
    if (!Active) {
      return;
    }

    Active = false;
    EndDrag();

    Root.classList.remove("phone-3d-mode");
    Toggle.classList.remove("active");
    Toggle.setAttribute("aria-pressed", "false");

    Vx = 0;
    Vy = 0;
    Zoom = 1;
    Tx = 0;
    Ty = Math.round(Ty / 360) * 360;
    TScale = 1;

    StartLoop();
  }

  function ResetView() {
    Vx = 0;
    Vy = 0;
    Zoom = 1;
    Tx = Config.DefaultX;
    Ty = Config.DefaultY + Math.round((Ty - Config.DefaultY) / 360) * 360;
    TScale = Fit;
    Touch();
  }

  function FlipView() {
    Vx = 0;
    Vy = 0;
    Tx = Config.DefaultX;
    Ty = (Math.round((Ty - Config.DefaultY) / 180) + 1) * 180 + Config.DefaultY;
    Touch();
  }

  Toggle.addEventListener("click", () => {
    if (Active) {
      Exit();
    } else {
      Enter();
    }
  });

  Controls.addEventListener("click", (Evt) => {
    const Button = Evt.target.closest("button[data-action]");

    if (!Button) {
      return;
    }

    if (Button.dataset.action === "flip") {
      FlipView();
    } else {
      ResetView();
    }
  });

  Phone.addEventListener("pointerdown", (Evt) => {
    if (!Active || PointerId !== null) {
      return;
    }

    if (Evt.pointerType === "mouse" && Evt.button !== 0) {
      return;
    }

    if (Evt.target.closest("input, textarea, select, [data-no-rotate]")) {
      return;
    }

    if (Evt.pointerType !== "mouse" && Evt.target.closest(".app-content")) {
      return;
    }

    PointerId = Evt.pointerId;
    Pending = true;
    Dragging = false;
    StartX = LastX = Evt.clientX;
    StartY = LastY = Evt.clientY;
    Vx = 0;
    Vy = 0;
    Touch();
  });

  Phone.addEventListener("pointermove", (Evt) => {
    if (Evt.pointerId !== PointerId) {
      return;
    }

    if (Pending) {
      const Moved = Math.hypot(Evt.clientX - StartX, Evt.clientY - StartY);

      if (Moved < Config.DragThreshold) {
        return;
      }

      Pending = false;
      Dragging = true;
      LastMoveTime = performance.now();
      Phone.classList.add("is-dragging");

      try {
        Phone.setPointerCapture(Evt.pointerId);
      } catch (Error_) {}
    }

    if (!Dragging) {
      return;
    }

    const Now = performance.now();
    const MoveDt = Math.max(0.001, (Now - LastMoveTime) / 1000);
    const DiffX = Evt.clientX - LastX;
    const DiffY = Evt.clientY - LastY;

    const DeltaY = DiffX * Config.Sensitivity;
    const DeltaX = -DiffY * Config.Sensitivity;

    Ty += DeltaY;
    Tx = Clamp(Tx + DeltaX, -Config.MaxTilt, Config.MaxTilt);

    Vy = Clamp(Vy * 0.5 + (DeltaY / MoveDt) * 0.5, -900, 900);
    Vx = Clamp(Vx * 0.5 + (DeltaX / MoveDt) * 0.5, -900, 900);

    LastX = Evt.clientX;
    LastY = Evt.clientY;
    LastMoveTime = Now;
    Touch();
  });

  function EndDrag(Evt) {
    if (Evt && Evt.pointerId !== PointerId) {
      return;
    }

    if (PointerId === null) {
      return;
    }

    const WasDragging = Dragging;

    try {
      Phone.releasePointerCapture(PointerId);
    } catch (Error_) {}

    PointerId = null;
    Pending = false;
    Dragging = false;
    Phone.classList.remove("is-dragging");

    if (WasDragging) {
      SuppressClick = true;
      setTimeout(() => {
        SuppressClick = false;
      }, 60);

      if (performance.now() - LastMoveTime > 80 || ReducedMotion.matches) {
        Vx = 0;
        Vy = 0;
      }

      Touch();
    }
  }

  Phone.addEventListener("pointerup", EndDrag);
  Phone.addEventListener("pointercancel", EndDrag);
  Phone.addEventListener("lostpointercapture", EndDrag);
  window.addEventListener("blur", () => EndDrag());

  Phone.addEventListener(
    "click",
    (Evt) => {
      if (SuppressClick) {
        Evt.stopPropagation();
        Evt.preventDefault();
        SuppressClick = false;
      }
    },
    true,
  );

  Phone.addEventListener("dblclick", (Evt) => {
    if (!Active || Evt.target.closest(".screen")) {
      return;
    }

    ResetView();
  });

  window.addEventListener(
    "wheel",
    (Evt) => {
      if (!Active || Evt.target.closest(".app-content")) {
        return;
      }

      Evt.preventDefault();
      Zoom = Clamp(
        Zoom * Math.exp(-Evt.deltaY * 0.0015),
        Config.MinZoom,
        Config.MaxZoom,
      );
      TScale = Fit * Zoom;
      Touch();
    },
    { passive: false },
  );

  window.addEventListener("keydown", (Evt) => {
    if (!Active || Evt.metaKey || Evt.ctrlKey || Evt.altKey) {
      return;
    }

    if (Evt.target.closest?.("input, textarea, select")) {
      return;
    }

    const Step = Evt.shiftKey ? 45 : 15;
    let Handled = true;

    switch (Evt.key) {
      case "ArrowLeft":
        Ty -= Step;
        break;
      case "ArrowRight":
        Ty += Step;
        break;
      case "ArrowUp":
        Tx = Clamp(Tx + Step, -Config.MaxTilt, Config.MaxTilt);
        break;
      case "ArrowDown":
        Tx = Clamp(Tx - Step, -Config.MaxTilt, Config.MaxTilt);
        break;
      case "f":
      case "F":
        FlipView();
        break;
      case "r":
      case "R":
        ResetView();
        break;
      case "Escape":
        Exit();
        break;
      default:
        Handled = false;
    }

    if (Handled) {
      Evt.preventDefault();
      Vx = 0;
      Vy = 0;
      Touch();
    }
  });

  window.addEventListener("resize", () => {
    ComputeFit();

    if (Active) {
      TScale = Fit * Zoom;
    }
  });

  ComputeFit();
}
