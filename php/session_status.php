<?php
require_once __DIR__ . '/includes/session.php';

header('Content-Type: application/json');

if (is_logged_in()) {
    echo json_encode([
        'loggedIn' => true,
        'user' => get_session_user(),
        'token' => get_auth_token()
    ]);
    exit;
}

echo json_encode([
    'loggedIn' => false,
    'user' => null,
    'token' => null
]);
