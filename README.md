# Atlas Weather

A React and TypeScript weather dashboard for checking a city now, exploring the next 24 hours and comparing seven days of forecasts.

![Atlas Weather showing the Mumbai forecast](preview.png)

## Explore the forecast

Search by city or select **Use my location**. The default example uses live Mumbai data. Star a city to save it on this device. The most recently saved city opens on the next visit.

- Switch the hourly chart between temperature, precipitation probability and wind. Tap a bar or focus it with the keyboard to see the value.
- Select a day to see its sunrise, sunset and forecast summary. The range bars share a common scale across the week.
- Switch between Celsius and Fahrenheit to change wind units too. Refresh requests a new forecast. Times follow the selected location.

## Data and privacy

[Open-Meteo](https://open-meteo.com/) provides forecast and search data with locations from [GeoNames](https://www.geonames.org/). Search terms and forecast coordinates go to the service. Device coordinates are rounded to two decimal places and never saved as favorites. Only explicitly starred cities and unit preferences persist in local storage. No API key is needed for non-commercial use.

## Development

Use Node.js 24 and npm. Run `npm ci` and `npm run dev`. Browser tests require Chrome.

```sh
npm run lint
npm test
npm run build
npm run e2e
```

The tests cover weather codes, invalid data, overnight readings, location permission, recovery after outages and saved preferences. GitHub Actions packages the verified build as atlas-weather. Publish the contents of dist at the root of an HTTPS host to enable geolocation.
