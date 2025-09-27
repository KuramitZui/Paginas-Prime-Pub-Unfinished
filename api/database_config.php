<?php
// db_config.php

$host = "localhost";
$user = "root";
$password = "";
$dbname = "paginas_prime";

$conn = new mysqli($host, $user, $password, $dbname);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Database connection failed"]);
    exit();
}
?>
