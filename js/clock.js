export function UpdateClock() {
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
