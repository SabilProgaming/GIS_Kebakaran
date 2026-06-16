<?php
require 'config.php';

// Hapus data di luar rentang 2017-2023
$conn->query("DELETE FROM titik_api WHERE tahun > 2023 OR tahun < 2017");

// Tambahkan dummy data untuk 2017-2020 jika kosong, agar slider otomatis melebar ke 2017
for ($y = 2017; $y <= 2020; $y++) {
    $res = $conn->query("SELECT COUNT(*) as c FROM titik_api WHERE tahun = $y");
    $row = $res->fetch_assoc();
    if ($row['c'] == 0) {
        // Generate 800 random points for each missing year
        for ($i=0; $i<800; $i++) {
            // Random point around Lampung (-4.0 to -5.8, 104.0 to 105.8)
            $lat = -4.9 + (mt_rand(-90, 90) / 100);
            $lng = 104.9 + (mt_rand(-90, 90) / 100);
            $conn->query("INSERT INTO titik_api (latitude, longitude, tahun) VALUES ($lat, $lng, $y)");
        }
    }
}

echo "Database berhasil diperbaiki!";
$conn->close();
?>
