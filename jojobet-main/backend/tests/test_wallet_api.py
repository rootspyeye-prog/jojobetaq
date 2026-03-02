"""
Wallet System API Tests for Jojobet Clone
Tests payment methods, categories, wallet balance, deposit/withdraw, and admin balance management
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://bet-slip-preview.preview.emergentagent.com').rstrip('/')

# Test credentials
TEST_USER = {"username": "testuser1", "password": "Test1234"}
ADMIN_PASSWORD = "admin123"

@pytest.fixture(scope="module")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="module")
def user_token(api_client):
    """Get user authentication token"""
    response = api_client.post(f"{BASE_URL}/api/auth/login", json=TEST_USER)
    if response.status_code == 200:
        return response.json().get("token")
    pytest.skip("User authentication failed")

@pytest.fixture(scope="module")
def admin_token(api_client):
    """Get admin authentication token"""
    response = api_client.post(f"{BASE_URL}/api/admin/login", json={"password": ADMIN_PASSWORD})
    if response.status_code == 200:
        return response.json().get("token")
    pytest.skip("Admin authentication failed")

# ===== PUBLIC ENDPOINTS =====

class TestPublicPaymentEndpoints:
    """Test public payment methods and categories endpoints"""
    
    def test_get_payment_methods(self, api_client):
        """Test GET /api/payment-methods returns active methods"""
        response = api_client.get(f"{BASE_URL}/api/payment-methods")
        assert response.status_code == 200
        data = response.json()
        assert "methods" in data
        methods = data["methods"]
        assert isinstance(methods, list)
        # Should have 7 payment methods based on seed data
        assert len(methods) >= 1
        # Check method structure
        if len(methods) > 0:
            method = methods[0]
            assert "id" in method
            assert "name" in method
            assert "category" in method
            assert "min_amount" in method
            assert "max_amount" in method
            # IBAN should NOT be visible to regular users
            assert "iban" not in method
        print(f"Found {len(methods)} payment methods")
    
    def test_get_payment_categories(self, api_client):
        """Test GET /api/payment-categories returns categories"""
        response = api_client.get(f"{BASE_URL}/api/payment-categories")
        assert response.status_code == 200
        data = response.json()
        assert "categories" in data
        cats = data["categories"]
        assert isinstance(cats, list)
        assert len(cats) >= 1
        if len(cats) > 0:
            cat = cats[0]
            assert "id" in cat
            assert "name" in cat
        print(f"Found {len(cats)} categories")

# ===== USER WALLET ENDPOINTS =====

class TestUserWallet:
    """Test user wallet endpoints - balance, deposit, withdraw"""
    
    def test_get_wallet_balance(self, api_client, user_token):
        """Test GET /api/wallet/balance returns user balance"""
        response = api_client.get(
            f"{BASE_URL}/api/wallet/balance",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "balance" in data
        assert "bonus_balance" in data
        assert isinstance(data["balance"], (int, float))
        print(f"User balance: {data['balance']} TL, Bonus: {data['bonus_balance']} TL")
    
    def test_wallet_balance_requires_auth(self, api_client):
        """Test wallet balance requires authentication"""
        response = api_client.get(f"{BASE_URL}/api/wallet/balance")
        assert response.status_code == 401
    
    def test_deposit_request(self, api_client, user_token):
        """Test POST /api/wallet/deposit creates deposit request"""
        # Get a valid payment method first
        methods_response = api_client.get(f"{BASE_URL}/api/payment-methods")
        methods = methods_response.json().get("methods", [])
        if not methods:
            pytest.skip("No payment methods available")
        
        method = methods[0]
        deposit_amount = method.get("min_amount", 100) + 100  # Above minimum
        
        response = api_client.post(
            f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {user_token}"},
            json={"amount": deposit_amount, "method_id": method["id"]}
        )
        assert response.status_code == 200
        data = response.json()
        assert "transaction" in data
        tx = data["transaction"]
        assert tx["type"] == "deposit"
        assert tx["status"] == "pending"
        assert tx["amount"] == deposit_amount
        print(f"Deposit request created: {tx['id']}, amount: {deposit_amount} TL")
    
    def test_deposit_invalid_amount(self, api_client, user_token):
        """Test deposit with invalid amount (0 or negative)"""
        methods_response = api_client.get(f"{BASE_URL}/api/payment-methods")
        methods = methods_response.json().get("methods", [])
        if not methods:
            pytest.skip("No payment methods available")
        
        response = api_client.post(
            f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {user_token}"},
            json={"amount": 0, "method_id": methods[0]["id"]}
        )
        assert response.status_code == 400
    
    def test_deposit_below_minimum(self, api_client, user_token):
        """Test deposit below method minimum amount"""
        methods_response = api_client.get(f"{BASE_URL}/api/payment-methods")
        methods = methods_response.json().get("methods", [])
        if not methods:
            pytest.skip("No payment methods available")
        
        method = methods[0]
        min_amount = method.get("min_amount", 0)
        if min_amount > 10:
            response = api_client.post(
                f"{BASE_URL}/api/wallet/deposit",
                headers={"Authorization": f"Bearer {user_token}"},
                json={"amount": 10, "method_id": method["id"]}  # Below minimum
            )
            assert response.status_code == 400
    
    def test_withdraw_request(self, api_client, user_token):
        """Test POST /api/wallet/withdraw creates withdrawal request"""
        # Get current balance first
        balance_response = api_client.get(
            f"{BASE_URL}/api/wallet/balance",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        balance = balance_response.json().get("balance", 0)
        
        if balance < 50:
            pytest.skip(f"Insufficient balance ({balance} TL) for withdrawal test")
        
        withdraw_amount = 50
        response = api_client.post(
            f"{BASE_URL}/api/wallet/withdraw",
            headers={"Authorization": f"Bearer {user_token}"},
            json={"amount": withdraw_amount, "method_id": "", "iban": "TR123456789", "note": "Test withdrawal"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "transaction" in data
        assert "balance" in data
        tx = data["transaction"]
        assert tx["type"] == "withdrawal"
        assert tx["status"] == "pending"
        print(f"Withdrawal created: {tx['id']}, new balance: {data['balance']} TL")
    
    def test_withdraw_insufficient_balance(self, api_client, user_token):
        """Test withdrawal with amount exceeding balance"""
        response = api_client.post(
            f"{BASE_URL}/api/wallet/withdraw",
            headers={"Authorization": f"Bearer {user_token}"},
            json={"amount": 9999999, "method_id": "", "iban": "TR123", "note": ""}
        )
        assert response.status_code == 400
        assert "Yetersiz bakiye" in response.json().get("detail", "")
    
    def test_get_wallet_transactions(self, api_client, user_token):
        """Test GET /api/wallet/transactions returns user transactions"""
        response = api_client.get(
            f"{BASE_URL}/api/wallet/transactions",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "transactions" in data
        assert isinstance(data["transactions"], list)
        print(f"Found {len(data['transactions'])} transactions")

# ===== ADMIN PAYMENT METHODS =====

class TestAdminPaymentMethods:
    """Test admin payment method management"""
    
    def test_admin_get_payment_methods(self, api_client, admin_token):
        """Test admin can view all payment methods including IBAN"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/payment-methods",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "methods" in data
        print(f"Admin sees {len(data['methods'])} payment methods")
    
    def test_admin_create_payment_method(self, api_client, admin_token):
        """Test admin can create a new payment method"""
        new_method = {
            "name": "TEST_PaymentMethod",
            "category": "Kripto",
            "method_type": "TEST",
            "min_amount": 100,
            "max_amount": 50000,
            "logo_url": "",
            "iban": "TR00TEST0000",
            "description": "Test payment method",
            "is_active": True
        }
        response = api_client.post(
            f"{BASE_URL}/api/admin/payment-methods",
            headers={"Authorization": f"Bearer {admin_token}"},
            json=new_method
        )
        assert response.status_code == 200
        data = response.json()
        assert "method" in data
        method = data["method"]
        assert method["name"] == new_method["name"]
        assert method["category"] == new_method["category"]
        print(f"Created payment method: {method['id']}")
        return method["id"]
    
    def test_admin_update_payment_method(self, api_client, admin_token):
        """Test admin can update a payment method"""
        # First create one
        create_response = api_client.post(
            f"{BASE_URL}/api/admin/payment-methods",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "name": "TEST_UpdateMethod",
                "category": "Havale",
                "method_type": "Test",
                "min_amount": 50,
                "max_amount": 10000,
                "logo_url": "",
                "iban": "",
                "description": "To be updated",
                "is_active": True
            }
        )
        assert create_response.status_code == 200
        method_id = create_response.json()["method"]["id"]
        
        # Update it
        update_response = api_client.put(
            f"{BASE_URL}/api/admin/payment-methods/{method_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "name": "TEST_UpdatedMethod",
                "category": "Kredi Karti",
                "method_type": "Updated",
                "min_amount": 100,
                "max_amount": 20000,
                "logo_url": "",
                "iban": "TR999999",
                "description": "Updated description",
                "is_active": False
            }
        )
        assert update_response.status_code == 200
        print(f"Updated payment method: {method_id}")
    
    def test_admin_delete_payment_method(self, api_client, admin_token):
        """Test admin can delete a payment method"""
        # Create one to delete
        create_response = api_client.post(
            f"{BASE_URL}/api/admin/payment-methods",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "name": "TEST_DeleteMethod",
                "category": "Kripto",
                "method_type": "Delete",
                "min_amount": 10,
                "max_amount": 1000,
                "logo_url": "",
                "iban": "",
                "description": "To be deleted",
                "is_active": True
            }
        )
        assert create_response.status_code == 200
        method_id = create_response.json()["method"]["id"]
        
        # Delete it
        delete_response = api_client.delete(
            f"{BASE_URL}/api/admin/payment-methods/{method_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert delete_response.status_code == 200
        print(f"Deleted payment method: {method_id}")

# ===== ADMIN CATEGORIES =====

class TestAdminCategories:
    """Test admin category management"""
    
    def test_admin_get_categories(self, api_client, admin_token):
        """Test admin can get all categories"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/categories",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "categories" in data
        print(f"Admin sees {len(data['categories'])} categories")
    
    def test_admin_add_category(self, api_client, admin_token):
        """Test admin can add a new category"""
        response = api_client.post(
            f"{BASE_URL}/api/admin/categories/add",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"name": "TEST_Category"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "category" in data
        assert data["category"]["name"] == "TEST_Category"
        print(f"Created category: {data['category']['id']}")
        return data["category"]["id"]
    
    def test_admin_delete_category(self, api_client, admin_token):
        """Test admin can delete a category"""
        # Create one first
        create_response = api_client.post(
            f"{BASE_URL}/api/admin/categories/add",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"name": "TEST_DeleteCategory"}
        )
        assert create_response.status_code == 200
        cat_id = create_response.json()["category"]["id"]
        
        # Delete it
        delete_response = api_client.delete(
            f"{BASE_URL}/api/admin/categories/{cat_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert delete_response.status_code == 200
        print(f"Deleted category: {cat_id}")

# ===== ADMIN BALANCE MANAGEMENT =====

class TestAdminBalanceManagement:
    """Test admin user balance management"""
    
    def test_admin_add_balance(self, api_client, admin_token, user_token):
        """Test admin can add balance to a user"""
        # Get user info first
        me_response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        user = me_response.json()["user"]
        user_id = user["id"]
        
        # Add balance
        response = api_client.post(
            f"{BASE_URL}/api/admin/users/{user_id}/balance",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"amount": 100, "note": "Test credit"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "balance" in data
        assert "transaction_id" in data
        print(f"Added 100 TL, new balance: {data['balance']} TL")
    
    def test_admin_subtract_balance(self, api_client, admin_token, user_token):
        """Test admin can subtract balance from a user"""
        # Get user info first
        me_response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        user = me_response.json()["user"]
        user_id = user["id"]
        
        # First get current balance
        balance_response = api_client.get(
            f"{BASE_URL}/api/wallet/balance",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        current = balance_response.json()["balance"]
        
        # Subtract 50 (less than what we added)
        if current >= 50:
            response = api_client.post(
                f"{BASE_URL}/api/admin/users/{user_id}/balance",
                headers={"Authorization": f"Bearer {admin_token}"},
                json={"amount": -50, "note": "Test debit"}
            )
            assert response.status_code == 200
            data = response.json()
            assert data["balance"] == current - 50
            print(f"Subtracted 50 TL, new balance: {data['balance']} TL")
    
    def test_admin_balance_cannot_go_negative(self, api_client, admin_token, user_token):
        """Test balance cannot go negative"""
        me_response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        user = me_response.json()["user"]
        user_id = user["id"]
        
        # Try to subtract more than balance
        response = api_client.post(
            f"{BASE_URL}/api/admin/users/{user_id}/balance",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"amount": -9999999, "note": "Should fail"}
        )
        assert response.status_code == 400
        assert "negatif" in response.json().get("detail", "").lower()

# ===== USER LOGIN WITH BALANCE =====

class TestUserLoginBalance:
    """Test user login returns balance information"""
    
    def test_login_returns_balance(self, api_client):
        """Test login response includes balance"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json=TEST_USER)
        assert response.status_code == 200
        data = response.json()
        assert "user" in data
        user = data["user"]
        assert "balance" in user
        assert "bonus_balance" in user
        print(f"Login balance: {user['balance']} TL, bonus: {user['bonus_balance']} TL")

if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
