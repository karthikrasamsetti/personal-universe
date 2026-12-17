export type WeatherSnapshot = {
  city: string;
  temperatureC: number;
  apparentC: number;
  humidity: number;
  windKmh: number;
  condition: string;
  isDay: boolean;
};

function describeWeatherCode(code: number): string {
  if (code === 0) return "Clear Sky";
  if (code <= 3) return "Partly Cloudy";
  if (code <= 48) return "Misty / Fog";
  if (code <= 57) return "Light Drizzle";
  if (code <= 67) return "Rain";
  if (code <= 77) return "Snow";
  if (code <= 82) return "Rain Showers";
  if (code >= 95) return "Thunderstorm";
  return "Coastal Breeze";
}

export async function getLiveCityWeather(
  city = "Kakinada"
): Promise<WeatherSnapshot | null> {
  try {
    // Default coordinates for Kakinada, AP (16.9891, 82.2475)
    let lat = 16.9891;
    let lon = 82.2475;
    let resolvedName = city;

    if (city.toLowerCase() !== "kakinada") {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
        { next: { revalidate: 3600 } }
      );
      if (geoRes.ok) {
        const geo = await geoRes.json();
        if (geo?.results?.[0]) {
          lat = geo.results[0].latitude;
          lon = geo.results[0].longitude;
          resolvedName = geo.results[0].name;
        }
      }
    }

    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m&timezone=Asia%2FKolkata`,
      { next: { revalidate: 900 } }
    );
    if (!weatherRes.ok) return null;

    const w = await weatherRes.json();
    const cur = w?.current;
    if (!cur) return null;

    return {
      city: resolvedName,
      temperatureC: Math.round(Number(cur.temperature_2m ?? 28)),
      apparentC: Math.round(Number(cur.apparent_temperature ?? 30)),
      humidity: Math.round(Number(cur.relative_humidity_2m ?? 65)),
      windKmh: Math.round(Number(cur.wind_speed_10m ?? 10)),
      condition: describeWeatherCode(Number(cur.weather_code ?? 1)),
      isDay: Boolean(cur.is_day ?? 1),
    };
  } catch {
    return null;
  }
}
