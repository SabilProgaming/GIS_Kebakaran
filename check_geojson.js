const fs = require('fs');
try {
    const data = JSON.parse(fs.readFileSync('./Hasil/HutanLahanRendah.geojson', 'utf8'));
    console.log("Type:", data.type);
    console.log("Features length:", data.features.length);
    console.log("Feature 0 geometry type:", data.features[0].geometry.type);
} catch (e) {
    console.error(e.message);
}
