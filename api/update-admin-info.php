<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] == 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once 'database_config.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents("php://input"), true);
    $adminId = $input['adminId'];
    $name = $input['name'];
    $email = $input['email'];
    $password = $input['password'];
    $picture = isset($input['picture']) ? $input['picture'] : null;

    $updateSuccess = false;

    if ($picture !== null && $picture !== '') {
        // Update name, email, and picture
        $updateQuery = "UPDATE admins SET name=?, email=?, picture=? WHERE id=?";
        $stmt = $conn->prepare($updateQuery);
        $stmt->bind_param("sssi", $name, $email, $picture, $adminId);
    } else {
        // Update name and email only
        $updateQuery = "UPDATE admins SET name=?, email=? WHERE id=?";
        $stmt = $conn->prepare($updateQuery);
        $stmt->bind_param("ssi", $name, $email, $adminId);
    }

    if ($stmt->execute()) {
        $updateSuccess = true;
    }

    // Optional password update
    if (!empty($password)) {
        $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
        $passQuery = "UPDATE admins SET passw=? WHERE id=?";
        $passStmt = $conn->prepare($passQuery);
        $passStmt->bind_param("si", $hashedPassword, $adminId);
        if ($passStmt->execute()) {
            $updateSuccess = true;
        }
    }

    if ($updateSuccess) {
        echo json_encode(['success' => true, 'message' => 'Profile updated successfully.']);
    } else {
        echo json_encode(['success' => false, 'message' => 'No changes made.']);
    }
}

$conn->close();
?>
