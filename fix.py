import re

with open('script.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Target broken block
target = """bindPopup('<b>Penghambat Alami (Sungai)</b>'));

            const clusters = getTopFireClusters"""

# Correct replacement block
replacement = """bindPopup('<b>Penghambat Alami (Sungai)</b>'));
                        }
                    } catch(e) {}
                }
            }

            if (rawaGeojsonData && rawaGeojsonData.features) {
                for (const swamp of rawaGeojsonData.features) {
                    try {
                        if (!doBboxesIntersect(bufferBbox, swamp.bbox)) continue;
                        if (turf.booleanIntersects(swamp, firebreakBuffer)) {
                            mitigasi.addLayer(L.geoJSON(swamp, { style: { color: '#0ea5e9', weight: 0, fillOpacity: 0.5 } }).bindPopup('<b>Penghambat Alami (Rawa)</b>'));
                        }
                    } catch(e) {}
                }
            }
            
            if (semakGeojsonData && semakGeojsonData.features) {
                for (const bush of semakGeojsonData.features) {
                    try {
                        if (!doBboxesIntersect(bufferBbox, bush.bbox)) continue;
                        if (turf.booleanIntersects(bush, firebreakBuffer)) {
                            mitigasi.addLayer(L.geoJSON(bush, { style: { color: '#ef4444', weight: 0, fillOpacity: 0.4 } }).bindPopup('<b>Area Kritis (Semak Belukar)</b><br>Prioritas utama pembuatan sekat buatan.'));
                        }
                    } catch(e) {}
                }
            }

            // Cari Pool Alat Berat Terdekat
            let nearestPool = null;
            let minPoolDist = Infinity;
            const fireCenter = turf.center(clusterPoints);
            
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
                
                // Gambar garis arah pergerakan alat berat ke titik api
                const moveLine = L.polyline([
                    [poolCoords[1], poolCoords[0]], 
                    [fireCenter.geometry.coordinates[1], fireCenter.geometry.coordinates[0]]
                ], { color: '#f59e0b', weight: 3, dashArray: '5, 10', opacity: 0.7 }).bindPopup('Arah pengerahan alat berat');
                mitigasi.addLayer(moveLine);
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

            const clusters = getTopFireClusters"""

new_content = content.replace(target, replacement)

with open('script.js', 'w', encoding='utf-8') as f:
    f.write(new_content)

print("Replacement successful!" if target in content else "Target not found.")
