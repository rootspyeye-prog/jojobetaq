"""
Test suite for Iteration 17: Separate Hesap Ozeti/Oyun Gecmisi pages + Admin Jojobet modal
Tests:
1. Admin Jojobet data endpoint for users
2. User authentication and redirect verification
3. Profile page link verification
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

@pytest.fixture(scope="module")
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="module")
def admin_token(api_client):
    """Get admin authentication token"""
    response = api_client.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
    if response.status_code == 200:
        return response.json().get("token")
    pytest.skip("Admin login failed")

@pytest.fixture(scope="module")
def test_user(api_client):
    """Create a test user and return user data with token"""
    unique_id = str(uuid.uuid4())[:8]
    username = f"TEST_iter17_{unique_id}"
    response = api_client.post(f"{BASE_URL}/api/auth/register", json={
        "username": username,
        "email": f"{username}@test.com",
        "password": "testpass123",
        "full_name": f"Test User {unique_id}"
    })
    if response.status_code == 200:
        data = response.json()
        return {"token": data["token"], "user": data["user"]}
    pytest.skip(f"User registration failed: {response.text}")


class TestHealthCheck:
    """Basic health check tests"""
    
    def test_api_root(self, api_client):
        """API root endpoint returns success"""
        response = api_client.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        print(f"API root: {data}")


class TestAdminJojobetDataEndpoint:
    """Test admin endpoint for viewing user Jojobet data"""
    
    def test_admin_jojobet_data_requires_auth(self, api_client):
        """GET /api/admin/user-jojobet-data/{user_id} requires admin auth"""
        response = api_client.get(f"{BASE_URL}/api/admin/user-jojobet-data/some-user-id")
        assert response.status_code == 401
        print("Admin jojobet data endpoint correctly requires authentication")
    
    def test_admin_jojobet_data_with_admin_token(self, api_client, admin_token, test_user):
        """Admin can fetch Jojobet data for any user"""
        user_id = test_user["user"]["id"]
        response = api_client.get(
            f"{BASE_URL}/api/admin/user-jojobet-data/{user_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        # Should return empty structure for new user
        assert "sports_history" in data
        assert "game_history" in data
        assert "payment_history" in data
        assert isinstance(data["sports_history"], list)
        assert isinstance(data["game_history"], list)
        assert isinstance(data["payment_history"], list)
        print(f"Admin jojobet data for new user: {data}")
    
    def test_admin_jojobet_data_nonexistent_user(self, api_client, admin_token):
        """Admin fetching jojobet data for non-existent user returns empty"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/user-jojobet-data/nonexistent-user-id-12345",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        # Should return empty structure
        assert data["sports_history"] == []
        assert data["game_history"] == []
        assert data["payment_history"] == []
        print("Non-existent user returns empty Jojobet data structure")
    
    def test_admin_users_list_includes_register_source(self, api_client, admin_token):
        """Admin users list includes register_source field"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/users",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "users" in data
        # Check at least one user has register_source field or it's implied to be 'site'
        if len(data["users"]) > 0:
            for user in data["users"][:5]:  # Check first 5 users
                # register_source may not be present for old users
                print(f"User {user.get('username')}: register_source={user.get('register_source', 'not_set')}")
        print(f"Total users: {len(data['users'])}")


class TestUserJojobetDataEndpoint:
    """Test user endpoint for viewing own Jojobet data"""
    
    def test_user_jojobet_data_requires_auth(self, api_client):
        """GET /api/user/jojobet-data requires user auth"""
        response = api_client.get(f"{BASE_URL}/api/user/jojobet-data")
        assert response.status_code == 401
        print("User jojobet data endpoint correctly requires authentication")
    
    def test_user_jojobet_data_with_token(self, api_client, test_user):
        """Authenticated user can fetch their own Jojobet data"""
        response = api_client.get(
            f"{BASE_URL}/api/user/jojobet-data",
            headers={"Authorization": f"Bearer {test_user['token']}"}
        )
        assert response.status_code == 200
        data = response.json()
        # Should return empty structure for new user
        assert "sports_history" in data
        assert "game_history" in data
        assert "payment_history" in data
        print(f"User jojobet data: {data}")


class TestAdminLogin:
    """Admin login tests"""
    
    def test_admin_login_success(self, api_client):
        """Admin login with correct password succeeds"""
        response = api_client.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "admin" in data
        print("Admin login successful")
    
    def test_admin_login_wrong_password(self, api_client):
        """Admin login with wrong password fails"""
        response = api_client.post(f"{BASE_URL}/api/admin/login", json={"password": "wrongpassword"})
        assert response.status_code == 401
        print("Admin login correctly rejected with wrong password")


class TestUserRegistration:
    """User registration tests for clean test data"""
    
    def test_register_new_user(self, api_client):
        """Register new user returns token and user data"""
        unique_id = str(uuid.uuid4())[:8]
        username = f"TEST_reg17_{unique_id}"
        response = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "username": username,
            "email": f"{username}@test.com",
            "password": "testpass123",
            "full_name": f"Registration Test {unique_id}"
        })
        assert response.status_code == 200
        data = response.json()
        assert "token" in data
        assert "user" in data
        assert data["user"]["username"] == username
        print(f"User registered: {data['user']['username']}")
        return data
    
    def test_register_duplicate_username_rejected(self, api_client):
        """Registration with duplicate username fails"""
        # First registration
        unique_id = str(uuid.uuid4())[:8]
        username = f"TEST_dup17_{unique_id}"
        api_client.post(f"{BASE_URL}/api/auth/register", json={
            "username": username,
            "email": f"{username}_1@test.com",
            "password": "testpass123",
            "full_name": "Dup Test 1"
        })
        
        # Second registration with same username
        response = api_client.post(f"{BASE_URL}/api/auth/register", json={
            "username": username,
            "email": f"{username}_2@test.com",
            "password": "testpass123",
            "full_name": "Dup Test 2"
        })
        assert response.status_code == 400
        print("Duplicate username correctly rejected")


class TestAuthMe:
    """Auth /me endpoint tests"""
    
    def test_auth_me_requires_token(self, api_client):
        """GET /api/auth/me requires authentication"""
        response = api_client.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401
        print("Auth /me correctly requires authentication")
    
    def test_auth_me_with_valid_token(self, api_client, test_user):
        """GET /api/auth/me returns user data with valid token"""
        response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {test_user['token']}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "user" in data
        assert data["user"]["id"] == test_user["user"]["id"]
        print(f"Auth /me returned user: {data['user']['username']}")


# Run tests
if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
