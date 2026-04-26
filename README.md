# Air Pollution Awareness Dashboard

A dynamic public-awareness website that explains air pollution in a clearer, more human way through charts, short summaries, and health guidance.

## Live Site

[Netlify deployment](https://waste-segregation-guide.netlify.app)

## Project Overview

This project transforms a pre-collected AQI CSV dataset into an interactive browser dashboard. Instead of presenting only raw numbers, it helps users understand:

- how AQI changes over time
- which pollutant is strongest on a given day
- how multiple cities compare
- what the current air quality level means for everyday health decisions

The interface is designed to feel atmospheric and intentional, with natural colors inspired by air, dust, haze, and sky conditions instead of a generic app template.

## Features

- CSV-based AQI dataset stored locally
- Dynamic city filter
- Pollutant selector for focused comparison
- AQI trend chart with pollutant overlay
- Latest pollutant snapshot chart
- AQI category distribution chart
- Plain-language health impact guidance
- City comparison cards based on the latest readings
- Responsive layout for desktop and mobile
- Lightweight Python server for local viewing

## Tech Stack

- HTML
- CSS
- Vanilla JavaScript
- Chart.js
- Python
- Netlify

## Project Structure

```text
.
|-- app.py
|-- aqi_data.csv
|-- index.html
|-- script.js
|-- styles.css
|-- netlify.toml
`-- README.md
```

## Local Setup

Because the dashboard loads CSV data in the browser, it should be served over HTTP instead of opening `index.html` directly.

```bash
python app.py
```

Then open:

```text
http://127.0.0.1:8000
```

## Deployment Notes

This project is deployed as a static site on Netlify.

- Build command: none
- Publish directory: `.`

## Dataset Note

The included AQI CSV is a demonstration dataset for education and interface storytelling. It is meant to show how the dashboard works rather than serve as a live environmental data feed.

## License

This project is intended for educational and portfolio use.
