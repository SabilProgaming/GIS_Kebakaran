const fs = require('fs');
const turf = require('@turf/turf');

try {
    const hutanData = JSON.parse(fs.readFileSync('./Hasil/HutanLahanRendah.geojson', 'utf8'));
    console.log("Hutan features:", hutanData.features.length);
    
    // Create 8000 dummy points
    let pts = [];
    for(let i=0; i<8000; i++) {
        pts.push(turf.point([105.0 + Math.random(), -4.5 + Math.random()]));
    }
    const points = turf.featureCollection(pts);
    
    console.log("Running pointsWithinPolygon...");
    const result = turf.pointsWithinPolygon(points, hutanData);
    console.log("Success! Points inside:", result.features.length);
} catch (e) {
    console.error("Error:", e.message);
    console.error(e.stack);
}
