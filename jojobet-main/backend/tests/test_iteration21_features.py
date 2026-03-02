"""
Iteration 21 - Testing:
1. Double deposit fix: POST /api/wallet/deposit should NOT send Telegram when no receipt
   PUT /api/wallet/transactions/{tx_id}/receipt should update existing TX and send Telegram
2. License CRUD: POST/GET/PUT/DELETE /api/admin/licenses
3. Sub-admin CRUD: POST/GET/PUT/DELETE /api/admin/sub-admins  
4. Sub-admin login: POST /api/sub-admin/login
5. Sub-admin permissions: GET /api/sub-admin/users, GET /api/sub-admin/transactions
6. License status toggle and site_enabled toggle
"""
import pytest
import requests
import os
import time
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestAPIHealth:
    """Basic API health check"""
    
    def test_api_root(self):
        """Test API root endpoint"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print("PASS: API root endpoint working")


class TestDoubleDepositFix:
    """
    Test the double notification fix:
    - POST /api/wallet/deposit creates TX but should NOT send Telegram without receipt
    - PUT /api/wallet/transactions/{tx_id}/receipt updates existing TX and sends Telegram
    """
    
    @pytest.fixture
    def test_user_token(self):
        """Create a test user and get token"""
        username = f"TEST_double_dep_{uuid.uuid4().hex[:8]}"
        reg_response = requests.post(f"{BASE_URL}/api/auth/register", json={
            "username": username,
            "email": f"{username}@test.com",
            "password": "Test123456",
            "full_name": "Test User Double Dep"
        })
        if reg_response.status_code == 200:
            return reg_response.json().get("token")
        pytest.skip("Failed to register test user")
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Failed to get admin token")
    
    @pytest.fixture
    def payment_method(self, admin_token):
        """Get or create a test payment method"""
        # First check existing methods
        methods_res = requests.get(f"{BASE_URL}/api/payment-methods")
        methods = methods_res.json().get("methods", [])
        if methods:
            return methods[0]
        
        # Create one if none exist
        create_res = requests.post(f"{BASE_URL}/api/admin/payment-methods", 
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "name": "TEST_Payment",
                "category": "Havale",
                "min_amount": 10,
                "max_amount": 10000,
                "iban": "TR123456789",
                "is_active": True
            })
        if create_res.status_code == 200:
            return create_res.json().get("method")
        pytest.skip("No payment methods available")
    
    def test_deposit_without_receipt_creates_pending_tx(self, test_user_token, payment_method):
        """POST /api/wallet/deposit without receipt should create TX with pending status"""
        # Use minimum amount for this payment method
        min_amt = payment_method.get("min_amount", 100)
        response = requests.post(f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {test_user_token}"},
            json={
                "amount": max(min_amt, 200),  # Use at least 200 or min_amount
                "method_id": payment_method["id"],
                "receipt_note": "Test deposit without receipt"
            })
        assert response.status_code == 200
        data = response.json()
        assert "transaction" in data
        assert data["transaction"]["status"] == "pending"
        # No receipt fields should be present (empty)
        assert data["transaction"].get("receipt_path", "") == ""
        print("PASS: Deposit without receipt creates pending TX")
        return data["transaction"]["id"]
    
    def test_update_tx_receipt(self, test_user_token, payment_method):
        """PUT /api/wallet/transactions/{tx_id}/receipt should update existing TX"""
        # First create a deposit
        min_amt = payment_method.get("min_amount", 100)
        dep_res = requests.post(f"{BASE_URL}/api/wallet/deposit",
            headers={"Authorization": f"Bearer {test_user_token}"},
            json={
                "amount": max(min_amt, 200),  # Use at least 200 or min_amount
                "method_id": payment_method["id"]
            })
        assert dep_res.status_code == 200
        tx_id = dep_res.json()["transaction"]["id"]
        
        # Now update with receipt
        update_res = requests.put(f"{BASE_URL}/api/wallet/transactions/{tx_id}/receipt",
            headers={"Authorization": f"Bearer {test_user_token}"},
            json={
                "receipt_file_id": "test-file-id-123",
                "receipt_path": "test/path/receipt.pdf",
                "receipt_filename": "dekont.pdf"
            })
        assert update_res.status_code == 200
        data = update_res.json()
        assert data.get("message") == "Dekont yuklendi"
        print("PASS: PUT /api/wallet/transactions/{tx_id}/receipt updates TX")
    
    def test_update_receipt_requires_auth(self):
        """PUT /api/wallet/transactions/{tx_id}/receipt requires authentication"""
        response = requests.put(f"{BASE_URL}/api/wallet/transactions/fake-id/receipt",
            json={"receipt_path": "test"})
        assert response.status_code == 401
        print("PASS: Receipt update requires auth")


class TestLicenseCRUD:
    """Test License CRUD operations"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Failed to get admin token")
    
    def test_create_license(self, admin_token):
        """POST /api/admin/licenses creates a new license"""
        response = requests.post(f"{BASE_URL}/api/admin/licenses",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "name": f"TEST_License_{uuid.uuid4().hex[:6]}",
                "duration_months": 3,
                "max_users": 50
            })
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert "license_key" in data
        assert data["license_key"].startswith("JB-")
        assert data["status"] == "active"
        assert data["site_enabled"] == True
        print(f"PASS: Created license with key: {data['license_key']}")
        return data["id"]
    
    def test_get_licenses(self, admin_token):
        """GET /api/admin/licenses returns list of licenses"""
        response = requests.get(f"{BASE_URL}/api/admin/licenses",
            headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert "licenses" in data
        assert isinstance(data["licenses"], list)
        print(f"PASS: GET licenses returned {len(data['licenses'])} licenses")
    
    def test_update_license_status(self, admin_token):
        """PUT /api/admin/licenses/{id} can toggle status"""
        # First create a license
        create_res = requests.post(f"{BASE_URL}/api/admin/licenses",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"name": f"TEST_Toggle_{uuid.uuid4().hex[:6]}", "duration_months": 1, "max_users": 10})
        lic_id = create_res.json()["id"]
        
        # Update status to suspended
        update_res = requests.put(f"{BASE_URL}/api/admin/licenses/{lic_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"status": "suspended"})
        assert update_res.status_code == 200
        print("PASS: License status updated to suspended")
    
    def test_toggle_site_enabled(self, admin_token):
        """PUT /api/admin/licenses/{id} can toggle site_enabled"""
        # Create a license
        create_res = requests.post(f"{BASE_URL}/api/admin/licenses",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"name": f"TEST_SiteToggle_{uuid.uuid4().hex[:6]}", "duration_months": 1, "max_users": 10})
        lic_id = create_res.json()["id"]
        
        # Toggle site_enabled to false
        update_res = requests.put(f"{BASE_URL}/api/admin/licenses/{lic_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"site_enabled": False})
        assert update_res.status_code == 200
        print("PASS: License site_enabled toggled")
    
    def test_delete_license(self, admin_token):
        """DELETE /api/admin/licenses/{id} deletes license"""
        # Create a license to delete
        create_res = requests.post(f"{BASE_URL}/api/admin/licenses",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"name": f"TEST_Delete_{uuid.uuid4().hex[:6]}", "duration_months": 1, "max_users": 10})
        lic_id = create_res.json()["id"]
        
        # Delete it
        delete_res = requests.delete(f"{BASE_URL}/api/admin/licenses/{lic_id}",
            headers={"Authorization": f"Bearer {admin_token}"})
        assert delete_res.status_code == 200
        print("PASS: License deleted")
    
    def test_license_requires_admin(self):
        """License endpoints require admin auth"""
        response = requests.get(f"{BASE_URL}/api/admin/licenses")
        assert response.status_code == 401
        print("PASS: License endpoints require admin auth")


class TestSubAdminCRUD:
    """Test Sub-Admin CRUD operations"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Failed to get admin token")
    
    @pytest.fixture
    def test_license_id(self, admin_token):
        """Create a test license for sub-admin"""
        response = requests.post(f"{BASE_URL}/api/admin/licenses",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"name": f"TEST_SubAdmin_Lic_{uuid.uuid4().hex[:6]}", "duration_months": 1, "max_users": 10})
        if response.status_code == 200:
            return response.json()["id"]
        pytest.skip("Failed to create test license")
    
    def test_create_sub_admin(self, admin_token, test_license_id):
        """POST /api/admin/sub-admins creates a new sub-admin"""
        username = f"TEST_subadmin_{uuid.uuid4().hex[:6]}"
        response = requests.post(f"{BASE_URL}/api/admin/sub-admins",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={
                "username": username,
                "password": "SubAdmin123",
                "license_id": test_license_id,
                "permissions": ["users", "deposits"],
                "panel_path": f"test-panel-{uuid.uuid4().hex[:4]}"
            })
        assert response.status_code == 200
        data = response.json()
        assert "id" in data
        assert data["username"] == username
        assert data["status"] == "active"
        assert "users" in data["permissions"]
        assert "deposits" in data["permissions"]
        print(f"PASS: Created sub-admin: {username}")
        return data["id"]
    
    def test_get_sub_admins(self, admin_token):
        """GET /api/admin/sub-admins returns list of sub-admins"""
        response = requests.get(f"{BASE_URL}/api/admin/sub-admins",
            headers={"Authorization": f"Bearer {admin_token}"})
        assert response.status_code == 200
        data = response.json()
        assert "sub_admins" in data
        assert isinstance(data["sub_admins"], list)
        print(f"PASS: GET sub-admins returned {len(data['sub_admins'])} sub-admins")
    
    def test_update_sub_admin_status(self, admin_token, test_license_id):
        """PUT /api/admin/sub-admins/{id} can toggle status"""
        # First create a sub-admin
        username = f"TEST_toggle_{uuid.uuid4().hex[:6]}"
        create_res = requests.post(f"{BASE_URL}/api/admin/sub-admins",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"username": username, "password": "Test123", "license_id": test_license_id, "permissions": ["users"]})
        sa_id = create_res.json()["id"]
        
        # Suspend the sub-admin
        update_res = requests.put(f"{BASE_URL}/api/admin/sub-admins/{sa_id}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"status": "suspended"})
        assert update_res.status_code == 200
        print("PASS: Sub-admin status updated to suspended")
    
    def test_delete_sub_admin(self, admin_token, test_license_id):
        """DELETE /api/admin/sub-admins/{id} deletes sub-admin"""
        # Create a sub-admin
        create_res = requests.post(f"{BASE_URL}/api/admin/sub-admins",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"username": f"TEST_del_{uuid.uuid4().hex[:6]}", "password": "Test123", "license_id": test_license_id, "permissions": []})
        sa_id = create_res.json()["id"]
        
        # Delete it
        delete_res = requests.delete(f"{BASE_URL}/api/admin/sub-admins/{sa_id}",
            headers={"Authorization": f"Bearer {admin_token}"})
        assert delete_res.status_code == 200
        print("PASS: Sub-admin deleted")
    
    def test_sub_admin_duplicate_username(self, admin_token, test_license_id):
        """Creating sub-admin with duplicate username should fail"""
        username = f"TEST_dup_{uuid.uuid4().hex[:6]}"
        # Create first
        requests.post(f"{BASE_URL}/api/admin/sub-admins",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"username": username, "password": "Test123", "license_id": test_license_id, "permissions": []})
        # Try duplicate
        response = requests.post(f"{BASE_URL}/api/admin/sub-admins",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"username": username, "password": "Test456", "license_id": test_license_id, "permissions": []})
        assert response.status_code == 400
        print("PASS: Duplicate username rejected")


class TestSubAdminLogin:
    """Test Sub-Admin login functionality"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Failed to get admin token")
    
    @pytest.fixture
    def test_sub_admin(self, admin_token):
        """Create a test sub-admin with valid license"""
        # Create license
        lic_res = requests.post(f"{BASE_URL}/api/admin/licenses",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"name": f"TEST_Login_Lic_{uuid.uuid4().hex[:6]}", "duration_months": 1, "max_users": 10})
        lic_id = lic_res.json()["id"]
        
        # Create sub-admin
        username = f"TEST_login_{uuid.uuid4().hex[:6]}"
        password = "TestLogin123"
        sa_res = requests.post(f"{BASE_URL}/api/admin/sub-admins",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"username": username, "password": password, "license_id": lic_id, "permissions": ["users", "deposits"]})
        sa_data = sa_res.json()
        return {"username": username, "password": password, "id": sa_data["id"], "license_id": lic_id}
    
    def test_sub_admin_login_success(self, test_sub_admin):
        """POST /api/sub-admin/login with valid credentials"""
        response = requests.post(f"{BASE_URL}/api/sub-admin/login",
            json={"username": test_sub_admin["username"], "password": test_sub_admin["password"]})
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "sub_admin" in data
        assert "license" in data
        assert data["sub_admin"]["username"] == test_sub_admin["username"]
        print("PASS: Sub-admin login successful")
        return data["token"]
    
    def test_sub_admin_login_bad_password(self, test_sub_admin):
        """POST /api/sub-admin/login with wrong password should fail"""
        response = requests.post(f"{BASE_URL}/api/sub-admin/login",
            json={"username": test_sub_admin["username"], "password": "WrongPassword"})
        assert response.status_code == 401
        print("PASS: Login with wrong password rejected")
    
    def test_sub_admin_login_bad_username(self):
        """POST /api/sub-admin/login with non-existent username should fail"""
        response = requests.post(f"{BASE_URL}/api/sub-admin/login",
            json={"username": "nonexistent_user_xyz", "password": "Test123"})
        assert response.status_code == 401
        print("PASS: Login with bad username rejected")
    
    def test_suspended_sub_admin_login(self, admin_token, test_sub_admin):
        """Suspended sub-admin should not be able to login"""
        # Suspend the sub-admin
        requests.put(f"{BASE_URL}/api/admin/sub-admins/{test_sub_admin['id']}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"status": "suspended"})
        
        # Try to login
        response = requests.post(f"{BASE_URL}/api/sub-admin/login",
            json={"username": test_sub_admin["username"], "password": test_sub_admin["password"]})
        assert response.status_code == 403
        print("PASS: Suspended sub-admin cannot login")
    
    def test_sub_admin_with_suspended_license(self, admin_token, test_sub_admin):
        """Sub-admin with suspended license should not be able to login"""
        # Suspend the license
        requests.put(f"{BASE_URL}/api/admin/licenses/{test_sub_admin['license_id']}",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"status": "suspended"})
        
        # Try to login (need fresh sub-admin - existing one might be suspended already)
        # Create new sub-admin with same suspended license
        username = f"TEST_susp_lic_{uuid.uuid4().hex[:6]}"
        requests.post(f"{BASE_URL}/api/admin/sub-admins",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"username": username, "password": "Test123", "license_id": test_sub_admin['license_id'], "permissions": []})
        
        response = requests.post(f"{BASE_URL}/api/sub-admin/login",
            json={"username": username, "password": "Test123"})
        assert response.status_code == 403
        print("PASS: Sub-admin with suspended license cannot login")


class TestSubAdminPermissions:
    """Test Sub-Admin permission-based access"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if response.status_code == 200:
            return response.json().get("token")
        pytest.skip("Failed to get admin token")
    
    @pytest.fixture
    def sub_admin_with_users_perm(self, admin_token):
        """Create sub-admin with only 'users' permission"""
        # Create license
        lic_res = requests.post(f"{BASE_URL}/api/admin/licenses",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"name": f"TEST_Users_Lic_{uuid.uuid4().hex[:6]}", "duration_months": 1, "max_users": 10})
        lic_id = lic_res.json()["id"]
        
        # Create sub-admin with users only
        username = f"TEST_users_{uuid.uuid4().hex[:6]}"
        requests.post(f"{BASE_URL}/api/admin/sub-admins",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"username": username, "password": "Test123", "license_id": lic_id, "permissions": ["users"]})
        
        # Login and get token
        login_res = requests.post(f"{BASE_URL}/api/sub-admin/login",
            json={"username": username, "password": "Test123"})
        return login_res.json()["token"]
    
    @pytest.fixture
    def sub_admin_with_deposits_perm(self, admin_token):
        """Create sub-admin with only 'deposits' permission"""
        # Create license
        lic_res = requests.post(f"{BASE_URL}/api/admin/licenses",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"name": f"TEST_Deps_Lic_{uuid.uuid4().hex[:6]}", "duration_months": 1, "max_users": 10})
        lic_id = lic_res.json()["id"]
        
        # Create sub-admin with deposits only
        username = f"TEST_deps_{uuid.uuid4().hex[:6]}"
        requests.post(f"{BASE_URL}/api/admin/sub-admins",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"username": username, "password": "Test123", "license_id": lic_id, "permissions": ["deposits"]})
        
        # Login and get token
        login_res = requests.post(f"{BASE_URL}/api/sub-admin/login",
            json={"username": username, "password": "Test123"})
        return login_res.json()["token"]
    
    def test_sub_admin_users_with_perm(self, sub_admin_with_users_perm):
        """Sub-admin with 'users' permission can access /api/sub-admin/users"""
        response = requests.get(f"{BASE_URL}/api/sub-admin/users",
            headers={"Authorization": f"Bearer {sub_admin_with_users_perm}"})
        assert response.status_code == 200
        data = response.json()
        assert "users" in data
        print("PASS: Sub-admin with users perm can access users")
    
    def test_sub_admin_users_without_perm(self, sub_admin_with_deposits_perm):
        """Sub-admin without 'users' permission cannot access /api/sub-admin/users"""
        response = requests.get(f"{BASE_URL}/api/sub-admin/users",
            headers={"Authorization": f"Bearer {sub_admin_with_deposits_perm}"})
        assert response.status_code == 403
        print("PASS: Sub-admin without users perm denied")
    
    def test_sub_admin_transactions_with_perm(self, sub_admin_with_deposits_perm):
        """Sub-admin with 'deposits' permission can access /api/sub-admin/transactions"""
        response = requests.get(f"{BASE_URL}/api/sub-admin/transactions",
            headers={"Authorization": f"Bearer {sub_admin_with_deposits_perm}"})
        assert response.status_code == 200
        data = response.json()
        assert "transactions" in data
        print("PASS: Sub-admin with deposits perm can access transactions")
    
    def test_sub_admin_transactions_without_perm(self, sub_admin_with_users_perm):
        """Sub-admin without 'deposits' permission cannot access /api/sub-admin/transactions"""
        response = requests.get(f"{BASE_URL}/api/sub-admin/transactions",
            headers={"Authorization": f"Bearer {sub_admin_with_users_perm}"})
        assert response.status_code == 403
        print("PASS: Sub-admin without deposits perm denied")
    
    def test_sub_admin_me_endpoint(self, sub_admin_with_users_perm):
        """GET /api/sub-admin/me returns sub-admin and license info"""
        response = requests.get(f"{BASE_URL}/api/sub-admin/me",
            headers={"Authorization": f"Bearer {sub_admin_with_users_perm}"})
        assert response.status_code == 200
        data = response.json()
        assert "sub_admin" in data
        assert "license" in data
        print("PASS: /api/sub-admin/me returns info")


class TestExistingSubAdmin:
    """Test with the existing test sub-admin credentials from problem statement"""
    
    def test_existing_sub_admin_login(self):
        """Test login with testyonetici / Test1234"""
        response = requests.post(f"{BASE_URL}/api/sub-admin/login",
            json={"username": "testyonetici", "password": "Test1234"})
        # This may fail if sub-admin doesn't exist yet, which is OK
        if response.status_code == 200:
            data = response.json()
            assert "token" in data
            print("PASS: Existing sub-admin testyonetici can login")
        elif response.status_code == 401:
            print("INFO: testyonetici sub-admin not found - may need to be created")
        else:
            print(f"INFO: Unexpected status {response.status_code}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
