const API_KEY = 'YOUR_OPENWEATHERMAP_API_KEY_HERE'; // Replace with your free API key from openweathermap.org
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

let isMetric = true;
let history = JSON.parse(localStorage.getItem('weatherHistory')) || [];

// DOM Elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const currentLocationBtn = document.getElementById('currentLocationBtn');
const unitsToggle = document.getElementById('unitsToggle');
const clearHistory = document.getElementById('clearHistory');
const themeToggle = document.getElementById('themeToggle');
const loading = document.getElementById('loading');
const error = document.getElementById('error');

// Current weather
const currentCity = document.getElementById('currentCity');
const currentIcon = document.getElementById('currentIcon');
const currentDesc = document.getElementById('currentDesc');
const currentTemp = document.getElementById('currentTemp');
const currentHumidity = document.getElementById('currentHumidity');
const currentWind = document.getElementById('currentWind');

// Sections
const currentWeather = document.getElementById('currentWeather');
const forecastSection = document.getElementById('forecastSection');
const hourlySection = document.getElementById('hourlySection');
const hourlyList = document.getElementById('hourlyList');
const forecastList = document.getElementById('forecastList');
const historyList = document.getElementById('historyList');
const toggleHourly = document.getElementById('toggleHourly');

// Debounce function
function debounce(func, delay) {
    let timeoutId;
    return (...args) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func(...args), delay);
    };
}

// Show loading
function showLoading() {
    loading.classList.remove('hidden');
    error.classList.add('hidden');
    currentWeather.classList.add('hidden');
    forecastSection.classList.add('hidden');
    hourlySection.classList.add('hidden');
}

// Show error
function showError(msg) {
    loading.classList.add('hidden');
    error.textContent = msg;
    error.classList.remove('hidden');
}

// Hide sections
function hideSections() {
    currentWeather.classList.add('hidden');
    forecastSection.classList.add('hidden');
    hourlySection.classList.add('hidden');
}

// Update history UI
function updateHistory() {
    historyList.innerHTML = '';
    history.slice(0, 10).forEach(city => {
        const li = document.createElement('li');
        li.textContent = city;
        li.addEventListener('click', () => searchWeather(city));
        historyList.appendChild(li);
    });
}

// Add to history
function addToHistory(city) {
    if (!history.includes(city)) {
        history.unshift(city);
        localStorage.setItem('weatherHistory', JSON.stringify(history));
        updateHistory();
    }
}

// Get weather icon URL
function getIconUrl(icon) {
    return `https://openweathermap.org/img/wn/${icon}@2x.png`;
}

// Display current weather
function displayCurrent(data, cityName) {
    currentCity.textContent = cityName;
    currentIcon.src = getIconUrl(data.weather[0].icon);
    currentIcon.alt = data.weather[0].description;
    currentDesc.textContent = data.weather[0].description.toUpperCase();
    currentTemp.textContent = `${Math.round(data.main.temp)}${isMetric ? '°C' : '°F'}`;
    currentHumidity.textContent = `Humidity: ${data.main.humidity}%`;
    currentWind.textContent = `Wind: ${data.wind.speed}${isMetric ? ' m/s' : ' mph'}`;
    currentWeather.classList.remove('hidden');
}

// Display 5-day forecast
function displayForecast(forecastData, cityName) {
    forecastList.innerHTML = '';
    // Group by day (5 days)
    const daily = {};
    forecastData.list.forEach(item => {
        const date = new Date(item.dt * 1000).toDateString().split(' ')[0]; // Mon, Tue, etc.
        if (!daily[date]) daily[date] = [];
        daily[date].push(item);
    });

    Object.keys(daily).slice(0, 5).forEach((day, index) => {
        const dayData = daily[day][0]; // First item for day summary (or avg)
        const div = document.createElement('div');
        div.className = 'forecast-day';
        div.innerHTML = `
            <div>${day}</div>
            <img src="${getIconUrl(dayData.weather[0].icon)}" alt="${dayData.weather[0].description}">
            <div class="temp">${Math.round(dayData.main.temp)}${isMetric ? '°C' : '°F'}</div>
            <div>${dayData.weather[0].description}</div>
        `;
        forecastList.appendChild(div);
    });
    forecastSection.classList.remove('hidden');
}

// Display hourly
function displayHourly(forecastData) {
    hourlyList.innerHTML = '';
    forecastData.list.slice(0, 24).forEach(item => { // Next 24 hours
        const time = new Date(item.dt * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        const div = document.createElement('div');
        div.className = 'hourly-item';
        div.innerHTML = `
            <span>${time}</span>
            <img src="${getIconUrl(item.weather[0].icon)}" style="width:30px; height:30px;">
            <span>${Math.round(item.main.temp)}${isMetric ? '°C' : '°F'}</span>
        `;
        hourlyList.appendChild(div);
    });
    hourlySection.classList.remove('hidden');
}

// Search weather by city
async function searchWeather(city) {
    if (!city) return;
    
    showLoading();
    try {
        // Current weather
        const currentRes = await fetch(`${BASE_URL}/weather?q=${city}&appid=${API_KEY}&units=${isMetric ? 'metric' : 'imperial'}`);
        if (!currentRes.ok) throw new Error(`City "${city}" not found`);
        const currentData = await currentRes.json();
        
        // Forecast
        const forecastRes = await fetch(`${BASE_URL}/forecast?q=${city}&appid=${API_KEY}&units=${isMetric ? 'metric' : 'imperial'}`);
        const forecastData = await forecastRes.json();
        
        displayCurrent(currentData, `${city}, ${currentData.sys.country}`);
        displayForecast(forecastData, city);
        displayHourly(forecastData);
        
        addToHistory(city);
    } catch (err) {
        showError(err.message);
    }
}

// Current location
async function getCurrentLocation() {
    if (!navigator.geolocation) {
        showError('Geolocation not supported');
        return;
    }
    
    showLoading();
    navigator.geolocation.getCurrentPosition(async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        
        try {
            // Current by lat/lon
            const currentRes = await fetch(`${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${isMetric ? 'metric' : 'imperial'}`);
            const currentData = await currentRes.json();
            
            // Forecast by lat/lon
            const forecastRes = await fetch(`${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${isMetric ? 'metric' : 'imperial'}`);
            const forecastData = await forecastRes.json();
            
            const cityName = currentData.name;
            displayCurrent(currentData, `${cityName}, ${currentData.sys.country}`);
            displayForecast(forecastData, cityName);
            displayHourly(forecastData);
            
            addToHistory(cityName);
        } catch (err) {
            showError('Failed to fetch current location weather');
        }
    }, () => {
        showError('Location access denied');
    });
}

// Reverse geocode (simple via current weather name)

// Event listeners
searchBtn.addEventListener('click', () => searchWeather(cityInput.value.trim()));
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') searchWeather(cityInput.value.trim());
});

// Debounced input search
const debouncedSearch = debounce(() => searchWeather(cityInput.value.trim()), 500);
cityInput.addEventListener('input', debouncedSearch);

currentLocationBtn.addEventListener('click', getCurrentLocation);

unitsToggle.addEventListener('click', () => {
    isMetric = !isMetric;
    unitsToggle.textContent = isMetric ? 'C | F' : 'F | C';
    // Refetch last city if available
    const lastCity = history[0];
    if (lastCity) searchWeather(lastCity);
});

clearHistory.addEventListener('click', () => {
    history = [];
    localStorage.removeItem('weatherHistory');
    updateHistory();
});

toggleHourly.addEventListener('click', () => {
    hourlyList.classList.toggle('open');
    const icon = toggleHourly.querySelector('i');
    icon.classList.toggle('fa-chevron-down');
    icon.classList.toggle('fa-chevron-up');
});

// Theme toggle
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    const icon = themeToggle.querySelector('i');
    icon.classList.toggle('fa-moon');
    icon.classList.toggle('fa-sun');
    localStorage.setItem('darkMode', document.body.classList.contains('dark'));
});

// Load saved theme
if (localStorage.getItem('darkMode') === 'true' || 
    (!localStorage.getItem('darkMode') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.body.classList.add('dark');
    themeToggle.querySelector('i').classList.replace('fa-moon', 'fa-sun');
}

// Initial history load
updateHistory();

