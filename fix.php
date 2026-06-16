<?php
$c = file_get_contents('data/hotspots.json');
$c = preg_replace('/^\xEF\xBB\xBF/', '', $c);
file_put_contents('data/hotspots.json', $c);
?>
