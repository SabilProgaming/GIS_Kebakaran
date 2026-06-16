<?php
/**
 * Script untuk mengimport data hotspot dari file GeoJSON ke database.
 * Jalankan di browser: http://localhost:8000/import_geojson.php
 * 
 * Script ini akan:
 * 1. Menghapus SEMUA data lama di tabel titik_api
 * 2. Membaca semua file hotspot_lampung_YYYY.geojson dari folder Hasil
 * 3. Mengextract latitude, longitude, dan tahun dari setiap feature
 * 4. Insert ke database
 */

require_once 'config.php';
set_time_limit(300); // 5 menit max

echo "<h2>Import Data Hotspot dari GeoJSON</h2>";
echo "<hr>";

// Folder tempat file GeoJSON berada
$hasilDir = __DIR__ . '/Difta api';

// Cari semua file hotspot
$files = glob($hasilDir . '/hotspot_lampung_*.geojson');

if (empty($files)) {
    echo "<p style='color:red;'>❌ Tidak ada file hotspot_lampung_*.geojson ditemukan di folder Hasil!</p>";
    exit;
}

echo "<p>📁 Ditemukan " . count($files) . " file GeoJSON:</p><ul>";
foreach ($files as $f) {
    echo "<li>" . basename($f) . " (" . round(filesize($f) / 1024) . " KB)</li>";
}
echo "</ul>";

// Hapus data lama
$conn->query("DELETE FROM titik_api");
echo "<p>🗑️ Data lama dihapus dari tabel titik_api.</p>";

// Prepare statement untuk insert batch
$stmt = $conn->prepare("INSERT INTO titik_api (latitude, longitude, tahun) VALUES (?, ?, ?)");

$totalInserted = 0;
$errors = [];

foreach ($files as $filePath) {
    $fileName = basename($filePath);
    
    // Extract tahun dari nama file (hotspot_lampung_YYYY.geojson)
    preg_match('/hotspot_lampung_(\d{4})/', $fileName, $matches);
    if (empty($matches)) {
        $errors[] = "⚠️ Tidak bisa extract tahun dari: $fileName";
        continue;
    }
    $year = (int) $matches[1];
    
    // Baca file JSON
    $jsonContent = file_get_contents($filePath);
    if ($jsonContent === false) {
        $errors[] = "❌ Gagal membaca file: $fileName";
        continue;
    }
    
    $geojson = json_decode($jsonContent, true);
    if (!$geojson || !isset($geojson['features'])) {
        $errors[] = "❌ Format GeoJSON tidak valid: $fileName";
        continue;
    }
    
    $count = 0;
    $conn->begin_transaction();
    
    foreach ($geojson['features'] as $feature) {
        $lat = null;
        $lng = null;
        
        // Coba ambil dari properties dulu
        if (isset($feature['properties']['latitude']) && isset($feature['properties']['longitude'])) {
            $lat = (float) $feature['properties']['latitude'];
            $lng = (float) $feature['properties']['longitude'];
        }
        // Fallback ke geometry coordinates
        elseif (isset($feature['geometry']['coordinates'])) {
            $coords = $feature['geometry']['coordinates'];
            $lng = (float) $coords[0]; // GeoJSON: [longitude, latitude]
            $lat = (float) $coords[1];
        }
        
        if ($lat === null || $lng === null) continue;
        
        // Validasi koordinat masuk akal untuk Lampung
        if ($lat < -7 || $lat > -3 || $lng < 103 || $lng > 107) continue;
        
        // Coba extract tahun dari acq_date jika ada (lebih akurat)
        $actualYear = $year;
        if (isset($feature['properties']['acq_date'])) {
            $dateStr = $feature['properties']['acq_date'];
            $parsedYear = (int) substr($dateStr, 0, 4);
            if ($parsedYear >= 2017 && $parsedYear <= 2025) {
                $actualYear = $parsedYear;
            }
        }
        
        $stmt->bind_param("ddi", $lat, $lng, $actualYear);
        $stmt->execute();
        $count++;
    }
    
    $conn->commit();
    $totalInserted += $count;
    
    echo "<p>✅ <b>$fileName</b> → Tahun $year → <b>$count</b> titik diimport</p>";
}

$stmt->close();

echo "<hr>";
echo "<h3>📊 Hasil Import</h3>";
echo "<p><b>Total: $totalInserted titik api</b> berhasil dimasukkan ke database.</p>";

if (!empty($errors)) {
    echo "<h4>⚠️ Error:</h4><ul>";
    foreach ($errors as $err) {
        echo "<li>$err</li>";
    }
    echo "</ul>";
}

// Tampilkan ringkasan per tahun
$result = $conn->query("SELECT tahun, COUNT(*) as total FROM titik_api GROUP BY tahun ORDER BY tahun");
echo "<h4>Ringkasan per Tahun:</h4>";
echo "<table border='1' cellpadding='8' cellspacing='0' style='border-collapse:collapse;'>";
echo "<tr style='background:#333;color:white;'><th>Tahun</th><th>Jumlah Titik Api</th></tr>";
while ($row = $result->fetch_assoc()) {
    echo "<tr><td>" . $row['tahun'] . "</td><td>" . number_format($row['total']) . "</td></tr>";
}
echo "</table>";

$conn->close();
echo "<br><p>✅ Selesai! Silakan <a href='index.html'>kembali ke peta</a>.</p>";
?>
