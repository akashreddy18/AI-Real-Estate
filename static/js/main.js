// --- GLOBAL INITIALIZATION & COMMON FEATURES ---
let compareList = [];

document.addEventListener('DOMContentLoaded', function() {
    initTheme();
    initCommonSearch();
});

// 1. Theme Management (Dark / Light Mode Toggle)
function initTheme() {
    const themeToggleBtn = document.querySelector('.theme-toggle-btn');
    if (!themeToggleBtn) return;
    
    // Check local storage or system preference
    const savedTheme = localStorage.getItem('theme') || 'dark';
    
    if (savedTheme === 'light') {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    } else {
        document.body.classList.add('dark-theme');
        document.body.classList.remove('light-theme');
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
    }
    
    themeToggleBtn.addEventListener('click', function() {
        if (document.body.classList.contains('dark-theme')) {
            document.body.classList.remove('dark-theme');
            document.body.classList.add('light-theme');
            themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
            localStorage.setItem('theme', 'light');
        } else {
            document.body.classList.add('dark-theme');
            document.body.classList.remove('light-theme');
            themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
            localStorage.setItem('theme', 'dark');
        }
        
        // Redraw dashboard charts if they exist to match theme styles
        if (typeof window.cityRatesChart !== 'undefined') {
            window.cityRatesChart.options.scales.x.grid.color = getGridColor();
            window.cityRatesChart.options.scales.y.grid.color = getGridColor();
            window.cityRatesChart.options.scales.x.ticks.color = getTextColor();
            window.cityRatesChart.options.scales.y.ticks.color = getTextColor();
            window.cityRatesChart.update();
        }
    });
}

function getGridColor() {
    return document.body.classList.contains('light-theme') ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.05)';
}

function getTextColor() {
    return document.body.classList.contains('light-theme') ? '#475569' : '#9ca3af';
}

// 2. Global Mock Search Handler
function initCommonSearch() {
    const searchInput = document.querySelector('.search-bar-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter' && this.value.trim() !== '') {
                // If on listings page, update listing search filter, else redirect
                if (window.location.pathname === '/listings') {
                    const filterCity = document.getElementById('filter-city');
                    if (filterCity) {
                        filterCity.value = ""; // Search all
                        // Gather input as general text filter or just search
                        fetchProperties(1);
                    }
                } else {
                    window.location.href = `/listings?query=${encodeURIComponent(this.value)}`;
                }
            }
        });
    }
}

// 3. Dynamic Localities Loader
function setupDynamicLocalities(citySelectId, localitySelectId) {
    const citySelect = document.getElementById(citySelectId);
    const localitySelect = document.getElementById(localitySelectId);
    
    if (!citySelect || !localitySelect) return;
    
    citySelect.addEventListener('change', function() {
        const city = this.value;
        if (!city) {
            localitySelect.innerHTML = '<option value="" disabled selected>Select Locality</option>';
            localitySelect.disabled = true;
            return;
        }
        
        localitySelect.disabled = true;
        localitySelect.innerHTML = '<option value="">Loading localities...</option>';
        
        fetch(`/api/localities?city=${encodeURIComponent(city)}`)
            .then(res => res.json())
            .then(data => {
                if (data.error) {
                    localitySelect.innerHTML = '<option value="">Failed to load</option>';
                    return;
                }
                
                let options = `<option value="">All Localities</option>`;
                if (citySelectId === 'predict-city') {
                    // prediction requires specific locality
                    options = `<option value="" disabled selected>Select Locality</option>`;
                }
                
                data.localities.forEach(loc => {
                    options += `<option value="${loc}">${loc}</option>`;
                });
                
                localitySelect.innerHTML = options;
                localitySelect.disabled = false;
            })
            .catch(err => {
                console.error('Error fetching localities:', err);
                localitySelect.innerHTML = '<option value="">Error loading localities</option>';
            });
    });
}

// 4. Generate Dynamic Premium CSS Gradients for property cards
const CARD_GRADIENTS = {
    "Bangalore": "linear-gradient(135deg, #4f46e5 0%, #06b6d4 100%)", // Indigo to Cyan
    "Mumbai": "linear-gradient(135deg, #059669 0%, #10b981 100%)",    // Emerald
    "Delhi NCR": "linear-gradient(135deg, #d97706 0%, #f59e0b 100%)", // Amber/Orange
    "Pune": "linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)",      // Violet
    "Hyderabad": "linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)", // Blue
    "Chennai": "linear-gradient(135deg, #dc2626 0%, #f87171 100%)"    // Red/Rose
};

function getCityGradient(city) {
    return CARD_GRADIENTS[city] || "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)";
}

function buildPropertyCardHtml(prop) {
    const gradient = getCityGradient(prop.City);
    const isCompared = compareList.some(item => item.Property_ID === prop.Property_ID);
    const activeClass = isCompared ? 'compared-active' : '';
    
    return `
        <div class="property-card glass animated fadeIn" id="card-${prop.Property_ID}">
            <div class="card-media" style="background: ${gradient}">
                <div class="media-gradient-overlay"></div>
                <div class="card-tags">
                    <span class="tag-city">${prop.City}</span>
                    <span class="tag-type">${prop.Property_Type}</span>
                </div>
                <span class="price-tag">${prop.Price_Formatted}</span>
            </div>
            
            <div class="card-content">
                <span class="prop-locality"><i class="fa-solid fa-location-dot"></i> ${prop.Locality}</span>
                <h3 class="prop-title" title="${prop.Title}">${prop.Title}</h3>
                
                <div class="prop-specs">
                    <div class="spec-item">
                        <i class="fa-solid fa-bed spec-icon"></i>
                        <span>${prop.BHK} BHK</span>
                    </div>
                    <div class="spec-item">
                        <i class="fa-solid fa-bath spec-icon"></i>
                        <span>${prop.Bathrooms} Bath</span>
                    </div>
                    <div class="spec-item">
                        <i class="fa-solid fa-maximize spec-icon"></i>
                        <span>${prop.Area_SqFt} sqft</span>
                    </div>
                    <div class="spec-item">
                        <i class="fa-solid fa-calendar-day spec-icon"></i>
                        <span>${prop.Property_Age} yrs</span>
                    </div>
                </div>
                
                <div class="card-footer-actions">
                    <span class="rate-text">₹ ${(prop.Rate_SqFt || Math.round((prop.Price_Lakhs * 100000) / prop.Area_SqFt)).toLocaleString()}/sqft</span>
                    <div style="display: flex; gap: 8px; align-items: center;">
                        <button class="btn-compare-checkbox ${activeClass}" data-id="${prop.Property_ID}" onclick="handleCompareClick(event, '${prop.Property_ID}', '${prop.Title.replace(/'/g, "\\'")}', '${prop.Price_Formatted}', '${prop.Locality}', '${prop.City}', ${prop.BHK}, ${prop.Bathrooms}, ${prop.Area_SqFt}, ${prop.Property_Age}, '${prop.Furnishing}', '${prop.Property_Type}', ${prop.Rate_SqFt || Math.round((prop.Price_Lakhs * 100000) / prop.Area_SqFt)})" title="Add to compare">
                            <i class="fa-solid fa-code-compare"></i> Compare
                        </button>
                        <a href="/predict?city=${encodeURIComponent(prop.City)}&locality=${encodeURIComponent(prop.Locality)}&type=${encodeURIComponent(prop.Property_Type)}&bhk=${prop.BHK}&bath=${prop.Bathrooms}&area=${prop.Area_SqFt}&furnishing=${encodeURIComponent(prop.Furnishing)}&age=${prop.Property_Age}" class="btn-card-link">
                            AI Value <i class="fa-solid fa-angle-right"></i>
                        </a>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// --- MARKET DASHBOARD PAGE LOGIC ---

function initDashboard() {
    // Current date presentation
    const dateEl = document.getElementById('current-date');
    if (dateEl) {
        const d = new Date();
        const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        dateEl.innerHTML = `<i class="fa-regular fa-calendar"></i> ${months[d.getMonth()]} ${d.getFullYear()}`;
    }
    
    // Fetch statistics
    fetch('/api/market-stats')
        .then(res => res.json())
        .then(data => {
            if (data.error) return;
            
            // Populate metrics
            document.getElementById('stat-avg-price').innerText = data.summary.avg_price_formatted;
            document.getElementById('stat-avg-rate').innerText = `₹ ${data.summary.avg_rate_sqft.toLocaleString()}/sqft`;
            document.getElementById('stat-total-listings').innerText = data.summary.total_listings.toLocaleString();
            document.getElementById('stat-premium-ratio').innerText = `${data.summary.premium_percentage}%`;
            
            // Populate featured list
            const container = document.getElementById('featured-properties-container');
            if (container) {
                container.innerHTML = '';
                data.featured.forEach(prop => {
                    container.innerHTML += buildPropertyCardHtml(prop);
                });
            }
            
            // Draw Charts
            renderDashboardCharts(data);
        })
        .catch(err => console.error("Error loading dashboard metrics:", err));
}

function renderDashboardCharts(data) {
    const isDark = !document.body.classList.contains('light-theme');
    const textThemeColor = getTextColor();
    const gridThemeColor = getGridColor();
    
    // 1. Avg rates per sqft by City
    const cityLabels = data.cities.map(c => c.City);
    const cityRates = data.cities.map(c => c.avg_rate_sqft);
    
    const ctxRates = document.getElementById('chart-city-rates').getContext('2d');
    window.cityRatesChart = new Chart(ctxRates, {
        type: 'bar',
        data: {
            labels: cityLabels,
            datasets: [{
                label: 'Avg Rate (INR / SqFt)',
                data: cityRates,
                backgroundColor: [
                    'rgba(99, 102, 241, 0.75)',  // Indigo
                    'rgba(16, 185, 129, 0.75)',  // Emerald
                    'rgba(245, 158, 11, 0.75)',  // Amber
                    'rgba(139, 92, 246, 0.75)',  // Violet
                    'rgba(59, 130, 246, 0.75)',  // Blue
                    'rgba(239, 68, 68, 0.75)'    // Red
                ],
                borderColor: [
                    '#6366f1', '#10b981', '#f59e0b', '#8b5cf6', '#3b82f6', '#ef4444'
                ],
                borderWidth: 1.5,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { color: gridThemeColor },
                    ticks: { color: textThemeColor }
                },
                y: {
                    grid: { color: gridThemeColor },
                    ticks: { color: textThemeColor }
                }
            }
        }
    });
    
    // 2. BHK configuration distribution (Donut Chart)
    const bhkLabels = Object.keys(data.bhk).map(k => `${k} BHK`);
    const bhkValues = Object.values(data.bhk);
    
    const ctxBhk = document.getElementById('chart-bhk-dist').getContext('2d');
    new Chart(ctxBhk, {
        type: 'doughnut',
        data: {
            labels: bhkLabels,
            datasets: [{
                data: bhkValues,
                backgroundColor: [
                    'rgba(99, 102, 241, 0.75)',
                    'rgba(16, 185, 129, 0.75)',
                    'rgba(139, 92, 246, 0.75)',
                    'rgba(245, 158, 11, 0.75)'
                ],
                borderColor: isDark ? '#0f1524' : '#ffffff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textThemeColor, boxWidth: 12 }
                }
            }
        }
    });
    
    // 3. Property Type distribution (Pie Chart)
    const typeLabels = Object.keys(data.property_types);
    const typeValues = Object.values(data.property_types);
    
    const ctxType = document.getElementById('chart-type-dist').getContext('2d');
    new Chart(ctxType, {
        type: 'pie',
        data: {
            labels: typeLabels,
            datasets: [{
                data: typeValues,
                backgroundColor: [
                    'rgba(59, 130, 246, 0.75)', // Blue
                    'rgba(16, 185, 129, 0.75)', // Emerald
                    'rgba(139, 92, 246, 0.75)', // Violet
                    'rgba(245, 158, 11, 0.75)'  // Amber
                ],
                borderColor: isDark ? '#0f1524' : '#ffffff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textThemeColor, boxWidth: 12 }
                }
            }
        }
    });
}

// --- PROPERTY SEARCH & LISTINGS PAGE LOGIC ---

let currentFilters = {};

function initListings() {
    setupDynamicLocalities('filter-city', 'filter-locality');
    
    const filterForm = document.getElementById('filter-form');
    const resetBtn = document.getElementById('btn-reset-filters');
    const sortSelect = document.getElementById('sort-select');
    
    // Load initial cities into dropdown
    fetch('/api/listings?limit=1')
        .then(res => res.json())
        .then(data => {
            const citySelect = document.getElementById('filter-city');
            if (citySelect && data.cities) {
                // Keep the "All Cities" option, add others
                data.cities.forEach(c => {
                    const opt = document.createElement('option');
                    opt.value = c;
                    opt.innerText = c;
                    citySelect.appendChild(opt);
                });
            }
            
            // Check query strings for redirection parameters
            parseQueryStringParams();
            
            // Fetch properties initially
            fetchProperties(1);
        });
        
    // Listen to form submit
    if (filterForm) {
        filterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const formData = new FormData(filterForm);
            currentFilters = {};
            
            for (let [key, val] of formData.entries()) {
                if (val !== "") {
                    currentFilters[key] = val;
                }
            }
            
            fetchProperties(1);
        });
    }
    
    // Listen to Reset button
    if (resetBtn) {
        resetBtn.addEventListener('click', function() {
            filterForm.reset();
            // Manually trigger locality reset
            const localitySelect = document.getElementById('filter-locality');
            if (localitySelect) {
                localitySelect.innerHTML = '<option value="">Select Locality (Choose City first)</option>';
                localitySelect.disabled = true;
            }
            currentFilters = {};
            fetchProperties(1);
        });
    }
    
    // Listen to Sort selector
    if (sortSelect) {
        sortSelect.addEventListener('change', function() {
            fetchProperties(1);
        });
    }
}

// Read query params from URI (e.g. from redirecting or dashboard link clicks)
function parseQueryStringParams() {
    const params = new URLSearchParams(window.location.search);
    const filterForm = document.getElementById('filter-form');
    if (!filterForm) return;
    
    let hasParams = false;
    
    // Set form fields based on params
    if (params.has('query')) {
        // Simple search query matching is mapped to title searches or generic keywords, but since
        // the endpoint filters city/locality/type, let's map search query to headers or filter components
        const queryVal = params.get('query');
        const searchInput = document.querySelector('.search-bar-input');
        if (searchInput) searchInput.value = queryVal;
        // Search in city if it exactly matches
        const citySelect = document.getElementById('filter-city');
        if (citySelect) {
            for (let opt of citySelect.options) {
                if (opt.value.toLowerCase() === queryVal.toLowerCase()) {
                    citySelect.value = opt.value;
                    // Trigger change manually to reload localities
                    const event = new Event('change');
                    citySelect.dispatchEvent(event);
                    currentFilters['city'] = opt.value;
                    hasParams = true;
                    break;
                }
            }
        }
    }
    
    // Handle specific features redirects
    const fields = ['city', 'locality', 'property_type', 'bhk', 'furnishing', 'min_price', 'max_price', 'min_area', 'max_area'];
    fields.forEach(field => {
        if (params.has(field)) {
            const val = params.get(field);
            currentFilters[field] = val;
            hasParams = true;
            
            // Set form values
            const formEl = filterForm.elements[field];
            if (formEl) {
                if (formEl.type === 'radio') {
                    // Radio nodes are lists
                    const radio = filterForm.querySelector(`input[name="${field}"][value="${val}"]`);
                    if (radio) radio.checked = true;
                } else {
                    formEl.value = val;
                }
            }
        }
    });
}

function fetchProperties(page = 1) {
    const container = document.getElementById('listings-grid-container');
    const pagContainer = document.getElementById('pagination-controls-container');
    const countEl = document.getElementById('results-count');
    
    if (!container) return;
    
    // Show spinner
    container.innerHTML = `
        <div class="loading-spinner-container">
            <div class="spinner"></div>
            <p>Querying available listings...</p>
        </div>
    `;
    
    // Build query parameters
    let queryParams = new URLSearchParams({
        page: page,
        limit: 12
    });
    
    // Add active filters
    for (let [k, v] of Object.entries(currentFilters)) {
        queryParams.append(k, v);
    }
    
    // Add sorting
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        queryParams.append('sort', sortSelect.value);
    }
    
    fetch(`/api/listings?${queryParams.toString()}`)
        .then(res => res.json())
        .then(data => {
            if (data.error) {
                container.innerHTML = `<div class="empty-results-container"><i class="fa-solid fa-triangle-exclamation"></i><h3>Failed to load properties</h3><p>${data.error}</p></div>`;
                return;
            }
            
            // Update results count
            if (countEl) countEl.innerText = data.total.toLocaleString();
            
            // Render listings
            if (data.listings.length === 0) {
                container.innerHTML = `
                    <div class="empty-results-container">
                        <i class="fa-regular fa-folder-open"></i>
                        <h3>No properties found</h3>
                        <p>Adjust your pricing thresholds or location criteria and search again.</p>
                    </div>
                `;
                if (pagContainer) pagContainer.innerHTML = '';
                return;
            }
            
            container.innerHTML = '';
            data.listings.forEach(prop => {
                container.innerHTML += buildPropertyCardHtml(prop);
            });
            
            // Render pagination
            renderPagination(data.page, data.total_pages);
        })
        .catch(err => {
            console.error("Error fetching listings:", err);
            container.innerHTML = `<div class="empty-results-container"><i class="fa-solid fa-triangle-exclamation"></i><h3>An error occurred</h3><p>Could not connect to the database API.</p></div>`;
        });
}

function renderPagination(currentPage, totalPages) {
    const container = document.getElementById('pagination-controls-container');
    if (!container) return;
    
    if (totalPages <= 1) {
        container.innerHTML = '';
        return;
    }
    
    let html = `
        <button class="page-btn ${currentPage === 1 ? 'disabled' : ''}" onclick="fetchProperties(${currentPage - 1})" title="Previous Page">
            <i class="fa-solid fa-angle-left"></i>
        </button>
    `;
    
    // Simple pagination page numbers logic (show max 5 pages around current)
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, startPage + 4);
    if (endPage - startPage < 4) {
        startPage = Math.max(1, endPage - 4);
    }
    
    for (let p = startPage; p <= endPage; p++) {
        html += `
            <button class="page-btn ${p === currentPage ? 'active' : ''}" onclick="fetchProperties(${p})">
                ${p}
            </button>
        `;
    }
    
    html += `
        <button class="page-btn ${currentPage === totalPages ? 'disabled' : ''}" onclick="fetchProperties(${currentPage + 1})" title="Next Page">
            <i class="fa-solid fa-angle-right"></i>
        </button>
    `;
    
    container.innerHTML = html;
}

// Make fetchProperties globally available for inline onclick pagination handlers
window.fetchProperties = fetchProperties;

// --- AI PRICE PREDICTOR PAGE LOGIC ---

function initPredictor() {
    setupDynamicLocalities('predict-city', 'predict-locality');
    
    // Check parameters in URL for prefilled fields (e.g. from listings "Estimate Value" clicks)
    prefillPredictorFromUrl();
    
    const form = document.getElementById('prediction-form');
    const submitBtn = document.getElementById('btn-predict');
    
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const formData = new FormData(form);
            const payload = {};
            
            // Format form entries
            formData.forEach((val, key) => {
                if (key === 'Area_SqFt' || key === 'Property_Age') {
                    payload[key] = parseFloat(val);
                } else if (key === 'BHK' || key === 'Bathrooms') {
                    payload[key] = parseInt(val);
                } else {
                    payload[key] = val;
                }
            });
            
            // Trigger valuation execution
            runValuation(payload);
        });
    }
}

function prefillPredictorFromUrl() {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('city')) return;
    
    const city = params.get('city');
    const citySelect = document.getElementById('predict-city');
    const localitySelect = document.getElementById('predict-locality');
    
    if (citySelect) {
        citySelect.value = city;
        
        // Trigger locality fetch
        localitySelect.innerHTML = '<option value="">Loading localities...</option>';
        localitySelect.disabled = true;
        
        fetch(`/api/localities?city=${encodeURIComponent(city)}`)
            .then(res => res.json())
            .then(data => {
                if (data.error) return;
                
                let options = `<option value="" disabled selected>Select Locality</option>`;
                data.localities.forEach(loc => {
                    options += `<option value="${loc}">${loc}</option>`;
                });
                
                localitySelect.innerHTML = options;
                localitySelect.disabled = false;
                
                // Prefill locality
                if (params.has('locality')) {
                    localitySelect.value = params.get('locality');
                }
            });
    }
    
    // Prefill numericals and radios
    if (params.has('type')) document.getElementById('predict-type').value = params.get('type');
    if (params.has('furnishing')) document.getElementById('predict-furnishing').value = params.get('furnishing');
    if (params.has('area')) document.getElementById('predict-area').value = params.get('area');
    if (params.has('age')) document.getElementById('predict-age').value = params.get('age');
    
    if (params.has('bhk')) {
        const bhkRadio = document.querySelector(`input[name="BHK"][value="${params.get('bhk')}"]`);
        if (bhkRadio) bhkRadio.checked = true;
    }
    
    if (params.has('bath')) {
        const bathRadio = document.querySelector(`input[name="Bathrooms"][value="${params.get('bath')}"]`);
        if (bathRadio) bathRadio.checked = true;
    }
}

function runValuation(payload) {
    const emptyPanel = document.getElementById('results-empty');
    const loadingPanel = document.getElementById('results-loading');
    const successPanel = document.getElementById('results-success');
    const loadingText = document.getElementById('loading-step-text');
    
    if (!loadingPanel || !successPanel) return;
    
    // 1. Enter Loading State
    if (emptyPanel) emptyPanel.classList.remove('active');
    successPanel.classList.remove('active');
    loadingPanel.classList.add('active');
    
    // Simulate training metrics/calculations step logs for immersive AI UX
    const steps = [
        "Analyzing regional location indices...",
        "Applying specific locality multiplier...",
        "Encoding furnishing and property age degradation...",
        "Evaluating random forest regression branches...",
        "Generating confidence intervals..."
    ];
    
    let stepIdx = 0;
    loadingText.innerText = steps[0];
    const logInterval = setInterval(() => {
        stepIdx++;
        if (stepIdx < steps.length) {
            loadingText.innerText = steps[stepIdx];
        }
    }, 600);
    
    // 2. Fetch API predicted price
    fetch('/api/predict', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        clearInterval(logInterval);
        
        if (data.error) {
            loadingPanel.classList.remove('active');
            alert(`Valuation Pipeline Error: ${data.error}`);
            if (emptyPanel) emptyPanel.classList.add('active');
            return;
        }
        
        // 3. Populate outputs on success
        document.getElementById('res-price').innerText = data.predicted_formatted;
        document.getElementById('res-rate').innerText = data.price_per_sqft_formatted;
        document.getElementById('res-range').innerText = data.range_formatted;
        
        // Populate factor explanation cards
        const factorsContainer = document.getElementById('res-factors-container');
        if (factorsContainer) {
            factorsContainer.innerHTML = '';
            if (data.factors && data.factors.length > 0) {
                data.factors.forEach(item => {
                    const statusClass = item.type;
                    factorsContainer.innerHTML += `
                        <div class="factor-card ${statusClass}">
                            <div class="factor-card-icon">
                                <i class="fa-solid ${item.icon}"></i>
                            </div>
                            <div class="factor-card-content">
                                <span class="factor-card-label">${item.label}</span>
                                <span class="factor-card-desc">${item.desc}</span>
                            </div>
                        </div>
                    `;
                });
            } else {
                factorsContainer.innerHTML = '<p class="sim-specs">No key price drivers identified.</p>';
            }
        }

        // Populate similar property elements
        const simContainer = document.getElementById('res-similar-container');
        if (simContainer) {
            simContainer.innerHTML = '';
            if (data.similar_properties && data.similar_properties.length > 0) {
                data.similar_properties.forEach(item => {
                    simContainer.innerHTML += `
                        <div class="similar-item">
                            <div class="similar-info">
                                <span class="sim-title">${item.Title}</span>
                                <span class="sim-specs">${item.Area_SqFt} sqft | ${item.BHK} BHK | ${item.Furnishing}</span>
                            </div>
                            <span class="sim-price">${item.Price_Formatted}</span>
                        </div>
                    `;
                });
            } else {
                simContainer.innerHTML = '<p class="sim-specs">No local comparable listings found.</p>';
            }
        }
        
        // Switch views
        loadingPanel.classList.remove('active');
        successPanel.classList.add('active');
    })
    .catch(err => {
        clearInterval(logInterval);
        console.error("Valuation call failed:", err);
        loadingPanel.classList.remove('active');
        alert("Valuation service was unreachable. Check backend log connection.");
        if (emptyPanel) emptyPanel.classList.add('active');
    });
}

// --- AI PROPERTY RECOMMENDATIONS LOGIC ---

function initRecommendations() {
    setupDynamicLocalities('recommend-city', 'recommend-locality');
    
    const form = document.getElementById('recommendation-form');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const formData = new FormData(form);
            const payload = {};
            
            formData.forEach((val, key) => {
                if (key === 'budget' || key === 'min_area') {
                    payload[key] = val !== "" ? parseFloat(val) : null;
                } else if (key === 'bhk') {
                    payload[key] = val !== "" ? parseInt(val) : null;
                } else {
                    payload[key] = val;
                }
            });
            
            runRecommendationEngine(payload);
        });
    }
}

function runRecommendationEngine(payload) {
    const emptyPanel = document.getElementById('recommend-empty');
    const loadingPanel = document.getElementById('recommend-loading');
    const successPanel = document.getElementById('recommend-success');
    const loadingText = document.getElementById('recommend-step-text');
    const container = document.getElementById('recommendations-list-container');
    
    if (!loadingPanel || !successPanel || !container) return;
    
    if (emptyPanel) emptyPanel.style.display = 'none';
    successPanel.style.display = 'none';
    loadingPanel.style.display = 'flex';
    loadingPanel.classList.add('active');
    
    const steps = [
        "Filtering regional candidates by city...",
        "Evaluating budget matching vector scores...",
        "Analyzing locality spatial index scores...",
        "Calculating goals & purpose weights...",
        "Generating customized matching summaries..."
    ];
    
    let stepIdx = 0;
    loadingText.innerText = steps[0];
    const logInterval = setInterval(() => {
        stepIdx++;
        if (stepIdx < steps.length) {
            loadingText.innerText = steps[stepIdx];
        }
    }, 500);
    
    fetch('/api/recommend', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    })
    .then(res => res.json())
    .then(data => {
        clearInterval(logInterval);
        loadingPanel.style.display = 'none';
        loadingPanel.classList.remove('active');
        
        if (data.error) {
            alert(`Recommendation Engine Error: ${data.error}`);
            if (emptyPanel) emptyPanel.style.display = 'flex';
            return;
        }
        
        if (!data.recommendations || data.recommendations.length === 0) {
            container.innerHTML = `
                <div class="empty-results-container">
                    <i class="fa-solid fa-magnifying-glass-chart"></i>
                    <h3>No properties scored above baseline</h3>
                    <p>Try widening your budget ceiling or selecting another property class.</p>
                </div>
            `;
            successPanel.style.display = 'block';
            return;
        }
        
        container.innerHTML = '';
        data.recommendations.forEach(prop => {
            container.innerHTML += buildRecommendationCardHtml(prop, payload.purpose);
        });
        
        successPanel.style.display = 'block';
    })
    .catch(err => {
        clearInterval(logInterval);
        console.error("Recommendations fetch failed:", err);
        loadingPanel.style.display = 'none';
        alert("Recommendations service unreachable.");
        if (emptyPanel) emptyPanel.style.display = 'flex';
    });
}

function buildRecommendationCardHtml(prop, purpose) {
    const gradient = getCityGradient(prop.City);
    const isCompared = compareList.some(item => item.Property_ID === prop.Property_ID);
    const activeClass = isCompared ? 'compared-active' : '';
    
    return `
        <div class="recommendation-card glass animated fadeIn" id="card-${prop.Property_ID}">
            <!-- Media Section -->
            <div class="rec-media-side" style="background: ${gradient}">
                <div class="media-gradient-overlay"></div>
                <div class="rec-score-gauge">
                    <span class="rec-score-value">${prop.Suitability_Score}%</span>
                    <span class="rec-score-lbl">AI Match</span>
                </div>
                <div class="rec-card-tags">
                    <span class="tag-city">${prop.City}</span>
                    <span class="tag-type">${prop.Property_Type}</span>
                </div>
            </div>
            
            <!-- Details Section -->
            <div class="rec-details-side">
                <div class="rec-header">
                    <span class="prop-locality"><i class="fa-solid fa-location-dot"></i> ${prop.Locality}</span>
                    <h3 class="rec-title">${prop.Title}</h3>
                    <span class="rec-price">${prop.Price_Formatted}</span>
                </div>
                
                <div class="rec-specs-grid">
                    <div class="rec-spec"><i class="fa-solid fa-bed"></i> <span>${prop.BHK} BHK</span></div>
                    <div class="rec-spec"><i class="fa-solid fa-bath"></i> <span>${prop.Bathrooms} Bath</span></div>
                    <div class="rec-spec"><i class="fa-solid fa-maximize"></i> <span>${prop.Area_SqFt} sqft</span></div>
                    <div class="rec-spec"><i class="fa-solid fa-hourglass-half"></i> <span>${prop.Property_Age} Yrs Age</span></div>
                    <div class="rec-spec"><i class="fa-solid fa-couch"></i> <span class="spec-truncate">${prop.Furnishing}</span></div>
                    <div class="rec-spec"><i class="fa-solid fa-indian-rupee-sign"></i> <span>₹ ${prop.Rate_SqFt.toLocaleString()}/sqft</span></div>
                </div>
                
                <!-- Why matches section -->
                <div class="rec-explanation-box">
                    <div class="explanation-robot-icon">
                        <i class="fa-solid fa-robot"></i>
                    </div>
                    <div class="explanation-text-content">
                        <strong>Why this property matches:</strong>
                        <p>${prop.Explanation}</p>
                    </div>
                </div>
                
                <!-- Actions -->
                <div class="rec-actions">
                    <button class="btn btn-secondary btn-compare-checkbox ${activeClass}" data-id="${prop.Property_ID}" onclick="handleCompareClick(event, '${prop.Property_ID}', '${prop.Title.replace(/'/g, "\\'")}', '${prop.Price_Formatted}', '${prop.Locality}', '${prop.City}', ${prop.BHK}, ${prop.Bathrooms}, ${prop.Area_SqFt}, ${prop.Property_Age}, '${prop.Furnishing}', '${prop.Property_Type}', ${prop.Rate_SqFt})">
                        <i class="fa-solid fa-code-compare"></i> Compare
                    </button>
                    <a href="/predict?city=${encodeURIComponent(prop.City)}&locality=${encodeURIComponent(prop.Locality)}&type=${encodeURIComponent(prop.Property_Type)}&bhk=${prop.BHK}&bath=${prop.Bathrooms}&area=${prop.Area_SqFt}&furnishing=${encodeURIComponent(prop.Furnishing)}&age=${prop.Property_Age}" class="btn btn-primary">
                        AI Price Predictor <i class="fa-solid fa-wand-magic-sparkles"></i>
                    </a>
                </div>
            </div>
        </div>
    `;
}

// --- GLOBAL PROPERTY COMPARISON SYSTEM ---

function handleCompareClick(event, id, title, price, locality, city, bhk, bathrooms, area, age, furnishing, type, rateSqft) {
    event.preventDefault();
    
    const prop = {
        Property_ID: id,
        Title: title,
        Price_Formatted: price,
        Locality: locality,
        City: city,
        BHK: bhk,
        Bathrooms: bathrooms,
        Area_SqFt: area,
        Property_Age: age,
        Furnishing: furnishing,
        Property_Type: type,
        Rate_SqFt: rateSqft
    };
    
    toggleCompareProperty(prop);
}

function toggleCompareProperty(prop) {
    const index = compareList.findIndex(item => item.Property_ID === prop.Property_ID);
    
    if (index === -1) {
        if (compareList.length >= 3) {
            alert("Comparison limit reached. You can compare a maximum of 3 properties side-by-side.");
            return;
        }
        compareList.push(prop);
    } else {
        compareList.splice(index, 1);
    }
    
    updateCompareButtonsState();
    updateComparisonDrawer();
}

function updateCompareButtonsState() {
    const buttons = document.querySelectorAll('.btn-compare-checkbox');
    buttons.forEach(btn => {
        const id = btn.getAttribute('data-id');
        const isCompared = compareList.some(item => item.Property_ID === id);
        if (isCompared) {
            btn.classList.add('compared-active');
        } else {
            btn.classList.remove('compared-active');
        }
    });
}

function updateComparisonDrawer() {
    const drawer = document.getElementById('comparison-drawer');
    const countEl = document.getElementById('compare-count');
    const listContainer = document.getElementById('compare-items-list');
    const compareBtn = document.getElementById('btn-compare-now');
    
    if (!drawer || !countEl || !listContainer || !compareBtn) return;
    
    if (compareList.length === 0) {
        drawer.classList.remove('active');
        return;
    }
    
    countEl.innerText = compareList.length;
    listContainer.innerHTML = '';
    
    compareList.forEach(prop => {
        const gradient = getCityGradient(prop.City);
        listContainer.innerHTML += `
            <div class="drawer-item" id="drawer-item-${prop.Property_ID}">
                <div class="item-thumb" style="background: ${gradient}"></div>
                <div class="item-details">
                    <span class="item-title">${prop.Title}</span>
                    <span class="item-meta">${prop.Price_Formatted} | ${prop.Locality}</span>
                </div>
                <button class="btn-remove-item" onclick="removeCompareItem('${prop.Property_ID}')" title="Remove">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
        `;
    });
    
    compareBtn.disabled = compareList.length < 2;
    drawer.classList.add('active');
}

function removeCompareItem(id) {
    const index = compareList.findIndex(item => item.Property_ID === id);
    if (index !== -1) {
        compareList.splice(index, 1);
        updateCompareButtonsState();
        updateComparisonDrawer();
    }
}

window.removeCompareItem = removeCompareItem;
window.handleCompareClick = handleCompareClick;

// Clear comparison
const clearCompareBtn = document.getElementById('btn-clear-compare');
if (clearCompareBtn) {
    clearCompareBtn.addEventListener('click', function() {
        compareList = [];
        updateCompareButtonsState();
        updateComparisonDrawer();
    });
}

// Compare Now trigger (Opens comparison modal)
const compareNowBtn = document.getElementById('btn-compare-now');
const modal = document.getElementById('comparison-modal');
const modalClose = document.getElementById('btn-close-modal');
const backdrop = document.getElementById('modal-backdrop');

if (compareNowBtn && modal) {
    compareNowBtn.addEventListener('click', function() {
        renderComparisonMatrix();
        modal.classList.add('active');
    });
}

if (modalClose) {
    modalClose.addEventListener('click', function() {
        modal.classList.remove('active');
    });
}
if (backdrop) {
    backdrop.addEventListener('click', function() {
        modal.classList.remove('active');
    });
}

const closeDrawerBtn = document.getElementById('btn-close-drawer');
if (closeDrawerBtn) {
    closeDrawerBtn.addEventListener('click', function() {
        document.getElementById('comparison-drawer').classList.remove('active');
    });
}

function renderComparisonMatrix() {
    const container = document.getElementById('comparison-matrix-container');
    if (!container) return;
    
    if (compareList.length < 2) {
        container.innerHTML = '<p>Select at least 2 properties to generate comparison details.</p>';
        return;
    }
    
    let headHtml = '<th>Features</th>';
    let priceHtml = '<td>Price</td>';
    let cityHtml = '<td>City</td>';
    let localityHtml = '<td>Locality</td>';
    let typeHtml = '<td>Property Type</td>';
    let bhkHtml = '<td>BHK Configuration</td>';
    let bathHtml = '<td>Bathrooms</td>';
    let areaHtml = '<td>Area (Sq. Ft.)</td>';
    let rateHtml = '<td>Price per SqFt</td>';
    let ageHtml = '<td>Property Age</td>';
    let furnHtml = '<td>Furnishing</td>';
    let verdictHtml = '<td>AI Verdict</td>';
    
    const prices = compareList.map(p => {
        const lakhStr = p.Price_Formatted.includes('Cr') ? parseFloat(p.Price_Formatted.match(/[\\d\\.]+/)[0]) * 100 : parseFloat(p.Price_Formatted.match(/[\\d\\.]+/)[0]);
        return { id: p.Property_ID, val: lakhStr };
    });
    
    const areas = compareList.map(p => ({ id: p.Property_ID, val: p.Area_SqFt }));
    const rates = compareList.map(p => ({ id: p.Property_ID, val: p.Rate_SqFt }));
    const ages = compareList.map(p => ({ id: p.Property_ID, val: p.Property_Age }));
    
    const cheapestId = prices.reduce((prev, curr) => prev.val < curr.val ? prev : curr).id;
    const largestId = areas.reduce((prev, curr) => prev.val > curr.val ? prev : curr).id;
    const lowestRateId = rates.reduce((prev, curr) => prev.val < curr.val ? prev : curr).id;
    const newestPropId = ages.reduce((prev, curr) => prev.val < curr.val ? prev : curr).id;

    compareList.forEach(prop => {
        const gradient = getCityGradient(prop.City);
        
        headHtml += `
            <th>
                <div class="comp-header-cell">
                    <div class="comp-thumb" style="background: ${gradient}"></div>
                    <span class="comp-title">${prop.Title}</span>
                    <button class="comp-remove-btn" onclick="removeComparisonInModal('${prop.Property_ID}')"><i class="fa-solid fa-trash-can"></i> Remove</button>
                </div>
            </th>
        `;
        
        priceHtml += `<td class="highlight-val">${prop.Price_Formatted}</td>`;
        cityHtml += `<td>${prop.City}</td>`;
        localityHtml += `<td>${prop.Locality}</td>`;
        typeHtml += `<td>${prop.Property_Type}</td>`;
        bhkHtml += `<td>${prop.BHK} BHK</td>`;
        bathHtml += `<td>${prop.Bathrooms} Bath</td>`;
        areaHtml += `<td>${prop.Area_SqFt} sqft</td>`;
        rateHtml += `<td>₹ ${prop.Rate_SqFt.toLocaleString()} / sqft</td>`;
        ageHtml += `<td>${prop.Property_Age} years</td>`;
        furnHtml += `<td>${prop.Furnishing}</td>`;
        
        let verdicts = [];
        if (prop.Property_ID === cheapestId) verdicts.push('<span class="verdict-tag positive">Cheapest Option</span>');
        if (prop.Property_ID === largestId) verdicts.push('<span class="verdict-tag neutral">Largest Area</span>');
        if (prop.Property_ID === lowestRateId) verdicts.push('<span class="verdict-tag positive">Best Rate/SqFt</span>');
        if (prop.Property_ID === newestPropId && prop.Property_Age === 0) verdicts.push('<span class="verdict-tag positive">New Construction</span>');
        
        if (verdicts.length === 0) {
            verdicts.push('<span class="verdict-tag slate">Standard Alternative</span>');
        }
        
        verdictHtml += `<td><div class="verdicts-col">${verdicts.join(' ')}</div></td>`;
    });
    
    let tableHtml = `
        <div class="table-responsive">
            <table class="comparison-matrix-table">
                <thead><tr>${headHtml}</tr></thead>
                <tbody>
                    <tr>${priceHtml}</tr>
                    <tr>${rateHtml}</tr>
                    <tr>${areaHtml}</tr>
                    <tr>${bhkHtml}</tr>
                    <tr>${bathHtml}</tr>
                    <tr>${cityHtml}</tr>
                    <tr>${localityHtml}</tr>
                    <tr>${typeHtml}</tr>
                    <tr>${ageHtml}</tr>
                    <tr>${furnHtml}</tr>
                    <tr class="verdict-row">${verdictHtml}</tr>
                </tbody>
            </table>
        </div>
        
        <div class="comparison-ai-summary glass">
            <div class="summary-avatar"><i class="fa-solid fa-robot"></i></div>
            <div class="summary-content">
                <strong>AI Comparative Verdict:</strong>
                <p>
                    Based on features and price efficiency, the property <strong>${compareList.find(p => p.Property_ID === lowestRateId).Title}</strong> represents the most attractive pricing profile at only ₹ ${compareList.find(p => p.Property_ID === lowestRateId).Rate_SqFt.toLocaleString()}/sqft. 
                    If you are searching for family comfort, <strong>${compareList.find(p => p.Property_ID === largestId).Title}</strong> provides the largest footprint of ${compareList.find(p => p.Property_ID === largestId).Area_SqFt} sqft.
                </p>
            </div>
        </div>
    `;
    
    container.innerHTML = tableHtml;
}

function removeComparisonInModal(id) {
    const index = compareList.findIndex(item => item.Property_ID === id);
    if (index !== -1) {
        compareList.splice(index, 1);
        updateCompareButtonsState();
        updateComparisonDrawer();
        
        if (compareList.length >= 2) {
            renderComparisonMatrix();
        } else {
            document.getElementById('comparison-modal').classList.remove('active');
        }
    }
}

window.removeComparisonInModal = removeComparisonInModal;
