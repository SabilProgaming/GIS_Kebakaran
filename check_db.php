<?php
require 'config.php';
$result = $conn->query("SELECT tahun, count(*) as count FROM titik_api GROUP BY tahun ORDER BY tahun");
while($row = $result->fetch_assoc()) {
    echo $row['tahun'] . ": " . $row['count'] . "\n";
}
?>
