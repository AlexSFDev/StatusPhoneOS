export function InitPhone3D() {
  const Phone = document.querySelector(".phone");
  const Toggle = document.getElementById("phone3DToggle");

  let Is3D = false;
  let IsDragging = false;
  let StartX = 0;
  let StartY = 0;
  let RotationX = 8;
  let RotationY = -18;
  let PreviousX = 0;
  let PreviousY = 0;

  function ApplyRotation() {
    Phone.style.setProperty("--phone-rotate-x", `${RotationX}deg`);
    Phone.style.setProperty("--phone-rotate-y", `${RotationY}deg`);
  }

  Toggle.addEventListener("click", () => {
    Is3D = !Is3D;

    document.body.classList.toggle("phone-3d-mode", Is3D);
    Toggle.classList.toggle("active", Is3D);
    Toggle.setAttribute("aria-pressed", String(Is3D));

    if (Is3D) {
      RotationX = 8;
      RotationY = -18;
      ApplyRotation();
    } else {
      Phone.style.removeProperty("--phone-rotate-x");
      Phone.style.removeProperty("--phone-rotate-y");
    }
  });

  Phone.addEventListener("pointerdown", (Event) => {
    if (!Is3D || Event.button !== 0) {
      return;
    }

    IsDragging = true;
    StartX = Event.clientX;
    StartY = Event.clientY;
    PreviousX = RotationX;
    PreviousY = RotationY;

    Phone.setPointerCapture(Event.pointerId);
  });

  Phone.addEventListener("pointermove", (Event) => {
    if (!IsDragging || !Is3D) {
      return;
    }

    const DifferenceX = Event.clientX - StartX;
    const DifferenceY = Event.clientY - StartY;

    RotationY = PreviousY + DifferenceX * 0.7;
    RotationX = Math.max(-85, Math.min(85, PreviousX - DifferenceY * 0.7));

    Phone.style.transition = "none";
    ApplyRotation();
  });

  function StopDragging() {
    IsDragging = false;

    if (Is3D) {
      Phone.style.transition = "";
    }
  }

  Phone.addEventListener("pointerup", StopDragging);
  Phone.addEventListener("pointercancel", StopDragging);
}
