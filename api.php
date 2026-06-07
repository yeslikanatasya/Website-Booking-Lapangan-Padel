<?php
require_once 'db.php';
header('Content-Type: application/json');

$action = $_GET['action'] ?? '';

switch ($action) {
    case 'get_courts':
        $stmt = $pdo->query('SELECT * FROM courts');
        echo json_encode($stmt->fetchAll());
        break;

    case 'save_booking':
        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $data = json_decode(file_get_contents('php://input'), true);
            
            $sql = "INSERT INTO bookings (user_name, court_id, time_slot, addons, payment_status, total_price) 
                    VALUES (?, ?, ?, ?, ?, ?)";
            $stmt = $pdo->prepare($sql);
            $stmt->execute([
                $data['userName'],
                $data['courtId'],
                $data['timeSlot'],
                $data['addons'],
                $data['paymentStatus'],
                $data['totalPrice']
            ]);
            
            echo json_encode(['success' => true, 'id' => $pdo->lastInsertId()]);
        }
        break;

    case 'get_bookings':
        $sql = "SELECT b.*, c.name as court_name 
                FROM bookings b 
                JOIN courts c ON b.court_id = c.id 
                ORDER BY b.created_at DESC";
        $stmt = $pdo->query($sql);
        echo json_encode($stmt->fetchAll());
        break;

    case 'get_stats':
        // Using SUM() as requested by user
        $sql = "SELECT SUM(total_price) as total_revenue, COUNT(*) as total_bookings 
                FROM bookings WHERE payment_status = 'Paid'";
        $stmt = $pdo->query($sql);
        echo json_encode($stmt->fetch());
        break;

    default:
        echo json_encode(['error' => 'Invalid action']);
        break;
}
?>
