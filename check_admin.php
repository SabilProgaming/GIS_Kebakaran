<?php
$conn = new mysqli('localhost', 'root', '', 'gis_kebakaran');
$res = $conn->query("SELECT password_hash FROM admin_users WHERE username='admin'");
$row = $res->fetch_assoc();
if (password_verify('admin123', $row['password_hash'])) {
    echo "Password MATCHES admin123";
} else {
    echo "Password does NOT match admin123";
}
?>
