<?php
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

require_once '../vendor/autoload.php';

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

$headers = getallheaders();
$authHeader = $headers['Authorization'] ?? '';

if (!$authHeader || !preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
    http_response_code(401);
    echo json_encode(["valid" => false, "message" => "Token not provided"]);
    exit;
}

$jwt = $matches[1];
$secretKey = "paginas@prime@T7djHaaa!"; 

try {
    $decoded = JWT::decode($jwt, new Key($secretKey, 'HS256'));
    echo json_encode([
        "valid" => true,
        "user" => [
            "id" => $decoded->id,
            "email" => $decoded->email,
            "name" => $decoded->name,
            "picture" => $decoded->picture,
            "adminType" => $decoded->adminType,
        ]
    ]);
} catch (Exception $e) {
    http_response_code(401);
    echo json_encode(["valid" => false, "message" => "Token invalid or expired"]);
}
