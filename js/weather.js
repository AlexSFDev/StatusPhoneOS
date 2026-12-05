let WeatherRefreshInterval = null;

export async function LoadWeather() {
  const WeatherText = document.getElementById("weatherText");
  const WeatherButton = document.getElementById("weatherButton");

  if (!navigator.geolocation) {
    WeatherText.textContent = "Location weather unavailable";
    return;
  }

  WeatherButton.textContent = "Getting weather…";
  WeatherButton.disabled = true;

  navigator.geolocation.getCurrentPosition(
    async (Position) => {
      try {
        const Latitude = Position.coords.latitude;
        const Longitude = Position.coords.longitude;

        const Url =
          `https://api.open-meteo.com/v1/forecast?latitude=${Latitude}` +
          `&longitude=${Longitude}&current=temperature_2m,weather_code` +
          `&temperature_unit=celsius`;

        const Response = await fetch(Url);

        if (!Response.ok) {
          throw new Error("Weather request failed");
        }

        const Data = await Response.json();
        const Temperature = Math.round(Data.current.temperature_2m);
        const WeatherCode = Data.current.weather_code;

        const WeatherDescriptions = {
          0: "Clear sky",
          1: "Mostly clear",
          2: "Partly cloudy",
          3: "Overcast",
          45: "Foggy",
          48: "Foggy",
          51: "Light drizzle",
          53: "Drizzle",
          55: "Heavy drizzle",
          61: "Light rain",
          63: "Rain",
          65: "Heavy rain",
          71: "Light snow",
          73: "Snow",
          75: "Heavy snow",
          80: "Rain showers",
          81: "Rain showers",
          82: "Heavy showers",
          95: "Thunderstorm",
          96: "Thunderstorm",
          99: "Thunderstorm",
        };

        WeatherText.textContent =
          `${Temperature}°C · ` +
          `${WeatherDescriptions[WeatherCode] || "Current weather"}`;

        WeatherButton.textContent = "Refresh weather";
      } catch {
        WeatherText.textContent = "Couldn't load weather";
        WeatherButton.textContent = "Try again";
      }

      WeatherButton.disabled = false;
    },
    () => {
      WeatherText.textContent = "Location permission not granted";
      WeatherButton.textContent = "Try weather again";
      WeatherButton.disabled = false;
    },
    {
      enableHighAccuracy: false,
      timeout: 12000,
      maximumAge: 600000,
    },
  );
}

export function StartWeatherAutoRefresh() {
  LoadWeather();

  if (WeatherRefreshInterval) {
    clearInterval(WeatherRefreshInterval);
  }

  WeatherRefreshInterval = setInterval(LoadWeather, 15 * 60 * 1000);
}
