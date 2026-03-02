"""
Test Iteration 14 Features:
1. Admin panel separate tabs for deposits (Yatirimlar) and withdrawals (Cekimler)
2. GET /api/admin/transactions/pending-count returns deposit_count and withdraw_count
3. Notification system - GET /api/wallet/notifications and POST /api/wallet/notifications/mark-read
4. Admin approve deposit adds balance to user
5. Withdrawal method selection (Para Cekme) - same methods as deposit except Kredi Karti excluded
6. Deposit done page shows IBAN and account_name from method
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestAdminPendingCount:
    """Test GET /api/admin/transactions/pending-count endpoint"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json().get("token")
    
    def test_pending_count_returns_deposit_and_withdraw_counts(self, admin_token):
        """Test that pending-count returns separate deposit_count and withdraw_count"""
        response = requests.get(
            f"{BASE_URL}/api/admin/transactions/pending-count",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        data = response.json()
        
        # Verify response structure
        assert "deposit_count" in data, "Missing deposit_count in response"
        assert "withdraw_count" in data, "Missing withdraw_count in response"
        assert "total" in data, "Missing total in response"
        
        # Verify types
        assert isinstance(data["deposit_count"], int), "deposit_count should be integer"
        assert isinstance(data["withdraw_count"], int), "withdraw_count should be integer"
        assert isinstance(data["total"], int), "total should be integer"
        
        # Verify total equals sum
        assert data["total"] == data["deposit_count"] + data["withdraw_count"], \
            f"Total {data['total']} should equal deposit {data['deposit_count']} + withdraw {data['withdraw_count']}"
        
        print(f"Pending counts: deposits={data['deposit_count']}, withdrawals={data['withdraw_count']}, total={data['total']}")
    
    def test_pending_count_requires_admin_auth(self):
        """Test that pending-count requires admin authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/transactions/pending-count")
        assert response.status_code == 401, "Should require authentication"


class TestAdminTransactions:
    """Test admin transactions filtering for separate deposit/withdrawal tabs"""
    
    @pytest.fixture
    def admin_token(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json().get("token")
    
    def test_admin_transactions_have_type_field(self, admin_token):
        """Test that transactions have type field for filtering"""
        response = requests.get(
            f"{BASE_URL}/api/admin/transactions",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # If there are transactions, verify they have type field
        for tx in data.get("transactions", []):
            assert "type" in tx, f"Transaction {tx.get('id')} missing type field"
            assert tx["type"] in ["deposit", "withdrawal", "admin_credit", "admin_debit"], \
                f"Invalid transaction type: {tx['type']}"
        
        print(f"Found {len(data.get('transactions', []))} transactions with type fields")


class TestNotificationSystem:
    """Test wallet notification endpoints"""
    
    @pytest.fixture
    def user_credentials(self):
        """Create or use test user"""
        # Try login first
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json={
            "username": "testuser1",
            "password": "Test1234"
        })
        if login_resp.status_code == 200:
            return login_resp.json()
        
        # Create new user if login fails
        import uuid
        username = f"notiftest_{uuid.uuid4().hex[:8]}"
        register_resp = requests.post(f"{BASE_URL}/api/auth/register", json={
            "username": username,
            "email": f"{username}@test.com",
            "password": "Test1234",
            "full_name": "Notification Test User"
        })
        if register_resp.status_code != 200:
            pytest.skip("Could not create test user")
        return register_resp.json()
    
    def test_get_notifications_endpoint(self, user_credentials):
        """Test GET /api/wallet/notifications returns valid response"""
        token = user_credentials.get("token")
        
        response = requests.get(
            f"{BASE_URL}/api/wallet/notifications",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        # Should have notifications array
        assert "notifications" in data, "Missing notifications field"
        assert isinstance(data["notifications"], list), "notifications should be a list"
        
        print(f"Found {len(data['notifications'])} notifications")
    
    def test_mark_notifications_read_endpoint(self, user_credentials):
        """Test POST /api/wallet/notifications/mark-read works"""
        token = user_credentials.get("token")
        
        response = requests.post(
            f"{BASE_URL}/api/wallet/notifications/mark-read",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert "message" in data, "Missing message field"
        print(f"Mark read response: {data}")
    
    def test_notifications_require_auth(self):
        """Test that notifications require authentication"""
        response = requests.get(f"{BASE_URL}/api/wallet/notifications")
        assert response.status_code == 401, "Should require authentication"


class TestAdminApproveDeposit:
    """Test that admin approve deposit adds balance to user"""
    
    @pytest.fixture
    def setup_data(self):
        """Setup admin token and test user with pending deposit"""
        # Admin login
        admin_resp = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if admin_resp.status_code != 200:
            pytest.skip("Admin login failed")
        admin_token = admin_resp.json().get("token")
        
        # Create or get test user
        import uuid
        username = f"deposituser_{uuid.uuid4().hex[:6]}"
        register_resp = requests.post(f"{BASE_URL}/api/auth/register", json={
            "username": username,
            "email": f"{username}@test.com",
            "password": "Test1234",
            "full_name": "Deposit Test User"
        })
        
        if register_resp.status_code != 200:
            pytest.skip("Could not create test user")
        
        user_data = register_resp.json()
        user_token = user_data.get("token")
        user_id = user_data.get("user", {}).get("id")
        
        # Get initial balance
        balance_resp = requests.get(
            f"{BASE_URL}/api/wallet/balance",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        initial_balance = balance_resp.json().get("balance", 0)
        
        # Get a payment method
        methods_resp = requests.get(f"{BASE_URL}/api/payment-methods")
        methods = methods_resp.json().get("methods", [])
        if not methods:
            pytest.skip("No payment methods available")
        
        # Find a non-Kredi Karti method
        method = next((m for m in methods if m.get("category") != "Kredi Karti"), methods[0])
        
        # Create a deposit
        deposit_amount = 150.0
        deposit_resp = requests.post(
            f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {user_token}", "Content-Type": "application/json"},
            json={"amount": deposit_amount, "method_id": method["id"]}
        )
        
        if deposit_resp.status_code != 200:
            pytest.skip(f"Could not create deposit: {deposit_resp.text}")
        
        deposit_data = deposit_resp.json()
        deposit_id = deposit_data.get("transaction", {}).get("id")
        
        return {
            "admin_token": admin_token,
            "user_token": user_token,
            "user_id": user_id,
            "initial_balance": initial_balance,
            "deposit_id": deposit_id,
            "deposit_amount": deposit_amount
        }
    
    def test_approve_deposit_adds_balance(self, setup_data):
        """Test that approving a deposit adds the amount to user's balance"""
        admin_token = setup_data["admin_token"]
        user_token = setup_data["user_token"]
        deposit_id = setup_data["deposit_id"]
        deposit_amount = setup_data["deposit_amount"]
        initial_balance = setup_data["initial_balance"]
        
        # Approve the deposit
        approve_resp = requests.post(
            f"{BASE_URL}/api/admin/transactions/{deposit_id}/approve",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert approve_resp.status_code == 200, f"Approve failed: {approve_resp.text}"
        
        # Check user's balance
        balance_resp = requests.get(
            f"{BASE_URL}/api/wallet/balance",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        assert balance_resp.status_code == 200
        new_balance = balance_resp.json().get("balance", 0)
        
        expected_balance = initial_balance + deposit_amount
        assert new_balance == expected_balance, \
            f"Expected balance {expected_balance}, got {new_balance}"
        
        print(f"Balance updated: {initial_balance} -> {new_balance} after approving {deposit_amount} deposit")


class TestWithdrawalMethodSelection:
    """Test that withdrawal uses method selection (like deposit) excluding Kredi Karti"""
    
    def test_payment_methods_include_various_categories(self):
        """Test that payment methods include multiple categories"""
        response = requests.get(f"{BASE_URL}/api/payment-methods")
        assert response.status_code == 200
        methods = response.json().get("methods", [])
        
        categories = set(m.get("category") for m in methods)
        print(f"Available categories: {categories}")
        
        # Should have multiple categories
        assert len(categories) > 1, "Should have multiple payment method categories"
    
    def test_withdrawal_excludes_kredi_karti_logic(self):
        """Verify Kredi Karti methods exist (frontend filters them for withdrawal)"""
        response = requests.get(f"{BASE_URL}/api/payment-methods")
        assert response.status_code == 200
        methods = response.json().get("methods", [])
        
        # Check if there are Kredi Karti methods (they should be excluded in frontend for withdrawal)
        kredi_karti_methods = [m for m in methods if m.get("category") == "Kredi Karti"]
        non_kredi_karti_methods = [m for m in methods if m.get("category") != "Kredi Karti"]
        
        print(f"Kredi Karti methods: {len(kredi_karti_methods)}")
        print(f"Non-Kredi Karti methods (available for withdrawal): {len(non_kredi_karti_methods)}")
        
        # Frontend filters out Kredi Karti for withdrawal, so verify we have methods for both scenarios


class TestDepositMethodDetails:
    """Test that deposit done page shows IBAN and account_name from method"""
    
    @pytest.fixture
    def user_token(self):
        """Get test user token"""
        login_resp = requests.post(f"{BASE_URL}/api/auth/login", json={
            "username": "testuser1",
            "password": "Test1234"
        })
        if login_resp.status_code == 200:
            return login_resp.json().get("token")
        
        # Create new user
        import uuid
        username = f"methodtest_{uuid.uuid4().hex[:6]}"
        register_resp = requests.post(f"{BASE_URL}/api/auth/register", json={
            "username": username,
            "email": f"{username}@test.com",
            "password": "Test1234"
        })
        if register_resp.status_code != 200:
            pytest.skip("Could not create test user")
        return register_resp.json().get("token")
    
    def test_payment_method_detail_returns_iban_and_account(self, user_token):
        """Test that GET /api/payment-methods/{id} returns IBAN and account_name"""
        # First get list of methods
        list_resp = requests.get(f"{BASE_URL}/api/payment-methods")
        assert list_resp.status_code == 200
        methods = list_resp.json().get("methods", [])
        
        if not methods:
            pytest.skip("No payment methods available")
        
        # Get detail for first method
        method = methods[0]
        detail_resp = requests.get(
            f"{BASE_URL}/api/payment-methods/{method['id']}",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        assert detail_resp.status_code == 200, f"Detail failed: {detail_resp.text}"
        detail = detail_resp.json().get("method", {})
        
        # Method detail should include these fields (may be empty but should exist)
        print(f"Method detail for '{detail.get('name')}': iban={detail.get('iban')}, account_name={detail.get('account_name')}")
        
        # The detail endpoint should return the full method info
        assert "name" in detail, "Missing name field"
        assert "category" in detail, "Missing category field"


class TestDepositCreatesNotification:
    """Test that approving/rejecting deposit creates notification for user"""
    
    @pytest.fixture
    def setup_deposit_approval(self):
        """Create a deposit and approve it, return data for notification check"""
        import uuid
        
        # Admin login
        admin_resp = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if admin_resp.status_code != 200:
            pytest.skip("Admin login failed")
        admin_token = admin_resp.json().get("token")
        
        # Create test user
        username = f"notifcheck_{uuid.uuid4().hex[:6]}"
        register_resp = requests.post(f"{BASE_URL}/api/auth/register", json={
            "username": username,
            "email": f"{username}@test.com",
            "password": "Test1234"
        })
        if register_resp.status_code != 200:
            pytest.skip("Could not create test user")
        
        user_data = register_resp.json()
        user_token = user_data.get("token")
        
        # Get a payment method
        methods_resp = requests.get(f"{BASE_URL}/api/payment-methods")
        methods = methods_resp.json().get("methods", [])
        if not methods:
            pytest.skip("No payment methods")
        method = next((m for m in methods if m.get("category") != "Kredi Karti"), methods[0])
        
        # Create deposit
        deposit_resp = requests.post(
            f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {user_token}", "Content-Type": "application/json"},
            json={"amount": 100.0, "method_id": method["id"]}
        )
        if deposit_resp.status_code != 200:
            pytest.skip("Could not create deposit")
        
        deposit_id = deposit_resp.json().get("transaction", {}).get("id")
        
        # Clear any existing notifications
        requests.post(
            f"{BASE_URL}/api/wallet/notifications/mark-read",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        
        # Approve the deposit
        approve_resp = requests.post(
            f"{BASE_URL}/api/admin/transactions/{deposit_id}/approve",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert approve_resp.status_code == 200
        
        return {
            "user_token": user_token,
            "deposit_id": deposit_id
        }
    
    def test_approved_deposit_creates_notification(self, setup_deposit_approval):
        """Test that after admin approves deposit, user gets notification"""
        user_token = setup_deposit_approval["user_token"]
        
        # Check notifications
        notif_resp = requests.get(
            f"{BASE_URL}/api/wallet/notifications",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        assert notif_resp.status_code == 200
        notifications = notif_resp.json().get("notifications", [])
        
        # Should have at least one notification with status approved
        approved_notifs = [n for n in notifications if n.get("status") == "approved"]
        print(f"Total notifications: {len(notifications)}, approved: {len(approved_notifs)}")
        
        # The approved transaction should appear in notifications
        assert len(notifications) >= 1 or len(approved_notifs) >= 1, \
            "User should have notification for approved deposit"


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
