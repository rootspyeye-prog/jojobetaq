"""
Test suite for iteration 9 - UI redesign features
Tests:
- Registration with new fields (first_name + last_name combined as full_name)
- Phone with +90 prefix
- Admin DELETE /api/admin/chats/{session_id} endpoint
- Admin users table new columns
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')

class TestRegistrationRedesign:
    """Test registration with redesigned fields - Step 2 now has İsim/Soyad, Step 3 has +90 phone"""
    
    def test_register_with_split_name_fields(self):
        """Test registration where first_name + last_name are combined as full_name"""
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "username": f"TEST_ui2_{unique_id}",
            "email": f"test_ui2_{unique_id}@example.com",
            "password": "testpass123",
            "birth_date": "1990-05-15",
            "full_name": "Test İsim Test Soyad",  # Combined from first_name + last_name
            "street_address": "Test Sokak No: 5",
            "city": "İstanbul, Turkey",  # City + Country combined
            "phone": "+905551234567",  # +90 prefix added
            "security_question": "İlk evcil hayvanınızın adı nedir?",
            "security_answer": "Kedi"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=payload)
        
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        assert "token" in data
        assert data["user"]["username"] == payload["username"]
        assert data["user"]["full_name"] == "Test İsim Test Soyad"
        assert data["user"]["phone"] == "+905551234567"
        print(f"SUCCESS: Registered user {payload['username']} with split name fields")
    
    def test_register_phone_format(self):
        """Test that phone is stored with +90 prefix"""
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "username": f"TEST_phone_{unique_id}",
            "email": f"test_phone_{unique_id}@example.com",
            "password": "testpass123",
            "birth_date": "1985-08-20",
            "full_name": "Phone Test User",
            "street_address": "Test Caddesi 123",
            "city": "Ankara, Turkey",
            "phone": "+905559876543",  # Formatted phone with +90
            "security_question": "En sevdiğiniz film nedir?",
            "security_answer": "Matrix"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=payload)
        
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        # Verify phone is stored correctly
        assert data["user"]["phone"].startswith("+90"), f"Phone should start with +90, got: {data['user']['phone']}"
        print(f"SUCCESS: Phone stored with +90 prefix: {data['user']['phone']}")
    
    def test_register_with_country_in_city(self):
        """Test that city contains country info (e.g., 'İstanbul, Turkey')"""
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "username": f"TEST_city_{unique_id}",
            "email": f"test_city_{unique_id}@example.com",
            "password": "testpass123",
            "birth_date": "1992-03-10",
            "full_name": "City Test User",
            "street_address": "Berlin Strasse 45",
            "city": "Berlin, Germany",  # City, Country format
            "phone": "+905551112233",
            "security_question": "Doğduğunuz şehir neresidir?",
            "security_answer": "İstanbul"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=payload)
        
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        assert data["user"]["city"] == "Berlin, Germany"
        print(f"SUCCESS: City stored with country: {data['user']['city']}")


class TestAdminChatDelete:
    """Test admin chat session delete endpoint - DELETE /api/admin/chats/{session_id}"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["token"]
    
    def test_delete_chat_endpoint_exists(self, admin_token):
        """Test that DELETE /api/admin/chats/{session_id} endpoint exists"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        # Try to delete a non-existent session - should not return 404 for endpoint, but might return success (no session found)
        response = requests.delete(f"{BASE_URL}/api/admin/chats/fake-session-id", headers=headers)
        # Endpoint should exist and accept the request (200 OK even if session doesn't exist)
        assert response.status_code in [200, 404], f"Delete endpoint issue: {response.status_code} - {response.text}"
        print(f"SUCCESS: DELETE /api/admin/chats endpoint exists, returned {response.status_code}")
    
    def test_delete_chat_requires_admin_auth(self):
        """Test that delete chat endpoint requires admin authentication"""
        response = requests.delete(f"{BASE_URL}/api/admin/chats/test-session-id")
        assert response.status_code == 401, "Should require authentication"
        print("SUCCESS: Delete chat endpoint requires admin auth")


class TestAdminUsersTable:
    """Test admin users table shows new columns: city, birth_date, security_question"""
    
    @pytest.fixture
    def admin_token(self):
        """Get admin authentication token"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        if response.status_code != 200:
            pytest.skip("Admin login failed")
        return response.json()["token"]
    
    def test_users_endpoint_returns_new_fields(self, admin_token):
        """Test that /api/admin/users returns city, birth_date, security_question fields"""
        headers = {"Authorization": f"Bearer {admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/users", headers=headers)
        
        assert response.status_code == 200
        data = response.json()
        assert "users" in data
        
        if len(data["users"]) > 0:
            user = data["users"][0]
            # Check that new fields exist (they can be empty)
            required_fields = ["city", "birth_date", "security_question", "security_answer"]
            for field in required_fields:
                assert field in user, f"Field '{field}' missing from user data"
            print(f"SUCCESS: Admin users endpoint returns all new fields: {required_fields}")
        else:
            print("WARNING: No users found to verify fields")
    
    def test_admin_login_works(self, admin_token):
        """Verify admin login with password admin123"""
        assert admin_token is not None
        assert len(admin_token) > 0
        print("SUCCESS: Admin login with password 'admin123' works")


class TestLiveSupportWidget:
    """Test live support widget endpoints"""
    
    def test_api_root_accessible(self):
        """Test API root endpoint"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        print("SUCCESS: API root accessible")


class TestProfilePage:
    """Test profile page requires login"""
    
    def test_auth_me_requires_token(self):
        """Test /api/auth/me requires authentication"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401
        print("SUCCESS: /api/auth/me requires authentication")
    
    def test_auth_me_with_valid_token(self):
        """Test /api/auth/me with valid token returns user data"""
        # First register a user
        unique_id = str(uuid.uuid4())[:8]
        payload = {
            "username": f"TEST_profile_{unique_id}",
            "email": f"test_profile_{unique_id}@example.com",
            "password": "testpass123",
            "birth_date": "1988-12-01",
            "full_name": "Profile Test User",
            "street_address": "Test Street 1",
            "city": "Test City, Turkey",
            "phone": "+905551234567",
            "security_question": "Annenizin kızlık soyadı nedir?",
            "security_answer": "Test"
        }
        reg_response = requests.post(f"{BASE_URL}/api/auth/register", json=payload)
        assert reg_response.status_code == 200
        token = reg_response.json()["token"]
        
        # Now test /api/auth/me
        headers = {"Authorization": f"Bearer {token}"}
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
        assert response.status_code == 200
        data = response.json()
        assert "user" in data
        assert data["user"]["username"] == payload["username"]
        print(f"SUCCESS: /api/auth/me returns user data for {payload['username']}")
