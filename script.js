// Konfigurasi Peta Dasar
const cartoDark = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
const cartoLight = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

// Helper untuk pengecekan BBox (Sangat cepat untuk Spatial Indexing)
function doBboxesIntersect(b1, b2) {
    if (!b1 || !b2) return true; // Fallback jika bbox tidak tersedia
    // Format BBox Turf.js: [minX, minY, maxX, maxY]
    return !(b2[0] > b1[2] || 
             b2[2] < b1[0] || 
             b2[1] > b1[3] || 
             b2[3] < b1[1]);
}

let currentBaseMapUrl = cartoDark;
let baseMapLayer = L.tileLayer(currentBaseMapUrl, {
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 20
});

const map = L.map('map', {
    zoomControl: false,
    layers: [baseMapLayer]
}).setView([-4.8523, 105.0228], 8);

L.control.zoom({ position: 'bottomright' }).addTo(map);

const heatLayerGroup = L.layerGroup().addTo(map);

// =============================
// Layer Control (Checkbox)
// =============================
const overlayMaps = {
    "Peta Panas (Heatmap)": heatLayerGroup
};
const layerControl = L.control.layers(null, overlayMaps, { position: 'topright', collapsed: true }).addTo(map);

// Load spatial layers from static files
async function loadSpatialLayer(fileName, displayName, styleOptions, defaultOn) {
    try {
        const response = await fetch('Hasil/' + fileName);
        if (!response.ok) throw new Error('File tidak ditemukan');

        const geojsonData = await response.json();
        
        // Simpan data mentah untuk analisis spasial modul cerdas
        if (fileName === 'HutanLahanRendah.geojson') hutanGeojsonData = geojsonData;
        if (fileName === 'SemakBelukar.geojson') semakGeojsonData = geojsonData;
        if (fileName === 'Jalan_Lampung.geojson') jalanGeojsonData = geojsonData;
        if (fileName === 'sungai_lampung.geojson') sungaiGeojsonData = geojsonData;
        if (fileName === 'Rawa.geojson') rawaGeojsonData = geojsonData;
        if (fileName === 'Pemukiman.geojson') { pemukimanGeojsonData = geojsonData; pemukimanCentroidCache = null; }
        if (fileName === 'RS_Puskesmas.geojson') rsGeojsonData = geojsonData;
        if (fileName === 'Pool_Alat_Berat.geojson') alatBeratGeojsonData = geojsonData;
        
        if (!geojsonData.features || geojsonData.features.length === 0) {
            return;
        }

        // === OPTIMASI PERFORMA ===
        // Pre-calculate BBox untuk setiap fitur saat pertama kali di-load
        // Ini menghindari perhitungan berulang di dalam modul cerdas
        geojsonData.features.forEach(feat => {
            try {
                if (!feat.bbox && feat.geometry) {
                    feat.bbox = turf.bbox(feat);
                }
            } catch(e) {}
        });

        const layer = L.geoJSON(geojsonData, {
            style: styleOptions,
            pointToLayer: function (feature, latlng) {
                if (fileName === 'RS_Puskesmas.geojson') {
                    const icon = L.divIcon({ className: 'custom-div-icon', html: '<div style="background:#ef4444; color:white; border-radius:50%; width:28px; height:28px; display:flex; align-items:center; justify-content:center; border:2px solid white; box-shadow:0 0 5px rgba(0,0,0,0.5); font-size:14px;"><i class="fa-solid fa-hospital"></i></div>', iconSize: [28, 28] });
                    return L.marker(latlng, { icon: icon });
                }
                if (fileName === 'Pool_Alat_Berat.geojson') {
                    const icon = L.divIcon({ className: 'custom-div-icon', html: '<div style="background:#f59e0b; color:white; border-radius:50%; width:28px; height:28px; display:flex; align-items:center; justify-content:center; border:2px solid white; box-shadow:0 0 5px rgba(0,0,0,0.5); font-size:14px;"><i class="fa-solid fa-warehouse"></i></div>', iconSize: [28, 28] });
                    return L.marker(latlng, { icon: icon });
                }
                return L.marker(latlng);
            },
            onEachFeature: function (feature, layer) {
                if (feature.properties) {
                    let html = '<div style="max-height:180px;overflow-y:auto;"><table style="width:100%;font-size:11px;border-collapse:collapse;">';
                    for (let key in feature.properties) {
                        html += '<tr><td style="padding:2px 6px;font-weight:600;color:#666;">' + key + '</td><td style="padding:2px 6px;">' + feature.properties[key] + '</td></tr>';
                    }
                    html += '</table></div>';
                    layer.bindPopup(html);
                }
            }
        });

        layerControl.addOverlay(layer, displayName);

        if (defaultOn) {
            layer.addTo(map);
        }
    } catch (e) {
        console.warn('Layer ' + fileName + ' gagal dimuat:', e);
    }
}

// =============================
// Referensi Elemen UI
// =============================
const yearSlider = document.getElementById('yearSlider');
const yearDisplay = document.getElementById('yearDisplay');
const totalPoints = document.getElementById('totalPoints');
const btnAllYears = document.getElementById('btnAllYears');
const themeToggle = document.getElementById('themeToggle');
const btnPlay = document.getElementById('btnPlay');
const hotspotList = document.getElementById('hotspotList');
const coordDisplay = document.getElementById('coordDisplay');
const searchInput = document.getElementById('searchInput');
const btnSearch = document.getElementById('btnSearch');

const modul1Toggle = document.getElementById('modul1Toggle');
const modul2Toggle = document.getElementById('modul2Toggle');
const modul3Toggle = document.getElementById('modul3Toggle');
const modul4Toggle = document.getElementById('modul4Toggle');

const iconSun = document.getElementById('iconSun');
const iconMoon = document.getElementById('iconMoon');
const playIcon = document.getElementById('playIcon');
const pauseIcon = document.getElementById('pauseIcon');

const simulationToggle = document.getElementById('simulationToggle');
const simulationGuide = document.getElementById('simulationGuide');
const simPointsCount = document.getElementById('simPointsCount');
const simPointsDisplay = document.getElementById('simPointsDisplay');
const simRadiusRange = document.getElementById('simRadiusRange');
const simRadiusDisplay = document.getElementById('simRadiusDisplay');
const filterHutanToggle = document.getElementById('filterHutanToggle');
const filterLoading = document.getElementById('filterLoading');
const windDirectionRange = document.getElementById('windDirectionRange');
const windDirectionDisplay = document.getElementById('windDirectionDisplay');
const windSpeedRange = document.getElementById('windSpeedRange');
const windSpeedDisplay = document.getElementById('windSpeedDisplay');

let hutanGeojsonData = null;
let semakGeojsonData = null;
let jalanGeojsonData = null;
let sungaiGeojsonData = null;
let rawaGeojsonData = null;
let pemukimanGeojsonData = null;
let rsGeojsonData = null;
let alatBeratGeojsonData = null;

// Cache centroid permukiman agar tidak dihitung ulang setiap kali modul dipanggil
let pemukimanCentroidCache = null;
function getPemukimanCentroids() {
    if (pemukimanCentroidCache) return pemukimanCentroidCache;
    if (!pemukimanGeojsonData || !pemukimanGeojsonData.features) return [];
    pemukimanCentroidCache = [];
    for (const feat of pemukimanGeojsonData.features) {
        try {
            const centroid = turf.centroid(feat);
            pemukimanCentroidCache.push({ feature: feat, centroid: centroid, coords: centroid.geometry.coordinates });
        } catch(e) {}
    }
    return pemukimanCentroidCache;
}

function getWindDirectionName(deg) {
    if (deg >= 337.5 || deg < 22.5) return 'Utara';
    if (deg >= 22.5 && deg < 67.5) return 'Timur Laut';
    if (deg >= 67.5 && deg < 112.5) return 'Timur';
    if (deg >= 112.5 && deg < 157.5) return 'Tenggara';
    if (deg >= 157.5 && deg < 202.5) return 'Selatan';
    if (deg >= 202.5 && deg < 247.5) return 'Barat Daya';
    if (deg >= 247.5 && deg < 292.5) return 'Barat';
    if (deg >= 292.5 && deg < 337.5) return 'Barat Laut';
    return 'Utara';
}

function updateModuls() {
    if (modul1Toggle && modul1Toggle.checked) renderModul1();
    if (modul2Toggle && modul2Toggle.checked) renderModul2();
    if (modul3Toggle && modul3Toggle.checked) renderModul3();
    if (modul4Toggle && modul4Toggle.checked) renderModul4();
}

if (simPointsCount) {
    simPointsCount.addEventListener('input', (e) => {
        simPointsDisplay.textContent = e.target.value;
    });
}
if (simRadiusRange) {
    simRadiusRange.addEventListener('input', (e) => {
        simRadiusDisplay.textContent = e.target.value + ' km';
    });
}
let _windDebounceTimer = null;
function debouncedUpdateModuls() {
    if (_windDebounceTimer) clearTimeout(_windDebounceTimer);
    _windDebounceTimer = setTimeout(updateModuls, 300);
}

if (windDirectionRange) {
    windDirectionRange.addEventListener('input', (e) => {
        windDirectionDisplay.textContent = getWindDirectionName(e.target.value);
    });
    windDirectionRange.addEventListener('change', debouncedUpdateModuls);
}
if (windSpeedRange) {
    windSpeedRange.addEventListener('input', (e) => {
        windSpeedDisplay.textContent = e.target.value + ' km/h';
    });
    windSpeedRange.addEventListener('change', debouncedUpdateModuls);
}

let heatLayer;
let allData = [];
let isPlaying = false;
let playInterval;
let searchMarker;
let isSimulationMode = false;
let simulatedData = [];

// Layer group untuk Modul Cerdas
const modulLayerGroup = L.layerGroup().addTo(map);
let hexGridLayer = null;
let smokeLayer = null;
let evacuationRoutesLayer = null;
let poskoLayer = null;
let firebreakLayer = null;

// =============================
// Theme Toggle
// =============================
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');

    if (document.body.classList.contains('light-mode')) {
        iconSun.style.display = 'none';
        iconMoon.style.display = 'block';
        currentBaseMapUrl = cartoLight;
    } else {
        iconSun.style.display = 'block';
        iconMoon.style.display = 'none';
        currentBaseMapUrl = cartoDark;
    }

    baseMapLayer.setUrl(currentBaseMapUrl);
});

// =============================
// Coordinate Display on Mouse
// =============================
map.on('mousemove', function (e) {
    coordDisplay.textContent = 'Lat: ' + e.latlng.lat.toFixed(5) + ', Lng: ' + e.latlng.lng.toFixed(5);
});

// =============================
// Search Location (Nominatim)
// =============================
async function searchLocation() {
    const query = searchInput.value.trim();
    if (!query) return;

    try {
        const url = 'https://nominatim.openstreetmap.org/search?format=json&q=' + encodeURIComponent(query) + '&limit=1&viewbox=103.5,-6.1,106.5,-3.5&bounded=1';
        const resp = await fetch(url);
        const results = await resp.json();

        if (results.length > 0) {
            const lat = parseFloat(results[0].lat);
            const lng = parseFloat(results[0].lon);

            if (searchMarker) map.removeLayer(searchMarker);
            searchMarker = L.marker([lat, lng]).addTo(map).bindPopup('<b>' + results[0].display_name + '</b>').openPopup();
            map.flyTo([lat, lng], 13, { duration: 1.5 });
        } else {
            alert('Lokasi tidak ditemukan. Coba kata kunci lain.');
        }
    } catch (e) {
        console.error('Gagal mencari lokasi:', e);
    }
}

btnSearch.addEventListener('click', searchLocation);
searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') searchLocation();
});

// =============================
// Render Hotspot List
// =============================
function renderHotspotList(data) {
    hotspotList.innerHTML = '';

    const limit = Math.min(data.length, 50);

    if (limit === 0) {
        hotspotList.innerHTML = '<div class="hotspot-empty">Tidak ada data titik api.</div>';
        return;
    }

    for (let i = 0; i < limit; i++) {
        const point = data[i];
        const item = document.createElement('div');
        item.className = 'hotspot-item';
        item.innerHTML = '<span class="item-coords">' + point[0].toFixed(5) + ', ' + point[1].toFixed(5) + '</span><span class="item-year">Tahun ' + point[3] + '</span>';

        item.addEventListener('click', () => {
            map.flyTo([point[0], point[1]], 14, { duration: 1.5 });
        });

        hotspotList.appendChild(item);
    }
}

// =============================
// Render Heatmap
// =============================
function renderHeatmap(data) {
    if (heatLayer) {
        heatLayerGroup.removeLayer(heatLayer);
    }

    const heatData = data.map(point => [point[0], point[1], point[2]]);

    heatLayer = L.heatLayer(heatData, {
        radius: 20,
        blur: 25,
        maxZoom: 12,
        max: 1.0,
        gradient: {
            0.4: '#fbbf24',
            0.7: '#f97316',
            1.0: '#ef4444'
        }
    });

    heatLayerGroup.addLayer(heatLayer);

    totalPoints.textContent = data.length.toLocaleString('id-ID');
    animateValue(totalPoints, 0, data.length, 1000);

    renderHotspotList(data);
}

// =============================
// Load Data
// =============================
async function loadData() {
    try {
        const response = await fetch('api.php');
        allData = await response.json();

        if (allData.length > 0) {
            const years = allData.map(d => d[3]);
            const minYear = Math.min(...years);
            const maxYear = Math.max(...years);

            yearSlider.min = minYear;
            yearSlider.max = maxYear;

            document.querySelector('.slider-labels span:first-child').textContent = minYear;
            document.querySelector('.slider-labels span:last-child').textContent = maxYear;
            yearSlider.value = maxYear;
        }
        updateMapFromSlider();

    } catch (error) {
        console.error("Gagal memuat data dari API:", error);
    }

    // Load spatial layers (checkbox di Layer Control) dari folder Hasil
    // loadSpatialLayer('Provinsi Lampung-KAB_KOTA.geojson', 'Batas Kabupaten/Kota', { color: '#ffffff', weight: 1.5, fillOpacity: 0.05, dashArray: '4 2' }, true); // 21 MB
    loadSpatialLayer('sungai_lampung.geojson', 'Sungai', { color: '#3b82f6', weight: 1.5 }, false); // 3 MB
    loadSpatialLayer('Jalan_Lampung.geojson', 'Jalan', { color: '#f59e0b', weight: 0.8 }, false); // 72 MB
    
    // LAYER RINGAN (Aman dimuat)
    loadSpatialLayer('Rawa.geojson', 'Rawa', { color: '#0ea5e9', weight: 1, fillOpacity: 0.2 }, false);
    loadSpatialLayer('HutanLahanRendah.geojson', 'Hutan Lahan Rendah', { color: '#22c55e', weight: 0, fillOpacity: 0.25 }, false);
    loadSpatialLayer('SemakBelukar.geojson', 'Semak Belukar', { color: '#84cc16', weight: 0, fillOpacity: 0.2 }, false);
    loadSpatialLayer('Pemukiman.geojson', 'Permukiman', { color: '#f97316', weight: 0, fillOpacity: 0.25 }, false);
    loadSpatialLayer('RS_Puskesmas.geojson', 'Rumah Sakit / Faskes', null, false);
    loadSpatialLayer('Pool_Alat_Berat.geojson', 'Pool Alat Berat', null, false);
}

// =============================
// Slider Update
// =============================
function updateMapFromSlider() {
    const selectedYear = parseInt(yearSlider.value);
    
    if (selectedYear < parseInt(yearSlider.min)) {
        const totalYears = parseInt(yearSlider.max) - parseInt(yearSlider.min) + 1;
        yearDisplay.textContent = 'Semua (' + totalYears + ' Tahun)';
        yearDisplay.classList.add('highlight');
        
        const finalData = getFilteredPoints(allData);
        renderHeatmap(finalData);
    } else {
        yearDisplay.textContent = selectedYear;
        yearDisplay.classList.remove('highlight');
        
        const filteredData = allData.filter(point => point[3] === selectedYear);
        const finalData = getFilteredPoints(filteredData);
        renderHeatmap(finalData);
    }

    // Perbarui semua modul jika aktif karena data berubah
    if (modul1Toggle && modul1Toggle.checked) renderModul1();
    if (modul2Toggle && modul2Toggle.checked) renderModul2();
    if (modul3Toggle && modul3Toggle.checked) renderModul3();
    if (modul4Toggle && modul4Toggle.checked) renderModul4();
}

let sliderTimeout;
yearSlider.addEventListener('input', () => {
    // Hanya update teks saat di-drag
    const selectedYear = parseInt(yearSlider.value);
    if (selectedYear < parseInt(yearSlider.min)) {
        const totalYears = parseInt(yearSlider.max) - parseInt(yearSlider.min) + 1;
        yearDisplay.textContent = 'Semua (' + totalYears + ' Tahun)';
    } else {
        yearDisplay.textContent = selectedYear;
    }
    
    // Debounce rendering peta (tunggu 300ms setelah user berhenti menggeser)
    clearTimeout(sliderTimeout);
    sliderTimeout = setTimeout(updateMapFromSlider, 300);
});

// =============================
// Playback
// =============================
btnPlay.addEventListener('click', () => {
    if (isPlaying) {
        clearInterval(playInterval);
        isPlaying = false;
        playIcon.style.display = 'block';
        pauseIcon.style.display = 'none';
    } else {
        isPlaying = true;
        playIcon.style.display = 'none';
        pauseIcon.style.display = 'block';

        if (parseInt(yearSlider.value) >= parseInt(yearSlider.max) || parseInt(yearSlider.value) < parseInt(yearSlider.min)) {
            yearSlider.value = parseInt(yearSlider.min);
        }

        updateMapFromSlider();

        playInterval = setInterval(() => {
            let nextVal = parseInt(yearSlider.value) + 1;
            if (nextVal > parseInt(yearSlider.max)) {
                clearInterval(playInterval);
                isPlaying = false;
                playIcon.style.display = 'block';
                pauseIcon.style.display = 'none';
                return;
            }
            yearSlider.value = nextVal;
            updateMapFromSlider();
        }, 1500);
    }
});

// =============================
// Tampilkan Semua
// =============================
btnAllYears.addEventListener('click', () => {
    if (isPlaying) btnPlay.click();
    yearSlider.value = parseInt(yearSlider.min) - 1;
    updateMapFromSlider();
});

// =============================
// Animasi Angka
// =============================
function animateValue(obj, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start).toLocaleString('id-ID');
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

// =============================
// Mode Simulasi Lokal
// =============================
if (simulationToggle) {
    simulationToggle.addEventListener('change', function (e) {
        isSimulationMode = e.target.checked;
        if (isSimulationMode) {
            simulationGuide.style.display = 'block';
            yearSlider.disabled = true;
            btnPlay.disabled = true;
            btnAllYears.disabled = true;
            if (heatLayer) heatLayerGroup.removeLayer(heatLayer);
            simulatedData = []; // Reset
            renderHeatmap([]); // Kosongkan peta

            if (modul1Toggle && modul1Toggle.checked) renderModul1();
            if (modul2Toggle && modul2Toggle.checked) renderModul2();
            if (modul3Toggle && modul3Toggle.checked) renderModul3();
            if (modul4Toggle && modul4Toggle.checked) renderModul4();
        } else {
            simulationGuide.style.display = 'none';
            yearSlider.disabled = false;
            btnPlay.disabled = false;
            btnAllYears.disabled = false;
            updateMapFromSlider();
        }
    });
}

function generateSimulatedFire(latlng) {
    if (!isSimulationMode) return;

    // Generate titik acak berdasarkan input slider
    const numPoints = simPointsCount ? parseInt(simPointsCount.value) : 100;
    simulatedData = [];

    // Ambil radius area dari slider (dalam km), konversi ke derajat (1 derajat ≈ 111 km)
    const radiusKm = simRadiusRange ? parseInt(simRadiusRange.value) : 10;
    const radiusDeg = radiusKm / 111;

    for (let i = 0; i < numPoints; i++) {
        // Sebaran dalam lingkaran dengan radius sesuai slider
        const angle = Math.random() * 2 * Math.PI;
        const r = Math.sqrt(Math.random()) * radiusDeg; // sqrt untuk distribusi merata dalam lingkaran
        const latOffset = r * Math.cos(angle);
        const lngOffset = r * Math.sin(angle);
        simulatedData.push([latlng.lat + latOffset, latlng.lng + lngOffset, 1, new Date().getFullYear()]);
    }
    
    const finalData = getFilteredPoints(simulatedData);
    renderHeatmap(finalData);
    
    // Update modul
    if (modul1Toggle && modul1Toggle.checked) renderModul1();
    if (modul2Toggle && modul2Toggle.checked) renderModul2();
    if (modul3Toggle && modul3Toggle.checked) renderModul3();
    if (modul4Toggle && modul4Toggle.checked) renderModul4();
}

map.on('click', function (e) {
    if (isSimulationMode) {
        generateSimulatedFire(e.latlng);
    }
});

// =============================
// Filter Hutan Murni (Point in Polygon)
// =============================
function getFilteredPoints(points) {
    if (!filterHutanToggle || !filterHutanToggle.checked) return points;
    
    if (!hutanGeojsonData && !semakGeojsonData) {
        alert("Peringatan: File HutanLahanRendah.geojson belum selesai dimuat atau gagal dimuat oleh browser. Silakan Hard Refresh (Ctrl+F5)!");
        return points;
    }

    try {
        const turfPoints = turf.featureCollection(
            points.map(p => turf.point([p[1], p[0]], { originalData: p }))
        );
        
        let filteredFeatures = [];
        
        // Optimasi: Hitung BBox dari seluruh titik api
        const pointsBbox = turf.bbox(turfPoints);
        
        if (hutanGeojsonData && hutanGeojsonData.features) {
            // Filter polygon hutan yang berdekatan dengan titik api terlebih dahulu menggunakan BBox
            const nearbyHutan = hutanGeojsonData.features.filter(f => f.bbox && doBboxesIntersect(f.bbox, pointsBbox));
            if (nearbyHutan.length > 0) {
                const ptsInHutan = turf.pointsWithinPolygon(turfPoints, turf.featureCollection(nearbyHutan));
                filteredFeatures = filteredFeatures.concat(ptsInHutan.features);
            }
        }
        
        if (semakGeojsonData && semakGeojsonData.features) {
            const nearbySemak = semakGeojsonData.features.filter(f => f.bbox && doBboxesIntersect(f.bbox, pointsBbox));
            if (nearbySemak.length > 0) {
                const ptsInSemak = turf.pointsWithinPolygon(turfPoints, turf.featureCollection(nearbySemak));
                filteredFeatures = filteredFeatures.concat(ptsInSemak.features);
            }
        }
        
        const uniquePoints = [];
        const seen = new Set();
        for (const f of filteredFeatures) {
            const p = f.properties.originalData;
            const id = p[0] + ',' + p[1];
            if (!seen.has(id)) {
                seen.add(id);
                uniquePoints.push(p);
            }
        }
        
        // Debugging feedback
        if (uniquePoints.length === 0) {
            console.warn("Peringatan: 0 titik ditemukan di dalam poligon. Apakah format koordinat (CRS) Peta Hutan Anda menggunakan UTM dan bukan WGS84?");
        }
        
        return uniquePoints;
    } catch(e) {
        console.error("Filter Error:", e);
        alert("Terjadi kesalahan saat memfilter data: " + e.message);
        return points;
    }
}

if (filterHutanToggle) {
    filterHutanToggle.addEventListener('change', function() {
        if (filterLoading) filterLoading.style.display = 'block';
        
        setTimeout(() => {
            if (isSimulationMode) {
                if (simulatedData.length > 0) {
                    const finalData = getFilteredPoints(simulatedData);
                    renderHeatmap(finalData);
                    if (modul1Toggle && modul1Toggle.checked) renderModul1();
                    if (modul2Toggle && modul2Toggle.checked) renderModul2();
                    if (modul3Toggle && modul3Toggle.checked) renderModul3();
                    if (modul4Toggle && modul4Toggle.checked) renderModul4();
                }
            } else {
                updateMapFromSlider();
            }
            if (filterLoading) filterLoading.style.display = 'none';
        }, 50);
    });
}

// =============================
// Modul Cerdas Logic
// =============================

// =============================
// Helper: Ambil titik aktif saat ini
// =============================
function getActivePoints() {
    let points = allData;
    if (isSimulationMode) {
        points = simulatedData;
    } else {
        const selectedYear = parseInt(yearSlider.value);
        if (selectedYear >= parseInt(yearSlider.min)) {
            points = allData.filter(p => p[3] === selectedYear);
        }
    }
    points = getFilteredPoints(points);
    return points;
}

// =============================
// Modul 1: Pemetaan Zona Bahaya (Hazard Zoning)
// Mempertimbangkan: Kepadatan titik api + Bahan Bakar (Hutan/Semak) + Penghambat (Sungai/Rawa)
// =============================
function renderModul1() {
    if (hexGridLayer) {
        modulLayerGroup.removeLayer(hexGridLayer);
        hexGridLayer = null;
    }
    if (smokeLayer) {
        modulLayerGroup.removeLayer(smokeLayer);
        smokeLayer = null;
    }
    if (!modul1Toggle.checked) return;

    const points = getActivePoints();
    if (points.length === 0) return;

    try {
        const turfPoints = turf.featureCollection(points.map(p => turf.point([p[1], p[0]])));
        const bbox = turf.bbox(turfPoints);
        bbox[0] -= 0.1; bbox[1] -= 0.1; bbox[2] += 0.1; bbox[3] += 0.1;

        const cellSide = 10;
        const hexGrid = turf.hexGrid(bbox, cellSide, { units: 'kilometers' });
        const collected = turf.collect(hexGrid, turfPoints, 'intensity', 'values');

        hexGridLayer = L.geoJSON(collected, {
            style: function (feature) {
                const count = feature.properties.values ? feature.properties.values.length : 0;
                if (count === 0) return { fillOpacity: 0, opacity: 0, weight: 0 };

                // --- Skor Kepadatan (0-100) ---
                const densityScore = Math.min(count / 2, 100);

                // --- Faktor Bahan Bakar (0-100) --- OPTIMIZED: BBox-only check
                let fuelScore = 0;
                try {
                    const hexBbox = turf.bbox(feature);
                    if (hutanGeojsonData) {
                        for (const f of hutanGeojsonData.features) {
                            if (doBboxesIntersect(hexBbox, f.bbox)) { fuelScore += 60; break; }
                        }
                    }
                    if (semakGeojsonData) {
                        for (const f of semakGeojsonData.features) {
                            if (doBboxesIntersect(hexBbox, f.bbox)) { fuelScore += 40; break; }
                        }
                    }
                } catch(e) {}
                fuelScore = Math.min(fuelScore, 100);

                // --- Faktor Penghambat Alami (0-100) --- OPTIMIZED: BBox-only check
                let barrierScore = 0;
                try {
                    const hexBbox2 = turf.bbox(feature);
                    if (sungaiGeojsonData) {
                        for (const f of sungaiGeojsonData.features) {
                            if (doBboxesIntersect(hexBbox2, f.bbox)) { barrierScore += 50; break; }
                        }
                    }
                    if (rawaGeojsonData) {
                        for (const f of rawaGeojsonData.features) {
                            if (doBboxesIntersect(hexBbox2, f.bbox)) { barrierScore += 50; break; }
                        }
                    }
                } catch(e) {}
                barrierScore = Math.min(barrierScore, 100);

                // --- Skor Akhir ---
                const finalScore = (densityScore * 0.5) + (fuelScore * 0.3) - (barrierScore * 0.2);
                feature.properties.finalScore = Math.round(finalScore);
                feature.properties.densityScore = Math.round(densityScore);
                feature.properties.fuelScore = Math.round(fuelScore);
                feature.properties.barrierScore = Math.round(barrierScore);

                let color = '#22c55e';
                if (finalScore >= 50) color = '#ef4444';
                else if (finalScore >= 25) color = '#eab308';

                return { color: color, weight: 1, opacity: 0.8, fillOpacity: 0.45 };
            },
            onEachFeature: function (feature, layer) {
                const count = feature.properties.values ? feature.properties.values.length : 0;
                if (count > 0) {
                    const fs = feature.properties.finalScore || 0;
                    let status = "Zona Hijau (Relatif Aman)";
                    if (fs >= 50) status = "🔴 Zona Merah (Bahaya Maksimal)";
                    else if (fs >= 25) status = "🟡 Zona Kuning (Siaga Evakuasi)";
                    else status = "🟢 Zona Hijau (Relatif Aman)";

                    layer.bindPopup(`
                        <div style="font-family:'Inter',sans-serif;min-width:200px;">
                            <strong style="font-size:13px;">${status}</strong><br><hr style="margin:5px 0;">
                            <table style="font-size:11px;width:100%;">
                                <tr><td>🔥 Hotspot</td><td style="text-align:right"><b>${count}</b></td></tr>
                                <tr><td>📊 Skor Kepadatan</td><td style="text-align:right">${feature.properties.densityScore}</td></tr>
                                <tr><td>🌿 Faktor Bahan Bakar</td><td style="text-align:right">${feature.properties.fuelScore}</td></tr>
                                <tr><td>🌊 Faktor Penghambat</td><td style="text-align:right">${feature.properties.barrierScore}</td></tr>
                                <tr><td><b>Skor Akhir</b></td><td style="text-align:right"><b>${fs}</b></td></tr>
                            </table>
                        </div>
                    `);
                }
            }
        });

        modulLayerGroup.addLayer(hexGridLayer);
        
        // --- Zona Dampak Asap (ISPA) ---
        const windSpeed = windSpeedRange ? parseInt(windSpeedRange.value) : 0;
        const windDir = windDirectionRange ? parseInt(windDirectionRange.value) : 0;
        
        if (windSpeed > 0) {
            smokeLayer = L.layerGroup();
            const clusters = getTopFireClusters(points, 10, 5, 5);
            clusters.forEach((cluster, idx) => {
                const fireCenter = turf.center(cluster);
                const smokeRadius = (windSpeed / 80) * 40 + 10;
                const bearing1 = windDir - 20;
                const bearing2 = windDir + 20;
                const windName = getWindDirectionName(windDir);
                try {
                    const smokeSector = turf.sector(fireCenter, smokeRadius, bearing1, bearing2, {units: 'kilometers'});
                    const smokePoly = L.geoJSON(smokeSector, {
                        style: { color: '#64748b', weight: 1, fillOpacity: 0.3, dashArray: '3, 3' }
                    }).bindPopup(`<div style="font-family:'Inter',sans-serif;min-width:200px;">
                        <strong>🌫️ Zona Waspada ISPA (Klaster ${idx + 1})</strong>
                        <hr style="margin:5px 0;">
                        <table style="font-size:11px;width:100%;">
                            <tr><td>Arah Angin</td><td style="text-align:right"><b>${windName} (${windDir}°)</b></td></tr>
                            <tr><td>Kecepatan Angin</td><td style="text-align:right"><b>${windSpeed} km/h</b></td></tr>
                            <tr><td>Jangkauan Asap</td><td style="text-align:right"><b>${smokeRadius.toFixed(1)} km</b></td></tr>
                        </table>
                        <p style="font-size:10px;color:#888;margin-top:5px;">⚠️ Warga di zona ini disarankan menggunakan masker N95 dan menghindari aktivitas luar ruangan.</p>
                    </div>`);
                    smokeLayer.addLayer(smokePoly);
                } catch(e) {}
            });
            modulLayerGroup.addLayer(smokeLayer);
        }

    } catch (e) {
        console.error("Modul 1 Error:", e);
    }
}

// =============================
// Helper: Kelompokkan titik api menggunakan DBSCAN (max 10km radius)
// =============================
function getTopFireClusters(points, maxDist = 10, minPts = 5, topN = 5) {
    if (points.length < minPts) return [];
    
    const turfPoints = turf.featureCollection(points.map(p => turf.point([p[1], p[0]])));
    const clustered = turf.clustersDbscan(turfPoints, maxDist, { units: 'kilometers', minPoints: minPts });
    
    const clusterGroups = {};
    turf.clusterEach(clustered, 'cluster', function (cluster, clusterValue) {
        clusterGroups[clusterValue] = cluster;
    });
    
    const sortedClusters = Object.values(clusterGroups).sort((a, b) => b.features.length - a.features.length);
    return sortedClusters.slice(0, topN);
}

// =============================
// Modul 2: Jalur Evakuasi Cerdas
// Mengikuti jaringan jalan, memperhatikan sungai sebagai penghalang (Per-Klaster)
// =============================
function renderModul2() {
    if (evacuationRoutesLayer) {
        modulLayerGroup.removeLayer(evacuationRoutesLayer);
        evacuationRoutesLayer = null;
    }
    if (!modul2Toggle.checked) return;

    const points = getActivePoints();
    if (points.length === 0) return;

    try {
        const routes = L.layerGroup();
        const clusters = getTopFireClusters(points, 10, 5, 5);
        const clustersToProcess = clusters.length > 0 ? clusters : [turf.featureCollection(points.map(p => turf.point([p[1], p[0]])))];

        clustersToProcess.forEach((clusterPoints, clusterIdx) => {
            const fireCenter = turf.center(clusterPoints);
            const fireCenterCoords = fireCenter.geometry.coordinates;

            const dangerZone = turf.buffer(fireCenter, 10, { units: 'kilometers' });
            const dangerZoneLayer = L.geoJSON(dangerZone, {
                style: { color: '#ef4444', weight: 2, dashArray: '5, 5', fillOpacity: 0.08 }
            }).bindPopup(`<div style="font-family:'Inter',sans-serif;min-width:200px;">
                <strong>⚠️ Zona Bahaya (Klaster ${clusterIdx + 1})</strong>
                <hr style="margin:5px 0;">
                <table style="font-size:11px;width:100%;">
                    <tr><td>Radius bahaya</td><td style="text-align:right"><b>10 km</b></td></tr>
                    <tr><td>Titik api</td><td style="text-align:right"><b>${clusterPoints.features.length}</b></td></tr>
                    <tr><td>Pusat</td><td style="text-align:right">${fireCenterCoords[1].toFixed(4)}, ${fireCenterCoords[0].toFixed(4)}</td></tr>
                </table>
                <p style="font-size:10px;color:#ef4444;margin-top:5px;">⚠️ Seluruh warga di dalam radius ini harus segera dievakuasi!</p>
            </div>`);
            routes.addLayer(dangerZoneLayer);

            let safeSettlements = [];
            const allSettlements = getPemukimanCentroids();
            if (allSettlements.length > 0) {
                // BBox pre-filter: hanya cek permukiman dalam radius 60km (0.55 derajat)
                const fcCoords = fireCenter.geometry.coordinates;
                const degFilter = 0.55;
                for (const s of allSettlements) {
                    const dx = Math.abs(s.coords[0] - fcCoords[0]);
                    const dy = Math.abs(s.coords[1] - fcCoords[1]);
                    if (dx > degFilter || dy > degFilter) continue;
                    const dist = turf.distance(fireCenter, s.centroid, { units: 'kilometers' });
                    if (dist > 15 && dist < 50) {
                        safeSettlements.push({ feature: s.feature, centroid: s.centroid, distance: dist });
                    }
                }
                safeSettlements.sort((a, b) => a.distance - b.distance);
            }

            const targets = safeSettlements.slice(0, 1);

            if (targets.length > 0) {
                targets.forEach((target) => {
                    const targetCoords = target.centroid.geometry.coordinates;
                    const bearing = turf.bearing(fireCenter, target.centroid);
                    const startPt = turf.destination(fireCenter, 3, bearing, { units: 'kilometers' });
                    const startCoords = startPt.geometry.coordinates;

                    // === Bangun rute menggunakan OSRM Routing API ===
                    const startLatLng = [startCoords[1], startCoords[0]];
                    const endLatLng = [targetCoords[1], targetCoords[0]];
                    
                    // URL OSRM API (Gunakan server demo public)
                    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${startLatLng[1]},${startLatLng[0]};${endLatLng[1]},${endLatLng[0]}?overview=full&geometries=geojson`;

                    fetch(osrmUrl)
                        .then(response => response.json())
                        .then(data => {
                            let routeCoords = [];
                            if (data.code === 'Ok' && data.routes.length > 0) {
                                // OSRM mengembalikan LineString GeoJSON: [[lng, lat], [lng, lat], ...]
                                const geom = data.routes[0].geometry;
                                routeCoords = geom.coordinates.map(coord => [coord[1], coord[0]]); // Balik ke [lat, lng] untuk Leaflet
                            } else {
                                // Fallback: Garis lurus jika tidak ada rute jalan raya
                                routeCoords = [startLatLng, endLatLng];
                            }

                            const routeLine = L.polyline(routeCoords, {
                                color: '#22c55e', weight: 5, opacity: 0.9,
                                dashArray: data.code !== 'Ok' ? '10, 10' : ''
                            }).bindPopup(`<b>Rute Evakuasi (Klaster ${clusterIdx + 1})</b><br>Jarak: ${data.code === 'Ok' ? (data.routes[0].distance / 1000).toFixed(1) : target.distance.toFixed(1)} km<br>${data.code === 'Ok' ? 'Mengikuti Jalan Raya Asli (OSRM)' : 'Garis Lurus (Fallback)'}`);
                            
                            routes.addLayer(routeLine);

                            // Deteksi Penyeberangan Sungai
                            if (sungaiGeojsonData && sungaiGeojsonData.features) {
                                const routeLine2 = turf.lineString(routeCoords.map(c => [c[1], c[0]]));
                                const routeBbox = turf.bbox(routeLine2);
                                for (const riverFeat of sungaiGeojsonData.features) {
                                    try {
                                        if (!doBboxesIntersect(routeBbox, riverFeat.bbox)) continue;
                                        const intersections = turf.lineIntersect(routeLine2, riverFeat);
                                        if (intersections.features.length > 0) {
                                            const pt = intersections.features[0];
                                            const warningIcon = L.divIcon({ className: 'custom-div-icon', html: '<div style="background:#f59e0b;color:#000;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:bold;border:2px solid #fff;">⚠</div>', iconSize: [24, 24], iconAnchor: [12, 12] });
                                            L.marker([pt.geometry.coordinates[1], pt.geometry.coordinates[0]], { icon: warningIcon }).bindPopup('<b>⚠️ Penyeberangan Sungai</b>').addTo(routes);
                                            break;
                                        }
                                    } catch(e) {}
                                }
                            }
                        })
                        .catch(err => {
                            console.error("OSRM Routing failed, falling back to straight line:", err);
                            const routeLine = L.polyline([startLatLng, endLatLng], {
                                color: '#22c55e', weight: 5, opacity: 0.9, dashArray: '10, 10'
                            }).bindPopup(`<b>Rute Evakuasi (Klaster ${clusterIdx + 1})</b><br>Jarak lurus: ${target.distance.toFixed(1)} km`);
                            routes.addLayer(routeLine);
                        });

                    const safeIcon = L.divIcon({ className: 'custom-div-icon', html: '<div style="background:#22c55e;color:#fff;border-radius:50%;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:16px;border:2px solid #fff;">🏠</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
                    L.marker([targetCoords[1], targetCoords[0]], { icon: safeIcon }).bindPopup(`<b>Pusat Bantuan Terpadu (Klaster ${clusterIdx + 1})</b>`).addTo(routes);

                    // Garis cabang ke tenda-tenda Posko (Modul 3 offsets)
                    const offsetKesehatan = [targetCoords[1] + 0.002, targetCoords[0] + 0.002];
                    const offsetLogistik = [targetCoords[1] - 0.002, targetCoords[0] - 0.002];
                    
                    routes.addLayer(L.polyline([[targetCoords[1], targetCoords[0]], offsetKesehatan], { color: '#22c55e', weight: 3, dashArray: '2, 4' }));
                    routes.addLayer(L.polyline([[targetCoords[1], targetCoords[0]], offsetLogistik], { color: '#22c55e', weight: 3, dashArray: '2, 4' }));

                    // === Rute Ambulans ke Rumah Sakit Terdekat ===
                    if (rsGeojsonData && rsGeojsonData.features.length > 0) {
                        let nearestRS = null;
                        let minRSDist = Infinity;
                        rsGeojsonData.features.forEach(rs => {
                            const d = turf.distance(target.centroid, rs);
                            if (d < minRSDist) { minRSDist = d; nearestRS = rs; }
                        });
                        
                        if (nearestRS) {
                            const rsCoords = nearestRS.geometry.coordinates;
                            const rsOsrmUrl = `https://router.project-osrm.org/route/v1/driving/${offsetKesehatan[1]},${offsetKesehatan[0]};${rsCoords[0]},${rsCoords[1]}?overview=full&geometries=geojson`;
                            
                            fetch(rsOsrmUrl)
                            .then(response => response.json())
                            .then(rsData => {
                                let rsRouteCoords = [];
                                if (rsData.code === 'Ok' && rsData.routes.length > 0) {
                                    rsRouteCoords = rsData.routes[0].geometry.coordinates.map(coord => [coord[1], coord[0]]);
                                } else {
                                    rsRouteCoords = [[offsetKesehatan[0], offsetKesehatan[1]], [rsCoords[1], rsCoords[0]]];
                                }
                                const rsRouteLine = L.polyline(rsRouteCoords, {
                                    color: '#ef4444', weight: 4, opacity: 0.8, dashArray: '5, 10'
                                }).bindPopup(`<b>🚑 Rute Ambulans Rujukan Kritis</b><br>Dari Posko Kesehatan ke ${nearestRS.properties.Nama}<br>Jarak Tempuh: ${rsData.code === 'Ok' ? (rsData.routes[0].distance / 1000).toFixed(1) : minRSDist.toFixed(1)} km`);
                                routes.addLayer(rsRouteLine);
                            })
                            .catch(err => console.error("OSRM Ambulance fail:", err));
                        }
                    }
                });
            } else {
                const lampungCenter = turf.point([105.0, -4.8]);
                let inlandBearing = turf.bearing(fireCenter, lampungCenter);
                if (Math.abs(inlandBearing) < 1) inlandBearing = 0;

                const riskEdge = turf.destination(fireCenter, 3, inlandBearing, { units: 'kilometers' });
                const safeZoneCenter = turf.destination(fireCenter, 20, inlandBearing, { units: 'kilometers' });

                const route1 = L.polyline([
                    [riskEdge.geometry.coordinates[1], riskEdge.geometry.coordinates[0]],
                    [safeZoneCenter.geometry.coordinates[1], safeZoneCenter.geometry.coordinates[0]]
                ], { color: '#22c55e', weight: 5, opacity: 0.9 }).bindPopup(`<b>Rute Evakuasi (Klaster ${clusterIdx + 1})</b>`);
                routes.addLayer(route1);

                const safeZoneCircle = turf.circle(safeZoneCenter, 1.5, { units: 'kilometers' });
                routes.addLayer(L.geoJSON(safeZoneCircle, { style: { color: '#22c55e', fillOpacity: 0.35, weight: 2 } }).bindPopup('<b>Titik Kumpul Aman</b>'));
            }

            const fireIcon = L.divIcon({ className: 'custom-div-icon', html: '<div style="background:#ef4444;color:#fff;border-radius:50%;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-size:16px;border:2px solid #fff;">🔥</div>', iconSize: [28, 28], iconAnchor: [14, 14] });
            L.marker([fireCenterCoords[1], fireCenterCoords[0]], { icon: fireIcon }).bindPopup(`<b>Pusat Kebakaran (Klaster ${clusterIdx + 1})</b>`).addTo(routes);
        });

        evacuationRoutesLayer = routes;
        modulLayerGroup.addLayer(evacuationRoutesLayer);
    } catch (e) { console.error("Modul 2 Error:", e); }
}

// =============================
// Modul 3: Manajemen Posko Darurat
// Ditempatkan di dekat permukiman, divalidasi akses jalan (Per-Klaster)
// =============================
function renderModul3() {
    if (poskoLayer) {
        modulLayerGroup.removeLayer(poskoLayer);
        poskoLayer = null;
    }
    if (!modul3Toggle.checked) return;

    const points = getActivePoints();
    if (points.length === 0) return;

    try {
        const poskos = L.layerGroup();
        const clusters = getTopFireClusters(points, 10, 5, 3); // Ambil top 3 klaster untuk posko
        const clustersToProcess = clusters.length > 0 ? clusters : [turf.featureCollection(points.map(p => turf.point([p[1], p[0]])))];

        const poskoTypes = [
            { name: 'Posko Pengungsian', emoji: '🏕️', minDist: 15, maxDist: 50, icon: '<div class="marker-tent"><i class="fa-solid fa-tent"></i></div>', desc: 'Penampungan warga.' },
            { name: 'Posko Logistik', emoji: '📦', minDist: 10, maxDist: 30, icon: '<div class="marker-logistic"><i class="fa-solid fa-box"></i></div>', desc: 'Pusat distribusi bantuan.' },
            { name: 'Posko Kesehatan', emoji: '⚕️', minDist: 12, maxDist: 35, icon: '<div class="marker-health"><i class="fa-solid fa-plus"></i></div>', desc: 'Pertolongan medis darurat.' }
        ];

        clustersToProcess.forEach((clusterPoints, clusterIdx) => {
            const fireCenter = turf.center(clusterPoints);
            const usedSettlements = new Set();

            if (pemukimanGeojsonData && pemukimanGeojsonData.features) {
                let settlements = [];
                const allSettlements = getPemukimanCentroids();
                const fcCoords = fireCenter.geometry.coordinates;
                const degFilter = 0.55;
                for (const s of allSettlements) {
                    const dx = Math.abs(s.coords[0] - fcCoords[0]);
                    const dy = Math.abs(s.coords[1] - fcCoords[1]);
                    if (dx > degFilter || dy > degFilter) continue;
                    const dist = turf.distance(fireCenter, s.centroid, { units: 'kilometers' });
                    settlements.push({ feature: s.feature, centroid: s.centroid, distance: dist });
                }
                // Sort dari terdekat ke terjauh
                settlements.sort((a, b) => a.distance - b.distance);

                // Cari 1 permukiman aman terdekat (minimal 10km) untuk Pusat Terpadu
                let centerSettlement = settlements.find(s => s.distance >= 10);

                if (centerSettlement) {
                    const coords = centerSettlement.centroid.geometry.coordinates;

                    // Optimasi BBox untuk mencari jalan terdekat
                    let jalanTerdekat = 'Tidak diketahui';
                    if (jalanGeojsonData && jalanGeojsonData.features) {
                        let minRoadDist = Infinity;
                        // BBox sederhana: ~2km ≈ 0.018 derajat
                        const d = 0.018;
                        const searchBox = [coords[0] - d, coords[1] - d, coords[0] + d, coords[1] + d];
                        for (const roadFeat of jalanGeojsonData.features) {
                            try {
                                if (!doBboxesIntersect(searchBox, roadFeat.bbox)) continue;
                                const snapped = turf.nearestPointOnLine(roadFeat, centerSettlement.centroid);
                                const rd = turf.distance(centerSettlement.centroid, snapped, { units: 'kilometers' });
                                if (rd < minRoadDist) minRoadDist = rd;
                            } catch(e) {}
                        }
                        jalanTerdekat = minRoadDist < 100 ? minRoadDist.toFixed(1) + ' km' : 'Tidak diketahui';
                    }

                    // Tempatkan ketiga posko secara berdekatan (Pusat Terpadu)
                    const offsets = [
                        [0, 0], // Pengungsian di tengah
                        [0.002, 0.002], // Kesehatan geser utara timur (~200m)
                        [-0.002, -0.002] // Logistik geser selatan barat (~200m)
                    ];

                    poskoTypes.forEach((poskoType, idx) => {
                        const lat = coords[1] + offsets[idx][0];
                        const lng = coords[0] + offsets[idx][1];
                        const marker = L.marker([lat, lng], { icon: L.divIcon({ className: 'custom-div-icon', html: poskoType.icon, iconSize: [28, 28] }) })
                            .bindPopup(`<div style="font-family:'Inter',sans-serif;min-width:180px;"><strong>${poskoType.emoji} ${poskoType.name} (Klaster ${clusterIdx + 1})</strong><hr style="margin:5px 0;"><table style="font-size:11px;width:100%;"><tr><td>Jarak ke api</td><td style="text-align:right"><b>${centerSettlement.distance.toFixed(1)} km</b></td></tr><tr><td>Akses jalan</td><td style="text-align:right">${jalanTerdekat}</td></tr></table><p style="font-size:10px;color:#666;margin-top:5px;"><b>Pusat Bantuan Terpadu</b><br>${poskoType.desc}</p></div>`);
                        poskos.addLayer(marker);
                    });

                    // Rute Penyelamatan Mandiri Korban dari Area Kebakaran ke Posko Darurat
                    const korbanLngLat = [fireCenter.geometry.coordinates[0], fireCenter.geometry.coordinates[1]];
                    const poskoLngLat = [coords[0], coords[1]];
                    const osrmKorban = `https://router.project-osrm.org/route/v1/driving/${korbanLngLat[0]},${korbanLngLat[1]};${poskoLngLat[0]},${poskoLngLat[1]}?overview=full&geometries=geojson`;
                    
                    fetch(osrmKorban)
                    .then(response => response.json())
                    .then(data => {
                        let routeCoords = [];
                        if (data.code === 'Ok' && data.routes.length > 0) {
                            routeCoords = data.routes[0].geometry.coordinates.map(coord => [coord[1], coord[0]]);
                        } else {
                            routeCoords = [[korbanLngLat[1], korbanLngLat[0]], [poskoLngLat[1], poskoLngLat[0]]];
                        }
                        const korbanLine = L.polyline(routeCoords, { color: '#8b5cf6', weight: 4, dashArray: '5, 5', opacity: 0.8 }).bindPopup(`<b>🏃 Rute Penyelamatan Korban Terdampak</b><br>Menuju Posko Pengungsian terdekat<br>Jarak: ${data.code === 'Ok' ? (data.routes[0].distance / 1000).toFixed(1) : 'Unknown'} km`);
                        poskos.addLayer(korbanLine);
                    }).catch(e => {});

                } else {
                    // Fallback jika tidak ada permukiman >= 10km
                    poskoTypes.forEach((poskoType) => {
                        const lampungCenter = turf.point([105.0, -4.8]);
                        const bearing = turf.bearing(fireCenter, lampungCenter);
                        const fallbackPt = turf.destination(fireCenter, poskoType.minDist, bearing, { units: 'kilometers' });
                        const marker = L.marker([fallbackPt.geometry.coordinates[1], fallbackPt.geometry.coordinates[0]], { icon: L.divIcon({ className: 'custom-div-icon', html: poskoType.icon, iconSize: [28, 28] }) })
                            .bindPopup(`<b>${poskoType.emoji} ${poskoType.name} (Klaster ${clusterIdx + 1})</b><br>${poskoType.desc}<br><i style="font-size:10px;color:#999;">Posisi estimasi (data permukiman belum dimuat)</i>`);
                        poskos.addLayer(marker);
                    });
                }
            } else {
                // Fallback tanpa data permukiman
                const lampungCenter = turf.point([105.0, -4.8]);
                let inlandBearing = turf.bearing(fireCenter, lampungCenter);
                if (Math.abs(inlandBearing) < 1) inlandBearing = 0;

                const pPengungsian = turf.destination(fireCenter, 20, inlandBearing, { units: 'kilometers' });
                const iconP = L.divIcon({ className: 'custom-div-icon', html: '<div class="marker-tent"><i class="fa-solid fa-tent"></i></div>', iconSize: [28, 28] });
                poskos.addLayer(L.marker([pPengungsian.geometry.coordinates[1], pPengungsian.geometry.coordinates[0]], { icon: iconP }).bindPopup(`<b>🏕️ Posko Pengungsian (Klaster ${clusterIdx + 1})</b><br>Jarak >20km dari pusat api.`));
            }
        });

        poskoLayer = poskos;
        modulLayerGroup.addLayer(poskoLayer);
    } catch (e) { console.error("Modul 3 Error:", e); }
}

// =============================
// Modul 4: Rencana Sekat Bakar
// Memanfaatkan sungai, rawa, dan jalan sebagai penghalang alami (Per-Klaster)
// =============================
function renderModul4() {
    if (firebreakLayer) {
        modulLayerGroup.removeLayer(firebreakLayer);
        firebreakLayer = null;
    }
    if (!modul4Toggle.checked) return;

    const points = getActivePoints();
    if (points.length === 0) return;

    try {
        const mitigasi = L.layerGroup();
        const clusters = getTopFireClusters(points, 10, 5, 5); // Ambil top 5 klaster
        const clustersToProcess = clusters.length > 0 ? clusters : [turf.featureCollection(points.map(p => turf.point([p[1], p[0]])))];

        clustersToProcess.forEach((clusterPoints, clusterIdx) => {
            let firebreakGeom = null;
            if (clusterPoints.features.length >= 3) {
                const hull = turf.convex(clusterPoints);
                if (hull) firebreakGeom = turf.buffer(hull, 2, { units: 'kilometers' });
            }
            if (!firebreakGeom) {
                const center = turf.center(clusterPoints);
                firebreakGeom = turf.circle(center, 3, { units: 'kilometers' });
            }

            // --- Logika Angin (Shift Zona Bahaya) ---
            const windSpeed = windSpeedRange ? parseInt(windSpeedRange.value) : 0;
            const windDir = windDirectionRange ? parseInt(windDirectionRange.value) : 0;
            if (windSpeed > 0 && firebreakGeom) {
                const shiftKm = (windSpeed / 80) * 5; // Geser max 5km
                try {
                    firebreakGeom = turf.transformTranslate(firebreakGeom, shiftKm, windDir, {units: 'kilometers'});
                } catch(e) {}
            }

            const windName = getWindDirectionName(windDir);

            const firebreakPoly = L.geoJSON(firebreakGeom, {
                style: { color: '#ef4444', weight: 4, dashArray: '10, 10', opacity: 0.9, fillOpacity: 0.05 }
            }).bindPopup(`<div style="font-family:'Inter',sans-serif;min-width:200px;">
                <strong>🔥 Garis Sekat Bakar (Klaster ${clusterIdx + 1})</strong>
                <hr style="margin:5px 0;">
                <table style="font-size:11px;width:100%;">
                    <tr><td>Buffer radius</td><td style="text-align:right"><b>2 km</b></td></tr>
                    <tr><td>Titik api di klaster</td><td style="text-align:right"><b>${clusterPoints.features.length}</b></td></tr>
                    ${windSpeed > 0 ? `<tr><td>Geser angin</td><td style="text-align:right"><b>${(windSpeed/80*5).toFixed(1)} km ke ${windName}</b></td></tr>` : ''}
                </table>
                <p style="font-size:10px;color:#888;margin-top:5px;">Perimeter luar yang harus dibangun sekat buatan atau memanfaatkan penghambat alami.</p>
            </div>`);
            mitigasi.addLayer(firebreakPoly);

            const firebreakBuffer = turf.buffer(firebreakGeom, 1, { units: 'kilometers' });
            const bufferBbox = turf.bbox(firebreakBuffer);

            const fireCenter = turf.center(clusterPoints);
            
            if (sungaiGeojsonData && sungaiGeojsonData.features) {
                let nearestRiverPt = null;
                let minRiverDist = Infinity;
                for (const river of sungaiGeojsonData.features) {
                    try {
                        if (!doBboxesIntersect(bufferBbox, river.bbox)) continue;
                        if (turf.booleanIntersects(river, firebreakBuffer)) {
                            mitigasi.addLayer(L.geoJSON(river, { style: { color: '#3b82f6', weight: 4, opacity: 0.8 } }).bindPopup(`<div style="font-family:'Inter',sans-serif;min-width:180px;">
                                <strong>🌊 Penghambat Alami (Sungai)</strong>
                                <hr style="margin:5px 0;">
                                <p style="font-size:11px;">Sungai ini memotong perimeter sekat bakar klaster ${clusterIdx + 1}. Api sulit melintasi badan air ini secara alami.</p>
                                <p style="font-size:10px;color:#888;">Tidak perlu membangun sekat buatan di segmen ini.</p>
                            </div>`));
                        }
                        // Cari titik pengambilan air terdekat
                        const snapped = turf.nearestPointOnLine(river, fireCenter);
                        const dist = turf.distance(fireCenter, snapped, { units: 'kilometers' });
                        if (dist < minRiverDist) {
                            minRiverDist = dist;
                            nearestRiverPt = snapped;
                        }
                    } catch(e) {}
                }
                
                // Jika ada sungai dalam radius 5km, buat rute pompa air
                if (nearestRiverPt && minRiverDist < 5) {
                    const waterIcon = L.divIcon({ className: 'custom-div-icon', html: '<div style="background:#3b82f6;color:white;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;border:2px solid white;"><i class="fa-solid fa-droplet"></i></div>', iconSize: [24, 24] });
                    const waterMarker = L.marker([nearestRiverPt.geometry.coordinates[1], nearestRiverPt.geometry.coordinates[0]], { icon: waterIcon }).bindPopup(`<div style="font-family:'Inter',sans-serif;min-width:180px;">
                        <strong>💧 Titik Pengambilan Air Pemadam</strong>
                        <hr style="margin:5px 0;">
                        <table style="font-size:11px;width:100%;">
                            <tr><td>Jarak ke pusat api</td><td style="text-align:right"><b>${minRiverDist.toFixed(1)} km</b></td></tr>
                            <tr><td>Metode</td><td style="text-align:right">Pompa Air Darat</td></tr>
                        </table>
                        <p style="font-size:10px;color:#888;margin-top:5px;">Titik terdekat di sungai untuk menyedot air pemadam kebakaran.</p>
                    </div>`);
                    mitigasi.addLayer(waterMarker);
                    
                    const waterLine = L.polyline([
                        [fireCenter.geometry.coordinates[1], fireCenter.geometry.coordinates[0]],
                        [nearestRiverPt.geometry.coordinates[1], nearestRiverPt.geometry.coordinates[0]]
                    ], { color: '#3b82f6', weight: 3, dashArray: '5, 5' }).bindPopup(`<div style="font-family:'Inter',sans-serif;min-width:180px;">
                        <strong>💧 Pipa Suplai Air Pemadam</strong>
                        <hr style="margin:5px 0;">
                        <table style="font-size:11px;width:100%;">
                            <tr><td>Panjang pipa</td><td style="text-align:right"><b>${minRiverDist.toFixed(1)} km</b></td></tr>
                            <tr><td>Sumber</td><td style="text-align:right">Sungai terdekat</td></tr>
                            <tr><td>Tujuan</td><td style="text-align:right">Pusat api klaster ${clusterIdx + 1}</td></tr>
                        </table>
                    </div>`);
                    mitigasi.addLayer(waterLine);
                }
            }

            if (rawaGeojsonData && rawaGeojsonData.features) {
                for (const swamp of rawaGeojsonData.features) {
                    try {
                        if (!doBboxesIntersect(bufferBbox, swamp.bbox)) continue;
                        if (turf.booleanIntersects(swamp, firebreakBuffer)) {
                            mitigasi.addLayer(L.geoJSON(swamp, { style: { color: '#0ea5e9', weight: 0, fillOpacity: 0.5 } }).bindPopup(`<div style="font-family:'Inter',sans-serif;min-width:180px;">
                                <strong>🌊 Penghambat Alami (Rawa)</strong>
                                <hr style="margin:5px 0;">
                                <p style="font-size:11px;">Rawa ini memiliki kelembaban tinggi yang memperlambat rambatan api.</p>
                                <p style="font-size:10px;color:#888;">Berfungsi sebagai penyangga alami di perimeter klaster ${clusterIdx + 1}.</p>
                            </div>`));
                        }
                    } catch(e) {}
                }
            }
            
            if (semakGeojsonData && semakGeojsonData.features) {
                for (const bush of semakGeojsonData.features) {
                    try {
                        if (!doBboxesIntersect(bufferBbox, bush.bbox)) continue;
                        if (turf.booleanIntersects(bush, firebreakBuffer)) {
                            mitigasi.addLayer(L.geoJSON(bush, { style: { color: '#ef4444', weight: 0, fillOpacity: 0.4 } }).bindPopup(`<div style="font-family:'Inter',sans-serif;min-width:180px;">
                                <strong>🔥 Area Kritis (Semak Belukar)</strong>
                                <hr style="margin:5px 0;">
                                <p style="font-size:11px;">Semak belukar kering memiliki tingkat mudah terbakar tinggi. Prioritas utama pembangunan sekat buatan.</p>
                                <p style="font-size:10px;color:#ef4444;">⚠️ Bahan bakar kering! Perlu ditangani segera oleh eskavator.</p>
                            </div>`));
                        }
                    } catch(e) {}
                }
            }

            // Cari Pool Alat Berat Terdekat
            let nearestPool = null;
            let minPoolDist = Infinity;
            
            if (alatBeratGeojsonData && alatBeratGeojsonData.features) {
                alatBeratGeojsonData.features.forEach(pool => {
                    const d = turf.distance(fireCenter, pool);
                    if (d < minPoolDist) {
                        minPoolDist = d;
                        nearestPool = pool;
                    }
                });
            }

            if (nearestPool) {
                const poolCoords = nearestPool.geometry.coordinates;
                const iconExcavator = L.divIcon({
                    className: 'custom-div-icon',
                    html: '<div class="marker-excavator"><i class="fa-solid fa-truck-monster"></i></div>',
                    iconSize: [28, 28]
                });
                const excavator = L.marker(
                    [poolCoords[1], poolCoords[0]],
                    { icon: iconExcavator }
                ).bindPopup(`<b>🚜 ${nearestPool.properties.Nama}</b><br>Jarak ke pusat api: ${minPoolDist.toFixed(1)} km<br>Buldoser: ${nearestPool.properties.Jumlah_Buldoser} unit<br>Eskavator: ${nearestPool.properties.Jumlah_Eskavator} unit`);
                mitigasi.addLayer(excavator);
                
                // Gambar garis arah pergerakan alat berat ke titik api mengikuti jalan
                const osrmExcavator = `https://router.project-osrm.org/route/v1/driving/${poolCoords[0]},${poolCoords[1]};${fireCenter.geometry.coordinates[0]},${fireCenter.geometry.coordinates[1]}?overview=full&geometries=geojson`;
                fetch(osrmExcavator)
                .then(response => response.json())
                .then(data => {
                    let routeCoords = [];
                    if (data.code === 'Ok' && data.routes.length > 0) {
                        routeCoords = data.routes[0].geometry.coordinates.map(coord => [coord[1], coord[0]]);
                    } else {
                        routeCoords = [
                            [poolCoords[1], poolCoords[0]], 
                            [fireCenter.geometry.coordinates[1], fireCenter.geometry.coordinates[0]]
                        ];
                    }
                    const moveLine = L.polyline(routeCoords, { color: '#f59e0b', weight: 4, dashArray: '5, 10', opacity: 0.9 }).bindPopup(`<b>🚜 Rute Konvoi Alat Berat</b><br>Jarak Tempuh: ${data.code === 'Ok' ? (data.routes[0].distance / 1000).toFixed(1) : minPoolDist.toFixed(1)} km`);
                    mitigasi.addLayer(moveLine);
                }).catch(e => {});
            }

        });

        firebreakLayer = mitigasi;
        modulLayerGroup.addLayer(firebreakLayer);
    } catch (e) { console.error("Modul 4 Error:", e); }
}

// Bind Events
if (modul1Toggle) modul1Toggle.addEventListener('change', renderModul1);
if (modul2Toggle) modul2Toggle.addEventListener('change', renderModul2);
if (modul3Toggle) modul3Toggle.addEventListener('change', renderModul3);
if (modul4Toggle) modul4Toggle.addEventListener('change', renderModul4);

// Init
document.addEventListener('DOMContentLoaded', loadData);

// =============================
// AI Action Report / Sistem Pakar
// =============================
const btnReport = document.getElementById('btn-generate-report');
const reportModal = document.getElementById('aiReportModal');
const closeReport = document.getElementById('closeReportModal');
const reportBody = document.getElementById('aiReportBody');

if (btnReport) {
    btnReport.addEventListener('click', () => {
        reportModal.style.display = 'flex';
        reportBody.innerHTML = '<div style="text-align:center; padding:30px;"><i class="fa-solid fa-circle-notch fa-spin fa-2x" style="color:#6366f1;"></i><p style="margin-top:15px;">Sistem Pakar sedang menganalisis data spasial...</p></div>';
        
        setTimeout(() => {
            const points = getActivePoints();
            if (points.length === 0) {
                reportBody.innerHTML = '<div style="padding:20px; text-align:center; color:#ef4444;"><i class="fa-solid fa-circle-xmark fa-2x"></i><p>Tidak ada data titik api aktif untuk dianalisis.</p></div>';
                return;
            }

            const clusters = getTopFireClusters(points, 10, 5, 3);
            if (clusters.length === 0) {
                 reportBody.innerHTML = '<div style="padding:20px; text-align:center; color:#f59e0b;"><i class="fa-solid fa-triangle-exclamation fa-2x"></i><p>Titik api terlalu tersebar, tidak dapat mengidentifikasi klaster bahaya utama.</p></div>';
                 return;
            }

            let htmlStr = '<h2 style="color:#f8fafc; border-bottom:1px solid #334155; padding-bottom:10px; margin-top:0;">📋 Laporan Rencana Aksi (Sistem Pakar)</h2>';
            htmlStr += `<p style="font-size:12px; color:#94a3b8; margin-bottom:20px;">Waktu Analisis: ${new Date().toLocaleString()}</p>`;

            clusters.forEach((cluster, idx) => {
                const count = cluster.features.length;
                const center = turf.center(cluster);
                const hull = cluster.features.length >= 3 ? turf.convex(cluster) : null;
                const area = hull ? (turf.area(hull) / 1000000).toFixed(2) : '~0.5';

                htmlStr += `<div style="background:#0f172a; padding:15px; border-radius:8px; margin-bottom:15px; border-left:4px solid #ef4444;">`;
                htmlStr += `<h3 style="margin-top:0; color:#ef4444; font-size:16px;">🔥 Klaster Bahaya Utama ${idx + 1}</h3>`;
                htmlStr += `<ul style="padding-left:20px; margin-bottom:10px;">
                    <li><b>Intensitas:</b> Terdeteksi ${count} titik panas yang membentuk klaster.</li>
                    <li><b>Estimasi Luas Area Terdampak:</b> ${area} km².</li>
                    <li><b>Koordinat Pusat:</b> ${center.geometry.coordinates[1].toFixed(4)}, ${center.geometry.coordinates[0].toFixed(4)}</li>
                </ul>`;

                // Analisis Permukiman
                let settlementStatus = '<span style="color:#ef4444;">Peringatan: Data batas desa tidak termuat. Lakukan evakuasi radius 5km!</span>';
                let minD = Infinity;
                if (pemukimanGeojsonData && pemukimanGeojsonData.features) {
                    pemukimanGeojsonData.features.forEach(f => {
                        const d = turf.distance(center, turf.centroid(f));
                        if(d < minD) minD = d;
                    });
                    if (minD < 5) {
                        settlementStatus = `<span style="color:#ef4444; font-weight:bold;">KRITIS! Permukiman penduduk terdekat hanya berjarak ${minD.toFixed(1)} km dari pusat api. Evakuasi seketika diperlukan!</span>`;
                    } else if (minD < 10) {
                        settlementStatus = `<span style="color:#f59e0b;">WASPADA. Permukiman terdekat berjarak ${minD.toFixed(1)} km. Segera dirikan Pusat Bantuan Terpadu (Posko).</span>`;
                    } else {
                        settlementStatus = `<span style="color:#10b981;">AMAN. Permukiman terdekat berada di radius sangat aman (${minD.toFixed(1)} km).</span>`;
                    }
                }
                
                htmlStr += `<div style="margin-top:10px; padding:10px; background:#1e293b; border-radius:6px;">
                    <b style="color:#38bdf8;"><i class="fa-solid fa-house-chimney"></i> Analisis Permukiman (Modul 3):</b><br>${settlementStatus}
                </div>`;

                // Rekomendasi Mitigasi
                htmlStr += `<div style="margin-top:10px; padding:10px; background:#1e293b; border-radius:6px;">
                    <b style="color:#10b981;"><i class="fa-solid fa-shield-halved"></i> Rekomendasi Taktik (Modul Cerdas):</b>
                    <ul style="padding-left:20px; margin-top:5px; margin-bottom:0;">
                        <li>Kirim pasukan pemadam utama ke koordinat pusat klaster.</li>
                        ${minD < 10 ? '<li>Jalankan <b>Modul 2</b> untuk mendapatkan Rute Evakuasi via jalan raya aspal ke Titik Aman.</li>' : ''}
                        <li>Nyalakan <b>Modul 4</b> untuk mengerahkan unit Eskavator dan Buldoser dari Pool Alat Berat terdekat guna memotong rambatan lahan.</li>
                    </ul>
                </div>`;

                htmlStr += `</div>`;
            });

            htmlStr += `<div style="font-size:11px; color:#64748b; text-align:center; margin-top:20px;">Catatan: Kesimpulan ini dihasilkan murni oleh Algoritma Sistem Pakar (Rule-Based GIS) secara _real-time_ tanpa menggunakan AI generatif berbayar. Harap kombinasikan dengan observasi lapangan.</div>`;
            
            reportBody.innerHTML = htmlStr;
        }, 1000); // Simulasi delay proses berfikir sistem
    });
}

if (closeReport) {
    closeReport.addEventListener('click', () => {
        reportModal.style.display = 'none';
    });
}

window.addEventListener('click', (e) => {
    if (e.target === reportModal) {
        reportModal.style.display = 'none';
    }
});
