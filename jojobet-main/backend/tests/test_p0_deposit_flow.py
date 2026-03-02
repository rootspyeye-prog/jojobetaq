"""
P0 Bug Verification Tests - Deposit/Withdrawal Flow
Tests the XMLHttpRequest fix for 'body stream already read' error

Key areas tested:
1. Deposit endpoint - POST /api/wallet/deposit
2. Withdrawal endpoint - POST /api/wallet/withdraw
3. Admin transactions - GET /api/admin/transactions
4. Admin pending count - GET /api/admin/transactions/pending-count
"""

import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestDepositFlow:
    """P0 Bug Fix Tests - Deposit Flow"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Get auth tokens for test user and admin"""
        # Login as test user
        login_res = requests.post(f"{BASE_URL}/api/auth/login", json={
            "username": "testuser1",
            "password": "Test1234"
        })
        if login_res.status_code == 200:
            self.user_token = login_res.json().get("token")
        else:
            # Register test user if not exists
            register_res = requests.post(f"{BASE_URL}/api/auth/register", json={
                "username": "testuser1",
                "email": "test@test.com",
                "password": "Test1234"
            })
            if register_res.status_code in [200, 201]:
                self.user_token = register_res.json().get("token")
            else:
                self.user_token = None
        
        # Login as admin
        admin_res = requests.post(f"{BASE_URL}/api/admin/login", json={
            "password": "admin123"
        })
        if admin_res.status_code == 200:
            self.admin_token = admin_res.json().get("token")
        else:
            self.admin_token = None
    
    def test_deposit_endpoint_returns_200(self):
        """Test POST /api/wallet/deposit returns 200 with valid data"""
        if not self.user_token:
            pytest.skip("User token not available")
        
        # First get a valid payment method
        methods_res = requests.get(f"{BASE_URL}/api/payment-methods")
        assert methods_res.status_code == 200
        methods = methods_res.json().get("methods", [])
        
        # Find a Havale method
        havale_method = None
        for m in methods:
            if m.get("category") == "Havale":
                havale_method = m
                break
        
        if not havale_method:
            pytest.skip("No Havale method available")
        
        # Test deposit
        deposit_res = requests.post(
            f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {self.user_token}"},
            json={
                "amount": 500.0,
                "method_id": havale_method["id"],
                "receipt_note": "Test deposit"
            }
        )
        
        assert deposit_res.status_code == 200, f"Deposit failed: {deposit_res.text}"
        data = deposit_res.json()
        
        # Verify response structure
        assert "transaction" in data
        assert data["transaction"]["amount"] == 500.0
        assert data["transaction"]["status"] == "pending"
        assert "iban" in data or "account_name" in data
        print(f"Deposit created successfully: Transaction ID {data['transaction']['id'][:8]}")
    
    def test_deposit_returns_method_details(self):
        """Test deposit response includes IBAN/account details"""
        if not self.user_token:
            pytest.skip("User token not available")
        
        methods_res = requests.get(f"{BASE_URL}/api/payment-methods")
        methods = methods_res.json().get("methods", [])
        
        havale_method = next((m for m in methods if m.get("category") == "Havale"), None)
        if not havale_method:
            pytest.skip("No Havale method available")
        
        deposit_res = requests.post(
            f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {self.user_token}"},
            json={"amount": 500.0, "method_id": havale_method["id"]}
        )
        
        assert deposit_res.status_code == 200
        data = deposit_res.json()
        
        # For Havale methods, should return bank details
        # These may be empty strings if not configured, but keys should exist
        assert "iban" in data
        assert "account_name" in data
        assert "bank_name" in data
        print(f"Deposit method details returned: IBAN present={bool(data['iban'])}")
    
    def test_withdrawal_endpoint_returns_400_insufficient_balance(self):
        """Test withdrawal fails with insufficient balance"""
        if not self.user_token:
            pytest.skip("User token not available")
        
        methods_res = requests.get(f"{BASE_URL}/api/payment-methods")
        methods = methods_res.json().get("methods", [])
        
        havale_method = next((m for m in methods if m.get("category") == "Havale"), None)
        if not havale_method:
            pytest.skip("No Havale method available")
        
        # Attempt withdrawal with high amount (should fail due to insufficient balance)
        withdraw_res = requests.post(
            f"{BASE_URL}/api/wallet/withdraw",
            headers={"Authorization": f"Bearer {self.user_token}"},
            json={
                "amount": 999999.0,  # High amount to trigger insufficient balance
                "method_id": havale_method["id"],
                "iban": "TR000000000000000000000000"
            }
        )
        
        assert withdraw_res.status_code == 400
        assert "Yetersiz bakiye" in withdraw_res.json().get("detail", "")
        print("Withdrawal correctly rejected for insufficient balance")
    
    def test_admin_pending_count_endpoint(self):
        """Test GET /api/admin/transactions/pending-count"""
        if not self.admin_token:
            pytest.skip("Admin token not available")
        
        res = requests.get(
            f"{BASE_URL}/api/admin/transactions/pending-count",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        
        assert res.status_code == 200
        data = res.json()
        
        # Verify response structure
        assert "deposit_count" in data
        assert "withdraw_count" in data
        assert "total" in data
        assert isinstance(data["deposit_count"], int)
        assert isinstance(data["withdraw_count"], int)
        assert data["total"] == data["deposit_count"] + data["withdraw_count"]
        print(f"Pending counts: Deposits={data['deposit_count']}, Withdrawals={data['withdraw_count']}")
    
    def test_admin_transactions_list(self):
        """Test GET /api/admin/transactions returns all transactions"""
        if not self.admin_token:
            pytest.skip("Admin token not available")
        
        res = requests.get(
            f"{BASE_URL}/api/admin/transactions",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        
        assert res.status_code == 200
        data = res.json()
        assert "transactions" in data
        assert isinstance(data["transactions"], list)
        
        # Check for testuser1 transactions
        testuser_txs = [t for t in data["transactions"] if t.get("username") == "testuser1"]
        print(f"Found {len(testuser_txs)} transactions from testuser1")
        assert len(testuser_txs) > 0, "Should have testuser1 transactions from UI tests"


class TestAdminApproveFlow:
    """Test admin approve/reject functionality"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        # Login as admin
        admin_res = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if admin_res.status_code == 200:
            self.admin_token = admin_res.json().get("token")
        else:
            self.admin_token = None
    
    def test_admin_can_view_pending_deposits(self):
        """Test admin can see pending deposits"""
        if not self.admin_token:
            pytest.skip("Admin token not available")
        
        res = requests.get(
            f"{BASE_URL}/api/admin/transactions",
            headers={"Authorization": f"Bearer {self.admin_token}"}
        )
        
        assert res.status_code == 200
        txs = res.json().get("transactions", [])
        
        pending_deposits = [t for t in txs if t.get("type") == "deposit" and t.get("status") == "pending"]
        print(f"Found {len(pending_deposits)} pending deposits")
        
        # Should have pending deposits from our UI tests
        assert len(pending_deposits) > 0, "Should have pending deposits"


class TestAPIErrorHandling:
    """Test API error handling"""
    
    def test_deposit_requires_auth(self):
        """Test deposit endpoint requires authentication"""
        res = requests.post(f"{BASE_URL}/api/wallet/deposit", json={"amount": 100})
        assert res.status_code == 401
        print("Deposit correctly requires authentication")
    
    def test_withdrawal_requires_auth(self):
        """Test withdrawal endpoint requires authentication"""
        res = requests.post(f"{BASE_URL}/api/wallet/withdraw", json={"amount": 100})
        assert res.status_code in [401, 422]  # 422 for validation error if body parsed first
        print("Withdrawal correctly requires authentication")
    
    def test_admin_endpoints_require_admin_auth(self):
        """Test admin endpoints require admin authentication"""
        # User token should not work for admin endpoints
        login_res = requests.post(f"{BASE_URL}/api/auth/login", json={
            "username": "testuser1",
            "password": "Test1234"
        })
        
        if login_res.status_code != 200:
            pytest.skip("Could not get user token")
        
        user_token = login_res.json().get("token")
        
        # Try admin endpoint with user token
        res = requests.get(
            f"{BASE_URL}/api/admin/transactions",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        
        assert res.status_code == 403, "Admin endpoint should reject user token"
        print("Admin endpoints correctly reject user tokens")


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
