const fs = require('fs');
const turf = require('@turf/turf');

try {
    const hutanData = JSON.parse(fs.readFileSync('./Hasil/HutanLahanRendah.geojson', 'utf8'));
    console.log("Hutan features:", hutanData.features.length);
    
    // Create dummy points
    const points = turf.featureCollection([
        turf.point([105.0, -4.5]),
        turf.point([105.1, -4.6])
    ]);
    
    console.log("Running pointsWithinPolygon...");
    const result = turf.pointsWithinPolygon(points, hutanData);
    console.log("Success! Points inside:", result.features.length);
} catch (e) {
    console.error("Error:", e.message);
}
