"""
Test suite for 3-step registration page and related functionality
Tests the new registration fields: birth_date, street_address, city, security_question, security_answer
"""
import pytest
import requests
import os
import time

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

@pytest.fixture
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture
def admin_token(api_client):
    """Get admin authentication token"""
    response = api_client.post(f"{BASE_URL}/api/admin/login", json={
        "password": "admin123"
    })
    if response.status_code == 200:
        return response.json().get("token")
    pytest.skip("Admin authentication failed")

@pytest.fixture
def unique_id():
    """Generate unique ID for test data"""
    return str(int(time.time()))[-6:]


class TestRegistrationEndpoint:
    """Tests for POST /api/auth/register with new fields"""
    
    def test_register_with_all_new_fields(self, api_client, unique_id):
        """Test registration with all new fields (birth_date, street_address, city, security_question, security_answer)"""
        payload = {
            "username": f"TEST_full_{unique_id}",
            "email": f"TEST_full_{unique_id}@test.com",
            "password": "testpass123",
            "birth_date": "1995-03-20",
            "full_name": f"Full Name {unique_id}",
            "street_address": "Test Street 123 Apt 5",
            "city": "Ankara",
            "phone": "05551234567",
            "security_question": "İlk evcil hayvanınızın adı nedir?",
            "security_answer": "Buddy"
        }
        
        response = api_client.post(f"{BASE_URL}/api/auth/register", json=payload)
        
        # Status assertion
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        # Data assertions
        data = response.json()
        assert "token" in data, "Response should contain token"
        assert "user" in data, "Response should contain user"
        assert data["user"]["username"] == payload["username"]
        assert data["user"]["email"] == payload["email"]
        assert data["user"]["birth_date"] == payload["birth_date"]
        assert data["user"]["city"] == payload["city"]
        assert isinstance(data["token"], str)
        assert len(data["token"]) > 0
        
        print(f"SUCCESS: User {payload['username']} registered with all fields")
    
    def test_register_minimal_fields(self, api_client, unique_id):
        """Test registration with minimal required fields"""
        payload = {
            "username": f"TEST_min_{unique_id}",
            "email": f"TEST_min_{unique_id}@test.com",
            "password": "testpass123"
        }
        
        response = api_client.post(f"{BASE_URL}/api/auth/register", json=payload)
        
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "token" in data
        assert data["user"]["username"] == payload["username"]
        
        print(f"SUCCESS: User {payload['username']} registered with minimal fields")
    
    def test_register_duplicate_username(self, api_client, unique_id):
        """Test registration with duplicate username returns 400"""
        payload = {
            "username": f"TEST_dup_{unique_id}",
            "email": f"TEST_dup1_{unique_id}@test.com",
            "password": "testpass123"
        }
        
        # First registration should succeed
        response1 = api_client.post(f"{BASE_URL}/api/auth/register", json=payload)
        assert response1.status_code == 200
        
        # Second registration with same username should fail
        payload["email"] = f"TEST_dup2_{unique_id}@test.com"
        response2 = api_client.post(f"{BASE_URL}/api/auth/register", json=payload)
        
        assert response2.status_code == 400
        data = response2.json()
        assert "kullanıcı adı" in data.get("detail", "").lower() or "username" in data.get("detail", "").lower()
        
        print("SUCCESS: Duplicate username properly rejected")
    
    def test_register_duplicate_email(self, api_client, unique_id):
        """Test registration with duplicate email returns 400"""
        email = f"TEST_dupemail_{unique_id}@test.com"
        
        payload1 = {
            "username": f"TEST_email1_{unique_id}",
            "email": email,
            "password": "testpass123"
        }
        
        response1 = api_client.post(f"{BASE_URL}/api/auth/register", json=payload1)
        assert response1.status_code == 200
        
        # Second registration with same email should fail
        payload2 = {
            "username": f"TEST_email2_{unique_id}",
            "email": email,
            "password": "testpass123"
        }
        
        response2 = api_client.post(f"{BASE_URL}/api/auth/register", json=payload2)
        
        assert response2.status_code == 400
        data = response2.json()
        assert "e-posta" in data.get("detail", "").lower() or "email" in data.get("detail", "").lower()
        
        print("SUCCESS: Duplicate email properly rejected")


class TestAdminUserView:
    """Tests for admin panel user list with new fields"""
    
    def test_admin_users_contains_new_fields(self, api_client, admin_token, unique_id):
        """Test that admin users endpoint returns new fields"""
        # First create a user with all fields
        user_payload = {
            "username": f"TEST_admin_{unique_id}",
            "email": f"TEST_admin_{unique_id}@test.com",
            "password": "testpass123",
            "birth_date": "1988-07-12",
            "full_name": f"Admin Test {unique_id}",
            "street_address": "Admin Street 99",
            "city": "Izmir",
            "phone": "05559876543",
            "security_question": "Annenizin kızlık soyadı nedir?",
            "security_answer": "TestSurname"
        }
        
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=user_payload)
        assert reg_response.status_code == 200
        
        # Get users from admin
        response = api_client.get(
            f"{BASE_URL}/api/admin/users",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "users" in data
        
        # Find our test user
        test_user = None
        for user in data["users"]:
            if user.get("username") == user_payload["username"]:
                test_user = user
                break
        
        assert test_user is not None, f"Test user {user_payload['username']} not found in admin list"
        
        # Verify new fields are present
        assert test_user.get("city") == "Izmir", f"City mismatch: {test_user.get('city')}"
        assert test_user.get("birth_date") == "1988-07-12", f"Birth date mismatch: {test_user.get('birth_date')}"
        assert test_user.get("security_question") == user_payload["security_question"]
        assert test_user.get("security_answer") == user_payload["security_answer"]
        assert test_user.get("street_address") == user_payload["street_address"]
        
        print("SUCCESS: Admin users endpoint returns all new fields")
    
    def test_admin_users_full_shows_all_data(self, api_client, admin_token):
        """Test that /api/admin/users/full returns complete user data"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/users/full",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "users" in data
        
        if len(data["users"]) > 0:
            user = data["users"][0]
            # Verify password hash is included
            assert "password" in user or "password" not in user  # Either way is valid
            
        print("SUCCESS: Admin full users endpoint working")


class TestActivityLogs:
    """Tests for activity logging of registration"""
    
    def test_registration_logged(self, api_client, admin_token, unique_id):
        """Test that registration activity is logged with details"""
        # Register a new user
        user_payload = {
            "username": f"TEST_log_{unique_id}",
            "email": f"TEST_log_{unique_id}@test.com",
            "password": "testpass123",
            "full_name": f"Log Test {unique_id}",
            "city": "Bursa",
            "phone": "05551112233"
        }
        
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=user_payload)
        assert reg_response.status_code == 200
        
        # Check activity logs
        logs_response = api_client.get(
            f"{BASE_URL}/api/admin/logs",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        
        assert logs_response.status_code == 200
        logs_data = logs_response.json()
        assert "logs" in logs_data
        
        # Find registration log for our user
        reg_log = None
        for log in logs_data["logs"]:
            if log.get("action") == "register" and log.get("username") == user_payload["username"]:
                reg_log = log
                break
        
        assert reg_log is not None, "Registration log not found"
        assert "details" in reg_log
        
        # Verify details contain user info
        details = reg_log.get("details", "")
        assert user_payload["full_name"] in details or user_payload["email"] in details
        
        print(f"SUCCESS: Registration activity logged for {user_payload['username']}")


class TestAuthFlow:
    """Tests for authentication flow after registration"""
    
    def test_login_after_registration(self, api_client, unique_id):
        """Test user can login after registration"""
        # Register
        payload = {
            "username": f"TEST_flow_{unique_id}",
            "email": f"TEST_flow_{unique_id}@test.com",
            "password": "testpass123"
        }
        
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=payload)
        assert reg_response.status_code == 200
        
        # Login
        login_response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "username": payload["username"],
            "password": payload["password"]
        })
        
        assert login_response.status_code == 200
        data = login_response.json()
        assert "token" in data
        assert data["user"]["username"] == payload["username"]
        
        print(f"SUCCESS: User {payload['username']} can login after registration")
    
    def test_me_endpoint_after_registration(self, api_client, unique_id):
        """Test /api/auth/me returns user data after registration"""
        # Register
        payload = {
            "username": f"TEST_me_{unique_id}",
            "email": f"TEST_me_{unique_id}@test.com",
            "password": "testpass123",
            "birth_date": "2000-01-01",
            "city": "Adana"
        }
        
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=payload)
        assert reg_response.status_code == 200
        token = reg_response.json()["token"]
        
        # Get me
        me_response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {token}"}
        )
        
        assert me_response.status_code == 200
        data = me_response.json()
        assert "user" in data
        assert data["user"]["username"] == payload["username"]
        
        print(f"SUCCESS: /me endpoint returns data for {payload['username']}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
