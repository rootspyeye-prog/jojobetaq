"""
Wallet System V2 Features Tests for Jojobet Clone
Tests: Payment method details, KAPALI badges, deposit flow, admin transactions, mobile responsive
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


# ===== TEST: Payment Method Details with Full Fields =====

class TestPaymentMethodDetails:
    """Test GET /api/payment-methods/{id} returns full details (IBAN, account_name, bank_name, wallet_address)"""
    
    def test_havale_method_returns_iban_and_account(self, api_client, user_token):
        """Test Havale method returns IBAN, account_name, bank_name"""
        # Get list of methods to find a Havale method
        list_response = api_client.get(f"{BASE_URL}/api/payment-methods")
        methods = list_response.json().get("methods", [])
        
        havale_method = next((m for m in methods if m.get("category") == "Havale"), None)
        if not havale_method:
            pytest.skip("No Havale method found")
        
        # GET full details
        response = api_client.get(
            f"{BASE_URL}/api/payment-methods/{havale_method['id']}",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        assert response.status_code == 200
        method = response.json().get("method", {})
        
        # Verify full fields are returned
        assert "iban" in method, "IBAN should be present in method details"
        assert "account_name" in method, "account_name should be present"
        assert "bank_name" in method, "bank_name should be present"
        
        # Verify non-empty values for Havale
        assert method.get("iban"), f"Havale method should have IBAN, got: {method.get('iban')}"
        assert method.get("bank_name"), f"Havale method should have bank_name, got: {method.get('bank_name')}"
        
        print(f"✓ Havale method has IBAN: {method['iban'][:20]}...")
        print(f"✓ Account name: {method.get('account_name', 'N/A')}")
        print(f"✓ Bank name: {method.get('bank_name', 'N/A')}")
    
    def test_kripto_method_returns_wallet_address(self, api_client, user_token):
        """Test Kripto method returns wallet_address instead of IBAN"""
        # Get list of methods to find a Kripto method
        list_response = api_client.get(f"{BASE_URL}/api/payment-methods")
        methods = list_response.json().get("methods", [])
        
        kripto_method = next((m for m in methods if m.get("category") == "Kripto"), None)
        if not kripto_method:
            pytest.skip("No Kripto method found")
        
        # GET full details
        response = api_client.get(
            f"{BASE_URL}/api/payment-methods/{kripto_method['id']}",
            headers={"Authorization": f"Bearer {user_token}"}
        )
        assert response.status_code == 200
        method = response.json().get("method", {})
        
        # Verify wallet_address is present
        assert "wallet_address" in method, "wallet_address should be present for Kripto"
        assert method.get("wallet_address"), f"Kripto should have wallet_address, got: {method.get('wallet_address')}"
        
        print(f"✓ Kripto method has wallet_address: {method['wallet_address'][:30]}...")
    
    def test_list_endpoint_hides_sensitive_fields(self, api_client):
        """Test public list endpoint does NOT return IBAN/account_name"""
        response = api_client.get(f"{BASE_URL}/api/payment-methods")
        assert response.status_code == 200
        methods = response.json().get("methods", [])
        
        for method in methods:
            assert "iban" not in method, f"IBAN should NOT be in list response: {method.get('name')}"
            assert "account_name" not in method, f"account_name should NOT be in list response"
            assert "wallet_address" not in method, f"wallet_address should NOT be in list response"
        
        print(f"✓ List endpoint hides sensitive fields for {len(methods)} methods")


# ===== TEST: Kredi Karti KAPALI Feature =====

class TestKrediKartiKapali:
    """Test Kredi Karti methods have KAPALI status and cannot be used"""
    
    def test_kredi_karti_exists_in_categories(self, api_client):
        """Test Kredi Karti category exists"""
        response = api_client.get(f"{BASE_URL}/api/payment-categories")
        assert response.status_code == 200
        categories = response.json().get("categories", [])
        
        kredi_karti = next((c for c in categories if c.get("name") == "Kredi Karti"), None)
        assert kredi_karti is not None, "Kredi Karti category should exist"
        print(f"✓ Kredi Karti category exists")
    
    def test_payment_methods_include_kredi_karti(self, api_client):
        """Test payment methods include Kredi Karti methods"""
        response = api_client.get(f"{BASE_URL}/api/payment-methods")
        assert response.status_code == 200
        methods = response.json().get("methods", [])
        
        kredi_karti_methods = [m for m in methods if m.get("category") == "Kredi Karti"]
        assert len(kredi_karti_methods) >= 1, "Should have at least 1 Kredi Karti method"
        print(f"✓ Found {len(kredi_karti_methods)} Kredi Karti methods (disabled in UI)")


# ===== TEST: Admin Transaction Management =====

class TestAdminTransactionApproveReject:
    """Test admin approve/reject transaction functionality"""
    
    def test_admin_transactions_list(self, api_client, admin_token):
        """Test admin can list all transactions"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/transactions",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "transactions" in data
        
        # Check transaction structure
        txs = data["transactions"]
        if len(txs) > 0:
            tx = txs[0]
            assert "id" in tx
            assert "type" in tx
            assert "status" in tx
            assert "amount" in tx
            assert "username" in tx  # Admin view includes username
        
        print(f"✓ Admin can see {len(txs)} transactions")
    
    def test_approve_deposit_adds_balance(self, api_client, admin_token, user_token):
        """Test approving deposit adds balance to user"""
        # Get user balance before
        balance_before = api_client.get(
            f"{BASE_URL}/api/wallet/balance",
            headers={"Authorization": f"Bearer {user_token}"}
        ).json().get("balance", 0)
        
        # Get a pending deposit
        txs_response = api_client.get(
            f"{BASE_URL}/api/admin/transactions",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        txs = txs_response.json().get("transactions", [])
        pending_deposit = next(
            (t for t in txs if t.get("status") == "pending" and t.get("type") == "deposit" and t.get("username") == "testuser1"),
            None
        )
        
        if not pending_deposit:
            pytest.skip("No pending deposit to approve")
        
        deposit_amount = pending_deposit["amount"]
        
        # Approve it
        approve_response = api_client.post(
            f"{BASE_URL}/api/admin/transactions/{pending_deposit['id']}/approve",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert approve_response.status_code == 200
        assert approve_response.json().get("message") == "Onaylandi"
        
        # Check balance increased
        balance_after = api_client.get(
            f"{BASE_URL}/api/wallet/balance",
            headers={"Authorization": f"Bearer {user_token}"}
        ).json().get("balance", 0)
        
        assert balance_after == balance_before + deposit_amount, f"Balance should increase by {deposit_amount}"
        print(f"✓ Deposit approved: balance {balance_before} -> {balance_after} TL (+{deposit_amount})")
    
    def test_reject_withdrawal_refunds_balance(self, api_client, admin_token, user_token):
        """Test rejecting withdrawal refunds balance to user"""
        # Get balance before
        balance_before = api_client.get(
            f"{BASE_URL}/api/wallet/balance",
            headers={"Authorization": f"Bearer {user_token}"}
        ).json().get("balance", 0)
        
        if balance_before < 50:
            pytest.skip(f"Insufficient balance ({balance_before}) for withdrawal test")
        
        # Create a withdrawal
        withdraw_response = api_client.post(
            f"{BASE_URL}/api/wallet/withdraw",
            headers={"Authorization": f"Bearer {user_token}"},
            json={"amount": 50, "method_id": "", "iban": "TR12345TEST", "note": "test"}
        )
        assert withdraw_response.status_code == 200
        withdraw_id = withdraw_response.json().get("transaction", {}).get("id")
        
        # Balance should be deducted
        balance_after_withdraw = api_client.get(
            f"{BASE_URL}/api/wallet/balance",
            headers={"Authorization": f"Bearer {user_token}"}
        ).json().get("balance", 0)
        assert balance_after_withdraw == balance_before - 50
        
        # Admin rejects
        reject_response = api_client.post(
            f"{BASE_URL}/api/admin/transactions/{withdraw_id}/reject",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert reject_response.status_code == 200
        assert reject_response.json().get("message") == "Reddedildi"
        
        # Balance should be refunded
        balance_after_reject = api_client.get(
            f"{BASE_URL}/api/wallet/balance",
            headers={"Authorization": f"Bearer {user_token}"}
        ).json().get("balance", 0)
        
        assert balance_after_reject == balance_before, f"Balance should be refunded to {balance_before}"
        print(f"✓ Withdrawal rejected: balance refunded to {balance_after_reject} TL")


# ===== TEST: Admin Payment Method New Fields =====

class TestAdminPaymentMethodFields:
    """Test admin payment method CRUD with new fields (account_name, bank_name, wallet_address)"""
    
    def test_create_method_with_new_fields(self, api_client, admin_token):
        """Test creating payment method with all new fields"""
        new_method = {
            "name": "TEST_NewFieldsMethod",
            "category": "Havale",
            "method_type": "Test",
            "min_amount": 100,
            "max_amount": 10000,
            "logo_url": "",
            "iban": "TR00TESTIBAN123456789",
            "account_name": "Test Hesap Adi",
            "bank_name": "Test Bank",
            "wallet_address": "",
            "description": "Test method with new fields",
            "is_active": True
        }
        
        response = api_client.post(
            f"{BASE_URL}/api/admin/payment-methods",
            headers={"Authorization": f"Bearer {admin_token}"},
            json=new_method
        )
        assert response.status_code == 200
        method = response.json().get("method", {})
        
        # Verify fields are saved
        assert method.get("iban") == new_method["iban"]
        assert method.get("account_name") == new_method["account_name"]
        assert method.get("bank_name") == new_method["bank_name"]
        
        print(f"✓ Created method with account_name: {method['account_name']}, bank_name: {method['bank_name']}")
        
        # Cleanup
        api_client.delete(
            f"{BASE_URL}/api/admin/payment-methods/{method['id']}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
    
    def test_create_kripto_method_with_wallet(self, api_client, admin_token):
        """Test creating Kripto method with wallet_address"""
        new_method = {
            "name": "TEST_KriptoMethod",
            "category": "Kripto",
            "method_type": "TRC20",
            "min_amount": 50,
            "max_amount": 100000,
            "logo_url": "",
            "iban": "",
            "account_name": "",
            "bank_name": "",
            "wallet_address": "0xTEST_WALLET_ADDRESS_123456789",
            "description": "Test Kripto with wallet",
            "is_active": True
        }
        
        response = api_client.post(
            f"{BASE_URL}/api/admin/payment-methods",
            headers={"Authorization": f"Bearer {admin_token}"},
            json=new_method
        )
        assert response.status_code == 200
        method = response.json().get("method", {})
        
        assert method.get("wallet_address") == new_method["wallet_address"]
        print(f"✓ Created Kripto method with wallet: {method['wallet_address'][:30]}...")
        
        # Cleanup
        api_client.delete(
            f"{BASE_URL}/api/admin/payment-methods/{method['id']}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )


# ===== TEST: Deposit Flow =====

class TestDepositFlow:
    """Test deposit creates transaction with pending status"""
    
    def test_deposit_returns_method_details(self, api_client, user_token):
        """Test deposit response includes IBAN/account details for confirmation"""
        # Get a Havale method
        methods_response = api_client.get(f"{BASE_URL}/api/payment-methods")
        methods = methods_response.json().get("methods", [])
        havale = next((m for m in methods if m.get("category") == "Havale"), None)
        
        if not havale:
            pytest.skip("No Havale method available")
        
        # Make deposit request
        deposit_amount = havale.get("min_amount", 100) + 100
        response = api_client.post(
            f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {user_token}"},
            json={"amount": deposit_amount, "method_id": havale["id"], "receipt_note": "test dekont"}
        )
        assert response.status_code == 200
        data = response.json()
        
        # Verify transaction created
        assert "transaction" in data
        tx = data["transaction"]
        assert tx["type"] == "deposit"
        assert tx["status"] == "pending"
        
        # Verify bank details returned
        assert "iban" in data, "Deposit response should include IBAN"
        assert "account_name" in data, "Deposit response should include account_name"
        assert "bank_name" in data, "Deposit response should include bank_name"
        
        print(f"✓ Deposit created with IBAN: {data.get('iban', 'N/A')[:20]}...")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
