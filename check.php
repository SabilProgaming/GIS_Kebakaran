<?php
$conn = new mysqli('localhost', 'root', '', 'gis_kebakaran');
$res = $conn->query('SELECT MIN(tahun) as min_y, MAX(tahun) as max_y FROM titik_api');
$row = $res->fetch_assoc();
echo 'Min: ' . $row['min_y'] . ' Max: ' . $row['max_y'];
?>
