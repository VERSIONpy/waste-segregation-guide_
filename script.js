const METRIC_META = {
  pm25: { label: "PM2.5", color: "#355c52" },
  pm10: { label: "PM10", color: "#7c8d62" },
  no2: { label: "NO2", color: "#a66839" },
  so2: { label: "SO2", color: "#8b6f8d" },
  o3: { label: "O3", color: "#b8913d" },
  co: { label: "CO", color: "#985051" }
};

const CATEGORY_BANDS = [
  {
    max: 50,
    label: "Good",
    className: "aqi-good",
    signal: "Comfortable",
    impactTitle: "Air quality is generally healthy for most people.",
    impactBody: "Outdoor routines can continue normally. Sensitive groups usually face low irritation risk at this level.",
    actions: [
      "Keep regular outdoor activity if the weather feels comfortable.",
      "Use this as a baseline day to compare against worse air episodes.",
      "Ventilate indoor spaces during cleaner parts of the day."
    ]
  },
  {
    max: 100,
    label: "Moderate",
    className: "aqi-moderate",
    signal: "Watchful",
    impactTitle: "Air is acceptable, but some people may notice mild irritation.",
    impactBody: "Children, older adults, and people with asthma may feel the change sooner, especially during longer outdoor exposure.",
    actions: [
      "Reduce prolonged outdoor exertion if coughing or eye irritation starts.",
      "Keep inhalers and routine medication accessible for sensitive groups.",
      "Choose lower-traffic routes for walking or cycling."
    ]
  },
  {
    max: 150,
    label: "Unhealthy for Sensitive Groups",
    className: "aqi-sensitive",
    signal: "Caution",
    impactTitle: "Sensitive groups should begin limiting outdoor strain.",
    impactBody: "People with respiratory or heart conditions may notice symptoms sooner, while the general public may still feel mostly fine.",
    actions: [
      "Shorten outdoor exercise windows for children and sensitive groups.",
      "Keep windows closed during traffic peaks if indoor air already feels dusty.",
      "Watch for wheezing, chest tightness, headaches, or unusual fatigue."
    ]
  },
  {
    max: 200,
    label: "Unhealthy",
    className: "aqi-unhealthy",
    signal: "Protective",
    impactTitle: "A larger share of the population can feel the effects now.",
    impactBody: "Long exposure becomes harder on lungs and the cardiovascular system. Sensitive groups should actively reduce time outside.",
    actions: [
      "Delay outdoor workouts and avoid high-traffic roads when possible.",
      "Limit long periods outside for children, older adults, and people with asthma.",
      "Use a well-fitted mask in heavy traffic or visibly hazy conditions."
    ]
  },
  {
    max: 300,
    label: "Very Unhealthy",
    className: "aqi-very-unhealthy",
    signal: "High Alert",
    impactTitle: "Health effects become more likely for almost everyone.",
    impactBody: "Even healthy adults may feel throat irritation, tiredness, or breathing discomfort during outdoor exposure at this level.",
    actions: [
      "Move workouts indoors and keep outings brief.",
      "Keep indoor air as clean as possible by limiting open windows near traffic corridors.",
      "Check on family members with chronic lung or heart conditions."
    ]
  },
  {
    max: Infinity,
    label: "Hazardous",
    className: "aqi-hazardous",
    signal: "Emergency",
    impactTitle: "This level signals a serious public-health concern.",
    impactBody: "Exposure can affect the broader population, not only vulnerable groups. Staying indoors becomes the safer choice where possible.",
    actions: [
      "Avoid outdoor activity unless absolutely necessary.",
      "Use the strongest available protection if travel is unavoidable.",
      "Follow local public-health advisories and school or work guidance closely."
    ]
  }
];

const state = {
  rows: [],
  city: "",
  metric: "pm25"
};

const ui = {
  citySelect: document.querySelector("#city-select"),
  metricSelect: document.querySelector("#metric-select"),
  dateRange: document.querySelector("#date-range"),
  currentAqi: document.querySelector("#current-aqi"),
  currentCategory: document.querySelector("#current-category"),
  aqiShift: document.querySelector("#aqi-shift"),
  shiftDetail: document.querySelector("#shift-detail"),
  dominantPollutant: document.querySelector("#dominant-pollutant"),
  dominantDetail: document.querySelector("#dominant-detail"),
  healthSignal: document.querySelector("#health-signal"),
  healthDetail: document.querySelector("#health-detail"),
  impactPill: document.querySelector("#impact-pill"),
  impactHeading: document.querySelector("#impact-heading"),
  impactBody: document.querySelector("#impact-body"),
  impactActions: document.querySelector("#impact-actions"),
  cityGrid: document.querySelector("#city-grid")
};

const charts = {
  trend: null,
  pollutant: null,
  category: null
};

function parseCSV(csvText) {
  const [headerLine, ...lines] = csvText.trim().split(/\r?\n/);
  const headers = headerLine.split(",");

  return lines
    .filter(Boolean)
    .map((line) => {
      const values = line.split(",");
      const row = Object.fromEntries(headers.map((header, index) => [header, values[index]]));

      return {
        ...row,
        aqi: Number(row.aqi),
        pm25: Number(row.pm25),
        pm10: Number(row.pm10),
        no2: Number(row.no2),
        so2: Number(row.so2),
        o3: Number(row.o3),
        co: Number(row.co)
      };
    });
}

function getCategory(aqi) {
  return CATEGORY_BANDS.find((band) => aqi <= band.max);
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short"
  }).format(new Date(`${dateString}T00:00:00`));
}

function formatRange(rows) {
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  return `${formatDate(first.date)} - ${formatDate(last.date)}`;
}

function getCities(rows) {
  return [...new Set(rows.map((row) => row.city))].sort((a, b) => a.localeCompare(b));
}

function getRowsForCity(city) {
  return state.rows
    .filter((row) => row.city === city)
    .sort((a, b) => a.date.localeCompare(b.date));
}

function getLatestRowsByCity() {
  const rowsByCity = new Map();

  state.rows.forEach((row) => {
    const existing = rowsByCity.get(row.city);
    if (!existing || row.date > existing.date) {
      rowsByCity.set(row.city, row);
    }
  });

  return [...rowsByCity.values()].sort((a, b) => b.aqi - a.aqi);
}

function getDominantMetric(row) {
  return Object.entries(METRIC_META)
    .map(([key, meta]) => ({ key, label: meta.label, value: row[key] }))
    .sort((a, b) => b.value - a.value)[0];
}

function animateNumber(element, value, { prefix = "", suffix = "", decimals = 0 } = {}) {
  const start = Number(element.dataset.value || 0);
  const end = Number(value);
  const startTime = performance.now();
  const duration = 700;

  function frame(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (end - start) * eased;

    element.textContent = `${prefix}${current.toFixed(decimals)}${suffix}`;

    if (progress < 1) {
      requestAnimationFrame(frame);
    } else {
      element.dataset.value = String(end);
    }
  }

  requestAnimationFrame(frame);
}

function renderSummary(cityRows) {
  const latest = cityRows[cityRows.length - 1];
  const previous = cityRows[cityRows.length - 2] || latest;
  const category = getCategory(latest.aqi);
  const change = latest.aqi - previous.aqi;
  const changeWord = change > 0 ? "rising" : change < 0 ? "easing" : "steady";
  const dominant = getDominantMetric(latest);

  animateNumber(ui.currentAqi, latest.aqi);
  ui.currentCategory.textContent = `${category.label} air quality in ${state.city}`;

  animateNumber(ui.aqiShift, Math.abs(change), { prefix: change > 0 ? "+" : change < 0 ? "-" : "", decimals: 0 });
  ui.shiftDetail.textContent = `${changeWord} compared with the previous day`;

  ui.dominantPollutant.textContent = dominant.label;
  ui.dominantDetail.textContent = `${dominant.value}${dominant.key === "co" ? " mg/m3" : " ug/m3"} on the latest day`;

  ui.healthSignal.textContent = category.signal;
  ui.healthDetail.textContent = `${category.label} conditions suggest a ${category.signal.toLowerCase()} response`;
}

function renderHealthImpact(cityRows) {
  const latest = cityRows[cityRows.length - 1];
  const category = getCategory(latest.aqi);

  ui.impactPill.textContent = `${state.city} • ${category.label}`;
  ui.impactPill.className = `impact-pill ${category.className}`;
  ui.impactHeading.textContent = category.impactTitle;
  ui.impactBody.textContent = category.impactBody;
  ui.impactActions.innerHTML = "";

  category.actions.forEach((action) => {
    const li = document.createElement("li");
    li.textContent = action;
    ui.impactActions.appendChild(li);
  });
}

function renderCityGrid() {
  const latestRows = getLatestRowsByCity();
  ui.cityGrid.innerHTML = "";

  latestRows.forEach((row) => {
    const category = getCategory(row.aqi);
    const dominant = getDominantMetric(row);
    const card = document.createElement("article");
    card.className = "city-card";

    card.innerHTML = `
      <div class="city-card-top">
        <div>
          <h4>${row.city}</h4>
          <p>${category.label} air</p>
        </div>
        <span class="aqi-chip ${category.className}">${row.aqi}</span>
      </div>
      <p>Strongest pollutant: <strong>${dominant.label}</strong></p>
      <p>Latest reading date: ${formatDate(row.date)}</p>
    `;

    card.addEventListener("click", () => {
      state.city = row.city;
      ui.citySelect.value = row.city;
      renderDashboard();
      document.querySelector("#dashboard").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    ui.cityGrid.appendChild(card);
  });
}

function renderTrendChart(cityRows) {
  const metricKey = state.metric;
  const metricMeta = METRIC_META[metricKey];
  const labels = cityRows.map((row) => formatDate(row.date));
  const aqiValues = cityRows.map((row) => row.aqi);
  const metricValues = cityRows.map((row) => row[metricKey]);

  if (!charts.trend) {
    const trendContext = document.querySelector("#trend-chart");
    charts.trend = new Chart(trendContext, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "AQI",
            data: aqiValues,
            borderColor: "#2a4e45",
            backgroundColor: "rgba(42, 78, 69, 0.14)",
            fill: true,
            tension: 0.35,
            pointRadius: 3,
            pointHoverRadius: 5,
            yAxisID: "y"
          },
          {
            label: metricMeta.label,
            data: metricValues,
            borderColor: metricMeta.color,
            backgroundColor: "rgba(166, 104, 57, 0.08)",
            tension: 0.35,
            pointRadius: 3,
            pointHoverRadius: 5,
            yAxisID: "y1"
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: {
              usePointStyle: true,
              boxWidth: 10
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: false
            }
          },
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: "AQI"
            }
          },
          y1: {
            beginAtZero: true,
            position: "right",
            grid: {
              drawOnChartArea: false
            },
            title: {
              display: true,
              text: metricMeta.label
            }
          }
        }
      }
    });
    return;
  }

  charts.trend.data.labels = labels;
  charts.trend.data.datasets[0].data = aqiValues;
  charts.trend.data.datasets[1].data = metricValues;
  charts.trend.data.datasets[1].label = metricMeta.label;
  charts.trend.data.datasets[1].borderColor = metricMeta.color;
  charts.trend.options.scales.y1.title.text = metricMeta.label;
  charts.trend.update();
}

function renderPollutantChart(cityRows) {
  const latest = cityRows[cityRows.length - 1];
  const labels = Object.values(METRIC_META).map((meta) => meta.label);
  const values = Object.keys(METRIC_META).map((key) => latest[key]);
  const colors = Object.values(METRIC_META).map((meta) => meta.color);

  if (!charts.pollutant) {
    const pollutantContext = document.querySelector("#pollutant-chart");
    charts.pollutant = new Chart(pollutantContext, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Latest reading",
            data: values,
            backgroundColor: colors,
            borderRadius: 10
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true
          }
        }
      }
    });
    return;
  }

  charts.pollutant.data.datasets[0].data = values;
  charts.pollutant.update();
}

function renderCategoryChart(cityRows) {
  const counts = CATEGORY_BANDS.map((band) => ({
    label: band.label,
    count: cityRows.filter((row) => getCategory(row.aqi).label === band.label).length,
    color: getComputedStyle(document.documentElement).getPropertyValue(`--${band.className.replace("aqi-", "")}`).trim()
  })).filter((item) => item.count > 0);

  if (!charts.category) {
    const categoryContext = document.querySelector("#category-chart");
    charts.category = new Chart(categoryContext, {
      type: "doughnut",
      data: {
        labels: counts.map((item) => item.label),
        datasets: [
          {
            data: counts.map((item) => item.count),
            backgroundColor: counts.map((item) => item.color),
            borderWidth: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom"
          }
        },
        cutout: "64%"
      }
    });
    return;
  }

  charts.category.data.labels = counts.map((item) => item.label);
  charts.category.data.datasets[0].data = counts.map((item) => item.count);
  charts.category.data.datasets[0].backgroundColor = counts.map((item) => item.color);
  charts.category.update();
}

function renderDashboard() {
  const cityRows = getRowsForCity(state.city);
  renderSummary(cityRows);
  renderHealthImpact(cityRows);
  renderTrendChart(cityRows);
  renderPollutantChart(cityRows);
  renderCategoryChart(cityRows);
}

function populateCitySelect(cities) {
  ui.citySelect.innerHTML = cities.map((city) => `<option value="${city}">${city}</option>`).join("");
}

function setupRevealObserver() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
        }
      });
    },
    { threshold: 0.18 }
  );

  document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
}

async function loadDashboard() {
  const response = await fetch("aqi_data.csv");
  const csvText = await response.text();
  state.rows = parseCSV(csvText);

  const cities = getCities(state.rows);
  state.city = cities.includes("Delhi") ? "Delhi" : cities[0];

  populateCitySelect(cities);
  ui.citySelect.value = state.city;
  ui.dateRange.textContent = formatRange(state.rows);

  renderCityGrid();
  renderDashboard();
}

function wireEvents() {
  ui.citySelect.addEventListener("change", (event) => {
    state.city = event.target.value;
    renderDashboard();
  });

  ui.metricSelect.addEventListener("change", (event) => {
    state.metric = event.target.value;
    renderDashboard();
  });
}

async function init() {
  setupRevealObserver();
  wireEvents();

  if (typeof Chart === "undefined") {
    ui.dateRange.textContent = "Chart library failed to load";
    return;
  }

  try {
    await loadDashboard();
  } catch (error) {
    ui.dateRange.textContent = "Unable to load local CSV data";
    ui.currentCategory.textContent = "Start the Python server to load the dashboard files.";
    console.error(error);
  }
}

init();
