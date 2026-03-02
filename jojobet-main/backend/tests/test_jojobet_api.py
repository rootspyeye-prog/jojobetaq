"""
Jojobet API Tests - Comprehensive backend testing
Tests: Auth endpoints, Admin panel, User management, Activity logs
"""
import pytest
import requests
import os
import uuid

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://bet-slip-preview.preview.emergentagent.com')

# Test user data
TEST_USER_PREFIX = "TEST_USER_"
TEST_USERNAME = f"{TEST_USER_PREFIX}{uuid.uuid4().hex[:8]}"
TEST_EMAIL = f"{TEST_USERNAME}@test.com"
TEST_PASSWORD = "TestPassword123"

# Store tokens globally for cross-test access
class TestState:
    user_token = None
    admin_token = None
    created_user_id = None

# ============ HEALTH & ROOT ============

class TestHealthEndpoints:
    """Test API health and root endpoints"""
    
    def test_api_root(self):
        """Test root endpoint returns correct message"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        assert "message" in data
        assert "Jojobet API" in data["message"]
        print(f"✓ Root endpoint works: {data['message']}")


# ============ ADMIN LOGIN & SESSION ============

class TestAdminAuth:
    """Test admin authentication endpoints"""
    
    def test_admin_login_success(self):
        """Test admin login with correct password 'admin123'"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        assert response.status_code == 200, f"Admin login failed: {response.text}"
        data = response.json()
        assert "token" in data, "No token in response"
        assert "admin" in data, "No admin info in response"
        assert data["admin"]["username"] == "admin"
        TestState.admin_token = data["token"]
        print(f"✓ Admin login successful, token received")
    
    def test_admin_login_wrong_password(self):
        """Test admin login with wrong password"""
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "wrongpassword"})
        assert response.status_code == 401, f"Expected 401 for wrong password, got {response.status_code}"
        print("✓ Admin login correctly rejects wrong password")
    
    def test_admin_token_validates(self):
        """Test admin token can access protected endpoints"""
        if not TestState.admin_token:
            pytest.skip("No admin token available")
        headers = {"Authorization": f"Bearer {TestState.admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/users", headers=headers)
        assert response.status_code == 200, f"Token validation failed: {response.text}"
        print("✓ Admin token validates successfully")


# ============ ADMIN PANEL - USERS TAB ============

class TestAdminUsersTab:
    """Test admin users management - auto-refresh relies on this endpoint"""
    
    def test_get_users_list(self):
        """Test getting users list (auto-refresh verifies this)"""
        if not TestState.admin_token:
            self._ensure_admin_logged_in()
        headers = {"Authorization": f"Bearer {TestState.admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/users", headers=headers)
        assert response.status_code == 200, f"Failed to get users: {response.text}"
        data = response.json()
        assert "users" in data, "No users key in response"
        assert isinstance(data["users"], list), "Users should be a list"
        # Verify passwords are NOT shown in normal endpoint
        for user in data["users"]:
            assert "password" not in user or user.get("password") is None, "Password should not be exposed"
        print(f"✓ Users list retrieved: {len(data['users'])} users")
    
    def test_get_users_full_with_passwords(self):
        """Test getting full users list (with passwords visible)"""
        if not TestState.admin_token:
            self._ensure_admin_logged_in()
        headers = {"Authorization": f"Bearer {TestState.admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/users/full", headers=headers)
        assert response.status_code == 200, f"Failed to get full users: {response.text}"
        data = response.json()
        assert "users" in data
        # If users exist, password should be present
        if len(data["users"]) > 0:
            assert "password" in data["users"][0], "Password should be visible in full endpoint"
        print(f"✓ Full users list with passwords retrieved")
    
    def test_users_endpoint_requires_auth(self):
        """Test users endpoint requires admin authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/users")
        assert response.status_code == 401, f"Expected 401 without auth, got {response.status_code}"
        print("✓ Users endpoint correctly requires authentication")
    
    def _ensure_admin_logged_in(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        TestState.admin_token = response.json()["token"]


# ============ ADMIN PANEL - LOGS TAB ============

class TestAdminLogsTab:
    """Test admin activity logs endpoint"""
    
    def test_get_activity_logs(self):
        """Test getting activity logs"""
        if not TestState.admin_token:
            self._ensure_admin_logged_in()
        headers = {"Authorization": f"Bearer {TestState.admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/logs", headers=headers)
        assert response.status_code == 200, f"Failed to get logs: {response.text}"
        data = response.json()
        assert "logs" in data, "No logs key in response"
        assert isinstance(data["logs"], list), "Logs should be a list"
        # Verify log structure
        if len(data["logs"]) > 0:
            log = data["logs"][0]
            assert "id" in log, "Log should have id"
            assert "action" in log, "Log should have action"
            assert "timestamp" in log, "Log should have timestamp"
        print(f"✓ Activity logs retrieved: {len(data['logs'])} entries")
    
    def test_logs_endpoint_requires_auth(self):
        """Test logs endpoint requires admin authentication"""
        response = requests.get(f"{BASE_URL}/api/admin/logs")
        assert response.status_code == 401, f"Expected 401 without auth, got {response.status_code}"
        print("✓ Logs endpoint correctly requires authentication")
    
    def _ensure_admin_logged_in(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        TestState.admin_token = response.json()["token"]


# ============ ADMIN PANEL - SETTINGS TAB ============

class TestAdminSettingsTab:
    """Test admin password change endpoint"""
    
    def test_change_password_wrong_current(self):
        """Test password change fails with wrong current password"""
        if not TestState.admin_token:
            self._ensure_admin_logged_in()
        headers = {"Authorization": f"Bearer {TestState.admin_token}", "Content-Type": "application/json"}
        response = requests.put(f"{BASE_URL}/api/admin/password", 
            json={"current_password": "wrongpassword", "new_password": "newpassword123"},
            headers=headers)
        assert response.status_code == 400, f"Expected 400 for wrong current password, got {response.status_code}"
        print("✓ Password change correctly rejects wrong current password")
    
    def test_change_password_success_and_revert(self):
        """Test password change works and revert back"""
        if not TestState.admin_token:
            self._ensure_admin_logged_in()
        headers = {"Authorization": f"Bearer {TestState.admin_token}", "Content-Type": "application/json"}
        
        # Change to new password
        response = requests.put(f"{BASE_URL}/api/admin/password", 
            json={"current_password": "admin123", "new_password": "temppassword123"},
            headers=headers)
        assert response.status_code == 200, f"Password change failed: {response.text}"
        print("✓ Password changed to temporary")
        
        # Re-login with new password
        login_resp = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "temppassword123"})
        assert login_resp.status_code == 200, f"Login with new password failed: {login_resp.text}"
        new_token = login_resp.json()["token"]
        print("✓ Login with new password successful")
        
        # Revert password back
        headers_new = {"Authorization": f"Bearer {new_token}", "Content-Type": "application/json"}
        revert_resp = requests.put(f"{BASE_URL}/api/admin/password", 
            json={"current_password": "temppassword123", "new_password": "admin123"},
            headers=headers_new)
        assert revert_resp.status_code == 200, f"Password revert failed: {revert_resp.text}"
        
        # Update token state
        final_login = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        TestState.admin_token = final_login.json()["token"]
        print("✓ Password reverted back to admin123")
    
    def _ensure_admin_logged_in(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        TestState.admin_token = response.json()["token"]


# ============ USER REGISTRATION FLOW ============

class TestUserRegistration:
    """Test 3-step user registration - /kayit-ol"""
    
    def test_register_new_user(self):
        """Test full user registration"""
        reg_data = {
            "username": TEST_USERNAME,
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD,
            "birth_date": "1990-01-15",
            "full_name": "Test User",
            "street_address": "Test Street 123",
            "city": "Istanbul, Turkey",
            "phone": "+905551234567",
            "security_question": "İlk evcil hayvanınızın adı nedir?",
            "security_answer": "Test Answer"
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=reg_data)
        assert response.status_code == 200, f"Registration failed: {response.text}"
        data = response.json()
        assert "token" in data, "No token in registration response"
        assert "user" in data, "No user in registration response"
        assert data["user"]["username"] == TEST_USERNAME
        assert data["user"]["email"] == TEST_EMAIL
        TestState.user_token = data["token"]
        TestState.created_user_id = data["user"]["id"]
        print(f"✓ User registered: {TEST_USERNAME}")
    
    def test_register_duplicate_username(self):
        """Test registration fails with duplicate username"""
        reg_data = {
            "username": TEST_USERNAME,
            "email": "different@test.com",
            "password": TEST_PASSWORD,
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=reg_data)
        assert response.status_code == 400, f"Expected 400 for duplicate username, got {response.status_code}"
        print("✓ Duplicate username correctly rejected")
    
    def test_register_duplicate_email(self):
        """Test registration fails with duplicate email"""
        reg_data = {
            "username": f"different_{uuid.uuid4().hex[:8]}",
            "email": TEST_EMAIL,
            "password": TEST_PASSWORD,
        }
        response = requests.post(f"{BASE_URL}/api/auth/register", json=reg_data)
        assert response.status_code == 400, f"Expected 400 for duplicate email, got {response.status_code}"
        print("✓ Duplicate email correctly rejected")


# ============ USER LOGIN FLOW ============

class TestUserLogin:
    """Test user login - 'Giriş' button on homepage"""
    
    def test_login_success(self):
        """Test user login with correct credentials"""
        response = requests.post(f"{BASE_URL}/api/auth/login", 
            json={"username": TEST_USERNAME, "password": TEST_PASSWORD})
        assert response.status_code == 200, f"Login failed: {response.text}"
        data = response.json()
        assert "token" in data, "No token in login response"
        assert "user" in data, "No user in login response"
        TestState.user_token = data["token"]
        print(f"✓ User login successful: {TEST_USERNAME}")
    
    def test_login_wrong_password(self):
        """Test login fails with wrong password"""
        response = requests.post(f"{BASE_URL}/api/auth/login", 
            json={"username": TEST_USERNAME, "password": "wrongpassword"})
        assert response.status_code == 401, f"Expected 401 for wrong password, got {response.status_code}"
        print("✓ Login correctly rejects wrong password")
    
    def test_login_wrong_username(self):
        """Test login fails with non-existent username"""
        response = requests.post(f"{BASE_URL}/api/auth/login", 
            json={"username": "nonexistent_user", "password": TEST_PASSWORD})
        assert response.status_code == 401, f"Expected 401 for wrong username, got {response.status_code}"
        print("✓ Login correctly rejects non-existent user")


# ============ USER PROFILE ============

class TestUserProfile:
    """Test user profile - /profil"""
    
    def test_get_user_profile(self):
        """Test getting current user info"""
        if not TestState.user_token:
            pytest.skip("No user token available")
        headers = {"Authorization": f"Bearer {TestState.user_token}"}
        response = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
        assert response.status_code == 200, f"Profile fetch failed: {response.text}"
        data = response.json()
        assert "user" in data, "No user in response"
        assert data["user"]["username"] == TEST_USERNAME
        # Verify password is NOT exposed
        assert "password" not in data["user"], "Password should not be in profile response"
        print(f"✓ User profile retrieved: {data['user']['username']}")
    
    def test_profile_requires_auth(self):
        """Test profile endpoint requires authentication"""
        response = requests.get(f"{BASE_URL}/api/auth/me")
        assert response.status_code == 401, f"Expected 401 without auth, got {response.status_code}"
        print("✓ Profile endpoint correctly requires authentication")


# ============ USER LOGOUT ============

class TestUserLogout:
    """Test user logout"""
    
    def test_logout(self):
        """Test user logout"""
        if not TestState.user_token:
            pytest.skip("No user token available")
        headers = {"Authorization": f"Bearer {TestState.user_token}"}
        response = requests.post(f"{BASE_URL}/api/auth/logout", headers=headers)
        assert response.status_code == 200, f"Logout failed: {response.text}"
        print("✓ User logout successful")


# ============ ADMIN DELETE USER (CLEANUP) ============

class TestAdminDeleteUser:
    """Test admin delete user and cleanup test data"""
    
    def test_delete_user(self):
        """Test deleting a user (cleanup)"""
        if not TestState.admin_token:
            self._ensure_admin_logged_in()
        if not TestState.created_user_id:
            pytest.skip("No test user to delete")
        
        headers = {"Authorization": f"Bearer {TestState.admin_token}"}
        response = requests.delete(f"{BASE_URL}/api/admin/users/{TestState.created_user_id}", headers=headers)
        assert response.status_code == 200, f"Delete user failed: {response.text}"
        print(f"✓ Test user deleted: {TestState.created_user_id}")
    
    def test_delete_nonexistent_user(self):
        """Test deleting non-existent user returns 404"""
        if not TestState.admin_token:
            self._ensure_admin_logged_in()
        headers = {"Authorization": f"Bearer {TestState.admin_token}"}
        response = requests.delete(f"{BASE_URL}/api/admin/users/nonexistent-id-12345", headers=headers)
        assert response.status_code == 404, f"Expected 404 for non-existent user, got {response.status_code}"
        print("✓ Delete non-existent user returns 404")
    
    def _ensure_admin_logged_in(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        TestState.admin_token = response.json()["token"]


# ============ ADMIN CHAT ENDPOINTS ============

class TestAdminChatEndpoints:
    """Test admin chat management endpoints"""
    
    def test_get_chat_sessions(self):
        """Test getting chat sessions list"""
        if not TestState.admin_token:
            self._ensure_admin_logged_in()
        headers = {"Authorization": f"Bearer {TestState.admin_token}"}
        response = requests.get(f"{BASE_URL}/api/admin/chats", headers=headers)
        assert response.status_code == 200, f"Get chats failed: {response.text}"
        data = response.json()
        assert "sessions" in data, "No sessions key in response"
        print(f"✓ Chat sessions retrieved: {len(data['sessions'])} sessions")
    
    def _ensure_admin_logged_in(self):
        response = requests.post(f"{BASE_URL}/api/admin/login", json={"password": "admin123"})
        TestState.admin_token = response.json()["token"]


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
