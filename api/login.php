<?php
ini_set('display_errors', 1);
error_reporting(E_ALL);

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

require_once 'database_config.php';
require_once '../vendor/autoload.php'; // Make sure this path is correct
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Content-Type: application/json");

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    exit(0);
}

$input = file_get_contents("php://input");
$data = json_decode($input);

if (!$data || !isset($data->email) || !isset($data->password)) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Invalid input"]);
    exit();
}

$email = $conn->real_escape_string($data->email);
$password = trim($data->password);

$stmt = $conn->prepare("SELECT * FROM admins WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 1) {
    $user = $result->fetch_assoc();

    if (password_verify($password, $user['passw'])) {
        // Generate JWT token
        $secretKey = "paginas@prime@T7djHaaa!"; // Keep this secure (use env in production)
        $issuedAt = time();
        $expire = $issuedAt + (60 * 60); // Token valid for 1 hour

        $payload = [
            'iat' => $issuedAt,
            'exp' => $expire,
            'email' => $user['email'],
            'id' => $user['id'],
            'name' => $user['name'],
            'picture' => $user['picture'],
            'adminType' => $user['adminType'],
        ];

        $jwt = JWT::encode($payload, $secretKey, 'HS256');

        echo json_encode([
            "status" => "success",
            "message" => "Login successful",
            "token" => $jwt,
            "user" => [
                "id" => $user['id'],
                "name" => $user['name'],
                "email" => $user['email'],
                'picture' => $user['picture'],
                "adminType" => $user['adminType'],
            ]
        ]);
    } else {
        echo json_encode(["status" => "error", "message" => "Incorrect password"]);
    }
} else {
    echo json_encode(["status" => "error", "message" => "User not found"]);
}

$stmt->close();
$conn->close();
