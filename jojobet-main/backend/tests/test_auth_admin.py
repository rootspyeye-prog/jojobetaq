"""
Backend API Tests for Jojobet - Auth, Admin, and Chat Endpoints
Tests user registration, login, logout, admin login, users list, logs, password change, user deletion
"""
import pytest
import requests
import os
import time
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

# Test user prefix for cleanup
TEST_PREFIX = "TEST_"

@pytest.fixture(scope="session")
def api_client():
    """Shared requests session"""
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session

@pytest.fixture(scope="session")
def test_user_data():
    """Generate unique test user data"""
    unique_id = str(uuid.uuid4())[:8]
    return {
        "username": f"{TEST_PREFIX}user_{unique_id}",
        "email": f"{TEST_PREFIX}user_{unique_id}@test.com",
        "full_name": f"Test User {unique_id}",
        "phone": f"0532{unique_id[:7].replace('-', '0')}",
        "password": "testpass123"
    }

@pytest.fixture(scope="session")
def registered_user(api_client, test_user_data):
    """Register a test user and return user data with token"""
    # First try to delete if user exists (cleanup from previous runs)
    response = api_client.post(f"{BASE_URL}/api/auth/register", json=test_user_data)
    if response.status_code == 200:
        data = response.json()
        return {
            "token": data["token"],
            "user": data["user"],
            **test_user_data
        }
    elif response.status_code == 400:
        # User might exist, try login
        login_response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "username": test_user_data["username"],
            "password": test_user_data["password"]
        })
        if login_response.status_code == 200:
            data = login_response.json()
            return {
                "token": data["token"],
                "user": data["user"],
                **test_user_data
            }
    pytest.fail(f"Failed to register/login test user: {response.text}")

@pytest.fixture(scope="session")
def admin_token(api_client):
    """Get admin token"""
    response = api_client.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
    if response.status_code == 200:
        return response.json()["token"]
    pytest.skip(f"Admin login failed: {response.text}")


# ========== ROOT ENDPOINT ==========
class TestRootEndpoint:
    """Test root API endpoint"""
    
    def test_root_returns_message(self, api_client):
        """GET /api/ returns API info"""
        response = api_client.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data
        assert "Jojobet" in data["message"]
        print(f"PASS: Root endpoint returns: {data['message']}")


# ========== USER REGISTRATION ==========
class TestUserRegistration:
    """Test user registration endpoint"""
    
    def test_register_new_user(self, api_client):
        """POST /api/auth/register creates new user and returns token"""
        unique_id = str(uuid.uuid4())[:8]
        user_data = {
            "username": f"{TEST_PREFIX}newuser_{unique_id}",
            "email": f"{TEST_PREFIX}newuser_{unique_id}@test.com",
            "full_name": f"New User {unique_id}",
            "phone": f"0533{unique_id[:7].replace('-', '0')}",
            "password": "newpass123"
        }
        response = api_client.post(f"{BASE_URL}/api/auth/register", json=user_data)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "token" in data, "Response should contain token"
        assert "user" in data, "Response should contain user"
        assert data["user"]["username"] == user_data["username"]
        assert data["user"]["email"] == user_data["email"]
        assert data["user"]["full_name"] == user_data["full_name"]
        assert "id" in data["user"]
        print(f"PASS: User registered: {user_data['username']}")
    
    def test_register_duplicate_username_returns_400(self, api_client, registered_user):
        """POST /api/auth/register with duplicate username returns 400"""
        duplicate_data = {
            "username": registered_user["username"],  # Same username
            "email": f"different_{str(uuid.uuid4())[:8]}@test.com",
            "full_name": "Duplicate User",
            "phone": "0534000000",
            "password": "pass123"
        }
        response = api_client.post(f"{BASE_URL}/api/auth/register", json=duplicate_data)
        assert response.status_code == 400, f"Expected 400 for duplicate username, got {response.status_code}"
        data = response.json()
        assert "kullanıcı adı" in data.get("detail", "").lower() or "username" in data.get("detail", "").lower()
        print(f"PASS: Duplicate username correctly rejected")
    
    def test_register_duplicate_email_returns_400(self, api_client, registered_user):
        """POST /api/auth/register with duplicate email returns 400"""
        duplicate_data = {
            "username": f"different_{str(uuid.uuid4())[:8]}",
            "email": registered_user["email"],  # Same email
            "full_name": "Duplicate Email User",
            "phone": "0535000000",
            "password": "pass123"
        }
        response = api_client.post(f"{BASE_URL}/api/auth/register", json=duplicate_data)
        assert response.status_code == 400, f"Expected 400 for duplicate email, got {response.status_code}"
        print(f"PASS: Duplicate email correctly rejected")


# ========== USER LOGIN ==========
class TestUserLogin:
    """Test user login endpoint"""
    
    def test_login_valid_credentials(self, api_client, registered_user):
        """POST /api/auth/login with valid credentials returns token"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "username": registered_user["username"],
            "password": registered_user["password"]
        })
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "token" in data, "Response should contain token"
        assert "user" in data, "Response should contain user"
        assert data["user"]["username"] == registered_user["username"]
        print(f"PASS: User login successful: {registered_user['username']}")
    
    def test_login_invalid_username_returns_401(self, api_client):
        """POST /api/auth/login with wrong username returns 401"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "username": "nonexistent_user_xyz123",
            "password": "anypassword"
        })
        assert response.status_code == 401, f"Expected 401 for invalid username, got {response.status_code}"
        print("PASS: Invalid username correctly rejected with 401")
    
    def test_login_invalid_password_returns_401(self, api_client, registered_user):
        """POST /api/auth/login with wrong password returns 401"""
        response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "username": registered_user["username"],
            "password": "wrongpassword123"
        })
        assert response.status_code == 401, f"Expected 401 for invalid password, got {response.status_code}"
        print("PASS: Invalid password correctly rejected with 401")


# ========== GET CURRENT USER ==========
class TestGetCurrentUser:
    """Test /api/auth/me endpoint"""
    
    def test_get_me_with_valid_token(self, api_client, registered_user):
        """GET /api/auth/me with valid token returns user data"""
        response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": f"Bearer {registered_user['token']}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "user" in data
        assert data["user"]["username"] == registered_user["username"]
        assert data["user"]["email"] == registered_user["email"]
        assert "password" not in data["user"], "Password should not be returned"
        print(f"PASS: GET /api/auth/me returns correct user")
    
    def test_get_me_without_token_returns_401(self, api_client):
        """GET /api/auth/me without token returns 401"""
        response = api_client.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401, f"Expected 401 without token, got {response.status_code}"
        print("PASS: GET /api/auth/me without token returns 401")
    
    def test_get_me_with_invalid_token_returns_401(self, api_client):
        """GET /api/auth/me with invalid token returns 401"""
        response = api_client.get(
            f"{BASE_URL}/api/auth/me",
            headers={"Authorization": "Bearer invalid_token_xyz123"}
        )
        assert response.status_code == 401, f"Expected 401 with invalid token, got {response.status_code}"
        print("PASS: GET /api/auth/me with invalid token returns 401")


# ========== USER LOGOUT ==========
class TestUserLogout:
    """Test /api/auth/logout endpoint"""
    
    def test_logout_with_valid_token(self, api_client, registered_user):
        """POST /api/auth/logout logs activity"""
        response = api_client.post(
            f"{BASE_URL}/api/auth/logout",
            headers={"Authorization": f"Bearer {registered_user['token']}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "message" in data
        print(f"PASS: Logout successful")
    
    def test_logout_without_token_returns_401(self, api_client):
        """POST /api/auth/logout without token returns 401"""
        response = api_client.post(f"{BASE_URL}/api/auth/logout")
        assert response.status_code == 401, f"Expected 401 without token, got {response.status_code}"
        print("PASS: Logout without token returns 401")


# ========== ADMIN LOGIN ==========
class TestAdminLogin:
    """Test admin login endpoint"""
    
    def test_admin_login_valid_password(self, api_client):
        """POST /api/admin/login with correct password returns token"""
        response = api_client.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "token" in data, "Response should contain admin token"
        assert "admin" in data, "Response should contain admin info"
        assert data["admin"]["username"] == "admin"
        print("PASS: Admin login successful with password 'admin123'")
    
    def test_admin_login_invalid_password_returns_401(self, api_client):
        """POST /api/admin/login with wrong password returns 401"""
        response = api_client.post(f"{BASE_URL}/api/admin/login", json={"password": "wrongpassword"})
        assert response.status_code == 401, f"Expected 401 for wrong admin password, got {response.status_code}"
        print("PASS: Admin login with wrong password returns 401")


# ========== ADMIN GET USERS ==========
class TestAdminGetUsers:
    """Test admin users list endpoint"""
    
    def test_admin_get_users(self, api_client, admin_token):
        """GET /api/admin/users returns users list without passwords"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/users",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "users" in data, "Response should contain users list"
        assert isinstance(data["users"], list)
        print(f"PASS: Admin get users returns {len(data['users'])} users")
        
        # Verify passwords are not exposed
        for user in data["users"]:
            assert "password" not in user, "Password should not be in regular users list"
    
    def test_admin_get_users_full_with_passwords(self, api_client, admin_token):
        """GET /api/admin/users/full returns users with password hashes"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/users/full",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "users" in data
        
        # Verify passwords are included
        has_password = any("password" in user for user in data["users"])
        if data["users"]:
            assert has_password, "Full users list should include password hashes"
        print(f"PASS: Admin get users full returns passwords")
    
    def test_admin_get_users_without_token_returns_401(self, api_client):
        """GET /api/admin/users without admin token returns 401"""
        response = api_client.get(f"{BASE_URL}/api/admin/users")
        assert response.status_code == 401, f"Expected 401 without admin token, got {response.status_code}"
        print("PASS: Admin get users without token returns 401")


# ========== ADMIN GET LOGS ==========
class TestAdminGetLogs:
    """Test admin activity logs endpoint"""
    
    def test_admin_get_logs(self, api_client, admin_token):
        """GET /api/admin/logs returns activity logs"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/logs",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "logs" in data, "Response should contain logs list"
        assert isinstance(data["logs"], list)
        print(f"PASS: Admin get logs returns {len(data['logs'])} log entries")
        
        # Verify log structure if logs exist
        if data["logs"]:
            log = data["logs"][0]
            assert "action" in log, "Log should have action field"
            assert "timestamp" in log, "Log should have timestamp field"
    
    def test_admin_get_logs_without_token_returns_401(self, api_client):
        """GET /api/admin/logs without admin token returns 401"""
        response = api_client.get(f"{BASE_URL}/api/admin/logs")
        assert response.status_code == 401, f"Expected 401 without admin token, got {response.status_code}"
        print("PASS: Admin get logs without token returns 401")


# ========== ADMIN CHANGE PASSWORD ==========
class TestAdminChangePassword:
    """Test admin password change endpoint"""
    
    def test_admin_change_password_wrong_current_returns_400(self, api_client, admin_token):
        """PUT /api/admin/password with wrong current password returns 400"""
        response = api_client.put(
            f"{BASE_URL}/api/admin/password",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"current_password": "wrongpassword", "new_password": "newpass123"}
        )
        assert response.status_code == 400, f"Expected 400 for wrong current password, got {response.status_code}"
        print("PASS: Admin change password with wrong current password returns 400")
    
    def test_admin_change_password_and_revert(self, api_client, admin_token):
        """PUT /api/admin/password changes password successfully"""
        # Change password
        response = api_client.put(
            f"{BASE_URL}/api/admin/password",
            headers={"Authorization": f"Bearer {admin_token}"},
            json={"current_password": "admin123", "new_password": "temppass456"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        print("PASS: Admin password changed to temppass456")
        
        # Verify new password works
        login_response = api_client.post(f"{BASE_URL}/api/admin/login", json={"password": "temppass456"})
        assert login_response.status_code == 200, "New password should work"
        new_token = login_response.json()["token"]
        print("PASS: Login with new password works")
        
        # Revert back to original
        revert_response = api_client.put(
            f"{BASE_URL}/api/admin/password",
            headers={"Authorization": f"Bearer {new_token}"},
            json={"current_password": "temppass456", "new_password": "admin123"}
        )
        assert revert_response.status_code == 200, f"Expected 200 for revert, got {revert_response.status_code}"
        print("PASS: Admin password reverted back to admin123")


# ========== ADMIN DELETE USER ==========
class TestAdminDeleteUser:
    """Test admin delete user endpoint"""
    
    def test_admin_delete_user(self, api_client, admin_token):
        """DELETE /api/admin/users/{user_id} removes user"""
        # First create a user to delete
        unique_id = str(uuid.uuid4())[:8]
        user_data = {
            "username": f"{TEST_PREFIX}todelete_{unique_id}",
            "email": f"{TEST_PREFIX}todelete_{unique_id}@test.com",
            "full_name": f"To Delete {unique_id}",
            "phone": f"0536{unique_id[:7].replace('-', '0')}",
            "password": "deletepass123"
        }
        reg_response = api_client.post(f"{BASE_URL}/api/auth/register", json=user_data)
        assert reg_response.status_code == 200, f"Failed to create test user: {reg_response.text}"
        user_id = reg_response.json()["user"]["id"]
        print(f"Created user to delete: {user_id}")
        
        # Delete the user
        delete_response = api_client.delete(
            f"{BASE_URL}/api/admin/users/{user_id}",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert delete_response.status_code == 200, f"Expected 200, got {delete_response.status_code}: {delete_response.text}"
        print(f"PASS: User {user_id} deleted successfully")
        
        # Verify user is deleted (login should fail)
        login_response = api_client.post(f"{BASE_URL}/api/auth/login", json={
            "username": user_data["username"],
            "password": user_data["password"]
        })
        assert login_response.status_code == 401, "Deleted user should not be able to login"
        print("PASS: Deleted user cannot login anymore")
    
    def test_admin_delete_nonexistent_user_returns_404(self, api_client, admin_token):
        """DELETE /api/admin/users/{nonexistent_id} returns 404"""
        response = api_client.delete(
            f"{BASE_URL}/api/admin/users/nonexistent-user-id-xyz",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 404, f"Expected 404 for nonexistent user, got {response.status_code}"
        print("PASS: Delete nonexistent user returns 404")


# ========== ADMIN CHATS ==========
class TestAdminChats:
    """Test admin chat sessions endpoint"""
    
    def test_admin_get_chats(self, api_client, admin_token):
        """GET /api/admin/chats returns chat sessions"""
        response = api_client.get(
            f"{BASE_URL}/api/admin/chats",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
        
        data = response.json()
        assert "sessions" in data, "Response should contain sessions list"
        assert isinstance(data["sessions"], list)
        print(f"PASS: Admin get chats returns {len(data['sessions'])} sessions")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
