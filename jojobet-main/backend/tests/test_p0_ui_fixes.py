"""
P0 Bug Fix Tests - AccountSummary and SportsHistory UI Redesign
Tests the following:
1. GET /api/user/jojobet-data returns empty data structure for new users
2. Admin login with password admin123 works
3. User registration returns token and user object
"""
import pytest
import requests
import os
import uuid
from datetime import datetime

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestJojobetDataEndpoint:
    """Tests for GET /api/user/jojobet-data endpoint"""
    
    @pytest.fixture(scope="class")
    def test_user(self):
        """Create a test user and return token"""
        unique_id = str(uuid.uuid4())[:8]
        timestamp = int(datetime.now().timestamp())
        
        register_data = {
            "username": f"TEST_jojobet_{timestamp}_{unique_id}",
            "email": f"TEST_jojobet_{timestamp}_{unique_id}@test.com",
            "password": "TestPass123",
            "full_name": "Test User",
            "phone": "5551234567",
            "birth_date": "1990-01-01",
            "street_address": "Test Street",
            "city": "Istanbul",
            "security_question": "Pet name?",
            "security_answer": "Fluffy"
        }
        
        response = requests.post(f"{BASE_URL}/api/auth/register", json=register_data)
        assert response.status_code == 200, f"Failed to register user: {response.text}"
        
        data = response.json()
        return {
            "token": data["token"],
            "user": data["user"]
        }
    
    def test_jojobet_data_returns_empty_structure_for_new_user(self, test_user):
        """GET /api/user/jojobet-data should return empty arrays for new users"""
        response = requests.get(
            f"{BASE_URL}/api/user/jojobet-data",
            headers={"Authorization": f"Bearer {test_user['token']}"}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify empty data structure
        assert "sports_history" in data
        assert "game_history" in data
        assert "payment_history" in data
        assert "account_summary" in data
        
        # All should be empty for new user
        assert data["sports_history"] == []
        assert data["game_history"] == []
        assert data["payment_history"] == []
        assert data["account_summary"] == {}
    
    def test_jojobet_data_requires_authentication(self):
        """GET /api/user/jojobet-data requires valid token"""
        response = requests.get(f"{BASE_URL}/api/user/jojobet-data")
        assert response.status_code == 401
    
    def test_jojobet_data_rejects_invalid_token(self):
        """GET /api/user/jojobet-data rejects invalid token"""
        response = requests.get(
            f"{BASE_URL}/api/user/jojobet-data",
            headers={"Authorization": "Bearer invalid_token_12345"}
        )
        assert response.status_code == 401


class TestAdminLogin:
    """Tests for admin login endpoint"""
    
    def test_admin_login_with_correct_password(self):
        """POST /api/admin/login with admin123 should succeed"""
        response = requests.post(
            f"{BASE_URL}/api/admin/login",
            json={"password": "admin123"}
        )
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify response structure
        assert "token" in data
        assert "admin" in data
        assert data["admin"]["username"] == "admin"
    
    def test_admin_login_with_wrong_password(self):
        """POST /api/admin/login with wrong password should fail"""
        response = requests.post(
            f"{BASE_URL}/api/admin/login",
            json={"password": "wrongpassword123"}
        )
        
        assert response.status_code == 401
    
    def test_admin_token_provides_admin_access(self):
        """Admin token should allow access to admin endpoints"""
        # First login
        login_response = requests.post(
            f"{BASE_URL}/api/admin/login",
            json={"password": "admin123"}
        )
        assert login_response.status_code == 200
        admin_token = login_response.json()["token"]
        
        # Access admin users endpoint
        users_response = requests.get(
            f"{BASE_URL}/api/admin/users",
            headers={"Authorization": f"Bearer {admin_token}"}
        )
        assert users_response.status_code == 200
        assert "users" in users_response.json()


class TestUserRegistration:
    """Tests for user registration"""
    
    def test_register_returns_token_and_user(self):
        """POST /api/auth/register should return token and user object"""
        unique_id = str(uuid.uuid4())[:8]
        timestamp = int(datetime.now().timestamp())
        
        register_data = {
            "username": f"TEST_reg_{timestamp}_{unique_id}",
            "email": f"TEST_reg_{timestamp}_{unique_id}@test.com",
            "password": "TestPass123",
            "full_name": "Registration Test User",
            "phone": "5559876543",
            "birth_date": "1985-06-15",
            "street_address": "Registration Street 123",
            "city": "Ankara",
            "security_question": "First car?",
            "security_answer": "Toyota"
        }
        
        response = requests.post(f"{BASE_URL}/api/auth/register", json=register_data)
        
        assert response.status_code == 200
        data = response.json()
        
        # Verify token exists
        assert "token" in data
        assert len(data["token"]) > 50  # JWT tokens are long
        
        # Verify user object
        assert "user" in data
        user = data["user"]
        assert user["username"] == register_data["username"]
        assert user["email"] == register_data["email"]
        assert user["full_name"] == register_data["full_name"]
        assert user["phone"] == register_data["phone"]
        assert user["city"] == register_data["city"]
        assert user["balance"] == 0
        assert user["bonus_balance"] == 0
    
    def test_duplicate_username_rejected(self):
        """POST /api/auth/register should reject duplicate usernames"""
        unique_id = str(uuid.uuid4())[:8]
        timestamp = int(datetime.now().timestamp())
        
        register_data = {
            "username": f"TEST_dup_{timestamp}_{unique_id}",
            "email": f"TEST_dup1_{timestamp}_{unique_id}@test.com",
            "password": "TestPass123",
            "full_name": "Duplicate Test",
            "phone": "5551112222",
            "birth_date": "1990-01-01",
            "street_address": "Test St",
            "city": "Test City",
            "security_question": "Q?",
            "security_answer": "A"
        }
        
        # First registration
        response1 = requests.post(f"{BASE_URL}/api/auth/register", json=register_data)
        assert response1.status_code == 200
        
        # Second registration with same username
        register_data["email"] = f"TEST_dup2_{timestamp}_{unique_id}@test.com"
        response2 = requests.post(f"{BASE_URL}/api/auth/register", json=register_data)
        assert response2.status_code == 400


class TestApiHealth:
    """Basic API health checks"""
    
    def test_api_root_responds(self):
        """GET /api/ should return success"""
        response = requests.get(f"{BASE_URL}/api/")
        assert response.status_code == 200
        data = response.json()
        assert "message" in data


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
